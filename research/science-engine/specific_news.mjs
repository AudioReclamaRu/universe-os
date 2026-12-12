import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const INTEGER = /^(0|[1-9][0-9]*)$/;
const HASH64 = /^[0-9a-f]{64}$/;
const PROBABILITY_SCALE = 10000n;
const UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/;

function normalizedText(text) {
  if (typeof text !== "string") throw Error("text input required");
  return text.replace(/\r\n/g, "\n");
}

function sha256(text) {
  return createHash("sha256").update(normalizedText(text), "utf8").digest("hex");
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

function parseUtc(value, label) {
  if (typeof value !== "string" || !UTC_TIMESTAMP.test(value)) throw Error(label + " must be an ISO UTC timestamp");
  const milliseconds = Date.parse(value);
  if (!Number.isSafeInteger(milliseconds) || new Date(milliseconds).toISOString().slice(0, 19) !== value.slice(0, 19)) {
    throw Error(label + " is invalid");
  }
  return BigInt(milliseconds);
}

function integer(value, label, maximum = null) {
  if (typeof value !== "string" || !INTEGER.test(value)) throw Error(label + " must be a nonnegative integer string");
  const parsed = BigInt(value);
  if (maximum !== null && parsed > maximum) throw Error(label + " is outside its allowed range");
  return parsed;
}

function nonempty(value, label) {
  if (typeof value !== "string" || !value.trim() || value !== value.trim()) throw Error(label + " must be nonempty trimmed text");
  return value;
}

function validateSourceRefs(sourceRefs, registeredAtNs) {
  if (!Array.isArray(sourceRefs) || !sourceRefs.length) throw Error("at least one source locator is required");
  const seen = new Set();
  return sourceRefs.map(source => {
    if (!source || typeof source !== "object" || Array.isArray(source)) throw Error("source locator must be an object");
    const role = nonempty(source.role, "source role");
    const url = nonempty(source.url, "source URL");
    let parsed;
    try { parsed = new URL(url); } catch { throw Error("source URL is invalid"); }
    if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.hash || parsed.search) throw Error("source URL must be a credential-free HTTPS locator without a query or fragment");
    if (seen.has(url)) throw Error("duplicate source URL");
    seen.add(url);
    const retrievedNs = parseUtc(source.retrieved_at_utc, "source retrieval time");
    if (retrievedNs > registeredAtNs) throw Error("source retrieval cannot postdate forecast registration");
    const status = nonempty(source.locator_status, "source locator status");
    const contentHash = source.content_sha256;
    if (contentHash !== null && (typeof contentHash !== "string" || !HASH64.test(contentHash))) throw Error("source content hash must be SHA-256 or null");
    const hashScope = nonempty(source.content_hash_scope,"source content hash scope");
    if (contentHash === null && hashScope !== "NOT_CAPTURED") throw Error("uncaptured source content must use NOT_CAPTURED hash scope");
    if (contentHash !== null && !["HTTP_RESPONSE_BODY_BYTES","EXTRACTED_TEXT_UTF8_BYTES"].includes(hashScope)) throw Error("unsupported source content hash scope");
    return {role,url,retrieved_at_utc:source.retrieved_at_utc,locator_status:status,content_sha256:contentHash,content_hash_scope:hashScope};
  });
}

function forecastBody(input, runnerSource) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw Error("specific-news forecast input required");
  const id = nonempty(input.id, "forecast ID");
  if (!/^[a-z0-9][a-z0-9-]{2,100}$/.test(id)) throw Error("forecast ID must use lowercase letters, digits, and hyphens");
  const registeredAt = nonempty(input.registered_at_utc, "registration time");
  const registeredAtNs = parseUtc(registeredAt, "registration time");
  const deadline = nonempty(input.resolution_deadline_utc, "resolution deadline");
  if (parseUtc(deadline, "resolution deadline") <= registeredAtNs) throw Error("resolution deadline must follow registration");
  const scale = integer(input.probability_scale_integer, "probability scale");
  if (scale !== PROBABILITY_SCALE) throw Error("probability scale must be 10000 dimensionless integer points");
  const probability = integer(input.probability_integer, "forecast probability", PROBABILITY_SCALE);
  const reference = integer(input.reference_probability_integer, "reference probability", PROBABILITY_SCALE);
  const referenceMethod = nonempty(input.reference_method, "reference method");
  if (referenceMethod === "NEUTRAL_5000_NO_VALIDATED_BASE_RATE" && reference !== 5000n) throw Error("neutral reference must equal 5000 integer points");
  if (typeof runnerSource !== "string") throw Error("runner source must be text");

  return {
    schema:"uho.specific-news-forecast.v1",
    claim_scope:"SPECIFIC_NEWS_EVENT_OCCURRENCE",
    id,
    classification:nonempty(input.classification, "forecast classification"),
    claim:nonempty(input.claim, "forecast claim"),
    positive_outcome_rule:nonempty(input.positive_outcome_rule, "positive outcome rule"),
    negative_outcome_rule:nonempty(input.negative_outcome_rule, "negative outcome rule"),
    indeterminate_rule:nonempty(input.indeterminate_rule, "indeterminate outcome rule"),
    registered_at_utc:registeredAt,
    resolution_deadline_utc:deadline,
    probability_integer:probability.toString(),
    probability_scale_integer:PROBABILITY_SCALE.toString(),
    probability_method:nonempty(input.probability_method, "probability method"),
    reference_probability_integer:reference.toString(),
    reference_method:referenceMethod,
    source_refs:validateSourceRefs(input.source_refs, registeredAtNs),
    outcome_status:"PENDING",
    admission:"SHADOW_RESEARCH_ONLY",
    calibration_status:"UNTESTED",
    source_sha256:sha256(canonical(input)),
    evaluator_source_sha256:sha256(sourceCode()),
    runner_source_sha256:sha256(runnerSource)
  };
}

function sourceCode() {
  return readFileSync(fileURLToPath(import.meta.url), "utf8");
}

export function createSpecificNewsForecast(input, runnerSource = "") {
  const body = forecastBody(input, runnerSource);
  return {...body,forecast_sha256:digestObject(body)};
}

export function verifySpecificNewsForecast(forecast, runnerSource = "") {
  try {
    if (!forecast || typeof forecast !== "object" || Array.isArray(forecast)) return false;
    const {forecast_sha256,...body} = forecast;
    if (typeof forecast_sha256 !== "string" || digestObject(body) !== forecast_sha256) return false;
    if (forecast.schema !== "uho.specific-news-forecast.v1") return false;
    const input = {
      id:forecast.id,
      classification:forecast.classification,
      claim:forecast.claim,
      positive_outcome_rule:forecast.positive_outcome_rule,
      negative_outcome_rule:forecast.negative_outcome_rule,
      indeterminate_rule:forecast.indeterminate_rule,
      registered_at_utc:forecast.registered_at_utc,
      resolution_deadline_utc:forecast.resolution_deadline_utc,
      probability_integer:forecast.probability_integer,
      probability_scale_integer:forecast.probability_scale_integer,
      probability_method:forecast.probability_method,
      reference_probability_integer:forecast.reference_probability_integer,
      reference_method:forecast.reference_method,
      source_refs:forecast.source_refs
    };
    return canonical(createSpecificNewsForecast(input,runnerSource)) === canonical(forecast);
  } catch { return false; }
}

function outcomeBody(outcome, forecast) {
  if (!outcome || typeof outcome !== "object" || Array.isArray(outcome)) throw Error("outcome record required");
  if (outcome.schema !== "uho.specific-news-outcome.v1") throw Error("specific-news outcome schema mismatch");
  if (outcome.forecast_id !== forecast.id) throw Error("outcome forecast ID mismatch");
  const observedAt = nonempty(outcome.observed_at_utc, "outcome observation time");
  if (parseUtc(observedAt, "outcome observation time") < parseUtc(forecast.resolution_deadline_utc, "resolution deadline")) {
    throw Error("outcome cannot be scored before the registered deadline");
  }
  const result = outcome.outcome_integer;
  if (!["0","1","INDETERMINATE"].includes(result)) throw Error("outcome must be zero, one, or INDETERMINATE");
  const adjudication = nonempty(outcome.adjudication, "outcome adjudication label");
  if (result === "INDETERMINATE") {
    if (outcome.evidence_url !== null || outcome.evidence_sha256 !== null) throw Error("indeterminate outcome cannot include a qualifying evidence locator");
    return {
      schema:"uho.specific-news-outcome.v1",
      forecast_id:forecast.id,
      observed_at_utc:observedAt,
      outcome_integer:result,
      adjudication,
      evidence_url:null,
      evidence_sha256:null
    };
  }
  const url = nonempty(outcome.evidence_url, "outcome evidence URL");
  let parsed;
  try { parsed = new URL(url); } catch { throw Error("outcome evidence URL is invalid"); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.hash) throw Error("outcome evidence URL must be a credential-free HTTPS locator without a fragment");
  const evidenceHash = outcome.evidence_sha256;
  if (typeof evidenceHash !== "string" || !HASH64.test(evidenceHash)) throw Error("outcome evidence SHA-256 required");
  return {
    schema:"uho.specific-news-outcome.v1",
    forecast_id:forecast.id,
    observed_at_utc:observedAt,
    outcome_integer:result,
    adjudication,
    evidence_url:url,
    evidence_sha256:evidenceHash
  };
}

function scoreBody(forecast, outcome, runnerSource) {
  if (!verifySpecificNewsForecast(forecast, runnerSource)) throw Error("forecast replay failed before outcome scoring");
  const normalizedOutcome = outcomeBody(outcome, forecast);
  if (typeof runnerSource !== "string") throw Error("runner source must be text");
  const resolved = normalizedOutcome.outcome_integer !== "INDETERMINATE";
  const probability = BigInt(forecast.probability_integer);
  const baseline = BigInt(forecast.reference_probability_integer);
  const truth = resolved ? BigInt(normalizedOutcome.outcome_integer) * PROBABILITY_SCALE : null;
  const loss = resolved ? (probability - truth) ** 2n : null;
  const baselineLoss = resolved ? (baseline - truth) ** 2n : null;
  return {
    schema:"uho.specific-news-score-certificate.v1",
    claim_scope:"SPECIFIC_NEWS_EVENT_OCCURRENCE",
    forecast_sha256:forecast.forecast_sha256,
    score_status:resolved ? "RESOLVED" : "INDETERMINATE",
    forecast_probability_integer:forecast.probability_integer,
    reference_probability_integer:forecast.reference_probability_integer,
    probability_scale_integer:PROBABILITY_SCALE.toString(),
    brier_squared_error_integer:loss?.toString() ?? null,
    reference_brier_squared_error_integer:baselineLoss?.toString() ?? null,
    forecast_beats_reference:resolved && loss < baselineLoss,
    outcome:normalizedOutcome,
    outcome_attestation:"SOURCE_LOCATOR_AND_SUPPLIED_HASH_ONLY_NOT_AUTHENTICATED",
    evaluator_source_sha256:sha256(sourceCode()),
    runner_source_sha256:sha256(runnerSource)
  };
}

export function createSpecificNewsScore(forecast, outcome, runnerSource = "") {
  const body = scoreBody(forecast,outcome,runnerSource);
  return {...body,score_sha256:digestObject(body)};
}

export function verifySpecificNewsScore(score, forecast, outcome, runnerSource = "") {
  try {
    if (!score || typeof score !== "object" || Array.isArray(score)) return false;
    const {score_sha256,...body} = score;
    if (typeof score_sha256 !== "string" || digestObject(body) !== score_sha256) return false;
    if (score.schema !== "uho.specific-news-score-certificate.v1") return false;
    return canonical(createSpecificNewsScore(forecast,outcome,runnerSource)) === canonical(score);
  } catch { return false; }
}

export function aggregateSpecificNewsScores(scores) {
  if (!Array.isArray(scores) || !scores.length) throw Error("at least one story score certificate is required");
  const seen = new Set();
  let forecastLoss = 0n, referenceLoss = 0n, resolved = 0n, indeterminate = 0n;
  for (const score of scores) {
    if (!score || typeof score !== "object" || score.schema !== "uho.specific-news-score-certificate.v1") throw Error("story score certificate required");
    const {score_sha256,...body} = score;
    if (typeof score_sha256 !== "string" || digestObject(body) !== score_sha256) throw Error("story score certificate hash mismatch");
    if (score.claim_scope !== "SPECIFIC_NEWS_EVENT_OCCURRENCE" || !HASH64.test(score.forecast_sha256)) throw Error("story score scope or forecast digest mismatch");
    if (integer(score.probability_scale_integer,"score probability scale") !== PROBABILITY_SCALE) throw Error("story score probability scale mismatch");
    const probability = integer(score.forecast_probability_integer,"scored forecast probability",PROBABILITY_SCALE);
    const reference = integer(score.reference_probability_integer,"scored reference probability",PROBABILITY_SCALE);
    if (!HASH64.test(score.evaluator_source_sha256) || !HASH64.test(score.runner_source_sha256)) throw Error("story score source digest missing");
    if (score.outcome_attestation !== "SOURCE_LOCATOR_AND_SUPPLIED_HASH_ONLY_NOT_AUTHENTICATED") throw Error("story score evidence attestation mismatch");
    const outcome = score.outcome;
    if (!outcome || outcome.schema !== "uho.specific-news-outcome.v1") throw Error("story score outcome record required");
    const id = nonempty(outcome.forecast_id,"scored forecast ID");
    parseUtc(outcome.observed_at_utc,"score outcome observation time");
    nonempty(outcome.adjudication,"score outcome adjudication");
    if (seen.has(id)) throw Error("duplicate forecast ID in score set");
    seen.add(id);
    if (score.score_status === "INDETERMINATE") {
      if (outcome.outcome_integer !== "INDETERMINATE" || outcome.evidence_url !== null || outcome.evidence_sha256 !== null || score.brier_squared_error_integer !== null || score.reference_brier_squared_error_integer !== null || score.forecast_beats_reference !== false) throw Error("indeterminate score fields disagree");
      indeterminate++;
      continue;
    }
    if (score.score_status !== "RESOLVED") throw Error("unknown story score status");
    if (!["0","1"].includes(outcome.outcome_integer)) throw Error("resolved score outcome must be zero or one");
    const evidenceUrl = nonempty(outcome.evidence_url,"score evidence URL");
    let parsedEvidence;
    try { parsedEvidence = new URL(evidenceUrl); } catch { throw Error("score evidence URL is invalid"); }
    if (parsedEvidence.protocol !== "https:" || parsedEvidence.username || parsedEvidence.password || parsedEvidence.hash || !HASH64.test(outcome.evidence_sha256)) throw Error("score evidence locator or digest is invalid");
    const truth = BigInt(outcome.outcome_integer) * PROBABILITY_SCALE;
    const expectedLoss = (probability - truth) ** 2n;
    const expectedReferenceLoss = (reference - truth) ** 2n;
    const actualLoss = integer(score.brier_squared_error_integer,"forecast Brier loss");
    const actualReferenceLoss = integer(score.reference_brier_squared_error_integer,"reference Brier loss");
    if (actualLoss !== expectedLoss || actualReferenceLoss !== expectedReferenceLoss || score.forecast_beats_reference !== (expectedLoss < expectedReferenceLoss)) throw Error("story score arithmetic does not replay");
    forecastLoss += actualLoss;
    referenceLoss += actualReferenceLoss;
    resolved++;
  }
  const body = {
    schema:"uho.specific-news-score-aggregate.v1",
    claim_scope:"SPECIFIC_NEWS_EVENT_OCCURRENCE",
    score_certificate_sha256s:scores.map(score => score.score_sha256),
    resolved_forecast_count_integer:resolved.toString(),
    indeterminate_forecast_count_integer:indeterminate.toString(),
    forecast_brier_loss_sum_integer:forecastLoss.toString(),
    reference_brier_loss_sum_integer:referenceLoss.toString(),
    forecast_beats_reference:resolved > 0n && forecastLoss < referenceLoss
  };
  return {...body,aggregate_sha256:digestObject(body)};
}

export function verifySpecificNewsScoreAggregate(aggregate, scores) {
  try {
    if (!aggregate || typeof aggregate !== "object" || Array.isArray(aggregate)) return false;
    return canonical(aggregateSpecificNewsScores(scores)) === canonical(aggregate);
  } catch { return false; }
}
