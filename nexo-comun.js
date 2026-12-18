/* NEXO · Sistema DNDO — funciones comunes a todas las secciones:
   sesión, criterios por sección, historial, informes (Lora 12, azul 36-44-79 y amarillo 232-188-99) y descargas. */
(function () {
  'use strict';
  if (window.NX) return;
  const NX = window.NX = {};
  try { if (!window.claude && window.parent !== window && window.parent.claude) window.claude = window.parent.claude; } catch (e) {}

  /* ---------- identidad ---------- */
  NX.SECCIONES = {
    rev: { nombre: 'AnexIA', color: '#00A6B7', desc: 'Control de cambios de los Anexos II y IV con las jurisdicciones' },
    cc: { nombre: 'Control Cruzado', color: '#2E6DA4', desc: 'Cruce de los Anexos I a V y la NFE' },
    org: { nombre: 'OrgaData · Conteo', color: '#B8892A', desc: 'Conteo de unidades de estructuras vigentes y propuestas' },
    conteo: { nombre: 'OrgaData · Conteo (versión anterior)', color: '#B8892A', desc: 'Conteo hecho con la versión anterior, dentro de Control Cruzado' },
    ver: { nombre: 'OrgaData · Validación', color: '#B8892A', desc: 'Validación de organigramas en PPT contra la BIME y BimeCheck (cortes de la BIME)' }
  };
  /* de dónde salen los datos de un informe: NEXO (lectura de los archivos), BIME o ambos */
  NX.fuenteDe = e => e.fuente || ({ rev: 'Anexos II y IV cargados en AnexIA (NEXO)', cc: 'Anexos I a V y NFE leídos por NEXO (solo NEXO)', org: 'Organigrama en PowerPoint leído por NEXO (solo NEXO)', conteo: 'Organigrama en PowerPoint leído por NEXO (solo NEXO)', ver: 'Organigrama en PowerPoint (lectura de NEXO) y BIME' }[e.tool] || 'NEXO');
  NX.INFORME = { azul: '242C4F', amarillo: 'E8BC63', fuente: 'Lora', tam: 12 };

  /* ---------- sesión ---------- */
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  NX.ls = { get: lsGet, set: lsSet };
  NX.sesion = () => { const s = lsGet('dndo_sis_sesion', null); return s && Date.now() < s.exp ? s : null; };
  NX.usuario = () => { const s = NX.sesion(); if (!s) return null; return (lsGet('dndo_sis_usuarios', []) || []).find(x => x.u === s.u && x.activo) || null; };
  NX.esAdmin = () => { const u = NX.usuario(); return !!(u && u.rol === 'admin'); };

  /* ---------- texto ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  NX.esc = esc;
  const nrm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const VACIAS = new Set('para como entre sobre desde hasta cuando donde cada toda todo todos todas esta este estos estas debe deben puede pueden tiene tienen unidad unidades segun otra otro otros otras'.split(' '));
  NX.raices = t => new Set((nrm(t).match(/[a-z]{5,}/g) || []).filter(w => !VACIAS.has(w)).map(w => w.slice(0, 6)));
  NX.parecido = (a, b) => { const A = NX.raices(a), B = NX.raices(b); if (A.size < 2 || B.size < 2) return 0; let c = 0; A.forEach(x => B.has(x) && c++); return c / (A.size + B.size - c); };

  /* ---------- criterios de cada sección (los edita solo el administrador) ---------- */
  const id = () => Math.random().toString(36).slice(2, 10);
  const g = (t, d) => ({ id: id(), t, d });
  NX.CRIT_DEF = {
    cc: () => ({
      v: 1,
      controles: [
        { k: 'Formato de encabezamiento', t: 'Encabezamiento de los Anexos II y IV', d: 'El encabezado de cada unidad arranca en el ancestro común con la unidad anterior; al cambiar de Secretaría vuelve al formato completo desde el Ministerio. Rótulos: «ANEXO» y el número romano en mayúscula, el inciso en minúscula; el Anexo V va sin inciso.', on: true },
        { k: 'Formato de denominación', t: 'Escritura de las denominaciones', d: 'Mayúscula sostenida, negrita, sin dobles espacios ni espacios al inicio o al final, con la fuente y el tamaño indicados en los parámetros.', on: true },
        { k: 'Denominación', t: 'Misma denominación en todos los anexos', d: 'Cada unidad se escribe exactamente igual en los Anexos I a V. La referencia son siempre los Anexos II y IV.', on: true },
        { k: 'Dependencia', t: 'Misma dependencia', d: 'La unidad depende de la misma unidad superior en el organigrama, en los Anexos II y IV y en el orden del NFE.', on: true },
        { k: 'Unidades', t: 'Unidades repetidas, derogadas o sin texto', d: 'Ninguna unidad repetida; no se deroga una unidad que sigue en los anexos; no se incorpora, homologa o reasigna una unidad que no está en los Anexos I a IV.', on: true },
        { k: 'Unidades faltantes', t: 'Unidades faltantes', d: 'Toda unidad de los Anexos II y IV está graficada y figura en el NFE, sea una aprobación total o parcial.', on: true },
        { k: 'Unidades no incluidas en esta norma', t: 'Unidades graficadas sin texto (aprobación parcial)', d: 'En una aprobación parcial, lo graficado sin texto en los Anexos II y IV se informa como nota para confirmar.', on: true },
        { k: 'Rango y riel', t: 'Rango según el riel', d: 'El rango lo da el riel del organigrama, no el nombre. El Anexo II es para DN, DG, D1NOP y UAI; el IV para D2NOP, Coordinación y Auditoría.', on: true },
        { k: 'Función Ejecutiva', t: 'F.E. que corresponde por rango', d: 'La F.E. asignada en el NFE coincide con la que corresponde por rango (ver parámetros). Si no coincide, queda como descalzada.', on: true },
        { k: 'Unidades homónimas', t: 'Homónimas en fusiones', d: 'Derogar una unidad y mantener otra con el mismo nombre en otra rama es para revisar; con la misma ruta es error.', on: true },
        { k: 'Formato del NFE', t: 'Formato del NFE', d: 'Unidades de referencia en negrita, menciones anteriores en cursiva, «PLANILLA ANEXA» a la derecha, secciones centradas y en el orden Derogaciones, Incorporaciones, Homologaciones.', on: true },
        { k: 'Secciones', t: 'Sección correcta en el NFE', d: 'Una incorporación con mención «Ex» corresponde a Homologaciones.', on: true },
        { k: 'Integridad', t: 'NFE completo', d: 'Avisa si el NFE parece terminar antes de recorrer todas las ramas de los anexos.', on: true },
        { k: 'Conteo por rango', t: 'Conteo por rango', d: 'Las cantidades por rango de los organigramas coinciden con las de los Anexos II y IV (error en aprobación total, nota en parcial).', on: true },
        { k: 'Ortografía', t: 'Tildes', d: 'Palabras terminadas en -CIÓN/-SIÓN y palabras frecuentes de la APN con su tilde, en denominaciones, rutas, acciones, NFE y organigramas. Si la referencia es la que está mal, se informa en la referencia.', on: true },
        { k: 'Caracteres', t: 'Caracteres que se ven iguales pero son otros', d: 'Letras griegas o cirílicas, tildes sueltas o caracteres invisibles que suelen venir de copiar y pegar.', on: true }
      ],
      param: { fuente: 'Arial', tam: 11, fe: { 'DN / DG': 'I', 'D1NOP': 'II', 'D2NOP': 'III', 'Coordinación': 'IV', 'Auditoría Interna Adjunta': 'II', 'Supervisión': 'III', 'Responsable': 'IV' } },
      guia: [
        g('Referencia', 'La referencia de denominaciones y dependencias son siempre los Anexos II y IV; el organigrama grafica la Autoridad Superior completa y puede mostrar unidades no modificadas.'),
        g('UGA y UAI', 'La Unidad Gabinete de Asesores es Autoridad Superior; la UAI es unidad de control con sus dependientes. Ambas siguen el mismo criterio de encabezamiento que las demás.'),
        g('Denominaciones únicas', 'No debe haber dos unidades con la misma denominación, salvo fusiones transitorias o, en organismos con sedes territoriales, unidades repetidas por sede que existan así en la BIME.'),
        g('Organigrama comentado', 'Rojo deroga, verde homologa, amarillo incorpora, naranja (RGB 255-192-0) reasigna, rosa queda a evaluar. Los cuadros grises son aclaraciones y no se cuentan.'),
        g('Homologación y reasignación', 'Homologación: cambian acciones o responsabilidad primaria (50% o más, lo controla Revisión), denominación o dependencia. Reasignación: cambia la F.E.')
      ]
    }),
    ver: () => ({
      v: 1,
      controles: [
        { k: 'dependencia', tipos: ['dependencia', 'multiPadre', 'sinPadre'], t: 'Dependencia', d: 'Cada unidad cuelga en el organigrama de la misma unidad superior que registra la BIME, con una sola línea de dependencia.', on: true },
        { k: 'denominacion', tipos: ['denominacion', 'variantes'], t: 'Denominación exacta', d: 'La denominación graficada es idéntica a la de la BIME, tildes incluidas, y se escribe igual en todas las diapositivas.', on: true },
        { k: 'rango', tipos: ['rango'], t: 'Rango gráfico', d: 'La banda en la que está graficada la caja coincide con la jerarquía de la BIME.', on: true },
        { k: 'sinConexion', tipos: ['sinConexion'], t: 'Cajas sin líneas', d: 'Avisa cuando una caja con nombre de unidad no tiene líneas de dependencia.', on: true },
        { k: 'faltantes', tipos: [], t: 'Unidades faltantes', d: 'Toda unidad de la BIME en el alcance está graficada (salvo las que por criterio no se grafican, ver parámetros).', on: true },
        { k: 'normas', tipos: [], t: 'Normas vigentes citadas', d: 'La norma vigente de cada unidad según la BIME aparece citada en el PPT.', on: true }
      ],
      param: { umbral: 0.74, noGraf: ['UNIDAD GABINETE DE ASESORES'] },
      guia: [
        g('Proporción', 'Proporción objetivo: alrededor de 70% sustantivas y 30% apoyo más control, sobre el total y sin discriminar por autoridad.'),
        g('Reportes 1 a 1', 'Los reportes 1 a 1 se marcan con círculo punteado azul y se resumen en un cuadro en las primeras láminas.'),
        g('Nivel de graficación', 'En Ministerios y Secretarías de Presidencia se grafica hasta nivel Coordinación (no departamentos ni divisiones).'),
        g('Colores de propuesta', 'En el análisis de propuestas: amarillo nueva, verde homologada, naranja o marrón reasignación, rojo eliminada. Por eso la naturaleza (apoyo, sustantiva, control) no se muestra con color de relleno.'),
        g('Líneas punteadas', 'Las líneas punteadas del PPT no se toman como dependencia.')
      ]
    })
  };
  NX.crit = {
    get(t) {
      const d = NX.CRIT_DEF[t](), s = lsGet('nexo_crit_' + t, null);
      if (!s) return d;
      // conserva los controles nuevos que pudieran sumarse a la herramienta
      const ctl = d.controles.map(c => Object.assign({}, c, (s.controles || []).find(x => x.k === c.k) || {}));
      return { v: 1, controles: ctl, param: Object.assign({}, d.param, s.param || {}), guia: s.guia || d.guia };
    },
    set(t, v) { v.mod = new Date().toISOString(); const u = NX.usuario(); v.por = u ? u.u : ''; return lsSet('nexo_crit_' + t, v); },
    reset(t) { try { localStorage.removeItem('nexo_crit_' + t); } catch (e) {} }
  };
  /* Criterios de Verificación, en la forma que lee el motor */
  NX.verCrit = () => { const C = NX.crit.get('ver'), off = {}; C.controles.filter(c => !c.on).forEach(c => { (c.tipos || []).forEach(x => off[x] = true); off[c.k] = true; }); return { umbral: +C.param.umbral || 0.74, noGraf: (C.param.noGraf || []).filter(Boolean), off }; };

  /* ---------- historial (IndexedDB, compartido entre secciones) ---------- */
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => { try { const r = indexedDB.open('nexo-sistema', 2); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('hist')) d.createObjectStore('hist', { keyPath: 'id' }); if (!d.objectStoreNames.contains('arch')) d.createObjectStore('arch'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  const tx = (m, f, st = 'hist') => db().then(d => new Promise((res, rej) => { const t = d.transaction(st, m), s = t.objectStore(st); const r = f(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }));
  const serial = o => JSON.parse(JSON.stringify(o, (k, v) => v instanceof Set ? [...v] : v instanceof Map ? Object.fromEntries(v) : v));
  NX.hist = {
    async add(e) {
      const u = NX.usuario(); e = serial(e);
      e.id = e.id || Date.now().toString(36) + id(); e.t = e.t || new Date().toISOString(); e.u = e.u || (u ? u.u : ''); e.nombre = e.nombre || (u ? u.nombre : '');
      try {
        if (e.clave) { const L = await NX.hist.list(); const p = L.find(x => x.clave === e.clave && x.u === e.u && Date.now() - new Date(x.t) < 15 * 60000); if (p) e.id = p.id; }
        if (e.silencioso) { delete e.silencioso; await tx('readwrite', s => s.put(e)); return e.id; }
        await tx('readwrite', s => s.put(e));
        const R = lsGet('dndo_sis_registro', []); R.unshift({ t: e.t, u: e.u, a: 'Guardó en el historial', d: (NX.SECCIONES[e.tool] || {}).nombre + ' · ' + e.titulo }); lsSet('dndo_sis_registro', R.slice(0, 400));
        NX.aviso('Guardado en el historial: ' + e.titulo);
        return e.id;
      } catch (x) { NX.aviso('No se pudo guardar en el historial (' + (x && x.message || x) + ').'); return null; }
    },
    async list() { try { const L = await tx('readonly', s => s.getAll()); return (L || []).sort((a, b) => a.t < b.t ? 1 : -1); } catch (e) { return []; } },
    async get(i) { try { return await tx('readonly', s => s.get(i)); } catch (e) { return null; } },
    async del(i) { try { await tx('readwrite', s => s.delete(i)); return true; } catch (e) { return false; } }
  };

  /* archivos cargados en cada sección: se guardan por usuario para no tener que volver a subirlos */
  const clArch = sec => { const u = NX.usuario(); return (u ? u.u : '') + '|' + sec; };
  NX.archivos = {
    async guardar(sec, lista) { try { await tx('readwrite', s => s.put((lista || []).filter(x => x && x.f).map(x => ({ k: x.k, f: x.f, t: x.t || '' })), clArch(sec)), 'arch'); return true; } catch (e) { return false; } },
    async leer(sec) { try { return (await tx('readonly', s => s.get(clArch(sec)), 'arch')) || []; } catch (e) { return []; } },
    async borrar(sec) { try { await tx('readwrite', s => s.delete(clArch(sec)), 'arch'); } catch (e) {} }
  };

  /* pedido de reabrir un registro del historial dentro de su sección */
  NX.pedirAbrir = (idReg) => lsSet('nexo_abrir', { id: idReg, t: Date.now() });
  NX.tomarPedido = async (tools) => { const p = lsGet('nexo_abrir', null); if (!p || Date.now() - p.t > 60000) return null; const e = await NX.hist.get(p.id); if (!e || !tools.includes(e.tool)) return null; try { localStorage.removeItem('nexo_abrir'); } catch (x) {} return e; };

  /* ---------- aviso breve dentro de la página ---------- */
  NX.aviso = (m) => {
    let t = document.getElementById('nxAviso');
    if (!t) { t = document.createElement('div'); t.id = 'nxAviso'; t.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9999;max-width:min(420px,92vw);background:#16324F;color:#fff;padding:10px 14px;border-radius:10px;font:14px/1.4 "Segoe UI",Roboto,Arial,sans-serif;box-shadow:0 8px 24px rgba(22,50,79,.3);border-left:4px solid #E8BC63;cursor:pointer'; t.onclick = () => t.style.display = 'none'; (document.body || document.documentElement).appendChild(t); }
    t.textContent = m; t.style.display = 'block'; clearTimeout(NX.aviso.t); NX.aviso.t = setTimeout(() => { t.style.display = 'none'; }, 6000);
  };

  /* ---------- descargas ---------- */
  NX.guardar = async (blob, nombre) => {
    let d = null;
    try { const c = window.claude || (window.parent !== window && window.parent.claude); d = c ? await c.use('downloads') : null; } catch (e) { d = null; }
    if (d) { try { await d.save({ filename: nombre, data: blob }); return 'ok'; } catch (e) { if (e && e.code === 'declined') { NX.aviso('Descarga cancelada.'); return 'cancelada'; } } }
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); return 'ok'; }
    catch (e) { NX.aviso('La descarga no está disponible en esta vista.'); return 'error'; }
  };
  NX.fechaArch = () => new Date().toISOString().slice(0, 10);

  /* ---------- informes: Word con Lora 12, azul 36-44-79 y amarillo 232-188-99 ---------- */
  const X = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const AZ = NX.INFORME.azul, AM = NX.INFORME.amarillo, TX = '1B2036', GR = '5B6280';
  const run = (t, o = {}) => String(t ?? '').split('\n').map((l, i) => (i ? '<w:r><w:br/></w:r>' : '') + `<w:r><w:rPr><w:rFonts w:ascii="Lora" w:hAnsi="Lora" w:cs="Lora" w:eastAsia="Lora"/>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}<w:color w:val="${o.c || TX}"/><w:sz w:val="${o.sz || 24}"/><w:szCs w:val="${o.sz || 24}"/></w:rPr><w:t xml:space="preserve">${X(l)}</w:t></w:r>`).join('');
  const par = (runs, o = {}) => `<w:p><w:pPr>${o.keep ? '<w:keepNext/>' : ''}<w:spacing w:before="${o.before || 0}" w:after="${o.after ?? 120}"/>${o.borde ? `<w:pBdr><w:bottom w:val="single" w:sz="${o.borde}" w:space="6" w:color="${AM}"/></w:pBdr>` : ''}${o.al ? `<w:jc w:val="${o.al}"/>` : ''}</w:pPr>${runs}</w:p>`;
  const celda = (t, o = {}) => `<w:tc><w:tcPr>${o.w ? `<w:tcW w:w="${o.w}" w:type="dxa"/>` : ''}${o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : ''}${o.top ? `<w:tcBorders><w:top w:val="single" w:sz="24" w:color="${AM}"/></w:tcBorders>` : ''}</w:tcPr>${par(run(t, o), { after: 0 })}</w:tc>`;
  const tabla = (cols, filas, ancho) => {
    const n = cols.length, w = Math.floor(ancho / n);
    const bord = `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b => `<w:${b} w:val="single" w:sz="4" w:color="D9DCE8"/>`).join('')}</w:tblBorders>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>${bord}<w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map(() => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`
      + `<w:tr><w:trPr><w:tblHeader/></w:trPr>${cols.map(c => celda(c, { b: 1, c: 'FFFFFF', fill: AZ, w })).join('')}</w:tr>`
      + filas.map((f, i) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cols.map((_, j) => celda(f[j] ?? '', { w, fill: i % 2 ? 'FBF5E8' : null })).join('')}</w:tr>`).join('') + '</w:tbl>';
  };
  NX.informe = {
    MAX: 3000,
    async docx(e) {
      const secs = e.secciones || [], apaisado = secs.some(s => s.cols && s.cols.length > 5), ancho = apaisado ? 14570 : 9638;
      const S = NX.SECCIONES[e.tool] || { nombre: e.seccion || '' };
      let b = par(run('NEXO · SISTEMA DNDO', { b: 1, c: AM, sz: 20 }), { after: 40 })
        + par(run(e.titulo || 'Informe', { b: 1, c: AZ, sz: 40 }), { after: 60 })
        + par(run([S.nombre, e.organismo].filter(Boolean).join(' · '), { c: AZ, sz: 26 }), { after: 60 })
        + par(run(`Emitido el ${new Date().toLocaleString('es-AR')}` + (e.t ? ` · Registro del ${new Date(e.t).toLocaleString('es-AR')}` : '') + (e.nombre || e.u ? ` · ${e.nombre || e.u}` : ''), { c: GR }), { borde: 18, after: 240 });
      if (e.archivos && e.archivos.length) b += par(run('Archivos analizados: ', { b: 1, c: AZ }) + run(e.archivos.join(' · ')), { after: 120 });
      b += par(run('Fuente de los datos: ', { b: 1, c: AZ }) + run(NX.fuenteDe(e)), { after: 200 });
      if (e.kpis && e.kpis.length) {
        const k = e.kpis.slice(0, 8), w = Math.floor(ancho / k.length);
        b += `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders><w:insideV w:val="single" w:sz="4" w:color="FFFFFF"/></w:tblBorders></w:tblPr><w:tblGrid>${k.map(() => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid><w:tr>${k.map(x => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F5F5F8"/><w:tcBorders><w:top w:val="single" w:sz="24" w:color="${AM}"/></w:tcBorders></w:tcPr>${par(run(String(x[1]), { b: 1, c: AZ, sz: 32 }), { after: 0 })}${par(run(x[0], { c: GR }), { after: 60 })}</w:tc>`).join('')}</w:tr></w:tbl>`;
        b += par('', { after: 120 });
      }
      for (const s of secs) {
        b += par(run(s.titulo, { b: 1, c: AZ, sz: 28 }), { before: 240, after: 120, keep: 1 });
        if (s.texto) b += s.texto.split('\n').map(l => par(run(l), { after: 80 })).join('');
        if (s.cols && s.filas) {
          if (!s.filas.length) b += par(run('Sin registros.', { i: 1, c: GR }));
          else { b += tabla(s.cols, s.filas.slice(0, NX.informe.MAX), ancho); if (s.filas.length > NX.informe.MAX) b += par(run(`Se muestran ${NX.informe.MAX} de ${s.filas.length} filas.`, { i: 1, c: GR })); }
        }
        if (s.nota) b += par(run(s.nota, { i: 1, c: GR }), { before: 80 });
      }
      b += par(run('Dirección Nacional de Diseño Organizacional · NEXO', { c: GR, sz: 20 }), { before: 360, borde: 0 });
      const pg = apaisado ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>' : '<w:pgSz w:w="11906" w:h="16838"/>';
      const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${b}<w:sectPr>${pg}<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
      const sty = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Lora" w:hAnsi="Lora" w:cs="Lora" w:eastAsia="Lora"/><w:color w:val="${TX}"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="es-AR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>`;
      const z = new window.JSZip();
      z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
      z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
      z.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
      z.file('word/document.xml', doc); z.file('word/styles.xml', sty);
      return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    },
    async emitir(e) {
      if (!window.JSZip) { NX.aviso('No se pudo armar el informe: falta la librería de Word.'); return; }
      const limpio = s => String(s || 'informe').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
      const blob = await NX.informe.docx(e);
      const r = await NX.guardar(blob, `Informe NEXO - ${limpio((NX.SECCIONES[e.tool] || {}).nombre)} - ${limpio(e.titulo)} - ${NX.fechaArch()}.docx`);
      if (r === 'ok') NX.aviso('Informe listo.');
    }
  };
})();
