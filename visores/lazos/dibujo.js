/* Dibujo de diagramas de lazo (ISA-5.4) · ReyEngi
 *
 * Arma cada hoja A3 como una lista de primitivas en mm (origen arriba a la izquierda) y la entrega
 * como SVG (vista e impresión a PDF) o como DXF R12 (AutoCAD, BricsCAD, etc.), con capas por tipo.
 *
 *   var hojas = LAZOS_DIBUJO.hojas(lazo, ctx);   // [{ prims, n, de }]
 *   LAZOS_DIBUJO.svg(hoja) ; LAZOS_DIBUJO.dxf([hoja, ...])
 */
(function () {
  'use strict';
  var W = 420, H = 297, ISA = window.ISA;
  var CAPAS = { MARCO: 7, ROTULO: 7, TEXTO: 7, ZONAS: 8, INSTRUMENTO: 3, CABLES: 1, BORNES: 5, TARJETA: 4, PANTALLA: 6, HMI: 2, ALIMENTACION: 30, NOTAS: 7, FUERZA: 7, PROTECCIONES: 7, TIERRA: 3, EQUIPOS: 4, TABLAS: 7 };

  // ── Primitivas ──
  function Lienzo() { this.p = []; }
  Lienzo.prototype.l = function (x1, y1, x2, y2, c, o) { this.p.push({ t: 'l', x1: x1, y1: y1, x2: x2, y2: y2, c: c || 'CABLES', d: o && o.d, w: o && o.w }); return this; };
  Lienzo.prototype.r = function (x, y, w, h, c, o) { this.p.push({ t: 'r', x: x, y: y, w: w, h: h, c: c || 'MARCO', d: o && o.d, w2: o && o.w, f: o && o.f }); return this; };
  Lienzo.prototype.c = function (x, y, r, c, o) { this.p.push({ t: 'c', x: x, y: y, r: r, c: c || 'INSTRUMENTO', f: o && o.f }); return this; };
  Lienzo.prototype.a = function (x, y, r, a1, a2, c) { this.p.push({ t: 'a', x: x, y: y, r: r, a1: a1, a2: a2, c: c || 'CABLES' }); return this; };
  Lienzo.prototype.tx = function (x, y, s, h, c, o) { if (s === '' || s == null) return this; h = h || 2; if (o && o.va === 'm' && !o.rot) y += h / 2; this.p.push({ t: 'tx', x: x, y: y, s: String(s), h: h || 2, c: c || 'TEXTO', al: (o && o.al) || 'l', va: (o && o.va) || 'b', rot: (o && o.rot) || 0, b: o && o.b }); return this; };
  Lienzo.prototype.pl = function (pts, c, o) { this.p.push({ t: 'pl', pts: pts, c: c || 'CABLES', f: o && o.f, cerrada: o && o.cerrada }); return this; };
  Lienzo.prototype.pill = function (x, y, w, h, c) { this.p.push({ t: 'pill', x: x, y: y, w: w, h: h, c: c || 'CABLES' }); return this; };
  Lienzo.prototype.img = function (x, y, w, h, href, o) { this.p.push({ t: 'img', x: x, y: y, w: w, h: h, href: href, alt: o && o.alt, pa: o && o.pa }); return this; };
  Lienzo.prototype.flecha = function (x, y, dir, c) { var s = 1.6; this.pl(dir > 0 ? [[x, y], [x - s * 1.6, y - s * 0.6], [x - s * 1.6, y + s * 0.6]] : [[x, y], [x + s * 1.6, y - s * 0.6], [x + s * 1.6, y + s * 0.6]], c, { f: true, cerrada: true }); return this; };

  function pad(n, k) { n = String(n); while (n.length < k) n = '0' + n; return n; }
  function cortar(s, n) { s = String(s || ''); var pal = s.split(/\s+/), out = [], cur = ''; pal.forEach(function (w) { if ((cur + ' ' + w).trim().length > n) { if (cur) out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) out.push(cur); return out; }

  // ── Conexionado típico por tipo de señal, número de hilos y tarjeta ──
  // Devuelve filas: { it: borne del instrumento, tb: {n, fu}, card: borne de tarjeta, busTB, busCard }
  function conexionado(s, cfg) {
    var tj = s.tarjeta || {}, bc = s.bornes || {}, h = +s.hilos || 2, filas = [], puentes = [], potencia = null, notas = [];
    var v24 = cfg.fuente24 || '+24 VDC', v0 = cfg.fuente0 || '0 VDC';
    function f(o) { filas.push(o); return o; }
    function conPuentes() {
      (bc.puentes || []).forEach(function (p) {
        var a = f({ card: p[0] }), bi = -1;
        filas.forEach(function (x, i) { if (x.card && x.card.n === p[1].n && x !== a) bi = i; });
        if (bi < 0) { f({ card: p[1], busCard: v0 }); bi = filas.length - 1; }
        puentes.push([filas.indexOf(a), bi]);
      });
    }
    var pot = function () { potencia = { terms: ['L', 'N', 'PE'], texto: (s.alimTab || cfg.tableroAlim || 'TABLERO DE DISTRIBUCIÓN') + ' · ' + (cfg.tension4h || '120 VAC') }; };
    var TJ = window.LAZOS_TARJETAS, sen = s.sensor || '';
    if (s.tipo === 'AI' && (sen === 'RTD' || sen === 'TC')) {
      if (TJ && TJ.soporta(tj, sen) && (sen === 'TC' ? bc.inp : bc.rA)) {
        if (sen === 'RTD') {
          f({ it: 'A', card: bc.rA }); f({ it: 'B', card: bc.rB });
          if (h >= 3 && bc.rb) f({ it: 'b', card: bc.rb }); else if (bc.rb) { f({ card: bc.rb, busCard: 'PUENTE ' + bc.rB.n }); notas.push('RTD 2 HILOS: PUENTE B–b EN LA TARJETA; LA RESISTENCIA DE LÍNEA QUEDA SIN COMPENSAR.'); }
          if (h >= 3) notas.push('RTD 3 HILOS: TRES CONDUCTORES DE IGUAL SECCIÓN Y LARGO PARA COMPENSAR LA RESISTENCIA DE LÍNEA.');
        } else {
          f({ it: '+', card: bc.inp }); f({ it: '−', card: bc.inn });
          notas.push('TERMOPAR: CABLE DE EXTENSIÓN O COMPENSACIÓN DEL MISMO TIPO, SIN EMPALMES DE COBRE; RESPETAR POLARIDAD; JUNTA FRÍA COMPENSADA EN LA TARJETA.');
        }
        return { filas: filas, puentes: puentes, potencia: potencia, notas: notas };
      }
      notas.push('SENSOR ' + sen + ' CON TRANSMISOR DE CABEZAL 4–20 mA DE 2 HILOS: LA TARJETA ' + (tj.modelo || 'ASIGNADA') + ' NO TIENE ENTRADA ' + sen + ' DIRECTA.');
      h = 2;
    }
    if (s.tipo === 'AI') {
      if (h === 4) { f({ it: '+', card: bc.inp }); f({ it: '−', card: bc.inn }); conPuentes(); pot(); }
      else if (tj.alim === 'interna' && bc.pwr) {
        if (h === 2) { f({ it: '+', fu: true, card: bc.pwr }); f({ it: '−', card: bc.ret || bc.inp }); }
        else { f({ it: '+', fu: true, card: bc.pwr }); f({ it: 'S', card: bc.ret || bc.inp }); f({ it: '0V', busTB: v0 }); if (bc.inn && bc.inn.n !== (bc.ret || bc.inp).n) f({ card: bc.inn, busCard: v0 }); }
      } else {
        f({ it: '+', fu: true, busTB: v24 }); f({ it: h === 3 ? 'S' : '−', card: bc.inp });
        if (h === 3) f({ it: '0V', busTB: v0 });
        if (bc.inn) f({ card: bc.inn, busCard: v0 });
        conPuentes();
      }
    } else if (s.tipo === 'AO') {
      f({ it: '+', card: bc.out }); f({ it: '−', card: bc.rtn });
      if (h === 3) f({ it: 'PE', busTB: 'TIERRA' });
      if (h === 4) pot();
    } else if (s.tipo === 'DI') {
      var ac = tj.tension === '120 VAC', vb = ac ? 'L 120 VAC' : v24, vc = ac ? 'N 120 VAC' : v0;
      if (h === 3) { f({ it: '+', fu: true, busTB: v24 }); f({ it: 'OUT', card: bc.inp }); f({ it: '−', busTB: v0 }); if (bc.com) f({ card: bc.com, busCard: v0 }); }
      else if (bc.pwr) { f({ it: 'C', card: bc.pwr }); f({ it: 'NA', card: bc.inp }); }
      else { f({ it: 'C', fu: true, busTB: vb }); f({ it: 'NA', card: bc.inp }); if (bc.com) f({ card: bc.com, busCard: vc }); }
      if (h === 4) pot();
    } else if (s.tipo === 'DO') {
      var porCanal = !!(bc.com && (tj.comPorCanal || /^[−-]$/.test(bc.com.s)));
      if (tj.rele) {
        f({ card: bc.com, busCard: v24 }); f({ it: '+', card: bc.out }); f({ it: '−', busTB: v0 });
        notas.push('SALIDA DE RELÉ (CONTACTO SECO): EL COMÚN DEL CONTACTO SE ALIMENTA DESDE LA BARRA DEL GABINETE; VERIFICAR TENSIÓN Y CORRIENTE DEL CONTACTO.');
      } else if (h === 4) {
        var ka = 'KA-' + pad(s.canal + 1, 2);
        f({ card: bc.out, busCard: 'BOBINA ' + ka + ' A1' }); if (bc.com) f({ card: bc.com, busCard: porCanal ? 'BOBINA ' + ka + ' A2' : v0 });
        f({ it: 'C', busTB: ka + ' (11)' }); f({ it: 'NA', busTB: ka + ' (14)' });
        notas.push('RELÉ DE INTERPOSICIÓN ' + ka + ' EN GABINETE (BOBINA 24 VDC, CONTACTO 11-14 HACIA EL EQUIPO).');
      } else {
        f({ it: '+', card: bc.out });
        if (porCanal) f({ it: '−', card: bc.com }); else { f({ it: '−', busTB: v0 }); if (bc.com) f({ card: bc.com, busCard: v0 }); }
        if (bc.sup) f({ card: bc.sup, busCard: v24 });
        if (h === 3) f({ it: 'PE', busTB: 'TIERRA' });
      }
    }
    return { filas: filas, puentes: puentes, potencia: potencia, notas: notas };
  }

  // ── Bloque de una señal ──
  // Columnas (mm): instrumento · cable de campo · bornera · tarjeta · HMI. Todos los textos de cajetines van centrados en su celda.
  var X = { inst: 32, instR: 76, cA: 106, cB: 184, jb: 140, tb: 230, tbW: 16, card: 262, cardW: 48, hmi: 352, zona1: 215, zona2: 340 };
  var TXT = { celda: 1.8, chico: 1.5, hilo: 1.4, tag: 2.3 };
  function anchoTexto(s, h) { return String(s).length * h * 0.78; }
  // Cajetín: rectángulo con texto centrado (horizontal y vertical)
  function celda(L, x, y, w, h, s, c, o) { o = o || {}; L.r(x, y, w, h, c, o.f ? { f: o.f } : null); if (s !== '' && s != null) L.tx(o.al === 'l' ? x + 1.2 : o.al === 'r' ? x + w - 1.2 : x + w / 2, y + h / 2, s, o.h || TXT.celda, c, { al: o.al || 'c', va: 'm', b: o.b }); return L; }
  // Cable: los conductores convergen a una línea con el cajetín del cable al centro (señal arriba, especificación abajo)
  function cable(L, ys, xA, xB, num, arriba, abajo, capa, alExtremo) {
    var yc = ys.length ? (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2 : 0, k = 3.2;
    ys.forEach(function (y) {
      L.l(xA, y, xA + k, yc, capa);
      if (alExtremo !== false) L.l(xB - k, yc, xB, y, capa);
    });
    L.l(xA + k, yc, alExtremo === false ? xB : xB - k, yc, capa);
    var w = Math.max(24, anchoTexto(num, TXT.celda) + 6), cx = (xA + (alExtremo === false ? xB - 18 : xB)) / 2;
    L.pill(cx - w / 2, yc - 2.2, w, 4.4, capa).tx(cx, yc, num, TXT.celda, capa, { al: 'c', va: 'm' });
    if (arriba) L.tx(cx, yc - 3.6, arriba, TXT.chico, 'TEXTO', { al: 'c' });
    if (abajo) L.tx(cx, yc + 5.4, abajo, TXT.chico, 'TEXTO', { al: 'c' });
    return yc;
  }
  function bloque(L, s, y0, alto, cfg, num) {
    var c = conexionado(s, cfg), filas = c.filas, analog = s.tipo === 'AI' || s.tipo === 'AO';
    var pot = c.potencia;
    var deCampo = filas.filter(function (f) { return f.it; }), deGabinete = filas.filter(function (f) { return !f.it; });
    // Si ningún conductor de terreno llega a la tarjeta (relé de interposición), la tarjeta va arriba y la bornera abajo
    var orden = filas.some(function (f) { return f.it && f.card; }) || !deGabinete.length ? deCampo.concat(deGabinete) : deGabinete.concat(deCampo);
    var nFil = orden.length + (analog ? 1 : 0) + (pot ? 3.6 : 0);
    var top = y0 + 21, dy = Math.max(3.4, Math.min(5, (alto - 24) / Math.max(nFil, 1)));
    orden.forEach(function (f, i) { f.y = top + i * dy; });
    var ySh = analog ? top + orden.length * dy : null, yPot = top + (orden.length + (analog ? 1 : 0) + 0.6) * dy;
    var itF = orden.filter(function (f) { return f.it; });
    var tag = s.tag, tc = ISA.compacto(tag), tb = s.modulo ? s.modulo.tb : 'TB', tbc = ISA.compacto(tb);
    var a = ISA.analizar(tag);

    // Instrumento: cabecera con tag, símbolo ISA, datos y bornes alineados con los conductores
    var bx = X.inst, bw = X.instR - X.inst, by = y0 + 3, ult = pot ? yPot + 2 * dy : (itF.length ? itF[itF.length - 1].y : top);
    var bh = Math.min(alto - 4, Math.max(40, ult + dy / 2 + 8 - by));
    L.r(bx, by, bw, bh, 'INSTRUMENTO');
    celda(L, bx, by, bw, 5, tag, 'INSTRUMENTO', { h: TXT.tag, b: true });
    cortar(s.desc, 24).slice(0, 3).forEach(function (t, i) { L.tx(bx - 6.4 + i * 2.6, by + bh, t, TXT.chico, 'TEXTO', { rot: 90 }); });
    var cx = bx + 10, cy = by + 13;
    L.c(cx, cy, 5.2, 'INSTRUMENTO').tx(cx, cy - 1.3, a.letras || '', 2, 'INSTRUMENTO', { al: 'c', va: 'm' }).tx(cx, cy + 1.9, (a.numero || '') + (a.sufijo || ''), 1.6, 'INSTRUMENTO', { al: 'c', va: 'm' });
    var datos = [['RANGO', s.rango], ['SEÑAL', s.senalTxt], ['MARCA', s.marca], ['MODELO', s.modeloInst]];
    datos.forEach(function (d, i) { var y = by + bh - 2 - (datos.length - 1 - i) * 2.7; L.tx(bx + 1.5, y, d[0] + ':', TXT.chico, 'TEXTO').tx(bx + 12, y, d[1] || '', TXT.chico, 'TEXTO'); });
    var tx0 = X.instR - 8;
    itF.forEach(function (f) { celda(L, tx0, f.y - dy / 2, 8, dy, f.it, 'BORNES'); });

    // Bornera del gabinete: bornes correlativos por canal (4 por canal) y fusible en la alimentación del lazo
    var base = (s.canal || 0) * 4, k = 0;
    orden.forEach(function (f) { if (f.it) f.tbn = f.fu ? 'FU' + pad((s.canal || 0) + 1, 2) : String(base + (++k)); });
    function lblHilo(f) { return tc + (f.it === '+' || f.it === '−' ? f.it : f.it) + '/' + tbc + '-' + f.tbn; }

    // Cable de campo (y caja de conexiones si existe)
    var jb = s.jb;
    if (itF.length) {
      var ys = itF.map(function (f) { return f.y; });
      itF.forEach(function (f) {
        L.l(X.instR, f.y, X.cA, f.y, 'CABLES').tx(X.instR + 1.2, f.y - 0.7, lblHilo(f), TXT.hilo, 'TEXTO');
        L.l(X.cB, f.y, X.tb, f.y, 'CABLES').tx(X.zona1 - 1.5, f.y - 0.7, lblHilo(f), TXT.hilo, 'TEXTO', { al: 'r' });
      });
      if (jb) {
        var xj = X.jb, xjB = xj + 14;
        cable(L, ys, X.cA, xj - 2, s.cable, s.senalTxt, s.cableSpec, 'CABLES');
        celda(L, xj, ys[0] - dy / 2 - 4.4, 14, 4.4, jb, 'BORNES', { b: true, h: TXT.chico });
        itF.forEach(function (f, i) { var n = (s.jbBorne ? +s.jbBorne : (s.canal || 0) * 3) + i + 1; L.l(xj - 2, f.y, xj, f.y, 'CABLES'); celda(L, xj, f.y - dy / 2, 14, dy, n, 'BORNES'); L.l(xjB, f.y, xjB + 2, f.y, 'CABLES'); });
        cable(L, ys, xjB + 2, X.cB, s.cable2 || ('C-' + ISA.compacto(jb)), s.par ? 'PAR ' + s.par : '', s.cable2Spec || cfg.cableMultipar || '', 'CABLES');
      } else cable(L, ys, X.cA, X.cB, s.cable, s.senalTxt, s.cableSpec, 'CABLES');
      if (analog) { // pantalla: aislada en terreno, a tierra sólo en el gabinete
        L.l(X.cA + 4, ySh, X.tb, ySh, 'PANTALLA', { d: 1 }).tx(X.cA + 5, ySh + 2.6, 'PANTALLA AISLADA EN TERRENO', TXT.hilo, 'PANTALLA');
        celda(L, X.tb, ySh - dy / 2, X.tbW, dy, 'SH', 'BORNES');
        tierra(L, X.tb + X.tbW + 3, ySh);
      }
    }
    // Bornera
    var tbF = orden.filter(function (f) { return f.it; });
    if (tbF.length) celda(L, X.tb, tbF[0].y - dy / 2 - 4.4, X.tbW, 4.4, tb, 'BORNES', { b: true, h: TXT.chico });
    tbF.forEach(function (f) {
      celda(L, X.tb, f.y - dy / 2, X.tbW, dy, f.tbn, 'BORNES');
      if (f.fu) L.r(X.tb - 5.4, f.y - 0.8, 3.6, 1.6, 'BORNES').l(X.tb - 5.4, f.y, X.tb - 1.8, f.y, 'BORNES');
      if (f.card) L.l(X.tb + X.tbW, f.y, X.card, f.y, 'CABLES');
      if (f.busTB) L.l(X.tb + X.tbW, f.y, X.tb + X.tbW + 2.5, f.y, 'ALIMENTACION').tx(X.tb + X.tbW + 3, f.y, f.busTB, TXT.chico, 'ALIMENTACION', { va: 'm' });
    });
    // Tarjeta: un solo cajetín con tipo, chasis/slot/canal y la lista de bornes alineada con los conductores
    var mod = s.modulo || {}, tj = s.tarjeta || {}, cardF = orden.filter(function (f) { return f.card; });
    if (cardF.length) {
      var x = X.card, w = X.cardW, wn = 11, hr = 4.2, yb0 = cardF[0].y - dy / 2, ht = yb0 - 4 * hr;
      L.tx(x, ht - 1.2, mod.nombre ? 'MÓDULO ' + mod.nombre : '', TXT.chico, 'TARJETA');
      celda(L, x, ht, 13, hr, 'TIPO', 'TARJETA', { b: true, h: TXT.chico }); celda(L, x + 13, ht, w - 13, hr, s.tipo + ' · ' + (tj.modelo || mod.modelo || ''), 'TARJETA', { h: TXT.chico });
      ['CHASIS', 'SLOT', 'CANAL'].forEach(function (t, i) { celda(L, x + i * w / 3, ht + hr, w / 3, hr, t, 'TARJETA', { b: true, h: TXT.chico }); });
      [mod.chasis, mod.slot, s.canalVista != null ? s.canalVista : s.canal].forEach(function (t, i) { celda(L, x + i * w / 3, ht + 2 * hr, w / 3, hr, t == null ? '' : t, 'TARJETA'); });
      celda(L, x, ht + 3 * hr, wn, hr, 'BORNE', 'TARJETA', { b: true, h: TXT.chico }); celda(L, x + wn, ht + 3 * hr, w - wn, hr, 'SEÑAL', 'TARJETA', { b: true, h: TXT.chico });
      var prev = null;
      cardF.forEach(function (f) {
        var yt = f.y - dy / 2, yTop = prev == null ? yb0 : prev;
        if (yt > yTop + 0.05) { celda(L, x, yTop, wn, yt - yTop, '', 'TARJETA'); celda(L, x + wn, yTop, w - wn, yt - yTop, '', 'TARJETA'); }
        celda(L, x, yt, wn, dy, f.card.n, 'TARJETA'); celda(L, x + wn, yt, w - wn, dy, f.card.s, 'TARJETA', { al: 'l', h: TXT.chico });
        prev = yt + dy;
        if (!f.it && f.busCard) L.l(x - 2.5, f.y, x, f.y, 'ALIMENTACION').tx(x - 3, f.y, f.busCard, TXT.chico, 'ALIMENTACION', { al: 'r', va: 'm' });
      });
      c.puentes.forEach(function (p) { var ya = filas[p[0]].y, yb = filas[p[1]].y; L.pl([[x, ya], [x - 1.6, ya], [x - 1.6, yb], [x, yb]], 'TARJETA'); });
      // Enlace a la HMI (línea de software ISA-5.1: línea con círculos)
      var cy0 = cardF[0].y, cy1 = cardF[cardF.length - 1].y, ym = (cy0 + cy1) / 2, xa = x + w, entrada = s.tipo === 'AI' || s.tipo === 'DI';
      var fun = s.hmi || [], xh = X.hmi, nF = Math.min(fun.length, 3), y1 = ym - (nF - 1) * 5.6;
      L.l(xa, ym, xh, ym, 'HMI');
      for (var xx = xa + 4; xx < xh - 2; xx += 5) L.c(xx, ym, 0.6, 'HMI');
      fun.slice(0, 3).forEach(function (fn, i) {
        var yh = y1 + i * 11.2;
        if (i > 0) L.l(xh - 3, ym, xh - 3, yh, 'HMI').l(xh - 3, yh, xh, yh, 'HMI');
        L.r(xh, yh - 4.6, 9.2, 9.2, 'HMI').c(xh + 4.6, yh, 4.6, 'HMI').l(xh, yh, xh + 9.2, yh, 'HMI')
          .tx(xh + 4.6, yh - 1.9, fn, fn.length > 3 ? 1.5 : 1.8, 'HMI', { al: 'c', va: 'm' }).tx(xh + 4.6, yh + 2, (a.numero || '') + (a.sufijo || ''), 1.5, 'HMI', { al: 'c', va: 'm' });
      });
      if (fun.length) { if (entrada) L.flecha(xh, ym, 1, 'HMI'); else L.flecha(xa + 0.2, ym, -1, 'HMI'); }
      cortar(s.servicio || '', 28).slice(0, 3).forEach(function (t, i) { L.tx(xh + 11.5, y1 - 2.2 + i * 2.6, t, TXT.celda, 'TEXTO', { va: 'm' }); });
    }
    // Alimentación de instrumentos de 4 hilos (cable propio hacia el tablero)
    if (pot) {
      var yP = [];
      pot.terms.forEach(function (t, i) { var y = yPot + i * dy; yP.push(y); celda(L, tx0, y - dy / 2, 8, dy, t, 'BORNES'); L.l(X.instR, y, X.cA, y, 'ALIMENTACION'); });
      var ymP = cable(L, yP, X.cA, 196, tc + '-P01', '', pot.texto, 'ALIMENTACION', false);
      L.flecha(196.5, ymP, 1, 'ALIMENTACION').tx(197.5, ymP, 'A ' + (s.alimTab || cfg.tableroAlim || 'TABLERO'), TXT.chico, 'ALIMENTACION', { va: 'm' });
    }
    return c.notas;
  }
  function tierra(L, x, y) { L.l(x - 3, y, x, y, 'PANTALLA').l(x, y, x, y + 2, 'PANTALLA').l(x - 1.6, y + 2, x + 1.6, y + 2, 'PANTALLA').l(x - 1, y + 2.7, x + 1, y + 2.7, 'PANTALLA').l(x - 0.4, y + 3.4, x + 0.4, y + 3.4, 'PANTALLA'); }

  // Marco A3 con referencias de zona
  function marco(L) {
    L.r(5, 5, W - 10, H - 10, 'MARCO').r(10, 10, W - 20, H - 20, 'MARCO', { w: 0.5 });
    for (var i = 0; i < 8; i++) { var x = 10 + i * 50; if (i) { L.l(x, 5, x, 10, 'MARCO').l(x, H - 10, x, H - 5, 'MARCO'); } L.tx(x + 25, 8.6, i + 1, 2.2, 'MARCO', { al: 'c' }).tx(x + 25, H - 6.4, i + 1, 2.2, 'MARCO', { al: 'c' }); }
    'ABCDEF'.split('').forEach(function (ch, i) { var y = 10 + i * 46.17; if (i) { L.l(5, y, 10, y, 'MARCO').l(W - 10, y, W - 5, y, 'MARCO'); } L.tx(7.5, y + 24, ch, 2.2, 'MARCO', { al: 'c' }).tx(W - 7.5, y + 24, ch, 2.2, 'MARCO', { al: 'c' }); });
  }
  // Cuadro de revisiones y viñeta (rótulo) inferior: o = { refs, titulo, lineas, pie, plano, rev, n, de }
  function rotulo(L, ctx, o) {
    var P = ctx.proyecto || {}, yZ = 224;
    // Viñeta del proyecto: tipo (un logo, dos logos o neutra), logos, datos y rótulos de las firmas
    var V = ctx.vineta || (window.REVineta ? window.REVineta.datos() : null) || { tipo: 'logo', logo: ctx.logo, logoAlt: 'ReyEngi', cliente: P.cliente || '', proyecto: P.proyecto || '', empresa: P.contratista || '', numero: P.numero || '', escala: 'S/E',
      firmas: [['ELABORÓ', P.por, P.porFecha], ['REVISÓ', P.reviso, P.revisoFecha], ['APROBÓ', P.aprobo, P.aproboFecha]] };
    // Referencias y revisiones
    var yR = 257;
    L.l(10, yR - 1.5, 250, yR - 1.5, 'ROTULO').tx(13, yR + 1.6, o.refs || '', 1.6, 'ROTULO');
    var cols = [10, 20, 40, 170, 190, 210, 230, 250], yT = 260, hr = 5.4;
    L.r(10, yT, 240, 27, 'ROTULO');
    var revs = (o.revs || ctx.revisiones || []).slice(-3);   // un plano emitido por separado lleva su propio cuadro de revisiones
    for (var r = 0; r < 4; r++) L.l(10, yT + hr * (r + 1), 250, yT + hr * (r + 1), 'ROTULO');
    cols.slice(1, -1).forEach(function (cx) { L.l(cx, yT, cx, H - 10, 'ROTULO'); });
    ['REV', 'FECHA', 'DESCRIPCIÓN', 'POR', 'REVISÓ', 'APROBÓ', 'CLIENTE'].forEach(function (t, i) { L.tx((cols[i] + cols[i + 1]) / 2, H - 10 - 1.6, t, 1.6, 'ROTULO', { al: 'c', b: true }); });
    revs.forEach(function (rv, k) {
      var y = H - 10 - hr * (k + 1) - 1.6;
      [rv.rev, rv.fecha, rv.desc, rv.por, rv.reviso, rv.aprobo, rv.cliente].forEach(function (t, i) { L.tx(i === 2 ? cols[i] + 1.5 : (cols[i] + cols[i + 1]) / 2, y, t || '', 1.6, 'ROTULO', { al: i === 2 ? 'l' : 'c' }); });
    });
    // Rótulo
    var x0 = 250, x1 = 410;
    L.r(x0, yZ, x1 - x0, H - 10 - yZ, 'ROTULO', { w: 0.5 });
    L.l(x0, 238, x1, 238, 'ROTULO');
    var cli = (V.cliente || '').toUpperCase(), pro = (V.proyecto || '').toUpperCase();
    if (V.tipo === 'neutra') {
      // Sin logo: casillas rotuladas de cliente, ingeniería y proyecto
      var cs = V.empresa ? [['CLIENTE', cli, 52, 30], ['INGENIERÍA', String(V.empresa).toUpperCase(), 44, 25], ['PROYECTO', pro, 64, 38]] : [['CLIENTE', cli, 70, 42], ['PROYECTO', pro, 90, 54]], cx = x0;
      cs.forEach(function (c, i) { if (i) L.l(cx, yZ, cx, 238, 'ROTULO'); L.tx(cx + 1.5, yZ + 3, c[0], 1.4, 'ROTULO', { b: true }); cortar(c[1], c[3]).slice(0, 3).forEach(function (t, j) { L.tx(cx + 1.5, yZ + 6.6 + j * 2.6, t, 1.8, 'ROTULO', { b: j === 0 && c[0] !== 'PROYECTO' }); }); cx += c[2]; });
    } else {
      var lg = ctx.logo || V.logo, rw = V.tipo === 'doble' && V.logo2 ? 40 : 0, mx = (x0 + 46 + x1 - rw) / 2, tope = rw ? 40 : 62;
      L.l(x0 + 46, yZ, x0 + 46, 238, 'ROTULO');
      if (lg) L.img(x0 + 3, yZ + 2.5, 40, 9, lg, { alt: V.logoAlt }); else L.tx(x0 + 23, yZ + 9, 'ReyEngi', 5, 'ROTULO', { al: 'c', b: true });
      if (rw) { L.l(x1 - rw, yZ, x1 - rw, 238, 'ROTULO'); L.img(x1 - rw + 3, yZ + 2.5, rw - 6, 9, V.logo2, { alt: V.logo2Alt, pa: 'xMidYMid' }); }
      var hc = cli.length > (rw ? 26 : 40) ? (rw ? 2 : 2.3) : (rw ? 2.8 : 3.2);
      L.tx(mx, yZ + 6, cli.length > tope ? cli.slice(0, tope - 2) + '…' : cli, hc, 'ROTULO', { al: 'c', b: true });
      cortar(pro, tope).slice(0, 2).forEach(function (t, i) { L.tx(mx, yZ + 9.8 + i * 2.7, t, 1.9, 'ROTULO', { al: 'c' }); });
    }
    L.l(x0, 256, x1, 256, 'ROTULO');
    L.tx((x0 + x1) / 2, 242.6, o.titulo, 3.2, 'ROTULO', { al: 'c', b: true });
    (o.lineas || []).forEach(function (t, i) { L.tx((x0 + x1) / 2, 247.4 + i * 3, t, 2.2, 'ROTULO', { al: 'c' }); });
    L.tx((x0 + x1) / 2, 254.2, o.pie || '', 1.7, 'ROTULO', { al: 'c' });
    // Responsables y datos
    var xm = x0 + 80;
    L.l(xm, 256, xm, 272, 'ROTULO').l(x0, 272, x1, 272, 'ROTULO');
    V.firmas.forEach(function (rw, i) {
      var y = 260.2 + i * 4.6; L.tx(x0 + 2, y, String(rw[0] || '').slice(0, 16), 1.6, 'ROTULO', { b: true }).tx(x0 + 22, y, rw[1] || '', 1.7, 'ROTULO').tx(x0 + 52, y, rw[2] || '', 1.6, 'ROTULO');
      if (i < 2) L.l(x0, y + 1.6, xm, y + 1.6, 'ROTULO');
    });
    [['N° PROYECTO', V.numero || ''], ['ESCALA', V.escala || 'S/E'], ['HOJA', o.n + ' DE ' + o.de]].forEach(function (rw, i) {
      var y = 260.2 + i * 4.6; L.tx(xm + 2, y, rw[0], 1.6, 'ROTULO', { b: true }).tx(xm + 26, y, rw[1], 1.8, 'ROTULO');
      if (i < 2) L.l(xm, y + 1.6, x1, y + 1.6, 'ROTULO');
    });
    L.l(x1 - 22, 272, x1 - 22, H - 10, 'ROTULO');
    L.tx(x0 + 2, 275.6, 'PLANO N°', 1.6, 'ROTULO', { b: true }).tx(x0 + 64, 283.2, o.plano + (o.de > 1 ? ' (' + o.n + '/' + o.de + ')' : ''), 3.4, 'ROTULO', { al: 'c', b: true });
    L.tx(x1 - 20, 275.6, 'REV.', 1.6, 'ROTULO', { b: true }).tx(x1 - 11, 283.4, (o.revs ? o.rev || '' : o.rev || P.rev || ''), 3.4, 'ROTULO', { al: 'c', b: true });
  }

  // ── Hoja completa ──
  function hoja(lazo, senales, ctx, n, de) {
    var L = new Lienzo(), cfg = ctx.cfg || {}, P = ctx.proyecto || {};
    marco(L);
    // Zonas
    var yZ = 224;
    L.l(10, 17, 410, 17, 'ZONAS').l(10, 23, 410, 23, 'ZONAS').l(X.zona1, 10, X.zona1, yZ, 'ZONAS', { w: 0.5 }).l(X.zona2, 10, X.zona2, yZ, 'ZONAS', { w: 0.5 });
    L.tx(112, 15.6, cfg.zonaTerreno || 'TERRENO', 4, 'ZONAS', { al: 'c' }).tx(277, 15.6, cfg.zonaSala || 'SALA ELÉCTRICA', 4, 'ZONAS', { al: 'c' }).tx(375, 15.6, cfg.zonaControl || 'SALA DE CONTROL', 4, 'ZONAS', { al: 'c' });
    var gab = senales[0] && senales[0].modulo && senales[0].modulo.gabinete ? senales[0].modulo.gabinete : cfg.gabinete;
    L.tx(112, 21.4, senales.some(function (s) { return s.jb; }) ? 'INSTRUMENTOS Y CAJA DE CONEXIONES' : '', 2.6, 'ZONAS', { al: 'c' }).tx(277, 21.4, gab || 'GABINETE DE CONTROL', 2.8, 'ZONAS', { al: 'c' }).tx(375, 21.4, cfg.hmi || 'ESTACIÓN DE OPERACIÓN (HMI)', 2.6, 'ZONAS', { al: 'c' });
    // Señales (hasta 4 por hoja)
    var alto = (yZ - 26) / 4, notas = [];
    senales.forEach(function (s, k) { notas = notas.concat(bloque(L, s, 26 + k * alto, alto, cfg, k)); });
    L.l(10, yZ, 410, yZ, 'MARCO');
    // Notas
    var nt = ['PARA DETALLES DE MÓDULOS DE E/S VER LISTADO DE ENTRADAS Y SALIDAS DOC. N° ' + (cfg.docIO || '—') + '.',
      'PARA LARGO, TIPO Y CALIBRE DE LOS CABLES VER LISTADO DE CABLES DOC. N° ' + (cfg.docCables || '—') + '.',
      'PANTALLA DE CABLES ANALÓGICOS CONECTADA A TIERRA SÓLO EN EL GABINETE; AISLADA EN TERRENO.',
      'CONTRATISTA DE MONTAJE DEBERÁ VERIFICAR BORNES DE INSTRUMENTOS CON INFORMACIÓN CERTIFICADA DEL PROVEEDOR.'];
    var noVer = senales.filter(function (s) { return s.tarjeta && !s.tarjeta.verificado; }).map(function (s) { return s.tarjeta.modelo; });
    if (noVer.length) nt.push('BORNES DE TARJETA ' + noVer.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ') + ' REFERENCIALES; VERIFICAR CON EL MANUAL DEL FABRICANTE.');
    nt = nt.concat(notas, (lazo.notas || '').split(/\r?\n/).filter(Boolean));
    L.tx(13, yZ + 4.5, 'NOTAS:', 2.2, 'NOTAS', { b: true });
    var yn = yZ + 8.2;
    nt.slice(0, 8).forEach(function (t, i) { cortar((i + 1) + '.- ' + t, 128).slice(0, 2).forEach(function (l2, j) { if (yn < 255) { L.tx(j ? 17 : 13, yn, l2, 1.75, 'NOTAS'); yn += 2.9; } }); });
    rotulo(L, ctx, { refs: 'REFERENCIAS: ' + [cfg.docIO && ('LISTADO E/S ' + cfg.docIO), cfg.docCables && ('LISTADO DE CABLES ' + cfg.docCables), cfg.docPid && ('P&ID ' + cfg.docPid)].filter(Boolean).join(' · '),
      titulo: 'DIAGRAMA DE LAZO', lineas: cortar((lazo.servicio || '').toUpperCase(), 70).slice(0, 2), pie: 'LAZO ' + lazo.id + (lazo.tags ? ' · ' + lazo.tags : ''), plano: lazo.plano, rev: lazo.rev, revs: lazo.revs, n: n, de: de });
    return { prims: L.p, n: n, de: de, plano: lazo.plano };
  }
  function hojas(lazo, ctx) {
    var s = lazo.senales, out = [], porHoja = 4, de = Math.max(1, Math.ceil(s.length / porHoja));
    for (var i = 0; i < de; i++) out.push(hoja(lazo, s.slice(i * porHoja, (i + 1) * porHoja), ctx, i + 1, de));
    return out;
  }

  // ── SVG ──
  function e(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var COL = { MARCO: '#111', ROTULO: '#111', TEXTO: '#111', ZONAS: '#111', INSTRUMENTO: '#0b3d91', CABLES: '#111', BORNES: '#111', TARJETA: '#111', PANTALLA: '#666', HMI: '#0b3d91', ALIMENTACION: '#9a3a00', NOTAS: '#111', FUERZA: '#111', PROTECCIONES: '#111', TIERRA: '#2f7d32', EQUIPOS: '#0b3d91', TABLAS: '#111' };
  function svg(h, op) {
    op = op || {};
    var o = ['<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' + W + ' ' + H + '"' + (op.mm !== false ? ' width="' + W + 'mm" height="' + H + 'mm"' : '') + ' font-family="Arial, Helvetica, Liberation Sans, sans-serif">',
      '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#fff"/>'];
    h.prims.forEach(function (p) {
      var col = COL[p.c] || '#111', sw = (p.t === 'r' ? p.w2 : p.w) || 0.22;
      if (p.t === 'l') o.push('<line x1="' + p.x1.toFixed(2) + '" y1="' + p.y1.toFixed(2) + '" x2="' + p.x2.toFixed(2) + '" y2="' + p.y2.toFixed(2) + '" stroke="' + col + '" stroke-width="' + sw + '"' + (p.d ? ' stroke-dasharray="1.6 0.8"' : '') + '/>');
      else if (p.t === 'r') o.push('<rect x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '" width="' + p.w.toFixed(2) + '" height="' + p.h.toFixed(2) + '" fill="' + (p.f === 'w' ? '#fff' : p.f ? col : 'none') + '" stroke="' + col + '" stroke-width="' + sw + '"' + (p.d ? ' stroke-dasharray="1.6 0.8"' : '') + '/>');
      else if (p.t === 'pill') o.push('<rect x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '" width="' + p.w.toFixed(2) + '" height="' + p.h.toFixed(2) + '" rx="' + (p.h / 2).toFixed(2) + '" fill="#fff" stroke="' + col + '" stroke-width="0.25"/>');
      else if (p.t === 'c') o.push('<circle cx="' + p.x.toFixed(2) + '" cy="' + p.y.toFixed(2) + '" r="' + p.r + '" fill="' + (p.f ? col : '#fff') + '" stroke="' + col + '" stroke-width="0.22"/>');
      else if (p.t === 'a') { var r1 = p.a1 * Math.PI / 180, r2 = p.a2 * Math.PI / 180; o.push('<path d="M' + (p.x + p.r * Math.cos(r1)).toFixed(2) + ' ' + (p.y + p.r * Math.sin(r1)).toFixed(2) + ' A' + p.r + ' ' + p.r + ' 0 ' + ((p.a2 - p.a1) % 360 > 180 ? 1 : 0) + ' 1 ' + (p.x + p.r * Math.cos(r2)).toFixed(2) + ' ' + (p.y + p.r * Math.sin(r2)).toFixed(2) + '" fill="none" stroke="' + col + '" stroke-width="0.22"/>'); }
      else if (p.t === 'pl') o.push('<path d="M' + p.pts.map(function (q) { return q[0].toFixed(2) + ' ' + q[1].toFixed(2); }).join(' L') + (p.cerrada ? ' Z' : '') + '" fill="' + (p.f ? col : 'none') + '" stroke="' + col + '" stroke-width="0.22"/>');
      else if (p.t === 'img') o.push('<image x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h + '" href="' + e(p.href) + '" preserveAspectRatio="' + (p.pa || 'xMinYMid') + ' meet"/>');
      else if (p.t === 'tx') {
        var anc = p.al === 'c' ? 'middle' : p.al === 'r' ? 'end' : 'start', fs = (p.h * 1.38).toFixed(2);
        var tr = p.rot ? ' transform="rotate(-' + p.rot + ' ' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ')"' : '';
        o.push('<text x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '" font-size="' + fs + '" text-anchor="' + anc + '" fill="' + col + '"' + (p.b ? ' font-weight="700"' : '') + tr + '>' + e(p.s) + '</text>');
      }
    });
    // En pantalla, un clic sobre la viñeta abre la ventana para cambiar su tipo, logo y datos (la zona no se ve ni se imprime)
    if (window.REVineta && op.zona !== false && h.prims.some(function (p) { return p.c === 'ROTULO'; })) o.push(window.REVineta.zona(250, 224, 160, H - 10 - 224));
    o.push('</svg>');
    return o.join('');
  }

  // ── DXF R12 (AC1009), unidades en mm, capas por tipo de elemento ──
  /* Une los tramos de línea antes de escribir el DXF: quita repetidos y tramos mínimos, fusiona los colineales que se tocan o se
   * traslapan (o que quedan separados por menos de «gap»), encadena los que comparten extremo en polilíneas (cerradas si vuelven
   * al inicio) y quita los vértices intermedios alineados. Entrada: [[x1, y1, x2, y2], ...] en mm. Salida: [{ p: [[x, y], ...], c: cerrada }]. */
  function unirLineas(segs, o) {
    o = o || {}; var tol = o.tol || 0.01, gap = o.gap == null ? tol : o.gap, simp = o.simp == null ? 0.02 : o.simp;
    var G = {}, orden = [], i, j;
    for (i = 0; i < segs.length; i++) {
      var s = segs[i], dx = s[2] - s[0], dy = s[3] - s[1], L = Math.sqrt(dx * dx + dy * dy); if (!(L >= tol)) continue;
      var ux = dx / L, uy = dy / L; if (ux < -1e-9 || (Math.abs(ux) <= 1e-9 && uy < 0)) { ux = -ux; uy = -uy; }
      var off = -uy * s[0] + ux * s[1], t1 = ux * s[0] + uy * s[1], t2 = ux * s[2] + uy * s[3];
      var k = Math.round(Math.atan2(uy, ux) * 720 / Math.PI) + '|' + Math.round(off / (tol * 4));
      if (!G[k]) { G[k] = { ux: ux, uy: uy, off: off, r: [] }; orden.push(k); }
      G[k].r.push([Math.min(t1, t2), Math.max(t1, t2)]);
    }
    var S = [];
    orden.forEach(function (k) {
      var g = G[k], r = g.r.sort(function (a, b) { return a[0] - b[0]; }), cur = r[0].slice();
      var pt = function (t) { return [g.ux * t - g.uy * g.off, g.uy * t + g.ux * g.off]; };
      for (var m = 1; m <= r.length; m++) {
        if (m < r.length && r[m][0] <= cur[1] + gap) { if (r[m][1] > cur[1]) cur[1] = r[m][1]; continue; }
        if (cur[1] - cur[0] >= tol) { var a = pt(cur[0]), b = pt(cur[1]); S.push([a[0], a[1], b[0], b[1]]); }
        if (m < r.length) cur = r[m].slice();
      }
    });
    if (o.snap) {                                       // extremos a menos de «snap» se juntan en un mismo punto (aristas curvas muestreadas)
      var R = o.snap, C = {}, rep = function (x, y) {
        var cx = Math.floor(x / R), cy = Math.floor(y / R), best = null, bd = R * R;
        for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var L2 = C[(cx + a) + ',' + (cy + b)]; if (L2) L2.forEach(function (p) { var d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y); if (d <= bd) { bd = d; best = p; } }); }
        if (!best) { best = [x, y]; (C[cx + ',' + cy] = C[cx + ',' + cy] || []).push(best); }
        return best;
      };
      S = S.map(function (s) { var a = rep(s[0], s[1]), b = rep(s[2], s[3]); return [a[0], a[1], b[0], b[1]]; }).filter(function (s) { return Math.abs(s[0] - s[2]) + Math.abs(s[1] - s[3]) > tol; });
    }
    var q = Math.max(tol, 0.005), key = function (x, y) { return Math.round(x / q) + ',' + Math.round(y / q); }, N = {}, used = [];
    S.forEach(function (s, n) { s.ka = key(s[0], s[1]); s.kb = key(s[2], s[3]); (N[s.ka] = N[s.ka] || []).push(n); (N[s.kb] = N[s.kb] || []).push(n); });
    var deg = function (k) { return N[k] ? N[k].length : 0; }, out = [];
    function camino(k0, n0) {
      var p = [S[n0].ka === k0 ? [S[n0][0], S[n0][1]] : [S[n0][2], S[n0][3]]], cur = k0, n = n0;
      for (;;) {
        used[n] = 1; var s = S[n], fin = s.ka === cur ? s.kb : s.ka; p.push(s.ka === cur ? [s[2], s[3]] : [s[0], s[1]]);
        if (fin === k0 && deg(k0) === 2) return { p: p.slice(0, -1), c: true };
        if (deg(fin) !== 2) break;
        var sig = N[fin].filter(function (x) { return !used[x]; })[0]; if (sig == null) break; cur = fin; n = sig;
      }
      return { p: p, c: false };
    }
    Object.keys(N).forEach(function (k) { if (deg(k) !== 2) N[k].forEach(function (n) { if (!used[n]) out.push(camino(k, n)); }); });
    S.forEach(function (s, n) { if (!used[n]) out.push(camino(s.ka, n)); });
    out.forEach(function (c) {                          // vértices intermedios alineados
      var p = c.p; if (p.length < 3) return; var r = [p[0]];
      for (j = 1; j < p.length - 1; j++) {
        var a = r[r.length - 1], b = p[j + 1], x = p[j], ex = b[0] - a[0], ey = b[1] - a[1], LL = Math.sqrt(ex * ex + ey * ey) || 1;
        if (Math.abs((x[0] - a[0]) * ey - (x[1] - a[1]) * ex) / LL > simp) r.push(x);
      }
      r.push(p[p.length - 1]); c.p = r;
    });
    return out;
  }
  function dxfTexto(s) {
    return String(s).replace(/−/g, '-').replace(/[^\x20-\x7E]/g, function (ch) { var c = ch.charCodeAt(0).toString(16).toUpperCase(); while (c.length < 4) c = '0' + c; return '\\U+' + c; });
  }
  function dxf(lista) {
    var o = [], n = function (c, v) { o.push(c, v); };
    var ox = 0, BD = window.RE_DIBUJO && window.RE_DIBUJO.activo() ? window.RE_DIBUJO : null;   /* bases de dibujo del proyecto: capas, tipos de línea y estilo de texto */
    function capa(c, p) { return BD ? BD.capa(c, p) : c; }
    n(0, 'SECTION'); n(2, 'HEADER'); n(9, '$ACADVER'); n(1, 'AC1009'); n(9, '$INSUNITS'); n(70, 4); n(9, '$DWGCODEPAGE'); n(3, 'ANSI_1252');
    n(9, '$EXTMIN'); n(10, 0); n(20, 0); n(30, 0); n(9, '$EXTMAX'); n(10, W * lista.length + 20 * (lista.length - 1)); n(20, H); n(30, 0);
    n(9, '$LTSCALE'); n(40, BD ? BD.perfil().ltscale : 1); n(0, 'ENDSEC');
    n(0, 'SECTION'); n(2, 'TABLES');
    if (BD) BD.tablasDxf(n); else {
    n(0, 'TABLE'); n(2, 'LTYPE'); n(70, 2);
    n(0, 'LTYPE'); n(2, 'CONTINUOUS'); n(70, 0); n(3, 'Solid line'); n(72, 65); n(73, 0); n(40, 0);
    n(0, 'LTYPE'); n(2, 'DASHED'); n(70, 0); n(3, '__ __ __'); n(72, 65); n(73, 2); n(40, 2.4); n(49, 1.6); n(49, -0.8);
    n(0, 'ENDTAB');
    n(0, 'TABLE'); n(2, 'LAYER'); n(70, Object.keys(CAPAS).length);
    Object.keys(CAPAS).forEach(function (k) { n(0, 'LAYER'); n(2, k); n(70, 0); n(62, CAPAS[k]); n(6, k === 'PANTALLA' ? 'DASHED' : 'CONTINUOUS'); });
    n(0, 'ENDTAB');
    n(0, 'TABLE'); n(2, 'STYLE'); n(70, 1); n(0, 'STYLE'); n(2, 'STANDARD'); n(70, 0); n(40, 0); n(41, 0.85); n(50, 0); n(71, 0); n(42, 2.5); n(3, 'romans.shx'); n(4, ''); n(0, 'ENDTAB');
    }
    n(0, 'ENDSEC');
    n(0, 'SECTION'); n(2, 'ENTITIES');
    lista.forEach(function (h) {
      function X(x) { return +(x + ox).toFixed(3); } function Y(y) { return +(H - y).toFixed(3); }
      // Las líneas se juntan por capa y tipo de línea y se escriben al final de la hoja como polilíneas unidas (ver unirLineas)
      var LB = {}, LBo = [];
      function linea(x1, y1, x2, y2, c, d) { var k = c + '|' + (d ? 1 : 0); if (!LB[k]) { LB[k] = { c: c, d: d, s: [] }; LBo.push(k); } LB[k].s.push([X(x1), Y(y1), X(x2), Y(y2)]); }
      function volcarLineas() {
        LBo.forEach(function (k) {
          var g = LB[k], lt = g.d ? (BD ? 'HIDDEN2' : 'DASHED') : null;
          unirLineas(g.s, { tol: 0.01, gap: 0.01, simp: 0.005 }).forEach(function (ch) {
            var p = ch.p;
            if (p.length === 2 && !ch.c) { n(0, 'LINE'); n(8, capa(g.c)); if (lt) n(6, lt); n(10, +p[0][0].toFixed(3)); n(20, +p[0][1].toFixed(3)); n(30, 0); n(11, +p[1][0].toFixed(3)); n(21, +p[1][1].toFixed(3)); n(31, 0); return; }
            n(0, 'POLYLINE'); n(8, capa(g.c)); if (lt) n(6, lt); n(66, 1); n(10, 0); n(20, 0); n(30, 0); n(70, (ch.c ? 1 : 0) | (lt ? 128 : 0));
            p.forEach(function (v) { n(0, 'VERTEX'); n(8, capa(g.c)); n(10, +v[0].toFixed(3)); n(20, +v[1].toFixed(3)); n(30, 0); });
            n(0, 'SEQEND'); n(8, capa(g.c));
          });
        });
      }
      h.prims.forEach(function (p) {
        if (p.t === 'l') linea(p.x1, p.y1, p.x2, p.y2, p.c, p.d);
        else if (p.t === 'r') { linea(p.x, p.y, p.x + p.w, p.y, p.c, p.d); linea(p.x + p.w, p.y, p.x + p.w, p.y + p.h, p.c, p.d); linea(p.x + p.w, p.y + p.h, p.x, p.y + p.h, p.c, p.d); linea(p.x, p.y + p.h, p.x, p.y, p.c, p.d); }
        else if (p.t === 'pill') { var rr = p.h / 2; linea(p.x + rr, p.y, p.x + p.w - rr, p.y, p.c); linea(p.x + rr, p.y + p.h, p.x + p.w - rr, p.y + p.h, p.c);
          [[p.x + rr, 90, 270], [p.x + p.w - rr, 270, 90]].forEach(function (q) { n(0, 'ARC'); n(8, capa(p.c)); n(10, X(q[0])); n(20, Y(p.y + rr)); n(30, 0); n(40, rr); n(50, q[1]); n(51, q[2]); }); }
        else if (p.t === 'c') { n(0, 'CIRCLE'); n(8, capa(p.c)); n(10, X(p.x)); n(20, Y(p.y)); n(30, 0); n(40, p.r); }
        else if (p.t === 'a') { n(0, 'ARC'); n(8, capa(p.c)); n(10, X(p.x)); n(20, Y(p.y)); n(30, 0); n(40, p.r); n(50, ((-p.a2 % 360) + 360) % 360); n(51, ((-p.a1 % 360) + 360) % 360); }
        else if (p.t === 'pl') {
          if (p.f && p.pts.length === 3) { n(0, 'SOLID'); n(8, capa(p.c)); [0, 1, 2, 2].forEach(function (k, i) { n(10 + i, X(p.pts[k][0])); n(20 + i, Y(p.pts[k][1])); n(30 + i, 0); }); }
          else { for (var i = 0; i < p.pts.length - 1; i++) linea(p.pts[i][0], p.pts[i][1], p.pts[i + 1][0], p.pts[i + 1][1], p.c); if (p.cerrada) linea(p.pts[p.pts.length - 1][0], p.pts[p.pts.length - 1][1], p.pts[0][0], p.pts[0][1], p.c); }
        }
        else if (p.t === 'img') { n(0, 'TEXT'); n(8, capa('ROTULO', { t: 'tx', h: 5, b: 1 })); n(10, X(p.x + 2)); n(20, Y(p.y + p.h * 0.75)); n(30, 0); n(40, p.h > 6 ? 5 : 3); n(1, dxfTexto(p.alt || 'ReyEngi')); }
        else if (p.t === 'tx') {
          var ha = p.al === 'c' ? 1 : p.al === 'r' ? 2 : 0;
          n(0, 'TEXT'); n(8, capa(p.c, p)); n(10, X(p.x)); n(20, Y(p.y)); n(30, 0); n(40, p.h); n(1, dxfTexto(BD ? BD.texto(p.s) : p.s));
          if (p.rot) n(50, p.rot);
          n(41, BD ? BD.perfil().texto.ancho[0] : 0.85); n(7, BD ? BD.perfil().texto.estilo : 'STANDARD');
          if (ha) { n(72, ha); n(11, X(p.x)); n(21, Y(p.y)); n(31, 0); }
        }
      });
      volcarLineas();
      ox += W + 20;
    });
    n(0, 'ENDSEC'); n(0, 'EOF');
    var s = []; for (var i = 0; i < o.length; i += 2) s.push(o[i], o[i + 1]);
    return s.join('\r\n') + '\r\n';
  }

  // Bornes de la bornera y de la tarjeta de una señal, con la misma numeración que el diagrama
  function terminales(s, cfg) {
    var c = conexionado(s, cfg || {}), base = (s.canal || 0) * 4, k = 0, tb = [], tj = [];
    c.filas.forEach(function (f) { if (f.it) tb.push(f.fu ? 'FU' + pad((s.canal || 0) + 1, 2) : String(base + (++k))); });
    if (tb.length && (s.tipo === 'AI' || s.tipo === 'AO')) tb.push('SH');
    c.filas.forEach(function (f) { if (f.card && tj.indexOf(f.card.n) < 0) tj.push(f.card.n); });
    return { tb: tb, tarjeta: tj };
  }
  window.LAZOS_DIBUJO = { Lienzo: Lienzo, marco: marco, rotulo: rotulo, cortar: cortar, CAPAS: CAPAS, COL: COL, hojas: hojas, svg: svg, dxf: dxf, conexionado: conexionado, terminales: terminales, W: W, H: H };
})();
