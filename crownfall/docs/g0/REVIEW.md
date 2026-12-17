# Gate G0 — product and engineering review
Date: 2026-12-17 | Status: design review complete; G0 exit NOT met
Baseline: foundation commit a222e9bc51b276e0a9f6a9109c13f86e6c2e735b.
Scope: all ten published foundation documents; separate specialist passes by one assistant, not independently executed agents. No production source, deployment, game simulation, account plan inspection or multiplayer probe performed. This supplement does not amend the GDD or approve competitive rule changes.

## Decision
Conditional GO for a bounded disposable transport spike after owner approves its visibility and operating model. NO-GO for G1 or production implementation until G0 exit criteria are met. Original specs remain canonical until the owner approves amendments. No change to Toy Town master, Pages settings or workflows.

## Specialist findings
| Role | Severity | Finding / recommendation | Evidence / resolution |
|---|---|---|---|
| Product | High | Daily conquest is promising but a seven-turn season may favor pure expansion; test whether players can recover from early mistakes and whether they perceive meaningful choices. | GDD 2,10,11; seven-turn pilot metrics, interviews and alternative strategy traces |
| Game design | Critical | Simultaneous friendly cancellation, reserve deployment, improvement ownership, neutral modifiers and tie priority are underspecified. | GDD 5–7; RULE_FIXTURES.md proposals before engine |
| Combat | High | Winner loses nothing; early army advantage may compound. Formation counters can reward smaller armies but not yet chess-level depth. | GDD 7; test attrition variants in sandbox only, not approved rules |
| Engine | Critical | Command/event schema must distinguish lock rejection, execution block, refund and resolved receipt. Canonical arrays need explicit ordering; stable deterministic IDs cannot depend on client iteration order. | Architecture 3–4; freeze order and parity fixtures |
| Multiplayer | Critical | Issue creation is authenticated but editable/deletable; after-cutoff collection alone cannot establish immutable receipt. | Multiplayer 3; reject edit ambiguity, prove cutoff capture or use manual hash receipts |
| Security | Critical | Public branches/issues expose identities; hashes verify consistency, not trust. Encryption to referee does not prevent referee access. Public answer validation cannot support ranked individual rewards. | GDD 4,9; owner/team consent, explicit trust, fail closed |
| Plugins | Medium | Avoid building generic plugin framework before first domain slice. Keep typed phase hooks and content validation, test one alternate pack and one adapter. | Plugin contracts 2–7; no runtime scripts |
| Art | High | One representative capital and three terrains, then measure budgets before asset production. Tactical markers must override decoration. | Art 4,6; 2D first, disposable 3D slice after read model |
| UX | High | External GitHub issue step introduces friction, visibility concerns and ambiguous sent vs accepted status. | UX 4; actual two-profile task observation, stale/rejected receipts |
| QA / release | Critical | All existing criteria are targets, not results; require exact fixtures, actual execution logs and human consent. | Roadmap G0–G5; no invented metrics |

## GitHub-only deployment implications
Observed from connected GitHub: imranakbarin/iakdevs is public, master is the existing default branch, and linked account has push permission. Crownfall documentation exists on an isolated branch. Repository creation / Pages settings tools are not available in this session. Branch access does not establish account plan, Pages configuration, organization consent or second-player authentication.

Primary documentation checked 2026-12-17:
- https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages — static hosting; one Pages site per repository.
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits — 1 GB published site, 100 GB/month soft bandwidth, 10 builds/hour soft limit with documented workflow exception; noncommercial project hosting constraints.
- https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features — Actions must not be a general-purpose serverless runtime; use CI/CD only.
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site — ordinary site visibility is public even with many private source repositories.
- https://docs.github.com/en/graphql/reference/issues — issue edit metadata is a candidate to evaluate, not a guarantee of immutable or complete history.
- https://docs.github.com/en/rest/issues/issues — issue collection and metadata; generic updated_at is not reliable proof of a body edit.

Prefer a dedicated Crownfall repository for spike and eventual deployment. Existing iakdevs Pages site, if configured, must not be replaced. Alternative is explicit integration into existing site at a distinct subpath after deployment review. Public source docs contain no live orders or keys. Do not create game submissions in Toy Town issues.

## Risks and owner decisions
| ID | Proposed decision (not approved) | Exit evidence |
|---|---|---|
| G0-D01 | Six seats, 37 hexes, 7 turns, symmetric factions, 5 AP, 24h windows | Owner signs off; exact UTC cutoff and time zone display |
| G0-D02 | Manual trusted referee and named backup; noncommercial team project | Owner confirms operational burden and trust |
| G0-D03 | Friendly transparent dummy spike; no real identities in game snapshots | Consent for public issues and dummy data |
| G0-D04 | Dedicated disposable repository and later independent Pages site | Owner creates/authorizes repo; check plan and actual permissions |
| G0-D05 | New immutable issue per replacement; reject uncertain edit history; verify pre-cutoff hash receipts fallback | Two independent accounts and adversarial edit tests |
| G0-D06 | Resolve game-rule proposals in RULE_FIXTURES.md | Owner-approved GDD amendment and exact fixtures |
| G0-D07 | No ranked puzzles; symmetric cosmetics; no active-season rule tuning | Pilot scope approved |
| G0-D08 | 2D interaction first, 3D renderer swap later | Named reference devices and measured budgets at G4 |

## Additional future-facing proposals
A tactical sandbox with counterfactual replay (never altering authoritative outcomes), scenario packs with explicit capability manifests, self-hostable local replay exports, a deterministic balance lab with paired rotated seeds, and accessibility-first renderer switching. Defer live duels, fog of war and private chat until approved authority supports them. Prioritize world-based spatial puzzles over unrelated daily trivia. No new external services.

## Gate exit checklist
- [x] Review ten foundation specs and identify contradictions.
- [x] Review public GitHub platform documentation.
- [x] Draft fixture catalog, dependency order and spike protocol.
- [ ] Owner approves G0 decisions and exact rule amendments.
- [ ] Disposable repository, account plan and visibility confirmed.
- [ ] Two independent authenticated browsers complete spike; cutoff/identity/recovery tests pass.
- [ ] Actual operator effort and convergence measured; no secrets in publication.
- [ ] Independent review or explicit owner acceptance of single-reviewer limitation.
- [ ] Gate G0 approved, then G1 authorized.
