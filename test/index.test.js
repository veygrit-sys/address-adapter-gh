import assert from "node:assert/strict";
import test from "node:test";

import {
  GHANA_STAGE_IDS,
  classifyGhanaDigitalAddress,
  evaluateGhanaAddress,
  lookupGhanaAdminCandidates,
  normalizeGhanaAddressText,
  parseGeoNamesGhanaDump,
  parseGhanaAddressSyntax,
  parseHdxGhanaAdminGeoJson,
  searchGhanaLocalityCandidates,
} from "../src/index.js";
import { SYNTHETIC_GEONAMES_TSV, SYNTHETIC_HDX_GEOJSON } from "../fixtures/synthetic.js";

const OBSERVED_AT = "2026-08-06T04:30:00.000Z";

const HDX_METADATA = Object.freeze({
  source: "https://data.humdata.org/dataset/dc4c17cf-59d9-478c-b2b7-acd889241194/resource/e5f9142e-90ae-415c-a436-9b14e65c403f/download/gha_admin_boundaries.geojson.zip",
  sourceLicense: "Creative Commons Attribution for Intergovernmental Organisations (CC BY-IGO)",
  provider: "Ghana Statistical Services (GSS)",
  resourceId: "e5f9142e-90ae-415c-a436-9b14e65c403f",
  attribution: "Source: GSS via HDX, CC BY-IGO; modified by Veygrit to remove geometry.",
  observedAt: OBSERVED_AT,
  retrievedAt: OBSERVED_AT,
  sourceVersion: "synthetic-v1",
  sha256: "a".repeat(64),
});

const GEONAMES_METADATA = Object.freeze({
  source: "https://download.geonames.org/export/dump/GH.zip",
  sourceLicense: "CC BY 4.0",
  provider: "GeoNames",
  attribution: "Source: GeoNames, CC BY 4.0; modified by Veygrit to retain locality candidates only.",
  observedAt: OBSERVED_AT,
  retrievedAt: OBSERVED_AT,
  sourceVersion: "synthetic-v1",
  sha256: "b".repeat(64),
});

function indexes() {
  return {
    adminIndex: parseHdxGhanaAdminGeoJson(SYNTHETIC_HDX_GEOJSON, HDX_METADATA),
    localityIndex: parseGeoNamesGhanaDump(SYNTHETIC_GEONAMES_TSV, GEONAMES_METADATA),
  };
}

test("declares the seven validation stages in the required order", () => {
  assert.deepEqual(GHANA_STAGE_IDS, [
    "character-normalization",
    "address-parsing",
    "administrative-area-match",
    "postal-code-match",
    "geographic-match",
    "premise-unit-assessment",
    "deliverability-assessment",
  ]);
});

test("normalizes Unicode, unsafe controls, dashes, apostrophes and whitespace", () => {
  assert.equal(normalizeGhanaAddressText("  Ｐｌｏｔ\u202E １２–１４  O’Neil  "), "Plot 12-14 O'Neil");
});

test("classifies a synthetic two-character digital-address shape", () => {
  const result = classifyGhanaDigitalAddress("ZZ-123-4567");
  assert.equal(result.structuralMatch, true);
  assert.equal(result.districtPrefix, "ZZ");
  assert.equal(result.postcode, "ZZ-123");
  assert.equal(result.canonical, "ZZ-123-4567");
});

test("classifies and canonicalizes a compact synthetic three-character shape", () => {
  const result = classifyGhanaDigitalAddress("zzz1234567");
  assert.equal(result.structuralMatch, true);
  assert.equal(result.districtPrefix, "ZZZ");
  assert.equal(result.canonical, "ZZZ-123-4567");
  assert.equal(result.separatorNormalized, true);
});

test("rejects malformed and all-zero synthetic digital-address values", () => {
  assert.equal(classifyGhanaDigitalAddress("Z-123-4567").structuralMatch, false);
  assert.equal(classifyGhanaDigitalAddress("ZZ-000-0000").structuralMatch, false);
  assert.equal(classifyGhanaDigitalAddress("ZZ-12-4567").structuralMatch, false);
});

test("requires exact HDX provenance and attribution gates", () => {
  assert.throws(
    () => parseHdxGhanaAdminGeoJson(SYNTHETIC_HDX_GEOJSON, { ...HDX_METADATA, sourceLicense: "unknown" }),
    /Unexpected HDX licence/,
  );
  assert.throws(
    () => parseHdxGhanaAdminGeoJson(SYNTHETIC_HDX_GEOJSON, { ...HDX_METADATA, attribution: "GSS only" }),
    /attribution must include CC BY/,
  );
});

test("parses only minimized HDX administrative fields", () => {
  const index = indexes().adminIndex;
  assert.equal(index.records.length, 2);
  assert.deepEqual(index.records.map(({ level }) => level), [1, 2]);
  assert.equal(index.records[1].district, "Sample Municipal");
  assert.equal("geometry" in index.records[1], false);
  assert.equal("center_lat" in index.records[0], false);
  assert.ok(index.excludedFields.includes("geometry"));
});

test("matches exact Region and District candidates without suffix dependence", () => {
  const candidates = lookupGhanaAdminCandidates(indexes().adminIndex, {
    region: "Example Region",
    district: "Sample Municipal Assembly",
  });
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].districtCode, "GH9901");
  assert.equal(candidates[0].matchedScope, "official-region-district");
  assert.equal(candidates[0].manualReviewRequired, true);
});

test("requires exact GeoNames provenance and attribution gates", () => {
  assert.throws(
    () => parseGeoNamesGhanaDump(SYNTHETIC_GEONAMES_TSV, { ...GEONAMES_METADATA, source: "https://example.invalid/GH.zip" }),
    /Unexpected GeoNames resource URL/,
  );
  assert.throws(
    () => parseGeoNamesGhanaDump(SYNTHETIC_GEONAMES_TSV, { ...GEONAMES_METADATA, attribution: "GeoNames only" }),
    /attribution must include CC BY 4.0/,
  );
});

test("retains only Ghana populated-place rows from GeoNames", () => {
  const index = indexes().localityIndex;
  assert.equal(index.records.length, 1);
  assert.equal(index.records[0].name, "Àpẹẹrẹ Town");
  assert.equal(index.records[0].featureCode, "PPL");
  assert.equal("latitude" in index.records[0], false);
  assert.equal("population" in index.records[0], false);
});

test("searches locality candidates accent-insensitively", () => {
  const candidates = searchGhanaLocalityCandidates(indexes().localityIndex, "apeere");
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].name, "Àpẹẹrẹ Town");
  assert.equal(candidates[0].confidence, 0.62);
  assert.equal(candidates[0].manualReviewRequired, true);
});

test("separates labelled Ghana address components as syntax only", () => {
  const parsed = parseGhanaAddressSyntax({
    addressText: "Plot 12, House 3, Building Demo House, Block B, Gate 2, Floor 1, Unit 4, near Sample School, ZZ-123-4567",
  });
  assert.equal(parsed.plot, "12");
  assert.equal(parsed.houseNumber, "3");
  assert.equal(parsed.building, "Demo House");
  assert.equal(parsed.block, "B");
  assert.equal(parsed.gate, "2");
  assert.equal(parsed.floor, "1");
  assert.equal(parsed.unit, "4");
  assert.equal(parsed.landmarkRelation, "near");
  assert.equal(parsed.landmark, "Sample School");
  assert.equal(parsed.digitalAddress, "ZZ-123-4567");
});

test("keeps P.O. Box prefix, box number and PMB as distinct fields", () => {
  const poBox = parseGhanaAddressSyntax({ addressText: "P.O. Box ZZ 123" });
  const pmb = parseGhanaAddressSyntax({ addressText: "Private Mail Bag 45" });
  assert.equal(poBox.poBoxPrefix, "ZZ");
  assert.equal(poBox.poBox, "123");
  assert.equal(poBox.privateMailBag, null);
  assert.equal(pmb.privateMailBag, "45");
  assert.equal(pmb.poBox, null);
});

test("returns structural digital-address evidence as partial, never matched", () => {
  const result = evaluateGhanaAddress(
    { digitalAddress: "ZZ-123-4567" },
    { observedAt: OBSERVED_AT },
  );
  assert.equal(result.status, "manual-review");
  assert.deepEqual(result.stages.map(({ stage }) => stage), GHANA_STAGE_IDS);
  const stage = result.stages[3];
  assert.equal(stage.status, "partial");
  assert.equal(stage.candidate.canonical, "ZZ-123-4567");
  assert.equal(stage.manualReviewRequired, true);
  assert.ok(result.nonClaims.includes("digital-address-occurrence"));
});

test("combines official admin evidence and separate locality suggestion without promotion", () => {
  const result = evaluateGhanaAddress(
    { region: "Example", district: "Sample", town: "Apeere" },
    { observedAt: OBSERVED_AT, ...indexes() },
  );
  const stage = result.stages[2];
  assert.equal(stage.status, "matched");
  assert.equal(stage.candidate.administrative.district, "Sample Municipal");
  assert.equal(stage.candidate.locality.name, "Àpẹẹrẹ Town");
  assert.equal(stage.manualReviewRequired, true);
  assert.equal(result.status, "manual-review");
});

test("reports an authoritative hierarchy conflict without rejecting an address", () => {
  const result = evaluateGhanaAddress(
    { region: "Wrong Region", district: "Sample Municipal" },
    { observedAt: OBSERVED_AT, ...indexes() },
  );
  assert.equal(result.stages[2].status, "unmatched");
  assert.equal(result.status, "manual-review");
  assert.equal(result.candidateCode, null);
});

test("keeps administrative matching unavailable when no approved index is provided", () => {
  const result = evaluateGhanaAddress(
    { region: "Example Region" },
    { observedAt: OBSERVED_AT },
  );
  assert.equal(result.stages[2].status, "unavailable");
  assert.equal(result.stages[2].source, null);
});

test("keeps administrative matching unknown when an index exists but no hierarchy is supplied", () => {
  const result = evaluateGhanaAddress(
    { town: "Apeere" },
    { observedAt: OBSERVED_AT, ...indexes() },
  );
  assert.equal(result.stages[2].status, "unknown");
  assert.equal(result.stages[2].candidate.name, "Àpẹẹrẹ Town");
});

test("distinguishes invalid and missing digital-address values", () => {
  const invalid = evaluateGhanaAddress({ digitalAddress: "not-a-code" }, { observedAt: OBSERVED_AT });
  const missing = evaluateGhanaAddress({ town: "Synthetic Town" }, { observedAt: OBSERVED_AT });
  assert.equal(invalid.stages[3].status, "unmatched");
  assert.equal(missing.stages[3].status, "unknown");
});

test("never upgrades geography, premise or delivery stages from syntax", () => {
  const result = evaluateGhanaAddress(
    {
      digitalAddress: "ZZ-123-4567",
      plot: "12",
      building: "Example House",
      unit: "4",
      poBox: "123",
    },
    { observedAt: OBSERVED_AT, ...indexes() },
  );
  assert.deepEqual(result.stages.slice(4).map(({ status }) => status), ["unavailable", "unavailable", "unavailable"]);
  assert.ok(result.nonClaims.includes("deliverability"));
});

test("returns unknown for an empty request while preserving all stage evidence fields", () => {
  const result = evaluateGhanaAddress({}, { observedAt: OBSERVED_AT });
  assert.equal(result.status, "unknown");
  assert.equal(result.stages.length, 7);
  for (const stage of result.stages) {
    for (const key of ["status", "source", "observedAt", "confidence", "manualReviewRequired", "reasons", "limitations"]) {
      assert.ok(key in stage, `${stage.stage} is missing ${key}`);
    }
  }
});
