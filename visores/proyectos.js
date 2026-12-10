/* Proyectos · ReyEngi
 *
 * Guarda varios proyectos en el navegador. Cada proyecto tiene sus datos generales (cliente,
 * códigos, condiciones de sitio, alimentación, garantías, responsables...) y su propio espacio
 * para las hojas de datos y las especificaciones técnicas. Las hojas de datos (DAS) y las
 * especificaciones técnicas (ET) usan siempre el proyecto activo.
 *
 * Un proyecto se puede exportar a .json e importar en otro equipo.
 */
(function () {
  'use strict';

  var K = 'reyengi-proy-v1:';
  var VIEJO = 'reyengi-hd-v1:';   // versión anterior de las hojas de datos (un solo proyecto)

  // Campos del proyecto, agrupados para el formulario. t: tipo (texto, area, trio, tabla)
  var GRUPOS = [
    { g: 'Identificación', campos: [
      { k: 'nombre', l: 'Nombre corto (para elegirlo en la lista)' },
      { k: 'proyecto', l: 'Título del proyecto', ancho: 1 },
      { k: 'cliente', l: 'Cliente / mandante' },
      { k: 'contratista', l: 'Empresa de ingeniería' },
      { k: 'ubicacion', l: 'Ubicación' },
      { k: 'idCliente', l: 'ID / contrato del cliente' },
      { k: 'numero', l: 'N° de proyecto' },
      { k: 'fase', l: 'Fase de ingeniería' },
      { k: 'prefijo', l: 'Prefijo hojas de datos (DAS)' },
      { k: 'prefijoEt', l: 'Prefijo especificaciones (ET)' },
      { k: 'rev', l: 'Revisión vigente' },
      { k: 'intro', l: 'Introducción del proyecto (párrafo para las ET)', t: 'area', ancho: 1 }
    ] },
    { g: 'Responsables y endosos', campos: [
      { k: 'por', l: 'Elaboró (iniciales)' }, { k: 'porFecha', l: 'Fecha' },
      { k: 'reviso', l: 'Revisó (iniciales)' }, { k: 'revisoFecha', l: 'Fecha' },
      { k: 'aprobo', l: 'Aprobó (iniciales)' }, { k: 'aproboFecha', l: 'Fecha' },
      { k: 'revisoCliente', l: 'Revisó por el cliente' }, { k: 'aproboCliente', l: 'Aprobó por el cliente' }
    ] },
    { g: 'Condiciones de sitio', campos: [
      { k: 'lugar', l: 'Lugar de instalación' },
      { k: 'ambiente', l: 'Tipo de ambiente' },
      { k: 't', l: 'Temperatura ambiente °C (mín / nor / máx)', t: 'trio', ks: ['tMin', 'tNor', 'tMax'] },
      { k: 'hr', l: 'Humedad relativa % (mín / nor / máx)', t: 'trio', ks: ['hrMin', 'hrNor', 'hrMax'] },
      { k: 'altura', l: 'Altura geográfica (m.s.n.m.)' },
      { k: 'patm', l: 'Presión barométrica (kPa abs)', t: 'calc' },
      { k: 'sismo', l: 'Zona sísmica' },
      { k: 'area', l: 'Clasificación de área' },
      { k: 'precipProm', l: 'Precipitación promedio anual (mm)' },
      { k: 'precip24', l: 'Precipitación máxima 24 h (mm)' },
      { k: 'nieve', l: 'Carga de nieve (kg/m²)' },
      { k: 'viento', l: 'Viento de diseño' },
      { k: 'clima', l: 'Clima' },
      { k: 'areas', l: 'Áreas con altitud propia (una por línea: Área ; altitud)', t: 'area', ancho: 1 }
    ] },
    { g: 'Criterios eléctricos y de control', campos: [
      { k: 'alim4h', l: 'Alimentación transmisores 4 hilos' },
      { k: 'alim2h', l: 'Alimentación transmisores 2 hilos' },
      { k: 'alimMotor', l: 'Alimentación de actuadores eléctricos' },
      { k: 'tensionControl', l: 'Tensión de control (interruptores)' },
      { k: 'senal', l: 'Señal analógica estándar' },
      { k: 'bus', l: 'Red de campo (si aplica)' },
      { k: 'contactos', l: 'Contactos de interruptores' },
      { k: 'proteccion', l: 'Grado de protección exterior' },
      { k: 'protCorrosivo', l: 'Grado de protección en zonas corrosivas' },
      { k: 'placa', l: 'Placa de identificación' }
    ] },
    { g: 'Condiciones comerciales', campos: [
      { k: 'garantiaPem', l: 'Garantía desde puesta en marcha (meses)' },
      { k: 'garantiaRec', l: 'Garantía desde recepción (meses)' },
      { k: 'repuestosAnios', l: 'Repuestos valorizados para (años de operación)' },
      { k: 'obsolescencia', l: 'No obsolescencia (años)' },
      { k: 'capacitacion', l: 'Capacitación: n° de personas (vacío = no incluir)' },
      { k: 'aviso', l: 'Aviso previo a pruebas en fábrica (días hábiles)' }
    ] },
    { g: 'Referencias del proyecto', campos: [
      { k: 'refs', l: 'Documentos de referencia (uno por línea: código ; rev ; nombre)', t: 'area', ancho: 1 }
    ] }
  ];

  var DEFECTO = {
    nombre: 'Proyecto tipo',
    proyecto: 'INSTRUMENTACIÓN TIPO · PLANTA DE PROCESO',
    cliente: 'REYENGI · AUTOMATIZACIÓN Y CONTROL INDUSTRIAL',
    contratista: 'REYENGI',
    ubicacion: 'CHILE',
    idCliente: '',
    numero: 'RE-001',
    fase: 'Ingeniería de detalles',
    prefijo: 'RE-001-IN-DAS-',
    prefijoEt: 'RE-001-IN-ETE-',
    rev: 'A',
    intro: 'El proyecto corresponde a una planta de proceso con etapas de alimentación, tratamiento, espesamiento y disposición, y sistemas de agua fresca y recuperada.',
    por: 'AA', porFecha: '', reviso: '', revisoFecha: '', aprobo: '', aproboFecha: '',
    revisoCliente: '', aproboCliente: '',
    lugar: 'Exterior',
    ambiente: 'Seco y polvoriento',
    tMin: '-5', tNor: '12', tMax: '30',
    hrMin: '10', hrNor: '40', hrMax: '90',
    altura: '2.800',
    sismo: 'Zona 3 NCh 2369 Of. 2003',
    area: 'No clasificada',
    precipProm: '', precip24: '', nieve: '', viento: '', clima: '',
    areas: '',
    alim4h: '120 VAC, 50 Hz ± 10 %',
    alim2h: '24 VDC desde el lazo de corriente',
    alimMotor: '380 VAC, trifásico, 50 Hz',
    tensionControl: '120 VAC, 50 Hz ± 10 %',
    senal: '4-20 mA con protocolo HART',
    bus: '',
    contactos: 'SPDT/DPDT, 5 A @ 120 VAC',
    proteccion: 'NEMA 4X',
    protCorrosivo: 'NEMA 4X',
    placa: 'Placa de acero inoxidable 316 con el TAG grabado',
    garantiaPem: '12', garantiaRec: '24',
    repuestosAnios: '2',
    obsolescencia: '10',
    capacitacion: '5',
    aviso: '10',
    refs: ''
  };

  // ── Almacenamiento ───────────────────────────────────────────────────────────
  function get(k, def) { try { var v = localStorage.getItem(K + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function set(k, v) { try { localStorage.setItem(K + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function del(k) { try { localStorage.removeItem(K + k); } catch (e) {} }
  function claves(prefijo) {
    var out = [];
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(prefijo) === 0) out.push(k); } } catch (e) {}
    return out;
  }
  function nuevoId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // Migra los datos de la versión anterior (un solo proyecto en las hojas de datos)
  function iniciar() {
    var lista = get('lista', null);
    if (lista && lista.length) return lista;
    var id = 'tipo';
    var viejo = null;
    try { viejo = JSON.parse(localStorage.getItem(VIEJO + 'proyecto') || 'null'); } catch (e) {}
    set('datos:' + id, Object.assign({}, DEFECTO, viejo || {}));
    claves(VIEJO + 'hoja:').forEach(function (k) {
      try { localStorage.setItem(K + 'p:' + id + ':' + k.slice(VIEJO.length), localStorage.getItem(k)); } catch (e) {}
    });
    lista = [{ id: id }];
    set('lista', lista); set('activo', id);
    return lista;
  }

  function lista() {
    return iniciar().map(function (p) { var d = datos(p.id); return { id: p.id, nombre: d.nombre || d.proyecto || p.id, numero: d.numero || '' }; });
  }
  function activoId() {
    var l = iniciar(), a = get('activo', null);
    if (!l.some(function (p) { return p.id === a; })) { a = l[0].id; set('activo', a); }
    return a;
  }
  // Proyecto de referencia guardado con el nombre anterior: se actualiza a «Planta de proceso»
  var VIEJOS = { 'INSTRUMENTACIÓN TIPO · PLANTA CONCENTRADORA': 'proyecto', 'El proyecto corresponde a una planta concentradora de cobre ubicada en la zona centro-norte de Chile, con etapas de chancado, molienda, flotación, espesamiento de concentrado y relaves, y sistemas de agua fresca y recuperada.': 'intro' };
  function datos(id) {
    var d = Object.assign({}, DEFECTO, get('datos:' + (id || activoId()), {}));
    ['proyecto', 'intro'].forEach(function (k) { if (VIEJOS[d[k]] === k) d[k] = DEFECTO[k]; });
    return d;
  }
  function activo() { var d = datos(activoId()); d.id = activoId(); return d; }
  function guardar(id, v) { set('datos:' + id, Object.assign({}, DEFECTO, v)); }
  function seleccionar(id) { set('activo', id); }
  function crear(nombre, copiarDe) {
    var l = iniciar(), id = nuevoId();
    var base = copiarDe ? datos(copiarDe) : Object.assign({}, DEFECTO);
    base.nombre = nombre || 'Proyecto nuevo';
    set('datos:' + id, base);
    if (copiarDe) {
      claves(K + 'p:' + copiarDe + ':').forEach(function (k) {
        try { localStorage.setItem(K + 'p:' + id + ':' + k.slice((K + 'p:' + copiarDe + ':').length), localStorage.getItem(k)); } catch (e) {}
      });
    }
    l.push({ id: id }); set('lista', l); set('activo', id);
    return id;
  }
  function eliminar(id) {
    var l = iniciar().filter(function (p) { return p.id !== id; });
    claves(K + 'p:' + id + ':').forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    del('datos:' + id);
    if (!l.length) { set('lista', []); iniciar(); return; }
    set('lista', l);
    if (get('activo') === id) set('activo', l[0].id);
  }

  // Datos de cada proyecto para los módulos (hojas de datos, ET)
  function leer(sub, def) { return get('p:' + activoId() + ':' + sub, def); }
  function escribir(sub, v) {
    if (sub === 'lazos') { try { registrarCambios(get('p:' + activoId() + ':lazos', null), v); } catch (e) {} }
    return set('p:' + activoId() + ':' + sub, v);
  }

  // ── Propagación de cambios ──────────────────────────────────────────────────
  // Cada vez que se guardan las señales del proyecto se compara con lo guardado antes. Cada campo que cambia
  // queda en el registro «cambios» con los entregables que dependen de él, pendiente hasta que alguien lo revise.
  // Mientras se escribe, los cambios seguidos del mismo campo se juntan en una sola línea (se conserva el valor original).
  var AFECTA = {
    tag: ['inst', 'es', 'lazo', 'circ', 'hd', 'mat'], tipo: ['inst', 'es', 'lazo'], hilos: ['es', 'lazo', 'circ', 'mat'], sensor: ['inst', 'es', 'lazo', 'hd'],
    senal: ['inst', 'es', 'lazo', 'hd'], rango: ['inst', 'lazo', 'hd'], desc: ['inst', 'es', 'lazo'], servicio: ['inst', 'es', 'lazo', 'hd'],
    marca: ['inst', 'hd'], modeloInst: ['inst', 'hd'], mod: ['es', 'lazo'], canal: ['es', 'lazo'], lazo: ['es', 'lazo'], hmi: ['lazo'],
    jb: ['lazo', 'circ', 'mat'], par: ['lazo', 'circ'], cable: ['lazo', 'circ', 'mat'], cableSpec: ['lazo', 'circ', 'mat'],
    cable2: ['lazo', 'circ', 'mat'], cable2Spec: ['lazo', 'circ', 'mat'], alimTab: ['lazo', 'circ']
  };
  var ENTREGABLE = { inst: 'Listado de instrumentos', es: 'Listado de E/S', lazo: 'Diagrama de lazo', circ: 'Listado de circuitos', mat: 'Listado de materiales', hd: 'Hoja de datos' };
  function txt(x) { return x == null ? '' : String(x); }
  function registrarCambios(antes, despues) {
    if (!antes || !despues) return;          // la primera vez (proyecto nuevo o ejemplo) no hay contra qué comparar
    var A = {}, B = {}, nuevos = [];
    (antes.senales || []).forEach(function (s) { if (s.id) A[s.id] = s; });
    (despues.senales || []).forEach(function (s) { if (s.id) B[s.id] = s; });
    Object.keys(B).forEach(function (id) {
      var b = B[id], a = A[id];
      if (!a) { if (b.tag) nuevos.push({ sid: id, tag: b.tag, campo: '+', antes: '', despues: 'agregado' }); return; }
      Object.keys(AFECTA).forEach(function (k) { if (txt(a[k]) !== txt(b[k]) && (a.tag || b.tag)) nuevos.push({ sid: id, tag: b.tag || a.tag, campo: k, antes: txt(a[k]), despues: txt(b[k]) }); });
    });
    Object.keys(A).forEach(function (id) { if (!B[id] && A[id].tag) nuevos.push({ sid: id, tag: A[id].tag, campo: '-', antes: 'existente', despues: 'eliminado' }); });
    if (!nuevos.length) return;
    var R = get('p:' + activoId() + ':cambios', []) || [], ahora = Date.now();
    nuevos.forEach(function (n, j) {
      var ya = null;
      for (var i = R.length - 1; i >= 0 && i >= R.length - 60; i--) { var r = R[i]; if (!r.rev && r.sid === n.sid && r.campo === n.campo) { ya = r; break; } }
      if (ya) { ya.despues = n.despues; ya.tag = n.tag; ya.t = ahora; return; }
      n.id = 'c' + ahora.toString(36) + j.toString(36) + Math.random().toString(36).slice(2, 5); n.t = ahora; n.afecta = n.campo === '+' || n.campo === '-' ? AFECTA.tag : AFECTA[n.campo]; R.push(n);
    });
    R = R.filter(function (r) { return r.rev || r.campo === '+' || r.campo === '-' || r.antes !== r.despues; });   // si volvió al valor original, no hay cambio
    if (R.length > 600) R = R.slice(R.length - 600);
    set('p:' + activoId() + ':cambios', R);
  }
  function cambios() { return get('p:' + activoId() + ':cambios', []) || []; }
  function revisarCambios(ids) {   // ids de los cambios revisados; sin lista, todos los pendientes
    var R = cambios(), hoyTs = Date.now();
    R.forEach(function (r) { if (!r.rev && (!ids || ids.indexOf(r.id) >= 0)) r.rev = hoyTs; });
    set('p:' + activoId() + ':cambios', R);
  }
  function borrar(sub) { del('p:' + activoId() + ':' + sub); }

  function exportar(id) {
    var pref = K + 'p:' + id + ':', extra = {};
    claves(pref).forEach(function (k) { try { extra[k.slice(pref.length)] = JSON.parse(localStorage.getItem(k)); } catch (e) {} });
    return JSON.stringify({ formato: 'reyengi-proyecto', version: 1, exportado: new Date().toISOString(), datos: datos(id), modulos: extra }, null, 1);
  }
  function importar(texto) {
    var j = JSON.parse(texto);
    if (!j || j.formato !== 'reyengi-proyecto' || !j.datos) throw new Error('El archivo no es un proyecto de ReyEngi.');
    var id = nuevoId(), l = iniciar();
    set('datos:' + id, Object.assign({}, DEFECTO, j.datos));
    Object.keys(j.modulos || {}).forEach(function (k) { set('p:' + id + ':' + k, j.modulos[k]); });
    l.push({ id: id }); set('lista', l); set('activo', id);
    return id;
  }

  // Utilidades compartidas
  function numCL(s) { return parseFloat(String(s).replace(/\./g, '').replace(',', '.')); }
  function presionBarometrica(altura) {
    var h = numCL(altura);
    if (!isFinite(h)) return '';
    return (101.325 * Math.pow(1 - 2.25577e-5 * h, 5.25588)).toFixed(1).replace('.', ',');
  }
  function filasTexto(s, n) {
    return String(s || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean)
      .map(function (l) { var c = l.split(/\s*;\s*/); while (c.length < n) c.push(''); return c.slice(0, n); });
  }
  function hoy() {
    var d = new Date();
    return ('0' + d.getDate()).slice(-2) + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + d.getFullYear();
  }

  // ── Formato de los documentos ───────────────────────────────────────────────
  // Todos los documentos (hojas de datos, especificaciones, listados, requisiciones) usan papel blanco y letra negra,
  // en pantalla y en Word y Excel, sin depender del tema claro u oscuro de la suite. Encabezados en gris claro.
  window.RE_FORMATO = { tinta: '000000', borde: '000000', cab: 'E6E6E6', sub: 'F2F2F2' };

  // ── Logo de los documentos ──────────────────────────────────────────────────
  // Por defecto, el de ReyEngi. Se puede cargar uno propio (queda en la lista de logos precargados de este equipo)
  // y elegirlo por proyecto; el elegido se guarda dentro del proyecto, así viaja al exportarlo.
  var AQUI_JS = (document.currentScript && document.currentScript.src) || '', LOGO_DEF = '../../img/logo-reyengi.png';
  try { if (AQUI_JS) LOGO_DEF = new URL('../img/logo-reyengi.png', AQUI_JS).href; } catch (e) {}
  var K_LOGOS = 'reyengi-logos', MARCA_DEF = 'ReyEngi · Automatización y Control Industrial';
  function logos() { try { var l = JSON.parse(localStorage.getItem(K_LOGOS) || '[]'); return Array.isArray(l) ? l.filter(function (x) { return x && x.d; }) : []; } catch (e) { return []; } }
  function ponerLogos(l) { try { localStorage.setItem(K_LOGOS, JSON.stringify(l)); return true; } catch (e) { return false; } }
  function logoActual(k) { var l = leer(k || 'logo', null); return l && typeof l.d === 'string' && l.d.indexOf('data:image/') === 0 ? l : null; }
  function logoUrl(def) { var l = logoActual(); return l ? l.d : (def || LOGO_DEF); }
  function logoAlt() { var l = logoActual(); return l ? (l.n || 'Logo') : 'ReyEngi'; }
  // Texto que acompaña al logo: con logo propio, la empresa de ingeniería del proyecto; con el de ReyEngi, su lema
  function logoMarca(def) { if (!logoActual()) return def || MARCA_DEF; var d = activo(); return d.contratista || ''; }
  // Encaja una imagen de w × h en una caja de maxW × maxH sin deformarla
  function logoCaja(w, h, maxW, maxH) { if (!(w > 0 && h > 0)) return [maxW, maxH]; var k = Math.min(maxW / w, maxH / h); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; }
  function logoUsar(l, k) { k = k || 'logo'; if (l && l.d) return escribir(k, { n: l.n || 'Logo', d: l.d }); borrar(k); return true; }
  // Cualquier imagen se pasa a PNG de tamaño moderado: Word y Excel la incrustan tal cual
  function logoLeer(file) {
    return new Promise(function (ok, no) {
      if (!file || !/^image\//.test(file.type)) { no(new Error('El archivo no es una imagen.')); return; }
      var fr = new FileReader();
      fr.onerror = function () { no(new Error('No se pudo leer el archivo.')); };
      fr.onload = function () {
        var im = new Image();
        im.onerror = function () { no(new Error('La imagen no se pudo abrir.')); };
        im.onload = function () {
          var w = im.naturalWidth || 600, h = im.naturalHeight || 200, tope = 800, d = '';
          for (var i = 0; i < 4; i++) {
            var k = Math.min(1, tope / w, tope * 0.45 / h), c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            d = c.toDataURL('image/png'); if (d.length < 420000) break; tope = Math.round(tope * 0.7);
          }
          ok({ n: String(file.name || 'Logo').replace(/\.[a-z0-9]+$/i, '').slice(0, 40), d: d });
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function escL(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function logoEstilo() {
    if (document.getElementById('relg-estilo')) return; var st = document.createElement('style'); st.id = 'relg-estilo';
    st.textContent = '[data-re-logo]{cursor:pointer}[data-re-logo]:hover{outline:2px dashed #EF5A05;outline-offset:2px}' +
      '.relg{position:fixed;inset:0;z-index:2000;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.6);font:14px/1.4 "Segoe UI",system-ui,sans-serif}' +
      '.relg-caja{width:min(640px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#FFFFFF;color:#1A1A1A;border-radius:8px;border-top:4px solid #EF5A05;box-shadow:0 20px 60px rgba(0,0,0,.5);padding:16px 18px;color-scheme:light}' +
      '.relg-caja header{display:flex;align-items:center;gap:8px;margin-bottom:6px}.relg-caja h2{flex:1;margin:0;font:600 17px "Segoe UI",system-ui,sans-serif;color:#1A1A1A}' +
      '.relg-caja p{margin:0 0 12px;color:#444;font-size:13px}.relg-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}' +
      '.relg-op{position:relative;display:flex;flex-direction:column;gap:6px;align-items:stretch;border:1.5px solid #C8C8C8;border-radius:8px;background:#FFFFFF;padding:8px;cursor:pointer;color:#1A1A1A;font:600 12.5px "Segoe UI",system-ui,sans-serif;text-align:center;min-height:0}' +
      '.relg-op:hover{border-color:#EF5A05}.relg-op[aria-pressed="true"]{border-color:#EF5A05;box-shadow:0 0 0 2px #EF5A05}' +
      '.relg-op .relg-im{height:64px;display:grid;place-items:center;background:#FFFFFF;border:1px solid #E6E6E6;border-radius:4px;padding:6px}.relg-op img{max-width:100%;max-height:50px;display:block}' +
      '.relg-q{position:absolute;right:4px;top:4px;width:22px;height:22px;border-radius:11px;border:1px solid #C8C8C8;background:#FFFFFF;color:#444;font:600 12px/20px system-ui;text-align:center;cursor:pointer;padding:0;min-height:0}.relg-q:hover{border-color:#B3261E;color:#B3261E}' +
      '.relg-pie{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}.relg-b{border:1.5px solid #C8C8C8;border-radius:6px;background:#FFFFFF;color:#1A1A1A;font:600 13px "Segoe UI",system-ui,sans-serif;padding:7px 14px;cursor:pointer;min-height:0}' +
      '.relg-b.pri{background:#EF5A05;border-color:#EF5A05;color:#FFFFFF}.relg-b:hover{filter:brightness(.96)}.relg-nota{color:#555;font-size:12px;flex:1 1 200px}.relg-x{border:0;background:transparent;font-size:16px;cursor:pointer;color:#1A1A1A;padding:2px 8px;min-height:0}' +
      '@media print{.relg{display:none!important}[data-re-logo]:hover{outline:0}}';
    document.head.appendChild(st);
  }
  // o = { clave: 'logo' | 'logo2', alElegir: función } · sin alElegir, la página se recarga para que todo tome el logo nuevo
  function logoElegir(o) {
    o = o && o.clave ? o : {}; var K2 = o.clave === 'logo2';
    logoEstilo(); var v = document.querySelector('.relg.relg-lg'); if (v) v.remove();
    v = document.createElement('div'); v.className = 'relg relg-lg'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', K2 ? 'Logo del cliente' : 'Logo de los documentos');
    function pintar(aviso) {
      var act = logoActual(o.clave), L = logos(), enLista = act && L.some(function (x) { return x.d === act.d; });
      var op = function (i, n, d, on, quitar) { return '<div class="relg-op" role="button" tabindex="0" data-i="' + i + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="relg-im">' + (d ? '<img src="' + escL(d) + '" alt="">' : '<span style="color:#777;font-weight:400">—</span>') + '</span><span>' + escL(n) + '</span>' + (quitar ? '<button type="button" class="relg-q" data-q="' + i + '" title="Quitar de la lista de logos precargados" aria-label="Quitar ' + escL(n) + ' de la lista">✕</button>' : '') + '</div>'; };
      v.innerHTML = '<div class="relg-caja"><header><h2>' + (K2 ? 'Logo del cliente' : 'Logo de los documentos') + '</h2><button type="button" class="relg-x" data-x aria-label="Cerrar">✕</button></header>' +
        '<p>' + (K2 ? 'Va a la derecha de la viñeta de los planos del proyecto «' + escL(activo().nombre || '') + '» cuando la viñeta es de dos logos.' : 'Aparece en las hojas de datos, especificaciones, listados, requisiciones y en la viñeta de los planos del proyecto «' + escL(activo().nombre || '') + '», en pantalla, al imprimir y en los archivos Word y Excel.') + '</p>' +
        '<div class="relg-lista">' + (K2 ? op('def', 'Sin logo del cliente', '', !act, false) : op('def', 'ReyEngi (predeterminado)', LOGO_DEF, !act, false)) + (act && !enLista ? op('pro', act.n || 'Logo del proyecto', act.d, true, false) : '') +
        L.map(function (x, i) { return op(i, x.n || 'Logo ' + (i + 1), x.d, !!act && act.d === x.d, true); }).join('') + '</div>' +
        '<div class="relg-pie"><button type="button" class="relg-b pri" data-c>Cargar logo…</button><input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp,image/gif" hidden>' +
        '<span class="relg-nota">' + escL(aviso || 'PNG, JPG o SVG. Los logos cargados quedan precargados en este equipo para elegirlos en cualquier proyecto.') + '</span></div></div>';
    }
    function elegido(l) { if (!logoUsar(l, o.clave)) { pintar('No hubo espacio para guardar el logo en este proyecto.'); return; } v.remove(); if (o.alElegir) o.alElegir(l); else location.reload(); }
    pintar();
    v.addEventListener('click', function (e) {
      var t = e.target;
      if (t === v || t.closest('[data-x]')) { v.remove(); return; }
      var q = t.closest('[data-q]'); if (q) { var L = logos(); L.splice(+q.dataset.q, 1); ponerLogos(L); pintar(); return; }
      if (t.closest('[data-c]')) { v.querySelector('input[type=file]').click(); return; }
      var o = t.closest('.relg-op'); if (!o) return;
      if (o.dataset.i === 'def') elegido(null); else if (o.dataset.i === 'pro') v.remove(); else elegido(logos()[+o.dataset.i]);
    });
    v.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); v.remove(); } else if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('relg-op')) { e.preventDefault(); e.target.click(); } });
    v.addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      logoLeer(f).then(function (l) {
        var L = logos().filter(function (x) { return x.d !== l.d; }); L.push(l); if (L.length > 12) L = L.slice(-12);
        if (!ponerLogos(L)) { pintar('No hubo espacio para guardar el logo en este equipo.'); return; }
        elegido(l);
      }).catch(function (err) { pintar(err.message); });
    });
    document.body.appendChild(v); var b = v.querySelector('[data-c]'); if (b) b.focus();
  }
  // Clic sobre el logo de un documento o sobre la viñeta de un plano: se abre su ventana (no al terminar de arrastrar el plano)
  var pdXY = null; document.addEventListener('pointerdown', function (e) { pdXY = [e.clientX, e.clientY]; }, true);
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest || t.closest('.relg')) return;
    if (e.detail && pdXY && Math.abs(e.clientX - pdXY[0]) + Math.abs(e.clientY - pdXY[1]) > 6) return;   // con teclado (detail 0) siempre abre
    if (t.closest('[data-re-vineta]')) { e.preventDefault(); vinEditar(); } else if (t.closest('[data-re-logo]')) { e.preventDefault(); logoElegir(); }
  });
  if (document.head) logoEstilo(); else document.addEventListener('DOMContentLoaded', logoEstilo);
  window.RELogo = { url: function (def) { return logoUrl(def); }, alt: logoAlt, marca: logoMarca, caja: logoCaja, actual: function (k) { return logoActual(k); }, lista: logos, usar: logoUsar, elegir: logoElegir, DEF: LOGO_DEF, MARCA: MARCA_DEF,
    // atributos para la imagen del logo en un documento en pantalla: al hacer clic se elige otro
    attr: function () { return ' data-re-logo title="Cambiar el logo de los documentos" alt="' + escL(logoAlt()) + '"'; } };

  // ── Viñeta de los planos ────────────────────────────────────────────────────
  // Un solo tipo de viñeta por proyecto para todos los planos (lazos, bloques, unilineales, canalizaciones,
  // arquitectura y detalles de montaje). Los datos salen del proyecto; aquí se guardan el tipo, la escala y los rótulos de las firmas.
  var VIN_TIPOS = [
    ['logo', 'Con logo de la empresa', 'Logo a la izquierda; cliente y proyecto a su lado.'],
    ['doble', 'Dos logos: empresa y cliente', 'Logo de la empresa a la izquierda y del cliente a la derecha.'],
    ['neutra', 'Neutra, sin logo', 'Casillas de cliente, ingeniería y proyecto, para emitir con el formato del mandante.']
  ];
  function vinCfg() { var v = leer('vineta', null); return v && typeof v === 'object' ? v : {}; }
  function vinDatos(sobre) {
    var c = Object.assign({}, vinCfg(), sobre || {}), d = activo(), l1 = logoActual(), l2 = logoActual('logo2');
    var elegido = VIN_TIPOS.some(function (t) { return t[0] === c.tipo; }) ? c.tipo : 'logo';
    return {
      elegido: elegido, tipo: elegido === 'doble' && !l2 ? 'logo' : elegido,   // dos logos sin logo del cliente se dibuja como la de un logo
      logo: logoUrl(), logoAlt: l1 ? (d.contratista || l1.n || 'Logo') : 'ReyEngi', logo2: l2 ? l2.d : '', logo2Alt: l2 ? (d.cliente || l2.n || '') : '',
      cliente: d.cliente || '', proyecto: d.proyecto || d.nombre || '', empresa: d.contratista || '', numero: d.numero || '', escala: c.escala || 'S/E',
      firmas: [[c.rot1 || 'ELABORÓ', d.por || '', d.porFecha || ''], [c.rot2 || 'REVISÓ', d.reviso || '', d.revisoFecha || ''], [c.rot3 || 'APROBÓ', d.aprobo || '', d.aproboFecha || '']]
    };
  }
  // Viñeta compacta en SVG (unidades del plano, normalmente mm) para las láminas que se arman como SVG.
  // o = { titulo, sub: [líneas], plano, rev, hoja, fecha, datos, fijo } · fijo: sin zona de clic (vista previa)
  function vinSvg(x, y, w, h, o) {
    o = o || {}; var V = o.datos || vinDatos(), k = h / 44, up = function (t) { return String(t == null ? '' : t).toUpperCase(); };
    var corta = function (t, ancho, fs) { t = String(t == null ? '' : t); var n = Math.max(3, Math.floor(ancho / (fs * 0.56))); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
    var T = function (px, py, t, fs, op) { op = op || {}; return t === '' || t == null ? '' : '<text x="' + px.toFixed(2) + '" y="' + py.toFixed(2) + '" font-size="' + fs.toFixed(2) + '"' + (op.a ? ' text-anchor="' + op.a + '"' : '') + (op.b ? ' font-weight="700"' : '') + ' fill="#000">' + escL(t) + '</text>'; };
    var Ln = function (x1, y1, x2, y2) { return '<line x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '" stroke="#000" stroke-width="' + (0.3 * k).toFixed(2) + '"/>'; };
    var Im = function (px, py, pw, ph, href) { return '<image x="' + px.toFixed(2) + '" y="' + py.toFixed(2) + '" width="' + pw.toFixed(2) + '" height="' + ph.toFixed(2) + '" href="' + escL(href) + '" preserveAspectRatio="xMidYMid meet"/>'; };
    var yA = y + h * 0.27, yB = y + h * 0.57, yC = y + h * 0.77, hA = yA - y;
    var s = '<g font-family="Arial, Helvetica, sans-serif"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff" stroke="#000" stroke-width="' + (0.5 * k).toFixed(2) + '"/>' + Ln(x, yA, x + w, yA) + Ln(x, yB, x + w, yB) + Ln(x, yC, x + w, yC);
    // Encabezado según el tipo
    if (V.tipo === 'neutra') {
      var cs = V.empresa ? [['CLIENTE', V.cliente, 0.33], ['INGENIERÍA', V.empresa, 0.27], ['PROYECTO', (V.numero ? V.numero + ' · ' : '') + V.proyecto, 0.40]] : [['CLIENTE', V.cliente, 0.40], ['PROYECTO', (V.numero ? V.numero + ' · ' : '') + V.proyecto, 0.60]], cx = x;
      cs.forEach(function (c, i) { var cw = w * c[2]; if (i) s += Ln(cx, y, cx, yA); s += T(cx + 1.6 * k, y + 3.6 * k, c[0], 1.8 * k) + T(cx + 1.6 * k, y + 8.8 * k, corta(up(c[1]) || '—', cw - 3 * k, 2.5 * k), 2.5 * k, { b: 1 }); cx += cw; });
    } else {
      var lw = w * 0.26, rw = V.tipo === 'doble' ? w * 0.22 : 0, mx = x + lw + (w - lw - rw) / 2, mw = w - lw - rw - 3 * k;
      s += Ln(x + lw, y, x + lw, yA) + Im(x + 1.5 * k, y + 1.2 * k, lw - 3 * k, hA - 2.4 * k, V.logo);
      if (rw) s += Ln(x + w - rw, y, x + w - rw, yA) + Im(x + w - rw + 1.5 * k, y + 1.2 * k, rw - 3 * k, hA - 2.4 * k, V.logo2);
      s += T(mx, y + 5.2 * k, corta(up(V.cliente), mw, 2.7 * k), 2.7 * k, { a: 'middle', b: 1 }) + T(mx, y + 9.4 * k, corta(up(V.proyecto), mw, 2.1 * k), 2.1 * k, { a: 'middle' });
    }
    // Título
    var subs = (o.sub || []).filter(Boolean).slice(0, 2), ty = (yA + yB) / 2 + (subs.length ? -1.2 - (subs.length - 1) * 1.4 : 1.2) * k;
    s += T(x + w / 2, ty, corta(up(o.titulo), w - 6 * k, 3.4 * k), 3.4 * k, { a: 'middle', b: 1 });
    subs.forEach(function (t, i) { s += T(x + w / 2, ty + (3.6 + i * 3) * k, corta(up(t), w - 6 * k, 2.2 * k), 2.2 * k, { a: 'middle' }); });
    // Firmas, fecha y escala
    var celdas = V.firmas.map(function (f) { return [f[0], f[1]]; }).concat([['FECHA', o.fecha || (V.firmas[0][2] || hoy())], ['ESCALA', V.escala]]), cw5 = w / 5;
    celdas.forEach(function (c, i) { var cx5 = x + cw5 * i; if (i) s += Ln(cx5, yB, cx5, yC); s += T(cx5 + 1.5 * k, yB + 3 * k, corta(up(c[0]), cw5 - 3 * k, 1.7 * k), 1.7 * k) + T(cx5 + 1.5 * k, yB + 7.2 * k, corta(up(c[1]) || '—', cw5 - 3 * k, 2.3 * k), 2.3 * k, { b: 1 }); });
    // N° de plano, hoja y revisión
    var x2 = x + w * 0.62, x3 = x + w * 0.82;
    s += Ln(x2, yC, x2, y + h) + Ln(x3, yC, x3, y + h) + T(x + 1.6 * k, yC + 3.2 * k, 'N° DE PLANO', 1.7 * k) + T(x + (x2 - x) / 2, yC + 8.2 * k, corta(up(o.plano) || '—', x2 - x - 4 * k, 3.4 * k), 3.4 * k, { a: 'middle', b: 1 }) +
      T(x2 + 1.6 * k, yC + 3.2 * k, 'HOJA', 1.7 * k) + T((x2 + x3) / 2, yC + 8.2 * k, up(o.hoja || '1 DE 1'), 2.6 * k, { a: 'middle', b: 1 }) +
      T(x3 + 1.6 * k, yC + 3.2 * k, 'REV.', 1.7 * k) + T((x3 + x + w) / 2, yC + 8.4 * k, up(o.rev), 3.6 * k, { a: 'middle', b: 1 });
    if (!o.fijo) s += vinZona(x, y, w, h);
    return s + '</g>';
  }
  // Zona de clic sobre una viñeta ya dibujada: abre la ventana para cambiarla
  function vinZona(x, y, w, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff" fill-opacity="0" data-re-vineta style="cursor:pointer"><title>Cambiar la viñeta de los planos (tipo, logo y datos)</title></rect>'; }
  function vinEstilo() {
    if (document.getElementById('revn-estilo')) return; logoEstilo(); var st = document.createElement('style'); st.id = 'revn-estilo';
    st.textContent = '.revn .relg-caja{width:min(860px,100%)}.revn h3{margin:14px 0 6px;font:600 12px "Segoe UI",system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em;color:#444}' +
      '.revn-tipos{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.revn-tipo{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:6px;border:1.5px solid #C8C8C8;border-radius:8px;background:#FFFFFF;padding:8px;cursor:pointer;text-align:left;color:#1A1A1A;font:13px "Segoe UI",system-ui,sans-serif;min-height:0}' +
      '.revn-tipo:hover{border-color:#EF5A05}.revn-tipo[aria-pressed="true"]{border-color:#EF5A05;box-shadow:0 0 0 2px #EF5A05}.revn-tipo svg{display:block;width:100%;height:auto;border:1px solid #E6E6E6;background:#fff}.revn-tipo b{font-weight:600}.revn-tipo small{color:#555;font-size:12px;line-height:1.35}' +
      '.revn-logos{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px}.revn-lg{display:flex;gap:10px;align-items:center;border:1px solid #C8C8C8;border-radius:8px;padding:8px}.revn-lg .relg-im{flex:0 0 120px;height:52px;display:grid;place-items:center;border:1px solid #E6E6E6;border-radius:4px;padding:4px;background:#fff}' +
      '.revn-lg img{max-width:100%;max-height:42px;display:block}.revn-lg span.t{flex:1;min-width:0;font-size:12.5px;color:#333}.revn-lg span.t b{display:block;color:#1A1A1A}' +
      '.revn-campos{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px 10px}.revn-campos label{display:flex;flex-direction:column;gap:3px;font-size:12px;color:#444}.revn-campos label.ancho{grid-column:1/-1}' +
      '.revn-campos input{min-height:32px;border:1px solid #9A9A9A;border-radius:4px;background:#FFFFFF;color:#000000;padding:5px 8px;font:13px "Segoe UI",system-ui,sans-serif}.revn-campos input:focus{outline:2px solid #EF5A05;outline-offset:0}' +
      '.revn-firmas{display:grid;grid-template-columns:minmax(110px,1fr) minmax(110px,1.2fr) minmax(100px,1fr);gap:6px 10px;align-items:end}';
    document.head.appendChild(st);
  }
  function vinEditar() {
    vinEstilo(); var v = document.querySelector('.relg.revn'); if (v) v.remove();
    var c = vinCfg(), d = activo(), id = d.id, tipo = vinDatos().elegido, cambioLogo = false;
    v = document.createElement('div'); v.className = 'relg revn'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Viñeta de los planos');
    var campo = function (k, l, val, cls, ph) { return '<label' + (cls ? ' class="' + cls + '"' : '') + '>' + escL(l) + '<input data-k="' + k + '" value="' + escL(val == null ? '' : val) + '"' + (ph ? ' placeholder="' + escL(ph) + '"' : '') + ' autocomplete="off"></label>'; };
    var muestra = function (t) { return '<svg viewBox="-1 -1 182 46" role="img" aria-label="Vista previa">' + vinSvg(0, 0, 180, 44, { titulo: 'Título del plano', sub: ['Descripción'], plano: 'IN-DL-0001', rev: d.rev || 'A', fijo: true, datos: vinDatos({ tipo: t }) }) + '</svg>'; };
    var tipos = function () { return VIN_TIPOS.map(function (t) { return '<button type="button" class="revn-tipo" data-t="' + t[0] + '" aria-pressed="' + (t[0] === tipo) + '">' + muestra(t[0]) + '<b>' + escL(t[1]) + '</b><small>' + escL(t[2]) + '</small></button>'; }).join(''); };
    var logosH = function () {
      var a = logoActual(), b = logoActual('logo2');
      return '<div class="revn-lg"><span class="relg-im"><img src="' + escL(logoUrl()) + '" alt=""></span><span class="t"><b>Logo de la empresa</b>' + escL(a ? a.n || 'Logo propio' : 'ReyEngi (predeterminado)') + '</span><button type="button" class="relg-b" data-lg="logo">Cambiar…</button></div>' +
        '<div class="revn-lg"><span class="relg-im">' + (b ? '<img src="' + escL(b.d) + '" alt="">' : '<span style="color:#777">—</span>') + '</span><span class="t"><b>Logo del cliente</b>' + escL(b ? b.n || 'Logo' : 'Sin logo · se usa en la viñeta de dos logos') + '</span><button type="button" class="relg-b" data-lg="logo2">Cambiar…</button></div>';
    };
    v.innerHTML = '<div class="relg-caja"><header><h2>Viñeta de los planos</h2><button type="button" class="relg-x" data-x aria-label="Cerrar">✕</button></header>' +
      '<p>Se aplica a todos los planos del proyecto «' + escL(d.nombre || '') + '»: diagramas de lazo, bloques, unilineales, canalizaciones, arquitectura y detalles de montaje.</p>' +
      '<h3>Tipo de viñeta</h3><div class="revn-tipos" id="revnTipos">' + tipos() + '</div>' +
      '<h3>Logos</h3><div class="revn-logos" id="revnLogos">' + logosH() + '</div>' +
      '<h3>Datos</h3><div class="revn-campos">' + campo('cliente', 'Cliente / mandante', d.cliente, 'ancho') + campo('proyecto', 'Título del proyecto', d.proyecto, 'ancho') +
      campo('contratista', 'Empresa de ingeniería', d.contratista) + campo('numero', 'N° de proyecto', d.numero) + campo('rev', 'Revisión vigente', d.rev) + campo('v:escala', 'Escala', c.escala, '', 'S/E') + '</div>' +
      '<h3>Firmas</h3><div class="revn-campos revn-firmas">' +
      [['rot1', 'ELABORÓ', 'por', 'porFecha'], ['rot2', 'REVISÓ', 'reviso', 'revisoFecha'], ['rot3', 'APROBÓ', 'aprobo', 'aproboFecha']].map(function (f, i) {
        return campo('v:' + f[0], i ? '' : 'Rótulo de la casilla', c[f[0]], '', f[1]) + campo(f[2], i ? '' : 'Nombre o iniciales', d[f[2]]) + campo(f[3], i ? '' : 'Fecha', d[f[3]]);
      }).join('') + '</div>' +
      '<div class="relg-pie"><button type="button" class="relg-b pri" data-ok>Guardar y aplicar</button><button type="button" class="relg-b" data-x>Cancelar</button><span class="relg-nota" id="revnNota">Los datos son los mismos del proyecto: lo que cambies aquí también cambia en Proyectos.</span></div></div>';
    [].forEach.call(v.querySelectorAll('.revn-firmas label'), function (l) { if (!l.firstChild || l.firstChild.nodeType !== 3) { var i = l.querySelector('input'); i.setAttribute('aria-label', i.dataset.k); } });
    function cerrar() { v.remove(); if (cambioLogo) location.reload(); }
    function aplicar() {
      var dd = activo(), cf = vinCfg(); cf.tipo = tipo;
      [].forEach.call(v.querySelectorAll('input[data-k]'), function (i) { var k = i.dataset.k, val = i.value.trim(); if (k.indexOf('v:') === 0) { if (val) cf[k.slice(2)] = k === 'v:escala' ? val : val.toUpperCase(); else delete cf[k.slice(2)]; } else dd[k] = val; });
      delete dd.id; guardar(id, dd);
      if (!escribir('vineta', cf)) { document.getElementById('revnNota').textContent = 'No hubo espacio para guardar la viñeta en este navegador.'; return; }
      v.remove(); location.reload();
    }
    v.addEventListener('click', function (e) {
      var t = e.target;
      if (t === v || t.closest('[data-x]')) { cerrar(); return; }
      if (t.closest('[data-ok]')) { aplicar(); return; }
      var b = t.closest('.revn-tipo'); if (b) { tipo = b.dataset.t; [].forEach.call(v.querySelectorAll('.revn-tipo'), function (x) { x.setAttribute('aria-pressed', x === b); }); if (tipo === 'doble' && !logoActual('logo2')) document.getElementById('revnNota').textContent = 'Para la viñeta de dos logos falta cargar el logo del cliente; mientras tanto se dibuja con un solo logo.'; return; }
      var g = t.closest('[data-lg]'); if (g) logoElegir({ clave: g.dataset.lg, alElegir: function () { cambioLogo = true; document.getElementById('revnLogos').innerHTML = logosH(); document.getElementById('revnTipos').innerHTML = tipos();
        document.getElementById('revnNota').textContent = tipo === 'doble' && !logoActual('logo2') ? 'Para la viñeta de dos logos falta cargar el logo del cliente; mientras tanto se dibuja con un solo logo.' : 'Logo actualizado. Guarda para aplicar el resto de los cambios.'; } });
    });
    v.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
    document.body.appendChild(v); var p0 = v.querySelector('.revn-tipo[aria-pressed="true"]'); if (p0) p0.focus();
  }
  window.REVineta = { TIPOS: VIN_TIPOS, datos: vinDatos, cfg: vinCfg, svg: vinSvg, zona: vinZona, editar: vinEditar };

  // ── Primera página de los documentos ────────────────────────────────────────
  // Una sola forma de armar la portada en listados, especificaciones, requisiciones y memorias: título, cuadro de
  // identificación, un único cuadro de revisiones y el cuadro de firmas. Sirve para la vista en pantalla y para Word.
  //   o = { tipo, titulo, id: [fila], revs: [[rev, fecha, descripción, por, revisó, aprobó]], revCab, firmas: [[control, nombre, rol, fecha]], trasRevs }
  //   fila de identificación = [[rótulo, valor, negrita]] (ocupa todo el ancho) o dos pares; un valor puede ser texto o { h: HTML }
  var PT_REV = ['REV.', 'FECHA', 'DESCRIPCIÓN', 'POR', 'REVISÓ', 'APROBÓ'];
  function ptEstilo() {
    if (document.getElementById('re-pt-estilo')) return; var st = document.createElement('style'), S = ':is(.pg, .doc, .kdoc) '; st.id = 're-pt-estilo';
    st.textContent = '.re-pt{display:flex;flex-direction:column;gap:5mm;color:#000;font-family:Arial,Helvetica,sans-serif}' +
      '.re-pt-tit{text-align:center;padding:9mm 0 5mm;display:flex;flex-direction:column;gap:2mm}.re-pt-tit small{font-size:9.5pt;letter-spacing:.14em;text-transform:uppercase;color:#000}.re-pt-tit b{font-size:17pt;line-height:1.25;text-transform:uppercase;color:#000}' +
      S + 'table.re-pt-t{width:100%;border-collapse:collapse;table-layout:fixed;margin:0;font-size:9pt}' +
      S + 'table.re-pt-t th,' + S + 'table.re-pt-t td{border:.6pt solid #000;padding:1.5mm 2mm;vertical-align:middle;text-align:left;color:#000;background:#fff;font-size:9pt;line-height:1.3;overflow-wrap:anywhere;width:auto;font-weight:400}' +
      S + 'table.re-pt-t th{background:#E6E6E6;font-weight:700;text-align:center;font-size:8pt;text-transform:uppercase}' +
      S + 'table.re-pt-t td.r{background:#F2F2F2;font-weight:700;font-size:8pt;text-transform:uppercase}' + S + 'table.re-pt-t td.c{text-align:center}' + S + 'table.re-pt-t td.b{font-weight:700}' +
      S + 'table.re-pt-t td.fir{height:9mm}' + S + 'table.re-pt-t caption{caption-side:top;text-align:left;font-weight:700;font-size:8.5pt;letter-spacing:.08em;text-transform:uppercase;padding:0 0 1.2mm;color:#000}' +
      '.re-pt .acc{margin-top:-3mm}@media print{.re-pt{gap:5mm}}';
    document.head.appendChild(st);
  }
  function ptVal(v) { return v && typeof v === 'object' && v.h != null ? v.h : escL(v == null ? '' : v); }
  function ptTxt(v) { return v && typeof v === 'object' && v.h != null ? String(v.t == null ? String(v.h).replace(/<[^>]*>/g, '') : v.t) : String(v == null ? '' : v); }
  function ptCols(l, anchos) { return '<colgroup>' + anchos.map(function (a) { return '<col style="width:' + a + '%">'; }).join('') + '</colgroup>'; }
  function ptHtml(o) {
    ptEstilo(); var revCab = o.revCab || PT_REV, nR = Math.min(revCab.length, Math.max.apply(null, [3].concat((o.revs || []).map(function (r) { return r.length; }))));
    if (!o.revCab) revCab = PT_REV.slice(0, nR <= 3 ? 3 : 6); nR = revCab.length;
    var anR = nR === 3 ? [10, 16, 74] : nR === 6 ? [8, 14, 42, 12, 12, 12] : [7, 13, 30, 12.5, 12.5, 12.5, 12.5];
    var h = '<div class="re-pt"><div class="re-pt-tit">' + (o.tipo ? '<small>' + ptVal(o.tipo) + '</small>' : '') + '<b>' + ptVal(o.titulo) + '</b></div>';
    h += '<table class="re-pt-t re-pt-id">' + ptCols(4, [22, 34, 18, 26]) + '<tbody>' + (o.id || []).map(function (f) {
      return '<tr>' + f.map(function (p) { return '<td class="r">' + escL(p[0]) + '</td><td' + (f.length === 1 ? ' colspan="3"' : '') + (p[2] ? ' class="b"' : '') + '>' + ptVal(p[1]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    var revs = (o.revs && o.revs.length ? o.revs : [[]]);
    h += '<table class="re-pt-t re-pt-rev"><caption>Revisiones</caption>' + ptCols(nR, anR) + '<thead><tr>' + revCab.map(function (c) { return '<th>' + escL(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      revs.map(function (r) { var c = ''; for (var i = 0; i < nR; i++) c += '<td' + (i === 2 ? '' : ' class="c"') + '>' + (r[i] == null || r[i] === '' ? '&nbsp;' : ptVal(r[i])) + '</td>'; return '<tr>' + c + '</tr>'; }).join('') + '</tbody></table>' + (o.trasRevs || '');
    if (o.firmas && o.firmas.length) h += '<table class="re-pt-t re-pt-fir"><caption>Firmas</caption>' + ptCols(5, [30, 18, 24, 14, 14]) + '<thead><tr><th>Control</th><th>Nombre</th><th>Rol</th><th>Firma</th><th>Fecha</th></tr></thead><tbody>' +
      o.firmas.map(function (r) { return '<tr><td class="b">' + ptVal(r[0]) + '</td><td class="c">' + ptVal(r[1]) + '</td><td>' + ptVal(r[2]) + '</td><td class="fir"></td><td class="c">' + ptVal(r[3]) + '</td></tr>'; }).join('') + '</tbody></table>';
    return h + '</div>';
  }
  // Los mismos cuadros como bloques para el generador de Word (DOCX.generar)
  function ptWord(o) {
    var F = window.RE_FORMATO, B = [], revCab = o.revCab || PT_REV, nR = Math.min(revCab.length, Math.max.apply(null, [3].concat((o.revs || []).map(function (r) { return r.length; }))));
    if (!o.revCab) revCab = PT_REV.slice(0, nR <= 3 ? 3 : 6); nR = revCab.length;
    if (o.tipo) B.push({ p: ptTxt(o.tipo).toUpperCase(), c: true, sz: 20, color: F.tinta });
    B.push({ p: ptTxt(o.titulo).toUpperCase(), c: true, b: true, sz: 34, color: F.tinta }, { p: '', c: true });
    B.push({ tabla: { anchos: [38, 56, 30, 46], filas: (o.id || []).map(function (f) { var c = []; f.forEach(function (p) { c.push({ t: p[0], b: true, fill: F.sub, color: F.tinta, sz: 16 }, f.length === 1 ? { t: ptTxt(p[1]), b: !!p[2], cs: 3 } : { t: ptTxt(p[1]), b: !!p[2] }); }); if (f.length === 1) c.push(null, null); return c; }) } });
    B.push({ p: '' }, { p: 'REVISIONES', b: true, sz: 17, color: F.tinta });
    var anR = nR === 3 ? [18, 28, 124] : nR === 6 ? [14, 24, 72, 20, 20, 20] : [12, 22, 40, 24, 24, 24, 24];
    B.push({ tabla: { cab: 1, anchos: anR, filas: [revCab].concat((o.revs && o.revs.length ? o.revs : [[]]).map(function (r) { var c = []; for (var i = 0; i < nR; i++) c.push(i === 2 ? ptTxt(r[i]) : { t: ptTxt(r[i]), c: true }); return c; })) } });
    if (o.firmas && o.firmas.length) { B.push({ p: '' }, { p: 'FIRMAS', b: true, sz: 17, color: F.tinta });
      B.push({ tabla: { cab: 1, anchos: [50, 30, 42, 24, 24], filas: [['Control', 'Nombre', 'Rol', 'Firma', 'Fecha']].concat(o.firmas.map(function (r) { return [{ t: ptTxt(r[0]), b: true }, { t: ptTxt(r[1]), c: true }, ptTxt(r[2]), '', { t: ptTxt(r[3]), c: true }]; })) } }); }
    return B;
  }
  // Filas de identificación comunes a todos los documentos, con los datos del proyecto
  function ptId(d) { return [[['Cliente', d.cliente]], [['Proyecto', d.proyecto]], [['Empresa de ingeniería', d.empresa], ['N° de proyecto', d.numero]], [[d.rotCodigo || 'Código', d.codigo, 1], ['Revisión', d.rev, 1]], [['ID / contrato', d.id], ['Fecha', d.fecha]]]; }
  if (document.head) ptEstilo(); else document.addEventListener('DOMContentLoaded', ptEstilo);
  window.REPortada = { html: ptHtml, word: ptWord, id: ptId };

  window.REProyectos = {
    GRUPOS: GRUPOS, DEFECTO: DEFECTO,
    lista: lista, activoId: activoId, activo: activo, datos: datos, guardar: guardar,
    seleccionar: seleccionar, crear: crear, eliminar: eliminar,
    leer: leer, escribir: escribir, borrar: borrar,
    cambios: cambios, revisarCambios: revisarCambios, ENTREGABLE: ENTREGABLE,
    exportar: exportar, importar: importar,
    presionBarometrica: presionBarometrica, numCL: numCL, filasTexto: filasTexto, hoy: hoy
  };
})();
