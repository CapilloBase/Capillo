# Capillo

![CI](https://github.com/notadeveloper7/capillo/actions/workflows/ci.yml/badge.svg)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-1.x-000000?logo=bun&logoColor=white)
![React + TanStack](https://img.shields.io/badge/React%20%2B%20TanStack-Vite-646CFF?logo=vite&logoColor=white)
![Base](https://img.shields.io/badge/Base-8453-0052FF?logo=coinbase&logoColor=white)

Capillo is a design for synthetic US small-cap perpetuals settled in USDC on Base. Traders would take isolated long or short positions against a shared pool called the Well; they would not hold shares or receive shareholder rights. Each market’s open-interest cap is sized to the pool’s stated loss budget. The product is not deployed, the contracts are placeholders, and launch depends on the verification gates in the overview.

## Product rules

| Area | Design |
| --- | --- |
| Listings | US-listed companies under $2B market cap, at least $1 per share, at least $2M average daily volume, and a live reference feed |
| Market sizing | Per-market and aggregate exposure limits derive from the Well’s value and stress-loss budget |
| Pricing | Signed marks checked on Base against a separately signed anchor; feeds and terms must pass gate G1 |
| Exits | `exitAtMark` is designed to close at the accepted on-chain mark without a quote server |
| Market states | Open, Extended, Weekend, Frozen, Halted, and Close-only have distinct trading rules |
| Depositors | Well shares represent exposure to the pool’s changing value; depositors can lose |

## How it is intended to work

1. A trader deposits USDC margin and opens a long or short synthetic position.
2. The Well takes the other side, subject to market, position, and aggregate caps.
3. Mark and anchor reports pass freshness, sequence, jump, band, and sequencer checks in `MarkGate`.
4. Positions close through a quote flow or the direct `exitAtMark` path; liquidations require a sustained, corroborated price move.
5. Bad debt is covered by the market bucket, Buffer Fund, and First-Loss Layer before it reaches the Well.

These are product design notes, not implemented behavior. The current API only has a scaffold health endpoint, and the current Solidity contract is explicitly a placeholder.

## Repository layout

| Path | Responsibility |
| --- | --- |
| `src/` | TanStack Router + React frontend, built with Vite and Tailwind CSS |
| `backend/` | Bun + Express API, PostgreSQL pool and migration runner |
| `contracts/` | Foundry scaffold targeting Base mainnet (chain ID 8453) |
| `technical-docs/` | Product overview and design decisions; not included in the public mirror |
| `.github/workflows/ci.yml` | CI, GHCR image publishing, and optional Render/Vercel deploy hooks |

## Getting started

Requirements: Bun 1.4+, PostgreSQL 16+, and Foundry for contract work.

```sh
cp .env.example .env
cp backend/.env.example backend/.env
cp contracts/.env.example contracts/.env
bun install
cd backend && bun install
```

Create a local PostgreSQL database matching `backend/.env`, then run the frontend and API in separate terminals:

```sh
bun run dev
cd backend && bun run dev
```

## Checks

```sh
bun run check && bun run build
cd backend && bun run check && bun test
cd contracts && forge test
```

## Verification gates and roadmap

M0 happens before implementation. G1 verifies that suitable small-cap feeds exist, update often enough, and may be carried to Base; if G1 fails, the design says not to launch. G2–G8 cover USDC, Base infrastructure, code licensing, competitor coverage, data terms, name/claim checks, and refreshed documentation.

| Phase | Scope |
| --- | --- |
| M0 | Complete verification only; no product build |
| Phase 1 | Core venue, pricing gate, Well, reserves, claims, keepers, and public status/ledger pages |
| Phase 2 | Trigger orders, courier, Notches, API, MCP server, and possible $CPLO contracts |
| Phase 3 | Options in shadow mode until two independent price origins exist for a ticker |
| Phase 4 | Gated OTCQB/OTCQX markets, requiring a suitable data licence |

The full product overview and dated source notes are maintained in the private `technical-docs/` directory and are intentionally excluded from the public mirror.

## Deployment

The frontend is intended for Vercel and the API for Render. CI builds and publishes the backend image to GHCR, then calls the `RENDER_DEPLOY_HOOK_URL` and `VERCEL_DEPLOY_HOOK_URL` secrets when configured. There is no Render Blueprint or `render.yaml` in this repository.

## License

MIT. See [LICENSE](LICENSE).
