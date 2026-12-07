(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  var GLYPHS = '漢字補丁下載通信警告確認走査0123456789イウエオカキクケコサスセソタチツテト';
  function randGlyph(){ return GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length)); }

  var title = document.getElementById('mainTitle');
  if (title){
    var finalText = title.textContent;
    title.textContent = '';
    var spans = [];
    for (var i = 0; i < finalText.length; i++){
      var s = document.createElement('span');
      s.className = 'hchar';
      s.textContent = finalText.charAt(i);
      s.style.animation = 'charPop .38s ease-out ' + (0.55 + i * 0.13) + 's both';
      title.appendChild(s);
      spans.push(s);
    }
    spans.forEach(function(span, idx){
      var target = finalText.charAt(idx);
      var start = 480 + idx * 130, dur = 300, t0 = null;
      function tick(ts){
        if (!t0) t0 = ts;
        var p = ts - t0 - start;
        if (p < 0){ requestAnimationFrame(tick); return; }
        if (p < dur){ span.textContent = randGlyph(); requestAnimationFrame(tick); }
        else { span.textContent = target; }
      }
      requestAnimationFrame(tick);
    });
  }

  var fvs = document.querySelectorAll('.fact .fv');
  for (var f = 0; f < fvs.length; f++){
    (function(el){
      var txt = el.textContent.replace(/\s+/g, '');
      if (!/^\d+$/.test(txt)) return;
      var pad = txt.length, t0 = null, dur = 850;
      function tick(ts){
        if (!t0) t0 = ts;
        if (ts - t0 < dur){
          var out = '';
          for (var j = 0; j < pad; j++) out += Math.floor(Math.random() * 10);
          el.textContent = out;
          requestAnimationFrame(tick);
        } else { el.textContent = txt; }
      }
      requestAnimationFrame(tick);
    })(fvs[f]);
  }

  var HEX = '0123456789ABCDEF';
  function scrambleHex(el){
    var target = el.textContent.replace(/\s+/g, '');
    var t0 = null, dur = 550;
    function tick(ts){
      if (!t0) t0 = ts;
      var p = (ts - t0) / dur;
      if (p < 1){
        var out = '';
        for (var j = 0; j < target.length; j++){
          out += (j / target.length < p) ? target.charAt(j) : HEX.charAt(Math.floor(Math.random() * 16));
        }
        el.textContent = out;
        requestAnimationFrame(tick);
      } else { el.textContent = target; }
    }
    requestAnimationFrame(tick);
  }
  var crcs = document.querySelectorAll('.crc');
  if ('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (e.isIntersecting){ scrambleHex(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.4 });
    for (var c = 0; c < crcs.length; c++) io.observe(crcs[c]);
  }

  function scrambleIn(el){
    var finalText = el.textContent;
    el.setAttribute('aria-label', finalText);
    el.textContent = '';
    var spans = [];
    for (var i = 0; i < finalText.length; i++){
      var s = document.createElement('span');
      s.className = 'hchar';
      s.setAttribute('aria-hidden', 'true');
      var ch = finalText.charAt(i);
      s.textContent = (ch === ' ') ? ' ' : ch;
      s.style.animation = 'charPop .38s ease-out ' + (i * 0.06) + 's both';
      el.appendChild(s);
      spans.push(s);
    }
    spans.forEach(function(span, idx){
      var target = finalText.charAt(idx);
      if (target === ' '){ span.textContent = ' '; return; }
      var start = idx * 60, dur = 260, t0 = null;
      function tick(ts){
        if (!t0) t0 = ts;
        var p = ts - t0 - start;
        if (p < 0){ requestAnimationFrame(tick); return; }
        if (p < dur){ span.textContent = randGlyph(); requestAnimationFrame(tick); }
        else { span.textContent = target; }
      }
      requestAnimationFrame(tick);
    });
  }
  var gameTitles = document.querySelectorAll('.c-top h3');
  if ('IntersectionObserver' in window){
    var tio = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (e.isIntersecting){ scrambleIn(e.target); tio.unobserve(e.target); }
      });
    }, { threshold: 0.4 });
    for (var g = 0; g < gameTitles.length; g++) tio.observe(gameTitles[g]);
  }
})();