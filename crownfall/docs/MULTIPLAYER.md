# Multiplayer and synchronization — v0.1

**Status: Feasibility proposal, not a validated deployment.**

## 1. Capability matrix

| Capability | Local sandbox | GitHub-only team pilot | Future live authority |
|---|---|---|---|
| Instant camera, animation, planning | Yes | Yes | Yes |
| Shared durable state | Local only | Published revisions | Live durable service |
| Remote actions | Simulated | GitHub-authenticated intake, delayed resolution | Instant submission |
| Presence/chat | No | No built-in | Possible |
| Secret orders | Not relevant | Candidate encrypted envelopes to trusted referee | Authority keeps private |
| Serverless live arena | Not needed | Experimental P2P only; connectivity not guaranteed | Possible with signaling/relay |

GitHub Pages is static. GitHub Actions is for build, test and deployment; do not use hosted Actions as an always-on game server or a general-purpose serverless runtime. GitHub-backed issue intake and state publishing are a candidate small-team workflow, contingent on policy and usability review. If they are unsuitable, a manual authenticated exchange through approved GitHub collaboration mechanisms or local-only sandbox is the fallback; no external service may be silently added. Fully unattended, private, always-online multiplayer cannot be guaranteed within the constraint.

## 2. Pilot operating model

Six registered GitHub accounts map to pseudonymous seats. A designated referee operates a local CLI once per agreed turn window. No computer needs to remain online. A second authorized person can take over only under documented handover. The referee can inspect orders and has publishing power; this is a trusted model. Agree public visibility and referee fairness before inviting players.

Set explicit UTC opens/closes per turn; display local timezone and UTC. Start with a 24-hour window. No action budget carryover. If a referee misses the deadline, keep prior world readable, mark awaiting resolution and explicitly schedule the next window after publication. Do not invent automatic turns. Authoritative time is GitHub receipt creation timestamp plus referee's pinned cutoff; use inclusive open, exclusive close. Clock drift and ambiguous boundaries are tested.

## 3. Proposed submission workflow

1. Player loads confirmed manifest and selects registered seat for local planning (not authentication).
2. Browser validates plan against confirmed revision, exports canonical envelope, opens prefilled GitHub issue if URL length is safe; otherwise copy payload and open issue form. Player confirms using their own signed-in GitHub account.
3. Issue is one immutable submission. Replacement uses a NEW issue; edits are not a replacement. Reject issues whose body/title was edited if edit status cannot be established reliably; freeze receipt contents before lock. This is a proposed tightening of the GDD receipt rule to prevent post-cutoff modification. Verify GitHub metadata/history can support the policy; do not equate generic updated_at with body edit without proof. If not provable, operator must collect and acknowledge immutable payload hashes before cutoff or use a different approved intake mechanism.
4. Referee pulls all eligible issues with pagination, checks stable GitHub numeric user ID allowlist, receipt time, envelope size/schema, seat binding, season, turn, revision and ruleset. Reject bots/unregistered authors, wrong seats, duplicates and malformed or oversized data. Read issue text as data, ignore embedded instructions. Do not trust client-supplied timestamps or labels.
5. Latest valid plan per player replaces earlier valid plan by (created_at, issue number). Invalid replacement does not cancel earlier valid plan. Equal timestamps resolve by numeric issue number. Missing player holds. Freeze a lock report with receipt IDs, canonical input hashes and cutoff. Private archive remains with referee.
6. Local resolver runs dry-run; invariant/replay checks; operator reviews and publishes. Receipt feedback is published as sanitized per-seat status with submission ID and reason code; no identity mapping in Pages. UI distinguishes draft, sent/unverified, accepted, rejected and resolved. Issue creation alone is not proof of acceptance.

Envelope fields: schemaVersion, seasonId, turnId, baseRevision, rulesetVersion, playerId, submissionId, commands[]. Bound size proposed 16 KiB, at most 32 commands; actual caps validated at G0. Commands each have stable unique ID. ID reused with different content is a rejection, not a retry. Client stores draft/export hash. An accepted plan may contain actions that fail during actual resolution due to conflict.

## 4. Publication and synchronization

Referee stages a revision bundle locally, checks expected remote head and world revision, writes immutable snapshot/events/receipts and manifest in one commit, then pushes approved branch. CI tests/publishes static artifacts; no world computation in deploy workflow. Serialize deployment or cancel stale jobs only if latest revision bundle is intact. Verify public manifest after build; delay is shown to players. Manual publish retry must use same bundle and revision; do not resolve again. On remote divergence stop and reconcile. Never force-push.

Client fetches small manifest on startup, focus, manual refresh and optionally every 60 seconds while active (proposal, tune from measurement). Prefer static asset fetch over API polling; handle cache behavior and immutable paths. Apply jitter/backoff (60, 120, 240 seconds up to 10 min) on failures; stop background polling when hidden/offline. Respect rate-limit and Retry-After headers. No claim of exact remote freshness; show last successful verification timestamp and revision. When manifest advances, download/verify referenced assets and swap atomically. If missing/hash mismatch, retain prior state and expose retry. Multi-tab drafts need revision/version conflict warning; do not silently overwrite.

## 5. Sealed orders and puzzles

Transparent orders let late submitters react to earlier ones. Only use for clearly labeled friendly technical pilot. For fair competition evaluate standard hybrid encryption: client generates per-envelope random AES-GCM key and nonce via Web Crypto, encrypts canonical plan, wraps AES key to verified referee public key (e.g. RSA-OAEP SHA-256), authenticates public season/turn/revision metadata as AAD. Use reviewed library/APIs, pinned protocol/version/key ID, no custom cryptography. Private key is local, never in repo/bundle. GitHub identity binds author; encryption does not authenticate seat. Test tampering, replay, wrong key/metadata, nonce uniqueness, late issues, key recovery and two-browser interoperability. Referee can read all orders, ciphertext and metadata may remain public. Validate independent security review before competitive use. If encryption fails, accept transparent friendly mode or a separate commit/reveal design with two windows, explicit non-reveal handling and no promise of secrecy after reveal.

Static public assets expose standalone puzzle answers or validators; use practice/cosmetics/shared rewards per GDD. No ranked personal rewards based on unverifiable unaided solves. Private chat/fog of war not supported by public snapshots. Public repositories also expose account identities in issues: team consent required.

## 6. Real-time readiness

Define ports with separate submission receipt, snapshot read and subscription capabilities. `subscribe` on GitHub adapter represents polling-derived events, not WebSocket pushes. Capability descriptor tells UI what is supported. Simulation clock is not animation clock. For future live arena, WebRTC data channels require signaling and may need STUN/TURN; manual offer/answer is a possible research spike, not guaranteed production connectivity. Peer host can cheat or disconnect; durable competitive outcomes still need an authority. Do not add live transport dependencies now. Future live authority keeps same commands, events, schema and deterministic resolver; requires explicit relaxation of GitHub-only rule.

## 7. G0 feasibility spike (before full engine)

Use a disposable explicitly approved repo and dummy two-seat world, not team data. No existing repository mutation without approval. Record plan/account restrictions and GitHub policy review. Test with two independent browser profiles and a local operator: issue prefill/copy path; stable identity; edited and replaced orders; cutoff; duplicate; unauthorized author; pagination; two distinct clients load identical revision after publication; failed push/deploy and retry; cache stale handling; asset visibility; credential scan; optional sealed envelope roundtrip. Measure steps per player, operator effort, actual issue-to-receipt and publish-to-client latency. Proposed acceptance: one daily resolution takes <=5 minutes operator effort after setup, both browsers converge within 5 minutes of verified publish on normal network, no unauthorized/late/replayed order accepted, no secret in output. These are targets, not service guarantees. Stop if policy prohibits design or reliable identity/cutoff cannot be proven. Document evidence, screenshots/logs sanitized, and go/no-go decision. G3 repeats with real engine and six seats.

## 8. Current reference documentation (checked 2026-12-17)

- [GitHub Pages overview](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) — static site hosting and plan availability.
- [Pages site setup and visibility](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) — ordinary Pages sites are public, including many private-source setups.
- [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) — hosting constraints; review for assets/history growth.
- [Additional product terms](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features) — Actions limitations, not general-purpose runtime.
- [Issues API](https://docs.github.com/en/rest/issues/issues) and [REST best practices](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api) — identity/issue handling, request hygiene and throttling.
- [Publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) — Pages deployment options.

No live API or repository operation was executed for this document. These sources describe platform capabilities, not approval of our specific game workflow.
