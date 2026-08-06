export const SYNTHETIC_HDX_GEOJSON = Object.freeze([
  {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          adm0_name: "Ghana",
          adm0_pcode: "GH",
          adm1_name: "Example Region",
          adm1_pcode: "GH99",
          valid_on: "2026-01-01",
          valid_to: null,
          cod_version: "synthetic-v1",
          center_lat: 0,
          center_lon: 0
        },
        geometry: { type: "Polygon", coordinates: [] }
      }
    ]
  },
  {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          adm0_name: "Ghana",
          adm0_pcode: "GH",
          adm1_name: "Example Region",
          adm1_pcode: "GH99",
          adm2_name: "Sample Municipal",
          adm2_pcode: "GH9901",
          valid_on: "2026-01-01",
          valid_to: null,
          cod_version: "synthetic-v1",
          area_sqkm: 1
        },
        geometry: { type: "MultiPolygon", coordinates: [] }
      }
    ]
  }
]);

export const SYNTHETIC_GEONAMES_TSV = [
  "2001\tÀpẹẹrẹ Town\tApeere Town\tExample Town\t0\t0\tP\tPPL\tGH\t\t99\t01\t\t\t0\t\t0\tAfrica/Accra\t2026-01-01",
  "2002\tSample River\tSample River\t\t0\t0\tH\tSTM\tGH\t\t99\t01\t\t\t0\t\t0\tAfrica/Accra\t2026-01-01",
  "2003\tForeign Example\tForeign Example\t\t0\t0\tP\tPPL\tZZ\t\t01\t01\t\t\t0\t\t0\tEtc/UTC\t2026-01-01"
].join("\n");
