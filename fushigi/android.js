if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.classList.add("fx")}
(function(){
  if (!document.documentElement.classList.contains("fx")) return;

  var POOL = "漢字東亞重工通信警告確認補丁載開選行衛人0123456789カタカナ";
  function rndGlyph(){ return POOL[Math.floor(Math.random()*POOL.length)]; }

  function scrambleIn(el){
    if (el.getAttribute("data-done")) return;
    el.setAttribute("data-done","1");
    var final = el.textContent;
    el.setAttribute("aria-label", final);
    el.textContent = "";
    var items = [];
    final.split("").forEach(function(c, i){
      var s = document.createElement("span");
      s.className = "ch";
      s.setAttribute("aria-hidden","true");
      s.style.animationDelay = (i*55)+"ms";
      s.textContent = rndGlyph();
      el.appendChild(s);
      items.push({s:s, final:c});
    });
    items.forEach(function(o, i){
      var cycles = 0, max = 5 + i*2;
      var iv = setInterval(function(){
        cycles++;
        if (cycles >= max){ o.s.textContent = o.final; clearInterval(iv); }
        else { o.s.textContent = rndGlyph(); }
      }, 45);
    });
  }

  var HEX = "ABCDEF0123456789";
  function roll(el){
    var final = el.textContent, dur = 650, start = null;
    var iv = setInterval(function(now){
      if (!start) start = performance.now();
      var t = performance.now() - start, out = "";
      for (var i = 0; i < final.length; i++){
        var c = final.charAt(i);
        if (t > dur * (i+1)/final.length + 120){ out += c; continue; }
        if (/[0-9]/.test(c)) out += Math.floor(Math.random()*10);
        else if (/[A-Za-z]/.test(c)) out += HEX.charAt(Math.floor(Math.random()*16));
        else out += c;
      }
      el.textContent = out;
      if (t > dur + 220){ el.textContent = final; clearInterval(iv); }
    }, 50);
  }

  var heroTitle = document.querySelector("h1 [data-scramble]");
  if (heroTitle) setTimeout(function(){ scrambleIn(heroTitle); }, 300);

  var facts = document.querySelectorAll("[data-roll]");
  setTimeout(function(){
    facts.forEach(function(el, i){ setTimeout(function(){ roll(el); }, i*110); });
  }, 650);

  var titles = document.querySelectorAll(".step-title[data-scramble]");
  if ("IntersectionObserver" in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (e.isIntersecting){ scrambleIn(e.target); io.unobserve(e.target); }
      });
    }, {threshold:.35});
    titles.forEach(function(t){ io.observe(t); });
  } else {
    titles.forEach(scrambleIn);
  }
})();