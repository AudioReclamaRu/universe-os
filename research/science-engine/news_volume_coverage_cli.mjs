import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdtempSync,mkdirSync,readdirSync,readFileSync,rmdirSync,unlinkSync,writeFileSync} from "node:fs";
import {basename,join} from "node:path";
import {tmpdir} from "node:os";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {createUhoScannerHealthCertificate} from "./scanner_health.mjs";
import {createUhoVolumeForecast} from "./news_evaluation.mjs";
import {createUhoVolumeCoverageCertificate,verifyUhoVolumeCoverageCertificate} from "./news_volume_coverage.mjs";

function normalizedHash(text){return createHash("sha256").update(text.replace(/\r\n/g,"\n"),"utf8").digest("hex");}
function healthRow(id,source,started,completed,failed=false){
  const attempt={feed_url_sha256:normalizedHash("synthetic-feed:"+source),outcome:failed?"HTTP_FAIL":"HTTP_OK",http_status_integer:failed?"429":"200",parsed_entry_count_integer:failed?"0":"1",parse_warning:false,processing_warning:false,error_kind:failed?"http_429":null};
  return {schema:"uho.scanner-health.v2",scan_cycle_id:id,process_id_integer:"7",source,started_at_utc:started,completed_at_utc:completed,source_state:failed?"FAILED":"COMPLETE",expected_feed_count_integer:"1",attempted_feed_count_integer:"1",unattempted_feed_count_integer:"0",successful_feed_count_integer:failed?"0":"1",failed_feed_count_integer:failed?"1":"0",parse_warning_count_integer:"0",processing_warning_count_integer:"0",parsed_entry_count_integer:failed?"0":"1",candidate_event_count_integer:"0",inserted_event_count_integer:"0",event_write_state:"NO_CANDIDATES",feed_results:[attempt],upstream_attestation:"HTTP_AND_FEED_PARSER_STATUS_ONLY"};
}
function event(day,index){
  const published=Date.parse(day+"T12:00:00Z");
  return {hash:index.toString(16).padStart(32,"0"),category:"science",source_publish_time:String(published),ingestion_time:day+"T12:01:00Z"};
}
function makeFixture({failLastSource=false}={}){
  const expectedSources=["source-a","source-b"];
  const producerHashes={"real_scanner.py":normalizedHash("synthetic scanner"),"scanner_scheduler.py":normalizedHash("synthetic scheduler")};
  const scannerRunnerSource="synthetic scanner-health runner source";
  const volumeRunnerSource=readFileSync(new URL("./news_evaluation_cli.mjs",import.meta.url),"utf8");
  const coverageRunnerSource=readFileSync(new URL(import.meta.url),"utf8");
  const eventRows=[];
  for(let day=1;day<=7;day++) eventRows.push(event(`2026-01-${String(day).padStart(2,"0")}`,day));
  const eventLog=eventRows.map(row=>JSON.stringify(row)).join("\n")+"\n";
  const forecast=createUhoVolumeForecast(eventLog,"synthetic Uho event producer",{asOf:"2026-01-08T10:00:00Z",startDay:"2026-01-09",endDay:"2026-01-09",categories:["science"],historyDays:7},volumeRunnerSource);
  const logLines=[],certificates=[];
  let serial=1;
  for(let day=1;day<=7;day++){
    const date=`2026-01-${String(day).padStart(2,"0")}`;
    for(let hour=0;hour<24;hour++){
      const id=serial.toString(16).padStart(32,"0");
      const hh=String(hour).padStart(2,"0");
      const start=`${date}T${hh}:00:00Z`,end=`${date}T${hh}:00:01Z`;
      logLines.push(JSON.stringify(healthRow(id,expectedSources[0],start,end)));
      logLines.push(JSON.stringify(healthRow(id,expectedSources[1],start,end,failLastSource&&day===7&&hour===23)));
      const snapshot=logLines.join("\n")+"\n";
      certificates.push(createUhoScannerHealthCertificate(snapshot,id,expectedSources,producerHashes,scannerRunnerSource));
      serial++;
    }
  }
  return {expectedSources,producerHashes,scannerRunnerSource,coverageRunnerSource,forecast,rawHealthLog:logLines.join("\n")+"\n",certificates};
}
function assertNoFractionalNumbers(value){
  if(typeof value==="number") assert(Number.isSafeInteger(value),"coverage certificate numeric fields must be safe integers");
  if(Array.isArray(value)) return value.forEach(assertNoFractionalNumbers);
  if(value&&typeof value==="object") for(const [key,nested] of Object.entries(value)){
    if(key.endsWith("_integer")){assert.equal(typeof nested,"string");assert.match(nested,/^(0|[1-9][0-9]*)$/);}
    assertNoFractionalNumbers(nested);
  }
}
function runTests(){
  const fixture=makeFixture();
  const args=[fixture.forecast,fixture.rawHealthLog,fixture.certificates,fixture.expectedSources,fixture.producerHashes,fixture.scannerRunnerSource,{},fixture.coverageRunnerSource];
  const coverage=createUhoVolumeCoverageCertificate(...args);
  assert.equal(coverage.coverage_status,"POLICY_MET");
  assert.equal(coverage.scoreability,"COVERAGE_POLICY_MET_NOT_SOURCE_COMPLETENESS_PROOF");
  assert.equal(coverage.forecast_attestation,"HASH_AND_SCHEMA_CHECK_ONLY_FORECAST_REPLAY_SEPARATE");
  assert.equal(coverage.training_day_count_integer,"7");
  assert(coverage.daily_coverage.every(day=>day.status==="PASS"&&day.scan_cycles_integer==="24"));
  assert.equal(verifyUhoVolumeCoverageCertificate(coverage,...args),true);
  assertNoFractionalNumbers(coverage);
  assert(!JSON.stringify(coverage).includes("synthetic-feed"));
  assert(!JSON.stringify(coverage).includes("title"));

  const appended=fixture.rawHealthLog+JSON.stringify({schema:"uho.scanner-health.v1",source:"legacy"})+"\n";
  assert.equal(verifyUhoVolumeCoverageCertificate(coverage,fixture.forecast,appended,fixture.certificates,fixture.expectedSources,fixture.producerHashes,fixture.scannerRunnerSource,{},fixture.coverageRunnerSource),true);
  const gapBlocked=createUhoVolumeCoverageCertificate(fixture.forecast,fixture.rawHealthLog,fixture.certificates,fixture.expectedSources,fixture.producerHashes,fixture.scannerRunnerSource,{maximumGapSecondsInteger:"3598"},fixture.coverageRunnerSource);
  assert.equal(gapBlocked.daily_coverage[0].status,"NOT_SCOREABLE");
  assert(gapBlocked.daily_coverage[0].blockers.includes("SCAN_GAP_EXCEEDS_POLICY"));
  const missingCertificates=fixture.certificates.slice(1);
  const missing=createUhoVolumeCoverageCertificate(fixture.forecast,fixture.rawHealthLog,missingCertificates,fixture.expectedSources,fixture.producerHashes,fixture.scannerRunnerSource,{},fixture.coverageRunnerSource);
  assert(missing.daily_coverage.some(day=>day.blockers.includes("SCAN_CERTIFICATE_MISSING_OR_INVALID")));

  const partialFixture=makeFixture({failLastSource:true});
  const partial=createUhoVolumeCoverageCertificate(partialFixture.forecast,partialFixture.rawHealthLog,partialFixture.certificates,partialFixture.expectedSources,partialFixture.producerHashes,partialFixture.scannerRunnerSource,{},partialFixture.coverageRunnerSource);
  assert.equal(partial.daily_coverage.at(-1).status,"NOT_SCOREABLE");
  assert(partial.daily_coverage.at(-1).blockers.includes("ONE_OR_MORE_SOURCES_NOT_COMPLETE"));
  const changed=structuredClone(coverage);changed.daily_coverage[0].status="NOT_SCOREABLE";
  assert.equal(verifyUhoVolumeCoverageCertificate(changed,...args),false);
  assert.throws(()=>createUhoVolumeCoverageCertificate({...fixture.forecast,forecast_sha256:"a".repeat(64)},fixture.rawHealthLog,fixture.certificates,fixture.expectedSources,fixture.producerHashes,fixture.scannerRunnerSource,{},fixture.coverageRunnerSource),/forecast digest/i);
  const temp=mkdtempSync(join(tmpdir(),"uho-volume-coverage-"));
  const certDir=join(temp,"certificates");mkdirSync(certDir);
  const forecastPath=join(temp,"forecast.json"),logPath=join(temp,"scan-log.jsonl"),scannerRunnerPath=join(temp,"scanner-health-cli.mjs"),codeA=join(temp,"real_scanner.py"),codeB=join(temp,"scanner_scheduler.py"),coveragePath=join(temp,"coverage.json");
  try{
    writeFileSync(forecastPath,JSON.stringify(fixture.forecast),"utf8");
    writeFileSync(logPath,fixture.rawHealthLog,"utf8");
    writeFileSync(scannerRunnerPath,fixture.scannerRunnerSource,"utf8");
    writeFileSync(codeA,"synthetic scanner","utf8");
    writeFileSync(codeB,"synthetic scheduler","utf8");
    for(const certificate of fixture.certificates) writeFileSync(join(certDir,certificate.scan_cycle_id+".json"),JSON.stringify(certificate),"utf8");
    const cli=fileURLToPath(import.meta.url),sources=fixture.expectedSources.join(","),codeFiles=codeA+";"+codeB;
    const assessed=execFileSync(process.execPath,[cli,"assess",forecastPath,logPath,certDir,sources,codeFiles,scannerRunnerPath,coveragePath,"3600","5400"],{encoding:"utf8"});
    assert.equal(JSON.parse(assessed).coverage_status,"POLICY_MET");
    assert.equal(JSON.parse(readFileSync(coveragePath,"utf8")).coverage_status,"POLICY_MET");
    assert.equal(execFileSync(process.execPath,[cli,"verify",forecastPath,logPath,certDir,sources,codeFiles,scannerRunnerPath,coveragePath,"3600","5400"],{encoding:"utf8"}).trim(),"PASS");
  }finally{
    for(const name of readdirSync(certDir)) unlinkSync(join(certDir,name));
    rmdirSync(certDir);
    for(const path of [forecastPath,logPath,scannerRunnerPath,codeA,codeB,coveragePath]) try{unlinkSync(path)}catch{}
    rmdirSync(temp);
  }
  console.log("Uho volume coverage: scan replay, per-day source and gap gates, append-only and tamper checks passed");
}
function producerHashes(paths){
  const result={};
  for(const path of paths){const name=basename(path);if(Object.hasOwn(result,name))throw Error("duplicate scanner source basename");result[name]=normalizedHash(readFileSync(path,"utf8"));}
  return result;
}
function readCertificates(directory){
  return readdirSync(directory,{withFileTypes:true}).filter(entry=>entry.isFile()&&/^[0-9a-f]{32}\.json$/i.test(entry.name)).map(entry=>JSON.parse(readFileSync(join(directory,entry.name),"utf8")));
}
const args=process.argv.slice(2),command=args[0];
if(command==="test") runTests();
else if(command==="assess"||command==="verify"){
  if(args.length<8||args.length>10) throw Error("usage: node news_volume_coverage_cli.mjs assess FORECAST.json SCAN_LOG.jsonl CERT_DIR EXPECTED_SOURCES_CSV PRODUCER_FILES_SEMICOLON_LIST SCANNER_HEALTH_CLI.mjs OUTPUT.json [EXPECTED_INTERVAL_SECONDS] [MAX_GAP_SECONDS] | verify FORECAST.json SCAN_LOG.jsonl CERT_DIR EXPECTED_SOURCES_CSV PRODUCER_FILES_SEMICOLON_LIST SCANNER_HEALTH_CLI.mjs COVERAGE.json [EXPECTED_INTERVAL_SECONDS] [MAX_GAP_SECONDS]");
  const forecast=JSON.parse(readFileSync(args[1],"utf8"));
  const raw=readFileSync(args[2],"utf8");
  const certs=readCertificates(args[3]);
  const sources=args[4].split(",").map(item=>item.trim()).filter(Boolean);
  const hashes=producerHashes(args[5].split(";").map(item=>item.trim()).filter(Boolean));
  const healthRunner=readFileSync(args[6],"utf8");
  const target=args[7];
  const options={expectedIntervalSecondsInteger:args[8]??"3600",maximumGapSecondsInteger:args[9]??"5400"};
  const runner=readFileSync(fileURLToPath(import.meta.url),"utf8");
  if(command==="assess"){
    const coverage=createUhoVolumeCoverageCertificate(forecast,raw,certs,sources,hashes,healthRunner,options,runner);
    writeFileSync(target,JSON.stringify(coverage,null,2)+"\n","utf8");
    console.log(JSON.stringify({coverage_status:coverage.coverage_status,scoreability:coverage.scoreability,coverage_certificate_sha256:coverage.coverage_certificate_sha256}));
  }else{
    const coverage=JSON.parse(readFileSync(target,"utf8"));
    const valid=verifyUhoVolumeCoverageCertificate(coverage,forecast,raw,certs,sources,hashes,healthRunner,options,runner);
    console.log(valid?"PASS":"FAIL");
    process.exitCode=valid?0:1;
  }
}else{
  console.log("usage: node research/science-engine/news_volume_coverage_cli.mjs test | assess ... | verify ...");
  process.exitCode=2;
}
