# Arcade referral attribution draft

The scoped main-branch audit found referral planning in the backlog and no arcade referral route, attribution storage, server eligibility policy or ledger writer. This draft supplies a testable local utility that builds a fixed hub URL containing a single opaque token. Parsing has no storage side effects. Explicit consent retains the first accepted token in that browser for a proposed seven-day window. Clearing revokes local attribution. No production UI invokes this code.

For the UI, disclose the proposed retention period, what the token is used for, how to decline or clear it and that an invite does not guarantee a reward. Remove the parameter from the address bar after capture and exclude it from analytics, referrer propagation and marketing logs. Store no profile IDs, emails or reward state in the browser.

Before issuing tokens or granting rewards, define the owner-approved eligibility event and amount. The server must own token issuance and expiry, resolve the issuer from the token, derive the new account from verified authentication and reject a match to the issuer. Bind a confirmed eligible account to at most one attribution. Commit an eligibility decision and any authorized award atomically with an immutable unique ledger key. A browser clock or local token is only a hint. Set abuse limits on token issuance and claims, retain only the data needed for reconciliation, and keep private account details out of referrer views. Test replay, simultaneous claims, expired links, self-referral, preexisting and anonymous accounts, account deletion and score/XP ledger independence before activation.

[GH-160](https://michellew-team.atlassian.net/browse/GH-160)

## Isolated backend contract

The SQL review artifact creates private RLS-enabled invite and attribution tables. The server-only issuer RPC generates opaque tokens, stores SHA-256 digests and applies a proposed five-per-day quota. The server must derive the issuer from verified authentication before calling it. Attribution derives the subject from authenticated claims and requires explicit consent, a confirmed email, a new account created during the invite window, an unexpired invite and a different issuer. A unique account key makes first attribution win. The authenticated profile may fetch its own aggregate total without invitee IDs. No table or RPC writes to the XP ledger.

The seven-day invite window, five-per-day quota and confirmed-email/new-account checks are staging assumptions. Owner decisions remain for the expiry, qualification event, reward amount and recipient, consent/revocation and retention policy, and treatment of duplicate people across accounts. One claim per account does not establish one account per person. Add ledger integration and reward eligibility separately after these decisions, with a unique grant key and atomic award transaction. The isolated stats RPC is ready for private profile wiring after staging security review.

## Policy, withdrawal and retention

A private policy row controls expiry, retention, issuance, confirmation and new-account requirements. Rewards start disabled with zero amount. A withdrawal unlinks the invitation from the invitee's claim and removes it from the issuer's aggregate. A spent-account marker prevents withdrawal followed by reassignment. Auth-account deletion removes that marker. The service-only retention RPC removes aged invites and unlinks retained claims. The isolated ledger fixture checks a unique synthetic grant key; this review does not install a reward writer or a profile route.

Suggested initial policy for review is seven-day invites, five issues per account per day, thirty-day invite retention and zero rewards during pilot. Once qualification is defined, consider a small one-time referrer award after confirmed signup and an independently verified milestone. Confirm whether to award invitees and what to do after withdrawal. Multiple accounts per person remain an abuse risk even with confirmation and per-account quotas.

The private profile view contract is disabled by default. It obtains an aggregate from the owner-bound RPC and formats only the caller's issued invite, when present. It never fetches invitees or their profile data. Wiring the account UI, consent text and link issuance requires hosted QA and policy approval.
