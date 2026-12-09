# Contexto para redactar el Scope of Work (SOW) — Supply Network

> Documento de contexto para otra sesión o panel. Contiene lo que hay que saber para escribir el **borrador de Scope of Work** que pide la Pura Vida Hackathon.
> Estado al **lunes 8/12/2026, alrededor de las 19:00 (hora de Costa Rica)**. La entrega vence hoy a las **11:59 p.m.**

---

## 1. Datos de la convocatoria

- **Evento:** Pura Vida Hackathon (Stellar).
- **Track:** Trustless Work. **Categoría:** Genesis.
- **Entregables:**
  1. Producto funcional en Stellar Testnet.
  2. Pitch con demo en vivo y video de respaldo.
  3. **Borrador de Scope of Work**, revisado con Stellar Raven como recomienda la guía.
  4. Deploy en Vercel y repo en GitHub con README.
- **Repo:** https://github.com/gothimhan/supply-network (todavía privado; se hace público antes de entregar).
- **Equipo:** perfil Dirección de Empresas / finanzas, sin programador en el equipo. El desarrollo se hizo con asistencia de IA.
- **Elegibilidad:** el equipo debe confirmarla (Costa Rica, máximo 5 personas, sin Instawards activo ni proyecto en el Stellar Community Fund).

## 2. Problema (una frase)

Las pymes compradoras y sus proveedores pierden dinero y confianza al contratar abastecimiento, porque uno de los dos tiene que asumir el riesgo:

- o el comprador paga por adelantado sin garantía de calidad,
- o el proveedor entrega sin garantía de cobro.

Además, la aceptación de calidad se resuelve a mano y sin un registro verificable.

## 3. Solución (una frase)

El comprador bloquea el pago en USDC en un escrow de **Trustless Work** sobre Stellar. El pago se libera solo si la inspección cumple el **PNCT** pactado (porcentaje no conforme tolerado, es decir, el % de defectos aceptado). Si no lo cumple, un árbitro neutral reparte los fondos. El lote recibido entra al inventario con un **pasaporte digital verificable por QR**.

**Diferencial:** el criterio de aceptación es objetivo y propio del rubro (PNCT). La mayoría de los escrows usan una aprobación genérica.

## 4. Usuarios y roles

| Usuario | Qué hace | Rol en el escrow (Trustless Work) |
|---|---|---|
| Empresa compradora (jefe de compras/finanzas) | Publica la solicitud, acepta la oferta, deposita, inspecciona, aprueba y libera | `approver` + `releaseSigner` |
| Proveedor | Oferta, entrega y cobra | `serviceProvider` + `receiver` |
| Árbitro | Resuelve las disputas de calidad | `disputeResolver` |
| Plataforma Supply Network | Cobra una comisión del 1% | `platformAddress` |
| Tercero (cliente final, auditor) | Consulta el lote por QR, sin ver precios | — |

## 5. Por qué Stellar / Trustless Work

1. **Escrow sin intermediario que custodie el dinero:** los fondos solo se mueven según los roles y reglas pactadas.
2. **USDC en Stellar:** liquidación en segundos y por fracciones de centavo, sin transferencias internacionales.
3. **Verificabilidad pública:** cada paso (crear, depositar, entregar, aprobar, liberar, disputar, resolver, sellar el lote) tiene un comprobante en stellar.expert.
4. **Sin contratos propios:** se usan los escrows auditados de Trustless Work, como recomienda la guía.

## 6. Qué está construido y verificado (MVP actual)

**Stack:**
- Next.js 16 (App Router), TypeScript y Tailwind 4.
- Supabase (Postgres), accedido solo desde el servidor.
- API REST de Trustless Work **v1** en testnet (`dev.api.trustlesswork.com`).
- Freighter para firmar, y `@stellar/stellar-sdk` con Horizon testnet.
- Librería `qrcode`.

**Flujo completo, probado de punta a punta en Testnet con scripts automáticos:**
1. Login = conectar la wallet (Freighter). Se elige el rol y el nombre de la empresa.
2. Habilitar USDC (trustline) y cargar XLM de prueba.
3. El comprador publica la solicitud: producto, cantidad, especificación, PNCT % y fecha.
4. El proveedor oferta. El precio total se calcula en el servidor.
5. El comprador acepta y elige el árbitro. Se crea el **Acuerdo** con la **huella SHA-256** de las condiciones; si alguien altera la base de datos, se detecta.
6. **Escrow single-release** en Trustless Work. Los montos y roles salen siempre del servidor, nunca del navegador.
7. El comprador deposita USDC.
8. El proveedor marca la entrega, con referencia de remito.
9. El comprador registra la inspección. El servidor calcula el % no conforme y lo compara con el PNCT. **No deja aprobar si se supera el PNCT.**
10. Si cumple, el comprador aprueba y libera: el proveedor cobra. En la prueba, de 2 USDC el proveedor recibió 1,974 (descontadas la comisión del 1% de la plataforma y la de Trustless Work).
11. Si no cumple, se abre una disputa y el árbitro reparte el monto. La sugerencia es pagar solo la proporción conforme.
12. **Lote:** entra al inventario con la cantidad aceptada (recibidas − no conformes). Se registran movimientos (salida, merma, pérdida, cierre) y el servidor no deja sacar más stock del disponible.
13. **Sello on-chain del lote:** una transacción del comprador con la huella SHA-256 del pasaporte en el memo.
14. **Página pública `/lote/[código]` con QR:** muestra proveedor, calidad, trayectoria y comprobantes. No muestra precios. Indica si el historial coincide con el último sello.

**Pantallas:**
- Landing.
- Onboarding.
- Panel con **"Tu próximo paso"** por rol.
- Compras y oportunidades.
- Acuerdos con una línea de tiempo del pago protegido.
- Inventario.
- Detalle de lote con QR y sello.
- Pasaporte público.

La identidad visual es propia: verde bosque con acento lima, en lenguaje de negocio y sin jerga técnica.

**Transacciones de ejemplo en Testnet** (wallets de prueba descartables, verificables en `https://stellar.expert/explorer/testnet/tx/<hash>`):

| Paso | Hash |
|---|---|
| Crear escrow | `9ffd763f866b3a2a79ba5cc430223612211256b14011591779772d676359e2ce` |
| Liberar pago | `1960fb98d7dc3038bdb77a490779c1981d7ff71174a07ba69e0057387998b662` |
| Disputa resuelta por el árbitro | `77da89550fabfb57053f5e702eb4f95f337308d757618a9449fa68d3d08ad053` |
| Sello de lote | `11cbe1b79399e6f213379ef4d0a096a82c6ea8317c426253a131f99f4ee8e6ab` |

## 7. Qué está en curso o pendiente hoy (no prometerlo como hecho)

- **Wallet embebida con Cavos (`@cavos/kit`)** como segunda opción de acceso, además de Freighter: login con Google o email, sin extensión, y firma de los XDR de Trustless Work con `signXdr`. **Está en integración y requiere un App ID del panel de Cavos.**
- Deploy en Vercel.
- README final.
- Ronda de mejoras de seguridad:
  - validar el rol, el estado y la transacción exacta en el envío firmado;
  - autenticación por firma de la wallet en las acciones que hoy no van a la cadena.
- Mostrar el desglose de comisiones y leer el saldo real del escrow desde Trustless Work.

## 8. Fuera de alcance (explícito)

ERP, MPS/MRP/CRP, planificación de producción y pronósticos de demanda. Tampoco se tokeniza la mercadería: el registro digital no equivale a la propiedad legal o física. La IA queda como etapa futura.

## 9. Modelo de negocio

- **Comisión del 1%** sobre cada operación protegida. Ya está implementada como `platformFee` del escrow y se cobra a la wallet de la plataforma.
- **Posibles ingresos futuros:**
  - plan para empresas con más usuarios y permisos;
  - servicio de arbitraje (honorario del árbitro);
  - financiamiento a proveedores sobre escrows ya fondeados.
- **Mercado inicial:** pymes compradoras y proveedores de Costa Rica y Latam (alimentos, insumos industriales y agro). La evidencia de mercado (3 a 5 entrevistas y al menos un dato numérico) la aporta el equipo.

## 10. Roadmap sugerido para el SOW (fases y entregables)

| Fase | Entregables | Notas |
|---|---|---|
| 0 · MVP hackathon (hecho) | Flujo completo en testnet, inventario, sello y QR | Sección 6 |
| 1 · Producción segura | Autenticación por firma (SEP-10 o `signMessage`), permisos por empresa (RLS en Supabase), validación estricta de las transacciones firmadas, lectura del estado on-chain del escrow, auditoría | Requisito antes de mainnet |
| 2 · Onboarding sin fricción | Wallet embebida (Cavos) por defecto con Freighter opcional; cuentas y reservas patrocinadas; rampa USDC↔colones con anchors (SEP-24) | Usuarios no cripto |
| 3 · Entregas parciales | Escrow **multi-release**: pago por hito o por entrega parcial | Trustless Work lo soporta |
| 4 · Reputación | Credenciales verificables para proveedores con **ACTA** (KYB, certificaciones, "N entregas conformes") | La guía menciona que combinar ACTA con Trustless Work suma puntos |
| 5 · Inteligencia | IA para comparar ofertas, detectar mermas anómalas y recomendar proveedores | Opcional |
| 6 · Finanzas | Financiamiento a proveedores con el escrow fondeado como garantía; mainnet | — |

Para cada fase conviene que el SOW defina: objetivo, alcance, entregables, criterios de aceptación, duración estimada, hitos de pago (se pueden modelar como milestones de un escrow multi-release, lo que además es coherente con el producto), supuestos y riesgos.

## 11. Riesgos y supuestos

- USDC de testnet vs. mainnet: liquidez y rampas locales.
- Calidad de la inspección: el contrato no inspecciona; el dato lo carga el comprador. Por eso existen el árbitro y, a futuro, la evidencia firmada.
- Adopción de wallets por pymes: se mitiga con la wallet embebida.
- Regulación de pagos y custodia: el escrow es no custodial, pero hay que validarlo legalmente por país.
- Identidad sin firma en el MVP: es una limitación conocida que resuelve la fase 1.

## 12. Notas de la Ronda 1 de evaluación (agente jurado)

| Criterio | Nota |
|---|---|
| Problema | 8 |
| Uso de Stellar/Trustless Work | 8 |
| Completitud | 8 |
| UX | 7 |
| Código y seguridad | 6 |
| Negocio | 6 |
| README | 4 |

Mejoras señaladas que pueden aparecer en el SOW como trabajo futuro:
- validación estricta del envío de transacciones;
- autenticación por firma;
- lectura on-chain del escrow;
- desglose visible de comisiones;
- anclar en la cadena la huella de la inspección.

## 13. Instrucciones para quien redacte el SOW

- **Idioma y formato:** español claro, orientado a negocio, sin jerga innecesaria. Formato de borrador formal: resumen, objetivos, alcance (incluido y excluido), fases y entregables, cronograma, hitos y criterios de aceptación, equipo y roles, supuestos, riesgos, presupuesto estimado (si el equipo lo pide) y próximos pasos.
- **Revisión con Raven:** la guía pide revisar el SOW con **Stellar Raven**, que ya está conectado en Claude como conector.
- **No inventar:** ni métricas de mercado, ni clientes, ni integraciones que no existen. Lo que esté en curso (sección 7) va como "en progreso" o como fase futura.
