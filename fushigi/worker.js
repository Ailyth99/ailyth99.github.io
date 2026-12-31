importScripts('lib/rom-patcher-js/modules/HashCalculator.js',
  'lib/rom-patcher-js/modules/BinFile.js',
  'lib/rom-patcher-js/RomPatcher.js',
  'lib/rom-patcher-js/modules/RomPatcher.format.ips.js',
  'lib/rom-patcher-js/modules/RomPatcher.format.aps_n64.js',
  'lib/rom-patcher-js/modules/RomPatcher.format.aps_gba.js',
  'lib/rom-patcher-js/modules/RomPatcher.format.ups.js',
  'lib/rom-patcher-js/modules/RomPatcher.format.bps.js',
  'lib/rom-patcher-js/modules/RomPatcher.format.rup.js',
  'lib/rom-patcher-js/modules/RomPatcher.format.ppf.js',
  'lib/rom-patcher-js/modules/RomPatcher.format.bdf.js',
  'lib/rom-patcher-js/modules/RomPatcher.format.pmsr.js',
  'lib/rom-patcher-js/modules/RomPatcher.format.vcdiff.js');
self.onmessage = function (e) {
  var d = e.data;
  try {
    if (d.cmd === 'crc') {
      var crc = HashCalculator.crc32(d.buf).toString(16).toUpperCase().padStart(8, '0');
      self.postMessage({ id: d.id, ok: true, crc: crc });
    } else if (d.cmd === 'apply') {
      var romFile = new BinFile(new Uint8Array(d.rom));
      romFile.fileName = d.romName;
      var patFile = new BinFile(new Uint8Array(d.pat));
      patFile.fileName = d.patName;
      var patch = RomPatcher.parsePatchFile(patFile);
      if (!patch) throw new Error('Invalid patch file');
      var out = RomPatcher.applyPatch(romFile, patch, { requireValidation: true });
      var buf = out._u8array.buffer;
      self.postMessage({ id: d.id, ok: true, buf: buf }, [buf]);
    }
  } catch (err) {
    self.postMessage({ id: d.id, ok: false, error: String((err && err.message) || err) });
  }
};
