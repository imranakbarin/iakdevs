# G0 — disposable GitHub-only transport spike
Status: planned, not executed. Owner approval required for separate test repo, public visibility and participant identities. Do not use Toy Town's live Pages settings or issue board. No game code, workflow, issue or deployment created by this review.

## Scope
Two independent browser profiles signed into distinct GitHub accounts A and B, one local trusted referee, one tiny dummy world containing no personal/team data, no real strategic orders. Public seat IDs A/B are aliases, but GitHub authorship itself may be publicly visible. Confirm actual account/plan, issue permissions, Pages availability, push restrictions and policy before starting. Use GitHub Actions only for bounded build/test/deploy. No credentials in client. No automated runtime or background game server.

## Protocol
1. Owner provisions separate disposable repo and authorizes public dummy data; name and URL recorded only after creation. Configure static site independent of Toy Town. Pin source commit, test cutoff UTC, allowed numeric account IDs locally, dummy schema and version.
2. Publish R0 snapshot and manifest with immutable revision path and SHA-256; both profiles load, verify same hash. Create a simple local order editor that exports a bounded JSON envelope (world, turn, base revision, seat, submission ID, command). Open prefilled issue or copy/paste. No browser GitHub token.
3. A and B each create valid issue using GitHub UI. Record creation time, numeric author, issue number and canonical hash. Probe latest valid replacement, invalid replacement, exact cutoff, wrong seat, duplicate ID and unknown author. Test edit metadata with GraphQL where available; generic updated_at is insufficient. If original payload cannot be reliably proven, require referee's pre-cutoff acknowledgement of canonical hash via a trusted local receipt and reject changed payload; measure burden. If this is impractical, stop.
4. Freeze input set locally; resolve dummy command (e.g. add one marker to each seat); deterministic output with no real game rules. Save exact lock digest and revision bundle. Publish single atomic Git commit after checking expected predecessor; no force push. CI/CD only copies precomputed bundle to Pages.
5. Both browsers refresh manifest, verify immutable assets, converge on R1. Test stale cache, missing asset, invalid digest, duplicate publish, remote divergence and operator interruption. Keep R0 available. Retry same bundle; never regenerate a turn because publication failed.
6. Optional separate sealed-order roundtrip: Web Crypto hybrid encryption using reviewed APIs, tampered metadata/ciphertext reject, local private key never published; verify both browsers can encrypt to intended public key. Not approval for competitive secrets until independent security review. Stop and rotate test key if exposed.

## Evidence worksheet
| Metric | Target | Observed |
|---|---|---|
| Two independent authenticated users | both submit and resolve | not run |
| Unauthorized/late/edited/replayed acceptance | zero in adversarial cases | not run |
| Both clients converge after verified publish | <=5 minutes on normal network | not run |
| Referee active effort after setup | <=5 minutes per daily turn | not run |
| Player interaction | <=3 minutes submission overhead, record clicks/errors | not run |
| Credential exposure | none in tracked or deployed artifacts | not run |
| Recovery | duplicate/interruption/corrupt asset does not advance twice | not run |
| Existing Toy Town deployment | unchanged | no spike performed |

Record actual wall-clock UTC timestamps, browser versions, network, source commit, repository plan/settings, command output, sanitized screenshots/logs, exact failed cases and remediation. Do not publish private account mapping or tokens. If service rules, identity/cutoff, visibility consent or operator workflow fails, NO-GO for this transport. Fallback: local-only engine and manually authenticated file exchange by explicit agreement; no silent external backend.

## Acceptance and authorization
G0 exits only after the owner approves competitive rule amendments, public visibility and daily operating model; transport evidence passes; security/fairness review is accepted. G1 then begins separately. G3 repeats with six seats and real deterministic engine.
