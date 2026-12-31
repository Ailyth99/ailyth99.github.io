/* Ouran Host Club guide — route renderer */
(function () {
  'use strict';
  var D = window.GUIDE;
  var R = D.routes;
  var cur = 0;        // current route
  var curSec = 0;     // current section within route

  var $ = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ---------- nav ---------- */
  function nav() {
    var h = '';
    R.forEach(function (r, i) {
      h += '<button data-i="' + i + '">' + esc(r.name) + '</button>';
    });
    h += '<button data-i="-1">系统说明</button>';
    $('nav').innerHTML = h;
    $('nav').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var i = +b.dataset.i;
      if (i < 0) { showSys(); } else { cur = i; curSec = 0; render(); }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- side picker ---------- */
  function pick() {
    var h = '';
    R.forEach(function (r, i) {
      h += '<button data-i="' + i + '"' + (i === cur ? ' class="on"' : '') + '>' +
        '<span class="av"><img src="' + r.img[0] + '" alt=""></span>' +
        '<span class="nm">' + esc(r.name) +
        '<div class="no">CV ' + esc(r.cv) + '</div></span>' +
        '</button>';
    });
    $('pick').innerHTML = h;
  }
  $('pick').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    cur = +b.dataset.i; curSec = 0; render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------- route view ---------- */
  function stepHtml(s, n) {
    if (s.k === 'serve') {
      return '<div class="srv"><span class="ic">客</span>' +
        '<span class="tx">接客</span>' +
        '<span class="hint">对象随机 · 善用快速存档</span></div>';
    }
    if (s.k === 'contact') {
      return '<div class="ct"><span class="ic">触</span>' +
        '<span class="tx">触碰：' + esc(s.t.replace(/^接触系统：/, '')) + '</span>' +
        '<span class="hint">留到最后再碰</span></div>';
    }
    if (s.k === 'note') {
      return '<div class="note">' + esc(s.t) + '</div>';
    }
    return '<div class="opt"><span class="ix">' + n + '</span>' +
      '<span class="tx">' + esc(s.t) + '</span>' +
      (s.jp ? '<span class="jp">' + esc(s.jp) + '</span>' : '') +
      (s.cg ? '<span class="cg">CG</span>' : '') + '</div>';
  }

  function secHtml(sec) {
    var h = '';
    if (sec.save) {
      h += '<div class="savehint"><b>※ 存档</b>' +
        '<span>本段需从存档点开始读取（05/19 之前）</span></div>';
    }
    if (sec.intro && sec.intro.length) {
      h += '<div class="intro">' +
        sec.intro.map(function (x) { return '<div>' + esc(x) + '</div>'; }).join('') +
        '</div>';
    }
    sec.days.forEach(function (d) {
      h += '<div class="day"><div class="dt">' +
        '<span class="d">' + esc(d.d) + '</span>' +
        '<span class="w">' + esc(d.w) + '</span></div>' +
        '<div class="stp">';
      var n = 0;
      d.steps.forEach(function (s) {
        if (s.k === 'opt') n++;
        h += stepHtml(s, n);
      });
      h += '</div></div>';
    });
    return h;
  }

  function render() {
    var r = R[cur];
    var sec = r.secs[curSec] || r.secs[0];
    var h = '';

    h += '<div class="st"><h2>' + esc(r.name) + '</h2><span class="ln"></span></div>';

    h += '<div class="hero"><div class="pic">' +
      '<img id="heroimg" src="' + r.img[0] + '" alt="' + esc(r.name) + '">' +
      '</div><div class="info">' +
      '<h3>' + esc(r.name) + '</h3>' +
      '<span class="cv">CV ' + esc(r.cv) + '</span><ul>';
    r.notes.forEach(function (x) { h += '<li>' + esc(x) + '</li>'; });
    h += '</ul></div></div>';

    if (r.secs.length > 1) {
      h += '<div class="tabs" id="tabs">';
      r.secs.forEach(function (s, i) {
        var lab = s.kind === 'normal' ? 'NORMAL END' : 'GOOD END';
        h += '<button data-i="' + i + '" class="' +
          (s.kind === 'normal' ? 'nor' : '') +
          (i === curSec ? ' on' : '') + '">' + lab + '</button>';
      });
      h += '</div>';
    } else {
      h += '<div class="tabs"><button class="on">GOOD END</button></div>';
    }

    h += secHtml(sec);
    $('main').innerHTML = h;

    // hero image switcher on click
    var hi = $('heroimg'), k = 0;
    hi.parentNode.addEventListener('click', function () {
      k = (k + 1) % r.img.length;
      hi.src = r.img[k];
    });
    hi.parentNode.style.cursor = 'pointer';
    hi.parentNode.title = '点击切换立绘';

    var tb = $('tabs');
    if (tb) {
      tb.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b || b.dataset.i == null) return;
        curSec = +b.dataset.i;
        render();
      });
    }

    // sync nav / pick
    Array.prototype.forEach.call($('nav').children, function (b) {
      b.classList.toggle('on', +b.dataset.i === cur);
    });
    Array.prototype.forEach.call($('pick').children, function (b, i) {
      b.classList.toggle('on', i === cur);
    });
  }

  /* ---------- system view ---------- */
  function showSys() {
    var h = '<div class="st"><h2>系统说明</h2><span class="ln"></span></div>';
    h += '<div class="grid2">';
    h += '<div class="card"><h3>基本流程</h3><p>' +
      '玩家操控女主角<b>藤冈春绯</b>，在男公关部度过 05/07 至 06/07 的每一天。' +
      '每天会依次出现若干选项，按攻略顺序选择即可提升对应角色的好感度。</p>' +
      '<p>全部 6 位攻略角色各自拥有独立路线，常陆院馨另有 <b>NORMAL END</b>，' +
      '需从存档点开始且全程不提升馨的好感度。</p></div>';

    h += '<div class="card"><h3>接客</h3><p>' +
      '每天营业时段会出现<b>接客</b>选项，对象是随机的公主（客人）。</p>' +
      '<ul><li>接客选谁都可以，不影响角色好感度。</li>' +
      '<li>每次都选同一位公主，还债会稍微轻松一点。</li>' +
      '<li>随机性较强，请善用<b>快速存档 / 读取</b>。</li></ul></div>';

    h += '<div class="card"><h3>指名率与负债</h3><p>' +
      '在电脑上可以确认<b>指名率</b>（人气）与<b>负债金额</b>。' +
      '指名率上升会折算成金额抵减负债，反之负债会增加。</p>' +
      '<p>还清全部负债可解锁<b>特别会员 CG</b>。负债留着也能通关，' +
      '但镜夜同学会生气。</p></div>';

    h += '<div class="card"><h3>接触系统</h3><p>' +
      '部分日期会出现 <b>Contact（接触）</b> 选项，需要触碰角色的某个部位。</p>' +
      '<p>攻略中标注的部位即为正确答案。<b>把正确答案留到最后再触碰</b>，' +
      '能听到更多角色评论。</p>' +
      '<div class="tags"><span>手</span><span>脸</span><span>头</span>' +
      '<span>肩</span><span>嘴</span><span>脸颊</span><span>吸管</span><span>贝壳</span></div></div>';

    h += '<div class="card"><h3>话题选择</h3><p>' +
      '协助时会遇到话题选择，需要跟上对方正在聊的内容。' +
      '话题大致分为以下几类：</p>' +
      '<div class="tags"><span>学习</span><span>趣味知识</span><span>食物</span>' +
      '<span>运动</span><span>娱乐</span><span>健康</span></div></div>';

    h += '<div class="card"><h3>登场人物</h3><dl class="kv">' +
      '<dt>须王环</dt><dd>CV 宫野真守</dd>' +
      '<dt>凤镜夜</dt><dd>CV 松风雅也</dd>' +
      '<dt>常陆院光</dt><dd>CV 铃村健一</dd>' +
      '<dt>常陆院馨</dt><dd>CV 藤田圭宣</dd>' +
      '<dt>埴之冢光邦</dt><dd>CV 斋藤彩夏</dd>' +
      '<dt>铦之冢崇</dt><dd>CV 桐井大介</dd>' +
      '</dl></div>';
    h += '</div>';

    $('main').innerHTML = h;
    Array.prototype.forEach.call($('nav').children, function (b) {
      b.classList.toggle('on', +b.dataset.i === -1);
    });
    Array.prototype.forEach.call($('pick').children, function (b) {
      b.classList.remove('on');
    });
  }

  /* ---------- back to top ---------- */
  function topBtn() {
    var t = $('top');
    window.addEventListener('scroll', function () {
      t.classList.toggle('show', window.scrollY > 500);
    });
    t.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- init ---------- */
  nav();
  pick();
  topBtn();
  var hash = location.hash.replace('#', '');
  var idx = R.findIndex(function (r) { return r.key === hash || r.id === hash; });
  if (hash === 'sys') { showSys(); return; }
  if (idx >= 0) cur = idx;
  render();

  // keyboard: left/right switch route
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { cur = (cur + 1) % R.length; curSec = 0; render(); }
    else if (e.key === 'ArrowLeft') { cur = (cur + R.length - 1) % R.length; curSec = 0; render(); }
  });
})();
