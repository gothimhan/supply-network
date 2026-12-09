# Scope of Work context — Supply Network

> Context for drafting the Scope of Work (SOW) required by the Pura Vida Hackathon. State as of 2026-12-08, evening (Costa Rica time). Spanish version: [sow-context.es.md](sow-context.es.md) (older snapshot).

## 1. Event

- **Event:** Pura Vida Hackathon (Stellar). **Track:** Trustless Work. **Category:** Genesis.
- **Deliverables:** working product on Stellar Testnet; pitch with live demo and backup video; Scope of Work draft reviewed with Stellar Raven; Vercel deployment and GitHub repo with README.
- **Live app:** https://supply-network-liard.vercel.app
- **Team:** business administration / finance background, no developer on the team. Built with an AI coding assistant.

## 2. Problem statement

SME buyers and their suppliers lose money and trust when contracting supplies, because one of them must carry the risk: the buyer prepays without a quality guarantee, or the supplier delivers without a payment guarantee. Quality acceptance is settled by hand and leaves no verifiable record.

**Why now / why it matters**
- Trust, not price, is what limits who an SME can buy from or sell to. New suppliers are locked out because buyers will not prepay a stranger.
- Bank instruments (letters of credit, guarantees) are designed for large trade; they are too slow and costly for a single SME purchase order.
- Custodial marketplaces replace one trust problem with another.
- Quality disputes have no shared source of truth, and traceability stops at the invoice.

## 3. Solution

The buyer locks USDC in a **Trustless Work** escrow on Stellar. The payment is released only if the inspection meets the agreed **PNCT** (tolerated percentage of non-conforming units). If it does not, a neutral arbiter splits the funds. The received lot enters inventory with a **digital passport verifiable by QR**, whose hash is sealed on Stellar.

**Differentiator:** an objective, industry-native acceptance criterion (PNCT, comparable to an AQL limit) instead of a generic "approve" button, plus traceability that continues after payment.

## 4. Users and roles

| User | Does | Escrow role |
|---|---|---|
| Buying company (purchasing / finance) | Publishes request, accepts offer, funds, inspects, approves, releases | `approver` + `releaseSigner` |
| Supplier | Offers, delivers, gets paid | `serviceProvider` + `receiver` |
| Arbiter | Resolves quality disputes | `disputeResolver` |
| Supply Network platform | Collects a 1 % fee | `platformAddress` |
| Third party (end customer, auditor) | Checks the lot via QR, no prices shown | — |

## 5. Why Stellar / Trustless Work

1. Non-custodial escrow: funds only move according to the agreed roles and rules.
2. USDC on Stellar: settlement in seconds for fractions of a cent.
3. Public verifiability: every step has a stellar.expert receipt.
4. No custom contracts: audited Trustless Work escrows (Runtime Verification audit, 2025, per Stellar Raven).

## 6. Built and verified (MVP)

Next.js 16 · TypeScript · Tailwind 4 · Supabase (server-only) · Trustless Work API v1 (testnet) · Freighter and Cavos embedded wallet · @stellar/stellar-sdk · qrcode · Vercel.

End-to-end on Testnet with automated scripts:
1. Sign in with Freighter or with email / Google (Cavos embedded wallet); choose role and company name.
2. Account activation and USDC trustline.
3. Request → offer (total computed server-side) → acceptance with arbiter choice → agreement with SHA-256 terms hash.
4. Single-release escrow deployed; roles and amount verified on-chain after deployment.
5. Fund → deliver (with evidence reference) → inspection (server computes the non-conforming % and blocks approval above tolerance) → approve → release. Supplier received 1.974 of 2 USDC after fees.
6. Dispute → arbiter split (suggested: pay only the conforming share).
7. Lot with accepted quantity; movements (out, shrinkage, loss, close) with stock control.
8. Lot passport sealed on-chain (memo hash); public `/lote/[code]` page with QR, no prices, shows whether the history matches the seal.
9. Security: signed-transaction validation (signer, contract, state), atomic state changes, role lock per wallet, confirmation with amount and recipient before money moves.

Visual identity: monochrome ink and white with a cobalt accent, custom logo, plain business language with no crypto jargon.

## 7. Not done yet (do not claim as done)

- Signed sessions (SEP-10 / SEP-53) for non-monetary actions.
- Visible fee breakdown and live escrow balance read from Trustless Work.
- Anchoring the inspection hash in the escrow evidence.

## 8. Out of scope

ERP, MPS/MRP/CRP, production planning, demand forecasting, tokenizing goods. AI is a future phase.

## 9. Business model

- **1 % fee** on each protected purchase, enforced on-chain as the escrow `platformFee`.
- Future: company plans (users, permissions), arbitration fees, supplier financing on funded escrows.
- Initial market: SME buyers and suppliers in Costa Rica and Latin America (food, agro, industrial inputs). Market evidence (3–5 interviews and at least one number) is provided by the team; do not invent it.

## 10. Roadmap for the SOW

| Phase | Deliverables | Notes |
|---|---|---|
| 0 · Hackathon MVP (done) | Full testnet flow, inventory, seal, QR, two wallets | Section 6 |
| 1 · Production security | Signed sessions, per-company permissions, audit | Before mainnet |
| 2 · Frictionless onboarding | Embedded wallet by default, sponsored accounts, USDC ↔ local currency (SEP-24 anchors) | Non-crypto users |
| 3 · Partial deliveries | Multi-release escrow, one milestone per shipment | Supported by Trustless Work |
| 4 · Reputation | Verifiable supplier credentials with ACTA | Guide says ACTA + Trustless Work scores well |
| 5 · Intelligence | AI offer comparison, shrinkage anomaly detection | Optional |
| 6 · Finance | Supplier financing backed by funded escrows; mainnet | — |

For each phase the SOW should state: objective, scope, deliverables, acceptance criteria, duration, payment milestones (which can themselves be modeled as multi-release escrow milestones), assumptions and risks.

## 11. Risks and assumptions

- Testnet vs. mainnet USDC: liquidity and local ramps.
- Inspection quality: the contract does not inspect; the buyer records the data. Hence the arbiter and, later, signed evidence.
- Wallet adoption by SMEs: mitigated by the embedded wallet.
- Payments regulation: the escrow is non-custodial, but needs legal validation per country.
- Unsigned identity for non-monetary actions in the MVP: resolved in phase 1.

## 12. Instructions for whoever drafts the SOW

- Clear, business-oriented language. Formal draft: summary, objectives, scope (in and out), phases and deliverables, timeline, milestones and acceptance criteria, team and roles, assumptions, risks, estimated budget (if requested), next steps.
- Review with **Stellar Raven**, as the hackathon guide recommends.
- Do not invent market metrics, customers or integrations. Anything in section 7 is "in progress" or a future phase.
