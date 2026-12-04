/* Suite ReyEngi · tipos de cable estándar para los listados.
 * 1) Cada circuito del listado de circuitos elige su «Tipo de cable» y su «Diseño» de una lista (o «Otro» para escribirlo).
 * 2) El botón «Cables estándar…» de los listados (E/S, instrumentos y circuitos) fija el cable estándar del proyecto por uso:
 *    señal analógica de 2 y 3 hilos, señal discreta, troncal caja–gabinete y alimentación de equipos de 4 hilos.
 *    Esos estándares son los mismos campos de Configuración › Alimentación y cables, así que valen también para los diagramas de lazo.
 * Formaciones y calibres: los de las series de instrumentación y control del catálogo que usa Canalizaciones (conduit.js). */
(function () {
  'use strict';
  var Z = function () { return window.__LAZOS; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var norm = function (s) { return String(s == null ? '' : s).toUpperCase().replace(/\s+/g, ' ').trim(); };
  function serie(ns, awgs, f) { var o = []; awgs.forEach(function (a) { ns.forEach(function (n) { o.push(f(n, a)); }); }); return o; }

  var GRUPOS = [
    { id: 'par', n: 'Par apantallado', tipo: 'CABLE PAR TRENZADO', op: serie([1], [16, 18, 20], function (n, a) { return '1x1p+sh ' + a + ' AWG'; }) },
    { id: 'tri', n: 'Tríada apantallada', tipo: 'CABLE TRÍADA TRENZADA', op: serie([1], [16, 18, 20], function (n, a) { return '1x1t+sh ' + a + ' AWG'; }) },
    { id: 'mc', n: 'Multiconductor de control', tipo: 'CABLE MULTICONDUCTOR', op: serie([2, 3, 4, 5, 7, 9, 12], [16, 14], function (n, a) { return '1x' + n + 'c ' + a + ' AWG'; }) },
    { id: 'mp', n: 'Multipar apantallado', tipo: 'CABLE MULTIPAR', op: serie([2, 4, 8, 12, 16, 24, 36], [16, 18], function (n, a) { return n + ' pares + sh ' + a + ' AWG'; }) },
    { id: 'mt', n: 'Multitríada apantallada', tipo: 'CABLE MULTITRÍADA', op: serie([2, 4, 8, 12, 16], [16, 18], function (n, a) { return n + ' tríadas + sh ' + a + ' AWG'; }) },
    { id: 'al', n: 'Alimentación', tipo: 'CABLE MULTICONDUCTOR', op: ['1x3C #14 AWG', '1x3C #12 AWG', '1x3C #10 AWG'] },
    { id: 'com', n: 'Comunicaciones', tipo: '', op: ['Fibra óptica monomodo 12 fibras', 'Fibra óptica multimodo 12 fibras', 'Ethernet Cat 6 S/FTP', 'Bus de campo 1x1p+sh 22 AWG', 'RS-485 1x1p+sh 18 AWG'],
      tipos: ['CABLE DE FIBRA ÓPTICA', 'CABLE DE FIBRA ÓPTICA', 'CABLE ETHERNET', 'CABLE DE BUS DE CAMPO', 'CABLE DE BUS DE CAMPO'] }
  ];
  var TIPOS = ['CABLE PAR TRENZADO', 'CABLE TRÍADA TRENZADA', 'CABLE MULTICONDUCTOR', 'CABLE MULTIPAR', 'CABLE MULTITRÍADA', 'CABLE DE FUERZA', 'CABLE DE FIBRA ÓPTICA', 'CABLE ETHERNET', 'CABLE DE BUS DE CAMPO'];
  // Grupos que se ofrecen según la clase del circuito: señal, troncal, alimentación o manual
  var POR_CLASE = { f: ['par', 'tri', 'mc'], m: ['mp', 'mt'], p: ['al', 'mc'], x: ['par', 'tri', 'mc', 'mp', 'mt', 'al', 'com'] };
  var USOS = [
    { k: 'cableAnalogico', l: 'Señal analógica de 2 hilos', g: ['par'], def: '1x1p+sh 16 AWG' },
    { k: 'cable3h', l: 'Señal analógica de 3 hilos', g: ['tri'], def: '1x1t+sh 16 AWG' },
    { k: 'cableDiscreto', l: 'Señal discreta y de control', g: ['mc', 'par'], def: '1x2c 16 AWG' },
    { k: 'cableMultipar', l: 'Troncal caja (JB) – gabinete', g: ['mp', 'mt'], def: '12 pares + sh 16 AWG' },
    { k: 'cableAlim', l: 'Alimentación de equipos de 4 hilos', g: ['al', 'mc'], def: '1x3C #14 AWG' }
  ];
  function grupo(id) { return GRUPOS.filter(function (g) { return g.id === id; })[0]; }
  // Tipo de cable que corresponde a un diseño de la lista ('' si el diseño no es de la lista)
  function tipoDe(dis) { var n = norm(dis), t = ''; if (!n) return ''; GRUPOS.forEach(function (g) { g.op.forEach(function (o, i) { if (!t && norm(o) === n) t = g.tipos ? g.tipos[i] : g.tipo; }); }); return t; }
  function enLista(ids, v) { var n = norm(v), r = ''; ids.forEach(function (id) { grupo(id).op.forEach(function (o) { if (!r && norm(o) === n) r = o; }); }); return r; }
  function opciones(ids, v, auto) {
    var sel = v ? enLista(ids, v) : '', h = auto === undefined ? '' : '<option value=""' + (v ? '' : ' selected') + '>' + esc(auto ? String(auto).replace(/\n/g, ' · ') + ' · automático' : 'Automático') + '</option>';
    ids.forEach(function (id) { var g = grupo(id); h += '<optgroup label="' + esc(g.n) + '">' + g.op.map(function (o) { return '<option value="' + esc(o) + '"' + (o === sel ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</optgroup>'; });
    if (v && !sel) h += '<option value="' + esc(v) + '" selected>' + esc(v) + ' · propio</option>';
    return h + '<option value="__otro">Otro (escribir)…</option>';
  }
  // Casilla del listado de circuitos: lista para «Tipo de cable» y «Diseño»
  function celda(c, k, v, ph, enlazado) {
    var cls = 'cs-sel' + (enlazado ? ' enlazado' : '') + (v ? '' : ' cs-auto'), tit = enlazado ? ' title="Compartido con el listado de E/S y el diagrama de lazo"' : '', h;
    if (k === 'tipo') {
      var esta = TIPOS.filter(function (t) { return norm(t) === norm(v); })[0];
      h = '<option value=""' + (v ? '' : ' selected') + '>' + esc(ph ? ph + ' · automático' : 'Automático') + '</option>' + TIPOS.map(function (t) { return '<option value="' + esc(t) + '"' + (t === esta ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') +
        (v && !esta ? '<option value="' + esc(v) + '" selected>' + esc(v) + ' · propio</option>' : '') + '<option value="__otro">Otro (escribir)…</option>';
    } else h = opciones(POR_CLASE[c.clase] || POR_CLASE.x, v, ph || '');
    return '<td><select data-k="' + k + '" class="' + cls + '"' + tit + ' aria-label="' + (k === 'tipo' ? 'Tipo de cable' : 'Diseño del cable') + '">' + h + '</select></td>';
  }
  // «Otro (escribir)…»: la lista se cambia por una casilla de texto con el valor anterior
  function aTexto(sel, v) {
    var i = document.createElement('input'); i.dataset.k = sel.dataset.k; i.value = v || ''; i.placeholder = 'Escribe el cable'; if (sel.classList.contains('enlazado')) i.className = 'enlazado';
    sel.replaceWith(i); i.focus(); i.select(); return i;
  }

  // ── Cables estándar del proyecto ──
  var pop = null;
  function estilo() {
    if (document.getElementById('cs-estilo')) return; var st = document.createElement('style'); st.id = 'cs-estilo';
    st.textContent = 'table.io td select.cs-sel{width:100%;min-width:0;border:0;background:transparent;color:inherit;font:inherit;padding:5px 6px;border-radius:0}' +
      'table.io td select.cs-sel.cs-auto{color:var(--muted,#7A8794)}table.io td select.cs-sel.enlazado{color:#1F6FD1;font-weight:500}table.io td select.cs-sel.enlazado.cs-auto{color:#6E93C2;font-weight:400}' +
      'table.io td select.cs-sel option,table.io td select.cs-sel optgroup{color:var(--fg,#111);background:var(--panel,#fff);font-weight:400}' +
      '.cs-pop{position:fixed;z-index:85;top:72px;right:16px;width:min(470px,calc(100vw - 24px));max-height:calc(100vh - 96px);overflow:auto;background:var(--panel,#fff);color:var(--fg,#111);border:1px solid var(--line,#ccd);border-top:3px solid var(--accent,#FF8C32);border-radius:8px;box-shadow:0 16px 40px rgba(0,0,0,.4);padding:14px 16px;font:13px/1.45 var(--f-body,system-ui,sans-serif)}' +
      '.cs-pop header{display:flex;align-items:flex-start;gap:8px;margin-bottom:6px}.cs-pop h3{flex:1;margin:0;font:600 15px var(--f-disp,inherit)}.cs-pop .cs-x{border:0;background:transparent;color:inherit;font-size:15px;cursor:pointer;padding:2px 6px;border-radius:4px}' +
      '.cs-pop p{margin:0 0 10px;color:var(--muted,#667)}.cs-fila{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:4px 10px;align-items:center;margin-bottom:8px}.cs-fila label{font-weight:600}' +
      '.cs-fila select,.cs-fila input{width:100%;min-width:0}.cs-fila input{grid-column:2}.cs-pie{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px}.cs-chk{display:flex;gap:8px;align-items:flex-start;margin-top:10px;font-weight:400}.cs-chk input{flex:none;width:16px;height:16px;min-height:0;min-width:0;margin:2px 0 0;padding:0;appearance:auto;-webkit-appearance:checkbox}' +
      '@media print{.cs-pop{display:none!important}}';
    document.head.appendChild(st);
  }
  function propios(E) { // circuitos que tienen un cable escrito a mano, distinto del estándar
    var n = 0, visto = {};
    E.senales.forEach(function (s) { if (s.cableSpec) n++; if (s.cable2Spec) { var t = s.cable2 || s.jb; if (!visto[t]) { visto[t] = 1; n++; } } });
    (E.circ || []).forEach(function (x) { if (!x.manual && x.diseno) n++; });
    return n;
  }
  function cerrar() { if (pop) { pop.remove(); pop = null; } }
  function abrir() {
    var z = Z(); if (!z) return; estilo(); cerrar(); var E = z.E(), cfg = E.cfg, n = propios(E);
    pop = document.createElement('div'); pop.className = 'cs-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Cables estándar del proyecto');
    pop.innerHTML = '<header><h3>Cables estándar del proyecto</h3><button type="button" class="cs-x" data-cs="x" aria-label="Cerrar">✕</button></header>' +
      '<p>El cable que se elige aquí es el que llevan el listado de E/S, el listado de circuitos y los diagramas de lazo. Un circuito con cable propio conserva el suyo.</p>' +
      USOS.map(function (u) { var v = cfg[u.k] || u.def; return '<div class="cs-fila"><label for="cs-' + u.k + '">' + esc(u.l) + '</label><select id="cs-' + u.k + '" data-uso="' + u.k + '">' + opciones(u.g, v) + '</select></div>'; }).join('') +
      (n ? '<label class="cs-chk"><input type="checkbox" id="cs-todos"><span>Volver al estándar también ' + (n === 1 ? 'el circuito que tiene' : 'los ' + n + ' circuitos que tienen') + ' un cable propio</span></label>' : '') +
      '<div class="cs-pie"><button type="button" data-cs="x">Cancelar</button><button type="button" class="pri" data-cs="ok">Aplicar a los listados</button></div>';
    document.body.appendChild(pop);
    pop.addEventListener('change', function (e) { var s = e.target; if (s.tagName !== 'SELECT' || s.value !== '__otro') return; var f = s.closest('.cs-fila'), i = document.createElement('input'); i.dataset.uso = s.dataset.uso; i.id = s.id; i.value = cfg[s.dataset.uso] || ''; i.placeholder = 'Escribe el cable estándar'; s.remove(); f.appendChild(i); i.focus(); i.select(); });
    pop.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cs]'); if (!b) return; if (b.dataset.cs === 'x') { cerrar(); return; }
      [].forEach.call(pop.querySelectorAll('[data-uso]'), function (c) { var v = String(c.value || '').trim(); if (v && v !== '__otro') cfg[c.dataset.uso] = v; });
      var t = pop.querySelector('#cs-todos');
      if (t && t.checked) { E.senales.forEach(function (s) { delete s.cableSpec; delete s.cable2Spec; }); (E.circ || []).forEach(function (x) { if (!x.manual) { delete x.diseno; delete x.tipo; } }); }
      z.guardar(); cerrar();
      try { window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (err) {}   // vuelve a pintar el listado que está en pantalla
      var av = document.getElementById('estado'); if (av) av.textContent = 'Cables estándar aplicados a los listados y a los diagramas de lazo.';
    });
  }

  // Botón en la barra de cada listado y lista de sugerencias para la tabla de señales del lazo
  function montar() {
    estilo();
    ['v-io', 'v-inst', 'v-circ'].forEach(function (id) {
      var sec = document.getElementById(id), h = sec && sec.querySelector('.herr'); if (!h || h.querySelector('.bCables')) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'bCables'; b.textContent = 'Cables estándar…'; b.title = 'Elegir el cable estándar del proyecto para señales, troncales y alimentación';
      var ref = h.querySelector('.bVista') || h.querySelector('.esp'); if (ref) h.insertBefore(b, ref); else h.appendChild(b);
    });
    if (!document.getElementById('csDisenos')) { var dl = document.createElement('datalist'); dl.id = 'csDisenos'; dl.innerHTML = ['par', 'tri', 'mc'].map(function (id) { return grupo(id).op.map(function (o) { return '<option value="' + esc(o) + '">'; }).join(''); }).join(''); document.body.appendChild(dl); }
  }
  document.addEventListener('click', function (e) { var t = e.target; if (t && t.closest && t.closest('.bCables')) { e.preventDefault(); abrir(); } else if (pop && t && !pop.contains(t) && document.body.contains(t)) cerrar(); });
  document.addEventListener('keydown', function (e) { if (pop && e.key === 'Escape') cerrar(); });
  window.RECables = { GRUPOS: GRUPOS, TIPOS: TIPOS, USOS: USOS, celda: celda, aTexto: aTexto, tipoDe: tipoDe, abrir: abrir, cerrar: cerrar, norm: norm };
  montar();
})();
