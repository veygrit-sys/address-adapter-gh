# Ghana address candidate adapter

This package provides a conservative Ghana address parser and candidate
adapter. It implements the seven Veygrit evidence stages in order:

1. character normalization;
2. address parsing;
3. administrative-area matching;
4. postal/digital-address matching;
5. geographic matching;
6. premise/unit assessment; and
7. deliverability assessment.

The initial release accepts the public GhanaPostGPS structural forms with a
two- or three-character district prefix, three-digit area segment, and
four-digit unique-location segment, with or without separators. This is only a
shape check. The official terms state that digital addresses are Ghana Post
copyright and app use is personal/non-commercial. No official district-code
list, generated address, coordinate, or lookup result is bundled or scraped.
A correctly shaped value is `partial`, never `matched`.

## Optional source indexes

The adapter can parse separately downloaded, extracted source files:

- Ghana HDX COD administrative GeoJSON (CC BY 3.0 IGO) for Region and
  Metropolitan/Municipal/District Assembly candidates; and
- GeoNames `GH.txt` (CC BY 4.0) for non-authoritative populated-place
  suggestions.

Raw rows and geometry are not bundled. Source metadata, attribution,
timestamps, version, and SHA-256 values are mandatory. Geometry, coordinates,
statistics, and unrelated source fields are discarded.

## Safety boundary

Administrative or locality candidates do not prove a digital address,
postcode, street, plot, house, building, unit, recipient, legal effect, or
deliverability. The HDX source has 260 districts while current GSS material
describes 261; the difference is reported as a version limitation. Tests use
invented, non-personal values.

Run tests with:

```sh
npm test
```

See [SOURCES.md](./SOURCES.md) for exact sources, licences, attribution, and
review limitations.

