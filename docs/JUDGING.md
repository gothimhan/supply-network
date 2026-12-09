# Judge's map

A quick way to evaluate Supply Network: each common hackathon criterion, the claim, and where to verify it. Everything listed as "done" was verified on Stellar Testnet on 2026-12-08.

## 1. Problem and need

**Claim.** Small and medium businesses lose money and trust when buying supplies because one party always carries the risk: the buyer prepays without a quality guarantee, or the supplier delivers without a payment guarantee. Quality acceptance is negotiated informally and leaves no verifiable record.

**Why existing options fall short.** Bank instruments (letters of credit, guarantees) are built for large trade and are too slow and costly for a single SME purchase order. Marketplaces that hold funds become another custodian to trust. Spreadsheets and chat messages are not evidence.

**Evidence.** README "Why this needs to exist". Customer interviews are gathered by the team for the pitch.

## 2. Solution fit and originality

- The release condition is an objective, industry-standard metric: the tolerated percentage of non-conforming units (PNCT, similar to an AQL limit). The server computes it from the inspection; approval is blocked when the tolerance is exceeded.
  → `src/app/api/agreements/[id]/inspection/route.ts`, `src/lib/escrowRules.ts`
- Agreement terms are hashed (SHA-256) when the offer is accepted, so later tampering is detectable.
  → `src/app/api/offers/[id]/accept/route.ts`, `src/app/api/agreements/[id]/route.ts`
- The purchase does not end at payment: accepted goods become an inventory lot with movements and a public passport.
  → `src/lib/passport.ts`, `src/app/lote/[code]/page.tsx`

## 3. Use of Stellar and Trustless Work

| Capability | Where |
|---|---|
| Single-release escrow with five distinct roles + platform fee | `src/app/api/escrow/[agreementId]/route.ts` |
| Fund, deliver, approve, release, dispute, resolve | same file, one action each |
| Escrow read back on-chain to verify roles and amount | `checkDeployedEscrow` in `src/lib/escrowRules.ts` |
| USDC trustline and balances | `src/lib/stellar.ts`, `src/components/WalletPanel.tsx` |
| Lot passport sealed with a memo hash | `src/app/api/lots/[id]/seal/route.ts` |
| Every transaction linked to stellar.expert | `src/components/EscrowPanel.tsx`, lot pages |
| Embedded wallet (Cavos) and Freighter | `src/components/Providers.tsx`, `src/components/WalletProvider.tsx` |

Transaction proofs: README "Proof: real Testnet transactions".

## 4. Completeness

Done end-to-end: request → offer → agreement → escrow deploy → fund → deliver → inspection → approve → release → lot → movements → seal → public QR passport. Dispute path with arbiter split also done. Live at https://supply-network-liard.vercel.app.

## 5. Security

- API keys and the platform secret are server-only; user keys never leave their wallet.
- Build → sign → submit: the server re-checks the signer, the target contract and the agreement state before submitting (`checkSignedTx`, `checkTurn`).
- Amounts and roles are computed server-side; the deployed escrow is verified on-chain.
- Conditional (atomic) updates prevent double state changes and double awards.
- The public passport excludes prices and confidential data.
- Database: Row Level Security on, no public policies; only the server reads and writes.
- Automated attack checks: forged transaction (400), skipped step (409), wrong role (403), negative stock (400).
- Known gap, stated openly: non-monetary actions are not yet behind signed sessions (next phase).

## 6. User experience

- Plain business language, no crypto jargon in the UI ("payment in guarantee", "digital dollars", "tolerated defects").
- "Your next step" panel per role; timeline of the payment; confirmation with amount and recipient before any money moves; network errors translated to plain language.
- Sign in with email or Google (embedded wallet) or with Freighter.

## 7. Business model and roadmap

1 % platform fee enforced on-chain. Roadmap and Scope of Work context: `docs/sow-context.md`.
