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
    plat.textContent = g.platform; plat.style.background = ({PSP:'#fdf0f3',PSV:'#eef7f1',PS2:'#f2effa',NDS:'#fdf6ec'})[g.platform]||'#fff';
    title.textContent = g.title;
    var guide = guideOf(id);
    guideLink.hidden = !guide;
    if (g.kind === 'package') {
      patch.hidden = true;
      pkg.hidden = false;
      var d = g.download || {};
      pkg.innerHTML = '';
      var meta = document.createElement('div'); meta.className = 'gm-meta';
      [['补丁文件下载',''],['编号：',d.serial],['容量：',d.size],['补丁版本：',d.version],['发布：',d.releasedAt]].forEach(function(x){ if(x[0]==='补丁文件下载'||x[1]){var s=document.createElement('span'); s.textContent=x[0]; if(x[1]){var b=document.createElement('b');b.textContent=x[1];s.append(b);} meta.append(s);} });
      var a = document.createElement('a');
      a.className = 'p-btn gm-dl';
      a.href = d.url || '#';
      a.target = '_blank'; a.rel = 'noopener';
      a.textContent = '下载补丁文件（直连）';
      a.addEventListener('click', function(){ try{ var ua=navigator.userAgent; var dev=/Windows NT/.test(ua)?'desktop':(/iPad|Tablet/.test(ua)?'tablet':(/Mobi|Android|iPhone/.test(ua)?'mobile':'desktop')); var body=JSON.stringify({kind:'psv-click',game:g.title,file:d.serial||'',route:d.route||'psv',device:dev}); if(navigator.sendBeacon) navigator.sendBeacon('https://dl.morrigan.cv/report',new Blob([body],{type:'text/plain'})); else fetch('https://dl.morrigan.cv/report',{method:'POST',body:body,headers:{'Content-Type':'text/plain'},keepalive:true}); }catch(e){} });
      var p = document.createElement('p');
      p.className = 'gm-note';
      p.textContent = d.note || '';
      pkg.append(meta, a);
      (d.backups || []).slice(0, 2).forEach(function (b, i) {
        var ba = document.createElement('a');
        ba.className = 'p-btn ghost gm-dl';
        ba.href = b.url; ba.target = '_blank'; ba.rel = 'noopener';
        ba.textContent = b.label || ('备用下载 ' + (i + 1));
        ba.addEventListener('click', function(){ try{ var ua=navigator.userAgent; var dev=/Windows NT/.test(ua)?'desktop':(/iPad|Tablet/.test(ua)?'tablet':(/Mobi|Android|iPhone/.test(ua)?'mobile':'desktop')); var body=JSON.stringify({kind:'psv-click',game:g.title,file:d.serial||'',route:b.route||'psv',device:dev}); if(navigator.sendBeacon) navigator.sendBeacon('https://dl.morrigan.cv/report',new Blob([body],{type:'text/plain'})); else fetch('https://dl.morrigan.cv/report',{method:'POST',body:body,headers:{'Content-Type':'text/plain'},keepalive:true}); }catch(e){} });
        pkg.append(ba);
      });
      pkg.append(p);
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
