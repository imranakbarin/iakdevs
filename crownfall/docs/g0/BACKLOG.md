# G0 execution backlog and gate handoff
Status: proposed, not authorized for implementation. Existing ROADMAP.md governs gates. No tickets below claim completed code or tests.

| Ticket | Dependency | Deliverable | Acceptance |
|---|---|---|---|
| G0-01 | none | Review report, risks, proposed fixtures | Review published, owner reads and approves or requests revisions |
| G0-02 | G0-01 | Owner decision sheet | Confirm public dummy data, referee/backup, UTC cutoff, six-seat baseline and proposed rule amendments |
| G0-03 | G0-02 | Separate disposable GitHub repo | Confirm Pages plan/settings, scope, access, two independent accounts; no Toy Town modifications |
| G0-04 | G0-03 | Dummy snapshot and static order page | Both browsers verify R0; issue prefill and copy fallback |
| G0-05 | G0-04 | Local receipt collector and frozen lock manifest | Verify identity, edits, replacement, cutoff, pagination, duplicates |
| G0-06 | G0-05 | Dummy local resolver and publisher | Atomic R1, both clients agree, failure/retry no double increment |
| G0-07 | G0-06 | Evidence and policy/UX/security review | Measured effort and latency, sanitized logs, no leaked credentials |
| G0-08 | G0-07 | Gate decision | No unresolved critical issues; owner approval before E01 |
| E01 | G0 exit | Minimal isolated pnpm/TS workspace | Pinned dependencies, reproducible build/test, no changes to parent app |
| E02 | E01 | Versioned domain schemas and canonical encoding | Reject invalid data; deterministic IDs, Node/browser parity |
| E03 | E02 | World topology, genesis and supply | 37 cells, 18 start holdings, 19 neutral; six balanced starts |
| E04 | E03 | Plan validation and cost reservation | Whole-plan validation, AP, stock and receipt fixtures |
| E05 | E04 | Frozen move resolver | Edge standoff, friendly dependencies, no duplicate destinations |
| E06 | E05 | Pairwise/multiway combat | Exact numeric fixtures and deterministic rank/casualties |
| E07 | E06 | Capture, retreat, reserve and recovery | Protected home, seat rotation, overflow, no illegal stacking |
| E08 | E07 | Economy, upkeep and scoring | Refund, supply, construction timing, caps, victory fixtures |
| E09 | E08 | Event batches and snapshots | Exact replay, independent applyEvent path, corrupted bundle rejection |
| U01 | E03,E04 | Accessible 2D board | Keyboard/touch, overlays, same read models for future renderer |
| U02 | E09,U01 | Local seven-turn vertical slice | No manual state edits; complete planning, resolution, chronicle |
| M01 | G0-07,E09 | GitHub adapter and referee CLI | Repeat spike with real envelopes; identity/cutoff failure tests |
| M02 | M01,U02 | Revision sync and retry | Six-seat world, two browsers, stale/recovery acceptance |
| V01 | U01 | Representative 3D renderer | One capital, 3 terrains, 3 units, measured device budgets |
| P01 | G4 approval | Seven-day friendly pilot | Real feedback, operational and balance evidence |
| X01 | G5 retrospective | Balance lab and strategic extensions | Paired rotated seats, tested module changes, no active-season tuning |

## Contract freeze before E02
Define command envelope, authenticated receipt, plan result, phase/event registry, snapshot, manifest, ruleset, content digest and read model. Preserve distinction between submitted and accepted, preview and confirmed, rejected and blocked. Use plain TypeScript contracts and strict runtime validators. No UI or network import in engine. Keep local state and published state independent.

## Development-agent handoff
Each ticket has one implementation owner and independent reviewer where available. Agent may not change GDD or infrastructure without accepted ADR. Tests first; capture exact command, environment, commit and result. Add fixture and regression for each defect. No placeholder feature tabs, fabricated metrics, arbitrary script plugins, secret-bearing commits or game runtime on GitHub Actions. Start with a disposable 2D proof; do not generate the full 3D game at once.

## Immediate next action
Obtain owner consent for disposable repo and dummy two-account spike, confirm trusted referee model, and approve or revise RULE_FIXTURES.md. Do not start G1 before G0 acceptance. Connector cannot create repositories or configure Pages; owner must provision or use an authorized interface. All documentation is public on the existing branch; no live game state is present.
