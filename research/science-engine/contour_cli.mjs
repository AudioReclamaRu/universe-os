import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";

const path = new URL("./contour_registry.json",import.meta.url);
const raw = readFileSync(path);
const registry = JSON.parse(raw.toString("utf8"));
const checks = [];
function check(name,condition) {
  if (!condition) throw Error("FAIL " + name);
  checks.push(name);
}
const ids = registry.contours.map(item => item.id);
const byId = new Map(registry.contours.map(item => [item.id,item]));
check("registry schema and unique contour identifiers",
  registry.schema === "tabak.science-contour-registry.v1" && new Set(ids).size === ids.length);
check("ASTRAEA remains receipt-only and outside decision path",
  byId.get("astraea").admission === "RECEIPT_ONLY" &&
  byId.get("astraea").trading_or_decision_path === "UNCHANGED");
check("Giza stays an idealization model and test bench",
  byId.get("giza_lad").status === "SYNTHETIC_DEMONSTRATOR" &&
  byId.get("giza_lad").physical_claim_from_markers_alone === false &&
  byId.get("giza_lad").duplicate_source_database === false);
check("pliability boundary remains a hypothesis with operational gates",
  registry.research_targets.some(item => item.id === "pliability_boundary" &&
    item.status === "ACTIVE_HYPOTHESIS" &&
    item.operational_definition === "NOT_YET_ESTABLISHED" &&
    item.needed_before_computation.includes("negative_control")));
check("HØ is not misrepresented as a live runtime",
  byId.get("hø").status === "DOCUMENTED_NOT_RUNTIME_ATTESTED");
check("UNIVERSE requires scope and source admission",
  byId.get("universe_2").admission === "EXPLICIT_SCOPE_AND_SOURCE_REQUIRED");
check("Uho events remain candidates until evidence review",
  byId.get("uho_planety").admission === "CANDIDATE_ONLY" &&
  byId.get("uho_planety").automatic_scientific_evidence === false);
check("KG branch is visible without inventing a scientific mapping",
  byId.get("kg").parent_id === "uho_planety" &&
  byId.get("kg").status === "OWNER_LABEL_UNMAPPED" &&
  byId.get("kg").admission === "CONTEXT_ONLY");
check("52 branch remains protected and disconnected",
  byId.get("52").status === "PROTECTED_REFERENCE_ONLY" &&
  byId.get("52").read_or_write_integration === false &&
  byId.get("52").admission === "NONE");
check("studio repositories remain private context, not physical measurements",
  byId.get("studio_knowledge_repositories").data_class === "INTERNAL" &&
  byId.get("studio_knowledge_repositories").physical_measurement_admission === false &&
  byId.get("studio_knowledge_repositories").content_copied === false);
check("no source payloads or datasets are embedded",
  !("records" in registry) && !("payload" in registry) &&
  registry.contours.every(item => item.source_payloads_copied !== true && item.content_copied !== true));
const certificate = {
  schema:"tabak.science-contour-certificate.v1",
  result:"PASS",
  registry_sha256:createHash("sha256").update(raw).digest("hex"),
  contours_checked:registry.contours.length,
  targets_checked:registry.research_targets.length,
  checks
};
console.log(JSON.stringify({suite:"Cross-project contour boundaries",passed:checks.length,certificate},null,2));
