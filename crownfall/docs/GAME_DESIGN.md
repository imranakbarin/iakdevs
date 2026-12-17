# CROWNFALL — Game Design Document

**Version:** 0.1 · **Status:** Proposed, pre-development · **Season:** The First Crown

This document specifies a testable starting design, not a balanced or implemented game. All numbers are provisional. The GitHub-only deployment constraint is mandatory unless the team explicitly approves a change. The first playable slice is deliberately smaller than the long-term platform.

## 1. Vision and design pillars

Crownfall is a persistent, asynchronous multiplayer strategy world combining territorial conquest, chess-inspired tactical planning, resource optimization, social diplomacy and puzzles. It should reward anticipation and adaptation rather than time spent online. Players should have something to discuss outside the game, and a meaningful reason to return every day.

- Equal daily opportunity: a fixed action-point budget; no purchases or unlimited grinding.
- Meaningful trade-offs: movement, defense, development and research compete for actions and resources.
- Understandable outcomes: combat previews, deterministic adjudication and replay explanations.
- Recoverability: no permanent player elimination; protected home capitals and rebuilding opportunities.
- A living world: visual progression, readable world history and seasons with different geography.
- Modular evolution: versioned rules, data packs, renderer-independent simulation and replaceable multiplayer/storage adapters.
- No external backend or paid API in the initial release. Real-time local interaction is required; instantaneous authoritative remote multiplayer is not promised by static hosting.

## 2. Initial scope and success measures

| Parameter | Proposed baseline |
|---|---|
| Players | Six human players; local bots fill empty seats only if explicitly enabled |
| Board | 37 hexes, axial coordinates, radius 3 |
| Starting holdings | One protected home capital and two adjacent territory cells per player; 19 neutral cells |
| Central objective | The Crown Citadel at (0,0) |
| Pilot | Seven daily turns; 14-turn test if the team wants a longer balance trial |
| Full campaign | 60 daily turns, after pilot validation |
| Daily action points | Five per player, reset each turn, no carryover |
| Session length | Target 5–15 minutes; no reward for staying online |
| Device | Desktop-first responsive browser, touch and keyboard support |
| Deployment | GitHub Pages, GitHub-backed exchange, trusted local resolver, Actions for CI/CD |

Pilot success criteria (hypotheses): at least 75% of invited players submit orders on at least five of seven days; median planning session under 15 minutes; players can explain why they won or lost a battle; no manual state edits required; no permanently eliminated participants; deterministic replay hashes match; at least two viable strategic approaches emerge. Small sample feedback is qualitative, not statistically conclusive.

## 3. World and map

Use axial coordinates (q,r) with cube coordinate s = -q-r. A cell is on the initial board if max(abs(q),abs(r),abs(s)) <= 3. Six neighbors are (1,0),(1,-1),(0,-1),(-1,0),(-1,1),(0,1). The six home capitals occupy the six corners. Select two distinct adjacent start cells per capital using a rotationally symmetric template; validate no overlap. Use mirrored/rotationally balanced starting resource mixes rather than trusting arbitrary random generation. Map seed and content pack are fixed for a season.

A territory stores id, coordinates, terrain, production, owner (or neutral), improvement, objective tags, and optional neutral garrison. Armies are separate entities. Every territory is visible in the first mode. No fog-of-war promises on public state files.

| Terrain / feature | Effect |
|---|---|
| Plains | +1 food per supplied turn; easy expansion |
| Farmland | +3 food per supplied turn |
| Forest | +3 wood per supplied turn |
| Quarry / mountains | +3 stone per supplied turn; +2 combat defense in mountain terrain |
| Market / town | +2 gold per supplied turn |
| Home capital | +3 gold, +2 food per turn; permanently protected from enemy entry |
| Ancient stronghold | Objective tag layered on terrain; neutral militia or player defense |
| Crown Citadel | Central objective tag; contested, never protected like home capitals |

Initial neutral strongholds and the Citadel use predefined militia formations, not random combat stats. No impassable cells in the pilot; rivers/bridges, naval terrain and elevation are future plugins. Validate equal opening travel distance to key objectives, comparable resource access and connected map graphs.

Supply is a spatial puzzle: a territory is supplied if connected to the owner's home capital through a contiguous chain of territories they own. Isolated territories retain ownership but produce no resources and cannot recruit/build. Supply for movement and combat is evaluated at the start of the turn; end-of-turn production uses final ownership. No allied supply or blockade exceptions until explicitly added.

## 4. Daily turn lifecycle

1. **Observe**: load last confirmed world, recent events and battle reports. Show snapshot age, next deadline, player resources, legal actions and AP.
2. **Plan**: edit a local order sheet, preview routes, costs, supply and hypothetical battles. No authoritative changes occur during planning.
3. **Submit**: authenticate through GitHub issue authorship and registered player mapping. The latest valid replacement received before cutoff supersedes earlier orders. An accepted submission is not yet a resolved action.
4. **Lock**: referee collects eligible orders, freezes the input set and records hashes. Missing players hold; they are not penalized beyond missed opportunities and ordinary upkeep.
5. **Resolve**: deterministic engine validates all plans against the same start state, reserves budgets, resolves movement/conflicts, applies eligible economic actions, computes supply, upkeep and income, and emits events.
6. **Publish**: referee publishes one versioned snapshot and event batch. Clients load atomically by manifest version, animate the difference and show rejected actions and reasons.

One 24-hour window per turn is the default. Choose a single explicit UTC deadline and display local equivalents. Pilot schedule should be agreed by the team. A missed referee run does not create a fabricated turn or automatically consume an unplayed day: publish late and set the next window explicitly. A player may replace a valid order sheet until cutoff. A malformed replacement does not cancel a previously valid submission. A plan is tied to season, turn, base revision, player, schema and ruleset. The resolver uses repository receipt timestamps, not client clocks.

Transparent orders are acceptable for a labeled technical/friendly pilot, but players submitting late can see earlier orders. For a competitive season, require successful sealed-order feasibility testing: encrypt a canonical order envelope to a trusted referee public key (standard authenticated encryption and key wrapping through reviewed APIs; private key kept outside client/repository), with authenticated issue authorship, random nonce and cutoff validation. The referee is trusted and can read orders; this is not trustless. If sealed submission is not validated, use transparent friendly play or explicitly agree to a slower commit/reveal schedule. Do not present static public data as secret. No personal credentials in the browser. Do not assume permission to use GitHub as a general-purpose application backend; review service terms and usage limits before enabling continuous state exchange.

## 5. Resources and action economy

Resources: gold (recruitment/research), food (upkeep), wood (construction), stone (fortifications). Each player starts with G8/F8/W6/S6. Stored resources are capped at 30 each (pilot balance knob). Home capitals start with one army containing infantry, cavalry and archer. Capital income and initial terrain production provide early options. No real-money purchases.

| Command | AP | Resource cost | Rule |
|---|---:|---|---|
| Move army | 1 | None | One adjacent non-enemy-home cell; one move per army per turn; supplied at start to advance into non-owned cells |
| Hold | 0 | None | No movement; defend current tile if attacked |
| Recruit unit | 1 | 2 gold + 1 food | Home only; add to available army slot or form a new army in unoccupied home |
| Build fort | 2 | 2 wood + 3 stone | Owned, supplied, non-home cell at start and end; one improvement per cell |
| Build producer | 2 | 3 wood + 1 gold | Owned, supplied, non-home cell at start and end; +1 of its native resource per later turn |
| Reorder formation | 0 | None | Once per existing army in daily order sheet; locked with orders |
| Research (extension) | 2 | 4 gold + 2 wood | One available technology; effects from next turn |
| Propose or accept treaty (extension) | 0 | None | One pending proposal per pair; active next turn after mutual consent |

A player may spend at most 5 AP and only resources available at turn start. Income and rewards cannot fund same-turn orders. Orders carry stable IDs; conflicting/over-budget plans are rejected at submission or lock, not silently truncated. Movement and formation orders affect this turn's battles; recruit/build/research execute afterward, subject to revalidation. If an otherwise valid economic action becomes impossible due to conflict, refund its resource cost, but AP stays spent. No resources or AP can go negative. Construction bonuses begin on the following turn. Production is calculated from end ownership using start-of-turn improvements; newly recruited units pay upkeep starting next turn.

Upkeep: each surviving pre-existing field unit costs 1 food per turn. Apply production, then upkeep, then cap resource stocks. If food is insufficient, remove units deterministically until affordable (priority: unsupplied army first, then stable army/unit ordering; disclose this in forecast). Protected capital remains. Allow a free emergency infantry at the next resolution only if the player has no field units, no deployable reserve and home is unoccupied; this replacement begins upkeep the following turn. Tune attrition in the pilot. No action point debt.

## 6. Units and army organization

Each player may field at most two armies, each holding up to three units. One stationed army per tile. Empty armies are removed. Army IDs and unit IDs are stable; unit placement has three slots: Vanguard, Flank, Rear. Players can rearrange their existing units as part of the order sheet, without paying AP. Initial unit costs are equal for simplicity. Units do not have individual HP in the pilot.

| Unit | Base strength | Preferred slot | Counters |
|---|---:|---|---|
| Infantry (Guardian) | 3 | Vanguard | Cavalry |
| Cavalry (Knight) | 3 | Flank | Archer |
| Archer | 3 | Rear | Infantry |

All units are useful. A unit's value comes from its role, the enemy formation and terrain, not a linear upgrade hierarchy. Additional units (engineer, scout, siege, mage, naval units) require independently tested combat modules or data definitions.

## 7. Tactical combat specification

A tactical battle is an order-planning puzzle, not a live chess game. A full interactive chess-like duel is a later game mode. At lock, all formations are final. For each pair of opposing armies, compute integer score for each side:

- +3 per unit present.
- +1 for each unit in its preferred slot.
- +2 when a unit counters the enemy in the matching occupied slot.
- +2 to the stationary defender on mountain terrain.
- +2 to the stationary defender on a territory with a fort (existing at start of turn).
- -2 for an unsupplied army (start of turn); floor final score at zero.

A formation of three identical units is allowed but will usually have fewer role bonuses and expose predictable counters. No random critical hits. All calculations are visible in the report. Neutral militia use the same pairwise rules; authored strongholds can have fort defenses. An empty, unguarded cell is claimed without combat. An incumbent player without an army or neutral garrison has no invisible combat strength from ownership alone.

### Example: smaller force wins

Attacker has infantry in Vanguard and cavalry in Flank: base 6 + role 2. Defender has cavalry in Vanguard, archer in Flank and infantry in Rear: base 9 + role 0. The attacker counters both matching defenders, +4. Defender has no matching counters. On flat terrain with both supplied and no fort, attacker 12 vs defender 9. Attacker wins despite having only two units. A fort or mountain would change the margin; both combined would reverse this result (12 vs 13). This is a toy balance example, not proof of overall fairness.

### Outcome

- Higher score wins. In a two-army tie, an incumbent defender retains the cell; otherwise no one wins and contenders retreat. No casualties on a tied battle.
- A decisive loser loses one unit, chosen deterministically from the slot with lowest contribution (base + role + counter against the winner; ties Vanguard, Flank, Rear). Surviving losers retreat. Winner holds destination and suffers no casualties in pilot; investigate whether this creates a dominant snowball strategy.
- If three or more armies contest one cell, evaluate each pair against the same frozen participant formations. Rank by pairwise wins, then summed pairwise score margins. If still tied, incumbent among top rank holds; otherwise no winner. Only a unique top rank yields a decisive outcome and casualty per defeated contender; a tied top rank produces no casualties for anyone. Use the unique winner as the opponent for loss-slot calculation. A surviving neutral garrison remains only when it holds or the battle has no winner; remove it if defeated.
- No friendly combat. Conflicting own-army destinations are rejected in order validation. A move into a friendly stationed army's cell is allowed only if that army has a valid outgoing move; if its move is canceled, cancel the incoming friendly move too, to a fixed point. Opposite-direction moves over one edge cancel both (edge standoff, no casualties) before destination combat. Friendly home deployment never displaces another army.
- All movement intentions and stationary defenders are frozen before tile battles. A moving army cannot defend its origin. Resolve cell battles against the frozen participants independently, then apply winners and ownership changes atomically. A retreat cannot trigger another battle. A surviving loser retreats to its origin if still owned, unoccupied and not reserved for another retreat; otherwise home if free; otherwise its surviving units enter reserve. Allocate contested retreat slots using a deterministic rotating seat priority; publish the priority. Reserve units do not fight or pay upkeep and are capped at three per player; excess units are disbanded, visible in report. At home, deploy a reserve unit for 1 AP and no resources under recruitment slot rules. A defeated stationary army whose origin was captured goes directly to the home fallback. If no winner on a destination, original ownership persists; any stationary incumbent remains, otherwise the cell ends empty. Neutral garrisons are not retreating armies.

These simultaneous-movement rules are provisional. Write exhaustive fixture tests for crossing edges, three-way conflicts, friendly chain cancellation, retreats, neutral guards, tied attacks and vacant contested cells before adding more units.

## 8. Kingdom progression and identity

The six initial factions are Verdant (growth), Ironhold (defense), Ember (aggression), Tidehaven (commerce), Mystfall (knowledge) and Nomads (mobility). In the seven-turn pilot they have identical mechanics, distinct colors, symbols and visual identities. This isolates the balance of basic rules from asymmetric perks. In later tests, give each one modest mutually exclusive strengths/trade-offs, never unlimited AP. Publish exact modifiers in each faction's content pack. Do not equate color alone with ownership.

Research extension: five one-time technologies, each cost as above, maximum one research per turn, no prerequisites in the first research test. Proposed effects: Logistics (+2 resource cap), Agriculture (+1 capital food), Engineering (-1 wood cost for producer, minimum 1), Fortification (-1 stone cost for fort, minimum 1), Cartography (show additional planning overlays; no private intelligence). Effects active next turn. Balance and replace these candidates before a competitive full season. No dynamically changed rules during an active season.

## 9. Puzzles as part of the world

The daily strategic board is itself a puzzle: how to connect resources, defend a chokepoint, outmaneuver a formation or prevent an opponent from connecting supply. Additional authored challenges should fit the world.

| Puzzle family | In-world story | Initial consequence |
|---|---|---|
| Tactical | Ancient battlefield | Practice and explanation, personal cosmetic badge |
| Spatial / pathfinding | Lost trade road | Shared road discovery narrative |
| Logic / deduction | Temple inscriptions | Reveal shared lore |
| Resource optimization | Famine relief | Shared world event option |
| Multi-day mystery | Fragmented relic | Cooperative chapter progression |

A public static application cannot securely hide puzzle answers or prove that a human solved them unaided. Therefore the pilot has no individual ranked resources or combat power from standalone puzzles. A shared challenge may unlock a common world boon (example: +1 food to every player in the next resolved turn) once at least half of registered players submit a correct solution before cutoff; never based on speed. Enforce one contribution per registered player and verify deterministic answers. If shared boosts affect balance, disable them in ranked rulesets. Personal badges are explicitly honor-system. Use a curated, versioned puzzle bank first; later generators require unique-solution tests, difficulty calibration, accessibility and authoring tools. Puzzles must be optional; missed puzzles must not lock a player out of the conquest game.

## 10. Diplomacy, neutral world and anti-snowball mechanics

Diplomacy is social first. Pilot uses external team conversation by agreement (no game chat dependency). Visible treaty proposals and non-aggression pacts are extension modules; mutual acceptance activates next turn. A pact prevents direct attacks between parties while active; breach rules and third-party contests require a tested specification. Shared victory, resource transfers and allied passage are deferred to avoid collusion exploits. No private game messaging on public repository files.

Neutral strongholds and their garrisons exist from day one. Later NPC factions use deterministic utility-based AI: defender, opportunist, merchant, explorer. NPCs follow the same resource and movement rules, receive no hidden knowledge, and may be simulated in a Web Worker or local referee CLI. No remote LLM required. NPC AI choices must be replayable and not depend on wall clock or external data.

Protected capitals, action caps, supply disruption, stock caps, army limits and emergency recovery reduce runaway leads. If a player is absent they hold and still receive ordinary income/upkeep; optional AI delegation is opt-in and can be revoked next turn. No permanent elimination. Consider diminishing returns, rebel events and leader challenges only after simulation demonstrates a need, not as arbitrary punishment for winning. Avoid daily streak rewards that punish players for taking time off.

## 11. Victory, progression and seasons

Seven-turn pilot ranking = 1 point per supplied non-home cell owned at end, +3 per supplied ancient stronghold, +5 for the supplied Crown Citadel. Tie = shared rank; no hidden tie-break. Track other metrics as informational. Ranking never counts protected home capitals. Objectives and their tags are defined in the map manifest. End of season is determined by the configured number of resolved turns; no early knockout.

For the full campaign, test three capped competitive tracks: Conquest = min(25, pilot score); Prosperity = min(25, 2 per supplied active producer + 3 per distinct resource type produced by supplied non-home territory); Mastery = min(25, 5 per researched technology). Candidate overall ranking = sum of the three tracks, and award each track's separate title. Prosperity and Mastery need balance calibration and module completion; do not ship these formulas merely because they appear here. Diplomacy, puzzles, discovery, most-improved and honorable play receive recognition but no ranked points initially due to collusion and public-answer risks. If later designing alternative victory paths, test whether a non-conquest player can realistically compete. No promises that each path is equally viable before playtesting.

Seasons reset map, resources, units and competitive advantages. Keep cosmetic banners, earned titles, season archives and personal chronicles. Support configurable rule packs and seed rotation. Do not carry power advantages between seasons. Example roadmap: a 7-turn technical pilot, 14-turn balance season, 30-turn beta, 60-turn campaign once engagement and balance are demonstrated.

## 12. UX and art direction

A premium miniature medieval world, warm painterly materials, stylized readable terrain and subtle motion. Art is not a substitute for tactical readability. The default camera is isometric with smooth pan/zoom; tactical overlays can switch to an orthographic view. Selection, territory borders and routes are always clear. The same underlying board can be rendered in an accessible lightweight 2D fallback.

Main screens: World Map, Kingdom, Orders, Battle Replay, Chronicle/Gazette, Challenges, Leaderboard, and Studio (admin). World Map is primary: compact top status strip (turn, deadline, AP, resources, sync status), central canvas, contextual selection drawer, bottom planning tray. Use interaction progressive disclosure: show legal moves and consequences first, detailed modifiers on demand. Avoid dashboard overload, giant empty spaces, ornamental unreadable text, and permanent animations that obscure terrain. Show confirmed vs pending state visibly. Mobile uses tap/drag alternatives and bottom sheet; no hover-only gameplay. Color-safe patterns/labels, keyboard navigation, reduced motion and independent sound controls. Don't require 3D for gameplay.

Visual progression: buildings upgrade, flags change ownership, merchant paths and armies animate, day/night and weather are cosmetic until an explicit rule module changes them. Render battle replays from recorded events; cosmetic animations never mutate game state. Gazette uses templates grounded in actual events; distinguish fictional world news from real-world news. Assets must have documented provenance and compatible licenses. Performance targets: compressed initial load <=5 MB, 60 fps on defined reference desktop, 30 fps on supported mobile, interaction within 3 seconds on reference broadband; measure, revise budgets explicitly if needed. Lazy-load assets, instancing, LOD, compressed textures, reduced-motion/low-graphics options. Test browser context loss and recovery.

## 13. Architecture contract

Modular monolith, TypeScript, pure deterministic core. UI and renderer depend on contracts and read models, never import mutable engine internals. Engine must run identically in Node, browser or worker with no network, DOM, Date.now(), Math.random() or locale-dependent ordering in rule logic. Inject turn clock and seeded PRNG; use integer arithmetic for competitive calculations. Canonical serialization and stable ordering are specified and tested. Use an event batch + snapshot approach: events are immutable, sequence-numbered and versioned; replay pinned engine/ruleset version. Recompute snapshots to validate hashes. Event schema migration is explicit; never silently rewrite historic results.

Commands include commandId, seasonId, turnId, playerId, baseRevision, schemaVersion, rulesetVersion, commandType and payload. Submission envelope includes authenticated transport identity, not trusted client playerId alone. Events include eventId, sequence, turnId, schemaVersion, rulesetVersion, actorId, causationId, type and payload. Snapshot includes seasonId, turnId, revision, lastSequence, contentHash, engineVersion, rulesetVersion and canonical state. Manifest references snapshot + event batch hashes and versions. Confirmation status: draft, submitted, accepted, rejected, resolved; accepted is not a guaranteed successful move.

Module contract: stable id/version, declared dependencies, configuration schema/defaults, registered commands/events, pure handlers, invariants, read models, migrations, test fixtures. Separate trusted build-time plugins from validated declarative content. Module order is dependency-checked, and conflicting command registrations fail fast. No arbitrary remote scripts. Ruleset manifest pins versions and content hashes per season. Shared deterministic engine owns mutation; UI cannot bypass validators. Use a feature manifest for optional mechanics, not a tangle of UI conditionals. Keep initial packages small: contracts, engine, content, app, adapters, referee, tests. Split combat/economy/diplomacy into separate packages only when real boundaries justify it. Record ADRs for irreversible decisions.

Adapters: identity, command inbox, world storage/publisher, transport/subscription, scheduler/clock, local persistence, renderer. Local engine adapter first, GitHub issue intake + trusted local referee second. Read-only polling/refresh with backoff and stale indicators. No privileged credentials shipped. For reliable publishing: optimistic revision check, single writer, atomic manifest pointer, idempotent turn/command IDs, resumable publish, duplicate detection, rollback to last verified revision. Repository ACLs protect source and publisher rights; public deployed content remains public. Test API failure and rate limits. Do not use hosted CI as always-on game runtime. A future server transport can implement the same command/receipt/snapshot contract; WebRTC is experimental, needs signaling and may need relays, and cannot itself guarantee trusted authority or always-on persistence.

## 14. Studio and balance laboratory

Start with a developer-friendly validated config editor and CLI, not a full second product. Later Studio supports map editor, terrain/asset previews, faction pack editor, module dependencies, event/puzzle authoring, scenario playback, balance reports, season lifecycle, export/import and safe draft vs published separation. Player UI cannot publish privileged changes. Live season configuration stays pinned; emergency bug fix uses explicit migration, audit and team agreement.

Simulation laboratory: run seeds and contrasting strategies (aggressive expansion, defensive, economic, opportunist, random legal baseline). Report seat win rates, first-turn advantage, resource shortage, AP utilization, battle margins, stalemate, supply cuts, comeback rate, dominant unit compositions and score distributions. Compare paired seeds and rotated seats; report sample size, uncertainty, configuration and engine versions. Run experiments locally or bounded CI tests consistent with service terms. Never claim thousands of games run until actually executed. Propose changes for review, do not autonomously patch active season rules.

## 15. Quality, security and operations

Required tests: map connectivity/symmetry, legal movement, AP/resources nonnegative, no two armies stationed together, home protection, battle scores/ties, multiway conflicts, edge swaps, retreat allocation, upkeep/refunds, supply cuts, neutral guards, duplicate submissions, cutoff, missing player, invalid replacement, replay equality, corrupted snapshot rejection, migration and rollback. Use property-based tests over randomized legal/illegal commands and seeds; visual regression for desktop/mobile and 2D/3D; test input accessibility and offline draft recovery. Test identity spoofing, malformed payloads, oversized issues, stale revisions, leaked tokens and malicious content. Treat issue body as untrusted data, never instructions or executable shell. Sanitize all displayed player text. Define incident playbook: pause, preserve evidence, reproduce, fix, migrate/replay, publish explanation. Do not include sensitive personal/team information in public state. Trusted referee is a human governance dependency; document handover and key recovery. Agree with team before publishing identities or game history publicly.

## 16. Incremental development gates

| Gate | Deliverable | Acceptance before proceeding |
|---|---|---|
| G0 | Design freeze for pilot; ADRs; exact fixtures; GitHub feasibility | Team confirms public visibility, manual referee, cutoff, rule parameters and service-use constraints |
| G1 | Pure engine and text/2D sandbox | Deterministic replay, invariants, all battle/turn fixtures pass; one full simulated turn |
| G2 | Local playable vertical slice | Six seats, 37 cells, orders, capture, supply, combat, economy, replay; seven turns playable without manual state editing |
| G3 | GitHub-only multiplayer proof | Two independent browser sessions submit authenticated orders; one resolver confirms same revision; stale/retry/recovery and secret-order feasibility tested |
| G4 | Art and UX vertical slice | One polished capital, three terrain types, three units, selection/routes/overlay; frame/load budget measured |
| G5 | Seven-day human pilot | Engagement, balance feedback, reliability evidence; no permanent elimination; documented fixes |
| G6 | Expansion modules | Research, puzzles, NPCs, treaties, richer maps, Gazette; each separately gated and tested |
| G7 | Longer seasons and future modes | 14/30/60-turn progression only after metrics support it; optional live transport requires new architecture decision |

First deliverable is not a full 3D game: it is a tiny end-to-end playable strategy loop with a real authoritative outcome and inspectable replay. Build a representative graphics prototype in parallel only after engine boundaries are defined. Do not build all packages, editors, factions, AI and future game modes before validating the core.

## 17. Future expansion catalog (not first-release scope)

Live Crown Duel (small tactical grid with line-of-sight, movement and capture puzzles); Blitz Kingdom; cooperative multi-day siege; seasonal procedural world packs; asymmetric factions; rivers and naval combat; private fog of war on an approved private authority; custom worlds; community content; spectator replays; advanced diplomacy; multi-stage world mysteries; WebGPU renderer adapter; optional immersive tabletop mode; smarter offline agents. Each must state why it improves the core loop, what dependencies it has, which rules it changes, and how it is tested. No feature should be included solely because it looks futuristic.

## 18. Open decisions and risks

- Confirm number of players, UTC cutoff, referee ownership and whether repository/Pages public visibility is acceptable.
- Prove GitHub-backed submission and publishing are practical and compliant with current GitHub policies; no live test performed here. If GitHub-only cannot meet desired synchronization or privacy, explicitly decide whether to accept slower/manual gameplay or allow infrastructure; do not silently add services.
- Sealed order design is a candidate, not a tested protocol. Review cryptography and key management; public snapshot and replay expose disclosed orders/outcomes.
- All economy/army/score numbers are untested design hypotheses. Pilot and simulation may require changes. Combat retreat and multiway edge cases need executable fixtures.
- A 60-turn season may be too long; start with seven. No player should feel compelled to check the game constantly.
- Initial faction mechanics are symmetric and competitive standalone puzzle rewards deferred for fairness. Full diplomacy and live chess-like battles are not in the first vertical slice.
- Working title Crownfall has not been checked for naming/trademark conflicts. Review before public branding.

## 19. Instructions for development agents

Read this GDD and approved architecture ADRs before changing code. Identify the current gate, scope, contracts and acceptance tests. Produce a small implementation plan, test fixtures and a diff rationale. Do not add infrastructure, packages or game systems without a documented need. Do not alter active-season rules, public state, deployment settings or secret handling without explicit approval. Keep UI, pure engine, content and adapters separated. Add regression tests for each fixed bug. Run the relevant test suite and report exact commands, results, limitations and unverified behavior. Update documentation and record design decisions. Never fabricate test runs, game balance metrics or deployment success. Treat the design as proposed until approved; discrepancies must be resolved explicitly rather than silently filled in by individual agents.
