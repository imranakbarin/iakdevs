# Architecture — Crownfall v0.1

**Status: Proposed.** Read GAME_DESIGN.md for actual gameplay. Optimize for change without premature abstraction. Use a modular monolith, not microservices, and no mandatory hosted runtime other than GitHub Pages.

## 1. Quality attributes and constraints

| Attribute | Initial target / mechanism |
|---|---|
| Correctness | Same versioned inputs produce identical outcome and hash in Node and browser |
| Modifiability | Renderer, transport and content independent of simulation |
| Reliability | Single authoritative writer, replayable turns, immutable revisions, recovery |
| Fairness | Same start snapshot and deadline; no browser-authoritative outcomes |
| Responsiveness | Immediate local planning and animation; explicit pending shared actions |
| Privacy | Treat deployed data as public; no private strategy promises |
| Portability | Engine runs in CLI, browser or worker; no platform dependencies |
| Operational simplicity | Manual local referee at pilot scale; GitHub CI/CD only |
| Performance | Measure on named reference devices; budgets in ART_DIRECTION.md |

## 2. Structure and dependency rules

```mermaid
flowchart TD
  WEB[Player web app] --> APP[Application use cases]
  STUDIO[Studio / local tools] --> APP
  REF[Referee CLI] --> APP
  APP --> CORE[Deterministic engine]
  APP --> PORT[Adapter contracts]
  CORE --> CONTRACT[Shared schemas and types]
  CORE --> MOD[Trusted game modules]
  MOD --> CONTRACT
  CONTENT[Validated content packs] --> CONTRACT
  ADAPT[GitHub / local / future live adapters] --> PORT
  VIEW[Renderer / audio] --> READ[Read models]
  APP --> READ
```

The composition root wires modules and adapters. The engine never imports an adapter, React, graphics, networking, a filesystem, Date.now or Math.random. The module SPI lives in contracts so engine and modules do not import each other cyclically. Renderer consumes projections and presentation events; it never mutates game state. Application orchestrates preview, receipt, state fetch and replay; authority is enforced by the referee, not application code in an untrusted browser.

Start small:

```
apps/web/              # static Vite entry, React UI
apps/referee/          # operator-run Node CLI
packages/contracts/    # schemas, ports, module SPI, IDs
packages/engine/       # resolver, rules, core module implementations
packages/content/      # manifests, maps, definitions, fixture packs
packages/adapters/     # local and GitHub exchange
packages/presentation/ # read models, 2D and eventual 3D adapters
simulation/           # local CLI experiments and reproducible reports
fixtures/             # golden inputs, events and expected hashes
assets/               # source / optimized assets + licensing manifest
docs/                 # living specs and ADRs
world-state/          # ONLY public sanitized publication artifacts
.github/workflows/    # tests and Pages release; not game runtime
```

Add Studio as a separate app only after CLI/config needs justify it. Split economy/combat into workspace packages only when their boundary is demonstrably useful. Proposed stack: TypeScript strict mode, pnpm workspaces, Vite, React, schema validator (Zod or equivalent), Vitest, Playwright. Three.js behind renderer adapter after 2D slice. Pin versions and lockfile at G1 after dependency review. No framework-specific types inside domain contracts.

## 3. Core domain and persistence

Identifiers: SeasonId, TurnId, PlayerId (pseudonymous), TerritoryId (canonical axial coordinate), ArmyId, UnitId, CommandId, EventId. Use opaque IDs and explicit numeric bounds. Map owns topology; territory stores owner, terrain, production type, improvement and objective tags; armies store owner, position, stable unit slots; players store resources, reserve, seat and optional technology/treaty state. Ruleset pins content, enabled modules and engine build. Turn window is supplied by referee as an explicit input; local wall time is display only.

Commands express intent; events express accepted outcomes. Example: `MoveArmy` -> `ArmyMoveBlocked` or `ArmyMoved`, `BattleResolved`, `TerritoryCaptured`. Use stable reason codes and localized labels. Receipt records intake status independently from outcome. Accepted plan can contain a move that fails due to simultaneous conflict. A command must never spend resources twice.

```ts
// Illustrative contract, not compiled code
interface ResolveInput {
  snapshot: WorldSnapshot;
  lockedPlans: readonly AuthenticatedPlan[];
  ruleset: RulesetManifest;
  turnSeed: string;
  turnWindow: TurnWindow;
}
interface ResolveOutput {
  next: WorldSnapshot;
  events: readonly GameEvent[];
  receipts: readonly ResolutionReceipt[];
  diagnostics: readonly Diagnostic[];
}
interface Engine {
  validatePlan(input: PlanValidationInput): ValidationResult;
  preview(input: PreviewInput): HypotheticalResult;
  resolve(input: ResolveInput): ResolveOutput;
  applyEvent(state: WorldState, event: GameEvent): WorldState;
}
```

Pure resolution stage order: validate start snapshot and manifests -> freeze plans and budgets -> formation and movement intents -> friendly cancellation and edge standoffs -> frozen cell battles -> atomic winners/ownership -> deterministic retreats/reserves -> eligible recruitment and construction -> end supply, production, upkeep and caps -> score -> invariant checks -> emit batch and snapshot. Pin any more granular ordering in approved fixtures. No turn publication if invariant checks fail. A rejected plan and a conflict-blocked action are distinct. Never revalidate based on already-mutated resources belonging to another player's plan.

## 4. Determinism and replay

Use safe integers for competitive calculations, deterministic tuple comparisons and explicit tie-breaks. Canonical serialization uses a specified implementation of RFC 8785 (JSON Canonicalization Scheme), safe integer subset, no undefined/NaN, stable IDs and declared ordering of arrays. Hash UTF-8 canonical bytes with SHA-256; exclude the hash field itself. Pin hash format and schema version. Randomness, if later required, uses a documented seeded PRNG algorithm and named substreams; no random combat in pilot. All timestamps affecting decisions are frozen inputs, not generated during replay. Diagnostic wall-time measurements are outside hashed state.

Provide two validation paths: apply historical events to reconstruct snapshot; re-run locked turn inputs with the exact engine build/ruleset to reproduce events and next hash. Store seed, engine commit, ruleset manifest and input digest in batch metadata. For private input archives retain operator-controlled files, not public unredacted envelopes or identities. Publish only data approved for public access. Historical replay requires the original build or a reproducibly pinned artifact; new rules cannot reinterpret old results.

Snapshot envelope: seasonId, resolvedTurnId, revision, lastSequence, stateSchemaVersion, engineVersion, rulesetVersion, contentHash, stateHash, state. Event batch: seasonId, turnId, fromRevision, toRevision, previousBatchHash, inputsHash, events, batchHash. Manifest: current revision, snapshot path/hash, batch path/hash, ruleset and client compatibility, publish time, next cutoff. A hash detects accidental corruption; it does not establish authorship against a compromised publisher.

Immutable revision-addressed assets plus one manifest pointer. Verify all referenced content before client adoption. Keep last verified snapshot on disk. Never combine events from one revision with state from another. Archive long seasons by immutable chunks; snapshot at each turn for MVP. Retain last two verified revisions in client cache; cap IndexedDB use. Repository commits are history, not a database transaction API.

## 5. Runtime flows

- **Plan:** load verified snapshot -> project read models -> edit draft -> validate -> preview (hypothetical) -> export envelope. Offline draft stored in IndexedDB keyed by season/player/turn/revision. Never cache secrets in service worker. Rebase draft explicitly when revision changes.
- **Resolve:** local operator imports authenticated GitHub receipts -> lock set -> deterministic resolve -> verify replay -> review dry-run -> publish with expected predecessor revision -> verify public manifest. Retry publication from same immutable bundle, not by re-running against new state.
- **Read:** static manifest refresh when app opens/focuses and on conservative interval; if update available, fetch references, verify and swap. On failure retain last verified state and show stale status.
- **Future live:** transport adapter exposes receipts and sequenced events. Authority validates the same domain contracts; prediction is a separate speculative branch. On gap, reconcile or reload snapshot. Live service, TURN relay or hosted signaling requires explicit new ADR and user approval.

## 6. Security and failure model

Public browser is hostile: inspectable bundle, forged player IDs, manipulated time and draft, arbitrary network requests. Authenticated GitHub account-to-seat mapping is operator-side; UI selection does not prove identity. Treat issue text as bounded untrusted JSON, not executable code, Markdown HTML or agent instructions. Use safe rendering, CSP where supported, dependency audit and no privileged token in bundle. Referee credentials remain in local OS/CLI store. Keep private key and registration mapping outside public artifact; publish pseudonyms only after team consent. Public repository issue authors may still be visible.

Test interruption after lock, resolve, commit and deploy. Single writer or explicit lease by operator; compare expected remote predecessor before push, never force-push. A rollback is a new audited recovery publication pointing to the last valid state and pauses further turns; do not silently delete historical events or reuse a revision. Incompatible schema/client enters read-only mode. Referee key/credential loss triggers pause and explicit recovery/handover. No automated authority failover in pilot.

## 7. Verification

G1 tests: same golden input twice, browser/Node parity, shuffled equivalent inputs, full event replay, invalid command bounds, no negative resources, protected capitals, army uniqueness, deterministic ties/retreats, exact event sequence and migration compatibility. G3 adapter tests: duplicate/late orders, spoofed identity, rate limit, interrupted publish, stale client, independent browser convergence. G4 visual/performance: context loss, rendering fallback, asset errors, input accessibility. Build CI uses pinned dependencies and no secrets for untrusted PRs. No test passes claimed until logs exist.

## 8. Explicitly deferred

Microservices, distributed event brokers, general-purpose scripting sandbox, live server, global matchmaking, private fog of war, paid AI, extensive Studio, complex ECS, WebGPU and immersive modes. Introduce only after evidence and approved ADR. The event log is enough for pilot observability and local analytics; no external telemetry SDK by default.
