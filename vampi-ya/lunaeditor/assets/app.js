"use strict";
/* ============================== utilities ============================== */
var $ = function(s, r){ return (r||document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); };
var uidC = 1;
function uid(){ return "L" + (uidC++) + "_" + Date.now().toString(36); }
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
function deepClone(o){ return JSON.parse(JSON.stringify(o)); }
function toast(msg){
  var t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(t._tm); t._tm = setTimeout(function(){ t.classList.remove("show"); }, 2400);
}
function download(url, name){
  var a = document.createElement("a"); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}
function stamp(){
  var d = new Date(), p = function(n){ return (n<10?"0":"")+n; };
  return d.getFullYear() + p(d.getMonth()+1) + p(d.getDate()) + "_" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}

/* ============================== fonts ============================== */
/* Every font entry carries `w`: that font's own default weight. Switching a
   layer's font auto-syncs the layer's fontWeight to this value, so the weight
   requested on canvas always matches a face that actually exists (a mismatch
   is what made uploaded fonts silently fall back to a generic bold sans). */
var FONT_OPTIONS = [
  { v: "\"Noto Serif SC\", \"Songti SC\", SimSun, serif", label: "宋体 / Noto Serif SC（衬线）", w: 400 },
  { v: "\"Noto Sans SC\", \"PingFang SC\", SimHei, sans-serif", label: "黑体 / Noto Sans SC（无衬线）", w: 400 },
  { v: "KaiTi, \"Kaiti SC\", \"Noto Serif SC\", serif", label: "楷体", w: 400 },
  { v: "\"Noto Sans JP\", \"Noto Sans SC\", sans-serif", label: "Noto Sans JP（日文黑体）", w: 400 },
  { v: "\"Noto Serif JP\", \"Noto Serif SC\", serif", label: "Noto Serif JP（日文明朝）", w: 400 },
  { v: "\"Shippori Mincho\", \"Noto Serif JP\", serif", label: "Shippori Mincho（しっぽり明朝）", w: 400 },
  { v: "\"ZCOOL KuaiLe\", \"Noto Sans SC\", sans-serif", label: "ZCOOL 快乐体", w: 400 },
  { v: "\"ZCOOL QingKe HuangYou\", \"Noto Sans SC\", sans-serif", label: "ZCOOL 青柯黄油体", w: 400 },
  { v: "\"Ma Shan Zheng\", \"Noto Serif SC\", serif", label: "马善政（手写）", w: 400 },
  { v: "Georgia, \"Times New Roman\", \"Noto Serif SC\", serif", label: "Georgia / Times（西文衬线）", w: 400 }
];
var customFonts = []; /* {v, label, w} uploaded via FontFace, w = parsed usWeightClass */
var localFonts = [];  /* {v, label, w} from the Local Font Access API, w = the family's regular/default weight */

function primaryFamilyName(fontFamilyValue){
  if (!fontFamilyValue) return "";
  var first = String(fontFamilyValue).split(",")[0].trim();
  return first.replace(/^["']+|["']+$/g, "");
}
function findFontEntry(fontFamilyValue){
  if (!fontFamilyValue) return null;
  var all = FONT_OPTIONS.concat(customFonts, localFonts), i;
  for (i = 0; i < all.length; i++) if (all[i].v === fontFamilyValue) return all[i];
  var prim = primaryFamilyName(fontFamilyValue).toLowerCase();
  if (!prim) return null;
  for (i = 0; i < all.length; i++) if (primaryFamilyName(all[i].v).toLowerCase() === prim) return all[i];
  return null;
}
function defaultWeightFor(fontFamilyValue){
  var e = findFontEntry(fontFamilyValue);
  return e && typeof e.w === "number" ? e.w : null;
}
/* Guess a weight from a style / file name ("ExtraBold", "Semi Bold", "StdEB"…).
   Only a fallback for when the OS/2 table cannot be parsed. Longer keywords
   are tested first so "ExtraBold" is not read as plain "Bold". */
function weightFromKeywords(s){
  if (!s) return null;
  var t = " " + String(s).toLowerCase().replace(/[-_]+/g, " ") + " ";
  if (/(hairline| thin )/.test(t)) return 100;
  if (/(extralight|extra light|ultralight|ultra light)/.test(t)) return 200;
  if (/(semibold|semi bold|demibold|demi bold)/.test(t)) return 600;
  if (/(extrabold|extra bold|ultrabold|ultra bold)/.test(t)) return 800;
  if (/ light /.test(t)) return 300;
  if (/ medium /.test(t)) return 500;
  if (/( black | heavy )/.test(t)) return 900;
  if (/ bold /.test(t)) return 700;
  if (/( regular | normal | book )/.test(t)) return 400;
  if (/ eb /.test(t)) return 800;
  return null;
}
function normalizeWeightClass(w){
  return clamp(Math.round(w), 100, 900);
}
/* Read the OS/2 table's usWeightClass straight out of a TTF/OTF file
   (e.g. FOT-Rowdy Std EB -> 800). Returns null when the table is missing
   or the container is not a plain sfnt font (WOFF/WOFF2 tables are
   compressed, so those fall back to the file-name heuristic). */
function parseUsWeightClass(buf){
  try {
    if (!buf || buf.byteLength < 12) return null;
    var dv = new DataView(buf);
    var offset = 0;
    if (dv.getUint32(0) === 0x74746366){ /* "ttcf": TrueType Collection — use the first font */
      if (buf.byteLength < 16) return null;
      offset = dv.getUint32(12);
    }
    if (offset + 6 > buf.byteLength) return null;
    var numTables = dv.getUint16(offset + 4);
    for (var i = 0; i < numTables; i++){
      var rec = offset + 12 + i * 16;
      if (rec + 16 > buf.byteLength) break;
      var tag = String.fromCharCode(dv.getUint8(rec), dv.getUint8(rec + 1), dv.getUint8(rec + 2), dv.getUint8(rec + 3));
      if (tag === "OS/2"){
        var tableOffset = dv.getUint32(rec + 8);
        var tableLength = dv.getUint32(rec + 12);
        if (tableLength >= 6 && tableOffset + 6 <= buf.byteLength){
          var w = dv.getUint16(tableOffset + 4);
          if (w >= 1 && w <= 1000) return w;
        }
        return null;
      }
    }
  } catch(e) {}
  return null;
}
function readFileArrayBuffer(file){
  if (file.arrayBuffer) return file.arrayBuffer();
  return new Promise(function(resolve, reject){
    var rd = new FileReader();
    rd.onload = function(){ resolve(rd.result); };
    rd.onerror = function(){ reject(rd.error || new Error("read failed")); };
    rd.readAsArrayBuffer(file);
  });
}
/* ---- font load validation (document.fonts.load / check) ----
   Before text is drawn, verify the exact "weight size family" face is really
   available; if loading it fails, warn explicitly instead of letting canvas
   silently fall back to another font. Results are cached per spec+text so
   render() can call this on every frame without spamming loads or toasts. */
var fontCheckState = {};
var fontValidateTimers = {};
var fontWarnedAt = {};
function warnFontFail(l, key){
  var now = Date.now();
  if (fontWarnedAt[key] && now - fontWarnedAt[key] < 8000) return;
  fontWarnedAt[key] = now;
  toast("字体校验失败：「" + primaryFamilyName(l.fontFamily) + "」的 " + l.fontWeight + " 字重没有加载成功，文字可能正回退到其它字体显示。请确认粗细是该字体的默认字重，或重新上传字体文件。");
}
function validateFontForLayer(l, warn){
  if (!l || l.type !== "text") return;
  if (!document.fonts || typeof document.fonts.check !== "function" || typeof document.fonts.load !== "function") return;
  var spec = (l.italic ? "italic " : "") + l.fontWeight + " " + Math.max(6, Math.round(l.fontSize || 20)) + "px " + l.fontFamily;
  var sample = (l.text || "").replace(/\s+/g, "").slice(0, 24) || "永";
  var key = spec + "|" + sample;
  var okNow = false;
  try { okNow = document.fonts.check(spec, sample); } catch(e) { okNow = false; }
  if (okNow){ fontCheckState[key] = "ok"; return; }
  if (fontCheckState[key] === "loading" || fontCheckState[key] === "fail"){
    if (warn && fontCheckState[key] === "fail") warnFontFail(l, key);
    return;
  }
  fontCheckState[key] = "loading";
  var entry = findFontEntry(l.fontFamily);
  var isCustomOrLocal = (entry && (customFonts.indexOf(entry) >= 0 || localFonts.indexOf(entry) >= 0)) ||
    /^custom_/i.test(primaryFamilyName(l.fontFamily));
  var p;
  try { p = document.fonts.load(spec, sample); } catch(e) { p = Promise.reject(e); }
  Promise.resolve(p).then(function(faces){
    var ok = false;
    try { ok = document.fonts.check(spec, sample); } catch(e) {}
    if (ok && faces && faces.length){
      fontCheckState[key] = "ok";
      render();
    } else {
      fontCheckState[key] = "fail";
      if (warn || isCustomOrLocal) warnFontFail(l, key);
    }
  }).catch(function(){
    fontCheckState[key] = "fail";
    if (warn || isCustomOrLocal) warnFontFail(l, key);
  });
}
function updateFontWeightHint(l){
  var el = document.getElementById("fontWeightHint");
  if (!el || !l || l.type !== "text") return;
  var dw = defaultWeightFor(l.fontFamily);
  if (dw != null){
    el.textContent = "当前字体「" + primaryFamilyName(l.fontFamily) + "」的默认字重是 " + dw + "，切换字体时粗细会自动同步成默认字重，不用手猜；手动改成该字体没有的字重时，浏览器会回退到其它字体。";
  } else {
    el.textContent = "未查到当前字体的默认字重，粗细保持手动设置；若文字回退成其它字体，请把粗细改成该字体实际有的字重。";
  }
}

/* ============================== defaults ============================== */
function defaultTextLayer(text){
  return {
    id: uid(), type: "text", name: "", visible: true,
    x: 0, y: 0, rotation: 0, opacity: 1,
    text: text || "输入文字",
    fontFamily: FONT_OPTIONS[0].v, fontSize: 20, fontWeight: 400, italic: false,
    skew: 0, letterSpacing: 0, lineHeight: 1.25, align: "center", textAlign: "center",
    fillType: "solid", fillColor: "#ffffff",
    gradientAngle: 90, gradientStops: [ {color:"#8f7fe8", pos:0}, {color:"#f2a7c3", pos:100} ],
    strokeColor: "#2c2140", strokeWidth: 0,
    strokeType: "solid", strokeGradientAngle: 90,
    strokeGradientStops: [ {color:"#e60012", pos:0}, {color:"#ffd200", pos:100} ],
    shadowOn: false, shadowColor: "#000000", shadowX: 4, shadowY: 6, shadowBlur: 6,
    glowOn: false, glowColor: "#b0cbae", glowBlur: 18, glowStrength: 2,
    erodeOn: false, erodeAmount: 34, erodeSize: 7, erodeRough: 55, erodeSeed: 20261217,
    hollowOn: false, hollowInner: 2, hollowInnerColor: "#ffffff"
  };
}
function defaultShapeLayer(){
  return {
    id: uid(), type: "shape", name: "", visible: true,
    x: 0, y: 0, rotation: 0, opacity: 1,
    shapeType: "roundRect", w: 420, h: 120, corner: 48,
    fillType: "gradient", fillColor: "#7d94e8",
    gradientAngle: 0, gradientStops: [ {color:"#5b7fe8", pos:0}, {color:"#9b6bd6", pos:55}, {color:"#e88bc0", pos:100} ],
    strokeColor: "#3a2a5a", strokeWidth: 4,
    strokeType: "solid", strokeGradientAngle: 90,
    strokeGradientStops: [ {color:"#e60012", pos:0}, {color:"#ffd200", pos:100} ],
    shadowOn: false, shadowColor: "#000000", shadowX: 3, shadowY: 5, shadowBlur: 8,
    glowOn: false, glowColor: "#b0cbae", glowBlur: 16, glowStrength: 2,
    erodeOn: false, erodeAmount: 34, erodeSize: 7, erodeRough: 55, erodeSeed: 20261217,
    hollowOn: false, hollowInner: 2, hollowInnerColor: "#ffffff"
  };
}
/* old presets have no stroke-gradient fields: fill in defaults, keep solid stroke */
function ensureStrokeFields(l){
  if (l.strokeType !== "gradient") l.strokeType = "solid";
  if (typeof l.strokeGradientAngle !== "number" || isNaN(l.strokeGradientAngle)) l.strokeGradientAngle = 90;
  if (!Array.isArray(l.strokeGradientStops) || !l.strokeGradientStops.length){
    l.strokeGradientStops = [ {color:"#e60012", pos:0}, {color:"#ffd200", pos:100} ];
  }
}
/* old presets have no erosion （斑纹） fields: fill in defaults, keep the effect off */
function ensureHollowFields(l){
  if (typeof l.hollowOn !== "boolean") l.hollowOn = false;
  if (typeof l.hollowInner !== "number" || isNaN(l.hollowInner)) l.hollowInner = 2;
  if (!l.hollowInnerColor) l.hollowInnerColor = "#ffffff";
}
function ensureErodeFields(l){
  if (typeof l.erodeOn !== "boolean") l.erodeOn = false;
  if (typeof l.erodeAmount !== "number" || isNaN(l.erodeAmount)) l.erodeAmount = 34;
  if (typeof l.erodeSize !== "number" || isNaN(l.erodeSize)) l.erodeSize = 7;
  if (typeof l.erodeRough !== "number" || isNaN(l.erodeRough)) l.erodeRough = 55;
  if (typeof l.erodeSeed !== "number" || isNaN(l.erodeSeed)) l.erodeSeed = 20261217;
}
/* textAlign is the anchor: left = left edge fixed at x, center = center fixed (original behaviour), right = right edge fixed.
   Old presets have no textAlign: default to "center" so they render exactly as before, and leave their
   legacy `align` (multi-line alignment inside the block) untouched until the user picks an alignment. */
function ensureTextAlign(l){
  if (!l || l.type !== "text") return;
  if (l.textAlign !== "left" && l.textAlign !== "center" && l.textAlign !== "right"){
    l.textAlign = "center";
  }
  if (l.align !== "left" && l.align !== "center" && l.align !== "right"){
    l.align = l.textAlign;
  }
}
function anchorShiftX(l, totalW){
  if (!l || l.type !== "text") return 0;
  var total = (typeof totalW === "number" ? totalW : (l._bw || 0));
  if (l.textAlign === "left") return total / 2;
  if (l.textAlign === "right") return -total / 2;
  return 0;
}
function layerDisplayName(l){
  if (l.name) return l.name;
  if (l.type === "text") return (l.text || "文字").split("\n")[0].slice(0, 14) || "文字";
  return {rect:"矩形", roundRect:"圆角矩形", ellipse:"椭圆"}[l.shapeType] || "形状";
}

/* ============================== built-in presets ============================== */
function presetA(){
  var t = defaultTextLayer("CHAPTER");
  t.fontFamily = "Georgia, \"Times New Roman\", \"Noto Serif SC\", serif";
  t.fontSize = 92; t.fontWeight = 900; t.letterSpacing = 4;
  t.fillType = "solid"; t.fillColor = "#e60012";
  t.strokeColor = "#0a0a0a"; t.strokeWidth = 9;
  t.x = 320; t.y = 80;
  return { canvas:{w:640,h:160,bgType:"transparent",bgColor:"#000000"}, layers:[t] };
}
function presetB(){
  var t = defaultTextLayer("有破坏冲动的男人");
  t.fontFamily = "\"ZCOOL KuaiLe\", \"Noto Sans SC\", sans-serif";
  t.fontSize = 74; t.fontWeight = 400; t.rotation = -15; t.letterSpacing = 2;
  t.fillType = "gradient"; t.gradientAngle = 0;
  t.gradientStops = [ {color:"#e8232a",pos:0}, {color:"#f6c9d8",pos:52}, {color:"#e8232a",pos:100} ];
  t.strokeColor = "#8a5fc0"; t.strokeWidth = 5;
  t.x = 480; t.y = 200;
  return { canvas:{w:960,h:400,bgType:"transparent",bgColor:"#000000"}, layers:[t] };
}
function presetC(){
  var t = defaultTextLayer("扭曲之音");
  t.fontFamily = "\"Shippori Mincho\", \"Noto Serif JP\", serif";
  t.fontSize = 118; t.fontWeight = 800; t.letterSpacing = 6;
  t.fillType = "gradient"; t.gradientAngle = 0;
  t.gradientStops = [ {color:"#7c6bd9",pos:0}, {color:"#c58be0",pos:55}, {color:"#f48fb1",pos:100} ];
  t.strokeColor = "#43307a"; t.strokeWidth = 5;
  t.shadowOn = true; t.shadowColor = "#ffffff"; t.shadowX = 0; t.shadowY = 0; t.shadowBlur = 3;
  t.x = 400; t.y = 105;
  return { canvas:{w:800,h:210,bgType:"transparent",bgColor:"#000000"}, layers:[t] };
}
function presetD(){
  var s = defaultShapeLayer();
  s.w = 856; s.h = 128; s.corner = 64; s.x = 450; s.y = 90;
  var t1 = defaultTextLayer("Chapter 05");
  t1.fontFamily = "Georgia, \"Times New Roman\", \"Noto Serif SC\", serif";
  t1.fontSize = 40; t1.fontWeight = 700; t1.italic = true;
  t1.fillType = "solid"; t1.fillColor = "#ffffff";
  t1.strokeColor = "#4a3a8a"; t1.strokeWidth = 3;
  t1.x = 268; t1.y = 90;
  var t2 = defaultTextLayer("病 · 爱");
  t2.fontFamily = "\"Noto Serif SC\", \"Songti SC\", SimSun, serif";
  t2.fontSize = 58; t2.fontWeight = 900; t2.letterSpacing = 2;
  t2.fillType = "solid"; t2.fillColor = "#25245e";
  t2.strokeColor = "#ffffff"; t2.strokeWidth = 3;
  t2.x = 590; t2.y = 90;
  return { canvas:{w:900,h:180,bgType:"transparent",bgColor:"#000000"}, layers:[s,t1,t2] };
}
function presetE(){
  var t = defaultTextLayer("物語を始めますか？");
  t.fontFamily = "\"Noto Sans JP\", \"Noto Sans SC\", sans-serif";
  t.fontSize = 76; t.fontWeight = 900; t.letterSpacing = 2;
  t.fillType = "solid"; t.fillColor = "#ffffff";
  t.strokeType = "gradient"; t.strokeGradientAngle = 90;
  t.strokeGradientStops = [ {color:"#e60012", pos:0}, {color:"#ff7a00", pos:55}, {color:"#ffd200", pos:100} ];
  t.strokeWidth = 10;
  t.x = 450; t.y = 90;
  return { canvas:{w:900,h:180,bgType:"transparent",bgColor:"#000000"}, layers:[t] };
}
function presetF(){
  var t = defaultTextLayer("特典");
  t.fontFamily = "\"Ma Shan Zheng\", \"Noto Serif SC\", serif";
  t.fontSize = 190; t.fontWeight = 400; t.letterSpacing = 10;
  t.fillType = "solid"; t.fillColor = "#23201c";
  t.strokeWidth = 0;
  t.erodeOn = true; t.erodeAmount = 34; t.erodeSize = 9; t.erodeRough = 60; t.erodeSeed = 20261217;
  t.x = 320; t.y = 150;
  return { canvas:{w:640,h:300,bgType:"transparent",bgColor:"#000000"}, layers:[t] };
}
function presetG(){
  var t = defaultTextLayer("赤蔷薇");
  t.fontFamily = "\"Noto Serif SC\", \"Songti SC\", SimSun, serif";
  t.fontSize = 150; t.fontWeight = 900; t.letterSpacing = 6;
  t.hollowOn = true; t.hollowInner = 2.5; t.hollowInnerColor = "#ffffff";
  t.strokeType = "gradient"; t.strokeGradientAngle = 0;
  t.strokeGradientStops = [ {color:"#7b5cff", pos:0}, {color:"#c86dd7", pos:55}, {color:"#ff7eb6", pos:100} ];
  t.strokeWidth = 7;
  t.x = 400; t.y = 120;
  return { canvas:{w:800,h:240,bgType:"transparent",bgColor:"#000000"}, layers:[t] };
}
var BUILTINS = [
  { name:"CHAPTER 章节字", desc:"红色衬线 · 黑色粗描边", make: presetA },
  { name:"斜排标题字", desc:"红粉渐变 · 紫描边 · 倾斜 −15°", make: presetB },
  { name:"扭曲之音", desc:"紫粉渐变 · 深紫描边", make: presetC },
  { name:"章节横幅条", desc:"蓝紫渐变底 · 白字＋大标题", make: presetD },
  { name:"物語 渐变描边", desc:"白字纯色 · 红→黄渐变描边", make: presetE },
  { name:"斑纹标题字", desc:"书法大字 · 墨迹腐蚀斑纹", make: presetF },
  { name:"赤蔷薇空心字", desc:"透明内芯 · 紫→粉渐变描边 · 白色内圈", make: presetG }
];

/* ============================== state ============================== */
var state = {
  canvas: { w: 900, h: 180, bgType: "transparent", bgColor: "#000000", bgOpacity: 1, bgVisible: true },
  layers: [],
  selectedId: null,
  zoom: 1,
  guides: true
};
var bgImage = null;      /* HTMLImageElement */
var bgImageSrc = null;   /* dataURL, for presets/history */
var bgImageName = "";

function selectedLayer(){
  for (var i=0;i<state.layers.length;i++) if (state.layers[i].id === state.selectedId) return state.layers[i];
  return null;
}
function applyProject(p, keepBg){
  state.canvas.w = clamp(+p.canvas.w || 800, 16, 6000);
  state.canvas.h = clamp(+p.canvas.h || 400, 16, 6000);
  state.canvas.bgType = p.canvas.bgType || "transparent";
  state.canvas.bgColor = p.canvas.bgColor || "#000000";
  if (typeof p.canvas.bgOpacity === "number") state.canvas.bgOpacity = clamp(p.canvas.bgOpacity, 0, 1);
  if (typeof p.canvas.bgVisible === "boolean") state.canvas.bgVisible = p.canvas.bgVisible;
  state.layers = deepClone(p.layers || []);
  state.layers.forEach(function(l){ if (!l.id) l.id = uid(); ensureStrokeFields(l); ensureTextAlign(l); ensureErodeFields(l); ensureHollowFields(l); });
  state.selectedId = state.layers.length ? state.layers[state.layers.length-1].id : null;
  if (!keepBg && p.canvas.bgImageSrc){
    setBgImageFromSrc(p.canvas.bgImageSrc, p.canvas.bgImageName || "预设底图", false);
  } else if (!keepBg && !p.canvas.bgImageSrc){
    bgImage = null; bgImageSrc = null; bgImageName = "";
  }
  syncCanvasUI(); renderLayerList(); renderProps(); render();
}
function serialize(){
  return {
    app: "贴图文字工具", version: 1,
    canvas: {
      w: state.canvas.w, h: state.canvas.h, bgType: state.canvas.bgType,
      bgColor: state.canvas.bgColor, bgOpacity: state.canvas.bgOpacity,
      bgVisible: state.canvas.bgVisible,
      bgImageSrc: bgImageSrc, bgImageName: bgImageName
    },
    layers: deepClone(state.layers)
  };
}

/* ============================== history ============================== */
var histStack = [], histIdx = -1, histLock = false;
function pushHistory(){
  if (histLock) return;
  histStack = histStack.slice(0, histIdx + 1);
  histStack.push(JSON.stringify(serialize()));
  if (histStack.length > 60) histStack.shift();
  histIdx = histStack.length - 1;
  syncUndoBtns();
}
function restoreHistory(json){
  histLock = true;
  var p = JSON.parse(json);
  bgImage = null; bgImageSrc = null; bgImageName = "";
  applyProject(p, false);
  histLock = false;
  syncUndoBtns();
}
function undo(){
  if (histIdx <= 0) return;
  histIdx--; restoreHistory(histStack[histIdx]);
}
function redo(){
  if (histIdx >= histStack.length - 1) return;
  histIdx++; restoreHistory(histStack[histIdx]);
}
function syncUndoBtns(){
  $("#btnUndo").disabled = histIdx <= 0;
  $("#btnRedo").disabled = histIdx >= histStack.length - 1;
}
"use strict";
/* ============================== rendering ============================== */
var cv = $("#cv"), ctx = cv.getContext("2d");

function makeGradientFrom(c, angle, stopsIn, cx, cy, w, h){
  var ang = (angle || 0) * Math.PI / 180;
  var half = (Math.abs(w * Math.cos(ang)) + Math.abs(h * Math.sin(ang))) / 2 || 1;
  var g = c.createLinearGradient(cx - Math.cos(ang)*half, cy - Math.sin(ang)*half, cx + Math.cos(ang)*half, cy + Math.sin(ang)*half);
  var stops = deepClone(stopsIn || []).sort(function(a,b){ return a.pos - b.pos; });
  if (!stops.length) stops = [{color:"#ffffff",pos:0},{color:"#cccccc",pos:100}];
  stops.forEach(function(s){ try{ g.addColorStop(clamp(s.pos,0,100)/100, s.color); }catch(e){} });
  return g;
}
function makeGradient(c, l, cx, cy, w, h){
  return makeGradientFrom(c, l.gradientAngle, l.gradientStops, cx, cy, w, h);
}
function fillStyleFor(c, l, cx, cy, w, h){
  return l.fillType === "gradient" ? makeGradient(c, l, cx, cy, w, h) : l.fillColor;
}
function strokeStyleFor(c, l, cx, cy, w, h){
  return l.strokeType === "gradient"
    ? makeGradientFrom(c, l.strokeGradientAngle, l.strokeGradientStops, cx, cy, w, h)
    : l.strokeColor;
}
function checkerPattern(c){
  var p = document.createElement("canvas"); p.width = p.height = 16;
  var pc = p.getContext("2d");
  pc.fillStyle = "#ffffff"; pc.fillRect(0,0,16,16);
  pc.fillStyle = "#cfd4cf"; pc.fillRect(0,0,8,8); pc.fillRect(8,8,8,8);
  return c.createPattern(p, "repeat");
}
function setFont(c, l){
  c.font = (l.italic ? "italic " : "") + l.fontWeight + " " + l.fontSize + "px " + l.fontFamily;
}
function lineWidths(c, l, lines){
  var ls = l.letterSpacing || 0;
  return lines.map(function(line){
    var chars = Array.from(line), w = 0;
    chars.forEach(function(ch){ w += c.measureText(ch).width; });
    if (chars.length > 1) w += ls * (chars.length - 1);
    return w;
  });
}
function textBlockSize(c, l){
  setFont(c, l);
  var lines = (l.text || "").split("\n");
  var ws = lineWidths(c, l, lines);
  var bw = Math.max.apply(null, ws.concat([0]));
  var bh = l.fontSize * l.lineHeight * lines.length;
  l._bw = bw + (l.strokeWidth || 0) * 2;
  l._bh = bh + (l.strokeWidth || 0) * 2;
  return { lines: lines, ws: ws, bw: bw, bh: bh };
}
/* draw one full text pass; mode: "fill" | "stroke" */
function drawTextPass(c, l, info, mode){
  var ls = l.letterSpacing || 0;
  var lh = l.fontSize * l.lineHeight;
  var startY = -info.bh / 2 + lh / 2;
  var shiftX = anchorShiftX(l, l._bw || (info.bw + (l.strokeWidth || 0) * 2));
  info.lines.forEach(function(line, i){
    var lineW = info.ws[i], x;
    if (l.align === "left") x = -info.bw / 2 + shiftX;
    else if (l.align === "right") x = info.bw / 2 - lineW + shiftX;
    else x = -lineW / 2 + shiftX;
    var y = startY + i * lh;
    var chars = Array.from(line);
    if (!chars.length) chars = [" "];
    chars.forEach(function(ch){
      var cw = c.measureText(ch).width;
      if (mode === "fill") c.fillText(ch, x, y); else c.strokeText(ch, x, y);
      x += cw + ls;
    });
  });
}
function drawTextLayer(c, l){
  var info = textBlockSize(c, l);
  setFont(c, l);
  c.textAlign = "left"; c.textBaseline = "middle";
  c.lineJoin = "round"; c.miterLimit = 2;
  var shiftX = anchorShiftX(l);
  var fill = fillStyleFor(c, l, shiftX, 0, Math.max(info.bw,1), Math.max(info.bh,1));
  var pass;
  /* outer glow */
  if (l.glowOn && l.glowBlur > 0){
    c.save();
    c.shadowColor = l.glowColor; c.shadowBlur = l.glowBlur; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
    c.fillStyle = l.glowColor;
    for (pass = 0; pass < clamp(l.glowStrength||1,1,6); pass++) drawTextPass(c, l, info, l.hollowOn ? "stroke" : "fill");
    c.restore(); setFont(c, l); c.textAlign = "left"; c.textBaseline = "middle";
  }
  /* drop shadow */
  if (l.shadowOn){
    c.save();
    c.shadowColor = l.shadowColor; c.shadowBlur = l.shadowBlur;
    c.shadowOffsetX = l.shadowX; c.shadowOffsetY = l.shadowY;
    c.fillStyle = fill;
    drawTextPass(c, l, info, "fill");
    c.restore(); setFont(c, l); c.textAlign = "left"; c.textBaseline = "middle";
  }
  if (l.hollowOn){
    /* hollow （空心）: gradient/solid outline band + thin inner ring; the glyph
       interior is erased on the offscreen pass in drawLayerOffscreen, so this
       only paints strokes. Fill colour is ignored while hollow is on. */
    var sw = Math.max(l.strokeWidth || 0, 1);
    c.strokeStyle = strokeStyleFor(c, l, shiftX, 0, Math.max(info.bw,1), Math.max(info.bh,1));
    c.lineWidth = sw * 2;
    drawTextPass(c, l, info, "stroke");
    if (l.hollowInner > 0){
      c.strokeStyle = l.hollowInnerColor || "#ffffff";
      c.lineWidth = Math.max(sw * 2 - l.hollowInner * 2, 0.5);
      drawTextPass(c, l, info, "stroke");
    }
    return;
  }
  /* stroke */
  if (l.strokeWidth > 0){
    c.strokeStyle = strokeStyleFor(c, l, shiftX, 0, Math.max(info.bw,1), Math.max(info.bh,1));
    c.lineWidth = l.strokeWidth * 2;
    drawTextPass(c, l, info, "stroke");
  }
  /* fill */
  c.fillStyle = fill;
  drawTextPass(c, l, info, "fill");
}
function shapePath(c, l){
  var w = l.w, h = l.h, x = -w/2, y = -h/2;
  c.beginPath();
  if (l.shapeType === "ellipse"){
    c.ellipse(0, 0, w/2, h/2, 0, 0, Math.PI * 2);
  } else if (l.shapeType === "roundRect"){
    var r = clamp(l.corner || 0, 0, Math.min(w, h) / 2);
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else { c.rect(x, y, w, h); }
  } else {
    c.rect(x, y, w, h);
  }
}
function drawShapeLayer(c, l){
  l._bw = l.w + (l.strokeWidth || 0) * 2;
  l._bh = l.h + (l.strokeWidth || 0) * 2;
  var fill = fillStyleFor(c, l, 0, 0, l.w, l.h);
  if (l.glowOn && l.glowBlur > 0){
    c.save();
    c.shadowColor = l.glowColor; c.shadowBlur = l.glowBlur; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
    c.fillStyle = l.glowColor;
    for (var i = 0; i < clamp(l.glowStrength||1,1,6); i++){ shapePath(c, l); c.fill(); }
    c.restore();
  }
  if (l.shadowOn){
    c.save();
    c.shadowColor = l.shadowColor; c.shadowBlur = l.shadowBlur;
    c.shadowOffsetX = l.shadowX; c.shadowOffsetY = l.shadowY;
    c.fillStyle = fill; shapePath(c, l); c.fill();
    c.restore();
  }
  if (l.hollowOn){
    var ssw = Math.max(l.strokeWidth || 0, 1);
    shapePath(c, l);
    c.strokeStyle = strokeStyleFor(c, l, 0, 0, l.w, l.h); c.lineWidth = ssw * 2; c.stroke();
    if (l.hollowInner > 0){
      shapePath(c, l);
      c.strokeStyle = l.hollowInnerColor || "#ffffff";
      c.lineWidth = Math.max(ssw * 2 - l.hollowInner * 2, 0.5); c.stroke();
    }
    return;
  }
  shapePath(c, l);
  c.fillStyle = fill; c.fill();
  if (l.strokeWidth > 0){
    shapePath(c, l);
    c.strokeStyle = strokeStyleFor(c, l, 0, 0, l.w, l.h); c.lineWidth = l.strokeWidth; c.stroke();
  }
}
/* ============================== erosion （斑纹） ==============================
   Ink-erosion effect: the layer renders to an offscreen canvas in its own
   local space, then a seeded fractal-noise mask eats holes into it with
   destination-out, like a stamp pressed unevenly onto washi paper. The seed
   lives on the layer, so the pattern is stable across renders and exports
   and moves with the layer instead of swimming over it. */
function erodeHash(ix, iy, seed){
  var h = (ix * 374761393 + iy * 668265263 + seed * 974634211) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function erodeNoise(x, y, cell, seed){
  var gx = x / cell, gy = y / cell;
  var ix = Math.floor(gx), iy = Math.floor(gy);
  var fx = gx - ix, fy = gy - iy;
  var sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  var a = erodeHash(ix, iy, seed), b = erodeHash(ix + 1, iy, seed);
  var c2 = erodeHash(ix, iy + 1, seed), d = erodeHash(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c2 - a) * sy + (a - b - c2 + d) * sx * sy;
}
var erodeMaskCache = {};
function erodeMask(w, h, amount, size, rough, seed){
  var key = [w, h, amount, size, rough, seed].join("|");
  if (erodeMaskCache[key]) return erodeMaskCache[key];
  if (Object.keys(erodeMaskCache).length > 12) erodeMaskCache = {};
  var m = document.createElement("canvas"); m.width = w; m.height = h;
  var mc = m.getContext("2d");
  var img = mc.createImageData(w, h);
  var data = img.data;
  var cell = Math.max(size, 1);
  var t = 0.95 - clamp(amount, 0, 100) / 100 * 0.9;
  var edge = 0.015 + clamp(rough, 0, 100) / 100 * 0.22;
  var sd = seed | 0;
  for (var y = 0; y < h; y++){
    for (var x = 0; x < w; x++){
      var v = erodeNoise(x, y, cell, sd) * 0.52
            + erodeNoise(x, y, cell / 2.13, sd + 101) * 0.30
            + erodeNoise(x, y, cell / 4.71, sd + 202) * 0.18;
      v = v * 0.84 + erodeHash(x, y, sd + 303) * 0.16;
      var a = clamp((v - (t - edge)) / (2 * edge), 0, 1);
      a = a * a * (3 - 2 * a);
      var i = (y * w + x) * 4;
      data[i] = 0; data[i + 1] = 0; data[i + 2] = 0;
      data[i + 3] = Math.round(a * 255);
    }
  }
  mc.putImageData(img, 0, 0);
  erodeMaskCache[key] = m;
  return m;
}
function drawLayerOffscreen(c, l){
  /* bbox in layer-local space; a text block's centre sits at anchorShiftX */
  var shiftX = 0, bw, bh;
  if (l.type === "text"){
    textBlockSize(c, l);
    bw = l._bw; bh = l._bh; shiftX = anchorShiftX(l);
  } else {
    bw = l.w + (l.strokeWidth || 0) * 2;
    bh = l.h + (l.strokeWidth || 0) * 2;
    l._bw = bw; l._bh = bh;
  }
  var pad = 4;
  if (l.shadowOn) pad = Math.max(pad, Math.ceil((l.shadowBlur || 0) * 2 + Math.max(Math.abs(l.shadowX || 0), Math.abs(l.shadowY || 0))) + 2);
  if (l.glowOn) pad = Math.max(pad, Math.ceil((l.glowBlur || 0) * 2) + 2);
  var ow = Math.max(1, Math.ceil(bw) + pad * 2);
  var oh = Math.max(1, Math.ceil(bh) + pad * 2);
  var off = document.createElement("canvas"); off.width = ow; off.height = oh;
  var oc = off.getContext("2d");
  oc.imageSmoothingEnabled = false;
  oc.translate(pad + bw / 2 - shiftX, pad + bh / 2);
  if (l.type === "text") drawTextLayer(oc, l); else drawShapeLayer(oc, l);
  if (l.hollowOn){
    /* erase the glyph/shape interior so only the outline band + inner ring
       remain; done offscreen so background and lower layers survive */
    oc.globalCompositeOperation = "destination-out";
    if (l.type === "text"){
      setFont(oc, l); oc.textAlign = "left"; oc.textBaseline = "middle";
      oc.fillStyle = "#000";
      drawTextPass(oc, l, textBlockSize(oc, l), "fill");
    } else {
      shapePath(oc, l); oc.fillStyle = "#000"; oc.fill();
    }
    oc.globalCompositeOperation = "source-over";
  }
  oc.setTransform(1, 0, 0, 1, 0, 0);
  if (l.erodeOn){
    oc.globalCompositeOperation = "destination-out";
    oc.drawImage(erodeMask(ow, oh, l.erodeAmount, l.erodeSize, l.erodeRough, l.erodeSeed), 0, 0);
  }
  c.save();
  c.imageSmoothingEnabled = true;
  c.drawImage(off, -bw / 2 + shiftX - pad, -bh / 2 - pad);
  c.restore();
}
function withTransform(c, l, fn){
  c.save();
  c.translate(l.x, l.y);
  c.rotate((l.rotation || 0) * Math.PI / 180);
  if (l.type === "text" && l.skew) c.transform(1, 0, Math.tan(l.skew * Math.PI / 180), 1, 0, 0);
  c.globalAlpha = clamp(l.opacity == null ? 1 : l.opacity, 0, 1);
  fn();
  c.restore();
}
function drawScene(c, W, H, preview){
  /* Pixel display: never smooth/filter images (background art) — nearest-neighbour
     sampling in both the editor preview and the export render, so pixels stay crisp. */
  c.imageSmoothingEnabled = false;
  if ("webkitImageSmoothingEnabled" in c) c.webkitImageSmoothingEnabled = false;
  if ("mozImageSmoothingEnabled" in c) c.mozImageSmoothingEnabled = false;
  c.clearRect(0, 0, W, H);
  /* background */
  if (state.canvas.bgType === "transparent"){
    if (preview){ c.save(); c.fillStyle = checkerPattern(c); c.fillRect(0,0,W,H); c.restore(); }
  } else if (state.canvas.bgType === "color"){
    c.fillStyle = state.canvas.bgColor; c.fillRect(0,0,W,H);
  } else if (state.canvas.bgType === "image" && bgImage && state.canvas.bgVisible){
    /* 0% must mean fully transparent: skip drawing the reference image
       entirely (preview and export share this path), otherwise even a
       clamped 5% alpha leaves the reference text faintly visible. */
    var bgAlpha = clamp(state.canvas.bgOpacity, 0, 1);
    if (bgAlpha > 0){
      c.save(); c.globalAlpha = bgAlpha;
      c.drawImage(bgImage, 0, 0, W, H); c.restore();
    }
  }
  state.layers.forEach(function(l){
    if (!l.visible) return;
    withTransform(c, l, function(){
      if (l.erodeOn || l.hollowOn) drawLayerOffscreen(c, l);
      else if (l.type === "text") drawTextLayer(c, l);
      else drawShapeLayer(c, l);
    });
  });
  if (preview){
    /* center guides */
    if (state.guides){
      c.save();
      c.strokeStyle = "rgba(127,174,124,.85)"; c.lineWidth = 1; c.setLineDash([6,5]);
      c.beginPath(); c.moveTo(W/2, 0); c.lineTo(W/2, H); c.moveTo(0, H/2); c.lineTo(W, H/2); c.stroke();
      c.restore();
    }
    /* selection box — an annotation overlay like the center guides: the
       top-bar 标注线 switch hides it too, so the preview can be fully clean.
       Hit-testing/dragging is unaffected, and export never drew it anyway. */
    var sel = selectedLayer();
    if (state.guides && sel && sel.visible && sel._bw){
      var selShiftX = anchorShiftX(sel);
      c.save();
      c.translate(sel.x, sel.y);
      c.rotate((sel.rotation || 0) * Math.PI / 180);
      c.strokeStyle = "#4c7a49"; c.lineWidth = 1.5; c.setLineDash([5,4]);
      c.strokeRect(-sel._bw/2 - 6 + selShiftX, -sel._bh/2 - 6, sel._bw + 12, sel._bh + 12);
      c.setLineDash([]);
      c.fillStyle = "#4c7a49";
      c.fillRect(sel._bw/2 + 2 + selShiftX, -4, 8, 8);
      /* anchor marker: (0,0) in layer space is the fixed point for the chosen alignment */
      if (sel.type === "text"){
        c.beginPath(); c.arc(0, 0, 3.5, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }
  }
}
function render(){
  /* validate fonts before drawing: any text layer whose exact weight face is
     not loaded gets a load attempt (and an explicit warning for uploaded /
     local fonts) instead of a silent fallback */
  state.layers.forEach(function(l){ if (l.type === "text" && l.visible) validateFontForLayer(l, false); });
  cv.width = state.canvas.w; cv.height = state.canvas.h;
  drawScene(ctx, state.canvas.w, state.canvas.h, true);
  applyZoom();
}
function applyZoom(){
  cv.style.width = Math.round(state.canvas.w * state.zoom) + "px";
  cv.style.height = Math.round(state.canvas.h * state.zoom) + "px";
  $("#zoomVal").textContent = Math.round(state.zoom * 100) + "%";
}
function zoomFit(){
  var st = $("#stage");
  var availW = Math.max(st.clientWidth - 56, 100), availH = Math.max(st.clientHeight - 56, 100);
  state.zoom = clamp(Math.min(availW / state.canvas.w, availH / state.canvas.h), 0.25, 2);
  applyZoom();
}

/* ============================== hit test & drag ============================== */
function canvasPoint(e){
  var r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (state.canvas.w / r.width), y: (e.clientY - r.top) * (state.canvas.h / r.height) };
}
function hitLayer(p){
  for (var i = state.layers.length - 1; i >= 0; i--){
    var l = state.layers[i];
    if (!l.visible || !l._bw) continue;
    var dx = p.x - l.x, dy = p.y - l.y;
    var a = -(l.rotation || 0) * Math.PI / 180;
    var rx = dx * Math.cos(a) - dy * Math.sin(a);
    var ry = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(rx - anchorShiftX(l)) <= l._bw/2 + 8 && Math.abs(ry) <= l._bh/2 + 8) return l;
  }
  return null;
}
var drag = null;
/* Right-button drag pans the editor view: it scrolls the stage (#stage),
   which is the same mechanism the wheel-zoom uses to keep the cursor point
   stationary. It never touches layer positions, canvas size or export. */
var pan = null;
function beginPan(e){
  var st = document.getElementById("stage");
  if (!st) return false;
  pan = { id: e.pointerId, sx: e.clientX, sy: e.clientY, sl: st.scrollLeft, stp: st.scrollTop };
  document.body.classList.add("panning");
  try { if (e.target && e.target.setPointerCapture) e.target.setPointerCapture(e.pointerId); } catch(err){}
  return true;
}
function movePan(e){
  if (!pan || e.pointerId !== pan.id) return false;
  var st = document.getElementById("stage");
  if (!st) return false;
  st.scrollLeft = pan.sl - (e.clientX - pan.sx);
  st.scrollTop = pan.stp - (e.clientY - pan.sy);
  return true;
}
function endPan(e){
  if (!pan) return false;
  if (e && typeof e.pointerId !== "undefined" && e.pointerId !== pan.id) return false;
  pan = null;
  document.body.classList.remove("panning");
  return true;
}
/* Never show the browser context menu over the canvas: right-drag is pan. */
cv.addEventListener("contextmenu", function(e){ e.preventDefault(); });
cv.addEventListener("pointerdown", function(e){
  if (e.button === 2){
    e.preventDefault();
    beginPan(e);
    return;
  }
  if (e.button !== 0) return;
  var p = canvasPoint(e);
  var l = hitLayer(p);
  if (l){
    if (state.selectedId !== l.id){ state.selectedId = l.id; renderLayerList(); renderProps(); }
    drag = { id: l.id, dx: p.x - l.x, dy: p.y - l.y, moved: false };
    cv.setPointerCapture(e.pointerId);
  } else {
    state.selectedId = null; renderLayerList(); renderProps(); render();
  }
});
cv.addEventListener("pointermove", function(e){
  if (pan){ movePan(e); return; }
  if (!drag) return;
  var l = selectedLayer(); if (!l || l.id !== drag.id) return;
  var p = canvasPoint(e);
  l.x = Math.round(p.x - drag.dx); l.y = Math.round(p.y - drag.dy);
  drag.moved = true;
  syncPropPos(); render();
});
cv.addEventListener("pointerup", function(e){
  if (pan){ endPan(e); return; }
  if (drag && drag.moved) pushHistory();
  drag = null;
});
cv.addEventListener("pointercancel", function(e){
  if (pan){ endPan(e); return; }
  drag = null;
});
document.addEventListener("keydown", function(e){
  var tag = (e.target.tagName || "").toLowerCase();
  var editing = tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable;
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z"){ e.preventDefault(); undo(); return; }
  if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))){ e.preventDefault(); redo(); return; }
  if (editing) return;
  var l = selectedLayer(); if (!l) return;
  var step = e.shiftKey ? 10 : 1, used = true;
  if (e.key === "ArrowLeft") l.x -= step;
  else if (e.key === "ArrowRight") l.x += step;
  else if (e.key === "ArrowUp") l.y -= step;
  else if (e.key === "ArrowDown") l.y += step;
  else used = false;
  if (used){ e.preventDefault(); syncPropPos(); render(); clearTimeout(cv._nudgeTm); cv._nudgeTm = setTimeout(pushHistory, 500); }
});
function syncPropPos(){
  var x = $("#propPanel [data-p='x']"), y = $("#propPanel [data-p='y']");
  var l = selectedLayer(); if (!l) return;
  if (x) x.value = Math.round(l.x);
  if (y) y.value = Math.round(l.y);
}
"use strict";
/* ============================== layer list UI ============================== */
var ICON_EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
var ICON_EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.9 4.24A9.5 9.5 0 0 1 12 4c6.5 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 8 10 8a9.7 9.7 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/></svg>';
var ICON_UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>';
var ICON_DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
var ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
var ICON_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';

function renderLayerList(){
  var box = $("#layerList"); box.innerHTML = "";
  if (!state.layers.length){
    box.innerHTML = '<div class="empty">还没有图层，点上方按钮新增。</div>';
    return;
  }
  var items = state.layers.slice().reverse();
  items.forEach(function(l){
    var idx = state.layers.indexOf(l);
    var el = document.createElement("div");
    el.className = "layer-item" + (l.id === state.selectedId ? " sel" : "") + (l.visible ? "" : " hidden-layer");
    el.innerHTML =
      '<div class="lrow">' +
      '<button class="iconbtn" data-act="vis" title="显示 / 隐藏" aria-label="显示或隐藏图层">' + (l.visible ? ICON_EYE : ICON_EYE_OFF) + '</button>' +
      '<span class="tag' + (l.type === "shape" ? " shape" : "") + '">' + (l.type === "text" ? "字" : "形") + '</span>' +
      '<span class="lname"></span></div>' +
      '<div class="lrow actions">' +
      '<button class="iconbtn" data-act="up" title="上移一层" aria-label="上移一层">' + ICON_UP + '</button>' +
      '<button class="iconbtn" data-act="down" title="下移一层" aria-label="下移一层">' + ICON_DOWN + '</button>' +
      '<button class="iconbtn" data-act="copy" title="复制图层" aria-label="复制图层">' + ICON_COPY + '</button>' +
      '<button class="iconbtn" data-act="del" title="删除图层" aria-label="删除图层">' + ICON_TRASH + '</button></div>';
    el.querySelector(".lname").textContent = layerDisplayName(l);
    el.addEventListener("click", function(){ state.selectedId = l.id; renderLayerList(); renderProps(); render(); });
    $$(".iconbtn", el).forEach(function(btn){
      btn.addEventListener("click", function(e){
        e.stopPropagation();
        var act = btn.getAttribute("data-act");
        if (act === "vis"){ l.visible = !l.visible; }
        else if (act === "up" && idx < state.layers.length - 1){ state.layers.splice(idx,1); state.layers.splice(idx+1,0,l); }
        else if (act === "down" && idx > 0){ state.layers.splice(idx,1); state.layers.splice(idx-1,0,l); }
        else if (act === "copy"){
          var c = deepClone(l); c.id = uid(); c.x += 16; c.y += 16; c.name = "";
          state.layers.splice(idx+1, 0, c); state.selectedId = c.id;
        }
        else if (act === "del"){
          state.layers.splice(idx,1);
          if (state.selectedId === l.id) state.selectedId = state.layers.length ? state.layers[state.layers.length-1].id : null;
        }
        renderLayerList(); renderProps(); render(); pushHistory();
      });
    });
    box.appendChild(el);
  });
}

/* ============================== property panel ============================== */
function numCtl(label, prop, min, max, step){
  return '<div class="ctl"><label>' + label + '</label><input type="number" data-p="' + prop + '" data-t="num" min="' + min + '" max="' + max + '" step="' + step + '" /></div>';
}
function rangeCtl(label, prop, min, max, step){
  return '<div class="ctl"><label>' + label + '</label><div class="range-row"><input type="range" data-p="' + prop + '" data-t="num" min="' + min + '" max="' + max + '" step="' + step + '" /><input type="number" data-p="' + prop + '" data-t="num" min="' + min + '" max="' + max + '" step="' + step + '" /></div></div>';
}
function colorCtl(label, prop){
  return '<div class="ctl"><label>' + label + '</label><input type="color" data-p="' + prop + '" data-t="str" /></div>';
}
function toggleBtn(label, prop){
  return '<button data-toggle="' + prop + '" data-label="' + label + '" style="flex:1">' + label + '</button>';
}
function fillSectionHTML(l){
  var h = '<div class="prop-group"><h3>填充</h3>' +
    '<div class="seg" style="margin-bottom:8px"><button data-filltype="solid">纯色</button><button data-filltype="gradient">渐变</button></div>';
  if (l.fillType === "solid"){
    h += colorCtl("填充颜色", "fillColor");
  } else {
    h += rangeCtl("渐变角度 °", "gradientAngle", 0, 360, 1);
    h += '<div class="ctl"><label>色标（左→右）</label><div id="stopsBox"></div>' +
         '<button id="addStop" style="width:100%">＋ 添加色标</button></div>';
  }
  return h + '</div>';
}
function strokeSectionHTML(l){
  var h = '<div class="prop-group"><h3>描边</h3>' +
    '<div class="seg" style="margin-bottom:8px"><button data-stroketype="solid">纯色</button><button data-stroketype="gradient">渐变</button></div>';
  if (l.strokeType === "gradient"){
    h += rangeCtl("描边渐变角度 °", "strokeGradientAngle", 0, 360, 1);
    h += '<div class="ctl"><label>描边色标（左→右）</label><div id="strokeStopsBox"></div>' +
         '<button id="addStrokeStop" style="width:100%">＋ 添加色标</button></div>';
    h += numCtl("描边粗细 px（0＝无）", "strokeWidth", 0, 60, 0.5);
  } else {
    h += '<div class="grid2">' +
      colorCtl("描边颜色", "strokeColor") + numCtl("描边粗细 px（0＝无）", "strokeWidth", 0, 60, 0.5) + '</div>';
  }
  return h + '</div>';
}
function fxSectionHTML(){
  return '<div class="prop-group"><h3>投影 / 外发光 / 斑纹 / 空心</h3>' +
    '<div class="row" style="margin-bottom:8px">' + toggleBtn("投影", "shadowOn") + toggleBtn("外发光", "glowOn") + toggleBtn("斑纹", "erodeOn") + toggleBtn("空心", "hollowOn") + '</div>' +
    '<div id="shadowBox"></div><div id="glowBox"></div><div id="erodeBox"></div><div id="hollowBox"></div></div>';
}
function renderProps(){
  var panel = $("#propPanel"); panel.innerHTML = "";
  var l = selectedLayer();
  if (l){ ensureTextAlign(l); ensureErodeFields(l); ensureHollowFields(l); }
  if (!l){
    panel.innerHTML = '<div class="empty">未选中图层。在左侧新增图层，或点画布上的内容选中它。</div>';
    return;
  }
  var h = "";
  h += '<div class="prop-group"><h3>' + (l.type === "text" ? "文字图层" : "形状图层") + '</h3>' +
    '<div class="ctl"><label>图层名称（可空）</label><input type="text" data-p="name" data-t="str" placeholder="留空则用内容命名" /></div>' +
    '<div class="grid2">' + numCtl("位置 X", "x", -4000, 8000, 1) + numCtl("位置 Y", "y", -4000, 8000, 1) + '</div>' +
    '<div class="grid2">' + numCtl("旋转 °", "rotation", -360, 360, 0.5) +
    '<div class="ctl"><label>不透明度</label><div class="range-row"><input type="range" data-p="opacity" data-t="num" min="0" max="1" step="0.01" /><input type="number" data-p="opacity" data-t="num" min="0" max="1" step="0.05" /></div></div></div></div>';

  if (l.type === "text"){
    function escHtml(s){
      return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    function optList(list){
      return list.map(function(f){
        return '<option value="' + f.v.replace(/"/g, "&quot;") + '">' + escHtml(f.label) + '</option>';
      }).join("");
    }
    var fontOpts = '<optgroup label="常用字体">' + optList(FONT_OPTIONS) + '</optgroup>';
    if (customFonts.length) fontOpts += '<optgroup label="已上传字体">' + optList(customFonts) + '</optgroup>';
    if (localFonts.length) fontOpts += '<optgroup label="本机字体（共 ' + localFonts.length + ' 个）">' + optList(localFonts) + '</optgroup>';
    h += '<div class="prop-group"><h3>文字</h3>' +
      '<div class="ctl"><label>内容（可多行）</label><textarea data-p="text" data-t="str" rows="3"></textarea></div>' +
      '<div class="ctl"><label>字体</label><select data-p="fontFamily" data-t="str">' + fontOpts + '</select></div>' +
      '<button id="btnFont" style="width:100%; margin-bottom:8px">上传字体文件（.ttf / .otf）</button>' +
      '<button id="btnLocalFonts" style="width:100%; margin-bottom:8px">' + (localFonts.length ? "本机字体已读取（" + localFonts.length + " 个），点此重新读取" : "读取本机全部字体（浏览器授权）") + '</button>' +
      '<div class="grid2">' + numCtl("字号 px", "fontSize", 6, 600, 1) + numCtl("粗细 100–900", "fontWeight", 100, 900, 100) + '</div>' +
      '<p class="hint" id="fontWeightHint" style="margin:-2px 0 8px"></p>' +
      '<div class="grid2">' + numCtl("字间距 px", "letterSpacing", -10, 120, 0.5) + numCtl("行间距（倍）", "lineHeight", 0.8, 3, 0.05) + '</div>' +
      '<div class="grid2">' + numCtl("倾斜 skew °", "skew", -60, 60, 1) +
      '<div class="ctl"><label>对齐（锚点固定）</label><select data-p="textAlign" data-t="str"><option value="left">左对齐 · 左边缘固定</option><option value="center">居中 · 中心固定</option><option value="right">右对齐 · 右边缘固定</option></select></div></div>' +
      '<p class="hint" style="margin:-2px 0 8px">改文字内容、字数变长或变短时，所选的对齐点（位置 X）不动：左对齐锁左边缘，居中锁中心，右对齐锁右边缘；多行文字也按此对齐。</p>' +
      '<div class="row">' + toggleBtn("斜体", "italic") + '</div></div>';
  } else {
    h += '<div class="prop-group"><h3>形状</h3>' +
      '<div class="ctl"><label>类型</label><select data-p="shapeType" data-t="str"><option value="rect">矩形</option><option value="roundRect">圆角矩形</option><option value="ellipse">椭圆</option></select></div>' +
      '<div class="grid2">' + numCtl("宽度 px", "w", 4, 4000, 1) + numCtl("高度 px", "h", 4, 4000, 1) + '</div>' +
      (l.shapeType === "roundRect" ? numCtl("圆角半径 px", "corner", 0, 500, 1) : "") + '</div>';
  }
  h += fillSectionHTML(l) + strokeSectionHTML(l) + fxSectionHTML();
  panel.innerHTML = h;
  bindProps(l);
}
function bindProps(l){
  var panel = $("#propPanel");
  /* set values */
  $$("[data-p]", panel).forEach(function(inp){
    var p = inp.getAttribute("data-p");
    inp.value = l[p];
    if (inp.tagName === "SELECT" && inp.selectedIndex < 0){
      /* value not among options (e.g. from an imported preset): add it so the current font stays visible */
      var opt = document.createElement("option");
      opt.value = l[p];
      opt.textContent = String(l[p]).split(",")[0].replace(/"/g, "") + "（预设字体）";
      inp.appendChild(opt);
      inp.value = l[p];
    }
    inp.addEventListener("input", function(){
      var v = inp.getAttribute("data-t") === "num" ? parseFloat(inp.value) : inp.value;
      if (inp.getAttribute("data-t") === "num" && isNaN(v)) return;
      if (p === "textAlign" && v !== l.textAlign){
        /* switching alignment: move the anchor to the block's current edge/centre so the
           block does not jump on screen; from then on that point stays fixed while text changes */
        var oldShift = anchorShiftX(l);
        l[p] = v;
        l.align = v;
        var newShift = anchorShiftX(l);
        var delta = oldShift - newShift;
        if (delta){
          var rot = (l.rotation || 0) * Math.PI / 180;
          l.x = Math.round(l.x + delta * Math.cos(rot));
          l.y = Math.round(l.y + delta * Math.sin(rot));
          $$("[data-p='x']", panel).forEach(function(o){ o.value = l.x; });
          $$("[data-p='y']", panel).forEach(function(o){ o.value = l.y; });
        }
      } else {
        l[p] = v;
        if (p === "textAlign") l.align = v;
        if (p === "fontFamily"){
          /* Auto-sync: the weight follows the newly chosen font's own default
             weight, so the requested weight always matches a registered face
             and the weight input shows the truth without the user guessing. */
          var dw = defaultWeightFor(v);
          if (dw != null && dw !== l.fontWeight){
            l.fontWeight = dw;
            $$("[data-p='fontWeight']", panel).forEach(function(o){ o.value = dw; });
          }
          updateFontWeightHint(l);
          validateFontForLayer(l, true);
        }
        if (p === "fontWeight"){
          clearTimeout(fontValidateTimers[l.id]);
          fontValidateTimers[l.id] = setTimeout(function(){ validateFontForLayer(l, true); }, 700);
        }
      }
      /* keep paired range/number in sync */
      $$("[data-p='" + p + "']", panel).forEach(function(o){ if (o !== inp) o.value = v; });
      if (p === "text" || p === "name") renderLayerList();
      render();
    });
    inp.addEventListener("change", function(){ pushHistory(); });
  });
  /* toggles */
  $$("[data-toggle]", panel).forEach(function(btn){
    var p = btn.getAttribute("data-toggle");
    var label = btn.getAttribute("data-label") || btn.textContent;
    function paint(){ btn.textContent = label + "：" + (l[p] ? "开" : "关"); btn.classList.toggle("on", !!l[p]); btn.setAttribute("aria-pressed", !!l[p]); }
    paint();
    btn.addEventListener("click", function(){ l[p] = !l[p]; if (p === "hollowOn" && l[p] && !(l.strokeWidth > 0)){ l.strokeWidth = 6; renderProps(); } paint(); renderSubFx(l); render(); pushHistory(); });
  });
  /* fill type */
  $$("[data-filltype]", panel).forEach(function(btn){
    btn.classList.toggle("on", l.fillType === btn.getAttribute("data-filltype"));
    btn.addEventListener("click", function(){ l.fillType = btn.getAttribute("data-filltype"); renderProps(); render(); pushHistory(); });
  });
  /* stroke type */
  $$("[data-stroketype]", panel).forEach(function(btn){
    btn.classList.toggle("on", (l.strokeType || "solid") === btn.getAttribute("data-stroketype"));
    btn.addEventListener("click", function(){
      l.strokeType = btn.getAttribute("data-stroketype");
      ensureStrokeFields(l);
      renderProps(); render(); pushHistory();
    });
  });
  renderStops(l);
  renderStrokeStops(l);
  renderSubFx(l);
  if (l.type === "text") updateFontWeightHint(l);
  var bf = $("#btnFont");
  if (bf) bf.addEventListener("click", function(){ $("#fileFont").click(); });
  var blf = $("#btnLocalFonts");
  if (blf) blf.addEventListener("click", loadLocalFonts);
}
function renderStopsFor(l, stopsKey, boxId, addId){
  var box = document.getElementById(boxId); if (!box) return;
  box.innerHTML = "";
  if (!Array.isArray(l[stopsKey]) || !l[stopsKey].length){
    l[stopsKey] = [ {color:"#ffffff", pos:0}, {color:"#cccccc", pos:100} ];
  }
  var stops = l[stopsKey].slice().sort(function(a,b){ return a.pos - b.pos; });
  l[stopsKey] = stops;
  stops.forEach(function(s, i){
    var row = document.createElement("div"); row.className = "stop-row";
    row.innerHTML = '<input type="color" aria-label="色标颜色" /><input type="range" min="0" max="100" step="1" aria-label="色标位置" /><input type="number" min="0" max="100" step="1" aria-label="色标位置数值" />' +
      (stops.length > 2 ? '<button class="iconbtn" aria-label="删除色标">' + ICON_TRASH + '</button>' : '');
    var col = row.children[0], rng = row.children[1], num = row.children[2];
    col.value = s.color; rng.value = s.pos; num.value = s.pos;
    col.addEventListener("input", function(){ s.color = col.value; render(); });
    col.addEventListener("change", pushHistory);
    rng.addEventListener("input", function(){ s.pos = +rng.value; num.value = s.pos; render(); });
    rng.addEventListener("change", pushHistory);
    num.addEventListener("input", function(){ s.pos = clamp(+num.value || 0, 0, 100); rng.value = s.pos; render(); });
    num.addEventListener("change", pushHistory);
    var del = row.querySelector(".iconbtn");
    if (del) del.addEventListener("click", function(){ l[stopsKey].splice(i,1); renderStopsFor(l, stopsKey, boxId, addId); render(); pushHistory(); });
    box.appendChild(row);
  });
  var add = document.getElementById(addId);
  if (add) add.addEventListener("click", function(){
    l[stopsKey].push({ color: "#b0cbae", pos: 50 });
    renderStopsFor(l, stopsKey, boxId, addId); render(); pushHistory();
  });
}
function renderStops(l){ renderStopsFor(l, "gradientStops", "stopsBox", "addStop"); }
function renderStrokeStops(l){ renderStopsFor(l, "strokeGradientStops", "strokeStopsBox", "addStrokeStop"); }
function renderSubFx(l){
  var sb = $("#shadowBox"), gb = $("#glowBox");
  if (sb){
    sb.innerHTML = l.shadowOn ?
      '<div class="grid3">' + colorCtl("投影颜色", "shadowColor") + numCtl("偏移 X", "shadowX", -200, 200, 1) + numCtl("偏移 Y", "shadowY", -200, 200, 1) + '</div>' +
      rangeCtl("投影模糊", "shadowBlur", 0, 80, 1) : "";
  }
  if (gb){
    gb.innerHTML = l.glowOn ?
      '<div class="grid2">' + colorCtl("发光颜色", "glowColor") + numCtl("强度（重绘次数）", "glowStrength", 1, 6, 1) + '</div>' +
      rangeCtl("发光模糊", "glowBlur", 0, 100, 1) : "";
  }
  var eb = $("#erodeBox");
  if (eb){
    eb.innerHTML = l.erodeOn ?
      rangeCtl("斑纹密度", "erodeAmount", 0, 80, 1) +
      rangeCtl("斑点大小 px", "erodeSize", 1, 30, 0.5) +
      rangeCtl("边缘毛糙", "erodeRough", 0, 100, 1) +
      '<button id="btnErodeSeed" style="width:100%; margin-bottom:8px">换个斑纹</button>' +
      '<p class="hint" style="margin:-2px 0 8px">墨迹腐蚀效果：斑点把笔画咬出小洞，露出底图。密度越大咬得越多；斑点大小按像素算，大字用大一点；边缘毛糙控制斑点边缘是利落还是晕开。</p>' : "";
  }
  var hb = $("#hollowBox");
  if (hb){
    hb.innerHTML = l.hollowOn ?
      '<div class="grid2">' + colorCtl("内圈颜色", "hollowInnerColor") + numCtl("内圈粗细 px", "hollowInner", 0, 20, 0.5) + '</div>' +
      '<p class="hint" style="margin:-2px 0 8px">空心字：内芯透明，只留描边。描边的粗细和颜色（纯色/渐变）在上面「描边」区调；内圈是贴着内芯的那道细线，粗细填 0 就不要内圈。</p>' : "";
  }
  if (hb) bindSubFx(hb, l);
  if (sb) bindSubFx(sb, l);
  if (gb) bindSubFx(gb, l);
  if (eb) bindSubFx(eb, l);
  var seedBtn = $("#btnErodeSeed");
  if (seedBtn) seedBtn.addEventListener("click", function(){
    l.erodeSeed = Math.floor(Math.random() * 1000000000);
    render(); pushHistory();
  });
}
function bindSubFx(box, l){
  $$("[data-p]", box).forEach(function(inp){
    inp.value = l[inp.getAttribute("data-p")];
    inp.addEventListener("input", function(){
      var p = inp.getAttribute("data-p");
      var v = inp.getAttribute("data-t") === "num" ? parseFloat(inp.value) : inp.value;
      if (inp.getAttribute("data-t") === "num" && isNaN(v)) return;
      l[p] = v;
      $$("[data-p='" + p + "']", box).forEach(function(o){ if (o !== inp) o.value = v; });
      render();
    });
    inp.addEventListener("change", pushHistory);
  });
}
"use strict";
/* ============================== canvas UI ============================== */
function syncCanvasUI(){
  $("#cvW").value = state.canvas.w;
  $("#cvH").value = state.canvas.h;
  $$("#bgSeg button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-bg") === state.canvas.bgType); });
  $("#bgColorRow").hidden = state.canvas.bgType !== "color";
  $("#bgImgRow").hidden = state.canvas.bgType !== "image";
  $("#bgColor").value = state.canvas.bgColor;
  $("#bgOpacity").value = Math.round(state.canvas.bgOpacity * 100);
  $("#bgOpVal").textContent = Math.round(state.canvas.bgOpacity * 100) + "%";
  var bv = $("#btnBgVisible");
  bv.textContent = state.canvas.bgVisible ? "底图：显示中（点此隐藏比对）" : "底图：已隐藏（点此显示）";
  bv.classList.toggle("on", state.canvas.bgVisible);
  $("#bgImgName").textContent = bgImageName ? ("当前底图：" + bgImageName) : "未导入图片。导入后画布会自动改成图片尺寸，文字叠在图上比对位置。";
}
$("#cvW").addEventListener("change", function(){
  state.canvas.w = clamp(parseInt(this.value, 10) || state.canvas.w, 16, 6000);
  this.value = state.canvas.w; render(); pushHistory();
});
$("#cvH").addEventListener("change", function(){
  state.canvas.h = clamp(parseInt(this.value, 10) || state.canvas.h, 16, 6000);
  this.value = state.canvas.h; render(); pushHistory();
});
$("#cvPreset").addEventListener("change", function(){
  if (!this.value) return;
  var parts = this.value.split("x");
  state.canvas.w = +parts[0]; state.canvas.h = +parts[1];
  syncCanvasUI(); render(); pushHistory(); zoomFit();
  this.value = "";
});
$$("#bgSeg button").forEach(function(b){
  b.addEventListener("click", function(){
    state.canvas.bgType = b.getAttribute("data-bg");
    if (state.canvas.bgType === "image" && !bgImage) $("#fileBg").click();
    syncCanvasUI(); render(); pushHistory();
  });
});
$("#bgColor").addEventListener("input", function(){ state.canvas.bgColor = this.value; render(); });
$("#bgColor").addEventListener("change", pushHistory);
$("#bgOpacity").addEventListener("input", function(){
  state.canvas.bgOpacity = this.value / 100;
  $("#bgOpVal").textContent = this.value + "%";
  render();
});
$("#bgOpacity").addEventListener("change", pushHistory);
$("#btnBgVisible").addEventListener("click", function(){
  state.canvas.bgVisible = !state.canvas.bgVisible;
  syncCanvasUI(); render(); pushHistory();
});

/* ============================== background image ============================== */
/* Every newly created layer starts at the exact centre of the canvas —
   horizontally and vertically — never towards the top. */
function placeLayerAtCanvasCenter(l){
  l.x = Math.round(state.canvas.w / 2);
  l.y = Math.round(state.canvas.h / 2);
}
function setBgImageFromSrc(src, name, resize){
  var img = new Image();
  img.onload = function(){
    bgImage = img; bgImageSrc = src; bgImageName = name || "";
    if (resize){
      /* The canvas is about to become the image's size. Shift every existing
         layer by the change in canvas centre, so the composition that was
         centred on the old canvas stays centred (not pushed towards the
         top / left) on the new, image-sized canvas. Relative offsets
         between layers are preserved. */
      var oldCx = state.canvas.w / 2, oldCy = state.canvas.h / 2;
      state.canvas.w = img.naturalWidth; state.canvas.h = img.naturalHeight;
      var dx = Math.round(state.canvas.w / 2 - oldCx), dy = Math.round(state.canvas.h / 2 - oldCy);
      if (dx || dy){
        state.layers.forEach(function(l){ l.x += dx; l.y += dy; });
      }
      state.canvas.bgType = "image";
      state.canvas.bgOpacity = 1;
      pushHistory();
      zoomFit(); toast("底图已导入，画布已改为 " + img.naturalWidth + " × " + img.naturalHeight);
    }
    syncCanvasUI(); render();
  };
  img.onerror = function(){ if (resize) toast("图片读取失败，换一张试试"); };
  img.src = src;
}
function pickBgFile(file){
  if (!file) return;
  var rd = new FileReader();
  rd.onload = function(){ setBgImageFromSrc(rd.result, file.name, true); };
  rd.readAsDataURL(file);
}
$("#btnBgImg").addEventListener("click", function(){ $("#fileBg").click(); });
$("#btnBgImgTop").addEventListener("click", function(){ $("#fileBg").click(); });
$("#fileBg").addEventListener("change", function(){ pickBgFile(this.files[0]); this.value = ""; });

/* drag & drop image / preset onto stage */
var stageEl = $("#stage");
/* Right-drag pan also works when the drag starts on the stage background
   (outside the canvas itself), and no context menu anywhere in the editor. */
stageEl.addEventListener("contextmenu", function(e){ e.preventDefault(); });
stageEl.addEventListener("pointerdown", function(e){
  if (e.button === 2 && e.target !== cv){
    e.preventDefault();
    beginPan(e);
  }
});
stageEl.addEventListener("pointermove", function(e){ if (pan) movePan(e); });
stageEl.addEventListener("pointerup", function(e){ if (pan) endPan(e); });
stageEl.addEventListener("pointercancel", function(e){ if (pan) endPan(e); });
stageEl.addEventListener("dragover", function(e){ e.preventDefault(); });
stageEl.addEventListener("drop", function(e){
  e.preventDefault();
  var f = e.dataTransfer.files && e.dataTransfer.files[0];
  if (!f) return;
  if (/\.json$/i.test(f.name)) importPresetFile(f);
  else if (f.type.indexOf("image/") === 0) pickBgFile(f);
});

/* ============================== layers add ============================== */
$("#addText").addEventListener("click", function(){
  var l = defaultTextLayer("新文字");
  placeLayerAtCanvasCenter(l);
  state.layers.push(l); state.selectedId = l.id;
  renderLayerList(); renderProps(); render(); pushHistory();
});
$("#addShape").addEventListener("click", function(){
  var l = defaultShapeLayer();
  placeLayerAtCanvasCenter(l);
  state.layers.push(l); state.selectedId = l.id;
  renderLayerList(); renderProps(); render(); pushHistory();
});

/* ============================== toolbar ============================== */
$("#btnUndo").addEventListener("click", undo);
$("#btnRedo").addEventListener("click", redo);
var userZoomed = false;
var ZOOM_MIN = 0.1, ZOOM_MAX = 8;
$("#zoomIn").addEventListener("click", function(){ userZoomed = true; state.zoom = clamp(state.zoom * 1.2, ZOOM_MIN, ZOOM_MAX); applyZoom(); });
$("#zoomOut").addEventListener("click", function(){ userZoomed = true; state.zoom = clamp(state.zoom / 1.2, ZOOM_MIN, ZOOM_MAX); applyZoom(); });
$("#zoomFit").addEventListener("click", function(){ userZoomed = false; zoomFit(); });
/* Mouse-wheel zoom over the editing area: zoom toward the cursor so the point
   under the pointer stays put, and stop the stage from scrolling instead.
   This only changes the view (state.zoom) — canvas size and the 1x export are untouched.
   Ctrl+wheel (trackpad pinch) is handled the same way. */
stageEl.addEventListener("wheel", function(e){
  e.preventDefault();
  var oldZoom = state.zoom;
  var delta = e.deltaY;
  if (e.deltaMode === 1) delta *= 33;        /* lines -> approx pixels (Firefox) */
  else if (e.deltaMode === 2) delta *= 400;  /* pages */
  var factor = Math.exp(-delta * 0.0018);
  var newZoom = clamp(oldZoom * factor, ZOOM_MIN, ZOOM_MAX);
  if (newZoom === oldZoom) return;
  var rect = cv.getBoundingClientRect();
  if (!rect.width || !rect.height) { state.zoom = newZoom; userZoomed = true; applyZoom(); return; }
  var fx = (e.clientX - rect.left) / rect.width;
  var fy = (e.clientY - rect.top) / rect.height;
  userZoomed = true;
  state.zoom = newZoom;
  applyZoom();
  /* Keep the canvas point under the cursor stationary by correcting the stage scroll. */
  var newRect = cv.getBoundingClientRect();
  if (newRect.width && newRect.height){
    stageEl.scrollLeft += (newRect.left + fx * newRect.width) - e.clientX;
    stageEl.scrollTop += (newRect.top + fy * newRect.height) - e.clientY;
  }
}, { passive: false });
/* Top-bar 标注线 switch: one flag (state.guides, default on = previous
   behaviour) drives every annotation overlay — center guides and the
   selection box/anchor in drawScene, plus the stage's dotted grid via the
   body.guides-off class. Preview only; export is untouched. */
function syncGuidesSwitch(){
  var btn = $("#btnGuides");
  if (btn){
    btn.classList.toggle("on", state.guides);
    btn.setAttribute("aria-checked", state.guides ? "true" : "false");
    var st = $("#guidesState");
    if (st) st.textContent = state.guides ? "开" : "关";
  }
  document.body.classList.toggle("guides-off", !state.guides);
}
$("#btnGuides").addEventListener("click", function(){
  state.guides = !state.guides;
  syncGuidesSwitch();
  render();
  toast(state.guides ? "标注线已显示（中心线、选中框、网格）" : "标注线已隐藏，编辑区只显示画面本身");
});
syncGuidesSwitch();

/* ============================== presets ============================== */
var builtinBox = $("#builtinPresets");
BUILTINS.forEach(function(p){
  var b = document.createElement("button");
  b.className = "preset-card";
  b.innerHTML = "<b></b><span></span>";
  b.querySelector("b").textContent = p.name;
  b.querySelector("span").textContent = p.desc;
  b.addEventListener("click", function(){
    applyProject(p.make(), true);
    pushHistory(); zoomFit();
    toast("已套用预设：" + p.name + "，直接改字即可");
  });
  builtinBox.appendChild(b);
});
/* quick slots (persisted in this browser) */
var SLOT_KEY = "tiezhi-wenzi-slots-v1";
var slots = [null, null, null];
try {
  var savedSlots = JSON.parse(localStorage.getItem(SLOT_KEY) || "null");
  if (Array.isArray(savedSlots)) savedSlots.forEach(function(s, i){ if (i < 3 && s && s.data) slots[i] = s; });
} catch(e) {}
function persistSlots(){
  try { localStorage.setItem(SLOT_KEY, JSON.stringify(slots)); }
  catch(e) {
    /* quota: retry without embedded background images */
    try {
      var slim = slots.map(function(s){
        if (!s) return null;
        var p = JSON.parse(s.data); p.canvas.bgImageSrc = null;
        return { label: s.label, data: JSON.stringify(p) };
      });
      localStorage.setItem(SLOT_KEY, JSON.stringify(slim));
      slots = slim;
      toast("槽位已保存（底图太大，未存入槽位）");
    } catch(e2) { toast("槽位保存失败，请用导出预设文件保存"); }
  }
}
function renderSlots(){
  var box = $("#slots"); box.innerHTML = "";
  slots.forEach(function(s, i){
    var row = document.createElement("div"); row.className = "slotrow";
    row.innerHTML = '<span class="slotname"></span><button data-s="save">存入</button><button data-s="load">载入</button>';
    row.querySelector(".slotname").textContent = "槽 " + (i + 1) + (s ? "：" + s.label : "：（空）");
    row.querySelector("[data-s='load']").disabled = !s;
    row.querySelector("[data-s='save']").addEventListener("click", function(){
      slots[i] = { label: new Date().toLocaleDateString("zh-CN") + " " + new Date().toLocaleTimeString("zh-CN", {hour12:false}) + " · " + state.canvas.w + "×" + state.canvas.h, data: JSON.stringify(serialize()) };
      persistSlots(); renderSlots(); toast("已存入槽 " + (i + 1) + "（保存在本机浏览器）");
    });
    row.querySelector("[data-s='load']").addEventListener("click", function(){
      if (!slots[i]) return;
      var p = JSON.parse(slots[i].data);
      bgImage = null; bgImageSrc = null; bgImageName = "";
      applyProject(p, false);
      pushHistory(); zoomFit(); toast("已载入槽 " + (i + 1));
    });
    box.appendChild(row);
  });
}
$("#btnExportPreset").addEventListener("click", function(){
  var blob = new Blob([JSON.stringify(serialize(), null, 2)], { type: "application/json" });
  var url = URL.createObjectURL(blob);
  download(url, "贴图文字预设_" + stamp() + ".json");
  setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  toast("预设文件已下载");
});
function importPresetFile(file){
  if (!file) return;
  var rd = new FileReader();
  rd.onload = function(){
    try {
      var p = JSON.parse(rd.result);
      if (!p || !p.canvas || !Array.isArray(p.layers)) throw new Error("bad");
      bgImage = null; bgImageSrc = null; bgImageName = "";
      applyProject(p, false);
      pushHistory(); zoomFit();
      toast("预设已导入，直接改字即可");
    } catch(e){ toast("预设文件读不了，确认是本工具导出的 JSON"); }
  };
  rd.readAsText(file);
}
$("#btnImportPreset").addEventListener("click", function(){ $("#filePreset").click(); });
$("#filePreset").addEventListener("change", function(){ importPresetFile(this.files[0]); this.value = ""; });

/* ============================== custom font ============================== */
$("#fileFont").addEventListener("change", function(){
  var file = this.files[0]; this.value = "";
  if (!file) return;
  var family = "Custom_" + file.name.replace(/\.[^.]+$/, "").replace(/[^\w一-龥-]+/g, "_");
  readFileArrayBuffer(file).then(function(buf){
    /* Register the face at the font's REAL weight (OS/2 usWeightClass, e.g.
       Rowdy EB = 800) — registering it as the default 400 while the layer
       asked for 700/900 is exactly what made the browser drop the face and
       fall back to a generic bold sans. */
    var parsed = parseUsWeightClass(buf);
    var weight = parsed != null ? normalizeWeightClass(parsed) : (weightFromKeywords(file.name) || 400);
    var fromTable = parsed != null;
    var url = URL.createObjectURL(file);
    var face;
    try {
      face = new FontFace(family, "url(" + url + ")", { weight: String(weight), style: "normal" });
    } catch(e) {
      face = new FontFace(family, "url(" + url + ")");
    }
    return face.load().then(function(loaded){
      try {
        document.fonts.forEach(function(f){ if (f.family === family) document.fonts.delete(f); });
      } catch(e) {}
      document.fonts.add(loaded);
      customFonts = customFonts.filter(function(f){ return f.v.indexOf("\"" + family + "\"") !== 0; });
      var famValue = "\"" + family + "\", sans-serif";
      customFonts.push({ v: famValue, label: file.name + "（已上传 · 默认字重 " + weight + "）", w: weight });
      var l = selectedLayer();
      if (l && l.type === "text"){
        l.fontFamily = famValue;
        l.fontWeight = weight; /* the layer follows the font's default weight */
      }
      renderProps(); render(); pushHistory();
      toast("字体已按默认字重 " + weight + " 加载：" + file.name +
        (fromTable ? "（已读取字体 OS/2 usWeightClass）" : "（未能解析字重表，已按文件名推断 / 默认 400）"));
      if (l && l.type === "text") validateFontForLayer(l, true);
    });
  }).catch(function(){ toast("字体加载失败，确认是 .ttf / .otf 文件"); });
});

/* ============================== local fonts (Local Font Access API) ============================== */
function loadLocalFonts(){
  if (typeof window.queryLocalFonts !== "function"){
    toast("当前浏览器不支持读取本机字体（需要桌面版 Chrome / Edge 103 以上），可改用「上传字体文件」");
    return;
  }
  toast("正在向浏览器申请读取本机字体的授权…");
  window.queryLocalFonts().then(function(fonts){
    /* Group the faces by family and remember each family's default weight
       (its Regular/400 face when it has one, otherwise its first face's
       weight, read from the face style) so switching to a local font can
       auto-sync the layer weight the same way uploaded fonts do. */
    var byFam = {}, order = [];
    (fonts || []).forEach(function(f){
      var fam = f && f.family;
      if (!fam || fam.indexOf('"') >= 0) return;
      var w = weightFromKeywords(f.style) || weightFromKeywords(f.fullName) || 400;
      if (!byFam[fam]){ byFam[fam] = { weights: [] }; order.push(fam); }
      if (byFam[fam].weights.indexOf(w) < 0) byFam[fam].weights.push(w);
    });
    var list = order.map(function(fam){
      var ws = byFam[fam].weights;
      var def = ws.indexOf(400) >= 0 ? 400 : ws[0];
      return { v: '"' + fam + '", sans-serif', label: fam, w: def };
    });
    list.sort(function(a, b){ return a.label.localeCompare(b.label); });
    localFonts = list;
    var selL = selectedLayer();
    if (selL && selL.type === "text"){
      var ent = findFontEntry(selL.fontFamily);
      if (ent && localFonts.indexOf(ent) >= 0 && typeof ent.w === "number") selL.fontWeight = ent.w;
    }
    renderProps(); render();
    toast(list.length ? ("已读取本机字体 " + list.length + " 个，已加入上方字体列表") : "没有读到本机字体");
  }).catch(function(e){
    if (e && e.name === "NotAllowedError") toast("未获得授权，本机字体没有读取；点允许后可以再试一次");
    else toast("读取本机字体失败（当前页面环境可能不允许），可改用「上传字体文件」");
  });
}

/* ============================== export ============================== */
function exportImage(format){
  /* Validate every text layer's font face before the export render, so a
     weight/face mismatch is reported instead of silently baked into the PNG. */
  state.layers.forEach(function(l){ if (l.type === "text") validateFontForLayer(l, true); });
  /* Game textures are always exported at the canvas's original resolution (1x) — no scale option. */
  var scale = 1;
  var out = document.createElement("canvas");
  out.width = state.canvas.w * scale; out.height = state.canvas.h * scale;
  var c = out.getContext("2d");
  if (format === "jpeg"){
    c.fillStyle = state.canvas.bgType === "color" ? state.canvas.bgColor : "#ffffff";
    c.fillRect(0, 0, out.width, out.height);
  }
  c.scale(scale, scale);
  /* for image bg, temporarily force full visibility handled by drawScene state */
  drawScene(c, state.canvas.w, state.canvas.h, false);
  var isJpeg = format === "jpeg";
  var mime = isJpeg ? "image/jpeg" : "image/png";
  var ext = isJpeg ? "jpg" : "png";
  var label = isJpeg ? "JPG" : "PNG";
  var filename = "贴图文字_" + stamp() + "." + ext;
  var sizeText = out.width + " × " + out.height;

  function canvasBlob(){
    return new Promise(function(resolve){
      if (out.toBlob) out.toBlob(function(b){ resolve(b); }, mime, 0.92);
      else {
        try {
          var url = out.toDataURL(mime, 0.92);
          var bin = atob(url.split(",")[1]), arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: mime }));
        } catch(e){ resolve(null); }
      }
    });
  }
  function fallbackDownload(){
    canvasBlob().then(function(blob){
      if (!blob){ toast("导出失败，换个画布尺寸再试试"); return; }
      var url = URL.createObjectURL(blob);
      download(url, filename);
      setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
      toast("当前环境不支持选择保存位置，已直接下载 " + sizeText + " 的 " + label);
    });
  }

  /* Prefer the system save dialog so the user picks the folder and file name.
     showSaveFilePicker must run while the click's user activation is fresh,
     so ask for the file handle first, then render the blob and write it. */
  if (typeof window.showSaveFilePicker === "function"){
    (async function(){
      var handle;
      try {
        var accept = {};
        accept[mime] = ["." + ext];
        handle = await window.showSaveFilePicker({
          suggestedName: filename,
          types: [{ description: label + " 图片", accept: accept }]
        });
      } catch(e){
        if (e && e.name === "AbortError"){ toast("已取消保存"); return; }
        /* Picker blocked (e.g. sandboxed preview) or unsupported: fall back. */
        fallbackDownload();
        return;
      }
      try {
        var blob = await canvasBlob();
        if (!blob) throw new Error("no blob");
        var writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        toast("已保存 " + sizeText + " 的 " + label + "：" + (handle.name || filename));
      } catch(e2){
        toast("写入所选位置失败，已改为直接下载");
        fallbackDownload();
      }
    })();
    return;
  }
  fallbackDownload();
}
$("#btnPng").addEventListener("click", function(){ exportImage("png"); });
$("#btnJpg").addEventListener("click", function(){ exportImage("jpeg"); });

/* ============================== init ============================== */
applyProject(presetD(), true);
pushHistory();
renderSlots();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ render(); });
requestAnimationFrame(function(){ zoomFit(); });
window.addEventListener("load", function(){ if (!userZoomed) zoomFit(); });
setTimeout(function(){ if (!userZoomed) zoomFit(); }, 350);
window.addEventListener("resize", function(){ if (!userZoomed) zoomFit(); });
