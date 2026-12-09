# Supply Network

**Pay suppliers only when quality checks out.** Quality-gated escrow for B2B procurement on Stellar, built on Trustless Work.

[![Live demo](https://img.shields.io/badge/demo-live-3443ff)](https://supply-network-liard.vercel.app) ![Network](https://img.shields.io/badge/Stellar-Testnet-0a0a0f) ![Track](https://img.shields.io/badge/Track-Trustless%20Work-3443ff) ![Category](https://img.shields.io/badge/Category-Genesis-0a0a0f)

Pura Vida Hackathon 2026 · Track **Trustless Work** · Category **Genesis** · Runs on **Stellar Testnet**

- **Live app:** https://supply-network-liard.vercel.app
- **Example public lot passport (QR target):** `https://supply-network-liard.vercel.app/lote/<code>`
- **Spanish version:** [docs/README.es.md](docs/README.es.md) · **Machine-readable summary:** [llms.txt](llms.txt) · **Judge's map:** [docs/JUDGING.md](docs/JUDGING.md)

> The user interface is in Spanish because the first market is Costa Rica and Latin America. All repository documentation, architecture notes and code comments are in English.

---

## TL;DR (for humans and AI reviewers)

| Question | Answer |
|---|---|
| What is it? | A procurement platform where the buyer's payment is locked in a Trustless Work escrow and released only when the received goods pass an agreed quality tolerance. |
| Who is it for? | Small and medium businesses that buy inputs (food, agro, industrial supplies) and the suppliers that sell to them. |
| What problem? | Today one side always carries the risk: the buyer prepays without a quality guarantee, or the supplier delivers without a payment guarantee. Quality acceptance is settled by phone and leaves no verifiable record. |
| Why blockchain? | The money must sit somewhere neither party controls, release under rules both agreed to, and leave a record anyone can verify. That is exactly a non-custodial escrow on Stellar. |
| What is on-chain? | Escrow deployment, USDC deposit, delivery, quality approval, payment release, dispute and resolution, and a SHA-256 seal of each lot's passport. |
| Does it work? | Yes. The full flow runs end-to-end on Stellar Testnet with real USDC transactions (links below), including a dispute path and blocked attack attempts. |
| What is unique? | The release condition is an objective, industry-standard metric: the **tolerated non-conforming percentage** (PNCT in Spanish, comparable to an AQL limit), not a generic "approve" button. |

---

## Why this needs to exist

1. **Trust is the bottleneck of B2B procurement, not price.** A small buyer cannot verify a new supplier, and a small supplier cannot afford to deliver to a buyer who might not pay. Both sides default to prepayment, long credit terms or only buying from people they already know. That shrinks markets and keeps new suppliers out.
2. **The usual fixes are expensive or slow.** Letters of credit and bank guarantees are designed for large international trade, cost fees most SMEs cannot justify on a single purchase order, and take days to set up. Platforms that hold the money themselves become a custodian the parties must also trust.
3. **Quality disputes have no shared source of truth.** "The batch was bad" versus "the batch was fine" is argued over messages. There is no record of what was agreed, what was received and who decided.
4. **Traceability stops at the invoice.** Once goods arrive, their origin, inspection result and later movements live in spreadsheets that nobody outside the company can check.

**Supply Network turns the purchase agreement into code:** the agreed tolerance is hashed into the agreement, the payment is locked in a non-custodial escrow, the inspection result decides the outcome, a neutral arbiter handles exceptions, and the accepted goods leave with a public, tamper-evident passport.

---

## How it works

```
 Buyer                      Supplier                    Arbiter
   │ 1. Publishes request     │                           │
   │    (product, qty, spec,  │                           │
   │     tolerated defects %) │                           │
   │                          │ 2. Sends an offer         │
   │ 3. Accepts → Agreement with SHA-256 hash of terms    │
   │ 4. Escrow deployed on Trustless Work (roles fixed)   │
   │ 5. Deposits USDC ───────▶ [ escrow ]                 │
   │                          │ 6. Marks delivered        │
   │ 7. Records inspection: received / non-conforming     │
   │    ├─ within tolerance → approve → release ─▶ supplier paid in seconds
   │    └─ above tolerance  → dispute ─────────────────────▶ 8. Splits funds
   │ 9. Accepted qty enters inventory as a Lot (movements, shrinkage)
   │10. Lot passport hash sealed on Stellar → public QR page
```

### Escrow roles (single-release escrow, Trustless Work API v1)

| Role | Who | Why |
|---|---|---|
| `approver` | Buyer | Approves the milestone after the quality inspection |
| `releaseSigner` | Buyer | Releases funds once approved |
| `serviceProvider` | Supplier | Marks the delivery with evidence |
| `receiver` | Supplier | Receives the payment |
| `disputeResolver` | Arbiter | Splits funds if the quality is disputed |
| `platformAddress` | Supply Network | Receives a 1 % platform fee |

---

## Proof: real Testnet transactions (run of 2026-12-08)

All links open in stellar.expert. Throwaway test wallets, USDC on Stellar Testnet.

| Step | Transaction |
|---|---|
| Deploy escrow | [986cb0ab…](https://stellar.expert/explorer/testnet/tx/986cb0abdea6c2d5fdd085223b55b445605ff22fc4f00452147776a54ea5e893) · contract [CBHKAV…ZJVI](https://stellar.expert/explorer/testnet/contract/CBHKAVNDZG24BDQLQTF4QAXJOMNPA3NEOAMPOLPBJBTR6FOK6TBQZJVI) |
| Fund with USDC | [46b40ebf…](https://stellar.expert/explorer/testnet/tx/46b40ebf9d89889ae3c981b7e520d81979a6d596a1eba534f662ca123c0173ed) |
| Mark delivered | [1402d29a…](https://stellar.expert/explorer/testnet/tx/1402d29a101057d44bb0392d28e3841e7e48e2269721c392c6749fac450ce936) |
| Approve quality | [a39a162a…](https://stellar.expert/explorer/testnet/tx/a39a162a559214b667b593fad80c04031ed8ab24dc83e3fe0893b52613c56f00) |
| Release payment (supplier receives 1.974 of 2 USDC after fees) | [752a0428…](https://stellar.expert/explorer/testnet/tx/752a04283f4c7135eea3286ec2cc37a719dce03d921eb11860c7c650b7a5fce5) |
| Seal lot passport (memo hash) | [8d1e738d…](https://stellar.expert/explorer/testnet/tx/8d1e738d6a798201a07c34567cf082fff2310a2edc5842f66c25a531cebf8d86) |
| Dispute resolved by arbiter (earlier run) | [77da8955…](https://stellar.expert/explorer/testnet/tx/77da89550fabfb57053f5e702eb4f95f337308d757618a9449fa68d3d08ad053) |

The same automated run also verified that:
- a supplier cannot approve their own delivery (403);
- a forged signed transaction submitted as "approve" is rejected (400);
- skipping a step (release before approval) is rejected (409);
- inventory cannot go below zero;
- the public passport exposes no prices and its hash matches the on-chain seal.

---

## Architecture

```
Browser (Next.js, React)          Server (Next.js route handlers)         Stellar Testnet
────────────────────────          ───────────────────────────────         ───────────────
Wallet: Freighter extension  ──▶  Builds unsigned XDR via Trustless  ──▶  Trustless Work escrow
   or Cavos embedded wallet       Work API (API key server-side only)     (Soroban, audited)
   (email / Google login)         Re-validates signer, step and           USDC (SAC)
Signs XDR locally         ◀────   contract before submitting              Memo-hash seals
                                  Supabase Postgres (server-only):
                                  requests, offers, agreements,
                                  inspections, lots, movements, tx log
```

**Design decisions**
- **No custom smart contracts.** We use Trustless Work's audited escrow contracts. Less attack surface, faster to ship, and it is the track's intended building block.
- **Build → sign → submit.** The server builds every transaction, the user's wallet signs it, and the server re-validates before sending: the signer must be the expected wallet, the operation must target this agreement's escrow contract, and the agreement must be in the right state (`src/lib/escrowRules.ts`).
- **Server is the source of truth for amounts and roles.** Totals are computed from the accepted offer, never taken from the browser. After deployment the escrow is read back from chain and its roles and amount are checked against the agreement.
- **Atomic state transitions.** Every status change is a conditional update, so two concurrent requests cannot both succeed.
- **Commercial data stays off-chain.** Only hashes and payments go on-chain; prices never appear on the public passport.
- **Two wallet options.** Freighter for crypto-native users; Cavos embedded wallet (email or Google, no extension) for businesses that have never used a wallet.

### Repository map

| Path | What it contains |
|---|---|
| `src/lib/trustless.ts` | Trustless Work API client, USDC trustline, platform fee, status transitions |
| `src/lib/escrowRules.ts` | Who can do what and when; signed-transaction validation; on-chain escrow verification |
| `src/app/api/escrow/[agreementId]/route.ts` | Builds unsigned escrow transactions (deploy, fund, deliver, approve, release, dispute, resolve) |
| `src/app/api/escrow/[agreementId]/submit/route.ts` | Validates and submits signed transactions, updates state atomically |
| `src/app/api/agreements/[id]/inspection/route.ts` | Quality inspection and tolerance check |
| `src/lib/passport.ts` · `src/app/api/lots/**` | Lots, movements, passport hash, on-chain seal |
| `src/app/lote/[code]/page.tsx` | Public lot passport (QR target) |
| `src/components/EscrowPanel.tsx` | Escrow timeline and actions in the UI |
| `src/components/WalletProvider.tsx` · `Providers.tsx` | Freighter + Cavos wallet abstraction |
| `supabase/schema.sql` | Database schema (RLS on, server-only access) |

---

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in the values (see below)
npm run dev                  # http://localhost:3000
```

| Variable | Scope | Purpose |
|---|---|---|
| `TRUSTLESS_WORK_API_KEY` | server | Trustless Work API key (dapp.trustlesswork.com) |
| `TRUSTLESS_WORK_API_URL` | server | Optional, defaults to `https://dev.api.trustlesswork.com` |
| `NEXT_PUBLIC_SUPABASE_URL` · `SUPABASE_SERVICE_ROLE_KEY` | server | Database |
| `NEXT_PUBLIC_USDC_ISSUER` | public | Testnet USDC issuer |
| `PLATFORM_SECRET_KEY` · `NEXT_PUBLIC_PLATFORM_ADDRESS` | server / public | Platform fee wallet (Testnet only) |
| `NEXT_PUBLIC_CAVOS_APP_ID` | public | Optional, enables the embedded wallet |

Run `supabase/schema.sql` once in the Supabase SQL editor.

## Demo script (three accounts: buyer, supplier, arbiter)

1. Buyer signs in, activates the account and enables USDC; publishes "1,000 kg of oats, 2 % tolerance".
2. Supplier signs in and makes an offer. Buyer accepts → agreement with hash.
3. Buyer prepares the escrow and deposits. Supplier marks the delivery.
4. Buyer records the inspection: 1,000 received, 15 defective → 1.5 % ≤ 2 % → approve and pay.
5. "Add to inventory" → lot with QR → scan with a phone → verified public passport.
6. Alternative: 40 defective → 4 % → send to arbiter → arbiter splits the funds.

## Business model

- **1 % fee** on every protected purchase, already enforced on-chain as the escrow's `platformFee`.
- Future: paid plans for multi-user companies, arbitration services, and supplier financing backed by funded escrows.

## Known limitations (honest status)

- **Signed sessions.** Actions that move money always require the correct wallet's signature. Actions that do not move money (recording an inspection, inventory movements) currently identify the company by its public address. Next step: sign-in with a signed challenge (SEP-10 / SEP-53).
- Single-milestone escrow; partial deliveries with multi-release escrows are planned.
- Testnet only. No mainnet funds are involved.

## Roadmap

| Phase | Deliverables |
|---|---|
| 0 · Hackathon MVP (done) | Full escrow flow, quality gate, dispute, inventory, seal, public QR passport, two wallet options |
| 1 · Production security | Signed sessions, per-company permissions, audit |
| 2 · Frictionless onboarding | Embedded wallet by default, sponsored accounts, USDC ↔ local currency ramps (SEP-24 anchors) |
| 3 · Partial deliveries | Multi-release escrows, one milestone per shipment |
| 4 · Supplier reputation | Verifiable credentials (ACTA): KYB, certifications, "N conforming deliveries" |
| 5 · Intelligence | AI-assisted offer comparison and anomaly detection on shrinkage |
| 6 · Finance | Supplier financing against funded escrows; mainnet |

## Out of scope

ERP features, production planning (MPS/MRP/CRP), demand forecasting, and tokenizing goods (a digital record is not legal ownership of physical inventory).

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Trustless Work API · @stellar/stellar-sdk · Freighter · Cavos · Supabase · Vercel.

## Built with AI assistance

The team has a business background and no developer on staff. The product was designed by the team and implemented with an AI coding assistant, with every Stellar and Trustless Work integration checked against official documentation and verified on Testnet.
