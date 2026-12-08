# The Recall Line: replay a factory hold as evidence arrives


**Live:** https://rahilbhavan.github.io/the-recall-line/
![At the first alert in a fictional recall, trace plus uncertainty leaves zero affected units on site free and holds one unaffected unit. A blanket hold also leaves zero affected units free but holds three unaffected units. Trace only leaves two affected units free.](docs/scorecard.png)

A fictional pump seal recall puts three holding policies against the same stock. Move through the evidence timeline, trace a finished unit to its component lot, and see how each policy handles split bins, renamed rework inputs and merged kits.

## Results

At the 14:03 alert, seven units are on site and one affected unit has already shipped. The comparison uses fictional ground truth from [the scenario](site/incident.mjs).

| Policy | Affected on site left free | Unaffected held |
| --- | ---: | ---: |
| Blanket | 0 | 3 |
| Trace only | 2 | 0 |
| Trace + uncertainty | 0 | 1 |

At 14:48, all three policies cover every affected unit on site. The targeted policies release all three unaffected units because the signed kitting worksheet and recovered rework labels have closed the relevant gaps.

The separate [benchmark corpus](benchmark/cases.mjs) contains six fictional cases and nine evidence snapshots. All 27 policy checks match their authored outcomes. Across those snapshots, trace plus uncertainty leaves two affected unit-snapshot counts free versus six for trace only, while holding three unaffected counts versus one for trace only and 12 for blanket. The two misses under trace plus uncertainty are an incorrect scan and a missing lineage record. Snapshots can contain the same unit, so these totals are case checks with repeated observations.

## How it works

The [replay engine](site/engine.mjs) rebuilds the observed lineage available at a selected cutoff. Evidence updates replace individual inputs such as a seal on a kit while preserving the kit's other inputs. Confirmed and candidate paths drive the policy comparison. Only the scorecard sees the authored truth.

## Run it

Use Node.js 22+ for the checks, and Python 3 for a local static file server. The demo has no build step and needs no credentials. Open `http://127.0.0.1:8080` after starting the server. Five unit tests and the 27 policy checks run without dependencies.

```sh
npm test
npm run benchmark
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

## Repository layout

- `site/` contains the static demo, evidence replay, and hand-authored incident.
- `benchmark/` contains separate fixture scenarios and scoring keys.
- `test/` contains the replay and cutoff tests.
- `scripts/` contains a Chromium end-to-end check.
- `docs/` records decisions, verification and reference captures.

## Documentation

- [Decision log](docs/decisions.md) explains the scope, policies, validation, design and tradeoffs.
- [Verification](docs/verification.md) records exact commands, tested outcomes and visual evidence.
- [Phone capture](docs/phone.png) shows the full 390 px browser layout.

## Scope and limits

- This is independent work on fictional records. It does not model actual factory performance.
- Each replay is a counterfactual decision on the first-alert stock, with evidence available at the selected time. It does not simulate ongoing shipping, production throughput or downtime.
- A recorded candidate is actionable evidence inside the simulation. A completely unrecorded input or incorrect scan can leave an affected unit free.
- The benchmark checks authored expectations on a separate small fixture set. Its totals do not estimate a real-world recall error rate.

## License

No license file yet. Bundled fonts retain their own [Archivo](site/fonts/OFL-Archivo.txt) and [IBM Plex Sans](site/fonts/OFL-IBMPlex.txt) licenses.

Part of [Rahil Bhavan's projects](https://github.com/RahilBhavan).
