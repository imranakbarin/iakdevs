# Decision register — approval required

**Status: Open proposals, 2026-12-17.** No decision here is an assertion of user approval. Product owner is responsible for confirming gameplay, visibility and infrastructure choices; engineering reviewers verify feasibility. Use one ADR per accepted choice (context, alternatives, decision, trade-offs, acceptance criteria, date and approver). This register surfaces conflicts without rewriting the original GDD.

| ID | Proposed decision | Alternative / issue | Gate |
|---|---|---|---|
| ADR-001 | Modular monolith, deterministic TypeScript core | Multiple services or coupled UI/engine rejected for pilot | G0 |
| ADR-002 | GitHub Pages + local manual referee, CI/CD only | Fully unattended real-time cannot be promised; actual GitHub policy/plan to verify | G0 |
| ADR-003 | Six seats, 37 hexes, seven turns, 5 AP | Numbers provisional, symmetric map and faction mechanics | G0 |
| ADR-004 | Public state with pseudonymous seats and informed consent | Ordinary Pages public; issue authors may be identifiable | G0 |
| ADR-005 | Immutable new issue per replacement; no edits | GDD latest valid replacement does not explicitly forbid edits; need reliable proof of cutoff | G0 |
| ADR-006 | Single operator + explicit backup handover | Trust in referee, no always-on machine, define who handles keys | G0 |
| ADR-007 | Transparent friendly technical pilot; sealed competitive only after proof | Encrypted envelope or commit/reveal; referee can read orders | G0/G3 |
| ADR-008 | Event batches + immutable revision snapshots and pinned engine | JSON hash alone not proof of publisher; test versioned recovery | G0/G1 |
| ADR-009 | Trusted build-time plugins, validated declarative content | No arbitrary remote mod execution | G0 |
| ADR-010 | 2D playable first, representative 3D prototype after contracts | Art budget targets untested; reference devices TBD | G0/G4 |
| ADR-011 | Early G0 dummy GitHub feasibility spike before full G1 | GDD G3 remains integrated full-game proof | G0 |
| ADR-012 | Daily explicit UTC cutoff and no auto-advance on missed referee run | Team time zones and schedule unknown | G0 |
| ADR-013 | Competitive rules pinned, changes next season | Emergency fixes require agreed migration and audit | G0 |
| ADR-014 | Separate public artifacts from private operator archives | Public audit cannot replay undisclosed private inputs without referee archive | G0 |

## Game-rule ambiguities to settle before G1 fixtures

- Exact starting cells and terrain template, objective placement, seat rotation and stable ID sort order.
- Movement cancellation AP cost, whether a friendly-cycle movement beyond a two-way edge swap is legal, and order of cancellation fixed-point relative to edge standoffs.
- Retreat priority rotation formula, reserve overflow ordering, neutral garrison treatment in multiway top ties, and empty-cell ownership after no-winner outcomes.
- Multiple recruit/deploy orders into same army, stable slot and unit ID assignment, eligibility and timing of emergency infantry and its upkeep.
- Whether destroyed improvements survive ownership transfer, producer activation on next turn and exact construction/production ordering for captured territory.
- How unsupplied army defense penalty applies when mixed armies collide and exact starting supply status of neutral guards.
- Stable event ID construction, whether receipt feedback is in public state, and permitted public replay data.

These are review questions, not additional game rules. Resolve against GDD, approve amendment and add fixtures. The GDD copy has not been edited.

## Owner inputs before any public spike

Number of team members, intended GitHub account/organization and plan, public/private tolerance, referee and backup, daily cutoff/timezones, friendly vs competitive mode, permission to create/use a disposable test repository and publish only dummy data. Naming/trademark review still outstanding. No repository name or deployment URL assumed.
