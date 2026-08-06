# Source and licence ledger

Reviewed on 2026-08-06. Source data and independently authored code/fixtures
remain separated.

## Official GhanaPostGPS references (not redistributed)

- Official site: <https://nas.ghanapostgps.com/>
- Help and format explanation: <https://nas.ghanapostgps.com/get-help/>
- Current Region/District Code Guide:
  <https://nas.ghanapostgps.com/regions-and-district-codes/>
- Terms and conditions:
  <https://nas.ghanapostgps.com/terms-and-conditions/>
- Privacy policy:
  <https://addressadmin.ghanapostgps.com/privacy-policy/>
- Operator stated in the terms: Ghana Post Company Limited, app developed and
  operated by Afrifanom
- Use: independently implemented structural recognition only.
- Redistribution: no GhanaPostGPS code directory, generated digital address,
  postcode, coordinate, street result, landmark result, or page content is
  bundled.

The official help describes a digital address as a district prefix plus a
three-digit area code and four-digit unique-location component. The current
district guide contains both two- and three-character prefixes. Input with or
without separators is canonicalized, but the prefix is not checked against a
copied list.

The current terms say digital addresses are Ghana Post copyright, grant only
a limited licence to access/use the app, reserve ungranted rights, and describe
use as personal and non-commercial. They also prohibit source-code access and
data mining of other users' personal information. Therefore the public app is
not called by this package, and its contents are not reused as an open dataset.
Any future runtime connection requires a separate written commercial licence,
documented API terms, explicit user action, data minimization, rate limits,
no-storage defaults, and privacy review.

## Official administrative-count reference

- Ghana Statistical Service StatsBank:
  <https://statsbank.statsghana.gov.gh/ghanastats.html>
- 2021 Population and Housing Census, administrative report:
  <https://www.statsghana.gov.gh/gssmain/fileUpload/pressrelease/2021%20PHC%20General%20Report%20Vol%203A_Population%20of%20Regions%20and%20Districts_181121.pdf>
- Use: public aggregate fact that current GSS materials describe 16 regions
  and 261 metropolitan, municipal, and district assemblies.
- Redistribution: no statistical table or row is bundled.

## Adopted open administrative source

- Dataset: Ghana - Subnational Administrative Boundaries
- Catalogue: <https://data.humdata.org/dataset/cod-ab-gha>
- Metadata API: <https://data.humdata.org/api/3/action/package_show?id=cod-ab-gha>
- Provider attribution: Ghana Statistical Services (GSS)
- Adopted resource: `gha_admin_boundaries.geojson.zip`
- Resource ID: `e5f9142e-90ae-415c-a436-9b14e65c403f`
- URL: <https://data.humdata.org/dataset/dc4c17cf-59d9-478c-b2b7-acd889241194/resource/e5f9142e-90ae-415c-a436-9b14e65c403f/download/gha_admin_boundaries.geojson.zip>
- Licence: Creative Commons Attribution 3.0 IGO
- Legal code: <https://creativecommons.org/licenses/by/3.0/igo/legalcode>
- Resource update: 2026-01-26 15:35:19 UTC
- Metadata update: 2026-06-24 09:13:03 UTC
- Size observed: 3,434,082 bytes
- SHA-256 observed:
  `088db0693656514e7da5c6d9bd8d0546fbb34dca394d7fe46bc4bfe8f41c0a83`
- Observed hierarchy counts: 16 Admin 1 and 260 Admin 2 records.
- Changes: unzip outside the package; retain only hierarchy names, P-codes,
  validity, and COD version; normalize, minimize, deduplicate, and sort;
  discard polygons, points, centroids, area, language metadata, and unrelated
  layers.
- Caveat: GSS describes 261 current districts while this COD contains 260.
  The adapter therefore carries the source version and never treats absence as
  proof that a district or address is invalid.

## Adopted open locality source

- GeoNames Ghana country dump: <https://download.geonames.org/export/dump/GH.zip>
- Schema and licence: <https://download.geonames.org/export/dump/readme.txt>
- Licence: Creative Commons Attribution 4.0
- Legal code: <https://creativecommons.org/licenses/by/4.0/legalcode>
- Provider: GeoNames
- Last-Modified observed: 2026-08-06 01:49:28 GMT
- Size observed: 605,225 bytes
- SHA-256 observed:
  `82c95df96f0fa91b7ee71ed92c6f63fb7274c89e9278a003d19333f0d265c698`
- Observed rows: 23,674, including 15,997 populated-place-class rows.
- Changes: unzip outside the package; retain only populated-place identifiers,
  display/ASCII names, feature/admin codes, and modification dates; normalize,
  minimize, deduplicate, and sort; discard coordinates, population, elevation,
  DEM, time zone, and alternate-name blobs.
- Caveat: GeoNames is non-authoritative and is used for suggestions only.

## Independently authored material

All source code, field-separation rules, confidence policy, fixtures, and tests
are independently authored under MIT. Fixtures use invented, non-personal
names and deliberately do not contain official GhanaPostGPS codes or source
rows.

