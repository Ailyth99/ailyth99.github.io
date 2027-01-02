(function () {
  'use strict';
  var modal = document.getElementById('gameModal');
  var plat = document.getElementById('gmPlat');
  var title = document.getElementById('gmTitle');
  var guideLink = document.getElementById('gmGuide');
  var pkg = document.getElementById('gmPkg');
  var patch = document.getElementById('gmPatch');
  var fixed = {
    f1: { title: '不可思议游戏 朱雀异闻', platform: 'PS2' },
    f2: { title: '不可思议游戏 玄武开传外传 镜之巫女', platform: 'PS2' },
    f3: { title: '不可思议游戏 玄武开传外传 镜之巫女', platform: 'PSP' },
    f4: { title: '不可思议游戏DS', platform: 'NDS' }
  };
  function gameOf(id) {
    if (fixed[id]) return fixed[id];
    var data = window.FushigiContent && window.FushigiContent.data;
    if (!data) return null;
    return data.games.find(function (g) { return g.id === id; }) || null;
  }
  function guideOf(id) {
    var data = window.FushigiContent && window.FushigiContent.data;
    if (!data) return null;
    return data.guides.find(function (g) { return g.gameIds.indexOf(id) >= 0; }) || null;
  }
  function busy() {
    var st = document.getElementById('pSt');
    return st && /正在|下载中|应用补丁|校验/.test(st.textContent) && !/完成|失败|选择/.test(st.textContent);
  }
  function open(id) {
    var g = gameOf(id);
    if (!g) return;
    plat.textContent = g.platform;
    title.textContent = g.title;
    var guide = guideOf(id);
    guideLink.hidden = !guide;
    if (g.kind === 'package') {
      patch.hidden = true;
      pkg.hidden = false;
      var d = g.download || {};
      pkg.innerHTML = '';
      var p = document.createElement('p');
      p.className = 'gm-note';
      p.textContent = d.note || '';
      var a = document.createElement('a');
      a.className = 'p-btn gm-dl';
      a.href = d.url || '#';
      a.target = '_blank'; a.rel = 'noopener';
      a.textContent = '下载补丁文件' + (d.size ? '（' + d.size + '）' : '');
      pkg.append(p, a);
      (d.backups || []).slice(0, 2).forEach(function (b, i) {
        var ba = document.createElement('a');
        ba.className = 'p-btn ghost gm-dl';
        ba.href = b.url; ba.target = '_blank'; ba.rel = 'noopener';
        ba.textContent = b.label || ('备用下载 ' + (i + 1));
        pkg.append(ba);
      });
    } else {
      pkg.hidden = true;
      patch.hidden = false;
    }
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    history.replaceState(null, '', '?game=' + encodeURIComponent(id));
  }
  function close() {
    if (busy() && !confirm('补丁正在处理中，关闭会中断，确定关闭吗？')) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    history.replaceState(null, '', location.pathname);
  }
  document.addEventListener('click', function (e) {
    var card = e.target.closest('[data-game]');
    if (card) open(card.dataset.game);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.dataset && e.target.dataset.game) open(e.target.dataset.game);
    if (e.key === 'Escape' && !modal.hidden) close();
  });
  document.getElementById('gmClose').addEventListener('click', close);
  modal.addEventListener('click', function (e) { if (e.target === modal && !busy()) close(); });
  guideLink.addEventListener('click', function () { modal.hidden = true; document.body.style.overflow = ''; });
  document.addEventListener('fushigi:content-ready', function () {
    var id = new URLSearchParams(location.search).get('game');
    if (id) open(id);
  });
})();
