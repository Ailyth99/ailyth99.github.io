
"use strict";
const $ = s => document.querySelector(s);
const IMG_EXT = /\.(png|jpe?g|webp|bmp|gif)$/i;
const ST_OK = 1, ST_BAD = 2;

let items = [];          // {id, code, ch, file, name, url, ink, state}
let view = [];           // filtered items
let byId = new Map();
let filter = "all";
let sel = 0;             // index in view
let folderKey = "";
let lbIndex = -1;
let curDir = null;       // 当前打开的目录句柄（用于重载）
const STORE = "fontrev.v1.";

/* ---------- filename -> codepoint ---------- */
function parseCode(name){
  const stem = name.replace(IMG_EXT, "");
  let m = stem.match(/U\+([0-9A-Fa-f]{4,6})/);
  if(m) return parseInt(m[1], 16);
  m = stem.match(/uni([0-9A-Fa-f]{4,6})/i);
  if(m) return parseInt(m[1], 16);
  // literal char in filename
  for(const c of stem){
    const cp = c.codePointAt(0);
    if(cp > 0x2E80) return cp;
  }
  // bare hex token: 4E13, 4e13 ; avoid matching pure digit runs as hex first
  const toks = stem.split(/[^0-9A-Za-z]+/).filter(Boolean);
  for(const t of toks){
    if(/^[0-9A-Fa-f]{4,6}$/.test(t) && /[A-Fa-f]/.test(t)){
      const v = parseInt(t,16);
      if(v <= 0x10FFFF) return v;
    }
  }
  // pure decimal (last resort), take the longest numeric token
  let best = null;
  for(const t of toks){
    if(/^\d{3,7}$/.test(t)){
      const v = parseInt(t,10);
      if(v >= 0x2E80 && v <= 0x10FFFF && (best === null || t.length > best.t.length)) best = {v,t};
    }
  }
  if(best) return best.v;
  return null;
}

/* ---------- ink coverage (blank detection) ---------- */
function inkRatio(img){
  try{
    const S = 32, c = document.createElement("canvas");
    c.width = c.height = S;
    const x = c.getContext("2d", {willReadFrequently:true});
    x.clearRect(0,0,S,S);
    x.drawImage(img,0,0,S,S);
    const d = x.getImageData(0,0,S,S).data;
    let ink = 0;
    for(let i=0;i<d.length;i+=4){
      if(d[i+3] > 24){
        const l = d[i]*.299 + d[i+1]*.587 + d[i+2]*.114;
        if(l < 238) ink++;
      }
    }
    return ink / (S*S);
  }catch(e){ return -1; }
}

/* ---------- load ---------- */
// entries: [{name, path, file, dir}]  dir = FileSystemDirectoryHandle (null when read-only)
function buildItems(ent){
  const list = [];
  for(const o of ent){
    if(!IMG_EXT.test(o.name)) continue;
    const code = parseCode(o.name);
    if(code === null) continue;
    list.push(Object.assign({}, o, {code}));
  }
  if(!list.length){ toast("没有找到可识别的 PNG（文件名需含 U+XXXX 之类编码）"); return; }

  // folder key = path before filename, keeps separate dirs' progress apart
  folderKey = (list[0].path.split("/").slice(0,-1).join("/")) || "root";

  // dispose old urls
  items.forEach(it => it.url && URL.revokeObjectURL(it.url));
  items = []; byId.clear();

  list.sort((a,b)=> a.code - b.code || a.name.localeCompare(b.name));
  const saved = readStore();

  for(const o of list){
    let ch = "";
    try{ ch = String.fromCodePoint(o.code); }catch(e){ continue; }
    const ck = o.code.toString(16).toUpperCase();
    let st = saved[ck];
    if(st === undefined) st = saved[o.path];   // 兼容旧存档（当时按路径当键）
    const it = {
      id: o.path, code: o.code, ch, name: o.name,
      url: URL.createObjectURL(o.file), dir: o.dir || null,
      ink: -2, state: st === ST_BAD ? ST_BAD : 0
    };
    items.push(it); byId.set(it.id, it);
  }

  $("#fold").innerHTML = `<b>${esc(folderKey)}</b> · ${items.length} 张` +
    (canDel() ? ` · <span style="color:#d6544f">可删除</span>` : "");
  $("#empty").classList.add("hide");
  sel = 0;
  render();
  probeInk();
}

function loadFiles(files){
  const ent = [];
  for(const f of files){
    const rel = f.webkitRelativePath || f.name;
    ent.push({name: f.name, path: rel, file: f, dir: null});
  }
  buildItems(ent);
}

function canDel(){ return items.length > 0 && !!items[0].dir; }

async function walkHandle(dir, prefix, out){
  for await(const [name, h] of dir.entries()){
    if(h.kind === "file"){
      if(!IMG_EXT.test(name)) continue;
      out.push({name, path: prefix + name, file: await h.getFile(), dir});
    }else if(h.kind === "directory"){
      await walkHandle(h, prefix + name + "/", out);
    }
  }
}

async function openDir(){
  if(!window.showDirectoryPicker){ $("#pick").click(); return; }
  let dh;
  try{ dh = await window.showDirectoryPicker({mode:"readwrite", id:"glyphs"}); }
  catch(e){ if(e.name !== "AbortError") toast("打开目录失败：" + e.message); return; }
  curDir = dh;
  try{
    const st = await dh.requestPermission({mode:"readwrite"});
    if(st !== "granted") toast("未授权写入，本次只能查看，不能删文件");
    const out = [];
    await walkHandle(dh, dh.name + "/", out);
    buildItems(out);
  }catch(e){ toast("读取目录失败：" + e.message); }
}

async function reloadDir(){
  if(!curDir){ toast("请先用「选择图片目录」打开一个目录"); return; }
  try{
    const st = await curDir.requestPermission({mode:"readwrite"});
    if(st !== "granted") toast("未授权写入，本次只能查看，不能删文件");
    const out = [];
    await walkHandle(curDir, curDir.name + "/", out);
    buildItems(out);
    toast("已重载 " + out.length + " 张");
  }catch(e){ toast("重载失败：" + e.message); }
}

/* delete one PNG from disk */
async function delItem(it){
  if(!it) return;
  if(!it.dir){ toast("只读模式（拖拽/普通选择打开）：请用「选择目录」按钮重开才能删文件"); return; }
  if(!confirm("从硬盘删除这个文件？\n" + it.id + "\n（不可恢复）")) return;
  try{
    await it.dir.removeEntry(it.name);
  }catch(e){
    toast("删除失败：" + e.message);
    return;
  }
  const i = items.indexOf(it);
  if(i >= 0) items.splice(i, 1);
  byId.delete(it.id);
  if(it.url) URL.revokeObjectURL(it.url);
  saveStore();
  if(sel >= view.length - 1) sel = Math.max(0, view.length - 2);
  render(); paintSel();
  if(lbIndex >= 0){ if(!view.length) closeLb(); else openLb(Math.min(lbIndex, view.length - 1)); }
  toast("已删除 " + it.name);
}

function probeInk(){
  let i = 0;
  const step = () => {
    const end = Math.min(i + 12, items.length);
    for(; i < end; i++){
      const it = items[i];
      const im = new Image();
      im.onload = () => {
        it.ink = inkRatio(im);
        const el = document.querySelector(`[data-id="${cssq(it.id)}"] .pic`);
        if(el && it.ink >= 0 && it.ink < 0.004 && !el.querySelector(".warn")){
          const b = document.createElement("span");
          b.className = "warn"; b.textContent = "空?";
          b.title = "疑似空白/极淡图 (ink " + (it.ink*100).toFixed(1) + "%)";
          el.appendChild(b);
        }
      };
      im.src = it.url;
    }
    if(i < items.length) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- store ---------- */
function ckey(it){ return it.code.toString(16).toUpperCase(); }
function readStore(){
  let s = null;
  try{ s = localStorage.getItem(STORE + folderKey); }catch(e){ return {}; }
  if(!s){
    // 兜底：路径前缀变了（选上级目录 ↔ 选本目录），找结尾同名的桶
    const tail = "/" + (folderKey.split("/").pop() || folderKey);
    try{
      for(let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i);
        if(k && k.indexOf(STORE) === 0 && k.endsWith(tail)){ s = localStorage.getItem(k); break; }
      }
    }catch(e){}
  }
  try{ return JSON.parse(s || "{}"); }catch(e){ return {}; }
}
function saveStore(){
  const o = {};
  for(const it of items) if(it.state) o[ckey(it)] = it.state;
  try{ localStorage.setItem(STORE + folderKey, JSON.stringify(o)); }catch(e){}
}

/* ---------- render ---------- */
function esc(s){ return String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }
function cssq(s){ return String(s).replace(/["\\]/g, "\\$&"); }

function applyFilter(){
  const q = $("#q").value.trim().toLowerCase();
  view = items.filter(it => {
    if(filter === "ok" && it.state === ST_BAD) return false;
    if(filter === "bad" && it.state !== ST_BAD) return false;
    if(!q) return true;
    const hex = it.code.toString(16).toUpperCase();
    return it.ch === q || it.ch.includes(q) ||
      hex.includes(q.toUpperCase()) || ("u+"+hex).toLowerCase().includes(q) ||
      it.name.toLowerCase().includes(q);
  });
}

function render(){
  applyFilter();
  const grid = $("#grid");
  const html = view.map((it, i) => {
    const cls = it.state === ST_BAD ? "bad" : "";
    const warn = (it.ink >= 0 && it.ink < 0.004)
      ? `<span class="warn" title="疑似空白/极淡图 (ink ${(it.ink*100).toFixed(1)}%)">空?</span>` : "";
    return `<div class="card ${cls}${i===sel?" sel":""}" data-id="${esc(it.id)}" data-i="${i}" tabindex="-1">
      <div class="pic" data-act="zoom">${warn}<img src="${it.url}" loading="lazy" alt="">
        <button class="del" data-act="del" title="删除硬盘上的这个文件">×</button>
      </div>
      <div class="foot">
        <div class="ch" title="点一下复制这个字">${esc(it.ch)}</div>
        <div class="side">
          <span class="cp">U+${it.code.toString(16).toUpperCase().padStart(4,"0")}</span>
          <button class="redo ${it.state===ST_BAD?"on-bad":""}" data-act="bad">${it.state===ST_BAD?"撤销":"重做"}</button>
        </div>
      </div>
    </div>`;
  }).join("");
  grid.innerHTML = html || `<div style="color:var(--dim);padding:40px;grid-column:1/-1">该筛选下没有条目</div>`;

  // counts
  let bad = 0;
  for(const it of items) if(it.state === ST_BAD) bad++;
  const cnt = {all: items.length, ok: items.length - bad, bad};
  document.querySelectorAll("#tabs .tab").forEach(t => {
    t.querySelector("i").textContent = cnt[t.dataset.f];
    t.classList.toggle("on", t.dataset.f === filter);
  });
  $("#btnOnlyBad").classList.toggle("pri", filter === "bad");
  const done = items.length ? bad / items.length * 100 : 0;
  $("#prog i").style.width = done + "%";
  $("#fold").title = folderKey;
  showChars();
}

function setState(it, st){
  it.state = (it.state === st) ? 0 : st;   // click same again = clear
  saveStore();
  const el = document.querySelector(`[data-id="${cssq(it.id)}"]`);
  if(el){
    el.classList.toggle("bad", it.state === ST_BAD);
    const bb = el.querySelector('[data-act="bad"]');
    bb.classList.toggle("on-bad", it.state === ST_BAD);
    bb.textContent = it.state === ST_BAD ? "撤销" : "重做";
    let bad = 0; for(const x of items) if(x.state === ST_BAD) bad++;
    const c = {all: items.length, ok: items.length - bad, bad};
    document.querySelectorAll("#tabs .tab").forEach(t => { t.querySelector("i").textContent = c[t.dataset.f]; });
    $("#prog i").style.width = (bad / items.length * 100) + "%";
  }
  if(filter !== "all") render();   // item may need to leave the current view
}

/* ---------- selection ---------- */
function moveSel(d){
  if(!view.length) return;
  sel = Math.max(0, Math.min(view.length - 1, sel + d));
  paintSel();
}
function paintSel(){
  document.querySelectorAll(".card.sel").forEach(e => e.classList.remove("sel"));
  const el = document.querySelector(`.card[data-i="${sel}"]`);
  if(el){
    el.classList.add("sel");
    el.scrollIntoView({block:"nearest"});
  }
}
function cols(){
  const g = $("#grid");
  const c = getComputedStyle(g).gridTemplateColumns.split(" ").filter(Boolean).length;
  return Math.max(1, c);
}

/* ---------- lightbox ---------- */
function openLb(i){
  if(!view[i]) return;
  lbIndex = i; sel = i; paintSel();
  const it = view[i];
  $("#lbImg").src = it.url;
  $("#lbCh").textContent = it.ch;
  $("#lbCp").textContent = "U+" + it.code.toString(16).toUpperCase().padStart(4,"0");
  $("#lbFn").textContent = it.name;
  $("#lb").classList.add("on");
}
function closeLb(){ $("#lb").classList.remove("on"); lbIndex = -1; }
function lbNav(d){
  if(lbIndex < 0) return;
  const n = Math.max(0, Math.min(view.length - 1, lbIndex + d));
  openLb(n);
}

/* ---------- export ---------- */
function charsOf(st){ return items.filter(it => it.state === st).map(it => it.ch); }
// 两态互斥：点过「标记重做」的＝需重做；没点的＝已确认（合格）
function confirmedChars(){ return items.filter(it => it.state !== ST_BAD).map(it => it.ch); }
function redoChars(){ return items.filter(it => it.state === ST_BAD).map(it => it.ch); }
function buildTxt(oneLine, list){
  const cs = list || redoChars();
  if(!cs.length) return "";
  return oneLine ? cs.join("") : cs.join("\n");
}
function exportList(cs, tag, label, sep){
  if(!cs.length){ toast("还没有「" + label + "」的字"); return; }
  const blob = new Blob([cs.join(sep || "\n")], {type:"text/plain;charset=utf-8"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = tag + "_" + (folderKey.split("/").pop() || "font") + ".txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("已导出 " + cs.length + " 个「" + label + "」字");
}
async function copyText(txt, msg){
  try{ await navigator.clipboard.writeText(txt); }
  catch(e){
    const ta = document.createElement("textarea");
    ta.value = txt; document.body.appendChild(ta); ta.select();
    document.execCommand("copy"); ta.remove();
  }
  toast(msg);
}
async function copyList(cs, label){
  if(!cs.length){ toast("还没有「" + label + "」的字"); return; }
  await copyText(cs.join(""), "已复制 " + cs.length + " 个「" + label + "」字");
}
const doExport   = () => exportList(redoChars(), "redo", "需要重做");
const doExportOk = () => exportList(confirmedChars(), "ok", "已确认");
const doCopy     = () => copyList(redoChars(), "需要重做");
const doCopyOk   = () => copyList(confirmedChars(), "已确认");

// 目录里所有 PNG 对应的字，去重 + 按码位升序，连成一行
function allChars(){
  const seen = new Set(), out = [];
  for(const it of items){
    if(seen.has(it.code)) continue;
    seen.add(it.code); out.push(it.ch);
  }
  return out;
}
const doExportAll = () => exportList(allChars(), "all", "全部文字", "");
function showChars(){
  const all = allChars();
  $("#chText").textContent = all.join("");
  $("#chN").textContent = all.length;
  $("#chars").classList.toggle("on", all.length > 0);
}

/* ---------- toast ---------- */
let ttm;
function toast(msg){
  const t = $("#toast");
  t.textContent = msg; t.classList.add("on");
  clearTimeout(ttm); ttm = setTimeout(() => t.classList.remove("on"), 1800);
}

/* ---------- events ---------- */
$("#btnPick").onclick = () => openDir();
$("#btnReload").onclick = () => reloadDir();
$("#pick").onchange = e => { if(e.target.files.length) loadFiles(e.target.files); e.target.value = ""; };

$("#grid").addEventListener("click", e => {
  const card = e.target.closest(".card");
  if(!card) return;
  const it = byId.get(card.dataset.id);
  const act = e.target.closest("[data-act]")?.dataset.act;
  sel = +card.dataset.i;
  if(act === "bad"){ setState(it, ST_BAD); return; }
  if(act === "del"){ delItem(it); return; }
  if(act === "zoom"){ openLb(sel); return; }
  paintSel();
  // 点参考字＝复制这一个字（拖蓝选中时不触发）
  const chEl = e.target.closest(".card .foot .ch");
  if(chEl && window.getSelection().isCollapsed){
    copyText(chEl.textContent, "已复制：" + chEl.textContent);
  }
});

$("#tabs").addEventListener("click", e => {
  const t = e.target.closest(".tab"); if(!t) return;
  filter = t.dataset.f; sel = 0; render();
});
$("#btnOnlyBad").onclick = () => {
  filter = (filter === "bad") ? "all" : "bad";
  sel = 0; render();
};
$("#q").addEventListener("input", () => { sel = 0; render(); });

/* ---------- invert (护眼反色) ---------- */
function setInv(on){
  document.body.classList.toggle("inv", on);
  const b = $("#btnInv");
  b.textContent = "反色：" + (on ? "开" : "关");
  b.classList.toggle("pri", on);
  try{ localStorage.setItem("fontrev.inv", on ? "1" : "0"); }catch(e){}
}
$("#btnInv").onclick = () => setInv(!document.body.classList.contains("inv"));
(function(){
  let v = "1";
  try{ v = localStorage.getItem("fontrev.inv") || "1"; }catch(e){}
  setInv(v === "1");
})();

$("#size").oninput = e => document.documentElement.style.setProperty("--cell", e.target.value + "px");

$("#btnTxt").onclick = doExport;
$("#btnTxtOk").onclick = doExportOk;
$("#btnChCopy").onclick = () => {
  const cs = allChars();
  if(!cs.length){ toast("还没有加载目录"); return; }
  copyText(cs.join(""), "已复制 " + cs.length + " 个字");
};
$("#chText").onclick = () => {
  const r = document.createRange();
  r.selectNodeContents($("#chText"));
  const s = getSelection();
  s.removeAllRanges(); s.addRange(r);
};
$("#btnCopy").onclick = doCopy;
$("#btnCopyOk").onclick = doCopyOk;
$("#btnReset").onclick = () => {
  if(!items.length) return;
  if(!confirm("清空当前目录的全部标记记录？（" + folderKey + "）")) return;
  items.forEach(it => it.state = 0);
  saveStore(); render();
};

$("#lbBad").onclick = () => { const it = view[lbIndex]; if(it && it.state !== ST_BAD){ setState(it, ST_BAD); } lbNav(1); };
$("#lbClear").onclick = () => { const it = view[lbIndex]; if(it && it.state === ST_BAD){ setState(it, 0); } };
$("#lbPrev").onclick = () => lbNav(-1);
$("#lbNext").onclick = () => lbNav(1);
$("#lbDel").onclick = () => { const it = view[lbIndex]; if(it) delItem(it); };
$("#lbCh").onclick = () => { const it = view[lbIndex]; if(it) copyText(it.ch, "已复制：" + it.ch); };
$("#lb").onclick = e => { if(e.target.id === "lb") closeLb(); };

document.addEventListener("keydown", e => {
  if(e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA"){
    if(e.key === "Escape") e.target.blur();
    return;
  }
  const k = e.key;
  if(lbIndex >= 0){
    if(k === "Escape"){ closeLb(); e.preventDefault(); return; }
    if(k === "ArrowRight" || k === "ArrowDown"){ lbNav(1); e.preventDefault(); return; }
    if(k === "ArrowLeft" || k === "ArrowUp"){ lbNav(-1); e.preventDefault(); return; }
    if(k === " " || k === "Enter" || k === "x" || k === "X"){ $("#lbBad").click(); e.preventDefault(); return; }
    if(k === "Backspace"){ $("#lbClear").click(); e.preventDefault(); return; }
    if(k === "Delete"){ $("#lbDel").click(); e.preventDefault(); return; }
    return;
  }
  if(!view.length) return;
  const c = cols();
  if(k === "ArrowRight"){ moveSel(1); e.preventDefault(); }
  else if(k === "ArrowLeft"){ moveSel(-1); e.preventDefault(); }
  else if(k === "ArrowDown"){ moveSel(c); e.preventDefault(); }
  else if(k === "ArrowUp"){ moveSel(-c); e.preventDefault(); }
  else if(k === " " || k === "Enter" || k === "x" || k === "X"){
    const it = view[sel];
    if(it){
      if(it.state !== ST_BAD) it.state = ST_BAD;
      saveStore();
      sel = Math.min(view.length - 1, sel + 1);
      render(); paintSel();
    }
    e.preventDefault();
  }
  else if(k === "Backspace"){
    const it = view[sel];
    if(it){ it.state = 0; saveStore(); render(); paintSel(); }
    e.preventDefault();
  }
  else if(k === "Delete"){
    const it = view[sel];
    if(it) delItem(it);
    e.preventDefault();
  }
  else if(k === "Home"){ sel = 0; paintSel(); e.preventDefault(); }
  else if(k === "End"){ sel = view.length - 1; paintSel(); e.preventDefault(); }
});

/* drag & drop a folder */
const wrap = $("#wrap");
wrap.addEventListener("dragover", e => { e.preventDefault(); });
wrap.addEventListener("drop", async e => {
  e.preventDefault();
  const out = [];
  const items0 = e.dataTransfer.items;
  if(items0 && items0.length && items0[0].webkitGetAsEntry){
    const walk = async (entry) => {
      if(entry.isFile){
        await new Promise(res => entry.file(f => { out.push(f); res(); }, res));
      }else if(entry.isDirectory){
        const rd = entry.createReader();
        const readAll = () => new Promise(res => rd.readEntries(async es => {
          if(!es.length) return res();
          for(const en of es) await walk(en);
          readAll().then(res);
        }, res));
        await readAll();
      }
    };
    for(const it of items0){
      const en = it.webkitGetAsEntry();
      if(en) await walk(en);
    }
  }else{
    for(const f of e.dataTransfer.files) out.push(f);
  }
  if(out.length) loadFiles(out);
  else toast("没读到文件");
});

/* restore last folder if any */
if(location.hash === "#demo"){}
