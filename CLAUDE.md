@AGENTS.md

# Supply Network — contexto del proyecto

Pura Vida Hackathon (Stellar). Track: **Trustless Work**. Categoría: **Genesis**.
Entrega: lunes 8/12/2026, 11:59 p.m. hora de Costa Rica. Entregables: producto funcional en Stellar Testnet, pitch con demo en vivo, borrador de Scope of Work.

## Problema
Pymes compradoras y proveedores pierden dinero y confianza al contratar abastecimiento: o el comprador paga por adelantado sin garantía de calidad, o el proveedor entrega sin garantía de cobro, y la aceptación de calidad se resuelve a mano y sin registro verificable.

## Solución
El comprador bloquea el pago en USDC en un escrow de Trustless Work; se libera cuando la inspección cumple el PNCT (porcentaje no conforme tolerado) pactado; el lote recibido queda con un pasaporte digital verificable por QR.

## Usuario del repo
El dueño del proyecto no programa (perfil Dirección de Empresas / finanzas). Explicar en español simple, rioplatense ("vos"). Trabajar en etapas pequeñas, detenerse al final de cada una y explicar cómo probarla. No avanzar de etapa sin su OK.

## Stack
Next.js (App Router, src/) + TypeScript + Tailwind · Trustless Work API/SDK (testnet) · Freighter vía Stellar Wallets Kit · @stellar/stellar-sdk + Horizon testnet · Supabase (datos) · qrcode · Vercel.
Sin contratos propios. Login = conectar wallet.

## Flujo de la demo (camino feliz)
1. Comprador conecta wallet (trustline USDC si falta).
2. Publica solicitud (producto, cantidad, especificación, PNCT %, fecha).
3. Proveedor oferta.
4. Comprador acepta → Acuerdo con hash de condiciones.
5. Escrow single-release en Trustless Work. Roles: approver y releaseSigner = comprador; serviceProvider y receiver = proveedor; disputeResolver = árbitro.
6. Comprador fondea con USDC.
7. Proveedor marca entregado.
8. Comprador registra inspección; si % no conforme ≤ PNCT → aprobar y liberar. Si no → disputa, el árbitro reparte.
9. Se crea el Lote (cantidad aceptada), movimientos, mermas.
10. Sello on-chain del hash del pasaporte (opcional).
11. Página pública /lote/[código] con QR, sin datos confidenciales.

## Fuera de alcance
ERP, MPS/MRP/CRP, planificación de producción, pronósticos de demanda. IA sólo si sobra tiempo.

## Reglas
- No inventar endpoints ni SDK: consultar docs oficiales (docs.trustlesswork.com, developers.stellar.org, Raven) antes de integrar.
- Testnet siempre. Mostrar hash / link a stellar.expert de cada transacción.
- Nunca claves privadas ni API keys en código, repo o chat. Sólo en .env.local (ignorado) y variables de Vercel. Plantilla en .env.example.
- La API key de Trustless Work se usa sólo del lado del servidor.

## Datos de red (Stellar Testnet)
- Horizon: https://horizon-testnet.stellar.org
- RPC: https://soroban-testnet.stellar.org
- Passphrase: Test SDF Network ; September 2015
- Friendbot: https://friendbot.stellar.org
