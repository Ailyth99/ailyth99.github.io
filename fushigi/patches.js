/* =========================================================
   不可思议汉化组 — 补丁下载页
   基础四作直接列在下面；新增作品从 data/content.json 读取。
   ========================================================= */
(function () {
  'use strict';

  var MS = 'https://modelscope.cn/datasets/flyheadko/TRANSLATE/resolve/master/';
  var GH = 'https://github.com/EiliaLan/fushigi_patcher/releases/download/1.0/';

  /* 基础作品：补丁地址与版本信息和打补丁页共用同一套 */
  var LIST = [
    {
      platform: 'PS2', title: '不可思议游戏 朱雀异闻',
      rom: 'Fushigi Yuugi - Suzaku Ibun (Japan).iso',
      file: 'SUZAKU_PS2.PATCH',
      url: MS + 'SUZAKU_PS2.PATCH?view=false', back: GH + 'SUZAKU_PS2.PATCH',
      versions: [
        { serial: 'SLPM-669.99', label: '通常版', crc: 'D1CE410B' },
        { serial: 'SLPM-669.98', label: '限定版', crc: 'DC1A0D1E' }
      ]
    },
    {
      platform: 'PS2', title: '不可思议游戏 玄武开传外传 镜之巫女',
      rom: 'Fushigi Yuugi - Genbu Kaiden Gaiden - Kagami no Miko (Japan).iso',
      file: 'Fushigi Yuugi - Genbu Kaiden Gaiden - Kagami no Miko (Japan)_patch.xdelta',
      url: MS + 'Fushigi%20Yuugi%20-%20Genbu%20Kaiden%20Gaiden%20-%20Kagami%20no%20Miko%20(Japan)_patch.xdelta?view=false',
      back: GH + 'Fushigi.Yuugi.-.Genbu.Kaiden.Gaiden.-.Kagami.no.Miko.Japan._patch.xdelta',
      versions: [
        { serial: 'SLPM-66024', label: '普通版', crc: '6FD8DFF6' },
        { serial: 'SLPM-66023', label: '限定版', crc: 'FA881391' }
      ]
    },
    {
      platform: 'PSP', title: '不可思议游戏 玄武开传外传 镜之巫女',
      rom: 'Fushigi Yuugi - Genbu Kaiden Gaiden - Kagami no Miko (Japan).iso',
      file: 'PSP_Fushigi Yuugi - Genbu Kaiden Gaiden - Kagami no Miko_patch.xdelta',
      url: MS + 'PSP_Fushigi%20Yuugi%20-%20Genbu%20Kaiden%20Gaiden%20-%20Kagami%20no%20Miko_patch.xdelta?view=false',
      back: GH + 'PSP_Fushigi.Yuugi.-.Genbu.Kaiden.Gaiden.-.Kagami.no.Miko_patch.xdelta',
      versions: [
        { serial: 'ULJM-05175', label: '普通版', crc: '0D68AF2E' },
        { serial: 'ULJM-05175', label: 'bahamut 版', crc: 'E50B8E31' }
      ]
    },
    {
      platform: 'NDS', title: '不可思议游戏DS',
      rom: 'Fushigi Yuugi DS (Japan).nds',
      file: 'FushigiYuugiDS.patch',
      url: MS + 'FushigiYuugiDS.patch?view=false', back: GH + 'FushigiYuugiDS.patch',
      versions: [
        { serial: '', label: '标准原版', crc: '991E4757' },
        { serial: '', label: '8004110 发行版', crc: '13D8B937' }
      ]
    }
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* modelscope 的 resolve 地址加 ?view=false 才会直接下载 */
  function dl(url) {
    if (!url) return '';
    if (/modelscope\.cn/.test(url) && url.indexOf('?') < 0) return url + '?view=false';
    return url;
  }
  function baseName(url) {
    var s = String(url || '').split('#')[0].split('?')[0];
    s = s.substring(s.lastIndexOf('/') + 1);
    try { return decodeURIComponent(s); } catch (e) { return s; }
  }

  function card(it) {
    var crc = (it.versions || []).map(function (v) {
      return '<span><i>' + esc(v.serial || '') + '</i>' + esc(v.label || '') +
        '<em>' + esc(v.crc || '') + '</em></span>';
    }).join('');
    var back = it.back && it.back !== it.url
      ? '<a class="btn ghost" href="' + esc(it.back) + '" download>备用下载</a>' : '';
    return '<article class="card">' +
      '<div class="c-top"><span class="plat">' + esc(it.platform) + '</span>' +
      '<h2>' + esc(it.title) + '</h2></div>' +
      '<div class="c-crc">' + crc + '</div>' +
      (it.rom ? '<div class="c-rom">' + esc(it.rom) + '</div>' : '') +
      '<div class="c-dl"><span class="fn">' + esc(it.file || baseName(it.url)) + '</span>' +
      '<a class="btn" href="' + esc(it.url) + '" download>下载补丁</a>' + back +
      '</div></article>';
  }

  function render(extra, bad) {
    var list = document.getElementById('list');
    list.innerHTML = LIST.concat(extra || []).map(card).join('');
    var msg = document.getElementById('msg');
    if (bad) {
      msg.className = 'msg bad';
      msg.textContent = '更多作品的补丁暂时没读到，刷新页面再试。';
    } else {
      msg.textContent = '';
    }
  }

  /* 新增作品（沙漠王国、Are You Alice、众神的恶作剧……）从 content.json 取 */
  function fromSite() {
    return fetch('data/content.json', { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (d) {
        var patches = Object.create(null);
        (d.patches || []).forEach(function (p) { patches[p.id] = p; });

        var out = [];
        (d.games || [])
          .filter(function (g) { return g.enabled !== false; })
          .sort(function (a, b) { return (a.order || 0) - (b.order || 0); })
          .forEach(function (g) {
            var vs = (g.versions || []).filter(function (v) { return v && patches[v.patchId]; });
            if (!vs.length) return;
            var f = (patches[vs[0].patchId].files || [])[0];
            if (!f || !f.url) return;
            out.push({
              platform: g.platform || '',
              title: g.title || '',
              rom: vs[0].romName || '',
              file: baseName(f.url),
              url: dl(f.url),
              back: f.fallbackUrl ? dl(f.fallbackUrl) : '',
              versions: vs.map(function (v) {
                return { serial: v.serial, label: v.label, crc: v.crc32 };
              })
            });
          });
        return out;
      });
  }

  fromSite().then(function (extra) {
    render(extra, false);
  }).catch(function () {
    render([], true);
  });
})();
