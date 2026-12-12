import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const DAY_NS = 86400000000000n;
const NS_PER_MS = 1000000n;
const HASH32 = /^[0-9a-f]{32}$/;
const INTEGER = /^(0|[1-9][0-9]*)$/;

function normalizedText(text) {
  if (typeof text !== "string") throw Error("text input required");
  return text.replace(/\r\n/g, "\n");
}

function sha256(text) {
  return createHash("sha256").update(normalizedText(text), "utf8").digest("hex");
}

function snapshotPrefix(rawText, rowCountInteger) {
  if (typeof rowCountInteger !== "string" || !INTEGER.test(rowCountInteger)) throw Error("input prefix row count must be an integer string");
  const lines = normalizedText(rawText).split("\n").filter(line => line.trim());
  const rowCount = BigInt(rowCountInteger);
  if (rowCount > BigInt(lines.length)) throw Error("input log is shorter than the certified append-only prefix");
  const prefix = lines.slice(0, Number(rowCount));
  return prefix.length ? prefix.join("\n") + "\n" : "";
}

function canonical(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) throw Error("certificate numbers must be safe integers");
    return String(value);
  }
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  throw Error("unsupported certificate value");
}

function digestObject(value) {
  return createHash("sha256").update(canonical(value), "utf8").digest("hex");
}

function parseDay(day) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw Error("day must be YYYY-MM-DD");
  const milliseconds = Date.parse(day + "T00:00:00.000Z");
  if (!Number.isSafeInteger(milliseconds) || new Date(milliseconds).toISOString().slice(0, 10) !== day) throw Error("invalid UTC day");
  return BigInt(milliseconds) * NS_PER_MS;
}

function dayString(dayStartNs) {
  const milliseconds = Number(dayStartNs / NS_PER_MS);
  if (!Number.isSafeInteger(milliseconds)) throw Error("UTC day out of range");
  return new Date(milliseconds).toISOString().slice(0, 10);
}

function addDays(day, offset) {
  if (!Number.isSafeInteger(offset)) throw Error("day offset must be an integer");
  return dayString(parseDay(day) + BigInt(offset) * DAY_NS);
}

function parseUtcTimestamp(value, allowNaive = false) {
  if (typeof value !== "string") throw Error("UTC timestamp must be text");
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?(Z)?$/.exec(value);
  if (!match || (!allowNaive && match[3] !== "Z")) throw Error("timestamp must be ISO UTC; naive source timestamps are interpreted as UTC");
  const baseMs = Date.parse(match[1] + "Z");
  if (!Number.isSafeInteger(baseMs) || new Date(baseMs).toISOString().slice(0, 19) !== match[1]) throw Error("invalid UTC timestamp");
  const fractionNs = BigInt((match[2] || "").padEnd(9, "0"));
  return BigInt(baseMs) * NS_PER_MS + fractionNs;
}

function safePublishNs(value) {
  if (typeof value === "string") {
    if (!INTEGER.test(value)) throw Error("publication timestamp must be a nonnegative millisecond integer");
    const ms = BigInt(value);
    if (ms > BigInt(Number.MAX_SAFE_INTEGER)) throw Error("publication timestamp is outside safe millisecond range");
    return ms * NS_PER_MS;
  }
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) throw Error("publication timestamp must be a positive safe millisecond integer");
  return BigInt(value) * NS_PER_MS;
}

function categoryName(value) {
  if (typeof value !== "string" || !value.trim() || value !== value.trim()) throw Error("category must be nonempty trimmed text");
  return value;
}

function initializedExclusions() {
  return {
    missing_or_invalid_hash: 0n,
    missing_or_invalid_category: 0n,
    missing_publish_time: 0n,
    invalid_ingestion_time: 0n,
    ingestion_before_publication: 0n
  };
}

// Only timing, category, and the Uho deduplication key survive parsing. Story text,
// article/feed URLs, IDs, and source names are never copied into certificates.
export function parseUhoEventLog(rawText) {
  const text = normalizedText(rawText);
  const candidates = [];
  const excluded = initializedExclusions();
  let lineCount = 0n;
  for (const [index, rawLine] of text.split("\n").entries()) {
    if (!rawLine.trim()) continue;
    lineCount++;
    let row;
    try { row = JSON.parse(rawLine); }
    catch { throw Error("invalid JSONL record at line " + (index + 1)); }
    if (!row || typeof row !== "object" || Array.isArray(row)) throw Error("record must be a JSON object at line " + (index + 1));

    if (typeof row.hash !== "string" || !HASH32.test(row.hash)) {
      excluded.missing_or_invalid_hash++;
      continue;
    }
    let category;
    try { category = categoryName(row.category); }
    catch { excluded.missing_or_invalid_category++; continue; }
    let publishedNs;
    try { publishedNs = safePublishNs(row.source_publish_time); }
    catch { excluded.missing_publish_time++; continue; }
    let ingestedNs;
    try { ingestedNs = parseUtcTimestamp(row.ingestion_time, true); }
    catch { excluded.invalid_ingestion_time++; continue; }
    if (ingestedNs < publishedNs) {
      excluded.ingestion_before_publication++;
      continue;
    }
    candidates.push({hash:row.hash, category, published_ns:publishedNs.toString(), ingested_ns:ingestedNs.toString(), line_index:index});
  }

  candidates.sort((a, b) => {
    const at = BigInt(a.ingested_ns), bt = BigInt(b.ingested_ns);
    return at < bt ? -1 : at > bt ? 1 : a.line_index - b.line_index;
  });
  const seen = new Set();
  const records = [];
  let duplicates = 0n;
  for (const record of candidates) {
    if (seen.has(record.hash)) { duplicates++; continue; }
    seen.add(record.hash);
    records.push({category:record.category, published_ns:record.published_ns, ingested_ns:record.ingested_ns});
  }

  return {
    records,
    audit: {
      input_rows_integer:lineCount.toString(),
      eligible_unique_rows_integer:String(records.length),
      duplicate_hash_rows_integer:duplicates.toString(),
      excluded_missing_or_invalid_hash_integer:excluded.missing_or_invalid_hash.toString(),
      excluded_missing_or_invalid_category_integer:excluded.missing_or_invalid_category.toString(),
      excluded_missing_publish_time_integer:excluded.missing_publish_time.toString(),
      excluded_invalid_ingestion_time_integer:excluded.invalid_ingestion_time.toString(),
      excluded_ingestion_before_publication_integer:excluded.ingestion_before_publication.toString()
    }
  };
}

function validatedParameters(options, mode) {
  if (!options || typeof options !== "object" || Array.isArray(options)) throw Error("forecast parameters required");
  const categories = options.categories;
  if (!Array.isArray(categories) || !categories.length) throw Error("explicit category taxonomy required");
  const normalizedCategories = categories.map(categoryName).sort();
  if (new Set(normalizedCategories).size !== normalizedCategories.length) throw Error("duplicate category in taxonomy");
  const historyDays = options.historyDays ?? 7;
  if (historyDays !== 7) throw Error("this evaluator is pinned to a 7-day forecast and history window");
  if (options.scaleInteger !== undefined && BigInt(options.scaleInteger) !== 1n) {
    throw Error("whole integer article counts only; fractional forecast scales are not supported");
  }
  const asOf = options.asOf;
  const asOfNs = parseUtcTimestamp(asOf, false);
  const asOfDay = dayString(asOfNs - (asOfNs % DAY_NS));
  const startDay = options.startDay;
  const endDay = options.endDay;
  if (parseDay(startDay) > parseDay(endDay)) throw Error("forecast start day must not be after end day");
  if (BigInt(Date.parse(endDay + "T00:00:00.000Z")) - BigInt(Date.parse(startDay + "T00:00:00.000Z")) > 365n * DAY_NS / NS_PER_MS) throw Error("forecast window exceeds 366 days");
  if (mode === "evaluation") {
    if (asOfNs < parseDay(addDays(endDay, 1))) throw Error("evaluation requires a complete outcome window");
  } else {
    if (parseDay(startDay) <= parseDay(asOfDay)) throw Error("forecast targets must begin after the UTC as-of day");
  }
  return {startDay,endDay,asOf,asOfNs,categories:normalizedCategories,historyDays};
}

function countDay(records, day, categories, visibleBeforeNs) {
  const start = parseDay(day), end = start + DAY_NS;
  const counts = new Map(categories.map(category => [category, 0n]));
  let rowCount = 0n;
  for (const record of records) {
    const published = BigInt(record.published_ns), ingested = BigInt(record.ingested_ns);
    if (published < start || published >= end || ingested >= end || ingested >= visibleBeforeNs) continue;
    if (!counts.has(record.category)) throw Error("event category missing from explicit taxonomy: " + record.category);
    counts.set(record.category, counts.get(record.category) + 1n);
    rowCount++;
  }
  if (rowCount === 0n) throw Error("empty recorded-event day lacks collection-coverage evidence: " + day);
  return {counts,rowCount};
}

function roundHalfUp(numerator, denominator) {
  return (numerator + denominator / 2n) / denominator;
}

function evaluationResult(parsed, options) {
  const p = validatedParameters(options, "evaluation");
  const days = [];
  let seasonalError = 0n, meanError = 0n, cells = 0n, seasonalWins = 0n, meanWins = 0n, dayTies = 0n;
  for (let target = p.startDay; target <= p.endDay; target = addDays(target, 1)) {
    const targetStart = parseDay(target);
    const trainingDays = [];
    for (let offset = p.historyDays; offset >= 1; offset--) {
      const historyDay = addDays(target, -offset);
      trainingDays.push(countDay(parsed.records, historyDay, p.categories, targetStart));
    }
    const outcome = countDay(parsed.records, target, p.categories, targetStart + DAY_NS);
    const seasonalTrain = trainingDays[0].counts;
    const rollingTotals = new Map(p.categories.map(category => [category, 0n]));
    for (const day of trainingDays) for (const category of p.categories) rollingTotals.set(category, rollingTotals.get(category) + day.counts.get(category));

    let seasonalDayError = 0n, meanDayError = 0n;
    for (const category of p.categories) {
      const actual = outcome.counts.get(category);
      const seasonal = seasonalTrain.get(category);
      const mean = roundHalfUp(rollingTotals.get(category), BigInt(p.historyDays));
      const seasonalDelta = actual >= seasonal ? actual - seasonal : seasonal - actual;
      const meanDelta = actual >= mean ? actual - mean : mean - actual;
      seasonalDayError += seasonalDelta;
      meanDayError += meanDelta;
      cells++;
    }
    seasonalError += seasonalDayError;
    meanError += meanDayError;
    if (seasonalDayError < meanDayError) seasonalWins++;
    else if (meanDayError < seasonalDayError) meanWins++;
    else dayTies++;
    days.push(target);
  }

  return {
    schema:"uho.volume-evaluation-result.v2",
    claim_scope:"RECORDED_FEED_VOLUME_ONLY",
    status:"EXPLORATORY_NOT_PROOF",
    collection_coverage:"EVENT_LOG_ONLY_SCANNER_HEALTH_UNATTESTED",
    start_day_utc:p.startDay,
    end_day_utc:p.endDay,
    as_of_utc:p.asOf,
    history_days_integer:String(p.historyDays),
    prediction_rule:"SEVEN_DAY_MEAN_ROUNDED_HALF_UP_TO_WHOLE_ARTICLES",
    categories:p.categories,
    target_days_integer:String(days.length),
    cell_count_integer:cells.toString(),
    input_audit:parsed.audit,
    models:{
      seasonal_lag_7:{
        absolute_error_sum_integer:seasonalError.toString(),
        target_cells_integer:cells.toString(),
        winning_days_integer:seasonalWins.toString(),
        tied_days_integer:dayTies.toString()
      },
      trailing_mean_7:{
        absolute_error_sum_integer:meanError.toString(),
        target_cells_integer:cells.toString(),
        winning_days_integer:meanWins.toString(),
        tied_days_integer:dayTies.toString()
      }
    },
    lower_error_model:seasonalError < meanError ? "SEASONAL_LAG_7" : seasonalError > meanError ? "TRAILING_MEAN_7" : "TIE"
  };
}

function forecastResult(parsed, options) {
  const p = validatedParameters(options, "forecast");
  const originDay = dayString(p.asOfNs - (p.asOfNs % DAY_NS));
  const lastHistoryDay = addDays(originDay, -1);
  const firstHistoryDay = addDays(lastHistoryDay, -(p.historyDays - 1));
  const history = [];
  for (let day = firstHistoryDay; day <= lastHistoryDay; day = addDays(day, 1)) {
    history.push(countDay(parsed.records, day, p.categories, p.asOfNs));
  }
  const totals = new Map(p.categories.map(category => [category, 0n]));
  for (const day of history) for (const category of p.categories) totals.set(category, totals.get(category) + day.counts.get(category));
  const counts = p.categories.map(category => ({
    category,
    value_integer:roundHalfUp(totals.get(category), BigInt(p.historyDays)).toString()
  }));
  const predictions = [];
  for (let target = p.startDay; target <= p.endDay; target = addDays(target, 1)) predictions.push({target_day_utc:target, counts});
  return {
    schema:"uho.volume-forecast.v2",
    claim_scope:"RECORDED_FEED_VOLUME_ONLY",
    model:"TRAILING_MEAN",
    origin_day_utc:originDay,
    as_of_utc:p.asOf,
    training_start_day_utc:firstHistoryDay,
    training_end_day_utc:lastHistoryDay,
    history_days_integer:String(p.historyDays),
    prediction_rule:"SEVEN_DAY_MEAN_ROUNDED_HALF_UP_TO_WHOLE_ARTICLES",
    categories:p.categories,
    input_audit:parsed.audit,
    predictions,
    outcome_status:"PENDING",
    admission:"SHADOW_RESEARCH_ONLY",
    source_coverage:"EVENT_LOG_ONLY_SCANNER_HEALTH_UNATTESTED"
  };
}

function sourceCode() {
  return readFileSync(fileURLToPath(import.meta.url), "utf8");
}

function certificateBody(result, rawText, producerSource, runnerSource) {
  if (typeof producerSource !== "string" || !producerSource) throw Error("producer source text required for provenance");
  if (typeof runnerSource !== "string") throw Error("runner source must be text");
  return {
    schema:"uho.volume-evaluation-certificate.v2",
    claim_scope:"RECORDED_FEED_VOLUME_ONLY",
    input_sha256:sha256(snapshotPrefix(rawText, result.input_audit.input_rows_integer)),
    input_prefix_rows_integer:result.input_audit.input_rows_integer,
    producer_source_sha256:sha256(producerSource),
    evaluator_source_sha256:sha256(sourceCode()),
    runner_source_sha256:sha256(runnerSource),
    parameters:{
      start_day_utc:result.start_day_utc,
      end_day_utc:result.end_day_utc,
      as_of_utc:result.as_of_utc,
      history_days_integer:result.history_days_integer,
      categories:result.categories
    },
    result
  };
}

export function createUhoVolumeEvaluationCertificate(rawText, producerSource, options, runnerSource = "") {
  const parsed = parseUhoEventLog(rawText);
  const result = evaluationResult(parsed, options);
  const body = certificateBody(result, rawText, producerSource, runnerSource);
  return {...body,certificate_sha256:digestObject(body)};
}

export function verifyUhoVolumeEvaluationCertificate(certificate, rawText, producerSource, runnerSource = "") {
  try {
    if (!certificate || typeof certificate !== "object" || Array.isArray(certificate)) return false;
    const {certificate_sha256,...body} = certificate;
    if (typeof certificate_sha256 !== "string" || digestObject(body) !== certificate_sha256) return false;
    if (certificate.schema !== "uho.volume-evaluation-certificate.v2") return false;
    const parameters = certificate.parameters;
    const snapshot = snapshotPrefix(rawText, certificate.result?.input_audit?.input_rows_integer);
    const replay = createUhoVolumeEvaluationCertificate(snapshot, producerSource, {
      startDay:parameters.start_day_utc,
      endDay:parameters.end_day_utc,
      asOf:parameters.as_of_utc,
      historyDays:Number(parameters.history_days_integer),
      categories:parameters.categories
    }, runnerSource);
    return canonical(replay) === canonical(certificate);
  } catch { return false; }
}

function forecastBody(result, rawText, producerSource, runnerSource) {
  if (typeof producerSource !== "string" || !producerSource) throw Error("producer source text required for provenance");
  if (typeof runnerSource !== "string") throw Error("runner source must be text");
  return {
    ...result,
    source_hashes:{
      input_sha256:sha256(snapshotPrefix(rawText, result.input_audit.input_rows_integer)),
      input_prefix_rows_integer:result.input_audit.input_rows_integer,
      producer_source_sha256:sha256(producerSource),
      evaluator_source_sha256:sha256(sourceCode()),
      runner_source_sha256:sha256(runnerSource)
    }
  };
}

export function createUhoVolumeForecast(rawText, producerSource, options, runnerSource = "") {
  const result = forecastResult(parseUhoEventLog(rawText), options);
  const body = forecastBody(result, rawText, producerSource, runnerSource);
  return {...body,forecast_sha256:digestObject(body)};
}

export function verifyUhoVolumeForecast(forecast, rawText, producerSource, runnerSource = "") {
  try {
    if (!forecast || typeof forecast !== "object" || Array.isArray(forecast)) return false;
    const {forecast_sha256,...body} = forecast;
    if (typeof forecast_sha256 !== "string" || digestObject(body) !== forecast_sha256) return false;
    if (forecast.schema !== "uho.volume-forecast.v2") return false;
    const snapshot = snapshotPrefix(rawText, forecast.source_hashes?.input_prefix_rows_integer);
    const replay = createUhoVolumeForecast(snapshot, producerSource, {
      asOf:forecast.as_of_utc,
      startDay:forecast.predictions[0]?.target_day_utc,
      endDay:forecast.predictions.at(-1)?.target_day_utc,
      categories:forecast.categories,
      historyDays:Number(forecast.history_days_integer),
    }, runnerSource);
    return canonical(replay) === canonical(forecast);
  } catch { return false; }
}

function forecastScoreResult(forecast, rawText, asOf) {
  if (!forecast || forecast.schema !== "uho.volume-forecast.v2") throw Error("integer-only v2 forecast required");
  if (forecast.outcome_status !== "PENDING") throw Error("only pending forecasts can be scored");
  const asOfNs = parseUtcTimestamp(asOf, false);
  const startDay = forecast.predictions[0]?.target_day_utc;
  const endDay = forecast.predictions.at(-1)?.target_day_utc;
  if (!startDay || !endDay || asOfNs < parseDay(addDays(endDay, 1))) {
    throw Error("scoring requires the complete forecast outcome window");
  }
  const parsed = parseUhoEventLog(rawText);
  const categories = forecast.categories;
  const predictionByDay = new Map(forecast.predictions.map(day => [
    day.target_day_utc,
    new Map(day.counts.map(count => [count.category, BigInt(count.value_integer)]))
  ]));
  let forecastError = 0n, forecastCells = 0n;
  let seasonalError = 0n, seasonalCells = 0n, seasonalDays = 0n;
  let comparableForecastError = 0n, comparableForecastCells = 0n;
  const outcomes = [];
  const seasonalAsOfNs = parseUtcTimestamp(forecast.as_of_utc, false);

  for (const target of forecast.predictions.map(day => day.target_day_utc)) {
    const targetStart = parseDay(target);
    const outcome = countDay(parsed.records, target, categories, targetStart + DAY_NS);
    const predictions = predictionByDay.get(target);
    const counts = [];
    let seasonalDayError = 0n;
    const lagDay = addDays(target, -7);
    const lagDayEnd = parseDay(lagDay) + DAY_NS;
    const seasonalAvailable = lagDayEnd <= seasonalAsOfNs;
    const seasonal = seasonalAvailable
      ? countDay(parsed.records, lagDay, categories, seasonalAsOfNs).counts
      : null;

    for (const category of categories) {
      const actual = outcome.counts.get(category);
      const predicted = predictions?.get(category);
      if (predicted === undefined) throw Error("forecast category prediction missing");
      const delta = actual >= predicted ? actual - predicted : predicted - actual;
      forecastError += delta;
      forecastCells++;
      counts.push({
        category,
        actual_integer:actual.toString(),
        predicted_integer:predicted.toString(),
        absolute_error_integer:delta.toString()
      });
      if (seasonalAvailable) {
        const baseline = seasonal.get(category);
        const baselineDelta = actual >= baseline ? actual - baseline : baseline - actual;
        comparableForecastError += delta;
        comparableForecastCells++;
        seasonalDayError += baselineDelta;
        seasonalError += baselineDelta;
        seasonalCells++;
      }
    }
    if (seasonalAvailable) seasonalDays++;
    outcomes.push({
      target_day_utc:target,
      seasonal_lag_7_status:seasonalAvailable ? "SCORED" : "UNAVAILABLE_AT_FORECAST_ORIGIN",
      counts
    });
  }

  return {
    schema:"uho.volume-forecast-score-result.v1",
    claim_scope:"RECORDED_FEED_VOLUME_ONLY",
    status:"SCORED_EVENT_LOG_ONLY_NOT_PROOF",
    collection_coverage:"EVENT_LOG_ONLY_SCANNER_HEALTH_UNATTESTED",
    as_of_utc:asOf,
    forecast_origin_as_of_utc:forecast.as_of_utc,
    outcome_start_day_utc:startDay,
    outcome_end_day_utc:endDay,
    forecast_model:forecast.model,
    input_audit:parsed.audit,
    forecast_model_score:{
      absolute_error_sum_integer:forecastError.toString(),
      scored_days_integer:String(outcomes.length),
      scored_cells_integer:forecastCells.toString()
    },
    seasonal_lag_7_baseline:{
      status:seasonalDays === BigInt(outcomes.length) ? "COMPLETE" : "PARTIAL_ORIGIN_COVERAGE",
      absolute_error_sum_integer:seasonalError.toString(),
      scored_days_integer:seasonalDays.toString(),
      scored_cells_integer:seasonalCells.toString(),
      comparable_forecast_error_sum_integer:comparableForecastError.toString(),
      comparable_forecast_cells_integer:comparableForecastCells.toString()
    },
    model_beats_seasonal_lag_7_baseline:seasonalDays > 0n && comparableForecastError * seasonalCells < seasonalError * comparableForecastCells,
    outcomes
  };
}

export function scoreUhoVolumeForecast(forecast, rawText, producerSource, runnerSource, asOf) {
  if (!verifyUhoVolumeForecast(forecast, rawText, producerSource, runnerSource)) {
    throw Error("forecast replay failed before outcome scoring");
  }
  const result = forecastScoreResult(forecast, rawText, asOf);
  const body = {
    schema:"uho.volume-forecast-score-certificate.v1",
    claim_scope:"RECORDED_FEED_VOLUME_ONLY",
    forecast_sha256:forecast.forecast_sha256,
    input_sha256:sha256(snapshotPrefix(rawText, result.input_audit.input_rows_integer)),
    input_prefix_rows_integer:result.input_audit.input_rows_integer,
    producer_source_sha256:sha256(producerSource),
    evaluator_source_sha256:sha256(sourceCode()),
    runner_source_sha256:sha256(runnerSource),
    result
  };
  return {...body,score_sha256:digestObject(body)};
}

export function verifyUhoVolumeForecastScore(score, forecast, rawText, producerSource, runnerSource, asOf) {
  try {
    if (!score || typeof score !== "object" || Array.isArray(score)) return false;
    const {score_sha256,...body} = score;
    if (typeof score_sha256 !== "string" || digestObject(body) !== score_sha256) return false;
    if (score.schema !== "uho.volume-forecast-score-certificate.v1") return false;
    const replay = scoreUhoVolumeForecast(forecast, rawText, producerSource, runnerSource, asOf);
    return canonical(replay) === canonical(score);
  } catch { return false; }
}

