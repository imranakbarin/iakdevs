# G0 — proposed rule clarifications and fixture catalog
Status: review proposals, not approved competitive changes. No fixtures executed. GDD v0.1 remains canonical. Use small synthetic worlds for edge cases; each has explicit initial state, input, expected state, ordered events and eventual hashes. Exact serialized event names/IDs finalized in E02. Never invent golden hashes.

## Rule proposals requiring owner approval
R01 Map: axial radius 3. Rotation R(q,r)=(-r,q+r). Six seats use repeated rotation of (3,0) as capital, (2,0) as starting farm and (2,1) as starting forest. Remaining orbits: (1,0) stronghold on quarry, (1,1) market, (1,2) plains, center Citadel. All six rotated copies per orbit; center unique. This is a proposed symmetric template, not proof of balance. Check whether concentration of objectives at radius 1 is enjoyable. Neutral stronghold garrison one infantry in Vanguard; Citadel proposed infantry/cavalry/archer in preferred slots; neutral guards supplied by definition. IDs use explicit numeric coordinate tuple ordering and stable seat index. 
R02 Orders: reject entire invalid plan at lock; validate AP and stocks against start state including all commands. Accepted canceled movement spends AP; no resource cost. Formation applies even if move blocked. No order sheet = hold with ordinary upkeep. Two-way opposite moves canceled regardless of ownership. Compute initial edge standoffs first, then monotonically cancel incoming friendly moves whose occupant cannot leave until fixed point. Friendly cycles length >2 allowed if no conflicting destination or canceled edge. Do not create new moves during resolution.
R03 Incumbent: stationary participant with current ownership (or stationary neutral garrison). If no unique top rank, incumbent holds only if among tied top rank; otherwise all losing contenders retreat and no contender captures. If lower-ranked stationary incumbent in a top tie, it cannot remain as a combat winner; clarify retreat, original ownership persists and tile empty. Neutral garrison on a no-winner cell remains per GDD; explicit exception may create inconsistency, requires approval.
R04 Retreats: reserve winners' destinations and surviving defenders before allocating. Seat priority starts at (resolvedTurn-1) mod seatCount, then wraps; within seat sort army ID. Try origin if owned/free, then home, then reserve. Allocate slots in Vanguard/Flank/Rear order, cap reserve 3; excess units disband visibly. No retreat triggers combat. 
R05 Recruitment: commands ordered by explicit per-player ordinal; reserve slots/capacity against start state and projected accepted economic actions. At post-combat revalidate home slot availability; if unavailable refund costs, AP spent. Create army/unit IDs from season/turn/seat/command/slot. Reserve deploy uses same post-combat phase. Reject duplicate command IDs. Emergency infantry if no field or reserve at start of resolution AND at end after normal economy/upkeep; alternatively apply next turn after checking at start; proposal uses next-turn rescue so starvation is not immediately erased. New/recovered units excluded from upkeep until following turn.
R06 Captures: existing improvements survive capture in pilot, new owner receives production using final ownership, start-of-turn improvements and final supply. A fort on an attacked cell boosts stationary defender only; new fort never affects same-turn battle. New producers add +1 next turn. No build on a cell not owned/supplied at both start and end; refund resource cost, keep AP.
R07 Events: phase order frozen; sort cells by (q,r), players by numeric seat, armies/commands by stable tuple/ordinal. IDs season/turn/sequence, deterministic sequence starts previous +1. Separate public sanitized receipts from operator audit archive. Snapshot hashes RFC 8785 canonical JSON safe integer subset; ordered arrays declared per schema.
R08 Balance: retain GDD winner-zero-loss, score weights and symmetric factions until simulation. Experiment alternate winner loss for close margins, lower objective weights and upkeep in separate rulesets, never silently change pilot.

## Exact numeric combat fixtures (supplied unless stated)
I=infantry, C=cavalry, A=archer; slots V/F/R, '-' empty. Score per unit 3 + preferred bonus 1 + matching counter 2; mountain/fort each +2 stationary only; unsupplied -2 floor 0.
| ID | Attack / defender | Expected |
|---|---|---|
| C01 | I,C,- vs C,A,I flat | 12 vs 9; attacker wins; defender loses C in V (all three contributions 3, V first); survivors retreat; attacker no loss |
| C02 | same, fort | 12 vs 11; attacker wins |
| C03 | same, mountain + fort | 12 vs 13; defender holds; attacker loses I in V (both contributions 6) |
| C04 | I,C,A vs I,C,A flat | 12 vs 12; incumbent holds, no casualty |
| C05 | two identical attacking armies into vacant neutral cell | 12 vs 12; no winner, no casualty, both retreat, owner unchanged |
| C06 | C,A,I vs I,C,A flat | 9 vs 18; defender holds; attacker loses C in V |
| C07 | I,-,- unsupplied vs no garrison | no battle; non-owned entry forbidden if unsupplied, so move blocked |
| C08 | I,-,- supplied vs I,-,- unsupplied stationary mountain | 4 vs 4; incumbent holds |
| C09 | three armies I,C,A; C,A,I; A,I,C on vacant neutral | pairwise wins cycle? calculate matrix: I,C,A beats C,A,I 18:9; C,A,I beats A,I,C 15:9; A,I,C vs I,C,A 15:12. All one win; summed margins +6,-3,-3; I,C,A unique winner. Defeated armies lose one unit by lowest contribution vs winner; C,A,I loses V, A,I,C loses V (all its units counter winner). |
| C10 | three identical I,C,A into vacant cell | all pairwise 12:12; no winner, no casualties, original ownership unchanged |
| C11 | three identical I,C,A incl stationary incumbent, flat | all 12:12; incumbent holds, no casualties |
| C12 | attacker I,C,A vs stationary neutral guard I,-,- flat | 12 vs 4; attacker wins, guard removed |
C09 is a calculated specification example, not an executed engine test. Validate matrix independently before freezing.

## Movement and economy fixtures
| ID | Initial state / commands | Expected (where proposals used, approval required) |
|---|---|---|
| M01 | A at (0,0), B at (1,0), each moves to other's cell | both canceled; no battle, no casualty; 1 AP each |
| M02 | own A at (0,0) moves to own B at (1,0); B moves to (2,0) vacant | both succeed, original A cell remains owned |
| M03 | same, B has edge swap with enemy at (2,0) | B and enemy cancel; A cancels fixed point; no battle |
| M04 | moving A vacates origin; B enemy enters origin | B captures without A defending, if no other defenders |
| M05 | two own armies target same cell | entire plan rejected; no AP/resource expenditure |
| M06 | enemy attempts entry protected capital | invalid plan |
| M07 | unsupplied army moves to adjacent owned cell | permitted; advancing into neutral/enemy forbidden |
| M08 | loser origin captured in same turn; home occupied | surviving units go reserve; cap 3, excess visible disband |
| M09 | two eligible retreats target same unoccupied owned origin/home | allocate rotating priority; other uses fallback |
| E01 | start AP5, actions total6 | reject plan, no partial application |
| E02 | start gold1, recruits cost gold2, capital produces gold3 later | reject plan; later production cannot fund recruitment |
| E03 | build fort on owned supplied tile; enemy captures it | refund wood2/stone3; AP2 stays spent |
| E04 | supplied forest +3 wood, build producer cost wood3/gold1 | deduct costs; production +3 this turn, +4 following supplied turn |
| E05 | capital-connected forest and quarry disconnected at resolution | neither produces; retain ownership |
| E06 | gold29, production +3 | cap gold30 |
| E07 | food1 after production; 3 preexisting units | remove 2 using unsupplied-first then stable order; food0 |
| E08 | newly recruited unit, no preexisting field units | new unit pays no upkeep this turn |
| E09 | supplied non-home 4 cells incl stronghold and Citadel | score 4+3+5=12; home excluded |
| E10 | equal pilot score | shared rank, no hidden tiebreak |
| E11 | no valid submission | holds, ordinary income/upkeep, next turn after publish |

## Contract and transport fixtures
T01 malformed/oversized envelope; T02 wrong author/seat; T03 stale revision; T04 duplicate submission same content idempotent; T05 reused ID changed content reject; T06 latest valid replacement wins; T07 invalid replacement preserves old; T08 exact cutoff excluded; T09 issue edited after cutoff reject or verify pre-cutoff frozen receipt; T10 same second tie by issue number; T11 pagination no missing; T12 unauthorized publisher cannot replace confirmed state; T13 mixed revision rejected; T14 manifest ahead of assets retains old verified state; T15 duplicate publish same bundle no new turn; T16 remote head divergence abort; T17 resume same immutable bundle after interruption; T18 no auto-advance if referee absent; T19 unsupported schema read-only; T20 replay parity across Node/browser; T21 shuffled equivalent inputs produce same canonical hash; T22 malformed content and duplicate plugin registration fail closed; T23 reserve overflow and recovery; T24 reduced motion / context loss does not alter game state.

Implementation: for each fixture create JSON input, expected ordered events and expected final state; add invariant assertions. Independently review expected values; generate golden hashes only after schema and engine code are actually tested. Add property tests for nonnegative budgets, legal topology, one army per cell, protected capitals, deterministic replay, unique IDs and atomic publication.
