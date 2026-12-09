@AGENTS.md

# Supply Network — project context

Pura Vida Hackathon (Stellar). Track: **Trustless Work**. Category: **Genesis**.
Deadline: Monday 2026-12-08, 11:59 p.m. Costa Rica time. Deliverables: working product on Stellar Testnet, pitch with live demo, Scope of Work draft.
Live: https://supply-network-liard.vercel.app · Repo: github.com/gothimhan/supply-network

## Problem
SME buyers and suppliers lose money and trust when contracting supplies: either the buyer prepays without a quality guarantee, or the supplier delivers without a payment guarantee, and quality acceptance is settled by hand with no verifiable record.

## Solution
The buyer locks USDC in a Trustless Work escrow; it is released when the inspection meets the agreed PNCT (tolerated non-conforming percentage); the received lot gets a digital passport verifiable by QR.

## Repository owner
The owner does not code (business administration / finance background). **Talk to them in simple Rioplatense Spanish ("vos").** Work in small stages, stop at the end of each one and explain how to test it. Do not move to the next stage without their OK. Repository content (docs, comments) is in English; the app UI stays in Spanish.

## Stack
Next.js (App Router, `src/`) + TypeScript + Tailwind · Trustless Work API (testnet, v1) · Freighter and Cavos embedded wallet · @stellar/stellar-sdk + Horizon testnet · Supabase · qrcode · Vercel.
No custom contracts. Login = connect a wallet.

## Demo flow (happy path)
1. Buyer connects a wallet (USDC trustline if missing).
2. Publishes a request (product, quantity, spec, PNCT %, date).
3. Supplier offers.
4. Buyer accepts → agreement with a hash of the terms.
5. Single-release escrow on Trustless Work. Roles: approver and releaseSigner = buyer; serviceProvider and receiver = supplier; disputeResolver = arbiter.
6. Buyer funds with USDC.
7. Supplier marks delivered.
8. Buyer records the inspection; if non-conforming % ≤ PNCT → approve and release. Otherwise → dispute, the arbiter splits.
9. The lot is created (accepted quantity), with movements and shrinkage.
10. On-chain seal of the passport hash.
11. Public page /lote/[code] with QR, no confidential data.

## Out of scope
ERP, MPS/MRP/CRP, production planning, demand forecasting. AI only if time allows.

## Rules
- Do not invent endpoints or SDKs: check official docs (docs.trustlesswork.com, developers.stellar.org, Raven) before integrating.
- Always Testnet. Show the hash / stellar.expert link of every transaction.
- Never put private keys or API keys in code, the repo or chat. Only in .env.local (ignored) and Vercel variables. Template in .env.example.
- The Trustless Work API key is server-side only.

## Stellar Testnet
- Horizon: https://horizon-testnet.stellar.org
- RPC: https://soroban-testnet.stellar.org
- Passphrase: Test SDF Network ; September 2015
- Friendbot: https://friendbot.stellar.org
