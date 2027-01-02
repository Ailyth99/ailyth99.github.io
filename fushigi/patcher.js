/* =========================================================
   不可思议汉化组 — 在线打补丁（自动 / 手动）
   依赖：HashCalculator.js、BinFile.js、RomPatcher.js + 各格式模块
   所有处理在本地内存完成，文件不会上传。
   ========================================================= */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };


  var MS = 'https://modelscope.cn/datasets/flyheadko/TRANSLATE/resolve/master/';
  var GH = 'https://github.com/EiliaLan/fushigi_patcher/releases/download/1.0/';
  var PAGES = 'https://eilialan.github.io/fushigi_patcher/patches/';
  var WORKER = 'https://ms.morrigan.cv/ms/';
  var PI = 'https://patches.morrigan.cv/';
  var VERCEL = 'https://vc.morrigan.cv/patches/';
  var GITLAB = 'https://gitlab.com/api/v4/projects/windaensland%2Ffushigi-patches/repository/files/';
  var GL_NAME = {
    'Fushigi.Yuugi.-.Genbu.Kaiden.Gaiden.-.Kagami.no.Miko.Japan._patch.xdelta': 'Fushigi_Yuugi_-_Genbu_Kaiden_Gaiden_-_Kagami_no_Miko__Japan__patch.xdelta',
    'PSP_Fushigi.Yuugi.-.Genbu.Kaiden.Gaiden.-.Kagami.no.Miko_patch.xdelta': 'PSP_Fushigi_Yuugi_-_Genbu_Kaiden_Gaiden_-_Kagami_no_Miko_patch.xdelta',
    'Kamigami_no_Asobi_InFinite(CHS).patch': 'Kamigami_no_Asobi_InFinite_CHS_.patch'
  };
  var PI_NAME = {
    'Fushigi.Yuugi.-.Genbu.Kaiden.Gaiden.-.Kagami.no.Miko.Japan._patch.xdelta': 'Fushigi Yuugi - Genbu Kaiden Gaiden - Kagami no Miko (Japan)_patch.xdelta',
    'PSP_Fushigi.Yuugi.-.Genbu.Kaiden.Gaiden.-.Kagami.no.Miko_patch.xdelta': 'PSP_Fushigi Yuugi - Genbu Kaiden Gaiden - Kagami no Miko_patch.xdelta'
  };
  var SRC_NAMES = ['Valhalla', 'Bifrost', 'Midgard', 'Yggdrasil', 'Niflheim', 'Kunlun'];
  var COS = 'https://pts-1300691070.cos.ap-chengdu.myqcloud.com/';

  var DL_REPORT = 'https://dl.morrigan.cv/report';
  var ROUTE_KEYS = ['vercel', 'worker', 'pages', 'pi', 'gitlab', 'cos'];
  function deviceKind() {
    var ua = navigator.userAgent || '';
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'tablet';
    if (/Mobi|Android|iPhone|iPod|Windows Phone/i.test(ua)) return 'mobile';
    if (/Windows NT/i.test(ua)) return 'desktop';
    if (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) >= 600) return 'tablet';
    return 'desktop';
  }
  function dlReport(kind, game, file, routeIdx, ok, bytes, ms, note) {
    try {
      var payload = JSON.stringify({ kind: kind, game: game || '', file: file || '',
        route: ROUTE_KEYS[routeIdx] || 'unknown', ok: !!ok, device: deviceKind(),
        bytes: bytes || 0, ms: Math.round(ms || 0), note: note || '' });
      var sent = false;
      if (navigator.sendBeacon) sent = navigator.sendBeacon(DL_REPORT, new Blob([payload], { type: 'text/plain' }));
      if (!sent) fetch(DL_REPORT, { method: 'POST', body: payload, keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  function fileOf(u) { return decodeURIComponent(u.slice(u.lastIndexOf('/') + 1)).split('?')[0]; }
  /* 候选下载地址 */
  function cands(u) {
    var f = decodeURIComponent(u.slice(u.lastIndexOf('/') + 1)).split('?')[0];
    var pf = PI_NAME[f] || f;
    return [VERCEL + encodeURIComponent(GL_NAME[f] || f), WORKER + encodeURIComponent(f), u, PI + encodeURIComponent(pf),
            GITLAB + encodeURIComponent('patches/' + (GL_NAME[f] || f)) + '/raw?ref=main',
            COS + encodeURIComponent(PI_NAME[f] || f)];
  }

  /* 整盘 CRC32 -> 平台 / 成品名 / 补丁地址 */
  var TARGETS = {
    /* NDS 不可思议游戏DS */
    '991E4757': { key: 'nds', label: 'NDS', out: 'Fushigi Yuugi DS (CHINESE).nds',
                  src: [PAGES + 'FushigiYuugiDS.patch'],
                  back: [MS + 'FushigiYuugiDS.patch?view=false'],
                  game: '不可思议游戏DS' },
    /* PS2 不可思议游戏 朱雀异闻（限定版 DC1A0D1E 会在内存里归一化成这一版后再匹配） */
    'D1CE410B': { key: 'ps2', label: 'PS2', out: 'Fushigi Yuugi Suzaku Ibun (CHINESE).iso',
                  src: [PAGES + 'SUZAKU_PS2.PATCH'],
                  back: [MS + 'SUZAKU_PS2.PATCH?view=false'],
                  game: '不可思议游戏 朱雀异闻' },
    /* PS2 不可思议游戏 玄武开传外传 镜之巫女（限定版 FA881391 同上自动归一化） */
    '6FD8DFF6': { key: 'ps2', label: 'PS2', out: 'Fushigi Yuugi Kagami no Miko (CHINESE).iso',
                  src: [PAGES + 'Fushigi.Yuugi.-.Genbu.Kaiden.Gaiden.-.Kagami.no.Miko.Japan._patch.xdelta'],
                  back: [MS + 'Fushigi%20Yuugi%20-%20Genbu%20Kaiden%20Gaiden%20-%20Kagami%20no%20Miko%20(Japan)_patch.xdelta?view=false'],
                  game: '不可思议游戏 玄武开传外传 镜之巫女' },
    /* PSP 不可思议游戏 玄武开传外传 镜之巫女 */
    '0D68AF2E': { key: 'psp', label: 'PSP', out: 'Fushigi Yuugi Kagami no Miko PSP (CHINESE).iso',
                  src: [PAGES + 'PSP_Fushigi.Yuugi.-.Genbu.Kaiden.Gaiden.-.Kagami.no.Miko_patch.xdelta'],
                  back: [MS + 'PSP_Fushigi%20Yuugi%20-%20Genbu%20Kaiden%20Gaiden%20-%20Kagami%20no%20Miko_patch.xdelta?view=false'],
                  game: '不可思议游戏 玄武开传外传 镜之巫女' }
  };
  function targetFor(crc) {
    return TARGETS[crc] || (window.FushigiContent && window.FushigiContent.targets[crc]);
  }
  /* content.json 里的版本差异表：{crc, to, pad}，末尾补 pad 个 0x00 就能回到补丁对应的版本 */
  function variantOf(hx) {
    var v = window.FushigiContent && window.FushigiContent.variants;
    if (!v) return null;
    for (var i = 0; i < v.length; i++) if (v[i].crc === hx) return v[i];
    return null;
  }
  function padTo(u8, vr) {
    var pz = new Uint8Array(u8.length + vr.pad);
    pz.set(u8, 0);
    return crcHex(pz) === vr.to ? pz : null;
  }
  /* 已选中的 ROM 如果命中差异表，就地换成补丁对应的版本 */
  function fitRom() {
    if (!S.rom) return;
    var vr = variantOf(S.rom.crc);
    if (!vr) return;
    var pz = padTo(S.rom.bytes, vr);
    if (!pz) return;
    S.rom.bytes = pz;
    S.rom.crc = vr.to;
  }

  /* 同源变体：网上流传的 dump 有时被清过几段数据，与标准原版差几十到几百字节。
     补丁按标准原版做，这类 ROM 直接打会失败。命中就在内存里补回差异字节，
     磁盘文件不动，也不为每个变种单独做补丁。 */
  var FIXES = {
    '13D8B937': {
      label: '8004110 发行版',
      to: '991E4757',
      writes: [
        [0x33C, 'C6823BE5C3986F0B597546574B7056F6F2D09E45'],
        [0x378, '1787623EE8DD012815F73B46BE5C52378DC986109FCB1FB81DC3615CE6C410FA9DE2C76B494504A8'],
        [0xF80, '3D917C31D940557F7C1EC6A10EA841BB5B41083AE83EB0CC64754658F26E2E79397324F2330502663426A43B0D8CB0B1F49865B671F9625FC2C6A9547A1B22CB836684F88AF7FD5B45BB38FEC42CB9AC114792A25C23A3C60FE44B78FEA82B4CC81CF5B8345BB11E38D84B691C0EA996A2254778F0AA5ECAFB8B2686D719E490']
      ]
    }
  };


  var elLog = $('pLog');
  var elSt = $('pSt');
  var elProg = $('pProg');
  var elProgBar = elProg.querySelector('i');
  var elRes = $('pRes');
  var elSlot = $('pSlot');
  var elSlotT = $('pSlotT');
  var elSlotS = $('pSlotS');
  var elSlotR = $('pSlotR');
  var elBar = $('pBar');
  var elRun = $('pRun');

  var S = { rom: null, pat: null, out: null, name: '' };
  var AUTO = { busy: false, done: false };
  var mode = 'auto';


  function esc(s) {
    return String(s).replace(/[&<>]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c];
    });
  }
  function size(n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(2) + ' MB';
    return (n / 1073741824).toFixed(3) + ' GB';
  }
  var _worker = null, _wid = 0, _wcb = {};
  function workerCall(msg, transfer) {
    return new Promise(function (resolve, reject) {
      try {
        if (!_worker) {
          _worker = new Worker('worker.js');
          _worker.onmessage = function (e) {
            var cb = _wcb[e.data.id]; delete _wcb[e.data.id];
            if (cb) { if (e.data.ok) cb[0](e.data); else cb[1](new Error(e.data.error)); }
          };
          _worker.onerror = function (e) { reject(new Error(e.message || 'worker error')); };
        }
        var id = ++_wid; msg.id = id; _wcb[id] = [resolve, reject];
        _worker.postMessage(msg, transfer || []);
      } catch (e) { reject(e); }
    });
  }
  function crcHex(u8) {
    try { return HashCalculator.crc32(u8.buffer).toString(16).toUpperCase().padStart(8, '0'); }
    catch (e) { return null; }
  }
  function crc32(u8) {
    var h = crcHex(u8);
    return h === null ? 'n/a' : '0x' + h;
  }
  function log(msg, cls) {
    var t = new Date().toTimeString().slice(0, 8);
    elLog.insertAdjacentHTML('beforeend',
      '<span class="' + (cls || '') + '">[' + t + '] ' + esc(msg) + '</span>\n');
    elLog.scrollTop = elLog.scrollHeight;
  }
  /* 调试日志：只进浏览器 console（F12），不进页面日志 */
  function clog(m) {
    try { console.log('[不思议补丁] ' + m); } catch (e) {}
  }
  function status(msg, cls) {
    elSt.textContent = msg;
    elSt.className = 'p-st' + (cls ? ' ' + cls : '');
  }
  function setSlot(cls, t, s, retry) {
    elSlot.className = 'p-slot ' + cls;
    elSlotT.textContent = t;
    elSlotS.textContent = s || '';
    elSlotR.hidden = !retry;
  }
  function setPct(p) {
    elProgBar.style.width = p + '%';
    var b = elProg.querySelector('.pct');
    if (!b) { b = document.createElement('div'); b.className = 'pct'; elProg.appendChild(b); }
    b.textContent = Math.round(p) + '%';
  }
  function targetLabel(t) {
    if (!t) return '';
    return t.game ? ((t.label || '') + ' ' + t.game).trim() : (t.label || '');
  }
  function romTitle(verified, label) {
    var drop = $('dRom');
    var title = drop.querySelector('.p-t');
    var hint = drop.querySelector('.p-h');
    drop.classList.toggle('verified', !!verified);
    drop.classList.remove('done');
    if (verified) {
      title.textContent = '版本验证通过';
      hint.textContent = label ? '已适配 ' + label : '';
    } else {
      title.innerHTML = '选择 原版 游戏镜像文件 <i>必需</i>';
      hint.innerHTML = '点击选择，或把文件拖进来<br>切勿直接使用压缩文件（.zip、.7z、.rar等），请先解压';
    }
  }
  function romDone() {
    var drop = $('dRom');
    var title = drop.querySelector('.p-t');
    var hint = drop.querySelector('.p-h');
    drop.classList.add('verified', 'done');
    drop.classList.remove('bad');
    title.textContent = '补丁应用成功，可以保存了';
    if (hint.textContent.indexOf('点击选择') === 0) hint.textContent = '';
  }

  function unmatchedRom() {
    S.pat = null;
    AUTO.done = false;
    var state = window.FushigiContent && window.FushigiContent.state;
    $('dRom').classList.toggle('bad', state !== 'loading');
    if (state === 'loading') {
      setSlot('wait on', '正在加载游戏信息…', '加载完成后自动匹配补丁', false);
      status('游戏信息正在加载，请稍等…');
    } else if (state === 'error') {
      setSlot('fail', '游戏信息未加载', '请在游戏列表下方重新加载，或使用手动模式', false);
      status('更多游戏信息加载失败，请点游戏列表下方的「重新加载」，或改用手动模式', 'err');
    } else {
      setSlot('fail', '未匹配到补丁', '换一个原版游戏镜像文件试试', false);
      log('没有匹配到补丁，可切到「手动模式」自行选择', 'err');
      status('这个游戏镜像文件没有匹配到补丁，请切换到手动模式自行选择补丁文件', 'err');
    }
  }

  function catalogChanged() {
    if (!S.rom || S.out || AUTO.busy) return;

    /* 版本差异表可能比镜像晚到（手动模式下尤其容易），到了就补一次适配 */
    var before = S.rom.crc;
    var vr = variantOf(before);
    fitRom();
    if (S.rom.crc !== before) {
      $('mRom').textContent = size(S.rom.bytes.length);
      if (targetFor(S.rom.crc)) {
        romTitle(true, vr ? vr.label : targetLabel(targetFor(S.rom.crc)));
        $('dRom').classList.remove('bad');
      }
      if (vr) log('已适配：' + vr.label);
      refresh();
    }

    if (mode !== 'auto' || AUTO.done) { refresh(); return; }

    var matched = !!targetFor(S.rom.crc);
    $('mRom').textContent = size(S.rom.bytes.length);
    if (matched) {
      romTitle(true, vr && S.rom.crc === vr.to ? vr.label : targetLabel(targetFor(S.rom.crc)));
      $('dRom').classList.remove('bad');
      autopatch();
    } else {
      romTitle(false);
      if (!window.FushigiContent || window.FushigiContent.state !== 'loading') {
        $('mRom').insertAdjacentHTML('beforeend', '  ·  <span class="fail">未匹配到补丁</span>');
      }
      unmatchedRom();
      refresh();
    }
  }

  /* ---------------- 文件读取（分块，避开 >2GiB 的 Blob 限制） ---------------- */
  var CHUNK = 96 * 1024 * 1024;
  /* 打补丁要同时放原盘和成品，运行内存需求约为镜像的两倍 */
  function noRam(n) {
    var need = (n * 2.2 / 1073741824).toFixed(1);
    return '运行内存不足，打这个游戏镜像文件大约需要 ' + need + ' GB 运行内存。请改用电脑打开本页，或用本地补丁工具。';
  }
  function readBig(f, tick, done, fail) {
    var u8;
    try { u8 = new Uint8Array(f.size); }
    catch (e) { fail(noRam(f.size)); return; }
    var off = 0;
    (function next() {
      if (off >= f.size) { done(u8); return; }
      var end = Math.min(off + CHUNK, f.size);
      var rd = new FileReader();
      rd.onerror = function () { fail('读取时出错（文件可能被占用）'); };
      rd.onload = function () {
        try { u8.set(new Uint8Array(rd.result), off); }
        catch (e) { fail(noRam(f.size)); return; }
        off = end;
        if (tick) tick(off, f.size);
        next();
      };
      rd.readAsArrayBuffer(f.slice(off, end));
    })();
  }

  /* ---------------- 文件头识别（只看 magic，不看扩展名） ---------------- */
  var MAGICS = [
    { m: 'PATCH', n: 'IPS' },
    { m: 'UPS1', n: 'UPS' },
    { m: 'APS10', n: 'APS (N64)' },
    { m: 'APS1', n: 'APS (GBA)' },
    { m: 'BPS1', n: 'BPS' },
    { m: 'NINJA2', n: 'RUP' },
    { m: 'PPF', n: 'PPF' },
    { m: 'BSDIFF40', n: 'BDF (bsdiff)' },
    { m: 'PMSR', n: 'PMSR' },
    { m: 'Yay0', n: 'PMSR / Yay0' }
  ];
  function head(b, n) {
    var s = '';
    for (var i = 0; i < n && i < b.length; i++) {
      if (b[i] < 0x20 || b[i] > 0x7e) return null;
      s += String.fromCharCode(b[i]);
    }
    return s;
  }
  function archiveOf(b) {
    if (b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b &&
        ((b[2] === 3 && b[3] === 4) || (b[2] === 5 && b[3] === 6) || (b[2] === 7 && b[3] === 8))) return 'ZIP';
    if (b.length >= 7 && b[0] === 0x52 && b[1] === 0x61 && b[2] === 0x72 && b[3] === 0x21 &&
        b[4] === 0x1a && b[5] === 0x07) return 'RAR';
    if (b.length >= 6 && b[0] === 0x37 && b[1] === 0x7a && b[2] === 0xbc && b[3] === 0xaf &&
        b[4] === 0x27 && b[5] === 0x1c) return '7Z';
    return null;
  }
  function identify(b) {
    if (b.length >= 3 && b[0] === 0xd6 && b[1] === 0xc3 && b[2] === 0xc4) {
      return { name: 'VCDIFF (xdelta)', flags: b.length > 3 ? b[3] : 0 };
    }
    for (var i = 0; i < MAGICS.length; i++) {
      if (head(b, MAGICS[i].m.length) === MAGICS[i].m) return { name: MAGICS[i].n, flags: 0 };
    }
    return { name: null, flags: 0 };
  }


  function tryFix(u8, hx) {
    var f = FIXES[hx];
    if (!f) return null;
    var undo = [], bytes = 0;
    for (var k = 0; k < f.writes.length; k++) {
      var off = f.writes[k][0], hex = f.writes[k][1], n = hex.length >> 1;
      if (off + n > u8.length) return null;
      undo.push([off, u8.slice(off, off + n)]);
      for (var i = 0; i < n; i++) u8[off + i] = parseInt(hex.substr(i * 2, 2), 16);
      bytes += n;
    }
    if (crcHex(u8) !== f.to) {
      for (var j = 0; j < undo.length; j++) u8.set(undo[j][1], undo[j][0]);
      return null;
    }
    return { crc: f.to, label: f.label, bytes: bytes };
  }

  /* 头部 CRC32：只算前 limit 字节，避免为了认版本去扫 2GB */
  function headHex(u8, limit) {
    try {
      return HashCalculator.crc32(u8.slice(0, limit).buffer)
        .toString(16).toUpperCase().padStart(8, '0');
    } catch (e) { return null; }
  }
  function normOf(hx) {
    if (typeof NORMS === 'undefined') return null;
    for (var i = 0; i < NORMS.length; i++) if (NORMS[i].alt === hx) return NORMS[i];
    return null;
  }
  /* 就地按规则改写，返回可用于回滚的原始字节 */
  function normApply(u8, e) {
    var r = e.rules, undo = [], i, k, x, o, n, v, hex;
    for (i = 0; i < r.length; i++) {
      x = r[i]; o = x.o;
      n = x.h ? (x.h.length >> 1) : x.n;
      undo.push([o, u8.slice(o, o + n)]);
      if (x.x !== undefined) {
        v = parseInt(x.x, 16);
        for (k = 0; k < n; k++) u8[o + k] ^= v;
      } else if (x.b !== undefined) {
        v = parseInt(x.b, 16);
        for (k = 0; k < n; k++) u8[o + k] = v;
      } else {
        hex = x.h;
        for (k = 0; k < n; k++) u8[o + k] = parseInt(hex.substr(k * 2, 2), 16);
      }
    }
    return undo;
  }
  function normUndo(u8, undo) {
    for (var i = 0; i < undo.length; i++) u8.set(undo[i][1], undo[i][0]);
  }


  function bind(dropId, inputId, key, nameId, metaId) {
    var drop = $(dropId);
    var input = $(inputId);

    drop.addEventListener('click', function (ev) {
      if (ev.target !== input) input.click();
    });
    input.addEventListener('change', function () { if (input.files[0]) take(input.files[0]); });
    ['dragenter', 'dragover'].forEach(function (e) {
      drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (e) {
      drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (ev) {
      if (ev.dataTransfer.files[0]) take(ev.dataTransfer.files[0]);
    });

    function take(f) {
      var metaEl = $(metaId);

      metaEl.textContent = '';
      if (key === 'rom') {
        romTitle(false);
        drop.classList.remove('filled', 'bad');
        S.out = null;
        elRes.classList.remove('on');
        elBar.classList.remove('hide');
        elSlot.classList.remove('hide');
        if (mode === 'auto') setSlot('wait on', '正在验证 游戏镜像文件…', '读取文件并计算整盘校验值', false);
        if (MOBILE && f.size > 1073741824) log('文件较大，手机运行内存可能不够，如果失败可以使用电脑打补丁。', 'warn');
      }

      readBig(f, function (got, total) {
        var pct = Math.round(got / total * 100);
        metaEl.textContent = '读取中 ' + pct + '%…';
        if (key === 'rom' && mode === 'auto') {
          elSlotS.textContent = '读取中 ' + pct + '%…';
          elProg.classList.add('on');
          setPct(pct);
        }
      }, async function (u8) {
        var arc = archiveOf(u8);
        if (arc) {
          S[key] = null;
          $(nameId).textContent = f.name;
          metaEl.innerHTML = size(u8.length) + '  ·  <span class="fail">' + arc + ' 压缩包，请先解压</span>';
          drop.classList.add('filled', 'bad');
          elProg.classList.remove('on');
          log('这是 ' + arc + ' 压缩包，请先解压，再选择解压后的' + (key === 'rom' ? '游戏镜像文件' : '补丁文件'), 'err');
          status('这是 ' + arc + ' 压缩包，请先解压，再选择解压后的' + (key === 'rom' ? '游戏镜像文件' : '补丁文件'), 'err');
          if (key === 'rom' && mode === 'auto') setSlot('fail', '这是压缩包', '请先解压，再选择解压后的游戏镜像文件', false);
          refresh();
          return;
        }
        var info = identify(u8);
        var hx = null;
        try {
          status('正在计算校验值…');
          var copy = u8.buffer.slice(0);
          hx = (await workerCall({ cmd: 'crc', buf: copy }, [copy])).crc;
        } catch (e) { hx = crcHex(u8); }
        var orig = hx;
        var fix = null;

        /* content.json 登记的版本差异：末尾补零，还原成补丁对应的版本 */
        if (key === 'rom' && hx && !targetFor(hx)) {
          var vr = variantOf(hx);
          if (vr) {
            var pz = padTo(u8, vr);
            if (pz) { u8 = pz; hx = vr.to; fix = { label: vr.label, to: vr.to, bytes: vr.pad }; }
          }
        }

        if (key === 'rom' && hx && !targetFor(hx)) {
          fix = tryFix(u8, hx);
          if (fix) {
            hx = fix.crc;
          }
        }

        if (key === 'rom' && hx && !targetFor(hx)) {
          var ne = normOf(hx);
          if (ne) {
            if (u8.length !== ne.size) {
              log('游戏镜像文件版本不符，无法继续', 'err');
            } else {
              var undo = normApply(u8, ne);
              if (headHex(u8, ne.limit) !== ne.head) {
                normUndo(u8, undo);
                log('游戏镜像文件校验未通过，文件未改动', 'err');
              } else {
                hx = ne.base;
                fix = { label: ne.label, to: ne.base, bytes: 0 };
              }
            }
          }
        }

        S[key] = { name: f.name, bytes: u8, fmt: info.name, crc: hx };
        S.out = null;
        $(nameId).textContent = f.name;
        metaEl.textContent = size(u8.length) +
          (key === 'pat' ? '  ·  ' + (info.name || '未知格式') : '');

        var matched = !!(hx && targetFor(hx));

        if (key === 'rom') {
          if (matched) {
            romTitle(true, fix ? fix.label : targetLabel(targetFor(hx)));
            drop.classList.remove('bad');
          } else if (mode === 'auto') {
            romTitle(false);
            /* 自动模式必须认出是哪个补丁，认不出就不能往下走 */
            if (!window.FushigiContent || window.FushigiContent.state !== 'loading') {
              metaEl.insertAdjacentHTML('beforeend', '  ·  <span class="fail">未匹配到补丁</span>');
            }
            unmatchedRom();
          } else {
            romTitle(false);
            metaEl.insertAdjacentHTML('beforeend', '  ·  <span class="pass">手动模式</span>');
            drop.classList.remove('bad');
          }
        }

        if (key === 'rom' && fix) {
          log('已适配：' + fix.label);
        }

        drop.classList.add('filled');
        log('已选择：' + f.name);

        if (key === 'rom' && matched && mode === 'auto') autopatch();
        if (key === 'rom' && !(matched && mode === 'auto')) elProg.classList.remove('on');
        if (key === 'pat' && info.name === null) {
          log('补丁文件无法识别', 'warn');
        }
        refresh();
      }, function (msg) {
        metaEl.textContent = '';
        elProg.classList.remove('on');
        log('读取失败：' + msg, 'err');
        status('文件读取失败：' + msg, 'err');
        if (key === 'rom') setSlot('fail', '读取失败', msg, false);
      });
    }
  }


  function autopatch() {
    if (AUTO.busy) return;
    var t = S.rom && S.rom.crc ? targetFor(S.rom.crc) : null;
    if (!t) {
      unmatchedRom();
      return;
    }
    var PIECES = (t.src || []).slice();
    if (!PIECES.length) {
      setSlot('fail', '补丁源未配置', '该平台还没有补丁地址', false);
      return;
    }

    AUTO.busy = true;
    AUTO.done = false;
    S.pat = null;
    S.out = null;
    elRun.disabled = true;
    elProg.classList.add('on');
    setPct(0);
    setSlot('wait on', '正在获取补丁…', '准备中', false);
    status('正在获取游戏补丁，请稍等片刻…');
    elLog.textContent = '';
    var sh = $('pSlowHint'); if (sh) sh.classList.add('hide');
    log('开始获取补丁：' + t.label + '（' + S.rom.crc + '），共 ' + PIECES.length + ' 片');
    clog('autopatch start: ' + t.label + ' crc=' + S.rom.crc + ' pieces=' + PIECES.length);

    var total = 0, got = 0, chunks = [];
    var pieceTotal = [];

    var marks = [25, 50, 75];
    function bump() {
      var p = total > 0 ? got / total : 0;
      setPct(Math.min(100, Math.round(p * 100)));
      elSlotS.textContent = '已加载 ' + size(got) + ' / ' + size(total || 0);
      var pct = Math.round(p * 100);
      while (marks.length && pct >= marks[0]) {
        log('补丁下载 ' + marks.shift() + '%（' + size(got) + ' / ' + size(total) + '）');
      }
    }

    /* 下载 + 自动换线 */
    var STALL_MS = 6000;
    var SLOW_ETA_MS = 90000;   /* 预计剩余超过 90 秒判定太慢 */
    var SLOW_WINDOW_MS = 5000;  /* 测速窗口 / 最少观察时间 */
    function routeName(idx) { return '线路' + (idx + 1); }
    function pullFrom(list, idx, i, st) {
      st = st || { parts: [], len: 0, tried: {}, speeds: {}, settled: false, t0: performance.now() };
      var ac = new AbortController();
      var timer = null, slowAbort = false;
      function arm() {
        clearTimeout(timer);
        timer = setTimeout(function () { ac.abort(); }, STALL_MS);
      }
      function disarm() { clearTimeout(timer); timer = null; }
      arm();
      var routeT0 = performance.now();
      var samples = [[routeT0, st.len]];
      function windowSpeed(now) {
        while (samples.length > 1 && now - samples[0][0] > SLOW_WINDOW_MS) samples.shift();
        var dt = (now - samples[0][0]) / 1000;
        return dt > 0.5 ? (st.len - samples[0][1]) / dt : 0;
      }
      function pickNext() {
        /* 优先没试过的线(按探测响应顺序);都试过则选实测最快的 */
        var ord = st.order || list.map(function (_, k) { return k; });
        for (var o = 0; o < ord.length; o++) if (!st.tried[ord[o]]) return { idx: ord[o], settled: false };
        var best = -1, bestSp = -1;
        for (var j = 0; j < list.length; j++) {
          var sp = st.speeds[j] || 0;
          if (sp > bestSp) { bestSp = sp; best = j; }
        }
        return { idx: best, settled: true };
      }
      log('正在从 ' + routeName(idx) + '（' + SRC_NAMES[idx] + '）下载补丁' +
          (st.len ? '，续传已下 ' + size(st.len) : '') + '…');
      clog('download start [' + SRC_NAMES[idx] + '] offset=' + st.len + ' ' + list[idx]);
      var opt = { cache: 'no-store', signal: ac.signal };
      if (st.len > 0) opt.headers = { Range: 'bytes=' + st.len + '-' };
      return fetch(list[idx], opt).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        if (st.len > 0 && r.status === 200) {
          /* 服务器没理 Range,返回完整文件:丢弃已下部分,从这条线重下 */
          log(routeName(idx) + ' 不支持续传，从头下载', 'warn');
          got -= st.len; st.parts = []; st.len = 0; samples = [[performance.now(), 0]];
        }
        var cl = parseInt(r.headers.get('content-length') || '0', 10) || 0;
        var full = st.len + cl;
        if (full > (pieceTotal[i] || 0)) {
          total += full - (pieceTotal[i] || 0);
          pieceTotal[i] = full;
        }
        var rd = r.body && r.body.getReader ? r.body.getReader() : null;
        if (!rd) {
          if (st.len > 0) throw new Error('浏览器不支持流式续传');
          return r.arrayBuffer().then(function (ab) {
            disarm();
            chunks[i] = new Uint8Array(ab);
            got += ab.byteLength;
            dlReport('auto-ok', t.game || t.label, fileOf(PIECES[i]), idx, true,
                     ab.byteLength, performance.now() - st.t0);
            bump();
          });
        }
        return (function pump() {
          return rd.read().then(function (res) {
            if (res.done) {
              disarm();
              var outb = new Uint8Array(st.len), off = 0;
              st.parts.forEach(function (c) { outb.set(c, off); off += c.length; });
              chunks[i] = outb;
              dlReport('auto-ok', t.game || t.label, fileOf(PIECES[i]), idx, true,
                       st.len, performance.now() - st.t0);
              return;
            }
            st.parts.push(res.value);
            st.len += res.value.length;
            got += res.value.length;
            arm();
            bump();
            var now = performance.now();
            samples.push([now, st.len]);
            if (now - routeT0 >= SLOW_WINDOW_MS && pieceTotal[i] > st.len) {
              var sp0 = windowSpeed(now), rem0 = pieceTotal[i] - st.len;
              var hint = $('pSlowHint');
              if (hint && sp0 > 0 && rem0 / sp0 > 300) {
                var etaEl = $('pSlowEta'); if (etaEl) etaEl.textContent = Math.ceil(rem0 / sp0 / 60);
                hint.classList.remove('hide');
              } else if (hint) hint.classList.add('hide');
            }
            if (st.settled && (st.reeval || 0) < 3 && pieceTotal[i] > st.len &&
                now - routeT0 >= 10000 && now - (st.lastReeval || routeT0) >= 30000) {
              st.lastReeval = now;
              var rsp = windowSpeed(now), rrem = pieceTotal[i] - st.len;
              var bestIdx = -1, bestSp = 0;
              for (var bj = 0; bj < list.length; bj++) {
                if (bj !== idx && (st.speeds[bj] || 0) > bestSp) { bestSp = st.speeds[bj]; bestIdx = bj; }
              }
              if (bestIdx >= 0 && rsp > 0 && rsp < bestSp * 0.5 && rrem > 512 * 1024 && rrem / rsp * 1000 > SLOW_ETA_MS) {
                st.speeds[idx] = rsp;
                st.reeval = (st.reeval || 0) + 1;
                slowAbort = true;
                log(routeName(idx) + '速度掉到约 ' + size(Math.round(rsp)) + '/s，切换到' + routeName(bestIdx) + '续传…', 'warn');
                status(routeName(idx) + '变慢，切换到' + routeName(bestIdx) + '续传…');
                dlReport('switch', t.game || t.label, fileOf(PIECES[i]), idx, false,
                         st.len, now - routeT0,
                         routeName(idx) + '复评太慢 ' + Math.round(rsp / 1024) + 'KB/s -> ' + routeName(bestIdx));
                st.nextIdx = bestIdx;
                ac.abort();
                throw { slowSwitch: true };
              }
            }
            if (!st.settled && now - routeT0 >= SLOW_WINDOW_MS && pieceTotal[i] > st.len) {
              var sp = windowSpeed(now);
              var remain = pieceTotal[i] - st.len;
              if (sp > 0 && remain > 512 * 1024 && remain / sp * 1000 > SLOW_ETA_MS) {
                st.tried[idx] = true;
                st.speeds[idx] = sp;
                var nxt = !st.tried[list.length - 1] && idx !== list.length - 1
                  ? { idx: list.length - 1, settled: false } : pickNext();
                if (nxt.idx === idx) {
                  st.settled = true;
                  log('五条线路都较慢，已选最快的' + routeName(idx) + '继续下载', 'warn');
                  status('五条线路都较慢，已选最快的' + routeName(idx) + '继续下载…');
                } else {
                  slowAbort = true;
                  st.settled = nxt.settled;
                  var etaMin = Math.ceil(remain / sp / 60);
                  log(routeName(idx) + '太慢（约 ' + size(Math.round(sp)) + '/s，预计还要 ' +
                      etaMin + ' 分钟），切换到' + routeName(nxt.idx) + '续传…', 'warn');
                  status(routeName(idx) + '太慢，切换到' + routeName(nxt.idx) + '续传…');
                  dlReport('switch', t.game || t.label, fileOf(PIECES[i]), idx, false,
                           st.len, now - routeT0,
                           routeName(idx) + '太慢 ' + Math.round(sp / 1024) + 'KB/s -> ' + routeName(nxt.idx));
                  st.nextIdx = nxt.idx;
                  ac.abort();
                  throw { slowSwitch: true };
                }
              }
            }
            return pump();
          });
        })();
      }).catch(function (e) {
        disarm();
        if (slowAbort) return pullFrom(list, st.nextIdx, i, st);
        var why = (e && e.name === 'AbortError') ? '6 秒没收到数据（卡住）' : String((e && e.message) || e);
        log(routeName(idx) + '下载失败：' + why, 'err');
        clog('download failed [' + SRC_NAMES[idx] + ']: ' + why);
        dlReport('auto-fail', t.game || t.label, fileOf(PIECES[i]), idx, false,
                 st.len, performance.now() - routeT0, why);
        st.tried[idx] = true;
        st.speeds[idx] = -1;   /* 故障线不再选回 */
        st.settled = false;
        var nxt = pickNext();
        if (nxt.idx < 0 || (nxt.settled && (st.speeds[nxt.idx] || 0) < 0)) throw e;
        st.settled = nxt.settled;
        status(routeName(idx) + '不可用，切换到' + routeName(nxt.idx) + '续传…');
        return pullFrom(list, nxt.idx, i, st);
      });
    }

    /* 探测下载源:五条线并行探测,按响应时间排序 */
    var PROBE_MS = 5000;
    var MAX_ROUNDS = 3;
    var STS = PIECES.map(function () {
      return { parts: [], len: 0, tried: {}, speeds: {}, settled: false, t0: performance.now(), order: null, round: 1 };
    });
    function probeAll(u, i, round) {
      var list = cands(u);
      status('网络环境检测中' + (round > 1 ? '（第 ' + round + ' 轮）' : '') + '…');
      var active = list.map(function (_, k) { return k; }).filter(function (k) { return round > 1 || k < list.length - 1; });
      return new Promise(function (resolve) {
        var res = [], pending = active.length, done = false, grace = null;
        function finish() {
          if (done) return;
          done = true;
          clearTimeout(grace);
          var okRes = res.filter(function (r) { return r.ok; }).sort(function (a, b) { return b.speed - a.speed; });
          var one = 0;
          okRes.forEach(function (r) { if (r.one > one) one = r.one; });
          if (one) pieceTotal[i] = one;
          total = pieceTotal.reduce(function (a, b) { return a + (b || 0); }, 0) || PIECES.length;
          bump();
          var seen = {};
          res.forEach(function (r) { seen[r.idx] = true; });
          var late = active.filter(function (k) { return !seen[k]; });
          resolve({
            order: okRes.map(function (r) { return r.idx; }).concat(late),
            dead: res.filter(function (r) { return !r.ok; }).map(function (r) { return r.idx; })
          });
        }
        active.forEach(function (k) { var url = list[k];
          var ac = new AbortController();
          var tm = setTimeout(function () { ac.abort(); }, PROBE_MS);
          var t0 = performance.now();
          fetch(url, { method: 'GET', headers: { Range: 'bytes=0-262143' }, cache: 'no-store', signal: ac.signal }).then(function (r) {
            if (r.status !== 206 && !r.ok) { clearTimeout(tm); throw new Error('HTTP ' + r.status); }
            var got = 0, reader = r.body && r.body.getReader ? r.body.getReader() : null;
            function drain() {
              if (!reader || got >= 262144) return Promise.resolve();
              return reader.read().then(function (x) {
                if (x.done) return;
                got += x.value.length;
                return drain();
              });
            }
            return drain().then(function () {
            clearTimeout(tm);
            if (reader) { try { reader.cancel(); } catch (e) {} }
            var cr = r.headers.get('content-range'), one = 0;
            if (cr) { var m = cr.match(/\/(\d+)\s*$/); if (m) one = parseInt(m[1], 10); }
            if (!one) {
              one = parseInt(r.headers.get('content-length') || '0', 10) || 0;
              if (one <= 1) one = 0;
            }
            var ms = Math.max(1, Math.round(performance.now() - t0));
            var speed = got / ms * 1000;
            if (!done) log(SRC_NAMES[k] + ' 探测通过（' + r.status + '，' + Math.round(speed / 1024) + ' KB/s）');
            res.push({ idx: k, ms: ms, one: one, ok: true, speed: speed });
            if (!done && one && speed > 0 && one / speed < 30) finish();
            else if (!grace && !done) grace = setTimeout(finish, 1000);
            });
          }).catch(function (e) {
            clearTimeout(tm);
            var ms = Math.round(performance.now() - t0);
            var why = (e && e.name === 'AbortError') ? '5 秒没响应（超时）' : String((e && e.message) || e);
            if (!done) {
              log(SRC_NAMES[k] + ' 探测失败：' + why + '（' + ms + ' ms）', 'warn');
              dlReport('probe-fail', t.game || t.label, fileOf(PIECES[i]), k, false, 0, ms, why + ' 第' + round + '轮');
            }
            res.push({ idx: k, ms: ms, one: 0, ok: false, speed: 0 });
          }).then(function () {
            pending--;
            if (!pending) finish();
          });
        });
      });
    }
    function attempt(round) {
      setSlot('wait on', '正在获取补丁…', round > 1 ? '第 ' + round + ' 轮重试…' : '正在探测补丁源…', false);
      if (round > 1) {
        log('第 ' + round + ' 轮重试，重新探测五条线路…', 'warn');
        status('线路不稳定，正在第 ' + round + ' 轮重试…');
      }
      return Promise.all(PIECES.map(function (u, i) {
        if (chunks[i]) return Promise.resolve();
        var st = STS[i];
        st.round = round;
        st.tried = {}; st.speeds = {}; st.settled = false; st.reeval = 0;
        return probeAll(u, i, round).then(function (pr) {
          var list = cands(u);
          if (!pr.order.length) {
            log('五条线路都没探通，启动 Kunlun 线路', 'warn');
            st.order = [list.length - 1];
          } else {
            st.order = pr.order.concat([list.length - 1]);
            pr.dead.forEach(function (k) { st.tried[k] = true; st.speeds[k] = -1; });
            log('已选定补丁源：' + SRC_NAMES[pr.order[0]] + '（探测最快）');
          }
          return pullFrom(list, st.order[0], i, st);
        });
      })).catch(function (e) {
        if (round >= MAX_ROUNDS) throw e;
        return new Promise(function (resolve) { setTimeout(resolve, 3000); }).then(function () {
          return attempt(round + 1);
        });
      });
    }
    function showFailDialog() {
      var dialog = document.getElementById('pkgDialog');
      if (!dialog) {
        dialog = document.createElement('dialog');
        dialog.className = 'pkg-dialog'; dialog.id = 'pkgDialog';
        document.body.appendChild(dialog);
        dialog.addEventListener('click', function (event) { if (event.target === dialog) dialog.close(); });
      }
      var box = document.createElement('div'); box.className = 'pkg-box';
      var close = document.createElement('button'); close.className = 'pkg-close'; close.textContent = '×'; close.type = 'button';
      close.addEventListener('click', function () { dialog.close(); });
      var title = document.createElement('h3'); title.className = 'pkg-title'; title.textContent = '当前网络无法获取补丁';
      var note = document.createElement('p'); note.className = 'pkg-note';
      note.textContent = '五条线路重试多次仍无法下载。可以使用本地工具打补丁，补丁由工具自动获取，不受网页线路影响。';
      box.appendChild(close); box.appendChild(title); box.appendChild(note);
      var pc = document.createElement('a'); pc.className = 'pkg-btn';
      pc.href = 'https://modelscope.cn/datasets/flyheadko/TRANSLATE/resolve/master/fushigi_patcher.zip';
      pc.target = '_blank'; pc.rel = 'noopener'; pc.textContent = '下载 PC 工具（Windows）→';
      box.appendChild(pc);
      var apk = document.createElement('a'); apk.className = 'pkg-btn';
      apk.href = 'https://modelscope.cn/studio/flyheadko/DLM-Voice/resolve/master/UNIPtachter.apk';
      apk.target = '_blank'; apk.rel = 'noopener'; apk.textContent = '下载安卓工具 →';
      box.appendChild(apk);
      var man = document.createElement('button'); man.className = 'pkg-copy'; man.type = 'button';
      man.textContent = '切换到手动模式';
      man.addEventListener('click', function () { dialog.close(); setMode('man'); });
      box.appendChild(man);
      dialog.replaceChildren(box);
      if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
    }
    attempt(1).then(function () {
      var n = 0;
      chunks.forEach(function (c) { if (c) n += c.length; });
      var all = new Uint8Array(n), off = 0;
      chunks.forEach(function (c) { if (c) { all.set(c, off); off += c.length; } });

      var info = identify(all);
      S.pat = { name: 'patch', bytes: all, fmt: info.name };
      AUTO.busy = false;
      AUTO.done = true;

      elProg.classList.remove('on');
      setSlot('done', '补丁已就绪，正在应用补丁', '准备完成', false);
      log('补丁已获取，共 ' + size(n), 'ok');
      clog('patch fetched: ' + n + ' bytes');

      if (mode === 'auto') {
        status('补丁就绪，正在自动打补丁，请勿关闭页面…');
        setTimeout(applyPatch, 60);
      } else {
        status('补丁就绪，可以开始打补丁了');
      }
      refresh();
    }).catch(function (e) {
      AUTO.busy = false;
      elProg.classList.remove('on');
      setSlot('fail', '补丁获取失败', '点右侧重试', true);
      var why = String((e && e.message) || e);
      log('补丁获取失败：' + why, 'err');
      try { console.error('[不思议补丁] autopatch failed:', e); } catch (err) {}
      status('补丁获取失败（' + why + '），可点「重新获取」重试，或改用手动模式', 'err');
      refresh();
      showFailDialog();
    });
  }


  function setMode(m) {
    if (m === mode) return;
    if (S.out) {
      log('已生成汉化版，如需重来请先点「重置」', 'warn');
      return;
    }
    mode = m;
    $('pMAuto').classList.toggle('on', m === 'auto');
    $('pMMan').classList.toggle('on', m === 'man');
    $('dPat').classList.toggle('hide', m === 'auto');
    var dlRow = $('pDlRow');
    if (dlRow) dlRow.classList.toggle('hide', m === 'auto');
    elSlot.classList.remove('hide');

    if (m === 'auto') {
      S.pat = null;
      S.out = null;
      AUTO.done = false;
      $('nPat').textContent = '';
      $('mPat').textContent = '';
      $('dPat').classList.remove('filled');
      $('fPat').value = '';
      setSlot('on', '等待 游戏镜像文件', '选择原版 游戏镜像文件 后自动获取补丁', false);
      if (S.rom) autopatch();
    } else {
      elProg.classList.remove('on');
      AUTO.busy = false;
      setSlot('on', '手动模式', '请同时选择原版 游戏镜像文件 和补丁文件', false);
      if (S.rom) log('已切换到手动模式');
    }
    refresh();
  }


  function romOk() {
    return !!(S.rom && S.rom.crc && targetFor(S.rom.crc));
  }
  function canRun() {
    if (!S.rom || !S.pat || AUTO.busy) return false;
    /* 自动模式必须版本命中；手动模式只要求补丁自带校验 */
    return mode === 'auto' ? romOk() : true;
  }
  function refresh() {
    elRun.disabled = !canRun();
  }

  function normName(n) { return String(n || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function manualGame() {
    var t = S.rom && S.rom.crc ? targetFor(S.rom.crc) : null;
    if (t) return t.game || t.label || '';
    var pn = normName(S.pat && S.pat.name);
    if (!pn) return '';
    var pools = [TARGETS, (window.FushigiContent && window.FushigiContent.targets) || {}];
    for (var p = 0; p < pools.length; p++) {
      for (var crc in pools[p]) {
        var tg = pools[p][crc], srcs = (tg.src || []).concat(tg.back || []);
        for (var i = 0; i < srcs.length; i++) {
          if (normName(fileOf(srcs[i])) === pn) return tg.game || tg.label || '';
        }
      }
    }
    return '';
  }

  function applyPatch() {
    if (!S.rom || !S.pat) return;

    elRun.disabled = true;
    elProg.classList.add('on','working');
    setPct(100);
    status('正在应用补丁，请勿关闭页面…');

    setTimeout(async function () {
      try {
        var t0 = performance.now();
        var romCopy = S.rom.bytes.buffer.slice(0);
        var patCopy = S.pat.bytes.buffer.slice(0);
        var res = await workerCall({ cmd: 'apply', rom: romCopy, pat: patCopy,
          romName: S.rom.name, patName: S.pat.name }, [romCopy, patCopy]);
        var dt = (performance.now() - t0) / 1000;
        S.out = new Uint8Array(res.buf);
        S.name = outName();

        if (mode === 'man') {
          dlReport('manual-ok', manualGame(), S.pat.name || '', -1, true,
                   S.pat.bytes ? S.pat.bytes.length : 0, dt * 1000, '');
        }
        log('补丁应用完成', 'ok');

        var pn = $('pName');
        pn.textContent = '';
        var tag = document.createElement('span');
        tag.className = 'rainbow-tag';
        tag.textContent = '【已生成汉化版】';
        pn.appendChild(tag);
        pn.appendChild(document.createTextNode(S.name));
        $('pMeta').textContent = size(S.out.length) + '  ·  用时 ' + dt.toFixed(1) + ' 秒';
        var sh = $('pSaveHint');
        if (sh) sh.textContent = '保存前请确认目标位置至少有 ' +
          Math.max(1, Math.ceil(S.out.length / 1073741824 * 2)) + 'GB 空余储存空间';
        var mt = $('pMobileTip');
        if (mt) mt.style.display = MOBILE ? '' : 'none';
        elRes.classList.add('on');
        elBar.classList.add('hide');
        elSlot.classList.add('hide');
        romDone();
        status('');
      } catch (e) {
        var msg = String((e && e.message) || e);
        if (mode === 'man') {
          dlReport('manual-fail', manualGame(), S.pat.name || '', -1, false,
                   S.pat.bytes ? S.pat.bytes.length : 0, 0, msg.slice(0, 80));
        }
        log('补丁应用失败', 'err');
        if (/secondary decompressor|deltaIndicator|not implemented/i.test(msg)) {
          status('这个补丁浏览器解不了，请改用本地补丁工具', 'err');
        } else {
          status('应用失败，请确认游戏镜像文件版本，或改用本地补丁工具', 'err');
        }
      } finally {
        elProg.classList.remove('working');
        elProg.classList.remove('on');
        refresh();
      }
    }, 30);
  }

  function outName() {
    var t = S.rom && S.rom.crc ? targetFor(S.rom.crc) : null;
    if (t && t.out) return t.out;
    var n = S.rom ? S.rom.name : 'rom.bin';
    var m = n.match(/(\.[^.]+)$/);
    return n.replace(/(\.[^.]+)$/, '') + '_汉化' + (m ? m[1] : '.bin');
  }


  function writeAll(w, u8, onStep) {
    var CH = 8 * 1024 * 1024, off = 0;
    return (function step() {
      if (off >= u8.length) return Promise.resolve();
      var end = Math.min(off + CH, u8.length);
      var part = u8.slice(off, end);
      return w.write(part).then(function () {
        off = end;
        if (onStep) onStep(off / u8.length);
        return step();
      });
    })();
  }

  var sbWrap = $('pSbWrap');
  var sbProg = $('pSbProg').querySelector('i');
  var sbPct = $('pSbPct');
  function saveBar(on, p) {
    sbWrap.classList.toggle('on', on);
    if (p !== undefined) {
      sbProg.style.width = Math.round(p * 100) + '%';
      sbPct.textContent = Math.round(p * 100) + '%';
    }
  }

  var MOBILE = /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Macintosh|Mac OS X/.test(navigator.userAgent));
  var INAPP = /MicroMessenger|QQ\/|Weibo|BiliApp|baiduboxapp|AlipayClient|DingTalk/i.test(navigator.userAgent);

  function shareFile() {
    return new Promise(function (resolve) {
      var f;
      try { f = new File([S.out], S.name, { type: 'application/octet-stream' }); }
      catch (e) { resolve('no'); return; }
      if (!navigator.share || !navigator.canShare || !navigator.canShare({ files: [f] })) {
        resolve('no'); return;
      }
      navigator.share({ files: [f], title: S.name }).then(function () {
        resolve('ok');
      }).catch(function (e) {
        resolve(e && e.name === 'AbortError' ? 'cancel' : 'no');
      });
    });
  }

  function anchorDownload(okMsg) {
    var hint = $('pSaveHint');
    var url = URL.createObjectURL(new Blob([S.out]));
    var framed = false;
    try { framed = window.top !== window.self; } catch (e) { framed = true; }

    if (!framed) {
      try {
        var a = document.createElement('a');
        a.href = url;
        a.download = S.name;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        dlReport('save-click', '', S.name, -1, true, S.out.length, 0, '浏览器下载'); log('已开始下载', 'ok');
        status('已开始下载，请留意浏览器下载列表', 'ok');
        if (hint) hint.textContent = okMsg || '文件将保存到浏览器默认下载目录';
      } catch (e) {
        window.open(url, '_blank');
        status('已在新页面开始下载', 'ok');
      }
    } else {
      window.open(url, '_blank');
      status('已在新页面开始下载', 'ok');
      if (hint) hint.textContent = '文件已在新页面开始下载，请留意浏览器下载列表';
    }
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  function downloadDirect() {
    if (!S.out) return;
    var hint = $('pSaveHint');

    if (MOBILE) {
      if (INAPP) {
        log('内置浏览器无法下载', 'warn');
        status('请点右上角「…」→「在浏览器打开」后再下载', 'err');
        if (hint) hint.textContent = '请点右上角「…」→「在浏览器打开」后重试';
        return;
      }
      status('正在准备文件，稍后会弹出系统面板…');
      shareFile().then(function (r) {
        if (r === 'ok') { dlReport('save-ok', '', S.name, -1, true, S.out.length, 0, '系统面板'); status('已通过系统面板保存', 'ok'); return; }
        if (r === 'cancel') { dlReport('save-cancel', '', S.name, -1, false, S.out.length, 0, '系统面板'); status('已取消保存'); return; }
        anchorDownload('已开始下载，请到「文件」App 或浏览器下载列表里查看');
      });
      return;
    }
    anchorDownload();
  }

  function saveAs() {
    if (!S.out) return;
    var hint = $('pSaveHint');
    var canPicker = false;
    try { canPicker = !!(window.showSaveFilePicker && window.top === window.self); }
    catch (e) { canPicker = false; }

    if (!canPicker) { downloadDirect(); return; }

    var exM = S.name.match(/\.[^.]+$/);
    var ex = exM ? exM[0].toLowerCase() : '.bin';
    window.showSaveFilePicker({
      suggestedName: S.name,
      types: [{ description: '汉化版游戏', accept: { 'application/octet-stream': [ex] } }]
    }).then(function (h) {
      return h.createWritable();
    }).then(function (w) {
      status('正在写入文件，请勿关闭页面…');
      saveBar(true, 0);
      return writeAll(w, S.out, function (p) { saveBar(true, p); })
        .then(function () { return w.close(); });
    }).then(function () {
      saveBar(false);
      dlReport('save-ok', '', S.name, -1, true, S.out.length, 0, '另存为'); status('汉化版游戏已保存', 'ok');
      if (hint) hint.textContent = '文件已保存到指定位置';
    }).catch(function (e) {
      saveBar(false);
      if (e && e.name === 'AbortError') { dlReport('save-cancel', '', S.name, -1, false, S.out.length, 0, '另存为'); status('已取消保存'); return; }
      downloadDirect();
    });
  }

  /* 环境提示：手机端隐藏「另存为」（浏览器没这个能力） */
  (function envHint() {
    var hint = $('pSaveHint');
    if (MOBILE) {
      var b2 = $('pSave');
      if (b2) b2.style.display = 'none';
    }
    if (!hint) return;
    if (INAPP) hint.textContent = '当前在 App 内置浏览器中，点右上角「…」→「在浏览器打开」后再下载';
    else if (MOBILE) hint.textContent = '手机会弹出系统面板，选「存储到文件 / 下载」保存';
    else hint.textContent = '直接下载进浏览器默认目录；另存为可自选位置';
  })();


  function reset() {
    S = { rom: null, pat: null, out: null, name: '' };
    AUTO.busy = false;
    AUTO.done = false;
    ['nRom', 'mRom', 'nPat', 'mPat'].forEach(function (id) { $(id).textContent = ''; });
    $('fRom').value = '';
    $('fPat').value = '';
    romTitle(false);
    $('dRom').classList.remove('filled', 'bad');
    $('dPat').classList.remove('filled');
    elProg.classList.remove('on');
    setPct(0);
    elBar.classList.remove('hide');
    elSlot.classList.remove('hide');
    elRes.classList.remove('on');
    saveBar(false);
    setSlot('on', '等待 游戏镜像文件',
      mode === 'auto' ? '选择原版 游戏镜像文件 后自动获取补丁' : '请同时选择原版 游戏镜像文件 和补丁文件', false);
    elLog.textContent = '';
    var sh = $('pSlowHint'); if (sh) sh.classList.add('hide');
    status('选择原版 游戏镜像文件 后开始');
    refresh();
    log('已重置');
  }


  document.addEventListener('fushigi:content-loading', catalogChanged);
  document.addEventListener('fushigi:content-ready', catalogChanged);
  document.addEventListener('fushigi:content-error', catalogChanged);
  $('pMAuto').addEventListener('click', function () { setMode('auto'); });
  $('pMMan').addEventListener('click', function () { setMode('man'); });
  elSlotR.addEventListener('click', function () { if (mode === 'auto' && S.rom) autopatch(); });
  elRun.addEventListener('click', applyPatch);
  $('pDl').addEventListener('click', downloadDirect);
  $('pSave').addEventListener('click', saveAs);
  $('pRst').addEventListener('click', reset);

  /* ---------------- 本地补丁工具下载：主源 -> GitHub 备用 -> 报错 ---------------- */
  var elDl = $('pLocal');
  var elDlMsg = $('pLocalMsg');
  var dlBusy = false;

  function dlSay(msg, cls) {
    if (!elDlMsg) return;
    elDlMsg.textContent = msg || '';
    elDlMsg.className = 'pl-msg' + (cls ? ' ' + cls : '');
  }

  /* 探测单个地址：先拿真实状态码，被 CORS 挡住时只判断域名是否可达 */
  function dlProbe(url) {
    function once(opt, ms) {
      return new Promise(function (res) {
        var ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var tm = setTimeout(function () { if (ac) ac.abort(); res(false); }, ms);
        fetch(url, Object.assign({ cache: 'no-store', signal: ac ? ac.signal : undefined }, opt))
          .then(function (r) {
            clearTimeout(tm);
            if (opt.mode === 'no-cors') return res(true);
            var bad = r.status === 403 || r.status === 404 || r.status === 410;
            res(!bad && (r.ok || r.status === 206 || r.status === 416));
          })
          .catch(function () { clearTimeout(tm); res(false); });
      });
    }
    return once({ method: 'GET', headers: { Range: 'bytes=0-0' } }, 5000).then(function (ok) {
      if (ok) return true;
      return once({ method: 'HEAD', mode: 'no-cors' }, 4000);
    });
  }

  function dlFail() {
    if (!elDlMsg) return;
    elDlMsg.className = 'pl-msg err';
    elDlMsg.innerHTML = '两个下载源都连不上，请稍后重试，或手动打开 ' +
      '<a href="' + elDl.href + '" target="_blank" rel="noopener">主源</a> / ' +
      '<a href="' + elDl.dataset.alt + '" target="_blank" rel="noopener">备用源</a>。';
  }

  if (elDl && elDl.dataset.alt) {
    elDl.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (dlBusy) return;
      dlBusy = true;
      dlSay('正在检查下载源…');
      dlProbe(elDl.href).then(function (ok) {
        if (ok) {
          dlBusy = false;
          dlSay('');
          location.href = elDl.href;
          return null;
        }
        dlSay('主下载源不可用，正在切换备用源…');
        return dlProbe(elDl.dataset.alt).then(function (ok2) {
          dlBusy = false;
          if (ok2) {
            dlSay('已切换到 GitHub 备用源', 'ok');
            location.href = elDl.dataset.alt;
          } else {
            dlFail();
          }
        });
      });
    });
  }

  bind('dRom', 'fRom', 'rom', 'nRom', 'mRom');
  bind('dPat', 'fPat', 'pat', 'nPat', 'mPat');

  setSlot('on', '等待 游戏镜像文件', '选择原版 游戏镜像文件 后自动获取补丁', false);
  refresh();
})();
