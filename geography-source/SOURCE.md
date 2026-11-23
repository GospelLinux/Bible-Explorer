# Geography data

`ancient.jsonl` was obtained on 2026-11-08 from [OpenBible.info Bible Geocoding Data](https://github.com/openbibleinfo/Bible-Geocoding-Data), copyright OpenBible.info, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

SHA-256: `b8187aa4737e8517ccc090f765d2be11da4c548cd2a59d3cdcb62e952cb8c0f2`.

The app transforms this source: `import-geography.cjs` indexes linked verses and selects one highest-scored coordinate from the available identifications. Scores and location type are retained. For the transformation and limitations, see the main README. Curated journey stops are separate and are recorded with passage citations in `geography.mjs`.
