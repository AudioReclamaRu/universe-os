import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdtempSync,readFileSync,rmdirSync,unlinkSync,writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {auditUhoNewsProvenance,verifyUhoNewsProvenanceAudit} from "./news_provenance.mjs";

function hashFor(title,source) {
  return createHash("md5").update(title.toLowerCase().trim()+source,"utf8").digest("hex");
}

function row(title,source,ingestion,extra={}) {
  return {
    hash:hashFor(title,source),title,source,date:"2026-01-01",category:"crypto",
    source_publish_time:1767225600000,source_publish_time_precision:"second",
    ingestion_time:ingestion,
    ...extra
  };
}

function assertIntegerStrings(value) {
  if (Array.isArray(value)) return value.forEach(assertIntegerStrings);
  if (value && typeof value === "object") {
    for (const [key,nested] of Object.entries(value)) {
      if (key.endsWith("_integer") && typeof nested !== "object") {
        assert.equal(typeof nested,"string",`${key} must be a string`);
        assert.match(nested,/^(0|[1-9][0-9]*)$/,`${key} must be a nonnegative integer string`);
      }
      assertIntegerStrings(nested);
    }
    return;
  }
  if (typeof value === "number") assert(Number.isSafeInteger(value),"certificate must not contain fractions");
}

function producerSources(paths) {
  const sources={};
  for(const path of paths) {
    const name=path.split(/[\\/]/).at(-1);
    if(sources[name]!==undefined) throw Error("producer source basenames must be unique");
    sources[name]=readFileSync(path,"utf8");
  }
  return sources;
}

function runTests() {
  const runnerSource=readFileSync(new URL(import.meta.url),"utf8");
  const good=row(" Synthetic title ","test-source","2026-01-01T00:00:03.123456Z");
  const duplicate={...good,ingestion_time:"2026-01-01T00:00:04Z"};
  const naive=row("Naive title","test-source","2026-01-01T00:00:05");
  const unknownPrecision=row("Unknown precision","test-source","2026-01-01T00:00:06Z",{source_publish_time_precision:undefined});
  const early=row("Early ingestion","test-source","2025-12-31T23:59:59Z");
  const missingHash={...row("Missing hash","test-source","2026-01-01T00:00:07Z"),hash:"not-an-md5"};
  const records=[good,duplicate,naive,unknownPrecision,early,missingHash];
  const raw=records.map(record=>JSON.stringify(record)).join("\n")+"\n";
  const certificate=auditUhoNewsProvenance(raw,runnerSource);
  assert.equal(certificate.row_count_integer,"6");
  assert.equal(certificate.row_disposition_counts_integer.STRICT_UTC_Z,"1");
  assert.equal(certificate.row_disposition_counts_integer.LEGACY_UTC_NAIVE_ASSUMED,"1");
  assert.equal(certificate.row_disposition_counts_integer.MISSING_OR_UNSUPPORTED_PUBLISH_PRECISION,"1");
  assert.equal(certificate.row_disposition_counts_integer.INGESTION_PRECEDES_PUBLICATION,"1");
  assert.equal(certificate.row_disposition_counts_integer.DUPLICATE_HASH,"1");
  assert.equal(certificate.row_disposition_counts_integer.INVALID_HASH,"1");
  assert.equal(certificate.hash_lineage_counts_integer.REAL_SCANNER_TITLE_SOURCE_FORMULA,"5");
  assert.equal(certificate.hash_lineage_counts_integer.UNVERIFIABLE_HASH,"1");
  assert.equal(verifyUhoNewsProvenanceAudit(certificate,raw,runnerSource),true);
  assert.equal(verifyUhoNewsProvenanceAudit(certificate,raw+JSON.stringify(row("Later append","test-source","2026-01-01T00:00:08Z"))+"\n",runnerSource),true);
  assert.equal(verifyUhoNewsProvenanceAudit(certificate,raw.replace("2026-01-01T00:00:03.123456Z","2026-01-01T00:00:02.123456Z"),runnerSource),false);
  const tampered=structuredClone(certificate);
  tampered.row_disposition_counts_integer.STRICT_UTC_Z="2";
  assert.equal(verifyUhoNewsProvenanceAudit(tampered,raw,runnerSource),false);
  assertIntegerStrings(certificate);

  const temp=mkdtempSync(join(tmpdir(),"uho-news-provenance-"));
  const inputPath=join(temp,"events.jsonl"),certificatePath=join(temp,"audit.json");
  const cli=fileURLToPath(import.meta.url);
  try {
    writeFileSync(inputPath,raw,"utf8");
    const summary=JSON.parse(execFileSync(process.execPath,[cli,"audit",inputPath,certificatePath],{encoding:"utf8"}));
    const cliCertificate=JSON.parse(readFileSync(certificatePath,"utf8"));
    assert.equal(summary.certificate_sha256,cliCertificate.certificate_sha256);
    assert.equal(execFileSync(process.execPath,[cli,"verify",inputPath,certificatePath],{encoding:"utf8"}).trim(),"PASS");
  } finally {
    try { unlinkSync(inputPath); } catch {}
    try { unlinkSync(certificatePath); } catch {}
    rmdirSync(temp);
  }
  console.log("UHO news provenance audit: precision, timezone, hash lineage, and append-only replay passed");
}

const args=process.argv.slice(2);
if(args[0]==="test") {
  runTests();
} else if(args[0]==="audit") {
  if(args.length<3) throw Error("usage: news_provenance_cli.mjs audit EVENTS.jsonl CERTIFICATE.json [PRODUCER.py...]");
  const raw=readFileSync(args[1],"utf8");
  const runner=readFileSync(fileURLToPath(import.meta.url),"utf8");
  const certificate=auditUhoNewsProvenance(raw,runner,producerSources(args.slice(3)));
  writeFileSync(args[2],JSON.stringify(certificate,null,2)+"\n","utf8");
  process.stdout.write(JSON.stringify({schema:certificate.schema,row_count_integer:certificate.row_count_integer,certificate_sha256:certificate.certificate_sha256})+"\n");
} else if(args[0]==="verify") {
  if(args.length<3) throw Error("usage: news_provenance_cli.mjs verify EVENTS.jsonl CERTIFICATE.json [PRODUCER.py...]");
  const raw=readFileSync(args[1],"utf8");
  const certificate=JSON.parse(readFileSync(args[2],"utf8"));
  const runner=readFileSync(fileURLToPath(import.meta.url),"utf8");
  const valid=verifyUhoNewsProvenanceAudit(certificate,raw,runner,producerSources(args.slice(3)));
  process.stdout.write(valid?"PASS\n":"FAIL\n");
  process.exitCode=valid?0:1;
} else {
  console.log("usage: news_provenance_cli.mjs test | audit EVENTS.jsonl CERTIFICATE.json [PRODUCER.py...] | verify EVENTS.jsonl CERTIFICATE.json [PRODUCER.py...]");
  process.exitCode=2;
}
