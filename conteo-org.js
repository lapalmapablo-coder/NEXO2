/* NEXO · Organigramas — motor de conteo de unidades organizativas.
   Lee el PPT (rieles, cajas, líneas), arma las dependencias, cuenta cada unidad una sola vez,
   decide su rango (riel → denominación → ficha → BIME solo en vigentes) y lee los colores de las propuestas.
   Funciona en el navegador (JSZip + DOMParser) y en Node (para pruebas). */
(function (root) {
  'use strict';
  const EMU = 914400, TOL = 0.06;

  /* ---------------- utilidades ---------------- */
  const nz = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const clean = t => String(t || '').replace(/[\u000b\s]+/g, ' ').trim();
  const kids = (el, name) => { const o = []; if (!el) return o; for (let n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 1 && (n.localName || n.nodeName.split(':').pop()) === name) o.push(n); return o; };
  const kid = (el, name) => kids(el, name)[0] || null;
  const desc = (el, name) => { const o = []; (function w(e) { for (let n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 1) { if ((n.localName || n.nodeName.split(':').pop()) === name) o.push(n); w(n); } })(el); return o; };
  const at = (el, a) => el ? el.getAttribute(a) : null;
  const num = (el, a, d = 0) => { const v = at(el, a); return v == null ? d : +v; };

  /* ---------------- colores ---------------- */
  function hexRGB(h) { return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function rgbHex(c) { return c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase(); }
  function applyMods(rgb, el) {
    let [r, g, b] = rgb.map(v => v / 255);
    // a HSL
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    let touched = false;
    for (const m of kids(el, 'lumMod')) { l *= num(m, 'val') / 100000; touched = true; }
    for (const m of kids(el, 'lumOff')) { l += num(m, 'val') / 100000; touched = true; }
    for (const m of kids(el, 'tint')) { l = l + (1 - l) * (1 - num(m, 'val') / 100000); touched = true; }
    for (const m of kids(el, 'shade')) { l = l * num(m, 'val') / 100000; touched = true; }
    if (!touched) return rgb;
    l = Math.max(0, Math.min(1, l));
    const hue = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    if (s === 0) return [l * 255, l * 255, l * 255];
    const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [hue(p, q, h + 1 / 3) * 255, hue(p, q, h) * 255, hue(p, q, h - 1 / 3) * 255];
  }
  function colorOf(el, theme) {
    if (!el) return null;
    const c = el.firstChild && [...(function* () { for (let n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 1) yield n; })()][0];
    if (!c) return null;
    const ln = c.localName || c.nodeName.split(':').pop();
    let base = null;
    if (ln === 'srgbClr') base = hexRGB(at(c, 'val'));
    else if (ln === 'schemeClr') { const k = { bg1: 'lt1', tx1: 'dk1', bg2: 'lt2', tx2: 'dk2' }[at(c, 'val')] || at(c, 'val'); base = hexRGB(theme[k] || 'FFFFFF'); }
    else if (ln === 'sysClr') base = hexRGB(at(c, 'lastClr') || 'FFFFFF');
    else if (ln === 'prstClr') base = hexRGB({ white: 'FFFFFF', black: '000000', red: 'FF0000', yellow: 'FFFF00', green: '00FF00' }[at(c, 'val')] || 'FFFFFF');
    if (!base) return null;
    return rgbHex(applyMods(base, c));
  }
  /* Movimiento según el color de relleno. */
  function movimiento(hex) {
    if (!hex) return 'Blanco';
    const [r, g, b] = hexRGB(hex).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    const s = mx === mn ? 0 : (l > .5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn));
    if (mx - mn < 0.07) { if (l > 0.96) return 'Blanco'; return l >= 0.70 ? 'Gris' : 'Gris oscuro'; }
    let h = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; h = (h * 60 + 360) % 360;
    if (s < 0.15) return l >= 0.70 ? 'Gris' : 'Gris oscuro';
    if (h >= 340 || h < 14) return 'Rojo';
    if (h < 52) return l >= 0.8 ? 'Otro' : 'Naranja';
    if (h < 72) return 'Amarillo';
    if (h < 170) return 'Verde';
    if (h >= 280) return 'Rosa';
    return 'Otro';
  }
  const MOV_STD = ['Rojo', 'Verde', 'Amarillo', 'Naranja', 'Rosa'];
  const MOV_NOMBRE = { Blanco: 'Sin cambios', Rojo: 'Deroga', Verde: 'Homologa', Amarillo: 'Incorpora', Naranja: 'Reasigna', Rosa: 'A evaluar', 'Gris oscuro': 'Color no estándar', Otro: 'Color no estándar' };

  /* ---------------- lectura del PPT ---------------- */
  async function leerPptx(data, opt = {}) {
    const JSZip = opt.JSZip || root.JSZip, DP = opt.DOMParser || root.DOMParser;
    const zip = await JSZip.loadAsync(data);
    const xml = async p => { const f = zip.file(p); return f ? new DP().parseFromString(await f.async('string'), 'application/xml') : null; };
    const pres = await xml('ppt/presentation.xml'), rels = await xml('ppt/_rels/presentation.xml.rels');
    const relMap = {}; for (const r of desc(rels, 'Relationship')) relMap[at(r, 'Id')] = at(r, 'Target');
    const W = num(desc(pres, 'sldSz')[0], 'cx') / EMU;
    const theme = {}; const th = await xml('ppt/theme/theme1.xml');
    if (th) { const cs = desc(th, 'clrScheme')[0]; if (cs) for (let n = cs.firstChild; n; n = n.nextSibling) if (n.nodeType === 1) { const c = n.firstChild && [...n.childNodes].find(x => x.nodeType === 1); if (c) theme[n.localName || n.nodeName.split(':').pop()] = (at(c, 'val') && at(c, 'val').length === 6 ? at(c, 'val') : at(c, 'lastClr')) || 'FFFFFF'; } }
    const ids = desc(pres, 'sldId').map(s => s.getAttribute('r:id') || at(s, 'id'));
    const slides = [];
    for (let i = 0; i < ids.length; i++) {
      const target = relMap[ids[i]]; if (!target) continue;
      const doc = await xml('ppt/' + target.replace(/^\.?\//, '').replace(/^\.\.\//, ''));
      if (!doc) continue;
      slides.push(leerSlide(doc, i + 1, W, theme));
    }
    return { slides, W };
  }

  function leerSlide(doc, n, W, theme) {
    const tree = desc(doc, 'spTree')[0];
    const rails = [], lines = [], boxes = [], texts = [], tablas = [], flechas = [];
    function walk(el, ox, oy, sx, sy) {
      for (let s = el.firstChild; s; s = s.nextSibling) {
        if (s.nodeType !== 1) continue;
        const tag = s.localName || s.nodeName.split(':').pop();
        if (tag === 'grpSp') {
          const x = kid(kid(s, 'grpSpPr'), 'xfrm'); if (!x) { walk(s, ox, oy, sx, sy); continue; }
          const off = kid(x, 'off'), ext = kid(x, 'ext'), co = kid(x, 'chOff'), ce = kid(x, 'chExt');
          const gx = num(off, 'x'), gy = num(off, 'y'), gw = num(ext, 'cx'), gh = num(ext, 'cy');
          const cx = num(co, 'x'), cy = num(co, 'y'), cw = num(ce, 'cx') || 1, ch = num(ce, 'cy') || 1;
          const nsx = sx * gw / cw, nsy = sy * gh / ch;
          walk(s, ox + sx * gx - nsx * cx, oy + sy * gy - nsy * cy, nsx, nsy); continue;
        }
        if (tag === 'graphicFrame') {
          const tbl = desc(s, 'tbl')[0];
          if (tbl) tablas.push({ sl: n, filas: kids(tbl, 'tr').map(tr => kids(tr, 'tc').map(tc => clean(desc(tc, 't').map(t => t.textContent).join(' ')))) });
          continue;
        }
        if (tag !== 'sp' && tag !== 'cxnSp') continue;
        const spPr = kid(s, 'spPr'), xf = kid(spPr, 'xfrm'); if (!xf) continue;
        const off = kid(xf, 'off'), ext = kid(xf, 'ext');
        const x = (ox + sx * num(off, 'x')) / EMU, y = (oy + sy * num(off, 'y')) / EMU, w = sx * num(ext, 'cx') / EMU, h = sy * num(ext, 'cy') / EMU;
        const ln = kid(spPr, 'ln'); const dash = ln && kid(ln, 'prstDash') ? at(kid(ln, 'prstDash'), 'val') : 'solid';
        const vis = !(ln && kid(ln, 'noFill'));
        const geom = kid(spPr, 'prstGeom'); const prst = geom ? at(geom, 'prst') : '';
        const isLine = tag === 'cxnSp' || /^(line|straightConnector1)$/.test(prst);
        if (isLine) {
          if (!vis) continue;
          if (h < 0.02 && w > 0.9 * W) { rails.push(y + h / 2); continue; }
          const flecha = ['headEnd', 'tailEnd'].some(k => { const e = kid(ln, k); return e && at(e, 'type') && at(e, 'type') !== 'none'; });
          if (flecha && dash !== 'solid' && w < 1.6 && h < 0.3 && (x < 1.3 || x + w > W - 1.3)) { flechas.push({ lado: x < 1.3 ? 'izq' : 'der', y: y + h / 2 }); continue; }
          lines.push({ x0: x, y0: y, x1: x + w, y1: y + h, dash });
          continue;
        }
        const tb = kid(s, 'txBody');
        const txt = tb ? clean(kids(tb, 'p').map(p => desc(p, 't').map(t => t.textContent).join('')).join(' ')) : '';
        if (!txt) continue;
        const nv = kid(kid(s, 'nvSpPr'), 'cNvSpPr'); const isTxt = nv && at(nv, 'txBox') === '1';
        if (isTxt || !vis) { texts.push({ t: txt, x, y, w, h }); continue; }
        let fill = null, nofill = false;
        const sf = kid(spPr, 'solidFill'); if (sf) fill = colorOf(sf, theme); else if (kid(spPr, 'noFill')) nofill = true;
        const id = at(kid(kid(s, 'nvSpPr'), 'cNvPr'), 'id');
        boxes.push({ id: n + ':' + id, t: txt, x, y, w, h, fill, nofill, borde: dash, sl: n });
      }
    }
    if (tree) walk(tree, 0, 0, 1, 1);
    const rr = [...new Set(rails.map(r => Math.round(r * 100) / 100))].sort((a, b) => a - b);
    const labels = rr.length ? texts.filter(t => t.x < 0.6 && t.x + t.w < 1.7) : [];
    return { n, rails: rr, lines, boxes, labels, texts, tablas, flechas };
  }

  function bandas(sl) {
    const r = sl.rails, out = [], edges = r.concat([99]);
    for (let i = 0; i < r.length; i++) {
      const y0 = r[i], y1 = edges[i + 1];
      const labs = sl.labels.filter(l => y0 - 0.05 <= l.y + l.h / 2 && l.y + l.h / 2 <= y1 + 0.05).sort((a, b) => a.y - b.y);
      out.push([y0, y1, clean(labs.map(l => l.t).join(' '))]);
    }
    return out;
  }

  function cortar(seg, boxes) {
    const { x0, y0, x1, y1 } = seg, horiz = Math.abs(y1 - y0) < Math.abs(x1 - x0);
    let a, b, ivs, c;
    if (horiz) { c = (y0 + y1) / 2; a = Math.min(x0, x1); b = Math.max(x0, x1); ivs = boxes.filter(bx => bx.y - 0.005 <= c && c <= bx.y + bx.h + 0.005).map(bx => [bx.x, bx.x + bx.w]); }
    else { c = (x0 + x1) / 2; a = Math.min(y0, y1); b = Math.max(y0, y1); ivs = boxes.filter(bx => bx.x - 0.005 <= c && c <= bx.x + bx.w + 0.005).map(bx => [bx.y, bx.y + bx.h]); }
    ivs.sort((p, q) => p[0] - q[0]);
    let parts = [[a, b]];
    for (const [c0, c1] of ivs) {
      const np = [];
      for (const [p0, p1] of parts) {
        if (c1 <= p0 || c0 >= p1) { np.push([p0, p1]); continue; }
        if (c0 > p0) np.push([p0, c0]); if (c1 < p1) np.push([c1, p1]);
      }
      parts = np;
    }
    return parts.filter(([p0, p1]) => p1 - p0 >= 0.005).map(([p0, p1]) => horiz ? { x0: p0, y0: c, x1: p1, y1: c, h: true } : { x0: c, y0: p0, x1: c, y1: p1, h: false });
  }
  const onEdge = (b, x, y, t = TOL) => b.x - t <= x && x <= b.x + b.w + t && b.y - t <= y && y <= b.y + b.h + t;
  function segTouch(p, q, t = TOL) {
    const near = (s, x, y) => s.h ? (s.x0 - t <= x && x <= s.x1 + t && Math.abs(y - s.y0) <= t) : (s.y0 - t <= y && y <= s.y1 + t && Math.abs(x - s.x0) <= t);
    for (const [a, b] of [[p, q], [q, p]]) for (const [x, y] of [[a.x0, a.y0], [a.x1, a.y1]]) if (near(b, x, y)) return true;
    if (p.h !== q.h) { const [hz, vt] = p.h ? [p, q] : [q, p]; if (hz.x0 - t <= vt.x0 && vt.x0 <= hz.x1 + t && vt.y0 - t <= hz.y0 && hz.y0 <= vt.y1 + t) return true; }
    return false;
  }
  function dependencias(sl) {
    const boxes = sl.boxes; let pieces = [];
    for (const L of sl.lines) pieces = pieces.concat(cortar(L, boxes));
    const n = pieces.length, par = [...Array(n).keys()];
    const f = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (segTouch(pieces[i], pieces[j])) par[f(i)] = f(j);
    const comps = {}; pieces.forEach((pc, i) => (comps[f(i)] = comps[f(i)] || []).push(pc));
    const links = [];
    for (const comp of Object.values(comps)) {
      const att = {};
      for (const pc of comp) for (const [x, y] of [[pc.x0, pc.y0], [pc.x1, pc.y1]]) for (const b of boxes) if (onEdge(b, x, y)) {
        const side = Math.abs(y - b.y) <= TOL ? 'top' : Math.abs(y - (b.y + b.h)) <= TOL ? 'bottom' : 'side';
        (att[b.id] = att[b.id] || new Set()).add(side);
      }
      if (Object.keys(att).length < 2) continue;
      const bs = boxes.filter(b => att[b.id]);
      const cand = bs.filter(b => att[b.id].has('bottom') || att[b.id].has('side'));
      if (!cand.length) continue;
      cand.sort((a, b) => (Math.round(a.y * 10) - Math.round(b.y * 10)) || ((att[a.id].has('bottom') ? 0 : 1) - (att[b.id].has('bottom') ? 0 : 1)) || (b.w - a.w));
      const top = cand[0];
      for (const b of bs) {
        if (b === top) continue;
        const below = b.y > top.y + 0.05, sameSide = Math.abs(b.y - top.y) <= 0.1 && att[b.id].has('side') && b.w < top.w;
        if ((below && (att[b.id].has('top') || att[b.id].has('side'))) || sameSide) links.push([top.id, b.id]);
      }
    }
    return links;
  }

  /* ---------------- rango ---------------- */
  const CANON = [['AGENCIA DE EXTENSION RURAL', 'Agencia de Extensión Rural'], ['DIRECCION NACIONAL ASISTENTE', 'Dirección Nacional Asistente'], ['DIRECCION NACIONAL', 'Dirección Nacional'],
    ['DIRECCION GENERAL', 'Dirección General'], ['DN', 'Dirección Nacional'], ['DG', 'Dirección General'], ['GRUPO DE TRABAJO', 'Grupo de Trabajo'], ['COORDINACION', 'Coordinación'], ['COORD', 'Coordinación'],
    ['AREA', 'Área'], ['DEPARTAMENTO', 'Departamento'], ['DTO', 'Departamento'], ['DIVISION', 'División'], ['SECCION', 'Sección'], ['GERENCIA', 'Gerencia'], ['SUBGERENCIA', 'Subgerencia'], ['SUBSECRETARIA', 'Subsecretaría'], ['SUBSECRET', 'Subsecretaría'], ['SECRETARIA', 'Secretaría'], ['UNIDAD', 'Unidad']];
  const TIPEOS = [[/\bTRABAO\b/, 'TRABAJO'], [/\bDIVISON\b/, 'DIVISION'], [/\bADMNISTRACION\b/, 'ADMINISTRACION'], [/\bADMINSTRACION\b/, 'ADMINISTRACION'], [/\bTCNOLOGIAS\b/, 'TECNOLOGIAS'], [/\bDICTAMENTES\b/, 'DICTAMENES'], [/\bMARTON\b/, 'MARTIN'], [/\bCOORDINACON\b/, 'COORDINACION'], [/\bDEPARTAMNETO\b/, 'DEPARTAMENTO'], [/\bDIRECCON\b/, 'DIRECCION']];
  const DENOM = [['AREA EXTENSION RURAL', 'Agencia de Extensión Rural'], ['UNIDAD DE EXTENSION Y EXPERIMENTACION', 'Agencia de Extensión Rural'], ['UDEF', 'Agencia de Extensión Rural'], ['UNIDAD DEMOSTRATIVA', 'Área'],
    ['AREA', 'Área'], ['COORDINACION', 'Coordinación'], ['AGENCIA', 'Agencia de Extensión Rural'], ['GRUPO DE TRABAJO', 'Grupo de Trabajo'], ['DIVISION', 'División'], ['DEPARTAMENTO', 'Departamento'],
    ['SECCION', 'Sección'], ['DIRECCION GENERAL', 'Dirección General'], ['DIRECCION NACIONAL ASISTENTE', 'Dirección Nacional Asistente'], ['DIRECCION NACIONAL', 'Dirección Nacional'], ['DIRECCION TECNICA', 'Dirección Técnica'],
    ['DIRECCION', 'Dirección'], ['SUBSECRETARIA', 'Subsecretaría'], ['SECRETARIA', 'Secretaría'], ['UNIDAD GABINETE DE ASESORES', 'Unidad Gabinete de Asesores'], ['CENTRO REGIONAL', 'Centro Regional'], ['CENTRO', 'Centro'], ['INSTITUTO', 'Instituto'], ['SUBGERENCIA', 'Subgerencia'], ['GERENCIA', 'Gerencia'],
    ['ESTACION EXPERIMENTAL', 'Estación Experimental Agropecuaria'], ['UNIDAD DE AUDITORIA', 'Unidad de Auditoría Interna'], ['AUDITORIA INTERNA ADJUNTA', 'Auditoría Interna Adjunta'], ['SUPERVISION', 'Supervisión'], ['RESPONSABLE', 'Responsable'], ['UNIDAD', 'Unidad']];
  function tipeos(t) { let n = nz(t); const h = []; for (const [re, rep] of TIPEOS) { const m = n.match(re); if (m) { h.push(m[0] + ' → ' + rep); n = n.replace(re, rep); } } return { n, h }; }
  function denom(t, ficha) {
    const { n } = tipeos(t);
    for (const [pre, d] of ((ficha && ficha.denominaciones) || [])) if (n.startsWith(nz(pre))) return d;
    for (const [pre, d] of DENOM) if (n.startsWith(pre)) return d;
    return '(sin denominación reconocida)';
  }
  function partesRiel(riel) {
    const out = [];
    for (const p of String(riel || '').split(/\s*\/\s*|\s+-\s+|\s+Y\s+(?=D)/i)) { const n = nz(p).replace(/^D /, 'DIRECCION '); for (const [k, v] of CANON) if (n === k || n.startsWith(k + ' ') || n === k) { out.push(v); break; } }
    return out;
  }
  const ADM_CENTRAL = rails => { const s = rails.map(nz); return s.some(r => /^(DN DG|DN|DIRECCION NACIONAL GENERAL|DIRECCION NACIONAL DIRECCION GENERAL|DN Y DG)$/.test(r)) && s.some(r => r === 'DIRECCION'); };

  /* ---------------- conteo ---------------- */
  const AUTORIDAD = /^(MINISTERIO|SECRETARIA|SUBSECRETARIA|JEFATURA|VICEJEFATURA|UNIDAD GABINETE|GABINETE|VICEPRESIDENCIA|PRESIDENCIA)/;
  const NO_UNIDAD = /^(MINISTERIO|VERIFICAR VIGENCIA|RES N|RESOLUCION|DECRETO|DECISION ADMINISTRATIVA|DA N)/;

  function contar(pptx, opt = {}) {
    const ficha = opt.ficha || null;
    const PROC0 = /^(EX|PROVIENE|PROVENIENTE|TRANSFERIDA|TRANSFERIDO|ORIGEN)\b/;
    const cajas = [];
    for (const sl of pptx.slides) {
      sl.bandas = sl.rails.length >= 2 ? bandas(sl) : [];
      const links = dependencias(sl), padre = {}, cand = {};
      const byid = {}; sl.boxes.forEach(b => byid[b.id] = b);
      /* las notas grises de procedencia («Ex …») no son superiores: si la única línea llega a una nota, se sube al superior de la nota */
      const esNota = id => byid[id] && PROC0.test(nz(byid[id].t));
      for (const [p, h] of links) (cand[h] = cand[h] || []).push(p);
      for (const h of Object.keys(cand)) { const ok = cand[h].find(p => !esNota(p)); padre[h] = ok != null ? ok : cand[h][0]; }
      for (const h of Object.keys(padre)) { let p = padre[h], g = 0; while (esNota(p) && !esNota(h) && padre[p] != null && g++ < 5) p = padre[p]; padre[h] = p; }
      for (const b of sl.boxes) {
        const cy = b.y + b.h / 2; let riel = '';
        for (const [y0, y1, lab] of sl.bandas) if (y0 <= cy && cy < y1) { riel = lab; break; }
        b.riel = riel; b.padre_id = padre[b.id] || null; b.padre = b.padre_id ? byid[b.padre_id].t : null;
        const gp = b.padre_id ? padre[b.padre_id] : null; b.abuelo = gp ? byid[gp].t : null;
        const ch = []; let q = b.padre_id; const seen = new Set();
        while (q && !seen.has(q)) { seen.add(q); ch.push(byid[q].t); q = padre[q]; }
        b.ruta = ch;
        b.mov = b.nofill ? 'Blanco' : movimiento(b.fill);
        b.sobre = sl.rails.length > 0 && cy < sl.rails[0];
        b.bloque = sl.bandas.map(x => x[2]);
        b.padre_sobre = b.padre_id ? (byid[b.padre_id].y + byid[b.padre_id].h / 2) < (sl.rails[0] || -1) : false;
        b.padre_riel = b.padre_id ? (byid[b.padre_id].riel || '') : '';
        cajas.push(b);
      }
      for (const b of sl.boxes) b.padre_riel = b.padre_id ? (byid[b.padre_id].riel || '') : '';
    }
    // clasificar
    const conHijos = new Set(cajas.map(b => b.padre_id).filter(Boolean));
    const PROC = /^(EX|PROVIENE|PROVENIENTE|TRANSFERIDA|TRANSFERIDO|ORIGEN)\b/;
    for (const b of cajas) {
      const t = nz(b.t); let m = null;
      if (PROC.test(t) && (b.mov === 'Gris' || (!b.padre_id && !conHijos.has(b.id)))) m = 'Nota de procedencia';
      else if (!b.bloque.length && !b.padre_id) m = 'Diapositiva sin rieles';
      else if (b.mov === 'Gris') m = 'Caja gris (contexto)';
      else if (NO_UNIDAD.test(t)) m = 'Autoridad o texto';
      else if (b.sobre && !b.padre_id) m = 'Organismo o autoridad (raíz)';
      else if (b.sobre && AUTORIDAD.test(t)) m = 'Autoridad superior';
      else if (b.borde !== 'solid') m = 'Borde punteado: no es unidad organizativa';
      b.no_cuenta = m;
    }
    // notas de procedencia: se asignan a la caja más cercana
    const notas = cajas.filter(b => b.no_cuenta === 'Nota de procedencia');
    for (const nt of notas) {
      let best = null, bd = 0.6;
      for (const b of cajas) {
        if (b.sl !== nt.sl || b === nt || b.no_cuenta === 'Nota de procedencia') continue;
        const gx = Math.max(0, b.x - (nt.x + nt.w), nt.x - (b.x + b.w)), gy = Math.max(0, b.y - (nt.y + nt.h), nt.y - (b.y + b.h));
        const d = Math.hypot(gx, gy); if (d < bd) { bd = d; best = b; }
      }
      if (best) { (best.proc = best.proc || []).push(nt.t); nt.de = best.t; }
    }
    // unidades (una vez cada una)
    const units = new Map(), reps = [], nocu = [], av = [];
    const key = b => [nz(b.t), nz(b.padre || ''), nz(b.abuelo || ''), b.ruta.slice(2).map(nz).join('>')].join('|');
    for (const b of cajas) {
      if (b.no_cuenta) { nocu.push(b); continue; }
      const k = key(b);
      if (units.has(k)) {
        const u = units.get(k); u.sls.push(b.sl); reps.push(b); b._u = u; if (b.proc) u.proc = [...new Set([...(u.proc || []), ...b.proc])];
        if (nz(u.riel) !== nz(b.riel)) av.push(obs('Alerta', 'La misma unidad en rieles distintos', b, `${u.riel} (diap. ${u.sl}) y ${b.riel} (diap. ${b.sl})`, 'Revisar en qué riel corresponde'));
        if (u.mov !== b.mov) av.push(obs('Alerta', 'La misma unidad con colores distintos', b, `${u.mov} (diap. ${u.sl}) y ${b.mov} (diap. ${b.sl})`, 'Definir el movimiento de la unidad'));
        continue;
      }
      const nu = unit(b); if (b.proc) nu.proc = [...b.proc]; units.set(k, nu);
    }
    // unidad dibujada solo en gris
    const contadas = new Set([...units.values()].map(u => nz(u.t)));
    const hijos = new Set(cajas.map(b => b.padre_id));
    for (const b of cajas) {
      if (b.no_cuenta !== 'Caja gris (contexto)' || !(b.padre_id || hijos.has(b.id))) continue;
      const k0 = nz(b.t); if (contadas.has(k0) || AUTORIDAD.test(k0)) continue;
      contadas.add(k0);
      const u = unit(b); u.mov = 'Blanco'; u.solo_gris = true; units.set(key(b) + '|gris', u);
      av.push(obs('Alerta', 'Unidad que solo aparece en gris', b, 'Está en gris en todas las diapositivas: se cuenta una vez', 'Dejarla en blanco en una diapositiva'));
    }
    const U = [...units.values()];
    // bloques: rótulos comunes a todos los bloques pertenecen al primero
    const bloques = []; for (const u of U) { const k = u.bloque.join('|'); if (k && !bloques.includes(k)) bloques.push(k); }
    const comunes = []; if (bloques.length > 1) { const L = bloques.map(k => k.split('|')); for (let i = 0; i < L[0].length && L.every(l => l[i] === L[0][i]); i++) comunes.push(L[0][i]); }
    for (const u of U) {
      const k = u.bloque.join('|');
      u.nbloque = !k ? 0 : (comunes.includes(u.riel) ? 1 : bloques.indexOf(k) + 1);
    }
    // rango
    const adm = bloques.some(k => ADM_CENTRAL(k.split('|')));
    for (const u of U) Object.assign(u, rango(u, { ficha, adm, vigente: opt.vigente !== false }));
    // avisos por unidad
    for (const u of U) {
      if (!u.padre && !u.sobre && u.bloque.length) av.push(obs('Alerta', 'Caja sin línea de dependencia', u, 'La caja no está unida a ninguna línea', 'Unir la caja con su superior'));
      if (u.tipeo.length) av.push(obs('Alerta', 'Error de tipeo', u, u.tipeo.join('; '), 'Corregir la palabra en la caja'));
      if (u.rango === '(a definir)') av.push(obs('Alerta', 'Rango a definir', u, `Riel compartido «${u.riel}» y la denominación no indica el rango`, 'Registrar la equivalencia en la ficha del organismo'));
      if (u.fuente === 'Riel' && partesRiel(u.riel).length === 1 && u.denom && !u.denom.startsWith('(') && !nombreEnRiel(u.denom, u.riel) && !u.sobre)
        av.push(obs('Nota', 'Nombre que no coincide con el riel', u, `Se llama «${u.denom}» y está en el riel «${u.riel}»`, 'Se cuenta por el riel'));
      if (u.sobre && !u.no_cuenta) av.push(obs('Nota', 'Al costado de la autoridad', u, 'Se cuenta y no lleva fila propia en el cuadro', '—'));
      if (u.mov === 'Rosa') av.push(obs('Nota', 'Unidad a evaluar (rosa)', u, 'Se cuenta y se informa', 'Definir el movimiento'));
      if (u.mov === 'Otro' || u.mov === 'Gris oscuro') av.push(obs('Alerta', 'Color no estándar', u, `Color #${u.fill} (${u.mov}): no es uno de los cinco del criterio`, 'Usar rojo, verde, amarillo, naranja o rosa'));
    }
    for (const b of nocu) if (b.no_cuenta.startsWith('Borde punteado')) av.push(obs('Nota', 'Borde punteado: no se cuenta', b, 'Existe pero no es unidad organizativa', '—'));
    const SL = {}; pptx.slides.forEach(s => SL[s.n] = s);
    const fl = (n, lado) => ((SL[n] || {}).flechas || []).some(f => f.lado === lado);
    const repU = new Map(); for (const b of reps) { if (!repU.has(b._u)) repU.set(b._u, []); repU.get(b._u).push(b); }
    for (const [u, bs] of repU) {
      const sls = [...new Set(u.sls)].sort((a, b) => a - b), txt = sls.join(', ');
      const cont = sls.some((n, i) => i > 0 && (fl(sls[i - 1], 'der') || fl(n, 'izq')));
      u.repetida = cont ? 'continuación' : (bs.every(b => b.mov === 'Gris') ? 'gris' : 'duplicada');
      if (cont) av.push(obs('Nota', 'Continuación en otra diapositiva', Object.assign({}, bs[0], { sl: sls[0] }), `Aparece en las diapositivas ${txt}: su estructura sigue de una a otra (flecha punteada). Se cuenta una vez`, '—'));
      else av.push(obs('Alerta', 'Unidad repetida sin indicación de continuidad', Object.assign({}, bs[0], { sl: sls[0] }), `Dibujada en las diapositivas ${txt}, sin flecha punteada de continuación ni gris. Se cuenta una vez`, 'Si sigue en otra diapositiva, agregar la flecha punteada o pintarla de gris; si es un error, quitarla'));
    }
    const porNombre = {}; U.forEach(u => (porNombre[nz(u.t)] = porNombre[nz(u.t)] || []).push(u));
    for (const k in porNombre) {
      const g = porNombre[k]; if (g.length < 2) continue;
      const fus = g.some(u => u.proc && u.proc.length);
      if (!fus && !adm) continue; // en organismos con redes territoriales los nombres genéricos se repiten
      const det = g.map(u => `diap. ${u.sl} bajo «${u.padre || '—'}»${u.proc ? ' (' + u.proc.join('; ') + ')' : ''}`).join(' · ');
      g.forEach(u => u.homonima = fus ? 'fusión o transferencia' : 'misma denominación');
      av.push(obs('Nota', fus ? 'Misma denominación por fusión o transferencia' : 'Misma denominación en distintas dependencias', g[0], `${g.length} unidades: ${det}. Se cuentan por separado`, fus ? 'Se cuentan todas hasta que se apruebe la estructura' : 'Confirmar que son unidades distintas o si es un duplicado'));
    }
    if (notas.length) av.push({ tipo: 'Nota', regla: 'Notas de procedencia', sl: notas[0].sl, unidad: notas.length + ' cuadros grises («Ex …», origen o FE anterior)', padre: '—', riel: '—', det: 'Indican de dónde viene la unidad que acompañan: no se cuentan. Se ven junto a cada unidad en la pestaña Unidades', accion: '—' });
    for (const nt of notas.filter(n => !n.de)) av.push(obs('Alerta', 'Nota de procedencia suelta', nt, 'No está junto a ninguna caja', 'Acercarla a la unidad que describe'));
    // propuesta
    const colores = U.filter(u => u.mov !== 'Blanco');
    const propuesta = colores.some(u => MOV_STD.includes(u.mov));
    if (propuesta) {
      const byName = {}; U.forEach(u => (byName[nz(u.t) + '|' + nz(u.padre || '')] = u));
      for (const u of U) {
        const p = U.find(x => nz(x.t) === nz(u.padre || '') && x.sls.some(s => u.sls.includes(s)));
        if (!p) continue;
        if (p.mov === 'Rojo' && u.mov !== 'Rojo') av.push(obs('Error', 'Depende de una unidad que se deroga', u, `${u.mov} bajo «${p.t}» (roja)`, 'La unidad queda sin superior: revisar la dependencia o el movimiento'));
        if (u.mov === 'Rojo' && p.mov === 'Amarillo') av.push(obs('Error', 'Se deroga una unidad que depende de otra que se crea', u, `Roja bajo «${p.t}» (amarilla)`, 'Lo que se deroga existe hoy; lo nuevo todavía no'));
      }
    }
    // cuadre
    const nc = nocu.length, soloG = U.filter(u => u.solo_gris).length;
    const cuadre = cajas.length === (U.length - soloG) + reps.length + nc;
    // tablas del PPT
    const tablas = pptx.slides.flatMap(s => s.tablas).filter(t => t.filas.length > 1 && t.filas[0].length > 1);
    const R = { cajas: cajas.length, unidades: U, repeticiones: reps, noCuentan: nocu, avisos: av, cuadre, propuesta, adm, bloques, diapositivas: pptx.slides.length, tablas };
    R.cuadros = compararCuadros(R);
    for (const c of R.cuadros) {
      if (c.vacio) { av.push({ tipo: 'Nota', regla: 'Cuadro del PPT vacío', sl: c.sl, unidad: 'Cuadro de conteo', padre: '—', riel: '—', det: 'El cuadro no tiene cantidades', accion: 'Completarlo con el conteo de NEXO' }); continue; }
      const tl = c.filas.reduce((a, f) => a + f.lectura, 0);
      for (const f of c.filas) if (f.cuadro != null && f.cuadro !== f.lectura) av.push({ tipo: 'Error', regla: 'El dibujo no coincide con el cuadro del PPT', sl: c.sl, unidad: f.fila, padre: '—', riel: f.fila, det: `Cuadro: ${f.cuadro} · dibujo: ${f.lectura}`, accion: f.lectura < f.cuadro ? 'Faltan unidades en el dibujo (o sobran en el cuadro)' : 'Sobran unidades en el dibujo (o faltan en el cuadro)' });
      if (c.total && c.total !== tl) av.push({ tipo: 'Error', regla: 'Total del cuadro distinto del dibujo', sl: c.sl, unidad: 'TOTAL', padre: '—', riel: '—', det: `Cuadro: ${c.total} · dibujo: ${tl}`, accion: 'Revisar qué falta graficar o contar' });
    }
    const raiz = {}; cajas.filter(b => b.sobre && !b.padre_id && !/^(ANEXO|VERIFICAR|RES |RESOLUCION|DECRETO)/.test(nz(b.t)) && b.no_cuenta !== 'Nota de procedencia').forEach(b => raiz[b.t] = (raiz[b.t] || 0) + 1);
    R.organismo = Object.keys(raiz).sort((a, b) => raiz[b] - raiz[a])[0] || '';
    return R;
  }

  function obs(tipo, regla, b, det, accion) { return { tipo, regla, sl: b.sl, unidad: b.t, padre: b.padre || '—', riel: b.riel || '', det, accion }; }
  function unit(b) {
    const tp = tipeos(b.t);
    return { t: b.t, padre: b.padre, abuelo: b.abuelo, riel: b.riel || (b.sobre ? 'Al costado de la autoridad' : ''), sl: b.sl, sls: [b.sl], bloque: b.bloque, mov: b.mov, fill: b.fill, borde: b.borde, sobre: b.sobre, padre_sobre: b.padre_sobre, padre_riel: b.padre_riel, tipeo: tp.h };
  }
  function nombreEnRiel(d, riel) { const n = exp(riel), dn = nz(d).split(' ')[0]; return n.includes(dn.slice(0, 5)) || (dn === 'UNIDAD' && /AUDITORIA/.test(n)); }
  function rango(u, { ficha, adm, vigente }) {
    const d0 = denom(u.t, ficha), d = (ficha && ficha.rangoPorDenominacion && ficha.rangoPorDenominacion[d0]) || d0;
    const ps = partesRiel(u.riel);
    let r, src, fe = null;
    if (u.sobre || !u.riel) { r = d; src = u.sobre ? 'Ubicación' : 'Denominación'; }
    else if (ps.length < 2 && /^(Secretaría|Subsecretaría)$/.test(ps[0] || '') && d && !d.startsWith('(') && !/^(Secretaría|Subsecretaría|Unidad Gabinete)/.test(d)) { r = d; src = 'Denominación (en riel de autoridad)'; }
    else if (ps.length < 2) { r = titulo(u.riel); src = 'Riel'; }
    else if (ps.includes(d)) { r = d; src = 'Denominación'; }
    else if (vigente && u.bime_rango && ps.includes(u.bime_rango)) { r = u.bime_rango; src = 'BIME'; }
    else { r = '(a definir)'; src = 'Sin dato'; }
    if (adm) {
      const n = nz(u.riel);
      if (ps.length >= 2 && ps.every(p => /^Dirección (Nacional|General)$/.test(p))) fe = 'I';
      else if (n === 'DIRECCION') { if (u.padre_sobre || AUTORIDAD.test(nz(u.padre || ''))) { r = 'Dirección de Primer Nivel Operativo'; fe = 'II'; } else { r = 'Dirección de Segundo Nivel Operativo'; fe = 'III'; } }
      else if (n === 'COORDINACION') fe = 'IV';
    }
    return { denom: d0, rango: r, fuente: src, fe };
  }
  const ABRT = [[/^DTO\.?$/i, 'Departamento'], [/^DIR\. ?TEC\.?$/i, 'Dirección Técnica'], [/^SUBG\.?$/i, 'Subgerencia'], [/^COORD\.?$/i, 'Coordinación'], [/^D\. ?CENTRO$/i, 'Dirección de Centro'], [/^D\. ?REGIONAL$/i, 'Dirección Regional'], [/^SECC\.?$/i, 'Sección'], [/^G\. ?GRAL\.?$/i, 'Gerencia General'], [/^DIR\.?$/i, 'Dirección'], [/^SUBSECRET\.?$/i, 'Subsecretaría'], [/^SECRET\.?$/i, 'Secretaría'], [/^DN ?- ?DG$/i, 'Dirección Nacional / General']];
  const titulo = s => { const t = clean(s); if (!t) return '(sin riel)'; for (const [re, v] of ABRT) if (re.test(t)) return v; if (t !== t.toUpperCase()) return t; return t.toLowerCase().replace(/(^|[\s/(])([a-záéíóúñü])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(De|Del|La|Las|Los|Y|E|En)\b/g, w => w.toLowerCase()).replace(/^d\. /i, 'D. '); };

  /* cuadros propios del PPT: tabla i ↔ bloque i (si hay tantas tablas como bloques) */
  const ABR = [[/\bDTO\b/g, 'DEPARTAMENTO'], [/\bDIR TEC\b/g, 'DIRECCION TECNICA'], [/\bCOORD\b/g, 'COORDINACION'], [/\bSUBG\b/g, 'SUBGERENCIA'], [/\bUAI\b/g, 'UNIDAD DE AUDITORIA INTERNA'], [/\bD CENTRO\b/g, 'DIRECCION DE CENTRO'], [/\bD REGIONAL\b/g, 'DIRECCION REGIONAL'], [/\bDN\b/g, 'DIRECCION NACIONAL'], [/\bDG\b/g, 'DIRECCION GENERAL'], [/\bSECC\b/g, 'SECCION'], [/\bDIR\b/g, 'DIRECCION']];
  const exp = t => { let n = nz(t); for (const [re, r] of ABR) n = n.replace(re, r); return n.replace(/\s+/g, ' ').trim(); };
  function compararCuadros(R) {
    const T = R.tablas.filter(t => /CANTIDAD|VIGENTE|TOTAL|UNIDADES/.test(nz(t.filas[0].join(' '))) || t.filas.some(f => nz(f[0]) === 'TOTAL'));
    if (!T.length) return [];
    const nb = Math.max(1, R.bloques.length);
    return T.map((t, i) => {
      const blk = T.length === nb ? i + 1 : null;
      const us = R.unidades.filter(u => blk == null || u.nbloque === blk || (blk === 1 && u.nbloque === 0));
      const head = t.filas[0].map(nz); const col = Math.max(1, head.findIndex(h => /CANTIDAD|VIGENTE/.test(h)));
      const filas = [];
      for (const f of t.filas.slice(1)) {
        const nom = f[0]; if (!nom || nz(nom) === 'TOTAL') continue;
        const e = exp(nom);
        const m = us.filter(u => exp(u.rango) === e || exp(u.riel) === e || (e === 'UNIDAD DE AUDITORIA INTERNA' && u.denom === 'Unidad de Auditoría Interna') || (e === 'RESPONSABLE' && u.denom === 'Responsable'));
        const v = f[col] === '' || f[col] == null ? null : +String(f[col]).replace(/\D/g, '');
        filas.push({ fila: nom, cuadro: Number.isFinite(v) && f[col] !== '' ? v : null, lectura: m.length });
      }
      const usadas = new Set(); filas.forEach(fl => us.filter(u => exp(u.rango) === exp(fl.fila) || exp(u.riel) === exp(fl.fila)).forEach(u => usadas.add(u)));
      return { sl: t.sl, bloque: blk, filas, total: filas.reduce((a, f) => a + (f.cuadro || 0), 0), vacio: filas.every(f => f.cuadro == null) };
    });
  }

  /* ---------------- BIME (respaldo, solo estructuras vigentes) ---------------- */
  const STOP = new Set(['DE', 'DEL', 'LA', 'LAS', 'LOS', 'EL', 'Y', 'EN', 'E', 'A', 'PARA', 'AL']);
  const bkey = t => nz(t).replace(/\b(EEA|AER|UEYEA)\b/g, ' ').split(' ').filter(w => w && !STOP.has(w)).sort().join(' ');
  function lev(a, b) { if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n; let p = [...Array(n + 1).keys()]; for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
  const sim = (a, b) => { if (!a && !b) return 100; const d = lev(a, b); return 100 * (1 - d / Math.max(a.length, b.length, 1)); };
  function cruzarBime(R, filasBime) {
    const B = filasBime.map(r => ({ unidad: r.unidad, padre: r.reportaa, rango: r.jerarquia, k: bkey(r.unidad), pk: bkey(r.reportaa) }));
    const C = [];
    R.unidades.forEach((u, ui) => {
      const uk = bkey(u.t), up = bkey(u.padre || '');
      B.forEach((b, bi) => { const s = sim(uk, b.k); if (s < 86) return; const p = up ? sim(up, b.pk) : 50; if (p < 50 && s < 98) return; C.push([s * 0.65 + p * 0.35, ui, bi, s, p]); });
    });
    C.sort((a, b) => b[0] - a[0]);
    const mu = new Map(), mb = new Set();
    for (const [, ui, bi, s, p] of C) { if (mu.has(ui) || mb.has(bi)) continue; mu.set(ui, [bi, s, p]); mb.add(bi); }
    R.unidades.forEach((u, ui) => {
      const m = mu.get(ui);
      if (!m) { u.bime = null; return; }
      const b = B[m[0]]; u.bime = b.unidad; u.bime_padre = b.padre; u.bime_rango = b.rango;
      u.bime_cruce = m[1] >= 99 && m[2] >= 95 ? 'Igual' : 'Nombre distinto';
    });
    R.soloBime = B.filter((b, i) => !mb.has(i));
    R.bime = { total: B.length, emparejadas: mb.size };
    for (const u of R.unidades) if (u.fuente === 'Sin dato' && u.bime_rango) Object.assign(u, rango(u, { ficha: null, adm: R.adm, vigente: true }));
    for (const u of R.unidades) {
      if (!u.bime) R.avisos.push({ tipo: 'Alerta', regla: 'Está en el PPT y no en la BIME', sl: u.sl, unidad: u.t, padre: u.padre || '—', riel: u.riel, det: 'No figura en la BIME', accion: 'Confirmar si es nueva, una baja no registrada o un nombre distinto' });
      else if (u.bime_cruce !== 'Igual') R.avisos.push({ tipo: 'Nota', regla: 'Denominación distinta de la BIME', sl: u.sl, unidad: u.t, padre: u.padre || '—', riel: u.riel, det: 'BIME: ' + u.bime + ' (depende de ' + u.bime_padre + ')', accion: 'Revisar la denominación' });
    }
    for (const b of R.soloBime) R.avisos.push({ tipo: 'Alerta', regla: 'Está en la BIME y no en el PPT', sl: '—', unidad: b.unidad, padre: b.padre, riel: 'Rango BIME: ' + b.rango, det: 'Vigente en la BIME', accion: 'Graficarla o confirmar la baja' });
    return R;
  }



  /* ---------------- unidades por autoridad superior ---------------- */
  const RAUT = /^(SECRETARIA|SUBSECRETARIA|VICEJEFATURA|UNIDAD GABINETE|JEFATURA DE GABINETE|GABINETE)/;
  function esAutoridad(u) { return RAUT.test(nz(u.rango || '')) || RAUT.test(nz(u.t || '')); }
  function porAutoridad(R) {
    const U = R.unidades || [], byT = new Map();
    U.forEach(u => { const k = nz(u.t); if (!byT.has(k)) byT.set(k, u); });
    const sup = u => u.padre ? byT.get(nz(u.padre)) || null : null;
    const auts = R.adm === false ? [] : U.filter(esAutoridad);
    let grupos = auts;
    if (!auts.length) { /* organismos: primer nivel y, debajo, las unidades de segundo nivel que tienen dependientes */
      const desc = new Map(); for (const u of U) { let p = sup(u), g = 0; while (p && g++ < 30) { desc.set(p, (desc.get(p) || 0) + 1); p = sup(p); } }
      const n1 = U.filter(u => !sup(u)).sort((a, b) => (desc.get(b) || 0) - (desc.get(a) || 0));
      grupos = []; for (const a of n1) { grupos.push(a); grupos.push(...U.filter(u => sup(u) === a && desc.get(u)).sort((x, y) => desc.get(y) - desc.get(x))); }
    }
    const gs = new Set(grupos);
    const directo = new Map(grupos.map(g => [g, []])), total = new Map(grupos.map(g => [g, []])), sinAut = [];
    for (const u of U) {
      let p = sup(u), first = null, g = 0; const vistos = new Set();
      const d = sup(u); if (d && gs.has(d)) directo.get(d).push(u);
      while (p && g++ < 30 && !vistos.has(p)) { vistos.add(p); if (gs.has(p)) { if (!first) first = p; total.get(p).push(u); } p = sup(p); }
      if (!first && !gs.has(u)) sinAut.push(u);
    }
    const nivel = a => { let n = 0, p = sup(a), g = 0; while (p && g++ < 30) { if (gs.has(p)) n++; p = sup(p); } return n; };
    const filas = grupos.map(a => ({ autoridad: a.t, rango: a.rango, depende: a.padre || (R.organismo || '—'), nivel: nivel(a), directas: directo.get(a).length, total: total.get(a).length, porRango: total.get(a).reduce((o, u) => (o[u.rango] = (o[u.rango] || 0) + 1, o), {}), unidades: total.get(a).map(u => u.t) }));
    const raiz = [...new Set(sinAut)];
    return { modo: auts.length ? 'autoridades' : 'primer nivel', filas, directasOrganismo: raiz.map(u => ({ t: u.t, rango: u.rango })), organismo: R.organismo || '' };
  }

  /* ---------------- BIME: columnas por nombre o por letra (W, Y, AA, AC, AG, AI, AK, AO, AS, BF, BJ, BM) ---------------- */
  const BCOLS = { jurisdiccion: ['W', ['jurisdiccion']], subjurisdiccion: ['Y', ['subjurisdiccion']], unidadsuperior: ['AA', ['unidadsuperior']], unidad: ['AC', ['unidad']], reportaa: ['AG', ['reportaa']], tipoadministracion: ['AI', ['tipoadministracion']], jerarquia: ['AK', ['jerarquia']], clase: ['AO', ['clase', 'naturaleza']], nestructura: ['AS', ['nestructura']], cescalafon: ['BF', ['cescalafon', 'escalafon']], cryj: ['BJ', ['cryj', 'rangoyjerarquia']], csuplemento: ['BM', ['csuplemento', 'funcionejecutiva']] };
  const colIdx = L => [...L].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
  function normBime(aoa) {
    const head = (aoa[0] || []).map(h => nz(h).replace(/ /g, '').toLowerCase()), idx = {};
    for (const [k, [L, al]] of Object.entries(BCOLS)) { let i = -1; for (const a of al) { i = head.indexOf(a); if (i >= 0) break; } if (i < 0 && head.length > colIdx(L)) i = colIdx(L); idx[k] = i; }
    const out = [];
    for (let r = 1; r < aoa.length; r++) { const row = aoa[r]; if (!row) continue; const o = {}; for (const k of Object.keys(BCOLS)) o[k] = idx[k] >= 0 && row[idx[k]] != null ? String(row[idx[k]]).trim() : ''; if (o.unidad) out.push(o); }
    return out;
  }
  const cnt = (a, f) => a.reduce((o, x) => { const k = f(x); if (k) o[k] = (o[k] || 0) + 1; return o; }, {});
  /* igual que el contraste BIME: las autoridades superiores se cuentan aparte; la fila del organismo o de la empresa no se cuenta */
  const B_AUT = /^(MINISTERIO|SECRETARIA|SUBSECRETARIA|JEFATURA|JEFATURA GABINETE DE MINISTROS|VICEJEFATURA|PRESIDENCIA|VICEPRESIDENCIA|SECRETARIA GENERAL|SECRETARIA EJECUTIVA)$/;
  const B_ENT = /^(ORGANISMO|SOCIEDAD ANONIMA|ENTE |EMPRESA INTERESTADUAL|FONDO FIDUCIARIO|OBRA SOCIAL ESTATAL|SISTEMA BANCARIO OFICIAL)/;
  function analisisBime(filas) {
    const F = filas.filter(r => !B_ENT.test(nz(r.jerarquia))), A = F.filter(r => B_AUT.test(nz(r.jerarquia))), N = F.filter(r => !B_AUT.test(nz(r.jerarquia)));
    const cl = cnt(N, r => r.clase || '(sin dato)'), s1 = cl.Sustantiva || 0, ac = (cl.Apoyo || 0) + (cl.Control || 0), t = s1 + ac;
    return { filas: N.length, autoridades: A.length, sustantivas: s1, apoyo: cl.Apoyo || 0, control: cl.Control || 0, apoyoControl: ac, pctSust: t ? Math.round(s1 * 1000 / t) / 10 : 0, cumple: t ? s1 / t >= 0.7 : null, porClase: cl,
      porRyj: cnt(F, r => r.cryj || '(sin dato)'), porEsc: cnt(F, r => r.cescalafon || '(sin dato)'), porFE: cnt(F, r => r.csuplemento || (/SINEP/i.test(r.cescalafon) ? '(sin F.E.)' : '')) };
  }
  /* 70/30 de toda la BIME: Administración Central por jurisdicción (y subjurisdicción); el resto, por organismo */
  function bimePorJurisdiccion(filas) {
    const G = new Map();
    for (const r of filas) {
      const ac = /ADMINISTRACION CENTRAL/.test(nz(r.tipoadministracion));
      const nom = ac ? (r.subjurisdiccion && nz(r.subjurisdiccion) !== nz(r.jurisdiccion) ? r.subjurisdiccion : r.jurisdiccion) : (r.unidadsuperior || r.jurisdiccion);
      const k = (ac ? 'AC|' : 'OR|') + nom;
      if (!G.has(k)) G.set(k, { nombre: nom, jurisdiccion: r.jurisdiccion, tipo: r.tipoadministracion, f: [] });
      G.get(k).f.push(r);
    }
    return [...G.values()].map(g => Object.assign({ nombre: g.nombre, jurisdiccion: g.jurisdiccion, tipo: g.tipo }, analisisBime(g.f))).filter(g => g.filas > 0).sort((a, b) => a.jurisdiccion.localeCompare(b.jurisdiccion) || b.filas - a.filas);
  }

  /* ---------------- informe (Word desde la sección o desde el historial) ---------------- */
  const ACTUAL = ['Blanco', 'Rojo', 'Verde', 'Naranja', 'Rosa', 'Otro', 'Gris oscuro'], PROP = ['Blanco', 'Verde', 'Amarillo', 'Naranja', 'Rosa', 'Otro', 'Gris oscuro'];
  const cuenta = (a, f) => a.reduce((o, x) => { const k = f(x); o[k] = (o[k] || 0) + 1; return o; }, {});
  function informe(R) {
    const U = R.unidades || [], A = R.avisos || [], rep = R.repeticiones || [], noc = R.noCuentan || [];
    const ne = A.filter(a => a.tipo === 'Error').length, na = A.filter(a => a.tipo === 'Alerta').length;
    const soloG = U.filter(u => u.solo_gris).length;
    const kp = R.propuesta ? [['Estructura actual', U.filter(u => ACTUAL.includes(u.mov)).length], ['Estructura propuesta', U.filter(u => PROP.includes(u.mov)).length]] : [['Unidades', U.length]];
    const B = {}; U.forEach(u => (B[u.nbloque || 0] = B[u.nbloque || 0] || []).push(u));
    const filas = [];
    for (const k of Object.keys(B).sort((a, b) => a - b)) {
      const us = B[k];
      for (const r of [...new Set(us.map(u => u.riel))]) {
        const ur = us.filter(u => u.riel === r);
        for (const g of [...new Set(ur.map(u => u.rango))]) {
          const a = ur.filter(u => u.rango === g), m = cuenta(a, u => u.mov);
          filas.push([k == 0 ? '—' : k, r || '(sin riel)', g, a.length].concat(R.propuesta ? [a.filter(u => ACTUAL.includes(u.mov)).length, a.filter(u => PROP.includes(u.mov)).length, m.Rojo || 0, m.Verde || 0, m.Amarillo || 0, m.Naranja || 0, m.Rosa || 0, (m.Otro || 0) + (m['Gris oscuro'] || 0)] : []).concat(R.adm ? [[...new Set(a.map(u => u.fe).filter(Boolean))].join(', ')] : []));
        }
      }
    }
    const cols = ['Bloque', 'Riel', 'Rango', 'Unidades'].concat(R.propuesta ? ['Actual', 'Propuesta', 'Deroga', 'Homologa', 'Incorpora', 'Reasigna', 'A evaluar', 'No estándar'] : []).concat(R.adm ? ['F.E.'] : []);
    const g = cuenta(U, u => u.rango);
    const motivos = cuenta(noc, b => b.no_cuenta);
    const multi = U.filter(u => u.sls && new Set(u.sls).size > 1);
    const PA = porAutoridad(R), BA = R.bimeAnalisis || null, ord = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1]);
    const secAut = { titulo: PA.modo === 'autoridades' ? 'Unidades por autoridad superior' : 'Unidades por unidad de primer nivel', texto: 'Directas: dependen sin intermediarios. Total: todas las que están debajo en la cadena de dependencia; las de una subsecretaría también suman en la secretaría de la que depende.', cols: ['Autoridad', 'Rango', 'Depende de', 'Directas', 'Total', 'Por rango'], filas: PA.filas.map(f => [(f.nivel ? '— '.repeat(f.nivel) : '') + f.autoridad, f.rango, f.depende, f.directas, f.total, ord(f.porRango).map(([k, v]) => k + ' ' + v).join(' · ')]).concat(PA.directasOrganismo.length ? [['Dependen directamente de ' + (R.organismo || 'el ministerio u organismo'), '', '', PA.directasOrganismo.length, PA.directasOrganismo.length, ord(cuenta(PA.directasOrganismo, u => u.rango)).map(([k, v]) => k + ' ' + v).join(' · ')]] : []) };
    const secBime = BA ? [{ titulo: 'Naturaleza de las unidades (criterio 70/30) · fuente: BIME', texto: `Sustantivas: ${BA.sustantivas} (${BA.pctSust}%). Apoyo + Control: ${BA.apoyoControl} (${Math.round((100 - BA.pctSust) * 10) / 10}%). ` + (BA.cumple ? 'Cumple el criterio: al menos 70% de unidades sustantivas.' : 'No alcanza el 70% de unidades sustantivas.'), cols: ['Dato de la BIME', 'Valor', 'Unidades'], filas: [].concat(ord(BA.porClase).map(([k, v]) => ['Naturaleza (AO)', k, v]), ord(BA.porRyj).map(([k, v]) => ['Rango y jerarquía (BJ)', k, v]), ord(BA.porEsc).map(([k, v]) => ['Escalafón (BF)', k, v]), ord(BA.porFE).map(([k, v]) => ['Función ejecutiva (BM)', k, v])) }] : [];
    return {
      tool: 'org', titulo: 'Conteo de unidades organizativas', organismo: R.organismo, archivos: R.archivo ? [R.archivo] : [], t: R.fecha,
      fuente: R.bime ? 'Organigrama en PowerPoint leído por NEXO y BIME (estructura vigente)' : 'Organigrama en PowerPoint leído por NEXO (solo NEXO)',
      kpis: kp.concat([['Cuadre', R.cuadre ? 'Sí' : 'No'], ['Errores', ne], ['Alertas', na]]),
      secciones: [
        { titulo: 'Cómo se contó', texto: 'Cada unidad se cuenta una sola vez, aunque esté dibujada en varias diapositivas. El rango sale del riel donde está dibujada; en un riel compartido, de su denominación; si no alcanza, de la ficha del organismo' + (R.bime ? ' y de la BIME (estructura vigente)' : '') + '. No se cuentan las cajas grises de contexto, las de borde punteado (no son unidades organizativas), las notas grises de procedencia («Ex …»), la caja del organismo ni las autoridades que encabezan el organigrama.' + (R.propuesta ? ' Propuesta: actual = sin cambios + deroga + homologa + reasigna + a evaluar + otros colores; propuesta = sin cambios + homologa + incorpora + reasigna + a evaluar + otros colores.' : '') + `\nCuadre: ${R.cajas} cajas leídas = ${U.length - soloG} unidades + ${rep.length} repeticiones + ${noc.length} cajas que no son unidades.` },
        { titulo: 'Total por rango', cols: ['Rango', 'Unidades', 'Cómo se determinó'], filas: Object.entries(g).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v, Object.entries(cuenta(U.filter(u => u.rango === k), u => u.fuente)).map(([a, b]) => a + ' ' + b).join(' · ')]).concat([['Total', U.length, '']]) },
        { titulo: 'Conteo por riel y rango', cols, filas },
        secAut,
        ...secBime,
        { titulo: 'Unidades dibujadas en más de una diapositiva (se cuentan una vez)', cols: ['Unidad', 'Diapositivas', 'Motivo'], filas: multi.map(u => [u.t, [...new Set(u.sls)].join(', '), u.repetida === 'continuación' ? 'Continuación (flecha punteada)' : u.repetida === 'gris' ? 'Repetida en gris' : 'Repetida sin indicación de continuidad']) },
        { titulo: 'Cajas que no se cuentan', cols: ['Motivo', 'Cajas'], filas: Object.entries(motivos).sort((a, b) => b[1] - a[1]) },
        { titulo: 'Observaciones', cols: ['Tipo', 'Qué se detectó', 'Diap.', 'Unidad', 'Detalle', 'Qué revisar'], filas: A.map(a => [a.tipo, a.regla, a.sl, a.unidad, a.det, a.accion]) },
        { titulo: 'Listado de unidades', cols: ['N.º', 'Diap.', 'Unidad', 'Depende de', 'Riel', 'Rango', 'Procedencia'].concat(R.propuesta ? ['Movimiento'] : []), filas: U.map((u, i) => [i + 1, (u.sls || [u.sl]).join(', '), u.t, u.padre || '—', u.riel, u.rango, (u.proc || []).join('; ')].concat(R.propuesta ? [MOV_NOMBRE[u.mov] || u.mov] : [])) }
      ]
    };
  }
  const API = { porAutoridad, normBime, analisisBime, bimePorJurisdiccion, esAutoridad, informe, ACTUAL, PROP, leerPptx, contar, cruzarBime, movimiento, nz, denom, partesRiel, MOV_STD, MOV_NOMBRE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.NXConteo = API;
})(typeof window !== 'undefined' ? window : globalThis);
