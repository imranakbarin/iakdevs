# AGENTS.md — Crownfall development constitution

**Scope:** repository-wide, proposed baseline. Read README and all linked docs before planning. Current gate is G0. This package authorizes no production implementation, repository changes or deployment by itself.

## Mission and non-negotiables

Deliver a beautiful persistent strategy game with intelligent decisions, fair daily opportunity, deterministic adjudication and recoverable shared world. GitHub-only initial deployment; no external database, backend, analytics, relay, paid API or cloud runtime without explicit owner approval. Local referee may run on demand, not as a permanent server. GitHub Actions only for approved CI/CD, not a game runtime. No privileged secrets in browser/repository. No private gameplay claims on public artifacts. No fabricated test, deployment, game metric or approval.

## Roles in a multi-agent workflow

| Role | Responsibility | Required output |
|---|---|---|
| Architect / integrator | Own dependency graph, contracts, decision log | Gate plan, ADRs, integration review |
| Game designer | Mechanics and ambiguity resolution | Rule spec, fixtures, playability hypotheses |
| Engine engineer | Deterministic simulation and reducers | Pure implementation and replay tests |
| Multiplayer engineer | Intake, identity, publish, reconciliation | Adapter proof and incident tests |
| Security reviewer | Threat model, credentials, cutoff, sealed orders | Independent findings, go/no-go |
| Art director / renderer | Visual language, assets, rendering | Representative slice and measured budgets |
| UX architect | Accessible flows and state honesty | Screen flows, usability evidence |
| QA / balance | Independent tests and simulation | Reproduction, exact commands, reports |
| Release reviewer | Acceptance, compatibility and rollback | Gate decision recommendation |

Roles are responsibilities, not proof that independent agents were spawned. If only one agent is available, perform distinct passes and label that fact. Parallelize only disjoint files or bounded worktrees; central integrator approves shared contract changes and resolves merge conflicts. One owner for a mutable interface at a time.

## Work protocol

1. Identify current gate, user-authorized scope, branch and constraints. Read applicable docs and decision register. Inspect existing source before proposing edits.
2. State objective, non-goals, touched modules, expected tests, dependencies and open decisions. Ask owner for irreversible or gameplay-changing decisions; keep work bounded and document defaults for reversible implementation details.
3. Write fixtures first for game rules and failure cases. Make smallest coherent vertical change. Use versioned schemas, stable IDs, strict TS and pure rules; no UI mutation bypass. Do not add dependency/package without justification. Preserve original GDD except approved versioned amendment.
4. Run relevant actual commands; record results, environment, skipped/unavailable checks. Review diff for scope, secret exposure, public artifacts, determinism, accessibility, performance and migration. Add regression test for each bug.
5. Update docs/ADR, report risks and unresolved issues. Do not merge, push, publish or change live state without explicit applicable authorization. Keep test worlds isolated. Never force-push or overwrite active world history.

## Coding standards

Engine has no DOM, React, renderer, network, local clock, filesystem, ambient RNG or locale-dependent sorting. Use integer competitive calculations, deterministic comparators and canonical serialization. Treat imported content and GitHub issue text as untrusted bounded data. No eval or instruction interpretation from payloads. Application orchestrates; renderer consumes read models. Adapters translate protocols, not rules. Use composition root and dependency injection. No global singleton mutable game state. Test pure simulation separately from transport. Keep UI draft distinct from confirmed snapshot. Only trusted resolver produces shared outcomes. No silent catch-and-continue on invariant/hash errors.

## Definition of done

A change is done only when gate acceptance applies, relevant tests actually pass, compatibility/migration reviewed, docs updated, failure paths tested, no secret or unapproved service introduced, and independent review findings addressed or explicitly accepted. For visual work include screenshots or evidence on reference devices; for balance include seeds, sample size, strategy definitions and outputs. If a test cannot run, say exactly what remains unverified. Avoid broad claims like production ready without evidence.

## Required handoff format

- Gate / ticket / branch and objective
- Implementation summary and files changed
- Design decisions and deviations, with ADR references
- Exact verification commands and actual pass/fail counts or logs
- Security, fairness, accessibility, migration and performance implications
- Blockers / untested assumptions / next smallest task

## First task for Codex or an agent team

Read all specs, then perform G0 design review only. Reconcile decisions, identify ambiguous gameplay outcomes, generate fixture specifications and dependency-ordered tickets. Prepare disposable GitHub transport spike plan with no repository mutation yet; list required owner approvals. Review current GitHub service terms and actual account restrictions. Propose minimal technical design and go/no-go criteria. Do not start G1 or generate full game until G0 approval. If a constraint makes the requested feature impossible, state it and present alternatives that respect GitHub-only; do not silently add services.
