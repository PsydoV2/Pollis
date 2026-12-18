# 🗳️ Pollis

> A decentralized polling platform built on Ethereum. Create polls, vote with your wallet, and let the blockchain handle the rest — no middleman, no manipulation.

This is a learning project to explore Web3 development with Solidity and Next.js.

---

## Features

- **Create polls** — public or unlisted, with a custom duration
- **Vote on-chain** — one vote per wallet, enforced by the smart contract
- **Unlisted polls** — hidden from the feed, shared via direct link
- **Live results** — yes/no vote counts update in real time
- **Wallet login** — no account, no password, just your MetaMask

---

## Tech Stack

| Layer                  | Technology              |
| ---------------------- | ----------------------- |
| Smart Contract         | Solidity ^0.8.28        |
| Local Blockchain       | Hardhat v3              |
| Frontend               | Next.js 16 + TypeScript |
| Wallet Connection      | wagmi + RainbowKit      |
| Blockchain Interaction | viem + ethers.js        |
| Testing                | Mocha + Chai            |

---

## Smart Contract

### Functions

| Function                                     | Description                                                                               |
| -------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `createPoll(question, duration, isUnlisted)` | Create a poll with a question (max. 200 UTF-8 bytes), duration in seconds, and visibility |
| `vote(pollId, voteYes)`                      | Vote yes or no on a poll                                                                  |
| `getPoll(pollId)`                            | Read a poll's current state and results                                                   |
| `getPollCount()`                             | Get the total number of polls                                                             |

### Events

| Event                                      | Description                        |
| ------------------------------------------ | ---------------------------------- |
| `PollCreated(pollID, creator, isUnlisted)` | Emitted when a new poll is created |
| `Vote(pollID, voter, voteYes)`             | Emitted when a vote is cast        |

### Rules enforced on-chain

- Each wallet can only vote once per poll
- Votes are rejected after the poll has expired
- Unlisted polls are hidden from the feed (filtered by the frontend) and opened via direct link

> **Unlisted ≠ private.** Everything on a public blockchain is readable by anyone. Poll IDs are sequential and `getPollsBatch` returns unlisted polls too, so anyone can find them. Don't put secrets in a poll question.

- All results are publicly verifiable on the blockchain

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [MetaMask](https://metamask.io/) browser extension

### Installation

```bash
git clone https://github.com/PsydoV2/Pollis.git
cd Pollis
npm install
```

### Run a local blockchain

```bash
npx hardhat node
```

Starts a local Ethereum node at `http://127.0.0.1:8545` with 20 funded test accounts.

### Deploy the contract

In a second terminal:

```bash
npm run deploy
```

This deploys to the running local node, copies the ABI to `web/src/lib/pollisAbi.ts` and writes `NEXT_PUBLIC_CONTRACT_ADDRESS` and `NEXT_PUBLIC_CHAIN_ID` to `web/.env.local`. For Sepolia use `npm run deploy:sepolia` (needs `SEPOLIA_RPC_URL` and `SEPOLIA_PRIVATE_KEY` as Hardhat config variables).

If you only changed the contract and want to update the frontend ABI: `npm run export-abi`.

### Run the frontend

```bash
cd web
npm install
npm run dev
```

### Run tests

```bash
npx hardhat test
```

---

## Environment Variables

`web/.env.local` (inlined at build time — set them before `npm run build`):

| Variable                               | Required          | Description                                                                                          |
| -------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_CHAIN_ID`                 | no                | `31337` (Hardhat), `11155111` (Sepolia) or `1` (Mainnet). Default: Hardhat in dev, Sepolia in builds |
| `NEXT_PUBLIC_CONTRACT_ADDRESS`         | yes, except local | Address of the deployed Pollis contract. The build fails if it is missing                            |
| `NEXT_PUBLIC_RPC_URL`                  | no                | Custom RPC endpoint (recommended for Sepolia/Mainnet — public RPCs are rate-limited)                 |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | no                | Enables WalletConnect / mobile wallets. Without it only browser wallets (MetaMask etc.) are shown    |

Get a free Project ID at [cloud.reown.com](https://cloud.reown.com).

---

## Deployment (static export)

```bash
cd web
npm run build
```

The site is exported to `web/out/` — plain HTML/JS/CSS, upload it to any static host. A single poll is opened via `/?poll=<id>`, so no server-side routing is needed (`public/.htaccess` is included for Apache). Fonts are bundled at build time; the site makes no requests to Google.

---

## Project Structure

```
pollis/
├── contracts/Pollis.sol        # Solidity smart contract
├── ignition/modules/Pollis.ts  # Hardhat Ignition deploy module
├── scripts/
│   ├── deploy.mjs              # Deploy + export ABI + write web/.env.local
│   └── export-abi.mjs          # Copy ABI from artifacts into the web app
├── test/Pollis.ts              # Contract tests
├── web/                        # Next.js frontend (static export)
│   └── src/
│       ├── app/                # layout + single page (/?poll=<id> for one poll)
│       ├── components/         # Header, CreatePoll, PollList, PollDetails, PollView, NetworkBanner, …
│       ├── hooks/              # useContractTx, usePollTiming, usePollisEvents
│       └── lib/                # chain/wagmi config, contract address + ABI, helpers
└── hardhat.config.ts
```

---

## Why Pollis?

Traditional polls rely on a central server — the owner can manipulate results, delete votes, or shut it down. Pollis puts the logic on the blockchain: once a poll is created, nobody (not even the creator) can change the votes. Results are final, transparent, and permanent.
