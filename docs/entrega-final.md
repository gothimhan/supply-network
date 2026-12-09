# Supply Network — contexto completo para la entrega final

> Estado al lunes 8/12/2026, 22:00 (hora de Costa Rica). **La entrega vence hoy a las 23:59.**
> Pura Vida Hackathon (Stellar) · Track **Trustless Work** · Categoría **Genesis** · Stellar **Testnet**

---

## 1. Links para el formulario de entrega

| Qué | Link |
|---|---|
| App publicada (demo) | https://supply-network-liard.vercel.app |
| Repositorio (público) | https://github.com/gothimhan/supply-network |
| README (inglés) | https://github.com/gothimhan/supply-network#readme |
| Mapa para jurados | https://github.com/gothimhan/supply-network/blob/main/docs/JUDGING.md |
| Resumen para IA | https://supply-network-liard.vercel.app/llms.txt |
| Contexto del Scope of Work | https://github.com/gothimhan/supply-network/blob/main/docs/sow-context.md |
| Pasaporte público de un lote | `https://supply-network-liard.vercel.app/lote/<código>` (lo abre el QR) |

---

## 2. El proyecto en frases listas para usar

**Nombre:** Supply Network

**Tagline (EN):** Pay suppliers only when quality checks out.
**Tagline (ES):** Pagá cuando la calidad cumple. Ni un día antes.

**Problema (EN):** In SME procurement one side always carries the risk: the buyer prepays without a quality guarantee, or the supplier delivers without a payment guarantee. Quality acceptance is settled by phone and leaves no verifiable record.

**Problema (ES):** En las compras entre pymes, uno de los dos siempre asume el riesgo: o el comprador paga por adelantado sin garantía de calidad, o el proveedor entrega sin garantía de cobro. La aceptación de calidad se discute por teléfono y no queda registro verificable.

**Solución (EN):** The buyer locks USDC in a Trustless Work escrow on Stellar. Payment is released only when the inspection meets the agreed tolerance of defective units; otherwise a neutral arbiter splits the funds. Accepted goods enter inventory with a public, tamper-evident passport verifiable by QR.

**Solución (ES):** El comprador deposita dólares digitales (USDC) en una cuenta de garantía de Trustless Work sobre Stellar. El pago se libera solo si el control de calidad cumple la tolerancia de defectos pactada; si no, un árbitro neutral reparte el dinero. La mercadería aceptada entra al inventario con un pasaporte público verificable por QR.

**Por qué es necesario (EN, 4 argumentos):**
1. Trust, not price, is the bottleneck of B2B procurement: new suppliers are locked out because buyers will not prepay a stranger.
2. Bank instruments (letters of credit, guarantees) are built for large trade: too slow and costly for a single SME purchase order.
3. Quality disputes have no shared source of truth: "the batch was bad" vs "the batch was fine" is argued over messages.
4. Traceability stops at the invoice: origin, inspection and later movements live in private spreadsheets.

**Diferencial:** la condición de pago es una métrica objetiva del rubro, el **PNCT** (porcentaje no conforme tolerado, similar a un límite AQL), y no un botón genérico de "aprobar". Además la trazabilidad sigue después del pago: lote, movimientos, sello y QR.

**Por qué Stellar:**
1. Escrow no custodial: nadie, ni siquiera la plataforma, puede mover el dinero fuera de las reglas pactadas.
2. USDC con liquidación en segundos y comisiones de fracciones de centavo.
3. Todo verificable públicamente: cada paso tiene su comprobante en stellar.expert.
4. Sin contratos propios: usamos los escrows auditados de Trustless Work (auditoría de Runtime Verification, 2025, según Stellar Raven).

---

## 3. Qué está construido y verificado

**Flujo completo probado de punta a punta en Testnet (prueba automática del 8/12, todo OK):**
solicitud → oferta → acuerdo con huella SHA-256 → creación del escrow → depósito USDC → entrega → control de calidad → aprobación → pago liberado → lote en inventario → movimientos → sello en Stellar → pasaporte público por QR.
También el camino de **disputa** con reparto del árbitro.

**Roles del escrow (single-release, Trustless Work API v1):**
- `approver` + `releaseSigner` = comprador
- `serviceProvider` + `receiver` = proveedor
- `disputeResolver` = árbitro
- `platformAddress` = Supply Network (1 % de comisión)

**Comprobantes reales (stellar.expert, Testnet):**

| Paso | Transacción |
|---|---|
| Crear escrow | https://stellar.expert/explorer/testnet/tx/986cb0abdea6c2d5fdd085223b55b445605ff22fc4f00452147776a54ea5e893 |
| Contrato del escrow | https://stellar.expert/explorer/testnet/contract/CBHKAVNDZG24BDQLQTF4QAXJOMNPA3NEOAMPOLPBJBTR6FOK6TBQZJVI |
| Depositar USDC | https://stellar.expert/explorer/testnet/tx/46b40ebf9d89889ae3c981b7e520d81979a6d596a1eba534f662ca123c0173ed |
| Entrega registrada | https://stellar.expert/explorer/testnet/tx/1402d29a101057d44bb0392d28e3841e7e48e2269721c392c6749fac450ce936 |
| Calidad aprobada | https://stellar.expert/explorer/testnet/tx/a39a162a559214b667b593fad80c04031ed8ab24dc83e3fe0893b52613c56f00 |
| Pago liberado (proveedor recibió 1,974 de 2 USDC) | https://stellar.expert/explorer/testnet/tx/752a04283f4c7135eea3286ec2cc37a719dce03d921eb11860c7c650b7a5fce5 |
| Sello del lote | https://stellar.expert/explorer/testnet/tx/8d1e738d6a798201a07c34567cf082fff2310a2edc5842f66c25a531cebf8d86 |
| Disputa resuelta por el árbitro (corrida anterior) | https://stellar.expert/explorer/testnet/tx/77da89550fabfb57053f5e702eb4f95f337308d757618a9449fa68d3d08ad053 |

**Seguridad (verificado con ataques simulados):**
- Transacción falsificada enviada como "aprobar" → rechazada (400).
- Saltar un paso (pagar antes de aprobar) → rechazado (409).
- El proveedor no puede aprobar su propia entrega → rechazado (403).
- No se puede sacar más stock del que hay.
- El pasaporte público no muestra precios y su huella coincide con el sello en Stellar.
- Las claves (Trustless Work, Supabase, plataforma) viven solo en el servidor; el historial del repo fue revisado y no contiene secretos.

**Experiencia de uso:**
- Interfaz en español, en lenguaje de negocio y sin jerga cripto: "pago en garantía", "dólares digitales", "tolerancia de defectos".
- Panel "Tu próximo paso" según el rol.
- Confirmación con monto y destinatario antes de mover dinero.
- Errores de la red traducidos a lenguaje simple.
- Identidad visual propia: negro tinta, blanco y acento cobalto, logo propio, títulos en dos tonos.

**Dos formas de entrar:**
- **Freighter** (extensión del navegador): funciona.
- **Cavos** (billetera embebida, email o Google, sin instalar nada): integrada y configurada. El ingreso con Google llega a Cavos. Una cuenta de Google usada **antes** de activar la recuperación quedó sin respaldo y solo abre en el navegador donde se creó: para la demo usar una cuenta de Google o un email **nuevos**.

**Evaluación con agentes y Stellar Raven:**
- Ronda 1 (jurado simulado): problema 8, uso de Stellar 8, completitud 8, UX 7, código 6, negocio 6, README 4. Se corrigieron README, seguridad del envío firmado, jerga y diseño.
- Ronda 2 (Raven): checklist oficial de transacciones de Stellar → se agregó confirmación previa de monto y errores en lenguaje simple. Proyectos parecidos encontrados (Verdikt, AgroTrace, LotChain): ninguno combina garantía de pago + control de calidad con tolerancia + inventario con QR.

---

## 4. Limitaciones (decirlas con honestidad si preguntan)

- Las acciones que **no mueven dinero** (cargar el control de calidad, mover stock) identifican a la empresa por su dirección pública; todavía no exigen firma. Las que mueven dinero sí exigen la firma de la billetera correcta. Próximo paso: inicio de sesión con desafío firmado (SEP-10 / SEP-53).
- Escrow de un solo hito; las entregas parciales (multi-release) son la siguiente fase.
- Solo Testnet.
- La interfaz está en español (mercado inicial Costa Rica / Latam); toda la documentación está en inglés.

---

## 5. Guion de la demo en vivo (5 minutos)

Preparar antes: tres cuentas de Freighter en Testnet (Comprador, Proveedor, Árbitro), activadas, con dólares digitales habilitados, y el comprador con USDC de prueba (faucet.circle.com → Stellar Testnet). Tener el celular a mano para escanear el QR.

1. **(30 s) Portada.** "Pagá cuando la calidad cumple. Ni un día antes." Mostrar las dos formas de entrar.
2. **(45 s) Comprador** publica: "1.000 kg de avena, tolerancia 2 %".
3. **(30 s) Proveedor** (cambiar cuenta en Freighter) oferta.
4. **(30 s) Comprador** acepta → acuerdo con huella digital.
5. **(60 s)** Comprador prepara la garantía y deposita → mostrar el comprobante en stellar.expert. Proveedor registra la entrega.
6. **(45 s)** Comprador carga el control: 1.000 recibidas, 15 con defectos → 1,5 % ≤ 2 % → "Aprobar calidad" → "Pagar al proveedor" → el proveedor cobra en segundos.
7. **(45 s)** "Ingresar al inventario" → lote con QR → escanear con el celular → pasaporte público verificado, sin precios.
8. **(15 s) Alternativa (contarla):** con 40 defectos (4 %) el botón de aprobar se bloquea y va al árbitro, que reparte.

Plan B si falla la red en vivo: mostrar el video de respaldo y los comprobantes del punto 3.

---

## 6. Estructura sugerida del pitch (3–5 minutos)

1. **Gancho (20 s):** una historia concreta: la pyme que pagó por adelantado un lote que llegó con defectos, o el proveedor que entregó y no cobró.
2. **Problema (40 s):** los 4 argumentos del punto 2.
3. **Solución (40 s):** pago en garantía + control de calidad con tolerancia + árbitro + pasaporte QR.
4. **Demo (2 min):** punto 5.
5. **Por qué Stellar / Trustless Work (30 s):** no custodial, USDC en segundos, verificable, contratos auditados.
6. **Modelo de negocio (20 s):** 1 % por operación protegida, ya cobrado on-chain. A futuro: planes para empresas, arbitraje, financiamiento a proveedores.
7. **Evidencia de mercado (20 s):** entrevistas del equipo y al menos un dato numérico. **Completar con datos reales del equipo; no inventar.**
8. **Hoja de ruta y cierre (20 s):** seguridad de producción → onboarding sin fricción → entregas parciales → reputación con ACTA → IA → financiamiento. Frase de cierre con el tagline.

---

## 7. Hoja de ruta (para el pitch y el Scope of Work)

| Fase | Entregables |
|---|---|
| 0 · MVP hackathon (hecho) | Flujo completo en Testnet, disputa, inventario, sello, QR, dos billeteras |
| 1 · Seguridad de producción | Sesiones firmadas (SEP-10 / SEP-53), permisos por empresa, auditoría |
| 2 · Onboarding sin fricción | Billetera embebida por defecto, cuentas patrocinadas, rampas USDC ↔ colones (anchors SEP-24) |
| 3 · Entregas parciales | Escrow multi-release: un hito por envío |
| 4 · Reputación de proveedores | Credenciales verificables con ACTA (KYB, certificaciones, "N entregas conformes") |
| 5 · Inteligencia | IA para comparar ofertas y detectar mermas anómalas |
| 6 · Finanzas | Financiamiento a proveedores con escrows fondeados como garantía; mainnet |

Para el Scope of Work: por cada fase definir objetivo, alcance, entregables, criterios de aceptación, duración, hitos de pago (pueden modelarse como hitos de un escrow multi-release), supuestos y riesgos. Contexto completo en `docs/sow-context.md`. La guía pide revisarlo con **Stellar Raven**.

**Fuera de alcance:** ERP, planificación de producción (MPS/MRP/CRP), pronósticos de demanda, tokenizar mercadería.

**Riesgos:** liquidez y rampas locales de USDC en mainnet; la calidad la carga el comprador (por eso existe el árbitro); adopción de billeteras por pymes (mitigado con la billetera embebida); regulación de pagos por país.

---

## 8. Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Trustless Work API v1 · @stellar/stellar-sdk · Freighter · Cavos (@cavos/kit) · Supabase · Vercel. Desarrollado por un equipo con perfil de negocios, con asistencia de IA; cada integración se verificó contra la documentación oficial y en Testnet.

---

## 9. Checklist final (antes de las 23:59)

- [x] Flujo principal de punta a punta en Testnet
- [x] Demo publicada en Vercel
- [x] Repo público en GitHub con README en inglés
- [x] Sin claves secretas en el código ni en el historial
- [ ] Datos de mercado reales (entrevistas y un número) en el pitch
- [ ] Pitch armado y ensayado
- [ ] Video de respaldo grabado (2–3 min, con la demo del punto 5)
- [ ] Borrador de Scope of Work (revisado con Raven)
- [ ] Confirmar elegibilidad: equipo de Costa Rica, máx. 5 personas, sin Instawards activo ni proyecto en el Stellar Community Fund
- [ ] Enviar el formulario (no a último minuto)
