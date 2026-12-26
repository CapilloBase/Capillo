# Security policy

## Current status

Capillo is a design-stage project. Nothing in this repository is deployed as the Capillo venue, and the contracts have not been audited. `contracts/src/Venue.sol` is only a scaffold placeholder.

## Reporting a vulnerability

Email **capillobase@atomicmail.io**. Do not publish exploit details in an issue or pull request. Include the affected path or contract, impact, reproduction steps, and any proof of concept needed to understand the report. We aim to acknowledge reports within 48 hours and to patch or provide a mitigation for critical issues within 7 days. We will credit good-faith reporters in the fix when they want credit.

We ask researchers to avoid accessing other users’ data, disrupting services, or moving funds. No deployed Capillo contract addresses exist yet.

## Scope and likely attack surfaces

In-scope areas include this repository’s frontend, API scaffold, and future Base contracts. The main design risks to address before launch include:

- Mark and anchor signer compromise, replay, stale data, or incorrect signer separation.
- Exposure caps, liquidation confirmation, bad-debt accounting, and reserve loss ordering.
- Well deposit and withdrawal settlement, pool share accounting, and delayed gain claims.
- Market listing inputs, corporate actions, and market-session or halt state changes.
- API and keeper authorization, replay protection, and transaction submission.

Third-party infrastructure and feed-provider vulnerabilities should be reported to the relevant provider as well. Do not include private keys, access tokens, or user secrets in reports.
