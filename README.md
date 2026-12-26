<div align="center">
  <img src="Capillo-Banner-5x2-120.png" alt="Trade US small-cap perps against one pool. Capillo" width="100%" />
  <h1>Capillo</h1>
  <p><strong>Trade US small-cap perps against one pool.</strong></p>
  <p>An interactive local demo of a proposed synthetic perpetuals venue on Base.</p>
  <p>
    <img alt="CI" src="https://github.com/notadeveloper7/capillo/actions/workflows/ci.yml/badge.svg" />
    <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-yellow.svg" /></a>
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white" />
    <img alt="Bun" src="https://img.shields.io/badge/Bun-1.x-000000?logo=bun&logoColor=white" />
    <img alt="React + Vite" src="https://img.shields.io/badge/React%20%2B%20Vite-19%20%2F%208-646CFF?logo=vite&logoColor=white" />
    <img alt="Base" src="https://img.shields.io/badge/Base-8453-0052FF?logo=coinbase&logoColor=white" />
  </p>
</div>

Capillo is a design for synthetic US small-cap perpetuals settled in USDC on Base. Traders would take isolated long or short positions against a shared pool called the Well; they would not hold shares or receive shareholder rights. Each market’s open-interest cap is sized to the pool’s stated loss budget.

**This repository’s frontend is a local simulation.** Sample prices, balances, orders, receipts, account activity, and Well settlement are fictional and stored in the browser. Wallet support only displays a public address and requests the Base network. It does not fetch balances, ask for signatures, approve tokens, trade, or send transactions. The API currently exposes only a scaffold health endpoint; the Solidity contract is a placeholder. Nothing here is a deployed Capillo venue, and the contracts have not been audited.

## Frontend

The interactive demo includes a market board, simulated trading workspace and chart, portfolio, Well, protocol overview, and product guides. Its sample data illustrates proposed limits and fees; it is not live market data or historical account performance.

| Area | What the demo shows |
| --- | --- |
| Markets | Fictional small-cap tickers, market states, capacity, and sample marks |
| Trading | Local long/short simulation, order review, trims, close receipts, and direct exit at mark |
| Chart | Synthetic candles, interval and display controls, and a sample anchor overlay |
| Portfolio | Browser-local positions, simulated PnL, activity, and CSV export |
| The Well | Sample pool value, deposit/withdrawal requests, and next-mark settlement simulation |
| Wallet | Optional MetaMask or Phantom account display and Base network switching; never trade authorization |
| Guides | Explanations of proposed mechanics and limitations |

## Product design

| Rule | Proposal |
| --- | --- |
| Listings | US-listed companies under $2B market cap, at least $1 per share, at least $2M average daily volume, and a live reference feed |
| Market sizing | Open-interest and exposure caps derive from the Well’s value and stress-loss budget |
| Pricing | Signed marks checked against a separately signed anchor; eligible feeds and their terms must pass gate G1 |
| Exits | `exitAtMark` is designed to close against an accepted on-chain mark without a quote server |
| Depositors | Well shares represent exposure to changing pool value; depositors can lose |

The launch design is gated on M0 checks G1–G8. G1 must establish that appropriate small-cap feeds exist, update often enough, and may be carried to Base. If G1 fails, the design says not to launch. The complete overview is kept in the private `technical-docs/` directory and is intentionally excluded from the public mirror.

## Repository layout

| Path | Responsibility |
| --- | --- |
| `src/`, `public/` | React + Vite frontend and local assets |
| `tests/` | Simulation, browser, and wallet-provider tests |
| `backend/` | Bun + Express API scaffold, PostgreSQL pool and migration runner |
| `contracts/` | Foundry scaffold targeting Base mainnet (chain ID 8453) |
| `.github/workflows/ci.yml` | Frontend/backend/contract checks, GHCR publishing, and optional Render/Vercel hooks |

## Getting started

Requirements: Bun 1.4+, Node.js 22.12+, PostgreSQL 16+, and Foundry for contract work. Google Chrome is needed for the browser suites.

```sh
bun install
bun run dev
```

Open [http://127.0.0.1:5178](http://127.0.0.1:5178). The frontend demo runs without the backend or a wallet. To run the API, create a local database matching `backend/.env.example`, then:

```sh
cp backend/.env.example backend/.env
cd backend && bun install && bun run dev
```

## Checks

```sh
bun run test
bun run build
bunx playwright install chrome
BROWSER=chrome bun run test:browser
BROWSER=chrome bun run test:wallet
cd backend && bun run check && bun test
cd contracts && forge test
```

To preview the production build locally, run `bun run build` and then `bun run preview`; it serves the built site at `http://127.0.0.1:4178`.

## Deployment

The frontend is configured for Vercel and the API for Render. CI publishes the backend image to GHCR, then calls the `RENDER_DEPLOY_HOOK_URL` and `VERCEL_DEPLOY_HOOK_URL` secrets when configured. There is no Render Blueprint or `render.yaml` in this repository. Publishing the demo does not make the proposed venue live.

## License and notices

MIT. See [LICENSE](LICENSE) and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
