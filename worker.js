importScripts('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'engine.js');
self.onmessage = function (e) {
  try {
    const b = OrgEngine.parseBime(XLSX, new Uint8Array(e.data.buf));
    self.postMessage({ ok: true, units: b.units, rowCount: b.rowCount });
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message || err) });
  }
};
