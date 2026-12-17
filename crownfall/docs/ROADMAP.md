# Delivery roadmap — v0.1

**Status: Proposed.** Gates are evidence-based, not time estimates. Do not start a downstream production feature merely because its code is easy to generate. G0 includes a bounded transport spike earlier than the full G3 integration test in the GDD; this reduces architecture risk before investing in graphics.

## 1. Gate sequence

| Gate | Outcome | Exit criteria |
|---|---|---|
| G0 | Approved design and GitHub feasibility | Decisions signed off; dummy two-browser transport proof; service-policy review; exact fixture plan; no unresolved critical authority/cutoff issue |
| G1 | Deterministic engine foundation | Node/browser parity; all golden fixtures, invariants and replay tests pass; one full turn reproducible |
| G2 | Local playable conquest | Six seats, 37 cells, seven turns, complete planning/combat/economy/scoring; no manual state editing |
| G3 | Integrated GitHub multiplayer | Six-seat integration, two independent browsers, authenticated orders, verified revision and recovery; no secret/late/unauthorized acceptance |
| G4 | Art + UX vertical slice | Representative scene and 2D fallback; accessibility, measured load/frame budgets and usability flows |
| G5 | Team pilot | Seven resolved turns; actual participation, fairness feedback, operational evidence; retrospective and fix backlog |
| G6 | Strategic expansion | Research, puzzles, diplomacy, AI, Gazette one independently gated feature at a time |
| G7 | Longer seasons / future platform | 14/30/60-turn campaigns only with evidence; more modes or live transport with separate approvals |

## 2. Implementation tickets and dependencies

| ID | Work package | Depends on | Acceptance artifact |
|---|---|---|---|
| D00 | Read specs; resolve decision register and rule ambiguities | None | Approved decisions + fixture table |
| D01 | GitHub-only feasibility in disposable repo | Explicit repo/visibility approval | Two-browser logs and go/no-go |
| E01 | Workspace, TS strict, test runner, CI | G0 | Reproducible install/build/test |
| E02 | Contracts, schema, canonical hash and identity types | E01 | Schema, malformed input and parity fixtures |
| E03 | Hex graph, symmetric genesis, supply | E02 | 37 cells, no overlap, objective distances |
| E04 | Plan validation, AP/resource reservation | E02,E03 | Legal/illegal commands, replacement cases |
| E05 | Frozen movement and edge/friendly cancellation | E04 | Edge swaps, chains, independent destinations |
| E06 | Formation combat and multiway ties | E05 | GDD score example, fort/mountain, tie fixtures |
| E07 | Atomic ownership, retreats/reserves and upkeep | E06 | Retreat collision, shortages, capital recovery |
| E08 | Economy, construction, scoring, end turn | E07 | Refund, production timing, final score |
| E09 | Event replay and snapshot publication format | E02,E08 | Exact hashes, replay, corrupt asset rejection |
| U01 | 2D board, read models and accessible selection | E03,E04 | Keyboard/touch selection and route preview |
| U02 | Local order planner, sandbox, battle chronicle | E08,E09,U01 | Seven-turn local play |
| M01 | GitHub issue intake and local referee CLI | D01,E09 | Authorship, cutoff, duplicate and lock report |
| M02 | Static publication and client sync | M01,U02 | Retry, revision convergence, stale feedback |
| M03 | Sealed-order protocol review/spike | D01,M01 | Independent cryptography review, key recovery, tamper tests |
| V01 | Representative 3D art slice | Stable read model/U01 | 1 capital, 3 terrains, 3 units, fallback |
| V02 | Player onboarding and visual polish | M02,V01 | Measured UX/performance gates |
| P01 | Seven-day pilot and retrospective | G4, team signoff | Human metrics, incident log, ranked/friendly status |

E01–E09 may use local testing only. V01 can begin as disposable prototype after read-model contract exists, but full content production is not on the critical path. M03 required before competitive sealed play; friendly pilot can proceed only with explicit consent to transparency and its fairness limitation. No live arena, advanced AI, full editor or paid service in G0–G5.

## 3. Exact fixture requirements before engine implementation

Specify initial state and orders, expected event list, state and hash once implementation exists. Include the GDD two-vs-three combat example (12 vs 9; fort+mountain 12 vs 13), equal tie with incumbent, vacant tie, three-way unique winner, three-way top tie with/without incumbent, edge crossing, friendly cancellation chain, moving defender vacates origin, retreat to home/reserve, neutral garrison defeated/tied, food attrition and emergency infantry. Include supplied vs unsupplied movement, improvement begins next turn, lost build refunds resources but not AP, income cannot finance current orders, cap, protected home entry, no-op/missing player and final score. Pin ambiguous choices in ADRs before coding. Do not silently infer how canceled movement consumes AP or how reserve deployment and emergency recovery are sequenced.

## 4. Simulation and balance plan

Start with deterministic baseline policies (random legal, expansion, defense, economic, opportunist), equal budgets, no hidden data. Compare paired seeds with seats rotated, sample sizes and confidence/uncertainty. Track seat win rate, score distribution, AP utilization, supply disruption, battle margins, stock saturation, food attrition, deadlocks and comeback potential. Review whether winner-takes-no-loss produces runaway expansion. Do not optimize solely for equal win rates at expense of fun. Record configuration/engine commit, random seed, run command and output. Local runs preferred; CI bounded tests only. Changes require new ruleset, regression fixtures and owner approval; never auto-tune active season.

## 5. Release governance and pilot

Before first team invitation: consent to visibility, referee trust, cutoff, seven-day commitment, absence rules, friendly/competitive label, pseudonyms, issue-edit policy and incident handling. Use separate demo world for screenshots and development. No real names or email addresses in public artifacts. Define stop criteria (corruption, leaked key, unauthorized action, repeated inability to publish, serious fairness issue). Pause and recover with audited revision. Publish change log and no competitive parameter changes midseason except agreed emergency migration. Pilot feedback: participation on >=5/7 days for >=75% of invitees, median <=15 min daily planning, operator effort <=5 min/day after setup, player explanation of outcome, no manual state edits. All are hypotheses, not measured results. Review before expanding to 14/30/60 turns.

## 6. Future platform backlog

Order by strategic value and evidence: research and meaningful resource dilemmas; optional curated puzzles; diplomacy with breach rules; local deterministic AI; Gazette and richer replay; map/pack editor; asymmetric civilizations; alternative victory paths; cooperative siege; Crown Duel; weather and naval geography; richer visuals; optional future transport. Each feature needs a short design, migration/dependency impact, acceptance fixtures, balance analysis, art/UX needs and rollback. No infrastructure relaxation without explicit product decision.
