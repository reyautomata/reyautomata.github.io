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
  function logoActual() { var l = leer('logo', null); return l && typeof l.d === 'string' && l.d.indexOf('data:image/') === 0 ? l : null; }
  function logoUrl(def) { var l = logoActual(); return l ? l.d : (def || LOGO_DEF); }
  function logoAlt() { var l = logoActual(); return l ? (l.n || 'Logo') : 'ReyEngi'; }
  // Texto que acompaña al logo: con logo propio, la empresa de ingeniería del proyecto; con el de ReyEngi, su lema
  function logoMarca(def) { if (!logoActual()) return def || MARCA_DEF; var d = activo(); return d.contratista || ''; }
  // Encaja una imagen de w × h en una caja de maxW × maxH sin deformarla
  function logoCaja(w, h, maxW, maxH) { if (!(w > 0 && h > 0)) return [maxW, maxH]; var k = Math.min(maxW / w, maxH / h); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; }
  function logoUsar(l) { if (l && l.d) return escribir('logo', { n: l.n || 'Logo', d: l.d }); borrar('logo'); return true; }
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
  function logoElegir() {
    logoEstilo(); var v = document.querySelector('.relg'); if (v) v.remove();
    v = document.createElement('div'); v.className = 'relg'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Logo de los documentos');
    function pintar(aviso) {
      var act = logoActual(), L = logos(), enLista = act && L.some(function (x) { return x.d === act.d; });
      var op = function (i, n, d, on, quitar) { return '<div class="relg-op" role="button" tabindex="0" data-i="' + i + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="relg-im"><img src="' + escL(d) + '" alt=""></span><span>' + escL(n) + '</span>' + (quitar ? '<button type="button" class="relg-q" data-q="' + i + '" title="Quitar de la lista de logos precargados" aria-label="Quitar ' + escL(n) + ' de la lista">✕</button>' : '') + '</div>'; };
      v.innerHTML = '<div class="relg-caja"><header><h2>Logo de los documentos</h2><button type="button" class="relg-x" data-x aria-label="Cerrar">✕</button></header>' +
        '<p>Aparece en las hojas de datos, especificaciones, listados y requisiciones del proyecto «' + escL(activo().nombre || '') + '», en pantalla, al imprimir y en los archivos Word y Excel.</p>' +
        '<div class="relg-lista">' + op('def', 'ReyEngi (predeterminado)', LOGO_DEF, !act, false) + (act && !enLista ? op('pro', act.n || 'Logo del proyecto', act.d, true, false) : '') +
        L.map(function (x, i) { return op(i, x.n || 'Logo ' + (i + 1), x.d, !!act && act.d === x.d, true); }).join('') + '</div>' +
        '<div class="relg-pie"><button type="button" class="relg-b pri" data-c>Cargar logo…</button><input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp,image/gif" hidden>' +
        '<span class="relg-nota">' + escL(aviso || 'PNG, JPG o SVG. Los logos cargados quedan precargados en este equipo para elegirlos en cualquier proyecto.') + '</span></div></div>';
    }
    function elegido(l) { if (!logoUsar(l)) { pintar('No hubo espacio para guardar el logo en este proyecto.'); return; } v.remove(); location.reload(); }
    pintar();
    v.addEventListener('click', function (e) {
      var t = e.target;
      if (t === v || t.closest('[data-x]')) { v.remove(); return; }
      var q = t.closest('[data-q]'); if (q) { var L = logos(); L.splice(+q.dataset.q, 1); ponerLogos(L); pintar(); return; }
      if (t.closest('[data-c]')) { v.querySelector('input[type=file]').click(); return; }
      var o = t.closest('.relg-op'); if (!o) return;
      if (o.dataset.i === 'def') elegido(null); else if (o.dataset.i === 'pro') v.remove(); else elegido(logos()[+o.dataset.i]);
    });
    v.addEventListener('keydown', function (e) { if (e.key === 'Escape') v.remove(); else if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('relg-op')) { e.preventDefault(); e.target.click(); } });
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
  document.addEventListener('click', function (e) { var t = e.target; if (t && t.closest && t.closest('[data-re-logo]') && !t.closest('.relg')) { e.preventDefault(); logoElegir(); } });
  if (document.head) logoEstilo(); else document.addEventListener('DOMContentLoaded', logoEstilo);
  window.RELogo = { url: logoUrl, alt: logoAlt, marca: logoMarca, caja: logoCaja, actual: logoActual, lista: logos, usar: logoUsar, elegir: logoElegir, DEF: LOGO_DEF, MARCA: MARCA_DEF,
    // atributos para la imagen del logo en un documento en pantalla: al hacer clic se elige otro
    attr: function () { return ' data-re-logo title="Cambiar el logo de los documentos" alt="' + escL(logoAlt()) + '"'; } };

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
