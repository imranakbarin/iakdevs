# Player experience and UX standards — v0.1

**Status: Proposed.** Make the game feel like a world, not a spreadsheet. The daily loop must be approachable in five minutes yet support deep planning for experienced players. No gamification that penalizes absence or requires repeated checking.

## 1. Information architecture

| Screen | Purpose | MVP scope |
|---|---|---|
| Welcome / join | Explain world, seat, visibility and rules | GitHub account instructions, registered seat, practice mode |
| World | Primary interaction and planning | Board, selection, supply, armies, objectives |
| Orders | Plan and submit | AP/resource budget, validation, replacement and receipt |
| Kingdom | Manage development | Resources, production, reserve, recruitment and improvements |
| Chronicle | Learn what happened | Turn summary, battle replay and event filter |
| Rankings | Understand objectives | Pilot score breakdown, shared ties |
| Help / rules | Learn and verify | Rule glossary, current version, tutorial |
| Studio / referee | Operator workflow | Local CLI initially; visual editor later |

Diplomacy, Puzzle Hall, Research, Gazette, achievements and live arena are later routes only when their modules are active. Do not ship empty navigation tabs with promises. Local sandbox clearly labeled and separated from the shared campaign.

## 2. World screen wireframe

```
+ Crownfall | Season 01 / Turn 03 | Confirmed R02 | Next cutoff | Settings +
+ Gold 8 | Food 8 | Wood 6 | Stone 6 | AP 5/5 | Sync status             +
| World / overlays |           Interactive world map       | Selection |
| Supply           |  Hexes, capitals, armies, routes      | Terrain   |
| Ownership        |  Pan / zoom / reset / 2D toggle        | Owner     |
| Objectives       |                                       | Actions   |
|                  |                                       | Preview   |
+ Chronicle summary +---------------- Orders tray: 0 / 5 AP | Review --+
```

On mobile use full-width map, collapsible top resource strip, bottom sheet for selection and orders, bottom navigation for world/chronicle/kingdom. Avoid hover-only actions. Desktop keyboard shortcuts optional and discoverable. Browser back should restore selection and draft; route change must not discard unsent orders.

## 3. First-session flow

1. See welcome, what data is public, no constant online requirement, player registration and turn cadence. Choose a pseudonymous display name through referee registration. Do not ask for GitHub token/password in game.
2. Open local practice world with tutorial: select capital, inspect food, move one army, see route, change formation, view a hypothetical counter battle, submit local simulation.
3. Explain protected capital, AP, supply and simultaneous resolution in context. Skip/restart tutorial. Confirm actual season seat and last verified revision.
4. Show today's objective suggestion (not optimal advice or forced mission), current action budget, legal moves and review screen. Explain public or sealed-order status before submission.

## 4. Planning, submission and confirmation

Order editing is undoable and persists locally. Highlight legal destinations, reason for disabled actions, resource costs, AP, expected supply risk and hypothetical battle score range. Do not reveal unavailable opponent orders. No outcome guarantee. Preview assumes explicitly displayed opposing formation and start state. Show current stocks separately from forecast next-turn income; future income cannot fund current orders.

Order tray groups by army/territory with reorder/remove/edit. Review shows final command sheet, AP and resources, revision, cutoff, rejected items, visibility and replacement policy. Require user confirmation before opening GitHub issue. For long payloads copy canonical envelope and give clear paste instructions. Never claim issue submitted if external form has merely opened. Allow user to enter/reference issue number or refresh public receipt if supported. Protect unsent draft on refresh and network loss.

| Status | User-facing meaning |
|---|---|
| Draft | Local only; can edit freely |
| Sent / unverified | User reports issue created; awaiting referee verification |
| Accepted | Referee validated and froze eligible plan; action outcomes not final |
| Rejected | Reason and whether replacement is still allowed |
| Resolved | Confirmed outcome at published revision |
| Stale | Last verified snapshot shown; refresh/rebase before submitting |
| Awaiting resolution | Cutoff passed, operator has not published next state |

No fabricated online presence, notifications, activity or countdown precision. Countdowns display UTC and local time, server/receipt clock is authoritative, browser clock approximate. Do not disable all access after cutoff; allow observation and practice, not invalid shared submission. Handle no-order, late, duplicate, rejected replacement and expired season gracefully.

## 5. Battle and feedback

Battle report shows opposing slots, per-unit base/role/counter, terrain/fort/supply modifiers, score, tie rule, casualties, retreat/reserve and ownership. For multiway conflict show pairwise matrix and ranking; explain incumbent tie. Replay can pause, seek, skip and step event-by-event. Show actual event data, not a reconstructed guess. Consequential actions use clear copy: 'This move leaves your forest without supply if the bridge territory falls.' Never imply predicted enemy intent is fact.

Daily summary prioritizes confirmed attacks, gains/losses, shortages, supply cuts, objectives and action outcomes. Gazette later generates from actual events; distinguish flavor text from rule facts. Rankings expose exact score contributions; no invisible tie-break. Player cannot be permanently eliminated; rebuilding is always explained.

## 6. Visual and interaction system

Use readable typography, consistent spacing (4/8/12/16/24/32 px), restrained surfaces, one primary action per panel, resource icons paired with text, stable positions for AP/turn/cutoff. Prefer clear map with contextual panels over large cards covering terrain. Design tokens for semantic state (selected, contested, owned, neutral, error, pending), faction color/pattern, type, radius, elevation, motion. No color-only meaning. Icons have labels where ambiguous. Empty/error/loading states have clear next action. Use skeletons only when loading and never invent numbers. Confirm destructive draft reset and operator actions; avoid modal for routine moves.

## 7. Accessibility and responsiveness

Target WCAG 2.2 AA as design/verification goal, not a certification. Keyboard navigation across board via arrow keys, Enter select, Escape dismiss, visible focus, logical tab order; accessible alternate DOM grid/list with terrain, owner, coordinate, army, legal moves and supply. Screen readers receive concise status updates and no animation spam. Use contrast >=4.5:1 for normal text, >=3:1 for large text and meaningful nontext controls, touch targets preferably 44px, no drag-only interaction. Support 200% text zoom, 320 CSS px viewport where practical, reduced motion, optional sound, color-vision checks and 2D fallback. No time-limited puzzle that excludes accessibility needs. Test with actual keyboard, touch, screen reader and zoom.

## 8. Offline, errors and player trust

Cached last confirmed world remains viewable offline, draft planning works locally. Shared submit needs network/GitHub; show queued local draft, never claim background auto-submit. When base revision changes show diff and require review/rebase; invalid moves are highlighted. On corruption keep last verified revision and offer refresh. Unsupported engine version read-only mode. No analytics or trackers by default; local opt-in feedback for pilot. Public aliases and data disclosure explained; no personal email/name in public snapshots.

## 9. UX acceptance criteria

Five of six pilot players should be able to complete onboarding and first valid order without live assistance (hypothesis). Median daily planning target <=15 minutes. Test 320/390/768/1440 widths, zoom, keyboard, touch, WebGL fallback, offline, stale snapshot, rejected order, late issue, missing receipt, replay and protected-capital recovery. Record task completion, error rate, feedback and exact blockers. G4 release gate: no critical accessibility/navigation failures, no clipped primary controls, no status ambiguity, and real snapshot/receipt data integrated. Do not claim usability success before actual participants test it.
