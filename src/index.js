const GHANA_POST_GPS_SOURCE = "https://nas.ghanapostgps.com/";
const GHANA_POST_GPS_HELP = "https://nas.ghanapostgps.com/get-help/";
const GHANA_POST_GPS_TERMS = "https://nas.ghanapostgps.com/terms-and-conditions/";
const HDX_SOURCE = "https://data.humdata.org/dataset/dc4c17cf-59d9-478c-b2b7-acd889241194/resource/e5f9142e-90ae-415c-a436-9b14e65c403f/download/gha_admin_boundaries.geojson.zip";
const HDX_RESOURCE_ID = "e5f9142e-90ae-415c-a436-9b14e65c403f";
const HDX_LICENSE = "Creative Commons Attribution for Intergovernmental Organisations (CC BY-IGO)";
const HDX_PROVIDER = "Ghana Statistical Services (GSS)";
const GEONAMES_SOURCE = "https://download.geonames.org/export/dump/GH.zip";
const GEONAMES_LICENSE = "CC BY 4.0";

export const GHANA_STAGE_IDS = Object.freeze([
  "character-normalization",
  "address-parsing",
  "administrative-area-match",
  "postal-code-match",
  "geographic-match",
  "premise-unit-assessment",
  "deliverability-assessment",
]);

export const GHANA_PROFILE = Object.freeze({
  countryCode: "GH",
  digitalAddressShape: "district-prefix(2-3 alphanumeric)-area(3 digits)-unique-location(4 digits)",
  officialReference: GHANA_POST_GPS_SOURCE,
  officialHelp: GHANA_POST_GPS_HELP,
  officialTerms: GHANA_POST_GPS_TERMS,
  administrativeLevels: Object.freeze(["region", "metropolitan-municipal-or-district-assembly"]),
  candidateFields: Object.freeze([
    "region",
    "district",
    "assemblyType",
    "electoralArea",
    "city",
    "town",
    "village",
    "community",
    "area",
    "estate",
    "neighborhood",
    "road",
    "plot",
    "houseNumber",
    "building",
    "block",
    "gate",
    "floor",
    "unit",
    "poBoxPrefix",
    "poBox",
    "privateMailBag",
    "landmark",
    "digitalAddress",
  ]),
});

function assertText(value, label) {
  if (typeof value !== "string") throw new TypeError(`${label} must be a string`);
  return value;
}

function assertIsoTimestamp(value, label) {
  const text = assertText(value, label);
  if (!text || Number.isNaN(Date.parse(text))) throw new TypeError(`${label} must be an ISO timestamp`);
  return text;
}

function assertSha256(value) {
  const text = assertText(value, "sha256").toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(text)) throw new TypeError("sha256 must contain 64 hexadecimal characters");
  return text;
}

function requireAttribution(value, terms) {
  const text = assertText(value, "attribution");
  for (const term of terms) {
    if (!text.toLocaleLowerCase("en-GH").includes(term.toLocaleLowerCase("en-GH"))) {
      throw new TypeError(`attribution must include ${term}`);
    }
  }
  return text;
}

function hdxEvidence(metadata = {}) {
  if (metadata.source !== HDX_SOURCE) throw new TypeError("Unexpected HDX resource URL");
  if (metadata.sourceLicense !== HDX_LICENSE) throw new TypeError("Unexpected HDX licence");
  if (metadata.provider !== HDX_PROVIDER) throw new TypeError("Unexpected HDX provider attribution");
  if (metadata.resourceId !== HDX_RESOURCE_ID) throw new TypeError("Unexpected HDX resource ID");
  return Object.freeze({
    source: metadata.source,
    sourceKind: "official-open-administrative-data",
    sourceLicense: metadata.sourceLicense,
    provider: metadata.provider,
    resourceId: metadata.resourceId,
    attribution: requireAttribution(metadata.attribution, ["GSS", "CC BY", "modified"]),
    observedAt: assertIsoTimestamp(metadata.observedAt, "observedAt"),
    retrievedAt: assertIsoTimestamp(metadata.retrievedAt, "retrievedAt"),
    sourceVersion: assertText(metadata.sourceVersion, "sourceVersion"),
    sha256: assertSha256(metadata.sha256),
  });
}

function geonamesEvidence(metadata = {}) {
  if (metadata.source !== GEONAMES_SOURCE) throw new TypeError("Unexpected GeoNames resource URL");
  if (metadata.sourceLicense !== GEONAMES_LICENSE) throw new TypeError("Unexpected GeoNames licence");
  if (metadata.provider !== "GeoNames") throw new TypeError("Unexpected GeoNames provider");
  return Object.freeze({
    source: metadata.source,
    sourceKind: "open-locality-candidate-data",
    sourceLicense: metadata.sourceLicense,
    provider: metadata.provider,
    attribution: requireAttribution(metadata.attribution, ["GeoNames", "CC BY 4.0", "modified"]),
    observedAt: assertIsoTimestamp(metadata.observedAt, "observedAt"),
    retrievedAt: assertIsoTimestamp(metadata.retrievedAt, "retrievedAt"),
    sourceVersion: assertText(metadata.sourceVersion, "sourceVersion"),
    sha256: assertSha256(metadata.sha256),
  });
}

export function normalizeGhanaAddressText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/[‐‑‒–—―−]/g, "-")
    .replace(/[‘’‛`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function searchKey(value) {
  return normalizeGhanaAddressText(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "")
    .toLocaleLowerCase("en-GH");
}

function adminSearchKey(value) {
  return searchKey(value)
    .replace(/region$/, "")
    .replace(/metropolitanassembly$/, "")
    .replace(/municipalassembly$/, "")
    .replace(/districtassembly$/, "")
    .replace(/metropolitan$/, "")
    .replace(/municipal$/, "")
    .replace(/district$/, "");
}

export function classifyGhanaDigitalAddress(value) {
  const raw = String(value ?? "");
  const compact = normalizeGhanaAddressText(value).toLocaleUpperCase("en-GH").replace(/[\s-]/g, "");
  const match = compact.match(/^([A-Z][A-Z0-9]{1,2})(\d{3})(\d{4})$/);
  const structuralMatch = Boolean(match) && !/^0+$/.test(`${match?.[2] || ""}${match?.[3] || ""}`);
  return Object.freeze({
    raw,
    compact,
    structuralMatch,
    districtPrefix: structuralMatch ? match[1] : null,
    areaCode: structuralMatch ? match[2] : null,
    uniqueLocationCode: structuralMatch ? match[3] : null,
    postcode: structuralMatch ? `${match[1]}-${match[2]}` : null,
    canonical: structuralMatch ? `${match[1]}-${match[2]}-${match[3]}` : null,
    separatorNormalized: structuralMatch ? normalizeGhanaAddressText(value).toLocaleUpperCase("en-GH") !== `${match[1]}-${match[2]}-${match[3]}` : false,
  });
}

function parseCollection(value) {
  const collection = typeof value === "string" ? JSON.parse(value) : value;
  if (!collection || collection.type !== "FeatureCollection" || !Array.isArray(collection.features)) {
    throw new TypeError("Each HDX input must be a GeoJSON FeatureCollection");
  }
  return collection;
}

function cleanProperty(value) {
  const text = normalizeGhanaAddressText(value);
  return text || null;
}

export function parseHdxGhanaAdminGeoJson(input, metadata) {
  const evidence = hdxEvidence(metadata);
  const collections = (Array.isArray(input) ? input : [input]).map(parseCollection);
  const records = [];
  const seen = new Set();
  for (const collection of collections) {
    for (const feature of collection.features) {
      const properties = feature?.properties || {};
      if (cleanProperty(properties.adm0_pcode) !== "GH") continue;
      const region = cleanProperty(properties.adm1_name);
      const regionCode = cleanProperty(properties.adm1_pcode);
      const district = cleanProperty(properties.adm2_name);
      const districtCode = cleanProperty(properties.adm2_pcode);
      if (!region || !regionCode) continue;
      const level = district && districtCode ? 2 : 1;
      const key = [level, regionCode, districtCode].join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      records.push(Object.freeze({
        level,
        region,
        regionCode,
        district: level === 2 ? district : null,
        districtCode: level === 2 ? districtCode : null,
        validOn: cleanProperty(properties.valid_on),
        validTo: cleanProperty(properties.valid_to),
        version: cleanProperty(properties.cod_version),
      }));
    }
  }
  if (records.length === 0) throw new TypeError("HDX input contains no usable Ghana administrative records");
  records.sort((a, b) => a.level - b.level || a.regionCode.localeCompare(b.regionCode) || String(a.districtCode).localeCompare(String(b.districtCode)));
  return Object.freeze({
    countryCode: "GH",
    metadata: evidence,
    records: Object.freeze(records),
    excludedFields: Object.freeze(["geometry", "coordinates", "center_lat", "center_lon", "area_sqkm", "language-metadata", "unrelated-layers"]),
    limitations: Object.freeze(["The source contains 260 Admin 2 records while current GSS material describes 261 districts."]),
  });
}

function sourceCandidate(record, metadata, matchedScope, confidence) {
  return Object.freeze({
    countryCode: "GH",
    ...record,
    matchedScope,
    source: metadata.source,
    sourceKind: metadata.sourceKind,
    sourceLicense: metadata.sourceLicense,
    attribution: metadata.attribution,
    observedAt: metadata.observedAt,
    retrievedAt: metadata.retrievedAt,
    sourceVersion: metadata.sourceVersion,
    sourceSha256: metadata.sha256,
    confidence,
    manualReviewRequired: true,
  });
}

export function lookupGhanaAdminCandidates(index, query = {}, { limit = 25 } = {}) {
  if (!index?.records) return Object.freeze([]);
  const region = adminSearchKey(query.region);
  const district = adminSearchKey(query.district || query.metropolitanAssembly || query.municipalAssembly || query.districtAssembly);
  if (!region && !district) return Object.freeze([]);
  const matches = index.records.filter((record) => {
    if (region && adminSearchKey(record.region) !== region) return false;
    if (district && adminSearchKey(record.district) !== district) return false;
    if (district && record.level < 2) return false;
    return true;
  });
  return Object.freeze(matches
    .sort((a, b) => b.level - a.level)
    .slice(0, Math.max(0, Math.min(100, Number(limit) || 0)))
    .map((record) => sourceCandidate(record, index.metadata, record.level === 2 ? "official-region-district" : "official-region", record.level === 2 ? 0.91 : 0.93)));
}

export function parseGeoNamesGhanaDump(textInput, metadata) {
  const evidence = geonamesEvidence(metadata);
  const text = assertText(textInput, "textInput");
  if (text.length > 30_000_000) throw new RangeError("GeoNames input exceeds the safe parser limit");
  const records = [];
  const seen = new Set();
  for (const line of text.split(/\r?\n/)) {
    if (!line) continue;
    const columns = line.split("\t");
    if (columns.length < 19) throw new TypeError("GeoNames row has fewer than 19 columns");
    if (columns[8] !== "GH" || columns[6] !== "P") continue;
    const geonameId = normalizeGhanaAddressText(columns[0]);
    const name = normalizeGhanaAddressText(columns[1]);
    const asciiName = normalizeGhanaAddressText(columns[2]);
    if (!/^\d+$/.test(geonameId) || !name || seen.has(geonameId)) continue;
    seen.add(geonameId);
    records.push(Object.freeze({
      geonameId,
      name,
      asciiName: asciiName || null,
      featureCode: normalizeGhanaAddressText(columns[7]) || null,
      admin1Code: normalizeGhanaAddressText(columns[10]) || null,
      admin2Code: normalizeGhanaAddressText(columns[11]) || null,
      admin3Code: normalizeGhanaAddressText(columns[12]) || null,
      admin4Code: normalizeGhanaAddressText(columns[13]) || null,
      modificationDate: normalizeGhanaAddressText(columns[18]) || null,
    }));
  }
  if (records.length === 0) throw new TypeError("GeoNames input contains no Ghana populated-place rows");
  records.sort((a, b) => a.name.localeCompare(b.name, "en-GH") || a.geonameId.localeCompare(b.geonameId));
  return Object.freeze({
    countryCode: "GH",
    metadata: evidence,
    records: Object.freeze(records),
    excludedFields: Object.freeze(["alternatenames", "latitude", "longitude", "population", "elevation", "dem", "timezone"]),
  });
}

export function searchGhanaLocalityCandidates(index, query, { limit = 25 } = {}) {
  const wanted = searchKey(query);
  if (!wanted || !index?.records) return Object.freeze([]);
  return Object.freeze(index.records
    .filter((record) => searchKey(record.name).includes(wanted) || searchKey(record.asciiName).includes(wanted))
    .slice(0, Math.max(0, Math.min(100, Number(limit) || 0)))
    .map((record) => sourceCandidate(record, index.metadata, "open-locality-search", 0.62)));
}

function normalizedField(input, name) {
  const value = normalizeGhanaAddressText(input?.[name]);
  return value || null;
}

function extract(text, pattern) {
  return text.match(pattern)?.[1]?.trim() || null;
}

function extractDigitalAddress(text) {
  const matches = [...text.toLocaleUpperCase("en-GH").matchAll(/\b([A-Z][A-Z0-9]{1,2}-?\d{3}-?\d{4})\b/g)];
  return matches.at(-1)?.[1] || null;
}

function extractBox(text) {
  const match = text.match(/\bP\.?\s*O\.?\s*Box\s+(?:([A-Z]{1,3})\s+)?([\p{L}\p{N}-]+)/iu);
  return Object.freeze({ prefix: match?.[1] || null, number: match?.[2] || null });
}

export function parseGhanaAddressSyntax(input = {}) {
  const addressText = normalizeGhanaAddressText(input.addressText);
  const box = extractBox(addressText);
  const landmarkMatch = addressText.match(/\b(near|next to|opposite|behind|after|before|two doors from|at|close to|beside)\s+([^,;]+)/i);
  return Object.freeze({
    countryCode: "GH",
    addressText,
    region: normalizedField(input, "region"),
    district: normalizedField(input, "district"),
    assemblyType: normalizedField(input, "assemblyType"),
    metropolitanAssembly: normalizedField(input, "metropolitanAssembly"),
    municipalAssembly: normalizedField(input, "municipalAssembly"),
    districtAssembly: normalizedField(input, "districtAssembly"),
    electoralArea: normalizedField(input, "electoralArea") || extract(addressText, /\bElectoral Area\s+([^,;]+)/i),
    city: normalizedField(input, "city"),
    town: normalizedField(input, "town"),
    village: normalizedField(input, "village"),
    community: normalizedField(input, "community"),
    area: normalizedField(input, "area"),
    estate: normalizedField(input, "estate"),
    neighborhood: normalizedField(input, "neighborhood"),
    road: normalizedField(input, "road"),
    plot: normalizedField(input, "plot") || extract(addressText, /\bPlot(?:\s+No\.?)?\s*([\p{L}\p{N}\/-]+)/iu),
    houseNumber: normalizedField(input, "houseNumber") || extract(addressText, /\b(?:House|Hse)(?:\s+No\.?)?\s*([\p{L}\p{N}\/-]+)/iu),
    building: normalizedField(input, "building") || extract(addressText, /\bBuilding\s+([^,;]+)/i),
    block: normalizedField(input, "block") || extract(addressText, /\bBlock\s+([\p{L}\p{N}-]+)/iu),
    gate: normalizedField(input, "gate") || extract(addressText, /\bGate\s+([\p{L}\p{N}-]+)/iu),
    floor: normalizedField(input, "floor") || extract(addressText, /\bFloor\s+([\p{L}\p{N}-]+)/iu),
    unit: normalizedField(input, "unit") || extract(addressText, /\b(?:Apartment|Flat|Room|Suite|Unit|Shop|Office)\s+([\p{L}\p{N}-]+)/iu),
    poBoxPrefix: normalizedField(input, "poBoxPrefix") || box.prefix,
    poBox: normalizedField(input, "poBox") || box.number,
    privateMailBag: normalizedField(input, "privateMailBag") || extract(addressText, /\b(?:PMB|Private Mail Bag)\s+([\p{L}\p{N}-]+)/iu),
    landmarkRelation: normalizedField(input, "landmarkRelation") || landmarkMatch?.[1]?.toLocaleLowerCase("en-GH") || null,
    landmark: normalizedField(input, "landmark") || landmarkMatch?.[2]?.trim() || null,
    digitalAddress: normalizedField(input, "digitalAddress") || extractDigitalAddress(addressText),
  });
}

function makeStage(stage, options) {
  return Object.freeze({
    stage,
    status: options.status,
    input: Object.freeze(options.input || {}),
    candidate: options.candidate ? Object.freeze(options.candidate) : null,
    source: options.source ?? null,
    sourceKind: options.sourceKind ?? null,
    sourceVersion: options.sourceVersion ?? null,
    observedAt: options.observedAt,
    confidence: options.confidence,
    manualReviewRequired: options.manualReviewRequired,
    reasons: Object.freeze(options.reasons || []),
    limitations: Object.freeze(options.limitations || []),
  });
}

function preferredLocality(parsed) {
  return parsed.city || parsed.town || parsed.village || parsed.community || parsed.area || parsed.neighborhood;
}

export function evaluateGhanaAddress(input = {}, options = {}) {
  const observedAt = assertIsoTimestamp(options.observedAt || new Date().toISOString(), "observedAt");
  const parsed = parseGhanaAddressSyntax(input);
  const hasAnyInput = Object.entries(parsed).some(([key, value]) => key !== "countryCode" && Boolean(value));
  const digital = classifyGhanaDigitalAddress(parsed.digitalAddress);
  const hierarchySupplied = Boolean(parsed.region || parsed.district || parsed.metropolitanAssembly || parsed.municipalAssembly || parsed.districtAssembly);
  const adminCandidates = hierarchySupplied ? lookupGhanaAdminCandidates(options.adminIndex, parsed, { limit: 5 }) : [];
  const locality = preferredLocality(parsed);
  const localityCandidates = locality ? searchGhanaLocalityCandidates(options.localityIndex, locality, { limit: 5 }) : [];

  const stages = [];
  stages.push(makeStage("character-normalization", {
    status: hasAnyInput ? "matched" : "unknown",
    input: { countryCode: "GH" },
    candidate: { normalization: "NFKC, unsafe control removal, apostrophe, dash and whitespace normalization" },
    source: "urn:veygrit:gh:normalizer:v1",
    sourceKind: "independent-rule",
    sourceVersion: "1.0.0",
    observedAt,
    confidence: hasAnyInput ? 0.98 : 0,
    manualReviewRequired: false,
    reasons: ["Original display text and separate comparison keys are preserved."],
    limitations: ["Normalization is not translation, official spelling, or existence evidence."],
  }));

  stages.push(makeStage("address-parsing", {
    status: hasAnyInput ? "matched" : "unknown",
    input: { countryCode: "GH" },
    candidate: parsed,
    source: "urn:veygrit:gh:parser:v1",
    sourceKind: "independent-rule",
    sourceVersion: "1.0.0",
    observedAt,
    confidence: hasAnyInput ? 0.8 : 0,
    manualReviewRequired: true,
    reasons: ["Explicit fields and labelled Ghana-specific components are separated."],
    limitations: ["Parsing does not establish that a component or locality exists."],
  }));

  let adminStatus = "unavailable";
  let adminReasons = ["No approved HDX administrative index was supplied."];
  if (options.adminIndex) {
    if (!hierarchySupplied) {
      adminStatus = "unknown";
      adminReasons = ["No Region or District/Assembly was supplied."];
    } else if (adminCandidates.length) {
      adminStatus = "matched";
      adminReasons = ["The submitted Region/District hierarchy agrees with an HDX candidate."];
      if (localityCandidates.length) adminReasons.push("A separate non-authoritative GeoNames locality candidate is available.");
    } else {
      adminStatus = "unmatched";
      adminReasons = ["The submitted Region/District hierarchy has no exact HDX candidate."];
    }
  }
  stages.push(makeStage("administrative-area-match", {
    status: adminStatus,
    input: { region: parsed.region, district: parsed.district, locality, electoralArea: parsed.electoralArea },
    candidate: adminCandidates[0] ? { administrative: adminCandidates[0], locality: localityCandidates[0] || null } : localityCandidates[0] || null,
    source: options.adminIndex?.metadata?.source ?? null,
    sourceKind: options.adminIndex?.metadata?.sourceKind ?? null,
    sourceVersion: options.adminIndex?.metadata?.sourceVersion ?? null,
    observedAt,
    confidence: adminStatus === "matched" ? (adminCandidates[0]?.confidence ?? 0.91) : 0,
    manualReviewRequired: true,
    reasons: adminReasons,
    limitations: [
      "The HDX source has 260 districts while current GSS material describes 261.",
      "Electoral areas are parsed but not source-matched.",
      "GeoNames is non-authoritative and is not promoted to an official match.",
    ],
  }));

  let digitalStatus = "unknown";
  let digitalReasons = ["No GhanaPostGPS digital address was supplied."];
  if (parsed.digitalAddress && !digital.structuralMatch) {
    digitalStatus = "unmatched";
    digitalReasons = ["The supplied value does not match the conservative GhanaPostGPS structural shape."];
  } else if (digital.structuralMatch) {
    digitalStatus = "partial";
    digitalReasons = ["The value has a public GhanaPostGPS structural shape, but no licensed code directory or official lookup is configured."];
  }
  stages.push(makeStage("postal-code-match", {
    status: digitalStatus,
    input: { digitalAddress: digital.compact, formatMatch: digital.structuralMatch },
    candidate: digital.structuralMatch ? { canonical: digital.canonical, postcode: digital.postcode, districtPrefix: digital.districtPrefix, areaCode: digital.areaCode, uniqueLocationCode: digital.uniqueLocationCode } : null,
    source: GHANA_POST_GPS_HELP,
    sourceKind: "official-reference",
    sourceVersion: "reviewed-2026-08-06",
    observedAt,
    confidence: digitalStatus === "partial" ? 0.45 : 0,
    manualReviewRequired: true,
    reasons: digitalReasons,
    limitations: [
      "Format agreement is not an official code occurrence, postcode match, coordinate resolution, ownership, or address existence claim.",
      "GhanaPostGPS terms reserve copyright and do not grant open commercial data reuse.",
    ],
  }));

  stages.push(makeStage("geographic-match", {
    status: "unavailable",
    input: { digitalAddress: digital.canonical },
    candidate: null,
    source: null,
    sourceKind: null,
    sourceVersion: null,
    observedAt,
    confidence: 0,
    manualReviewRequired: true,
    reasons: ["GhanaPostGPS is not called and geometry, coordinates, distance, and address points are excluded."],
    limitations: ["No 5m grid, point-in-polygon, GPS-accuracy, road, building, landmark, or coordinate claim is made."],
  }));

  stages.push(makeStage("premise-unit-assessment", {
    status: "unavailable",
    input: { plot: parsed.plot, houseNumber: parsed.houseNumber, building: parsed.building, block: parsed.block, gate: parsed.gate, floor: parsed.floor, unit: parsed.unit },
    candidate: null,
    source: null,
    sourceKind: null,
    sourceVersion: null,
    observedAt,
    confidence: 0,
    manualReviewRequired: true,
    reasons: ["No approved plot, premise, entrance, floor, or unit source is configured."],
    limitations: ["Parsed premise fields are syntax candidates only."],
  }));

  stages.push(makeStage("deliverability-assessment", {
    status: "unavailable",
    input: { poBoxPrefix: parsed.poBoxPrefix, poBox: parsed.poBox, privateMailBag: parsed.privateMailBag },
    candidate: null,
    source: null,
    sourceKind: null,
    sourceVersion: null,
    observedAt,
    confidence: 0,
    manualReviewRequired: true,
    reasons: ["No official or contracted live Ghana Post/carrier decision is configured."],
    limitations: ["Administrative, locality, digital-address-shape, P.O. Box, or PMB syntax is not delivery confirmation."],
  }));

  const hasEvidence = stages.some((stage) => ["matched", "partial", "unmatched"].includes(stage.status));
  return Object.freeze({
    countryCode: "GH",
    status: hasEvidence ? "manual-review" : "unknown",
    candidateCode: null,
    manualReviewRequired: true,
    stages: Object.freeze(stages),
    nonClaims: Object.freeze([
      "digital-address-occurrence",
      "district-prefix-match",
      "postcode-match",
      "coordinate-resolution",
      "address-existence",
      "street-match",
      "plot-match",
      "premise-match",
      "unit-match",
      "recipient-match",
      "legal-effect",
      "deliverability",
    ]),
  });
}
