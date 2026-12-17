# Plugin and content contracts — v0.1

**Status: Proposed SPI; examples are illustrative TypeScript, not executable implementation.** The engine is a deterministic modular monolith. Plugins are trusted at build time; content packs are declarative and validated. No arbitrary downloadable JS, eval, remote imports or user scripts.

## 1. Extension boundaries

| Extension | Owns | Must not own |
|---|---|---|
| World | Topology and terrain capabilities | Rendering or transport |
| Combat | Formation, score, outcomes, battle events | Network or UI |
| Economy | Costs, upkeep, production | Battle ordering |
| Diplomacy | Treaty state and validation | Private messaging transport |
| Puzzle | Challenge definition, validator and reward proposal | Authority or direct resource writes |
| AI | Legal plan proposal | State mutation or privileged knowledge |
| Victory | Score projections and completion criteria | Arbitrary other-module edits |
| Renderer | Scene and animation | Legal actions or authority |
| Transport | Delivery, receipts, revision fetch | Rule resolution |

A module owns its namespaced state and event types. Cross-module interactions are explicit command/event contracts or a read-only query; no shared mutable object. Core orchestrator owns global sequencing and transactional application. Initial combat and economy can live in engine package; logical module boundary does not require a separate deployment/package.

## 2. Manifest

```json
{
  "id": "crownfall.combat.formation",
  "version": "0.1.0",
  "spiVersion": "1.0.0",
  "requires": {"crownfall.world": "0.1.0"},
  "phaseHooks": ["resolveCombat"],
  "commands": ["combat.reorderFormation"],
  "events": ["combat.battleResolved"],
  "configSchema": "combat-formation-v1",
  "stateSchema": 1
}
```

Manifest validation: unique module IDs; supported SPI; exact pinned versions at season runtime; dependency closure; no dependency cycles, duplicate command/event ownership or unknown hooks; deterministic topological sort with explicit stable secondary order. Reject incompatible pack instead of silently disabling modules. Phase hooks are named by engine; no plugin may insert arbitrary ordering. Resolve write conflicts by explicit owner and orchestrator rules, not last writer wins.

## 3. Suggested SPI

```ts
interface GameModule<C, S> {
  readonly manifest: ModuleManifest;
  parseConfig(raw: unknown): C;
  initialState(config: Readonly<C>, ctx: InitContext): S;
  validate(command: GameCommand, ctx: ReadContext<C, S>): ValidationResult;
  handle(command: GameCommand, ctx: ReadContext<C, S>): readonly EventIntent[];
  onPhase?(phase: PhaseId, ctx: ReadContext<C, S>): readonly EventIntent[];
  reduce(state: Readonly<S>, event: GameEvent): S;
  invariants(ctx: ReadContext<C, S>): readonly Violation[];
  project(ctx: ReadContext<C, S>): JsonValue;
  migrate?(state: unknown, from: number, to: number): unknown;
}
```

`ReadContext` provides deeply immutable snapshot/view, frozen turn metadata, typed read queries, deterministic random substream if approved, and validated config. No I/O, wall time, global randomness or async rule evaluation. `EventIntent` is validated by engine; module cannot mint sequence IDs, impersonate actors or mutate another module. Resource awards require economy event/command and explicit eligibility. Global operations (movement, reservations, retreat) are orchestrated atomically. Core assigns stable event IDs and applies reducers, validates final state and commits all or none. Cross-module event delivery has bounded acyclic phase flow; no unbounded event recursion.

## 4. Content packs

A pack manifest declares id/version, compatible engine/ruleset, dependencies, files and content digest, localization keys, artwork mapping and licensing. Data schema has max sizes, numeric bounds, enum values and referential integrity. Unit data defines base score, preferred slot, counters and asset key; terrain defines production, defense and asset key. Civilizations define display name, symbol, theme and approved ability references. No executable ability code in JSON. Validate map coordinates, adjacency, spawn balance, no duplicate IDs, assets present, references resolvable and rule applicability.

Example: a new visual civilization may supply skin assets, colors, symbol and name only. A new cavalry counter modifier is a competitive change: create a new ruleset version, simulate and approve next season. A new puzzle family registers a validator and presentation descriptor and emits an approved reward proposal; it cannot directly grant gold. A new naval module requires water topology, movement and combat contracts, not an if statement scattered across UI.

## 5. Runtime configuration, compatibility and migration

- Freeze exact engine build, content hashes, module versions and balance config per season. Never auto-update active rules via latest dependency tags.
- Cosmetic updates may be compatible if no visibility/gameplay changes and existing clients still read state; test and record.
- Additive schema changes require defaults and compatibility tests; breaking changes need explicit migration, backup, dry-run and approval. Migrations pure, versioned, deterministic, tested from actual historical fixture. Never rewrite past events to disguise old rules.
- Unsupported or missing module/version means read-only error with recovery guidance. Feature flag cannot remove a module whose active state is required. Studio draft validation must use same registry/schema as resolver.
- Keep old engine artifact and fixtures for replay; distinguish event-schema migration from ruleset changes. A next-season reset creates new genesis, preserves archives/achievements approved for carryover.

## 6. Adapter contracts

```ts
interface WorldTransport {
  capabilities(): TransportCapabilities;
  submit(envelope: PlanEnvelope): Promise<SubmissionReceipt>;
  loadManifest(world: WorldId): Promise<WorldManifest>;
  loadRevision(ref: RevisionRef): Promise<RevisionBundle>;
  subscribe?(world: WorldId, onNotice: (n: RevisionNotice) => void): () => void;
}
interface CommandInbox {
  collect(window: TurnWindow): Promise<readonly AuthenticatedEnvelope[]>;
}
interface WorldPublisher {
  publish(bundle: RevisionBundle, expected: RevisionRef): Promise<PublishReceipt>;
}
interface WorldRenderer {
  mount(target: RenderTarget, input: InputPort): void;
  update(model: WorldReadModel, events: readonly PresentationEvent[]): void;
  resize(width: number, height: number): void;
  dispose(): void;
}
```

Transport submit may return `requiresUserAction` (open GitHub issue) rather than claim acceptance. Subscription is optional and can report polling notices. Inbox/publisher privileged ports exist only in referee composition. Renderer receives selections via input port, reports intents, no direct engine mutation. Storage distinguishes public confirmed cache and private local draft; never treat cached client data as authority.

## 7. Contract acceptance

Each module PR includes schema tests, deterministic fixtures, dependency checks, disabled-mode behavior, failure rollback, state/event migration tests (if applicable), cross-module integration and performance impact. Run suite with only mandatory modules plus each supported optional combination. Example plugin proof at G1: introduce one visual faction via data without modifying engine; run same turn using alternate in-memory storage; replay into text/2D view; reject invalid content and duplicate registration. Future module author follows AGENTS.md and updates registry docs/ADR when contract changes. No plugin marketplace or remote mod execution in pilot.
