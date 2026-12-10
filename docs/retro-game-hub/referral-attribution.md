# Arcade referral attribution draft

The scoped main-branch audit found referral planning in the backlog and no arcade referral route, attribution storage, server eligibility policy or ledger writer. This draft supplies a testable local utility that builds a fixed hub URL containing a single opaque token. Parsing has no storage side effects. Explicit consent retains the first accepted token in that browser for a proposed seven-day window. Clearing revokes local attribution. No production UI invokes this code.

For the UI, disclose the proposed retention period, what the token is used for, how to decline or clear it and that an invite does not guarantee a reward. Remove the parameter from the address bar after capture and exclude it from analytics, referrer propagation and marketing logs. Store no profile IDs, emails or reward state in the browser.

Before issuing tokens or granting rewards, define the owner-approved eligibility event and amount. The server must own token issuance and expiry, resolve the issuer from the token, derive the new account from verified authentication and reject a match to the issuer. Bind a confirmed eligible account to at most one attribution. Commit an eligibility decision and any authorized award atomically with an immutable unique ledger key. A browser clock or local token is only a hint. Set abuse limits on token issuance and claims, retain only the data needed for reconciliation, and keep private account details out of referrer views. Test replay, simultaneous claims, expired links, self-referral, preexisting and anonymous accounts, account deletion and score/XP ledger independence before activation.

[GH-160](https://michellew-team.atlassian.net/browse/GH-160)
