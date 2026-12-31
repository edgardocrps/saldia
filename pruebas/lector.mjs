// Pruebas del lector de comprobantes y facturas, con textos inventados. Se corren con: node pruebas/lector.mjs
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const L = new Function(html.split('<script>')[1].split('</script>')[0] + ';return L')()
const cuentas = (...x) => x.map(([id, name, cur = 'VES', last4 = '']) => ({ id, name, cur, last4 }))
const cfg = { name: 'Persona Prueba', tels: ['0412-765 43 21'], cg: ['Mercado', 'Salud', 'Otros'], ci: [], accs: cuentas(['bdv', 'BDV'], ['bnc', 'BNC'], ['banesco', 'Banesco'], ['binance', 'Binance', 'USDT'], ['efectivo', 'Efectivo', 'USD']) }
const lee = (t, c = cfg) => { const r = L.leer(t.trim()); return { ...r, ...L.decide(r, c) } }
let n = 0, mal = 0
const it = (t, f) => { n++; try { f() } catch (e) { mal++; console.log('✗', t, '\n ', e.message.split('\n').slice(0, 12).join('\n  ')) } }
const es = (r, x) => assert.deepEqual(Object.fromEntries(Object.keys(x).map(k => [k, r[k]])), x)

const BDV = 'PagomóvilBDV\nComprobante de operación\n1.250,00 Bs\nFecha: 28/12/2026\nOperación: 005123456789\nOrigen: 0102****4321\nDestino: 04141234567\nBanco: 0105 - MERCANTIL\nConcepto: almuerzo'
it('BDV sin decir si entró o salió', () => es(lee(BDV), { tipo: 'gasto', acc: 'bdv', monto: 1250, fecha: '2026-12-28', referencia: '005123456789', concepto: 'almuerzo' }))
it('el mismo, si el destino es mi teléfono', () => es(lee(BDV.replace('04141234567', '04127654321').replace('0105 - MERCANTIL', '0134 - BANESCO')), { tipo: 'ingreso', acc: 'banesco' }))
it('si la cuenta de origen no es la mía, no supone que salió', () => es(lee(BDV, { ...cfg, accs: cuentas(['bdv', 'BDV', 'VES', '9999']) }), { tipo: '' }))
it('Banesco con valores debajo de la etiqueta', () => es(lee('BanescoMóvil\nRecibo de pago móvil\nOperación Exitosa\nNúmero de Referencia\n031234567890\nFecha 29/12/2026 02:15 PM\nNúmero celular de origen\n0412-7654321\nNúmero celular de destino\n0424-1112233\nBanco Receptor\nBANCO DE VENEZUELA\nMonto de la operación\nBs. 3.480,75\nConcepto\nFarmacia'), { tipo: 'gasto', acc: 'banesco', banco: '0134', monto: 3480.75, referencia: '031234567890' }))
it('BNC con comisión', () => es(lee('BNC Móvil\nPago Móvil realizado con éxito\nReferencia  88123456\nMonto  Bs 900,00\nComisión  Bs 2,70\nBanco Destino  0102 BANCO DE VENEZUELA\nTeléfono Destino  0416-5556677\nFecha y hora  30/12/2026 09:41:07 a. m.\nMotivo  Verduras'), { tipo: 'gasto', acc: 'bnc', monto: 900, comisionTexto: '2,70' }))
const TES = 'Banco del Tesoro\nTesoro Pago Móvil\nNro. de Referencia: 000456789\nMonto: 1.500,00\nBanco Beneficiario: 0172 Bancamiga\nTeléfono Beneficiario: 04141234567\nFecha: 30/12/2026\nConcepto: pasaje'
it('Tesoro, si algún día se agrega la cuenta', () => es(lee(TES, { ...cfg, accs: [...cfg.accs, ...cuentas(['tes', 'Tesoro'])] }), { tipo: 'gasto', acc: 'tes', monto: 1500 }))
it('Tesoro sin la cuenta: pregunta', () => es(lee(TES), { tipo: '', monto: 1500 }))

const MER = 'Mercantil\nTpago exitoso\nMonto: Bs. 700,00\nBanco destino: Banesco\nReferencia: 998877665\nFecha: 30/12/2026'
it('me pagan desde un banco que no tengo', () => es(lee(MER), { tipo: 'ingreso', acc: 'banesco', monto: 700 }))
it('pero no si el teléfono de destino es de otra persona', () => es(lee(MER + '\nTeléfono destino: 04141112233'), { tipo: 'gasto' }))
it('mensaje de pago recibido', () => es(lee('BNC informa: Pago Movil recibido por Bs.350,00 de 04141112233 Ref.55512345 el 29/12/26 a las 18:22'), { tipo: 'ingreso', acc: 'bnc', monto: 350, fecha: '2026-12-29' }))
it('mensaje de pago hecho', () => es(lee('BDV: Realizo un PagomovilBDV por Bs. 1.200,00 al 0416-1112233 Ref: 005566778899 fecha 30-12-26 hora: 08:15'), { tipo: 'gasto', acc: 'bdv', monto: 1200 }))
it('mensaje de compra', () => es(lee('Banesco: Compra por Bs. 500,00 en FARMACIA SOL fecha 30/12/26 Ref 123456'), { tipo: 'gasto', acc: 'banesco', monto: 500 }))
it('transferencia con números de cuenta', () => es(lee('Transferencia exitosa\nBs. 5.000,00\nCuenta origen\n01340123451234567890\nCuenta destino\n01020123451234567890\nBeneficiario\nPEDRO PEREZ\nReferencia\n12345678\nFecha\n30/12/2026'), { tipo: 'gasto', acc: 'banesco', monto: 5000 }))

it('Binance Pay en inglés', () => es(lee('Payment Successful\n-12.5 USDT\nPaid with Funding Wallet\nTo  Maria P\nOrder ID  312345678901234567\nTime  2026-12-30 11:20:05'), { tipo: 'gasto', acc: 'binance', monto: 12.5, moneda: 'USDT', referencia: '312345678901234567' }))
it('Binance recibido', () => es(lee('Binance Pay\nRecibido de Juan\n+30 USDT\n2026-12-29 08:00:00'), { tipo: 'ingreso', acc: 'binance', monto: 30 }))
it('Binance depósito en inglés', () => es(lee('Deposit Successful\n+50 USDT\nNetwork TRX\nDate 2026-12-29 08:00:00'), { tipo: 'ingreso', acc: 'binance', monto: 50 }))
it('retiro con tarifa de red', () => es(lee('Detalles del retiro\n-25 USDT\nCompletado\nRed TRX\nTarifa de red 1 USDT\nFecha 2026-12-30 09:15:22'), { tipo: 'gasto', acc: 'binance', monto: 25, comisionTexto: '1' }))
it('retiro en inglés', () => es(lee('Withdrawal Details\n-1,234.567 USDT\nCompleted\nNetwork fee\n1 USDT\nDate 2026-12-30 09:15:22'), { tipo: 'gasto', acc: 'binance', monto: 1234.567, comisionTexto: '1' }))

it('venta P2P', () => es(L.leer('Orden completada\nVender USDT\nCantidad fiat  Bs 15.250,00\nPrecio  Bs 305,00\nCantidad total  50.00 USDT\nN.º de orden  22712345678901234567\nHora de creación  2026-12-28 19:30:11\nMétodo de pago  Banesco').p2p, { compra: false, usdt: 50, bs: 15250, banco: '0134' }))
it('compra P2P', () => es(L.leer('Comprar USDT\nCantidad fiat Bs 6.100,00\nPrecio Bs 305,00\nCantidad total 20 USDT\nNombre del vendedor pepe\nMétodo de pago Banco de Venezuela').p2p, { compra: true, usdt: 20, bs: 6100, banco: '0102' }))
it('P2P con el precio en otro renglón y en inglés', () => es(L.leer('Order Completed\nSell USDT\nFiat amount\nBs 15,250.00\nPrice\nBs 305.00\nCrypto amount\n50 USDT').p2p, { compra: false, usdt: 50, bs: 15250, banco: '' }))
it('un pago normal no es P2P', () => { for (const t of [BDV, MER, TES]) assert.equal(L.leer(t).p2p, null) })

const FISCAL = 'SENIAT\nRIF J-12345678-9\nSUPERMERCADO EL SOL DE CORO, C.A.\nAV. MANAURE LOCAL 3\nRIF/C.I.: V-11222333\nRAZON SOCIAL: CLIENTE\nFACTURA\nFACTURA:  00012345\nFECHA: 29-12-2026  HORA: 14:32\n2 x Bs 145,00\nHARINA PAN 1KG (E)  Bs 290,00\nSUBTTL  Bs 1.290,00\nBI G (16,00%)  Bs 1.000,00\nIVA G (16,00%)  Bs 160,00\nTOTAL  Bs 1.450,00\nEFECTIVO  Bs 2.000,00\nCAMBIO  Bs 550,00'
it('factura fiscal', () => { const r = L.leer(FISCAL); es(r, { factura: true, monto: 1450, moneda: 'VES', fecha: '2026-12-29', referencia: '00012345', sinTotal: false, divisas: false }); assert.equal(r.receptor.nombre, 'Supermercado el Sol de Coro'); assert.equal(L.cat(r.receptor.nombre, cfg.cg), 'Mercado') })
it('factura con referencia en dólares', () => es(L.leer('FARMACIA LA SALUD\nRIF J-1\nFactura N° 000987\n30/12/2026\nTotal Bs 3.105,00\nTotal REF 10,00'), { monto: 3105, moneda: 'VES' }))
it('factura con IGTF: se pagó en divisas', () => es(L.leer(FISCAL.replace('TOTAL  ', 'IGTF (3,00%)  Bs 43,50\nTOTAL  ')), { divisas: true, monto: 1450 }))
it('nota de entrega en dólares', () => es(L.leer('Nota de entrega\nArepera Doña Ana\nTotal $ 12,50'), { monto: 12.5, moneda: 'USD', divisas: true }))
it('factura con errores de lectura', () => es(L.leer('FACTURA 0001234\nT0TAL\n8s 1 .450,00'), { monto: 1450 }))
it('factura sin total', () => es(L.leer('FACTURA 0001234\nRIF J-1\nPAN Bs 80,00\nQUESO Bs 420,00'), { monto: 420, sinTotal: true }))
it('ticket sin la palabra factura, si se escaneó como factura', () => es(L.leer('BODEGON LA ESQUINA\nPAN Bs 80,00\nTOTAL Bs 80,00', true), { factura: true, monto: 80 }))
it('un comprobante no es una factura', () => { for (const t of ['BanescoMóvil\nPago móvil\nMonto Total Bs 500,00\nConcepto: factura de luz', MER, BDV]) assert.ok(!L.leer(t).factura && !L.leer(t, true).factura) })
it('no toma referencia ni saldo como monto', () => { assert.equal(L.leer('Referencia: 123456789\nCédula: 12.345.678\nBanesco').monto, null); assert.equal(L.leer('Banesco\nSaldo disponible: Bs 90.000,00\nMonto: Bs 10,00').monto, 10) })

const pago = { id: 'a', tipo: 'gasto', acc: 'bdv', amt: 1450, date: '2026-12-30', ref: '998877' }, fac = { id: 'b', tipo: 'gasto', acc: 'bdv', amt: 1450, date: '2026-12-29', ref: '00012345', fac: 1 }
it('factura y pago de la misma compra', () => { assert.equal(L.dup(fac, [pago])?.id, 'a'); assert.equal(L.dup(pago, [fac])?.id, 'b'); assert.ok(!L.dup({ ...fac, acc: 'bnc' }, [pago])); assert.ok(!L.dup({ ...fac, date: '2026-12-20' }, [pago])) })
it('dos pagos iguales con otra referencia no son repetidos', () => assert.ok(!L.dup({ ...pago, id: 'c', ref: '554433' }, [pago])))
it('endereza renglones de una foto torcida', () => { const g = 5 * Math.PI / 180, q = (t, x, y, w) => { const c = [[x, y], [x + w, y], [x, y + 20], [x + w, y + 20]].map(([a, b]) => [a * Math.cos(g) - b * Math.sin(g), a * Math.sin(g) + b * Math.cos(g)]), X = c.map(p => p[0]), Y = c.map(p => p[1]); return [t, Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), g] }
  assert.equal(L.reng(L.recta([q('HARINA', 0, 0, 120), q('290,00', 700, 0, 100), q('TOTAL', 0, 40, 100), q('1.450,00', 700, 40, 120)])), 'HARINA  290,00\nTOTAL  1.450,00') })
it('hora del pago', () => {
  const h = t => L.leer(t).hora
  assert.equal(h('BanescoMóvil\nRecibo\nMonto Bs 5,00\nFecha 29/12/2026 02:15 PM'), '14:15')
  assert.equal(h('9:41\nPagomóvilBDV\n1.250,00 Bs\nFecha: 28/12/2026\nHora: 08:05 a. m.'), '08:05')
  assert.equal(h('Fecha y hora  30/12/2026 09:41:07'), '09:41'); assert.equal(h('12:30 a. m. fecha 30/12/2026'), '00:30')
  assert.equal(h('Realizo un Pagomovil por Bs. 10,00 fecha 30-12-26 hora: 08:15'), '08:15')
  assert.equal(h(BDV), ''); assert.equal(h('10:22\nPagomóvilBDV\n1.250,00 Bs\nFecha: 28/12/2026'), ''); assert.equal(h(FISCAL), '14:32')
})
it('productos de una factura', () => {
  assert.deepEqual(L.leer(FISCAL).items, [{ n: 'Harina pan 1kg', q: 2, p: 145, c: 'VES' }])
  assert.deepEqual(L.items('FACTURA 00012\nFECHA: 29-12-2026\nQUESO BLANCO (G) Bs 420,50\n0,350 x Bs 2.000,00\nJAMON PIERNA (G)  Bs 700,00\nPAN CANILLA x2 Bs 160,00\n000123 CAFE 500G 890,00\nSUBTOTAL Bs 2.170,50\nIVA Bs 100,00\nTOTAL Bs 2.270,50\nEFECTIVO Bs 3.000,00'),
    [['Queso blanco', 1, 420.5], ['Jamon pierna', .35, 2000], ['Pan canilla', 2, 80], ['Cafe 500g', 1, 890]].map(([n, q, p]) => ({ n, q, p, c: 'VES' })))
  assert.deepEqual(L.items('Arepera Doña Ana\n2 x $ 3,50\nArepa Reina $ 7,00\nTotal $ 7,00'), [{ n: 'Arepa Reina', q: 2, p: 3.5, c: 'USD' }])
})
it('mismo producto con otra letra, pero no con otro tamaño', () => { const p = L.prod; assert.ok(L.igual(p('HARINA PAN 1KG'), p('Harlna Pan 1kg'))); assert.ok(!L.igual(p('Harina Pan 1kg'), p('Harina Pan 2kg'))); assert.ok(!L.igual(p('Queso blanco'), p('Queso amarillo'))) })
it('dos pagos iguales a distinta hora no son repetidos', () => { const a = { ...pago, ref: '', hora: '08:15' }, b = { ...a, id: 'z' }; assert.ok(L.dup(b, [a])); assert.ok(!L.dup({ ...b, hora: '19:00' }, [a])); assert.ok(L.dup({ ...b, hora: '19:00', ha: 1 }, [a])) })
// listas de movimientos, con formas inventadas parecidas a las de los bancos
const HOY = '2026-12-30', corto = t => L.lista(t, HOY).map(x => `${x.d.slice(5)} ${x.s}${x.a}${x.c === 'USDT' ? 'U' : ''} ${x.t}${x.r ? ' #' + x.r : ''}`)
const TABLA = 'Estado de cuenta desde 01/12/2026 hasta 30/12/2026\nFecha Referencia Descripción Débito Crédito Saldo\n28/12/2026 005123456 PAGO MOVIL 04141234567 1.250,00 0,00 50.750,00\n28/12/2026 005123457 COMISION PAGO MOVIL 3,75 0,00 50.746,25\n29/12/2026 88123456 ABONO NOMINA 0,00 20.000,00 70.746,25\nTotal 1.253,75 20.000,00'
it('estado de cuenta en columnas', () => assert.deepEqual(corto(TABLA), ['12-28 -1250 Pago movil #005123456', '12-28 -3.75 Comision pago movil #005123457', '12-29 +20000 Abono nomina #88123456']))
it('saldo de cada renglón dice si entró o salió', () => assert.deepEqual(corto('28/12/2026 TRANSFERENCIA PEDRO 1.000,00 9.000,00\n29/12/2026 TRANSFERENCIA LUIS 500,00 9.500,00\n30/12/2026 TRANSFERENCIA ANA 200,00 9.300,00'), ['12-28 1000 Transferencia pedro', '12-29 +500 Transferencia luis', '12-30 -200 Transferencia ana']))
it('app con la fecha como título', () => assert.deepEqual(corto('10:22\nMovimientos\nSaldo disponible Bs. 50.000,00\nHoy\nPago móvil enviado  -Bs. 1.250,00\nRef. 123456789\nCompra punto de venta  -Bs. 890,50\nRef. 123456790\nAyer\nPago móvil recibido  +Bs. 300,00\nRef. 123456700\n25 dic\nFARMACIA LA SALUD  -Bs. 77,00'),
  ['12-30 -1250 Pago móvil enviado #123456789', '12-30 -890.5 Compra punto de venta #123456790', '12-29 +300 Pago móvil recibido #123456700', '12-25 -77 Farmacia la salud']))
it('app con la fecha debajo', () => assert.deepEqual(corto('PAGO MOVIL A 0416-1112233  - 1.250,00\n30/12/2026 09:41  Saldo 5.000,00\nTRANSF JUAN  300,00\n29/12/2026 08:15  Saldo 6.250,00\nCOMISION  -3,75\n28/12/2026 07:00  Saldo 5.950,00'), ['12-30 -1250 Pago movil a', '12-29 +300 Transf juan', '12-28 -3.75 Comision']))
it('fecha y nombre arriba, monto abajo', () => assert.deepEqual(corto('30/12/2026 SUPERMERCADO EL SOL\nRef 445566  -1.450,00\n29/12/2026 PANADERIA\nRef 445567  -120,00\n28/12/2026 DEPOSITO\nRef 445568  +900,00'), ['12-30 -1450 Supermercado el sol #445566', '12-29 -120 Panaderia #445567', '12-28 +900 Deposito #445568']))
it('historial de Binance', () => assert.deepEqual(corto('Enviado  -12.5 USDT\n2026-12-30 11:20:05\nRecibido  +30 USDT\n2026-12-29 08:00:00\nRetiro  -25 USDT\n2026-12-28 09:15:22'), ['12-30 -12.5U Enviado', '12-29 +30U Recibido', '12-28 -25U Retiro']))
it('fecha sin año: el diciembre pasado, no el que viene', () => { assert.equal(L.dia('31 dic', '2027-01-05'), '2026-12-31'); assert.equal(L.dia('05/01', '2027-01-05'), '2027-01-05') })
it('distingue una lista de un comprobante o una factura', () => { assert.ok(L.esLista(TABLA, HOY)); for (const t of [BDV, MER, TES, FISCAL]) assert.ok(!L.esLista(t, HOY)) })
it('capturas seguidas no duplican lo repetido', () => { const a = L.lista('30/12/2026 PAN -80,00\n30/12/2026 PAN -80,00\n29/12/2026 CAFE -50,00', HOY), b = L.lista('29/12/2026 CAFE -50,00\n28/12/2026 GAS -20,00', HOY); assert.equal(L.une([a, b]).length, 4) })
it('compara la lista con lo anotado, uno con uno', () => {
  const l = L.lista(TABLA, HOY), m = (id, tipo, amt, date, x = {}) => ({ id, tipo, amt, date, acc: 'bdv', ref: '', fee: 0, ...x }), c = ms => L.cotejar(l, ms, 'bdv').map(x => x?.id || null)
  assert.deepEqual(c([m('a', 'gasto', 1250, '2026-12-28', { fee: 3.75 })]), ['a', 'a', null])
  assert.deepEqual(c([m('a', 'gasto', 20000, '2026-12-29')]), [null, null, null])
  assert.deepEqual(c([m('t', 'transferencia', 70, '2026-12-28', { acc: 'binance', acc2: 'bdv', amt2: 20000 })]), [null, null, 't'])
  const dos = L.lista('30/12/2026 PAN -80,00\n30/12/2026 PAN -80,00', HOY); assert.deepEqual(L.cotejar(dos, [m('p', 'gasto', 80, '2026-12-30')], 'bdv').map(x => x?.id || null), ['p', null])
})
it('comisión del BCV: 0,30 % con mínimo', () => { const c = L.comi; assert.deepEqual([c(21557.74, '2026-12-31'), c(1250, '2026-12-31'), c(4666.67, '2026-12-31'), c(5000, '2026-12-31'), c(1250, '2026-08-01'), c(100, '2026-08-01'), c(1000, '2026-12-31', { p: 1, m: 5 })], [64.67, 14, 14, 15, 3.75, 2, 10]) })
it('qué comprobantes cobran comisión', () => {
  const v = t => { const r = lee(t); return L.pago({ ...r, banco: r.receptor.banco }, cfg.accs.find(a => a.id === r.acc)) }, TR = b => `BNC\nTransferencia exitosa\nMonto: Bs. 5.000,00\nFecha: 28/12/2026\nReferencia: 123456789\nBanco destino: ${b}`
  assert.deepEqual([v(BDV), v(BDV.replace('0105 - MERCANTIL', '0102 - BANCO DE VENEZUELA')), v(TR('0134 - BANESCO')), v(TR('BNC')), v(TR('').replace('Banco destino: ', '')), v(TR('BNC') + '\nComisión: Bs. 9,00'), v(BDV.replace('operación', 'pago a comercio')), v('Compra en punto de venta\nBanesco\nMonto: Bs. 500,00\nFecha: 28/12/2026')], ['movil', 'mismo', 'otros', 'libre', 'duda', '', '', ''])
})
const CAS = 'Tus pagos\nENE\n2 cuotas\n(O) Total a pagar este mes $34.02 v\n14 de enero\nTienda La Prueba\nC.A. $17.01 >\nCuota 1 de 2 Sumas 34\n28 de enero\nTienda La Prueba\nC.A. $17.01 >\nCuota 2 de 2 Sumas 34\nInicio Comprar QR Pagos Perfil'
it('cuotas de Cashea', () => {
  const v = (t, h = '2026-12-31') => L.cuotas(t, h).map(g => `${g.who} ${g.n}: ` + g.q.map(q => `${q.i} ${q.date} ${q.amt}`).join(', '))
  assert.deepEqual(v(CAS), ['Tienda La Prueba C.A. 2: 1 2027-01-14 17.01, 2 2027-01-28 17.01'])
  assert.deepEqual(v('14 de enero\nZapatos Uno\nCuota 2 de 3\n$20.00\nFarmacia Dos $5.50\nCuota 1 de 3\n28 de enero\nZapatos Uno $20.00\nCuota 3 de 3'), ['Zapatos Uno 3: 2 2027-01-14 20, 3 2027-01-28 20', 'Farmacia Dos 3: 1 2027-01-14 5.5'])
  assert.deepEqual(v('14 de enero\nTienda $10.00\nCuota 1 de 2\nTienda $10.00\nCuota 1 de 2\n28 de enero\nTienda $10.00\nCuota 2 de 2\nTienda $10.00\nCuota 2 de 2'), ['Tienda 2: 1 2027-01-14 10, 2 2027-01-28 10', 'Tienda 2: 1 2027-01-14 10, 2 2027-01-28 10'])
  for (const t of [BDV, MER, TES, FISCAL, TABLA, 'Pago exitoso\n14 de enero\nCashea $17.01\nCuota 1 de 2']) assert.deepEqual(v(t), [])
})
console.log(`${n - mal} de ${n} pruebas pasaron`); process.exit(mal ? 1 : 0)
