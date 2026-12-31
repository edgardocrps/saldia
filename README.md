# Saldia

App web para llevar gastos, ingresos y saldos en bolívares, dólares y USDT. Incluye tarjetas de crédito, gastos mensuales, compras a cuotas, préstamos, días de cobro, topes por categoría, metas de ahorro, precios de tus compras, lista de mercado, gastos de un toque, división de cuentas entre amigos y una calculadora con las tasas BCV y USDT.

**Abrir:** https://edgardocrps.github.io/saldia/

## Instalar

- **Android (Chrome):** abre el enlace y toca **Instalar Saldia**, o menú ⋮ → **Instalar app**.
- **iPhone (Safari):** Compartir → **Agregar a inicio**.
- **Computadora (Chrome o Edge):** ícono de instalar en la barra de direcciones.

## Comparar con el banco

- **Comisión de pago móvil:** Saldia ve en el comprobante si fue pago móvil o transferencia y entre qué bancos, y suma la comisión que toca (0,30 %, mínimo Bs 14, según la tarifa del BCV). Una transferencia dentro del mismo banco no la lleva. Si se quita la marca, lo recuerda para ese banco.
- **Cierre de mes:** al empezar un mes muestra el resumen del anterior y pregunta si borra las fotos de sus comprobantes. Los movimientos no se tocan.
- **Gastos compartidos:** en un gasto mensual se anota quiénes pagan su parte, cuánto y qué día. Saldia muestra quién pagó y quién debe.
- **Cuotas de Cashea:** con una captura de la pantalla "Tus pagos", Saldia agrega cada compra a Pagos con sus fechas y montos.
- **Lista de movimientos:** se sube una captura de los movimientos del banco, o se pega el texto del estado de cuenta. Saldia muestra cuáles faltan y los anota juntos.
- **Saldos:** cada semana propone comparar el saldo de cada cuenta. Si no coincide, busca repetidos, pagos pendientes y comisiones.

## Datos

Los movimientos se guardan solo en el dispositivo. La app se conecta a internet para descargar sus archivos y consultar las tasas. Las fotos de comprobantes y facturas se leen en el dispositivo y se guardan ahí con su movimiento (IndexedDB). Solo salen de él si se conecta Google Drive: van a la carpeta **Saldia fotos**. La copia a mano no las incluye.

El PIN y la huella tapan la app en ese dispositivo; no cifran los datos.

## Respaldo en Google Drive

En **Copia de seguridad** se puede enviar la copia a Drive desde el menú de compartir del teléfono.

El botón **Entrar con Google** (respaldo mientras se usa la app y recuperación en otro teléfono) usa el ID de cliente de Google de la constante `GID` de `index.html`. El ID es público; no se usa ninguna clave secreta. Se creó en Google Cloud como cliente de tipo *Aplicación web*, con la API de Google Drive habilitada, y estos valores:

- Origen autorizado: `https://edgardocrps.github.io`
- URI de redireccionamiento: `https://edgardocrps.github.io/saldia/`
- Permiso: `https://www.googleapis.com/auth/drive.file` (solo los archivos que crea la app)

## Versión

El número se ve al final de **Mis datos**. En cada publicación se suben `VER` y `VERF` en `index.html`, y `V` en `sw.js`.

## Pruebas

`node pruebas/lector.mjs` revisa la lectura de comprobantes y facturas con textos inventados.

## Créditos

- Lectura de imágenes: [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0)
- Tasas: [DolarApi](https://dolarapi.com), [BCV Today](https://bcv.today) y [CriptoYa](https://criptoya.com)
- Íconos: [Lucide](https://lucide.dev) (ISC). Tipografías: Figtree y Sora (OFL)
