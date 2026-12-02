/* NEXO · Sistema DNDO — datos de ejemplo para la demostración.
   Ficticios: no corresponden a la estructura vigente del MDyTE. Se cargan y se quitan desde Inicio (administrador). */
(function () {
  'use strict';
  const M = 'MINISTERIO DE DESREGULACIÓN Y TRANSFORMACIÓN DEL ESTADO', SGA = 'SUBSECRETARÍA DE GESTIÓN ADMINISTRATIVA',
    STE = 'SECRETARÍA DE TRANSFORMACIÓN DEL ESTADO Y FUNCIÓN PÚBLICA', SRE = 'SUBSECRETARÍA DE REFORMA ESTATAL',
    SD = 'SECRETARÍA DE DESREGULACIÓN', SSD = 'SUBSECRETARÍA DE SIMPLIFICACIÓN Y DESREGULACIÓN', SRS = 'SUBSECRETARÍA DE REFORMAS ESTRUCTURALES';
  const UAI = 'UNIDAD DE AUDITORÍA INTERNA', DGAJ = 'DIRECCIÓN GENERAL DE ASUNTOS JURÍDICOS', DGA = 'DIRECCIÓN GENERAL DE ADMINISTRACIÓN',
    DGRH = 'DIRECCIÓN GENERAL DE RECURSOS HUMANOS', DNDO = 'DIRECCIÓN NACIONAL DE DISEÑO ORGANIZACIONAL', DNSN = 'DIRECCIÓN NACIONAL DE SIMPLIFICACIÓN NORMATIVA',
    DAR = 'DIRECCIÓN DE ANÁLISIS REGULATORIO', CDIC = 'COORDINACIÓN DE DICTÁMENES', DEO = 'DIRECCIÓN DE ESTRUCTURAS ORGANIZATIVAS', CGD = 'COORDINACIÓN DE GESTIÓN DOCUMENTAL';
  const JUR = 'Jurisdicción (MDyTE)';
  const nz = s => (s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const hace = (d, h) => new Date(Date.now() - d * 864e5 - (h || 0) * 36e5).toISOString();
  const cp = o => JSON.parse(JSON.stringify(o));

  /* ---------------- Revisión: estructura con cambios propuestos por la jurisdicción ---------------- */
  const U = (id, n, anexo, path, name, resp, acc) => ({ id, n, anexo, path, name, resp, acc, st: '', o: { path: [...path], name, resp, acc: [...acc], anexo } });
  function unidades() {
    const L = [
      U('ej1', 1, 'II', [M], UAI, 'Examinar en forma independiente, objetiva, sistemática y amplia el funcionamiento del sistema de control interno del Ministerio, en los términos de la Ley N° 24.156 de Administración Financiera y de los Sistemas de Control del Sector Público Nacional.',
        ['Elaborar el planeamiento anual de la auditoría interna y someterlo a la aprobación de la máxima autoridad del Ministerio y de la SINDICATURA GENERAL DE LA NACIÓN.', 'Verificar el cumplimiento de las políticas, planes y procedimientos establecidos por la autoridad superior.', 'Evaluar la economía, eficiencia y eficacia de las operaciones del Ministerio.', 'Informar a la máxima autoridad y a la SINDICATURA GENERAL DE LA NACIÓN sobre los resultados de las auditorías realizadas.', 'Asesorar a la autoridad superior en materia de control interno.']),
      U('ej2', 2, 'II', [M], DGAJ, 'Ejercer el servicio jurídico permanente del Ministerio y la representación judicial del ESTADO NACIONAL en los asuntos de su competencia.',
        ['Dictaminar en los proyectos de actos administrativos del Ministerio.', 'Intervenir en los proyectos de leyes, decretos y resoluciones que propicie el Ministerio.', 'Representar y patrocinar al ESTADO NACIONAL en los juicios en que el Ministerio sea parte.', 'Coordinar la sustanciación de los sumarios administrativos.', 'Emitir opinión sobre la interpretación de las normas aplicables en el ámbito del Ministerio.']),
      U('ej3', 3, 'II', [M, SGA], DGA, 'Dirigir la gestión económica, financiera, patrimonial, presupuestaria y contable del Ministerio.',
        ['Elaborar el anteproyecto de presupuesto del Ministerio.', 'Gestionar la ejecución presupuestaria, contable y financiera.', 'Supervisar los procesos de contratación de bienes y servicios.', 'Administrar el patrimonio del Ministerio.', 'Elaborar los estados contables y la cuenta de inversión.']),
      U('ej4', 4, 'II', [M, SGA], DGRH, 'Gestionar la administración de los recursos humanos del Ministerio y el desarrollo de su carrera, de acuerdo con la normativa vigente.',
        ['Administrar el régimen de liquidación de haberes.', 'Gestionar los procesos de selección de personal.', 'Diseñar e implementar el plan anual de capacitación.', 'Elaborar la información estadística sobre la dotación del Ministerio.', 'Intervenir en las relaciones laborales con las entidades gremiales.']),
      U('ej5', 5, 'II', [M, STE, SRE], DNDO, 'Asistir a la Subsecretaría en el diseño de las estructuras organizativas de la Administración Pública Nacional.',
        ['Analizar los proyectos de estructuras organizativas de primer y segundo nivel operativo de las jurisdicciones y entidades de la Administración Pública Nacional.', 'Elaborar los dictámenes técnicos sobre las propuestas de modificación de estructuras organizativas.', 'Proponer criterios y pautas para el diseño de las estructuras organizativas.', 'Mantener actualizada la base de información de estructuras organizativas de la Administración Pública Nacional.', 'Asistir técnicamente a las jurisdicciones en la elaboración de sus propuestas de estructura.']),
      U('ej7', 7, 'II', [M, SD, SRS], DAR, 'Analizar el impacto económico y social de las regulaciones vigentes y propuestas en el ámbito de la Subsecretaría.',
        ['Elaborar los informes de análisis de impacto regulatorio.', 'Proponer indicadores para evaluar los efectos de las regulaciones.', 'Elaborar estudios comparados sobre marcos regulatorios.', 'Asistir técnicamente en la evaluación de propuestas de reforma estructural.', 'Mantener actualizado el registro de análisis regulatorios realizados.']),
      U('ej8', 8, 'IV', [M, DGAJ], CDIC, '',
        ['Elaborar los proyectos de dictamen jurídico que le encomiende la Dirección General.', 'Analizar los antecedentes normativos de los asuntos sometidos a dictamen.', 'Llevar el registro de los dictámenes emitidos.', 'Elaborar los informes de seguimiento de los plazos de los asuntos en trámite.', 'Proponer criterios de unificación de la doctrina jurídica del Ministerio.']),
      U('ej9', 9, 'IV', [M, DNDO], DEO, '',
        ['Elaborar los análisis técnicos de los proyectos de estructura organizativa.', 'Elaborar los organigramas de las jurisdicciones y entidades.', 'Verificar la correspondencia entre los organigramas y las planillas anexas de las normas de estructura.', 'Mantener actualizado el registro de unidades organizativas.', 'Elaborar informes periódicos sobre la evolución de las estructuras organizativas.']),
      U('ej10', 10, 'IV', [M, DGA], CGD, '',
        ['Organizar el registro y archivo de la documentación del Ministerio.', 'Gestionar la mesa de entradas, salidas y notificaciones.', 'Elaborar los procedimientos de gestión documental.', 'Administrar el archivo intermedio del Ministerio.', 'Elaborar los informes de gestión documental.'])
    ];
    // cambios propuestos por la jurisdicción
    const d = L.find(u => u.id === 'ej5');
    d.resp = 'Asistir a la Subsecretaría en el diseño, análisis y evaluación de las estructuras organizativas de la Administración Pública Nacional, y en la definición de los criterios técnicos para su elaboración y aprobación.';
    d.acc = [d.acc[0], d.acc[1], 'Elaborar y mantener actualizado el catálogo de criterios técnicos para la redacción de las responsabilidades primarias y acciones.', d.acc[3], d.acc[4], 'Relevar las propuestas de modificación de estructura remitidas por las jurisdicciones.'];
    const e = L.find(u => u.id === 'ej9');
    e.acc = e.acc.concat(['Elaborar el conteo de unidades organizativas por rango y su correspondencia con el Nomenclador de Funciones Ejecutivas.']);
    L.find(u => u.id === 'ej10').st = 'del';
    L.splice(5, 0, { id: 'ej6', n: 6, anexo: 'II', path: [M, SD, SSD], name: DNSN, st: 'new', o: null,
      resp: 'Asistir a la Subsecretaría en la identificación, análisis y propuesta de derogación o simplificación de las normas que impongan cargas innecesarias a los ciudadanos y a las empresas.',
      acc: ['Elaborar el inventario de normas sujetas a revisión.', 'Proponer proyectos de normas de simplificación y derogación.', 'Elaborar los informes de impacto de las medidas de simplificación adoptadas.', 'Coordinar con las jurisdicciones la revisión de sus regímenes normativos, a fin de reducir trámites.', 'Evaluar los resultados de las medidas de simplificación adoptadas.'] });
    return L;
  }
  const objetivos = () => ({
    [nz(SRE)]: '1. Asistir al Secretario en el diseño de las políticas de reforma y reorganización de la Administración Pública Nacional.\n2. Entender en el análisis y la aprobación técnica de las estructuras organizativas de la Administración Pública Nacional.\n3. Proponer criterios y estándares para el diseño organizacional del Sector Público Nacional.',
    [nz(SSD)]: '1. Asistir al Secretario en la identificación de las normas que impongan cargas regulatorias innecesarias.\n2. Proponer medidas de simplificación normativa y administrativa.\n3. Evaluar el impacto de las regulaciones en la actividad económica.',
    [nz(SRS)]: '1. Asistir al Secretario en el diseño de las reformas estructurales de la economía.\n2. Analizar el impacto de las regulaciones vigentes y propuestas.',
    [nz(SGA)]: '1. Entender en la gestión presupuestaria, financiera, contable y patrimonial del Ministerio.\n2. Entender en la administración de los recursos humanos del Ministerio.',
    [nz(M)]: '1. Asistir al Ministro en el control interno y en el asesoramiento jurídico del Ministerio.'
  });
  const CLAVES_CRITERIOS = ['cf', 'cr', 'tv', 'sx', 'vb', 'ctl', 'crit', 'critMod', 'critPor', 'rules'];
  function revision() {
    const prev = NX.ls.get('dndo_sis_nexo', null);
    if (prev && !prev.ejemplo) NX.ls.set('dndo_sis_nexo_respaldo', prev);
    const S = { ejemplo: true, units: unidades(), obj: objetivos(), normAt: hace(3), nmsg: 'Objetivos de ejemplo cargados para la demostración.', fin: null,
      log: [
        { t: hace(1, 2), u: JUR, id: 'ej5', un: DNDO, f: 'Responsabilidad primaria', a: '', b: 'Modificó la responsabilidad primaria' },
        { t: hace(1, 2), u: JUR, id: 'ej5', un: DNDO, f: 'Acciones', a: '', b: 'Modificó las acciones' },
        { t: hace(1, 1), u: JUR, id: 'ej6', un: DNSN, f: 'Unidad', a: '', b: 'Incorporación de unidad' },
        { t: hace(1, 1), u: JUR, id: 'ej10', un: CGD, f: 'Unidad', a: '', b: 'Baja solicitada' },
        { t: hace(0, 20), u: JUR, id: 'ej9', un: DEO, f: 'Acciones', a: '', b: 'Modificó las acciones' },
        { t: hace(4), u: 'admin', id: '', un: 'MDyTE - Anexo II (ejemplo).docx', f: 'Importación', a: '', b: '6 unidades (Anexo II)' },
        { t: hace(4), u: 'admin', id: '', un: 'MDyTE - Anexo IV (ejemplo).docx', f: 'Importación', a: '', b: '3 unidades (Anexo IV)' }],
      cm: [
        { t: hace(1, 2), u: JUR, id: 'ej5', text: 'Justificación: se amplía la responsabilidad primaria para incorporar la definición de criterios técnicos de diseño organizacional.' },
        { t: hace(1, 1), u: JUR, id: 'ej6', text: 'Justificación: se crea la Dirección Nacional para concentrar la agenda de simplificación normativa del Ministerio.' },
        { t: hace(1, 1), u: JUR, id: 'ej10', text: 'Justificación: sus funciones pasan a la Dirección General de Administración.' }],
      libD: [], fbD: [], tab: 'est', fc: true, ex: { 0: true, 1: true, 2: true, 3: true, 4: true, 5: true, 6: true } };
    if (prev) CLAVES_CRITERIOS.forEach(k => { if (prev[k] != null) S[k] = prev[k]; });
    NX.ls.set('dndo_sis_nexo', S);
  }

  /* ---------------- Control Cruzado: control de anexos con hallazgos ---------------- */
  const ARCH = { I: 'MDyTE - Anexo I (ejemplo).pptx', II: 'MDyTE - Anexo II (ejemplo).docx', III: 'MDyTE - Anexo III (ejemplo).pptx', IV: 'MDyTE - Anexo IV (ejemplo).docx', V: 'MDyTE - Anexo V NFE (ejemplo).docx' };
  const AN = { I: 'Anexo I', II: 'Anexo II', III: 'Anexo III', IV: 'Anexo IV', V: 'Anexo V (NFE)', G: 'General' };
  const H = (o) => Object.assign({ sev: 'Error', archivo: 'G', categoria: '', unidad: '', problema: '', detalle: '', esperado: '', encontrado: '', ubic: '', buscar: '', orden: 0 }, o);
  function controlCruzado() {
    const hallazgos = [
      H({ archivo: 'I', categoria: 'Denominación', unidad: DNDO, problema: 'Denominación distinta a la del Anexo II', detalle: '«ORGANIZACIONAL» → «ORGANIZATIVO» (palabra distinta).', esperado: DNDO, encontrado: 'DIRECCIÓN NACIONAL DE DISEÑO ORGANIZATIVO', ubic: 'Diapositiva 3 · ANEXO Ia · referencia: Anexo II, unidad N.º 5', buscar: 'DIRECCIÓN NACIONAL DE DISEÑO ORGANIZATIVO', orden: 3000 }),
      H({ archivo: 'II', sev: 'Error', categoria: 'Formato de denominación', unidad: 'DIRECCIÓN GENERAL DE RECURSOS  HUMANOS', problema: 'Doble espacio entre palabras', detalle: 'En la denominación de la unidad.', esperado: DGRH, encontrado: 'DIRECCIÓN GENERAL DE RECURSOS  HUMANOS', ubic: 'Encabezado de «' + DGRH + '»', orden: 40 }),
      H({ archivo: 'II', sev: 'Advertencia', categoria: 'Formato de encabezamiento', unidad: DAR, problema: 'Encabezado más extenso de lo necesario', detalle: 'Sobra parte de la ruta: la unidad anterior («' + DNSN + '») ya comparte «' + SD + '», así que el encabezado arranca ahí.', esperado: [SD, SRS, DAR].join('\n'), encontrado: [M, SD, SRS, DAR].join('\n'), lineas: true, ubic: 'Unidad N.º 7 · encabezado de «' + DAR + '»', orden: 70 }),
      H({ archivo: 'III', categoria: 'Unidades faltantes', unidad: CDIC, problema: 'Falta en el organigrama (Anexo III)', detalle: 'La unidad está en el Anexo IV y no está graficada en el Anexo III. Debería colgar de «' + DGAJ + '».', ubic: 'Referencia: Anexo IV, unidad N.º 1', orden: 99999 }),
      H({ archivo: 'I', sev: 'Advertencia', categoria: 'Rango y riel', unidad: DAR, problema: 'Riel no acorde a la denominación', detalle: 'Está ubicada en el riel DN-DG (rango DN / DG, F.E. I) pero su denominación corresponde a D1NOP. Verificar la ubicación o la denominación.', ubic: 'Diapositiva 4 · ANEXO Ia', orden: 4000 }),
      H({ archivo: 'V', categoria: 'Unidades faltantes', unidad: DAR, problema: 'Falta en el NFE', detalle: 'Está en el Anexo II y no tiene F.E. asignada en el NFE. Toda unidad de los Anexos II y IV debe figurar en el NFE. Debería ir bajo «' + SRS + '».', ubic: 'Referencia: Anexo II, unidad N.º 7', orden: 500070 }),
      H({ archivo: 'V', sev: 'Advertencia', categoria: 'Función Ejecutiva', unidad: DEO, problema: 'Descalzada: nivel II, corresponde III', detalle: 'Por su rango (D2NOP) le corresponde F.E. III. Si se mantiene, debe estar respaldada por la autoridad competente.', esperado: 'F.E. III', encontrado: 'F.E. II', entero: true, ubic: 'Homologaciones · debajo de «' + DNDO + '»', copiar: 'III', orden: 30 }),
      H({ archivo: 'V', sev: 'Advertencia', categoria: 'Formato del NFE', unidad: DNSN, problema: 'Unidad con nivel en negrita', detalle: 'Solo las unidades de referencia van en negrita.', ubic: 'Incorporaciones · debajo de «' + SSD + '»', orden: 20 }),
      H({ archivo: 'G', sev: 'Info', categoria: 'Conteo por rango', unidad: 'Coordinación', problema: 'Coordinación: organigramas 0 · Anexos II/IV 1', detalle: 'En una aprobación parcial la diferencia puede deberse a unidades vigentes por otra norma (ver «Unidades no incluidas en esta norma»).' })
    ];
    const R0 = ['DN / DG', 'D1NOP', 'D2NOP', 'Coordinación', 'UAI', 'Auditoría Interna Adjunta', 'Supervisión', 'Responsable', 'Sin clasificar'], z = () => Object.fromEntries(R0.map(r => [r, 0]));
    const conteo = { org: Object.assign(z(), { 'DN / DG': 5, D1NOP: 1, D2NOP: 1, UAI: 1 }), ref: Object.assign(z(), { 'DN / DG': 5, D1NOP: 1, D2NOP: 1, 'Coordinación': 1, UAI: 1 }), nfe: Object.assign(z(), { 'DN / DG': 5, D2NOP: 1, 'Coordinación': 1 }),
      nfeNivel: { Derogaciones: { I: 0, II: 0, III: 0, IV: 1 }, Incorporaciones: { I: 1, II: 0, III: 0, IV: 0 }, Homologaciones: { I: 4, II: 1, III: 0, IV: 1 } } };
    const inv = (unidad, anexo, rango, fe, padre, ruta, org, diap, nfe, feNFE, mov, estadoFE, depOk = true) => ({ unidad, anexo, rango, fe, padre, ruta, org, diapositivas: diap, padreOrg: org ? padre : '', depOk: org ? depOk : null, nfe, feNFE, mov, estadoFE });
    const inventario = [
      inv(UAI, 'II', 'UAI', 'Extraesc.', M, [M, UAI].join(' / '), 'Anexo I', '2', '', '', '', 'Extraescalafonaria'),
      inv(DGAJ, 'II', 'DN / DG', 'I', M, [M, DGAJ].join(' / '), 'Anexo I', '2', 'Homologaciones', 'I', 'Homologación simple', 'Correcta'),
      inv(DGA, 'II', 'DN / DG', 'I', SGA, [M, SGA, DGA].join(' / '), 'Anexo I', '2', 'Homologaciones', 'I', 'Homologación simple', 'Correcta'),
      inv(DGRH, 'II', 'DN / DG', 'I', SGA, [M, SGA, DGRH].join(' / '), 'Anexo I', '2', 'Homologaciones', 'I', 'Homologación simple', 'Correcta'),
      inv(DNDO, 'II', 'DN / DG', 'I', SRE, [M, STE, SRE, DNDO].join(' / '), 'Anexo I', '3', 'Homologaciones', 'I', 'Homologación simple', 'Correcta'),
      inv(DNSN, 'II', 'DN / DG', 'I', SSD, [M, SD, SSD, DNSN].join(' / '), 'Anexo I', '4', 'Incorporaciones', 'I', 'Incorporación', 'Correcta'),
      inv(DAR, 'II', 'D1NOP', 'II', SRS, [M, SD, SRS, DAR].join(' / '), 'Anexo I', '4', '', '', '', 'Sin dato en este NFE'),
      inv(CDIC, 'IV', 'Coordinación', 'IV', DGAJ, [M, DGAJ, CDIC].join(' / '), '', '', 'Homologaciones', 'IV', 'Homologación simple', 'Correcta'),
      inv(DEO, 'IV', 'D2NOP', 'III', DNDO, [M, DNDO, DEO].join(' / '), 'Anexo III', '2', 'Homologaciones', 'II', 'Homologación: reasignación de F.E.', 'Descalzada')
    ];
    const mv = (seccion, unidad, nivel, tipo, anterior, correlato, rango, fe) => ({ seccion, unidad, nivel, tipo, anterior, correlato, rango, fe });
    const movimientos = [
      mv('Derogaciones', CGD, 'IV', 'Derogación', '', 'Correcto (no está en los anexos)', '', ''),
      mv('Incorporaciones', DNSN, 'I', 'Incorporación', '', 'Exacto', 'DN / DG', 'I'),
      mv('Homologaciones', DGAJ, 'I', 'Homologación simple', '', 'Exacto', 'DN / DG', 'I'),
      mv('Homologaciones', DGA, 'I', 'Homologación simple', '', 'Exacto', 'DN / DG', 'I'),
      mv('Homologaciones', DGRH, 'I', 'Homologación simple', '', 'Exacto', 'DN / DG', 'I'),
      mv('Homologaciones', DNDO, 'I', 'Homologación simple', '', 'Exacto', 'DN / DG', 'I'),
      mv('Homologaciones', DEO, 'II', 'Homologación: reasignación de F.E.', '(Nivel anterior: II)', 'Exacto', 'D2NOP', 'III'),
      mv('Homologaciones', CDIC, 'IV', 'Homologación simple', '', 'Exacto', 'Coordinación', 'IV')
    ];
    return { hallazgos, modo: 'parcial', organismo: M, conteo, inventario, movimientos, totales: { II: 7, IV: 2, I: 7, III: 1, cajasI: 12, cajasIII: 4, nfeConNivel: 7, nfeRenglones: 14 }, archivos: cp(ARCH), cargados: { I: true, II: true, III: true, IV: true, V: true } };
  }
  function entradaCC(R) {
    const SEV = { Error: 'Error', Advertencia: 'Revisar', Info: 'Nota' }, Hh = R.hallazgos, n = s => Hh.filter(h => h.sev === s).length, c = R.conteo;
    const FE = { 'DN / DG': 'I', D1NOP: 'II', D2NOP: 'III', 'Coordinación': 'IV', UAI: 'Extraesc.' };
    return { tool: 'cc', ejemplo: true, titulo: 'Control cruzado de anexos · aprobación parcial', organismo: M, archivos: Object.values(ARCH), t: hace(0, 6), u: 'analista', nombre: 'Analista de prueba',
      kpis: [['Errores', n('Error')], ['A revisar', n('Advertencia')], ['Notas', n('Info')], ['F.E. descalzadas', 1], ['Unidades Anexo II', 7], ['Unidades Anexo IV', 2]],
      secciones: [
        { titulo: 'Hallazgos', cols: ['Gravedad', 'Anexo', 'Unidad', 'Problema', 'Detalle', 'Dónde'], filas: Hh.map(h => [SEV[h.sev], AN[h.archivo], h.unidad, h.problema, h.detalle, h.ubic]) },
        { titulo: 'Unidades por rango', cols: ['Rango', 'F.E.', 'Organigramas I + III', 'Anexos II + IV', 'Diferencia', 'Con nivel en el NFE'], filas: Object.keys(FE).map(r => [r, FE[r], c.org[r], c.ref[r], c.org[r] - c.ref[r], c.nfe[r]]) },
        { titulo: 'Funciones Ejecutivas descalzadas', cols: ['Unidad', 'Anexo', 'Rango', 'F.E. que corresponde', 'F.E. en el NFE'], filas: [[DEO, 'IV', 'D2NOP', 'III', 'II']] }],
      datos: R };
  }

  /* ---------------- Control Cruzado: conteo de organigramas consolidado y comentado ---------------- */
  function conteo() {
    const un = (nombre, rango, padre, secretaria, subsecretaria, diap, color) => ({ nombre, rango, padre, secretaria, subsecretaria, diapositivas: diap, colores: [color || 'Blanco'], color: color || 'Blanco', fill: null, contextoNombre: M });
    const base = c => [
      un(UAI, 'UAI', M, 'Dependencia directa de ' + M, '', [2]),
      un(DGAJ, 'Dirección General', M, 'Dependencia directa de ' + M, '', [2]),
      un(DGA, 'Dirección General', SGA, SGA, '', [2]),
      un(DGRH, 'Dirección General', SGA, SGA, '', [2]),
      un(CGD, 'Coordinación', DGA, SGA, '', [2, 5], c ? 'Rojo' : ''),
      un(DNDO, 'Dirección Nacional', SRE, STE, SRE, [3], c ? 'Verde' : ''),
      un(DEO, 'D2NOP', DNDO, STE, SRE, [3, 6], c ? 'Naranja' : ''),
      un('DIRECCIÓN DE GESTIÓN DEL EMPLEO PÚBLICO', 'D1NOP', 'SUBSECRETARÍA DE DESARROLLO Y MODERNIZACIÓN DEL EMPLEO PÚBLICO', STE, 'SUBSECRETARÍA DE DESARROLLO Y MODERNIZACIÓN DEL EMPLEO PÚBLICO', [3]),
      un(DAR, 'D1NOP', SRS, SD, SRS, [4])].concat(c ? [un(DNSN, 'Dirección Nacional', SSD, SD, SSD, [4], 'Amarillo'), un(CDIC, 'Coordinación', DGAJ, 'Dependencia directa de ' + M, '', [5], 'Rosa')] : []);
    const aut = [STE, SRE, 'SUBSECRETARÍA DE DESARROLLO Y MODERNIZACIÓN DEL EMPLEO PÚBLICO', SGA, SD, SSD, SRS].map(n => ({ nombre: n }));
    return [
      { tipoDoc: 'consolidado', archivo: 'MDyTE - Organigrama consolidado (ejemplo).pptx', nombre: 'MDyTE - Organigrama consolidado (ejemplo).pptx', diapositivas: 6, unidades: base(false), autoridades: aut, duplicadas: [{ nombre: CGD, diapositivas: [2, 5] }, { nombre: DEO, diapositivas: [3, 6] }], avisos: [], colores: { Blanco: 9 }, tipo: 'consolidado', cuadrosLeidos: 24 },
      { tipoDoc: 'comentado', archivo: 'MDyTE - Organigrama comentado (ejemplo).pptx', nombre: 'MDyTE - Organigrama comentado (ejemplo).pptx', diapositivas: 6, unidades: base(true), autoridades: aut, duplicadas: [{ nombre: CGD, diapositivas: [2, 5] }, { nombre: DEO, diapositivas: [3, 6] }],
        avisos: [{ sev: 'Advertencia', unidad: CDIC, texto: 'Pintada en rosa (a evaluar): definir si se homologa o se incorpora antes de cerrar la propuesta.' }], colores: { Blanco: 5, Rojo: 1, Verde: 1, Naranja: 1, Amarillo: 1, Rosa: 1 }, tipo: 'comentado', cuadrosLeidos: 28 }];
  }
  function entradaConteo(R) {
    const FE = { 'Dirección Nacional': 'I', 'Dirección General': 'I', D1NOP: 'II', D2NOP: 'III', 'Coordinación': 'IV', UAI: 'Extraesc.' }, secs = [], kp = [];
    for (const d of R) {
      const com = d.tipoDoc === 'comentado', us = d.unidades, cnt = f => us.filter(f).length;
      kp.push([(com ? 'Comentado' : 'Consolidado') + ': unidades', us.length]);
      if (com) { kp.push(['Se derogan', cnt(u => u.color === 'Rojo')]); kp.push(['Resultan', us.length - cnt(u => u.color === 'Rojo')]); }
      secs.push({ titulo: (com ? 'Organigrama comentado · ' : 'Organigrama consolidado · ') + 'unidades por rango', cols: ['Rango', 'F.E.', 'Cantidad'].concat(com ? ['Deroga', 'Homologa', 'Incorpora', 'Reasigna', 'A evaluar'] : []),
        filas: Object.keys(FE).filter(x => cnt(u => u.rango === x)).map(x => [x, FE[x], cnt(u => u.rango === x)].concat(com ? ['Rojo', 'Verde', 'Amarillo', 'Naranja', 'Rosa'].map(c => cnt(u => u.rango === x && u.color === c)) : [])).concat([['TOTAL ADP + UAI', '', us.length].concat(com ? ['Rojo', 'Verde', 'Amarillo', 'Naranja', 'Rosa'].map(c => cnt(u => u.color === c)) : [])]) });
    }
    return { tool: 'conteo', ejemplo: true, titulo: 'Conteo de organigramas', organismo: M, archivos: R.map(d => d.archivo), t: hace(0, 4), u: 'analista', nombre: 'Analista de prueba', kpis: kp, secciones: secs, datos: R };
  }

  /* ---------------- Verificación contra la BIME ---------------- */
  function verificacion() {
    return { tool: 'ver', ejemplo: true, titulo: 'Verificación contra la BIME · ' + M, organismo: M, archivos: ['MDyTE - Organigrama consolidado (ejemplo).pptx', 'BIME: BIME-Vigentes (ejemplo).xlsx'], t: hace(0, 2), u: 'admin', nombre: 'Administrador DNDO',
      kpis: [['Correctas', 6], ['Dependencia', 1], ['Denominación', 1], ['En PPT y no en BIME', 0], ['En BIME y no en PPT', 1], ['Rango gráfico', 0], ['Normas no citadas', 1]],
      secciones: [
        { titulo: 'Observaciones', cols: ['Estado', 'Unidad en el organigrama', 'Unidad BIME', 'Denominación esperada', 'Reporta a (PPT)', 'Reporta a (BIME)', 'Observaciones', 'Diapositivas'],
          filas: [['Dependencia', DEO, 'Dirección de Estructuras Organizativas', DEO, STE, 'Dirección Nacional de Diseño Organizacional', 'Reporta distinto | PPT: ' + STE, '3'],
            ['Denominación', 'DIRECCIÓN GENERAL DE RECURSOS HUMANO', 'Dirección General de Recursos Humanos', DGRH, SGA, 'Subsecretaría de Gestión Administrativa', 'Denominación distinta | BIME: ' + DGRH, '2']] },
        { titulo: 'Faltantes', cols: ['Unidad (BIME)', 'idunidad', 'Reporta a', 'Jerarquía', 'Clase', 'Norma vigente', 'Posible caja en el PPT'], filas: [['Coordinación de Dictámenes', '(ejemplo)', 'Dirección General de Asuntos Jurídicos', 'Coordinación', 'Apoyo', 'Decisión Administrativa (ejemplo)', '']] },
        { titulo: 'Cantidades', cols: ['Concepto', 'Cantidad'], filas: [['Unidades (ADP+UAI)', 10], ['Sustantiva', 5], ['Apoyo', 4], ['Control', 1], ['Autoridades superiores', 8], ['Unidades de tipo especial', 0]] }] };
  }

  /* ---------------- Revisión: registros en el historial ---------------- */
  function entradasRev() {
    const us = unidades(), ch = us.filter(u => u.st || (u.o && (u.resp !== u.o.resp || u.acc.join() !== u.o.acc.join())));
    const k = [['Unidades Anexo II', us.filter(u => u.anexo === 'II').length], ['Unidades Anexo IV', us.filter(u => u.anexo === 'IV').length], ['Con cambios propuestos', ch.length], ['Cambios aceptados', 0], ['No aceptados', 0]];
    return [
      { tool: 'rev', ejemplo: true, titulo: 'Importación de los Anexos II y IV', organismo: M, archivos: [ARCH.II, ARCH.IV], t: hace(4), u: 'admin', nombre: 'Administrador DNDO', kpis: [['Unidades Anexo II', 6], ['Unidades Anexo IV', 3]], secciones: [{ titulo: 'Unidades importadas', cols: ['Unidad', 'Anexo'], filas: us.filter(u => u.st !== 'new').map(u => [u.name, 'Anexo ' + u.anexo]) }] },
      { tool: 'rev', ejemplo: true, titulo: 'Propuesta de la jurisdicción recibida', organismo: M, archivos: [], t: hace(1), u: 'admin', nombre: 'Administrador DNDO', kpis: k,
        secciones: [{ titulo: 'Unidades con cambios propuestos', cols: ['Unidad', 'Anexo', 'Estado'], filas: ch.map(u => [u.name, 'Anexo ' + u.anexo, u.st === 'new' ? 'Nueva' : u.st === 'del' ? 'Baja solicitada' : 'Modificada']) }] }];
  }

  window.NXDEMO = {
    async cargar() {
      revision();
      await NXDEMO.quitarHistorial();
      const L = entradasRev().concat([entradaCC(controlCruzado()), entradaConteo(conteo()), verificacion()]);
      for (const e of L) { e.silencioso = true; await NX.hist.add(e); }
      return L.length;
    },
    async quitarHistorial() { const L = await NX.hist.list(); for (const e of L) if (e.ejemplo) await NX.hist.del(e.id); },
    async quitar() {
      await NXDEMO.quitarHistorial();
      const S = NX.ls.get('dndo_sis_nexo', null), resp = NX.ls.get('dndo_sis_nexo_respaldo', null);
      if (S && S.ejemplo) { if (resp) NX.ls.set('dndo_sis_nexo', resp); else { const keep = {}; CLAVES_CRITERIOS.forEach(k => { if (S[k] != null) keep[k] = S[k]; }); keep.units = []; NX.ls.set('dndo_sis_nexo', keep); } }
      try { localStorage.removeItem('dndo_sis_nexo_respaldo'); } catch (e) {}
    }
  };
})();
