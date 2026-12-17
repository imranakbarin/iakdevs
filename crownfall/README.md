# Crownfall — Pre-development blueprint

**Version 0.1 · 17 December 2026 · Proposed / not implemented**

Crownfall is a persistent team strategy game. This package is a repository-ready design baseline, not a codebase or approval to deploy. All game values are provisional. Start with six players, 37 hexes and a seven-turn pilot; target 60 turns only after evidence supports it. GitHub-only deployment is mandatory. A local referee is an operator-run tool, not a continuously running server.

## Read in this order

1. [Game design](docs/GAME_DESIGN.md) — canonical gameplay rules, copied unchanged from the previous draft.
2. [Architecture](docs/ARCHITECTURE.md) — dependency graph, deterministic engine, data and recovery.
3. [Multiplayer](docs/MULTIPLAYER.md) — GitHub-only feasibility, trusted referee, real-time boundaries.
4. [Plugin contracts](docs/PLUGIN_CONTRACTS.md) — safe extension model, versioning, examples.
5. [Art direction](docs/ART_DIRECTION.md) — visual identity, asset and performance guidelines.
6. [UX standards](docs/UX_STANDARDS.md) — screens, interactions, accessibility, honest state.
7. [Roadmap](docs/ROADMAP.md) — acceptance gates and work packages.
8. [Agent instructions](AGENTS.md) — mandatory agent governance.
9. [Decision register](docs/decisions/README.md) — assumptions, conflicts, owner approvals.

## Source-of-truth rules

The GDD controls gameplay. Architecture and plugin contracts control software boundaries. Multiplayer controls transport, trust and publishing. Roadmap controls delivery order. Proposed refinements or conflicts in the decision register require product-owner approval before implementation. Do not treat these draft documents as proof that anything works.

## Start here for Codex

> Read AGENTS.md and every document linked above. Act as an architecture lead with game-design, multiplayer, security, graphics, UX and QA reviewers. Do not build the game yet. Execute Gate G0 as a design review and then request approval for the bounded G0 multiplayer feasibility spike. Produce a traceable decision register, exact rule ambiguities and fixture plan, GitHub-only feasibility assessment, and proposed implementation tickets with dependency order. Preserve the GDD and do not silently choose unresolved competitive rules. No new services, credentials, public repository changes or deployments without explicit approval. Report evidence and blockers, not invented tests.

## Status

Documentation only. No repository has been created or modified. No source code, multiplayer probe, cryptographic implementation, visual prototype or game simulation has been executed. No GitHub plan or organization policy has been checked for this specific team.
