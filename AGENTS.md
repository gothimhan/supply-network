<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Supply Network — guide for AI agents

Quality-gated escrow for B2B procurement on Stellar (Trustless Work). Start with `llms.txt` and `README.md`; `docs/JUDGING.md` maps each evaluation criterion to code.

## Domain in one paragraph
A buyer publishes a purchase request with a tolerated percentage of non-conforming units (PNCT). A supplier offers; the buyer accepts, creating an agreement whose terms are SHA-256 hashed. A Trustless Work single-release escrow is deployed (approver + releaseSigner = buyer, serviceProvider + receiver = supplier, disputeResolver = arbiter, platformAddress = platform, 1 % fee). The buyer funds it with USDC, the supplier marks delivery, the buyer records the inspection. Within tolerance → approve and release. Above → dispute, the arbiter splits funds. The accepted quantity becomes an inventory lot with movements, a passport hash sealed on Stellar (memo hash) and a public QR page.

## Agreement state machine
`accepted → escrow_created → funded → delivered → approved → released`, with `funded | delivered → disputed → resolved`. The rules (who may act, from which state) live in `src/lib/escrowRules.ts` and are enforced both when building and when submitting a transaction.

## Invariants — do not break
- Testnet only. Network passphrase `Test SDF Network ; September 2015`.
- Secrets (`TRUSTLESS_WORK_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PLATFORM_SECRET_KEY`) are server-only. Never import `src/lib/db.ts` or `src/lib/trustless.ts` from client components. Never print `.env.local` values.
- Transactions follow build (server) → sign (user wallet) → submit (server re-validates with `checkTurn` and `checkSignedTx`). Never accept amounts, roles or contract ids from the browser.
- State changes are conditional updates (`.eq("status", previous)`); keep them atomic.
- The public passport (`buildPassport`, `/api/public/lots/[code]`) must never include prices or commercial terms.
- Do not invent Trustless Work or Stellar endpoints; check docs.trustlesswork.com and developers.stellar.org.

## Conventions
- Next.js 16 App Router with `cacheComponents`; route handler `params` is a Promise. Client pages use `useParams`.
- The UI copy is Spanish (target market Costa Rica / LatAm) in plain business language: say "pago en garantía", not "escrow"; "dólares digitales", not "USDC"; "billetera", not "wallet". Code, comments and docs are English.
- API errors are thrown as `HttpError(status, message)` and wrapped by `handle()` in `src/lib/db.ts`.
- Verify with `npx tsc --noEmit`, `npx eslint src` and `npm run build`.
