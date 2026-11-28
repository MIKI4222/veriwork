# VeriWork

VeriWork helps clients and contractors agree on acceptance criteria for digital work and verify submitted evidence through GenLayer consensus. Validators independently inspect a public source, and the contract records the resulting verdict and report. The app also includes an SLA incident ledger that assesses downtime from public reports.

## Contracts

| Contract | Studio Next address | Purpose |
| --- | --- | --- |
| Milestone Judge | [`0xbE35284A359C6C21d8Dc258903abE6aEca7607f8`](https://explorer-studio-next.genlayer.com/address/0xbE35284A359C6C21d8Dc258903abE6aEca7607f8) | Milestones, evidence submissions, revisions, and verdicts |
| ServiceCreditLedger | [`0x864236bEFF5762Ef809e3ed3F163F3df03EB56C8`](https://explorer-studio-next.genlayer.com/address/0x864236bEFF5762Ef809e3ed3F163F3df03EB56C8) | Incident registration, downtime assessment, and assessment history |

These deployments support evidence verification and SLA assessment. Service credits, transfers, escrow, and settlement require a payment contract.

## Architecture

The app uses Next.js App Router, React, TypeScript, and Tailwind. GenLayerJS reads Studio Devnet (chain ID 61997) and uses an EIP-1193 wallet for writes. The interface displays each transaction ID and tracks finalization. You can retry tracking the same transaction if polling is interrupted.

- `/` — protocol overview, interactive workflow, and on-chain counts.
- `/workspace` — milestone list, filters for the current page, and milestone creation.
- `/milestone/[id]` — evidence, review requests, and on-chain reports.
- `/treasury` — public SLA incident ledger and assessment history.
- `/docs` — architecture and reviewer walkthrough.

## Local setup

Use Node.js 20.9 or later. Copy `.env.example` to `.env.local` to override the defaults.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Reads need RPC access. Writes require a connected wallet with test GEN on Studio Devnet. See `/docs` for a sample evidence URL and a two-wallet walkthrough.

```sh
npm run lint
npm run build
```

## Deploy to Vercel

Import the GitHub repository, keep the root directory at `./`, and select the Next.js preset. Set any public configuration overrides from `.env.example` in the Vercel project settings. Once the deployment is ready, open the site and verify that both contract counts load.

## GenLayer Portal submission

Include the deployed app URL, repository, contract addresses, and transaction IDs from a complete test run. A reviewer should be able to trace milestone creation, evidence submission, and the finalized review. The Equivalence Principle governs how validators compare evidence assessments. The separate SLA ledger demonstrates independent verification of incident intervals and deterministic calculation of their union.

[GenLayer Portal](https://portal.genlayer.foundation/how-it-works/) · [Builder Resources](https://portal.genlayer.foundation/builders/resources/)
