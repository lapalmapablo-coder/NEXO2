/* Motor del Verificador de Organigramas vs BIME
 * Funciona en navegador (DOMParser, JSZip, XLSX globales) y en Node (inyectados).
 */
(function (root) {
  'use strict';

  // ---------- utilidades de texto ----------
  function stripAccents(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function clean(s) { return String(s == null ? '' : s).replace(/[ \s]+/g, ' ').trim(); }
  function key(s) { return stripAccents(clean(s)).toUpperCase().replace(/[^A-Z0-9Ñ]+/g, ' ').trim(); }
  function upperEs(s) { return clean(s).toLocaleUpperCase('es-AR'); }
  function bigrams(k) {
    const s = ' ' + k + ' ', set = new Map();
    for (let i = 0; i < s.length - 1; i++) { const b = s.substr(i, 2); set.set(b, (set.get(b) || 0) + 1); }
    return set;
  }
  function dice(a, b) {
    let inter = 0, na = 0, nb = 0;
    for (const v of a.values()) na += v;
    for (const v of b.values()) nb += v;
    for (const [k, v] of a) { const w = b.get(k); if (w) inter += Math.min(v, w); }
    return na + nb ? (2 * inter) / (na + nb) : 0;
  }
  // diff por palabras (LCS) -> [{t:'=',w},{t:'-',w},{t:'+',w}]
  function wordDiff(a, b) {
    const A = clean(a).split(' '), B = clean(b).split(' ');
    const n = A.length, m = B.length, L = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
      L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { out.push({ t: '=', w: A[i] }); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) out.push({ t: '-', w: A[i++] });
      else out.push({ t: '+', w: B[j++] });
    }
    while (i < n) out.push({ t: '-', w: A[i++] });
    while (j < m) out.push({ t: '+', w: B[j++] });
    return out;
  }

  // ---------- normas ----------
  function normYear(y) { y = +y; if (y < 100) y += y > 50 ? 1900 : 2000; return y; }
  function normType(t) {
    const k = key(t);
    if (/^(D|DEC|DECRETO|DNU|DECRETO DNU|DTO)$/.test(k) || k.startsWith('DECRETO')) return 'Decreto';
    if (/^(DA|D A|DECISION ADMINISTRATIVA)$/.test(k) || k.startsWith('DECISION ADM')) return 'Decisión Administrativa';
    if (k.startsWith('RES')) return 'Resolución';
    if (k.startsWith('DISP')) return 'Disposición';
    if (k.startsWith('LEY')) return 'Ley';
    return clean(t);
  }
  function normKey(type, num, year) { return normType(type) + ' ' + (+num) + '/' + normYear(year); }
  const NORM_RE = /\b(DNU|D\.?\s?A\.?|DECRETO(?:\s+DNU)?|DECISI[OÓ]N\s+ADMINISTRATIVA|RESOLUCI[OÓ]N(?:\s+CONJUNTA)?|RES\.?|DISPOSICI[OÓ]N|DISP\.?|LEY|DTO\.?|DEC\.?|D\.?)\s*(?:N\s?[°ºO]\.?\s*)?(\d{1,5})\s*\/\s*(\d{2,4})\b/gi;
  function findNorms(text) {
    const out = []; let m; NORM_RE.lastIndex = 0;
    while ((m = NORM_RE.exec(text))) {
      let t = m[1].toUpperCase().replace(/\s/g, '');
      if (t === 'DNU') t = 'Decreto';
      out.push({ key: normKey(t.replace(/\./g, '') === 'DA' ? 'DA' : t, m[2], m[3]), raw: m[0] });
    }
    return out;
  }
  function parseNestructura(s) {
    const out = []; if (!s) return out;
    const re = /\[([^\]]+)\]\(([^);\s]*)\)?/g; let m;
    while ((m = re.exec(String(s)))) {
      const name = clean(m[1]);
      const nm = /^(.*?)\s*(?:N[°º]\s*)?(\d+)\/(\d{2,4})\s*$/.exec(name.replace(/^Decreto DNU/i, 'Decreto'));
      out.push({ name, url: m[2], key: nm ? normKey(nm[1], nm[2], nm[3]) : name });
    }
    if (!out.length) String(s).split(';').map(clean).filter(Boolean).forEach(n => out.push({ name: n, url: '', key: n }));
    return out;
  }

  // ---------- jerarquías ----------
  const ABBR = {
    'DIRECCION NACIONAL GENERAL': 'DN/DG', 'DIRECCION NACIONAL': 'DN', 'DIRECCION GENERAL': 'DG',
    'DIRECCION PRIMER NIVEL OPERATIVO': 'D1NOP', 'DIRECCION SEGUNDO NIVEL OPERATIVO': 'D2NOP',
    'COORDINACION': 'Coord.', 'SUBSECRETARIA': 'Subsec.', 'SECRETARIA': 'Sec.', 'MINISTERIO': 'Ministerio',
    'UNIDAD DE AUDITORIA INTERNA': 'UAI', 'DEPARTAMENTO': 'Depto.', 'DIVISION': 'Div.',
    'COORDINACION GENERAL': 'Coord. Gral.', 'COORDINACION REGIONAL': 'Coord. Regional', 'AUDITORIA ADJUNTA UAI': 'A. Adj. UAI',
    'RESPONSABLE UAI': 'Resp. UAI', 'SUPERVISION UAI': 'Superv. UAI', 'DIRECCION': 'Dirección'
  };
  function abbr(j) { if (!j) return '(sin jerarquía)'; return ABBR[key(j)] || clean(j); }
  // categoría de banda gráfica
  function bandCat(s) {
    const k = key(s); if (!k) return null;
    if (/^SUBSEC/.test(k)) return 'SUBSEC';
    if (/^SECRET/.test(k)) return 'SEC';
    if (/^COORD.*(GRAL|GENERAL|REGIONAL)/.test(k)) return 'COORDGRAL';
    if (/^COORD/.test(k)) return 'COORD';
    if (/\bDN\b|\bDG\b|NACIONAL|GENERAL/.test(k)) return 'DN-DG';
    if (/^DIREC|^D1|^D2|NOP|OPERATIV/.test(k)) return 'DIR';
    if (/^DEPART/.test(k)) return 'DEPTO';
    return null;
  }
  function jerCat(j) {
    const k = key(j);
    if (k === 'SUBSECRETARIA') return 'SUBSEC';
    if (k === 'SECRETARIA') return 'SEC';
    if (k.startsWith('DIRECCION NACIONAL') || k.startsWith('DIRECCION GENERAL')) return 'DN-DG';
    if (k.includes('NIVEL OPERATIVO') || k === 'DIRECCION') return 'DIR';
    if (k === 'COORDINACION GENERAL' || k === 'COORDINACION REGIONAL') return 'COORDGRAL';
    if (k.startsWith('COORDINACION')) return 'COORD';
    if (k === 'DEPARTAMENTO') return 'DEPTO';
    return null;
  }

  // ---------- BIME ----------
  const COLS = { jurisdiccion: 'W', subjurisdiccion: 'Y', unidadsuperior: 'AA', idunidad: 'AB', unidad: 'AC', sigla: 'AD',
    nivel: 'AE', idreporta: 'AF', reportaa: 'AG', tipoadministracion: 'AI', jerarquia: 'AK', tipo: 'AM', clase: 'AO',
    nestructura: 'AS', idunidadsuperior: 'Z', fbaja: 'AV', cescalafon: 'BF', cryj: 'BJ', csuplemento: 'BM' };
  function parseBime(XLSX, data) {
    const wb = XLSX.read(data, { type: 'array', dense: true, cellDates: false, cellHTML: false, cellText: false, cellNF: false, cellStyles: false });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
    const head = (rows[0] || []).map(h => clean(h).toLowerCase());
    const idx = {};
    for (const [name, letter] of Object.entries(COLS)) {
      let i = head.indexOf(name);
      if (name === 'fbaja' && i < 0) i = head.indexOf('ufbaja');
      if (i < 0) i = XLSX.utils.decode_col(letter);
      idx[name] = i;
    }
    const byId = new Map();
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r]; if (!row) continue;
      const id = row[idx.idunidad]; const name = row[idx.unidad];
      if (id == null || name == null || byId.has(String(id))) continue;
      const u = {}; for (const k of Object.keys(COLS)) u[k] = row[idx[k]] == null ? '' : row[idx[k]];
      u.id = String(id); u.idreporta = String(u.idreporta); u.unidad = clean(u.unidad); u.reportaa = clean(u.reportaa);
      u.key = key(u.unidad); u.normas = parseNestructura(u.nestructura);
      byId.set(u.id, u);
    }
    return indexBime([...byId.values()], rows.length - 1);
  }
  function indexBime(units, rowCount) {
    const byId = new Map(units.map(u => [u.id, u]));
    const children = new Map();
    for (const u of units) { if (u.idreporta !== u.id) { if (!children.has(u.idreporta)) children.set(u.idreporta, []); children.get(u.idreporta).push(u); } }
    return { units, byId, children, rowCount: rowCount || units.length };
  }
  function subtree(bime, rootId, sameAdmin) {
    const r = bime.byId.get(rootId); if (!r) return [];
    const out = [], st = [r], seen = new Set();
    while (st.length) {
      const u = st.pop(); if (seen.has(u.id)) continue; seen.add(u.id);
      if (sameAdmin && u !== r && u.tipoadministracion !== r.tipoadministracion) continue;
      out.push(u); (bime.children.get(u.id) || []).forEach(c => st.push(c));
    }
    return out;
  }

  // ---------- PPTX ----------
  const A = 'a:', P = 'p:';
  function kids(el, name) { const o = []; if (!el) return o; for (let n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 1 && (!name || n.nodeName === name)) o.push(n); return o; }
  function kid(el, name) { return kids(el, name)[0] || null; }
  function path(el, ...names) { for (const n of names) { el = kid(el, n); if (!el) return null; } return el; }
  function num(el, a, d) { const v = el && el.getAttribute(a); return v == null || v === '' ? d : +v; }
  function readXfrm(x) {
    if (!x) return null;
    const off = kid(x, A + 'off'), ext = kid(x, A + 'ext'), cho = kid(x, A + 'chOff'), che = kid(x, A + 'chExt');
    return { x: num(off, 'x', 0), y: num(off, 'y', 0), w: num(ext, 'cx', 0), h: num(ext, 'cy', 0),
      rot: num(x, 'rot', 0) / 60000, fh: x.getAttribute('flipH') === '1', fv: x.getAttribute('flipV') === '1',
      cx: num(cho, 'x', 0), cy: num(cho, 'y', 0), cw: num(che, 'cx', 0), chh: num(che, 'cy', 0) };
  }
  function txt(el) {
    const body = kid(el, P + 'txBody'); if (!body) return { text: '', raw: '' };
    const paras = kids(body, A + 'p').map(p => {
      let s = '';
      for (const n of kids(p)) {
        if (n.nodeName === A + 'r' || n.nodeName === A + 'fld') { const t = kid(n, A + 't'); s += t ? (t.textContent || '') : ''; }
        else if (n.nodeName === A + 'br') s += '\n';
      }
      return s;
    });
    const raw = paras.join('\n').replace(/\n+$/,'');
    return { text: clean(raw.replace(/\n/g, ' ')), raw };
  }
  function colorOf(fillParent) {
    if (!fillParent) return null;
    if (kid(fillParent, A + 'noFill')) return 'none';
    const sf = kid(fillParent, A + 'solidFill'); if (!sf) return null;
    const c = kid(sf, A + 'srgbClr'); if (c) return '#' + c.getAttribute('val');
    const s = kid(sf, A + 'schemeClr'); if (s) return 'scheme:' + s.getAttribute('val');
    return null;
  }
  const LINE_GEOMS = /^(line|straightConnector1|bentConnector[2-5]|curvedConnector[2-5])$/;
  function rotPt(p, c, deg) {
    if (!deg) return p; const r = deg * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
    const dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * cs - dy * sn, c[1] + dx * sn + dy * cs];
  }
  function linePoints(geom, adj, f) {
    // puntos locales normalizados 0..1
    let pts;
    if (/^bentConnector2/.test(geom)) pts = [[0, 0], [1, 0], [1, 1]];
    else if (/^(bent|curved)Connector[345]/.test(geom)) { const a = adj == null ? 0.5 : adj; pts = [[0, 0], [a, 0], [a, 1], [1, 1]]; }
    else pts = [[0, 0], [1, 1]];
    const c = [f.x + f.w / 2, f.y + f.h / 2];
    return pts.map(([u, v]) => { if (f.fh) u = 1 - u; if (f.fv) v = 1 - v; return rotPt([f.x + u * f.w, f.y + v * f.h], c, f.rot); });
  }

  async function parsePptx(JSZip, Parser, data, fileName) {
    const zip = await JSZip.loadAsync(data);
    const parse = async p => { const f = zip.file(p); return f ? new Parser().parseFromString(await f.async('string'), 'application/xml') : null; };
    const pres = await parse('ppt/presentation.xml');
    const presRels = await parse('ppt/_rels/presentation.xml.rels');
    const relMap = {}; for (const r of presRels.getElementsByTagName('Relationship')) relMap[r.getAttribute('Id')] = r.getAttribute('Target');
    const sz = pres.getElementsByTagName(P + 'sldSz')[0];
    const W = num(sz, 'cx', 12192000), H = num(sz, 'cy', 6858000);
    const ids = [...pres.getElementsByTagName(P + 'sldId')];
    const slides = [];
    for (let si = 0; si < ids.length; si++) {
      const rid = ids[si].getAttribute('r:id');
      let target = relMap[rid]; if (!target) continue;
      target = target.replace(/^\/?ppt\//, '').replace(/^\//, '');
      const doc = await parse('ppt/' + target);
      if (!doc) continue;
      if (ids[si].getAttribute('show') === '0' || doc.documentElement.getAttribute('show') === '0') { slides.push({ index: si + 1, hidden: true, boxes: [], lines: [], texts: [], W, H }); continue; }
      const tree = doc.getElementsByTagName(P + 'spTree')[0];
      const boxes = [], lines = [], texts = [];
      const walk = (el, tf) => {
        for (const n of kids(el)) {
          const nm = n.nodeName;
          if (nm === P + 'grpSp') {
            const g = readXfrm(path(n, P + 'grpSpPr', A + 'xfrm'));
            let ntf = tf;
            if (g && g.cw && g.chh) {
              const sx = g.w / g.cw, sy = g.h / g.chh;
              ntf = (x, y, w, h) => tf(g.x + (x - g.cx) * sx, g.y + (y - g.cy) * sy, w * sx, h * sy);
            }
            walk(n, ntf);
          } else if (nm === P + 'sp' || nm === P + 'cxnSp') {
            const spPr = kid(n, P + 'spPr'); const xf = readXfrm(kid(spPr, A + 'xfrm')); if (!xf) continue;
            const [x, y, w, h] = tf(xf.x, xf.y, xf.w, xf.h); const f = Object.assign({}, xf, { x, y, w, h });
            const pg = kid(spPr, A + 'prstGeom'); const geom = pg ? pg.getAttribute('prst') : (kid(spPr, A + 'custGeom') ? 'custom' : '');
            const ln = kid(spPr, A + 'ln');
            const lnNo = ln && kid(ln, A + 'noFill');
            const dash = ln && kid(ln, A + 'prstDash') ? kid(ln, A + 'prstDash').getAttribute('val') : (ln && kid(ln, A + 'custDash') ? 'custom' : 'solid');
            const cnv = path(n, nm === P + 'sp' ? P + 'nvSpPr' : P + 'nvCxnSpPr', P + 'cNvPr');
            const id = cnv ? cnv.getAttribute('id') : '';
            const t = nm === P + 'sp' ? txt(n) : { text: '', raw: '' };
            if (nm === P + 'cxnSp' || (LINE_GEOMS.test(geom) && !t.text) || (geom === 'custom' && (w < 1 || h < 1) && !t.text)) {
              if (lnNo) continue;
              let adj = null; const gd = pg && kid(kid(pg, A + 'avLst'), A + 'gd'); if (gd) { const m = /val\s+(-?\d+)/.exec(gd.getAttribute('fmla') || ''); if (m) adj = +m[1] / 100000; }
              const pts = linePoints(geom || 'line', adj, f);
              lines.push({ id, pts, dashed: dash !== 'solid' });
            } else if (t.text) {
              const isTxBox = (path(n, P + 'nvSpPr', P + 'cNvSpPr') || { getAttribute: () => null }).getAttribute('txBox') === '1';
              let bx = x, by = y, bw = w, bh = h;
              if (Math.abs(xf.rot % 180) === 90) { bx = x + w / 2 - h / 2; by = y + h / 2 - w / 2; bw = h; bh = w; }
              boxes.push({ id, text: t.text, raw: t.raw, x: bx, y: by, w: bw, h: bh, rot: xf.rot, txBox: isTxBox,
                fill: colorOf(spPr), outline: lnNo ? 'none' : (ln ? colorOf(ln) || 'yes' : (geom ? 'theme' : 'none')), dash });
            }
            if (t.text) texts.push(t.text);
          } else if (nm === P + 'graphicFrame') {
            for (const tt of n.getElementsByTagName(A + 't')) texts.push(tt.textContent);
          }
        }
      };
      walk(tree, (x, y, w, h) => [x, y, w, h]);
      slides.push({ index: si + 1, boxes, lines, texts, W, H });
    }
    for (const s of slides) analyzeSlide(s);
    return { fileName, W, H, slides, normas: dedupeNorms(slides.flatMap(s => findNorms(s.texts.join(' \n ')).map(n => Object.assign(n, { slide: s.index })))) };
  }
  function dedupeNorms(list) {
    const m = new Map(); for (const n of list) { if (!m.has(n.key)) m.set(n.key, { key: n.key, raws: new Set(), slides: new Set() }); m.get(n.key).raws.add(n.raw); m.get(n.key).slides.add(n.slide); }
    return [...m.values()].map(n => ({ key: n.key, raws: [...n.raws], slides: [...n.slides] }));
  }

  // ---------- geometría: cajas + líneas -> dependencias ----------
  function clipSeg(p, q, b) { // Liang-Barsky, devuelve [t0,t1] o null
    let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
    const chk = (pp, qq) => { if (pp === 0) return qq >= 0; const r = qq / pp; if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
    if (chk(-dx, p[0] - b.x) && chk(dx, b.x + b.w - p[0]) && chk(-dy, p[1] - b.y) && chk(dy, b.y + b.h - p[1]) && t1 - t0 > 1e-9) return [t0, t1];
    return null;
  }
  function distPtRect(pt, b) { const dx = Math.max(b.x - pt[0], 0, pt[0] - (b.x + b.w)); const dy = Math.max(b.y - pt[1], 0, pt[1] - (b.y + b.h)); return Math.hypot(dx, dy); }
  function sideOf(pt, b) {
    const d = { top: Math.abs(pt[1] - b.y), bottom: Math.abs(pt[1] - (b.y + b.h)), left: Math.abs(pt[0] - b.x), right: Math.abs(pt[0] - (b.x + b.w)) };
    return Object.keys(d).reduce((a, c) => d[c] < d[a] ? c : a);
  }
  function distPtSeg(pt, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(pt[0] - (a[0] + t * dx), pt[1] - (a[1] + t * dy));
  }
  function segCross(p1, p2, p3, p4) {
    const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }
  const LEGEND_RE = /^(REFERENCIAS|UNIDADES (NUEVAS|HOMOLOGAD|QUE)|A EVALUAR)/;
  function analyzeSlide(s) {
    const W = s.W, TOL = W * 0.004;
    // etiquetas de banda: cajas angostas en el margen izquierdo
    s.bands = s.boxes.filter(b => b.x < W * 0.04 && b.w < W * 0.04 && b.h > b.w * 2).map(b => ({ text: b.text, y0: b.y, y1: b.y + b.h, cat: bandCat(b.text) }));
    const bandSet = new Set(s.bands.map(b => b.text));
    const cand = s.boxes.filter(b => !(b.x < W * 0.04 && b.w < W * 0.04 && b.h > b.w * 2) && !LEGEND_RE.test(key(b.text)) && b.w > 0 && b.h > 0);
    cand.forEach((b, i) => { b.i = i; });
    // segmentos sólidos
    const segs = [];
    for (const l of s.lines) { if (l.dashed) continue; for (let k = 0; k < l.pts.length - 1; k++) segs.push({ p: l.pts[k], q: l.pts[k + 1], line: l.id }); }
    // cortar segmentos por cajas
    const pieces = [];
    for (const sg of segs) {
      const cuts = [];
      for (const b of cand) { const c = clipSeg(sg.p, sg.q, b); if (c) cuts.push({ t0: c[0], t1: c[1], b }); }
      cuts.sort((a, b) => a.t0 - b.t0);
      let t = 0, startBox = null;
      const at = tt => [sg.p[0] + (sg.q[0] - sg.p[0]) * tt, sg.p[1] + (sg.q[1] - sg.p[1]) * tt];
      const len = Math.hypot(sg.q[0] - sg.p[0], sg.q[1] - sg.p[1]) || 1;
      for (const c of cuts) {
        if (c.t1 <= t) { continue; }
        if (c.t0 > t && (c.t0 - t) * len > TOL * 0.25) pieces.push({ a: at(t), b: at(c.t0), ba: startBox, bb: c.b, line: sg.line });
        startBox = c.b; t = Math.max(t, c.t1);
      }
      if (t < 1 && (1 - t) * len > TOL * 0.25) pieces.push({ a: at(t), b: at(1), ba: startBox, bb: null, line: sg.line });
    }
    // contactos de extremos libres con cajas cercanas
    for (const pc of pieces) {
      for (const end of ['a', 'b']) {
        const bk = end === 'a' ? 'ba' : 'bb'; if (pc[bk]) continue;
        let best = null, bd = TOL;
        for (const b of cand) { const d = distPtRect(pc[end], b); if (d <= bd) { bd = d; best = b; } }
        if (best) pc[bk] = best;
      }
    }
    // unir piezas (extremo sobre otra pieza)
    const par = pieces.map((_, i) => i); const f = i => par[i] === i ? i : (par[i] = f(par[i]));
    for (let i = 0; i < pieces.length; i++) for (let j = 0; j < pieces.length; j++) {
      if (i === j) continue; const A1 = pieces[i], B1 = pieces[j];
      for (const end of ['a', 'b']) {
        if (A1[end === 'a' ? 'ba' : 'bb']) continue; // extremo apoyado en caja no se une a otras líneas
        if (distPtSeg(A1[end], B1.a, B1.b) <= TOL) par[f(i)] = f(j);
      }
      // cruce interior (troncal que atraviesa un bus horizontal): se considera conexión
      if (i < j && segCross(A1.a, A1.b, B1.a, B1.b)) par[f(i)] = f(j);
    }
    const comps = new Map();
    pieces.forEach((pc, i) => { const r = f(i); if (!comps.has(r)) comps.set(r, { pieces: [], contacts: new Map() }); const c = comps.get(r); c.pieces.push(pc);
      for (const [end, bk] of [['a', 'ba'], ['b', 'bb']]) { const b = pc[bk]; if (!b) continue; if (!c.contacts.has(b.i)) c.contacts.set(b.i, { b, sides: new Set() }); c.contacts.get(b.i).sides.add(sideOf(pc[end], b)); } });
    const edges = [], loose = [], orphanTop = new Set();
    for (const c of comps.values()) {
      const cs = [...c.contacts.values()];
      if (cs.length < 2) { loose.push(c); continue; }
      let parent;
      const bottoms = cs.filter(x => x.sides.has('bottom'));
      const nonTop = cs.filter(x => !x.sides.has('top'));
      if (bottoms.length) parent = bottoms.reduce((a, x) => (x.b.y < a.b.y ? x : a));
      else if (!nonTop.length) { cs.forEach(x => orphanTop.add(x.b.i)); continue; }
      else {
        const minY = Math.min(...cs.map(x => x.b.y));
        const top = cs.filter(x => x.b.y - minY < x.b.h * 0.25);
        parent = top.reduce((a, x) => (x.b.w * x.b.h > a.b.w * a.b.h ? x : a));
      }
      for (const x of cs) if (x !== parent) edges.push({ child: x.b.i, parent: parent.b.i, via: [...x.sides].join('/'), lateral: !x.sides.has('top') });
    }
    // dedupe edges
    const seen = new Set(); s.edges = edges.filter(e => { const k = e.child + '>' + e.parent; if (seen.has(k)) return false; seen.add(k); return true; });
    s.units = cand;
    const connected = new Set(); s.edges.forEach(e => { connected.add(e.child); connected.add(e.parent); });
    cand.forEach(b => { b.connected = connected.has(b.i); const yc = b.y + b.h / 2; const band = s.bands.find(x => yc >= x.y0 && yc <= x.y1); b.band = band ? band.text : ''; b.bandCat = band ? band.cat : null; });
    s.pieces = pieces.map(p => ({ a: p.a, b: p.b }));
    s.looseCount = loose.length; s.orphanTop = [...orphanTop];
    s.isOrg = s.edges.length > 0;
  }

  // ---------- comparación ----------
  const UNIT_WORD = /^(MINISTERIO|SECRETAR|SUBSECRETAR|DIRECCI|COORDINACI|UNIDAD|OFICINA|GERENCIA|SUBGERENCIA|DEPARTAMENTO|DIVISI|AREA|ÁREA|CUERPO|INSTITUTO|AGENCIA|ADMINISTRACI|SERVICIO|ENTE|JEFATURA|VICEJEFATURA|PRESIDENCIA|VICEPRESIDENCIA|SUBDIRECCI|DELEGACI|INSPECCI|COMISI|CONSEJO|AUDITOR|SINDICATURA|SUPERINTENDENCIA|INTENDENCIA|ORGANISMO|PROGRAMA|SECCI|SECTOR|GABINETE|FONDO|ESCUELA|REGISTRO|TRIBUNAL|PROCURACI|ASESOR|OBSERVATORIO|CENTRO|ESTACI|DISTRITO|REGIONAL)/;

  function collectPpt(pptList) {
    // Consolida cajas de todas las diapositivas en nodos. Identidad = texto + texto del superior,
    // para distinguir unidades homónimas (p. ej. Coordinaciones Regionales de cada Centro Regional).
    const nodes = new Map();
    const mk = (id, k, pk) => { if (!nodes.has(id)) nodes.set(id, { id, key: k, pkey: pk, texts: new Map(), parents: new Map(), slides: [], bands: new Set(), dashed: false, connected: false }); return nodes.get(id); };
    for (const ppt of pptList) for (const s of ppt.slides) {
      if (!s.units || !s.isOrg) continue;
      const par = new Map(), multi = new Map();
      for (const e of s.edges) { if (!par.has(e.child)) par.set(e.child, e.parent); else { if (!multi.has(e.child)) multi.set(e.child, []); multi.get(e.child).push(e.parent); } }
      const idOf = i => { const b = s.units[i]; const p = par.get(i); return key(b.text) + '§' + (p != null ? key(s.units[p].text) : ''); };
      for (const b of s.units) {
        if (!b.connected && !UNIT_WORD.test(key(b.text))) continue;
        const id = idOf(b.i); b.nodeId = id;
        const p = par.get(b.i);
        const n = mk(id, key(b.text), p != null ? key(s.units[p].text) : '');
        n.texts.set(b.text, (n.texts.get(b.text) || 0) + 1);
        n.slides.push({ file: ppt.fileName, slide: s.index });
        if (b.bandCat) n.bands.add(b.bandCat + '|' + b.band);
        if (b.dash && b.dash !== 'solid') n.dashed = true;
        if (b.connected) n.connected = true;
        const ps = p != null ? [p].concat(multi.get(b.i) || []) : [];
        for (const pi of ps) {
          const pid = idOf(pi);
          if (!n.parents.has(pid)) n.parents.set(pid, { id: pid, key: key(s.units[pi].text), text: s.units[pi].text, slides: [] });
          n.parents.get(pid).slides.push(s.index);
        }
      }
    }
    // nodos sin superior: si hay un único nodo con el mismo texto y con superior, se fusionan
    for (const n of [...nodes.values()]) {
      if (n.pkey) continue;
      const same = [...nodes.values()].filter(x => x !== n && x.key === n.key);
      if (same.length === 1) { const t = same[0]; n.texts.forEach((v, k) => t.texts.set(k, (t.texts.get(k) || 0) + v)); t.slides.push(...n.slides); n.bands.forEach(b => t.bands.add(b)); nodes.delete(n.id); n.mergedInto = t.id; }
    }
    const alias = new Map(); for (const n of nodes.values()) for (const p of n.parents.values()) if (!nodes.has(p.id)) { const same = [...nodes.values()].filter(x => x.key === p.key); if (same.length === 1) alias.set(p.id, same[0].id); }
    for (const n of nodes.values()) {
      for (const [pid, p] of [...n.parents]) if (alias.has(pid)) { n.parents.delete(pid); const np = alias.get(pid); if (!n.parents.has(np)) n.parents.set(np, Object.assign(p, { id: np })); }
      n.text = [...n.texts.entries()].sort((a, b) => b[1] - a[1])[0][0];
      n.textVariants = [...n.texts.keys()];
      n.parentId = n.parents.size ? [...n.parents.keys()][0] : null;
    }
    for (const n of nodes.values()) { let d = 0, cur = n, seen = new Set(); while (cur && cur.parentId && !seen.has(cur.id) && d < 60) { seen.add(cur.id); cur = nodes.get(cur.parentId); d++; } n.depth = d; }
    return nodes;
  }

  function detectRoot(bime, nodes) {
    // NEXO: la raíz es la unidad de la BIME cuya dependencia abarca más unidades del organigrama
    // (entre homónimos y sus superiores); a igual cobertura, la más específica.
    const byKey = new Map(); for (const u of bime.units) { if (!byKey.has(u.key)) byKey.set(u.key, []); byKey.get(u.key).push(u); }
    const VC = (typeof self !== 'undefined' && self.VER_CRIT) || {}, same = VC.sameAdmin !== false;
    const pptKeys = new Set([...nodes.values()].map(n => n.key));
    const cand = new Map();
    for (const n of nodes.values()) for (const u of (byKey.get(n.key) || [])) {
      cand.set(u.id, u);
      let c = u, g = 0; while (g++ < 4) { const p = bime.byId.get(c.idreporta); if (!p || p === c) break; cand.set(p.id, p); c = p; }
    }
    let best = null;
    for (const u of cand.values()) {
      const sc = subtree(bime, u.id, same), ks = new Set(sc.map(x => x.key)); let cov = 0; pptKeys.forEach(k => { if (ks.has(k)) cov++; });
      if (!best || cov > best.cov || (cov === best.cov && sc.length < best.size)) best = { u, cov, size: sc.length };
    }
    if (!best || !best.cov) return { node: null, unit: null };
    const node = [...nodes.values()].filter(n => n.key === best.u.key).sort((a, b) => a.depth - b.depth)[0] || null;
    return { node, unit: best.u };
  }

  function lastNorm(u) {
    if (!u.normas.length) return null;
    const yr = n => { const m = /(\d+)\/(\d{4})$/.exec(n.key); return m ? (+m[2]) * 100000 + (+m[1]) : 0; };
    return u.normas.reduce((a, n) => (yr(n) >= yr(a) ? n : a));
  }

  function compare(bime, pptList, opts) {
    opts = opts || {};
    const VC = (typeof self !== 'undefined' && self.VER_CRIT) || {};
    const nodes = collectPpt(pptList);
    const det = detectRoot(bime, nodes);
    const rootId = opts.rootId || (det.unit && det.unit.id);
    let scope = rootId ? subtree(bime, rootId, opts.sameAdmin !== false) : [];
    if (opts.extraJurisdiccion) scope = bime.units.filter(u => u.jurisdiccion === opts.extraJurisdiccion);
    const scopeIds = new Set(scope.map(u => u.id));
    const scopeByKey = new Map(); for (const u of scope) { if (!scopeByKey.has(u.key)) scopeByKey.set(u.key, []); scopeByKey.get(u.key).push(u); }
    const allByKey = new Map(); for (const u of bime.units) { if (!allByKey.has(u.key)) allByKey.set(u.key, []); allByKey.get(u.key).push(u); }
    const scopeBig = scope.map(u => ({ u, bg: bigrams(u.key) }));
    const rootUnit = bime.byId.get(rootId);

    // nodo raíz del PPT y nodos de contexto superiores
    let rootNode = det.node;
    if (rootUnit && (!rootNode || rootNode.key !== rootUnit.key)) rootNode = [...nodes.values()].filter(n => n.key === rootUnit.key).sort((a, b) => a.depth - b.depth)[0] || null;
    const ancestors = []; if (rootNode) { let c = rootNode, g = 0; while (c && c.parentId && g++ < 60) { c = nodes.get(c.parentId); if (c) ancestors.push(c); } }
    const ancIds = new Set(ancestors.map(a => a.id));
    const nodeList = [...nodes.values()].filter(n => !ancIds.has(n.id)).sort((a, b) => a.depth - b.depth);
    const matchOf = new Map(); const used = new Map();
    const pick = (n, cands, how, score) => {
      const pu = n.parentId && matchOf.get(n.parentId) ? matchOf.get(n.parentId).u : null;
      const free = cands.filter(u => !used.has(u.id));
      let u = (pu && free.find(x => x.idreporta === pu.id)) || free.find(x => key(x.reportaa) === n.pkey) || free[0];
      let reused = false;
      if (!u) { u = (pu && cands.find(x => x.idreporta === pu.id)) || cands[0]; reused = true; }
      if (!u) return false;
      matchOf.set(n.id, { u, how, score, reused }); used.set(u.id, (used.get(u.id) || 0) + 1); return true;
    };
    if (rootNode && rootUnit) { matchOf.set(rootNode.id, { u: rootUnit, how: 'exacto' }); used.set(rootUnit.id, 1); }
    // 1) exacto, de arriba hacia abajo (el superior ya emparejado desambigua homónimos)
    for (const n of nodeList) { if (matchOf.has(n.id)) continue; const c = scopeByKey.get(n.key); if (c) pick(n, c, 'exacto'); }
    // 2) aproximado
    for (const n of nodeList) {
      if (matchOf.has(n.id)) continue;
      const bg = bigrams(n.key); const pu = n.parentId && matchOf.get(n.parentId) ? matchOf.get(n.parentId).u : null;
      let best = null, bs = 0;
      for (const x of scopeBig) { if (used.has(x.u.id)) continue; const d = dice(bg, x.bg) + (pu && x.u.idreporta === pu.id ? 0.08 : 0); if (d > bs) { bs = d; best = x.u; } }
      if (best && bs >= (VC.umbral || 0.74)) { matchOf.set(n.id, { u: best, how: 'aproximado', score: Math.min(1, bs) }); used.set(best.id, 1); }
    }
    // 3) homónimo fuera de la raíz con la misma dependencia que en el organigrama
    for (const n of nodeList) { if (matchOf.has(n.id)) continue; const other = allByKey.get(n.key); if (!other) continue;
      const pks = new Set([...n.parents.values()].map(p => p.key)); const same = other.find(x => x.reportaa && pks.has(key(x.reportaa)));
      if (same) { matchOf.set(n.id, { u: same, how: 'exacto' }); used.set(same.id, (used.get(same.id) || 0) + 1); } }
    const contexto = ancestors.map(a => a.text);
    const rows = [];
    for (const n of nodeList) {
      const m = matchOf.get(n.id);
      const row = { node: n, text: n.text, variants: n.textVariants, slides: [...new Set(n.slides.map(s => s.slide))], parentsPpt: [...n.parents.values()], unit: m ? m.u : null, how: m ? m.how : null, score: m ? m.score : null, issues: [] };
      if (!m) {
        const other = allByKey.get(n.key);
        if (other) { row.issues.push({ type: 'fuera', msg: 'Existe en la BIME, pero no depende de la unidad raíz elegida (' + (rootUnit ? rootUnit.unidad : 'sin raíz') + '). En la BIME: ' + other[0].jurisdiccion + ' › reporta a ' + other[0].reportaa }); row.outside = other[0]; }
        else row.issues.push({ type: 'noBime', msg: 'No se encontró en la BIME' });
        if (!n.connected) row.issues.push({ type: 'sinConexion', msg: 'Caja sin líneas de dependencia' });
        rows.push(row); continue;
      }
      const u = m.u;
      const expected = upperEs(u.unidad);
      row.expected = expected;
      if (n.text !== expected) {
        const sameNoAcc = stripAccents(n.text) === stripAccents(expected);
        row.issues.push({ type: 'denominacion', sub: sameNoAcc ? 'tildes' : 'texto', msg: sameNoAcc ? 'Diferencia de tildes' : 'Denominación distinta', diff: wordDiff(expected, n.text) });
      }
      if (n.textVariants.length > 1) row.issues.push({ type: 'variantes', msg: 'La unidad aparece escrita de ' + n.textVariants.length + ' formas en el PPT', variants: n.textVariants });
      if (m.reused) row.issues.push({ type: 'multiPadre', msg: 'La unidad está graficada más de una vez con distinto superior', ppt: [...n.parents.values()].map(p => p.text) });
      if (u.id === rootId) {
        row.expectedParent = u.reportaa;
        if (contexto.length && !contexto.some(t => key(t).includes(key(u.reportaa)))) row.issues.push({ type: 'dependencia', msg: 'Dependencia superior graficada distinta', ppt: contexto });
      } else {
        const expP = bime.byId.get(u.idreporta);
        const expKey = expP ? expP.key : key(u.reportaa);
        row.expectedParent = expP ? expP.unidad : u.reportaa;
        const ps = [...n.parents.values()];
        if (!ps.length) row.issues.push({ type: 'sinPadre', msg: 'En el organigrama no tiene línea hacia su superior' });
        else {
          const ok = ps.some(p => (matchOf.get(p.id) && expP && matchOf.get(p.id).u.id === expP.id) || (!matchOf.get(p.id) && p.key === expKey));
          if (!ok) row.issues.push({ type: 'dependencia', msg: 'Reporta distinto', ppt: ps.map(p => p.text) });
          if (ps.length > 1) row.issues.push({ type: 'multiPadre', msg: 'Graficada con más de un superior', ppt: ps.map(p => p.text + ' (diap. ' + p.slides.join(', ') + ')') });
        }
      }
      const bc = [...n.bands].map(b => b.split('|')); const jc = jerCat(u.jerarquia);
      if (bc.length && jc && !bc.some(b => b[0] === jc)) row.issues.push({ type: 'rango', msg: 'Graficada en la banda «' + bc.map(b => b[1]).join(' / ') + '» y en la BIME es ' + u.jerarquia });
      if (n.dashed) row.issues.push({ type: 'info', msg: 'Caja con borde punteado' });
      rows.push(row);
    }
    if (VC.off) for (const rw of rows) rw.issues = rw.issues.filter(i => !VC.off[i.type]);
    const matchedIds = new Set(rows.filter(r => r.unit).map(r => r.unit.id));
    // Reglas de graficación: unidades que no se grafican si no tienen unidades a cargo
    const NO_GRAF = VC.noGraf && VC.noGraf.length ? new RegExp('^(' + VC.noGraf.map(k => key(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')') : /^UNIDAD GABINETE DE ASESORES/;
    const sinGraficar = scope.filter(u => !matchedIds.has(u.id) && NO_GRAF.test(u.key) && !(bime.children.get(u.id) || []).some(c => scopeIds.has(c.id)));
    const sinGrafIds = new Set(sinGraficar.map(u => u.id));
    const missing = scope.filter(u => !matchedIds.has(u.id) && !sinGrafIds.has(u.id)).map(u => {
      const bg = bigrams(u.key); let best = null, bs = 0;
      for (const r of rows) if (!r.unit) { const d = dice(bg, bigrams(r.node.key)); if (d > bs) { bs = d; best = r; } }
      return { unit: u, suggestion: best && bs > 0.55 ? { text: best.text, score: bs } : null };
    });

    if (VC.off && VC.off.faltantes) missing.length = 0;
    // normas
    const pptNorms = new Map(); for (const p of pptList) for (const nm of p.normas) { if (!pptNorms.has(nm.key)) pptNorms.set(nm.key, { key: nm.key, raws: new Set(), where: [] }); const x = pptNorms.get(nm.key); nm.raws.forEach(r => x.raws.add(r)); x.where.push(p.fileName + ' diap. ' + nm.slides.join(', ')); }
    const bimeNorms = new Map();
    for (const u of scope) for (const nm of u.normas) { if (!bimeNorms.has(nm.key)) bimeNorms.set(nm.key, { key: nm.key, name: nm.name, url: nm.url, units: [], asLast: 0 }); bimeNorms.get(nm.key).units.push(u); }
    for (const u of scope) { const l = lastNorm(u); u._last = l; if (l && bimeNorms.has(l.key)) bimeNorms.get(l.key).asLast++; }
    const normRows = [...new Set([...pptNorms.keys(), ...bimeNorms.keys()])].map(k => ({ key: k, ppt: pptNorms.get(k) || null, bime: bimeNorms.get(k) || null }))
      .sort((a, b) => { const y = s => { const m = /(\d+)\/(\d{4})$/.exec(s); return m ? +m[2] * 1e5 + +m[1] : 0; }; return y(b.key) - y(a.key); });

    // cantidades
    const isAuth = u => /^(MINISTERIO|SECRETARIA|SUBSECRETARIA|JEFATURA|VICEJEFATURA|PRESIDENCIA|VICEPRESIDENCIA|ORGANISMO|SECRETARIA GENERAL|SECRETARIA EJECUTIVA)$/.test(key(u.jerarquia)) || u.id === rootId;
    const especiales = scope.filter(u => !isAuth(u) && clean(u.tipo));
    const units = scope.filter(u => !isAuth(u) && !clean(u.tipo));
    const counts = { total: scope.length, autoridades: scope.filter(isAuth), unidades: units.length,
      especiales, porClase: {}, porJer: {}, cruz: {}, porSuperior: {}, porRyj: {}, porEsc: {}, porFE: {} };
    for (const u of units) {
      const c = clean(u.clase) || '(sin clase)', j = abbr(u.jerarquia);
      counts.porClase[c] = (counts.porClase[c] || 0) + 1; counts.porJer[j] = (counts.porJer[j] || 0) + 1;
      counts.cruz[j] = counts.cruz[j] || {}; counts.cruz[j][c] = (counts.cruz[j][c] || 0) + 1;
      const sup = clean(u.unidadsuperior) || '(sin unidad superior)';
      counts.porSuperior[sup] = counts.porSuperior[sup] || {}; counts.porSuperior[sup][j] = (counts.porSuperior[sup][j] || 0) + 1;
    }
    // rango y jerarquía (BJ), escalafón (BF) y función ejecutiva (BM), sobre todo el alcance (incluye autoridades)
    for (const u of scope) {
      const ryj = clean(u.cryj) || '(sin dato)', esc = clean(u.cescalafon) || '(sin dato)', fe = clean(u.csuplemento) || (/SINEP/i.test(esc) ? '(sin F.E.)' : '');
      counts.porRyj[ryj] = (counts.porRyj[ryj] || 0) + 1; counts.porEsc[esc] = (counts.porEsc[esc] || 0) + 1;
      if (fe) counts.porFE[fe] = (counts.porFE[fe] || 0) + 1;
    }
    // conteo del lado PPT (unidades graficadas emparejadas)
    counts.ppt = { graficadas: rows.length, emparejadas: rows.filter(r => r.unit).length };

    const summary = {
      ok: rows.filter(r => r.unit && !r.issues.some(i => i.type !== 'info')).length,
      denominacion: rows.filter(r => r.issues.some(i => i.type === 'denominacion')).length,
      dependencia: rows.filter(r => r.issues.some(i => i.type === 'dependencia' || i.type === 'multiPadre' || i.type === 'sinPadre')).length,
      rango: rows.filter(r => r.issues.some(i => i.type === 'rango')).length,
      sobrantes: rows.filter(r => !r.unit).length,
      faltantes: missing.length,
      normasNoCitadas: (VC.off && VC.off.normas) ? 0 : normRows.filter(n => n.bime && n.bime.asLast && !n.ppt).length
    };
    return { root: rootUnit, detectedRoot: det, contexto, scope, rows, missing, sinGraficar, normRows, counts, summary };
  }


  // ---------- comparación entre dos cortes de la BIME ----------
  function orgOf(bime, u) {
    // organismo = jurisdicción (+ subjurisdicción) para Administración Central; para el resto, la unidad más alta
    // de la cadena de dependencia con el mismo tipo de administración y jurisdicción.
    if (key(u.tipoadministracion) === 'ADMINISTRACION CENTRAL') {
      const sj = clean(u.subjurisdiccion);
      return { id: 'AC|' + u.jurisdiccion + '|' + sj, nombre: sj || u.jurisdiccion, jurisdiccion: u.jurisdiccion, tipo: 'Administración Central' };
    }
    let cur = u, g = 0;
    while (g++ < 40) {
      const p = bime.byId.get(cur.idreporta);
      if (!p || p === cur || p.tipoadministracion !== u.tipoadministracion || p.jurisdiccion !== u.jurisdiccion) break;
      cur = p;
    }
    return { id: 'OR|' + cur.id, nombre: cur.unidad, jurisdiccion: u.jurisdiccion, tipo: clean(u.tipoadministracion) };
  }
  function diffBime(A, B) {
    // A = corte anterior, B = corte nuevo
    const changes = [];
    const orgsA = new Map(), orgsB = new Map();
    const oA = u => { if (!orgsA.has(u.id)) orgsA.set(u.id, orgOf(A, u)); return orgsA.get(u.id); };
    const oB = u => { if (!orgsB.has(u.id)) orgsB.set(u.id, orgOf(B, u)); return orgsB.get(u.id); };
    const nk = u => new Set(u.normas.map(n => n.key));
    const parentName = (b, u) => { const p = b.byId.get(u.idreporta); return p ? p.unidad : u.reportaa; };
    const goneA = [], newB = [];
    for (const a of A.units) {
      const b = B.byId.get(a.id);
      if (!b) { goneA.push(a); continue; }
      const org = oB(b), base = { org, id: b.id, unidad: b.unidad };
      if (a.unidad !== b.unidad) changes.push(Object.assign({ tipo: 'denominacion', antes: a.unidad, ahora: b.unidad }, base));
      const pa = parentName(A, a), pb = parentName(B, b);
      if (a.idreporta !== b.idreporta || key(pa) !== key(pb)) {
        if (a.idreporta !== b.idreporta) changes.push(Object.assign({ tipo: 'dependencia', antes: pa, ahora: pb }, base));
      }
      if (clean(a.jerarquia) !== clean(b.jerarquia)) changes.push(Object.assign({ tipo: 'rango', antes: a.jerarquia, ahora: b.jerarquia }, base));
      if (clean(a.clase) !== clean(b.clase)) changes.push(Object.assign({ tipo: 'clase', antes: a.clase, ahora: b.clase }, base));
      if (a.jurisdiccion !== b.jurisdiccion || clean(a.tipoadministracion) !== clean(b.tipoadministracion)) changes.push(Object.assign({ tipo: 'jurisdiccion', antes: a.jurisdiccion + ' · ' + a.tipoadministracion, ahora: b.jurisdiccion + ' · ' + b.tipoadministracion }, base));
      const na = nk(a), added = b.normas.filter(n => !na.has(n.key));
      if (added.length) changes.push(Object.assign({ tipo: 'norma', antes: (lastNorm(a) || {}).key || '', ahora: added.map(n => n.name).join(' · '), normas: added }, base));
    }
    for (const b of B.units) if (!A.byId.has(b.id)) newB.push(b);
    // altas y bajas con el mismo nombre y superior = cambio de identificador (re-alta)
    const goneByKey = new Map(); goneA.forEach(a => { const k = a.key + '§' + key(parentName(A, a)); if (!goneByKey.has(k)) goneByKey.set(k, []); goneByKey.get(k).push(a); });
    for (const b of newB) {
      const k = b.key + '§' + key(parentName(B, b)); const g = goneByKey.get(k);
      const base = { org: oB(b), id: b.id, unidad: b.unidad };
      if (g && g.length) { const a = g.shift(); a._paired = true; changes.push(Object.assign({ tipo: 'reid', antes: 'id ' + a.id, ahora: 'id ' + b.id }, base)); continue; }
      changes.push(Object.assign({ tipo: 'alta', antes: '', ahora: b.jerarquia + ' · reporta a ' + parentName(B, b), norma: (lastNorm(b) || {}).key || '' }, base));
    }
    for (const a of goneA) if (!a._paired) changes.push({ tipo: 'baja', org: oA(a), id: a.id, unidad: a.unidad, antes: a.jerarquia + ' · reportaba a ' + parentName(A, a), ahora: '' });
    // agrupar por organismo
    const orgs = new Map();
    const ensure = o => { if (!orgs.has(o.id)) orgs.set(o.id, Object.assign({ cambios: [], cuenta: {}, normasNuevas: new Map() }, o)); return orgs.get(o.id); };
    for (const c of changes) {
      const o = ensure(c.org); o.cambios.push(c); o.cuenta[c.tipo] = (o.cuenta[c.tipo] || 0) + 1;
      if (c.normas) c.normas.forEach(n => o.normasNuevas.set(n.key, n));
      if (c.tipo === 'alta') { const u = B.byId.get(c.id); const l = u && lastNorm(u); if (l) o.normasNuevas.set(l.key, l); }
    }
    // totales de unidades por organismo en cada corte
    const tot = (bime, f) => { const m = new Map(); bime.units.forEach(u => { const o = f(u); m.set(o.id, (m.get(o.id) || 0) + 1); }); return m; };
    const tA = tot(A, oA), tB = tot(B, oB);
    const allOrgIds = new Set([...tA.keys(), ...tB.keys()]);
    for (const o of orgs.values()) { o.antes = tA.get(o.id) || 0; o.ahora = tB.get(o.id) || 0; o.total = o.cambios.length; o.normasNuevas = [...o.normasNuevas.values()]; }
    const lista = [...orgs.values()].sort((x, y) => y.total - x.total);
    const resumen = { organismos: allOrgIds.size, conCambios: lista.length, cambios: changes.length, porTipo: {} };
    changes.forEach(c => resumen.porTipo[c.tipo] = (resumen.porTipo[c.tipo] || 0) + 1);
    resumen.unidadesAntes = A.units.length; resumen.unidadesAhora = B.units.length;
    return { lista, changes, resumen };
  }

  const api = { diffBime, orgOf, parseBime, indexBime, lastNorm, parsePptx, compare, subtree, key, clean, upperEs, abbr, findNorms, parseNestructura, wordDiff, jerCat, bandCat };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OrgEngine = api;
})(typeof self !== 'undefined' ? self : this);
