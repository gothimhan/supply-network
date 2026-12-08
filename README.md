# Supply Network

**Abastecimiento B2B con pagos en escrow sobre Stellar.**
Proyecto para la Pura Vida Hackathon · Track Trustless Work · Categoría Genesis.

## Problema
Cuando una pyme contrata a un proveedor, alguien asume el riesgo: o el comprador paga por adelantado sin garantía de calidad, o el proveedor entrega sin garantía de cobro. La aceptación de calidad se decide a mano y no queda un registro verificable del lote.

## Solución
1. El comprador publica una solicitud de abastecimiento con un **PNCT** (porcentaje no conforme tolerado).
2. El proveedor oferta; ambas partes aceptan el acuerdo.
3. El comprador deposita **USDC** en un **escrow de Trustless Work** en Stellar.
4. El proveedor entrega; el comprador registra la inspección.
5. Si el % no conforme está dentro del PNCT, se aprueba y se libera el pago. Si no, se abre una disputa y un árbitro reparte los fondos.
6. El lote recibido entra al inventario con un **pasaporte digital** consultable por **QR**.

## Cómo usa Stellar
- Escrow sin intermediario mediante Trustless Work (contratos Soroban), con roles separados: comprador aprueba, proveedor cobra, árbitro resuelve.
- Pagos en USDC en Stellar Testnet, firmados por la wallet de cada usuario (Freighter).
- Cada transacción se muestra con su enlace verificable en stellar.expert.

## Estado
🚧 En construcción (8/12/2026). Etapa actual: proyecto base.

## Stack
Next.js · TypeScript · Tailwind · Trustless Work · Stellar SDK · Freighter / Stellar Wallets Kit · Supabase · Vercel.

## Correr localmente
```bash
npm install
cp .env.example .env.local   # completar valores
npm run dev
```
Abrir http://localhost:3000.

## Demo
Link de Vercel: _pendiente_.
