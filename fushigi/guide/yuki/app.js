'use strict';
(() => {
 const rs = window.ROUTES;
 const guide = document.querySelector('#guide');
 if (!Array.isArray(rs) || rs.length !== 8) { guide.textContent = '攻略数据未能载入，请确认 routes.js 文件完整。'; return; }
 const key = 'shirayuki-guide-v1';
 let state = { done: {}, jp: false, compact: false, route: 0 };
 let saved = true;
 try { const s = JSON.parse(localStorage.getItem(key)); if (s && typeof s === 'object') state = { ...state, ...s, done: s.done || {} }; } catch (_) { saved = false; }
 const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function persist() { try { localStorage.setItem(key, JSON.stringify(state)); saved = true; } catch (_) { saved = false; } }
 function rid() { const m = location.hash.match(/^#route-(\d)$/); return m ? Math.max(0, Math.min(7, Number(m[1]) - 1)) : Math.max(0, Math.min(7, Number(state.route) || 0)); }
 const tones = ['#ff3300', '#0055ff', '#00b350', '#001e43', '#fff352', '#65318e', '#dcdddd', '#2b2b2b'];
 const marks = ['坏', '无', '优', '刺', '左', '世', '虚', '真'];
 rs.forEach((r, i) => { r.color = tones[i]; });
 function name(r) {
  const i = rs.indexOf(r);
  return Array.from(r.name).map(c => c === marks[i] ? `<span class="name-accent" style="--name-color:${tones[i]}">${esc(c)}</span>` : esc(c)).join('');
 }
 function overlay(r) {
  const i = rs.indexOf(r);
  return Array.from(r.name).map((c, n) => `<span class="name-glyph${c === marks[i] ? ' name-accent' : ''}" style="grid-row:${n < 2 ? n + 1 : 3};grid-column:${n < 2 ? 1 : n - 1};--name-color:${tones[i]}">${esc(c)}</span>`).join('');
 }
 const roster = document.querySelector('#roster');
 const side = document.querySelector('#side');
 roster.innerHTML = rs.map((r, i) => `<button class="portrait" data-route="${i}" style="--tone:${r.color}" aria-pressed="false"><img src="assets/avatar-${i + 2}.jpg" alt="${esc(r.name)}官网角色列表头像" loading="lazy"><span class="name" aria-label="${esc(r.name)}">${overlay(r)}</span></button>`).join('');
 side.innerHTML = rs.map((r, i) => `<button data-route="${i}" aria-current="false"><span>0${i + 1}</span>${name(r)}</button>`).join('');
 function choose(i, scroll = true) {
  state.route = i; persist();
  history.replaceState(null, '', '#route-' + (i + 1));
  render();
  if (scroll) guide.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start'});
 }
 function tally() {
  const i = state.route, r = rs[i];
  const eligible = r.steps.map((s, n) => ['choice', 'judge', 'mirror', 'person'].includes(s.type) ? `${i}-${n}` : null).filter(Boolean);
  const n = eligible.filter(k => state.done[k]).length;
  const p = document.querySelector('.progress');
  if (p) p.textContent = `已标记 ${n} / ${eligible.length}` + (saved ? '' : ' · 当前环境不支持保存');
 }
 function render() {
  const i = state.route, r = rs[i];
  document.documentElement.style.setProperty('--accent', r.color);
  document.body.classList.toggle('compact', !!state.compact);
  roster.querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  side.querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-current', String(n === i)));
  let html = `<div class="route-head"><div><p class="eyebrow">MIRROR / 0${i + 1} · ${esc(r.jp)}</p><h2>${name(r)}</h2><p class="mirror-label">${esc(r.mirror)} / 纯爱结局 · 镜界结局${i === 7 ? ' · 坏结局差分' : ''}</p></div><span class="route-number" aria-hidden="true">0${i + 1}</span></div><div class="tools"><label><input type="checkbox" id="jp" ${state.jp ? 'checked' : ''}>显示日文对照</label><label><input type="checkbox" id="compact" ${state.compact ? 'checked' : ''}>紧凑阅读</label><button id="reset">重置本线标记</button><span class="progress" role="status"></span></div>`;
  if (i === 7) html += '<p class="route-note">本线有两个存档点：存档 2 用于切换纯爱 / 镜界结局；存档 1 用于回收坏结局差分。请分别保留，不要互相覆盖。</p>';
  if (i === 5) html += '<p class="route-note">本线有直接游戏结束的选项，请留意下方派出所分支的警告。</p>';
  html += '<div class="path-title"><span>MAIN PATH</span><h3>从新游戏开始 · 纯爱结局</h3></div><ol class="steps">';
  let number = 0;
  r.steps.forEach((s, n) => {
   const id = `${i}-${n}`;
   if (s.type === 'save') html += `<li class="savepoint"><strong>◇ ${esc(s.text)}</strong><span>在下一个选项出现时先保存</span></li>`;
   else if (s.type === 'load') {
    number = 0;
    html += `</ol><div class="path-title"><span>ANOTHER PATH</span><h3>${s.slot === '1' && i === 7 ? '坏结局 · 差分回收' : '镜界结局'}</h3></div><div class="loadpoint">↳ ${esc(s.text)}，再依次选择</div><ol class="steps">`;
   } else if (s.type === 'end') html += `<li class="ending ${s.text.includes('纯爱') ? '' : 'dark'}"><strong>${esc(s.text)}</strong><small>END / ${s.text.includes('纯爱') ? 'PURE LOVE' : s.text.includes('坏') ? 'BAD END' : 'MIRROR WORLD'}</small></li>`;
   else {
    number++;
    const tag = {judge:'罪与罚',mirror:'选择镜子',person:'选择角色'}[s.type];
    html += `<li class="step step-${s.type} ${state.done[id] ? 'done' : ''}"><label><input type="checkbox" data-step="${id}" ${state.done[id] ? 'checked' : ''} aria-label="标记第${number}项：${esc(s.text)}"><span class="num">${String(number).padStart(2, '0')}</span><span><span class="cn">${tag ? `<span class="tag">${tag}</span>` : ''}${esc(s.text)}</span><span class="jp">${esc(s.canonical || s.jp)}</span></span></label>${s.note ? `<p class="warning">${esc(s.note)}</p>` : ''}</li>`;
   }
  });
  html += `</ol><div class="route-bottom"><button data-route="${(i + 7) % 8}">← ${name(rs[(i + 7) % 8])}</button><button data-route="${(i + 1) % 8}">${name(rs[(i + 1) % 8])} →</button></div>`;
  guide.innerHTML = html; guide.classList.toggle('show-jp', !!state.jp); tally();
 }
 document.addEventListener('click', e => {
  const b = e.target.closest('[data-route]');
  if (b) choose(Number(b.dataset.route));
  if (e.target.closest('#reset')) {
   if (!confirm('仅清除此角色的阅读标记，其他角色不受影响。继续？')) return;
   Object.keys(state.done).filter(k => k.startsWith(state.route + '-')).forEach(k => delete state.done[k]); persist(); render();
  }
 });
 guide.addEventListener('change', e => {
  if (e.target.dataset.step) { state.done[e.target.dataset.step] = e.target.checked; e.target.closest('.step').classList.toggle('done', e.target.checked); persist(); tally(); }
  if (e.target.id === 'jp') { state.jp = e.target.checked; guide.classList.toggle('show-jp', state.jp); persist(); }
  if (e.target.id === 'compact') { state.compact = e.target.checked; document.body.classList.toggle('compact', state.compact); persist(); }
 });
 window.addEventListener('hashchange', () => { if (/^#route-\d$/.test(location.hash)) { state.route = rid(); render(); guide.scrollIntoView(); } });
 roster.querySelectorAll('img').forEach(img => img.addEventListener('error', () => { img.style.visibility = 'hidden'; img.parentElement.style.minHeight = '200px'; }));
 state.route = rid(); render();
 if (/^#route-\d$/.test(location.hash)) guide.scrollIntoView();
})();
