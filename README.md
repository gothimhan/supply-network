# Supply Network

**Comprá a proveedores sin pagar a ciegas.** Pagos en garantía para compras entre empresas, liberados solo cuando la calidad cumple, sobre Stellar.

Pura Vida Hackathon 2026 · Track **Trustless Work** · Categoría **Genesis** · Stellar **Testnet**

---

## El problema
Cuando una pyme le compra a un proveedor, uno de los dos asume el riesgo: o el comprador paga por adelantado sin garantía de calidad, o el proveedor entrega sin garantía de cobro. La aceptación de calidad se discute a mano y no queda un registro verificable de qué se recibió.

## La solución
1. El comprador publica una solicitud con su **tolerancia de defectos** (PNCT: porcentaje no conforme tolerado).
2. Los proveedores ofertan; el comprador elige una oferta y se firma un **acuerdo con huella SHA-256** de las condiciones.
3. El comprador deposita **USDC** en un **escrow de Trustless Work**: nadie puede mover el dinero fuera de las reglas.
4. El proveedor registra la entrega (con evidencia).
5. El comprador carga el control de calidad. Si los defectos están dentro de lo pactado, aprueba y **el proveedor cobra en segundos**. Si no, un **árbitro neutral** reparte el dinero.
6. Lo recibido entra al **inventario** como lote, con movimientos (salidas, mermas), un **sello de autenticidad en Stellar** y un **pasaporte público por QR** (sin precios ni datos confidenciales).

## Por qué Stellar
- **Escrow sin custodio** (Trustless Work, contratos Soroban auditados): roles separados — comprador aprueba y libera, proveedor cobra, árbitro resuelve disputas.
- **USDC** con liquidación en segundos y comisiones de fracciones de centavo.
- **Verificable por cualquiera**: cada paso muestra su enlace en stellar.expert; el pasaporte del lote se ancla con un memo hash.

## Comprobantes reales en Testnet (corrida del 8/12/2026)
| Paso | Transacción |
|---|---|
| Crear escrow | [986cb0ab…](https://stellar.expert/explorer/testnet/tx/986cb0abdea6c2d5fdd085223b55b445605ff22fc4f00452147776a54ea5e893) · contrato [CBHKAV…ZJVI](https://stellar.expert/explorer/testnet/contract/CBHKAVNDZG24BDQLQTF4QAXJOMNPA3NEOAMPOLPBJBTR6FOK6TBQZJVI) |
| Depositar USDC | [46b40ebf…](https://stellar.expert/explorer/testnet/tx/46b40ebf9d89889ae3c981b7e520d81979a6d596a1eba534f662ca123c0173ed) |
| Entrega registrada | [1402d29a…](https://stellar.expert/explorer/testnet/tx/1402d29a101057d44bb0392d28e3841e7e48e2269721c392c6749fac450ce936) |
| Calidad aprobada | [a39a162a…](https://stellar.expert/explorer/testnet/tx/a39a162a559214b667b593fad80c04031ed8ab24dc83e3fe0893b52613c56f00) |
| Pago liberado (proveedor recibe 1,974 de 2 USDC; 1 % comisión) | [752a0428…](https://stellar.expert/explorer/testnet/tx/752a04283f4c7135eea3286ec2cc37a719dce03d921eb11860c7c650b7a5fce5) |
| Sello del lote | [8d1e738d…](https://stellar.expert/explorer/testnet/tx/8d1e738d6a798201a07c34567cf082fff2310a2edc5842f66c25a531cebf8d86) |

También se probó el camino de **disputa** (el árbitro reparte entre proveedor y comprador).

## Cómo funciona por dentro
```
Navegador (Next.js)            Servidor (Next.js API)              Stellar Testnet
─────────────────────          ─────────────────────────           ────────────────
Billetera Freighter  ─firma─▶  arma la transacción con        ─▶  Escrow Trustless Work
o Cavos (email/Google)         la API de Trustless Work            (Soroban) + USDC
                               valida quién firma, qué paso
                               y qué contrato antes de enviar
                               Supabase: solicitudes, ofertas,
                               inspecciones, lotes, movimientos
```
- **La API key de Trustless Work vive solo en el servidor.** Las claves de los usuarios nunca salen de su billetera.
- **Montos y roles se calculan en el servidor** a partir del acuerdo, no del navegador. Al crear el escrow se lee el contrato on-chain y se verifica que roles y monto coincidan.
- **Reglas de turno**: cada acción tiene quién puede hacerla y desde qué estado (`src/lib/escrowRules.ts`); los cambios de estado son atómicos.
- **On-chain**: escrow, depósitos, aprobación, pago, disputa, sello del lote. **Off-chain**: datos comerciales (nunca texto confidencial en la cadena).

Roles del escrow (single-release): `approver` y `releaseSigner` = comprador · `serviceProvider` y `receiver` = proveedor · `disputeResolver` = árbitro · `platformAddress` = Supply Network (1 %).

## Billeteras
- **Freighter** (extensión del navegador), en Testnet.
- **Cavos** (billetera embebida): entrar con email o Google, sin instalar nada. Se activa con `NEXT_PUBLIC_CAVOS_APP_ID`.

## Correr localmente
```bash
npm install
cp .env.example .env.local   # completar las variables (ver abajo)
npm run dev                  # http://localhost:3000
```
Variables (`.env.example`): `TRUSTLESS_WORK_API_KEY` (servidor), `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (servidor), `NEXT_PUBLIC_USDC_ISSUER`, `PLATFORM_SECRET_KEY` (servidor, solo Testnet), `NEXT_PUBLIC_PLATFORM_ADDRESS`, `NEXT_PUBLIC_CAVOS_APP_ID` (opcional).
El esquema de la base está en `supabase/`.

## Guion de la demo (3 cuentas: Comprador, Proveedor, Árbitro)
1. Comprador entra, activa la cuenta y habilita dólares digitales; publica "1.000 kg de avena, tolerancia 2 %".
2. Proveedor entra y oferta. Comprador elige la oferta → acuerdo con huella.
3. Comprador prepara la garantía y deposita. Proveedor registra la entrega.
4. Comprador carga el control: 1.000 recibidas, 15 con defectos → 1,5 % ≤ 2 % → aprueba y paga.
5. "Ingresar al inventario" → lote con QR → escanear con el celular → pasaporte público verificado.
6. (Alternativa) 40 defectos → 4 % → enviar al árbitro → el árbitro reparte.

## Limitaciones conocidas (próximos pasos)
- **Sesiones firmadas**: las acciones que no mueven dinero (registrar el control de calidad, mover stock) identifican a la empresa por su dirección pública. Las que mueven dinero sí exigen la firma de la billetera correcta. Próximo paso: inicio de sesión con desafío firmado (SEP-10 / SEP-53).
- Escrow de un solo hito; entregas parciales con multi-release en la siguiente etapa.
- Solo Testnet.

## Visión
Credenciales verificables de proveedores (ACTA), multi-release por entregas parciales, financiamiento a proveedores sobre escrows fondeados, rampas USDC↔colones, IA para comparar ofertas y detectar mermas anómalas.

## Stack
Next.js 16 · React 19 · TypeScript · Tailwind 4 · Trustless Work API · @stellar/stellar-sdk · Freighter · Cavos · Supabase · Vercel.
