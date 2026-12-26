# Contributing

Capillo is at scaffold stage. Right now, useful contributions are verification work for M0 gates, corrections to the product docs with primary sources, and small scaffold fixes that do not imply the venue is live. Discuss a proposed product behavior before implementing it.

## Out of scope

- Trading, oracle, custody, or pool behavior before the M0 gates and a reviewed implementation spec.
- Claims that the venue is deployed, audited, or approved by an infrastructure or data provider.
- Listing or pricing inputs without documented source terms.
- Changes that make the public site imply that a placeholder contract is a working venue.

## Setup

Use Bun 1.4+, PostgreSQL 16+, and Foundry for contract changes. Follow the environment setup in [README.md](README.md). Never commit `.env` files, deployment hooks, wallet keys, or `.DUAL_REPO_SYNC_CREDS`.

## Workflow

1. Fork the repository and create a focused branch.
2. Keep each pull request to one concern and describe the user-visible or protocol effect.
3. Run the relevant frontend, backend, or contract checks before opening a pull request.
4. Include evidence links for changes to product or market data claims.
5. Ask for an issue or design discussion before adding a new protocol feature or changing risk assumptions.

Use imperative, present-tense commit messages in plain English. For bugs, include what you did, what happened, what you expected, and clear reproduction steps.

For vulnerabilities, follow [SECURITY.md](SECURITY.md); do not open a public issue with exploit details.
