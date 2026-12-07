/* Lunagild public site (#54): star sky with shooting stars, hero moon phase cycle and parallax, phase strip, typing journal line,
   lanterns over the lake, scroll reveal. Everything is decoration: pages read fully without JS. Reduced motion draws one still frame and stops.
   Effects run only while their element is on screen. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var css = getComputedStyle(doc);
  function token(name, fallback) { return (css.getPropertyValue(name) || fallback).trim(); }
  var GOLD = token("--gold", "#E5C17B");
  var LAMP = token("--lamp-core", "#FFFDF2");
  var FIREFLY = token("--firefly", "#FCE7B8");

  function onScreen(el, cb) {
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { cb(e.isIntersecting); });
    }, { rootMargin: "80px" }).observe(el);
  }

  function fitCanvas(canvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  /* Star sky: fixed behind the page, a few hundred stars, some twinkle. */
  var skyCanvas = document.querySelector(".sky canvas");
  if (skyCanvas) {
    var stars = [], sky, skyRaf = 0;
    var seed = 7;
    function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function buildStars() {
      sky = fitCanvas(skyCanvas);
      stars = [];
      var n = Math.round(Math.min(320, (sky.w * sky.h) / 4200));
      seed = 7;
      for (var i = 0; i < n; i++) {
        stars.push({
          x: rand() * sky.w, y: rand() * sky.h,
          r: rand() < 0.08 ? 1.3 + rand() * 0.6 : 0.4 + rand() * 0.7,
          a: 0.25 + rand() * 0.6, tw: rand() < 0.35 ? 0.6 + rand() * 1.6 : 0, ph: rand() * 6.28,
          gold: rand() < 0.22
        });
      }
    }
    function drawSky(t) {
      var c = sky.ctx;
      c.clearRect(0, 0, sky.w, sky.h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var a = s.tw ? s.a * (0.55 + 0.45 * Math.sin(t / 1000 * s.tw + s.ph)) : s.a;
        c.globalAlpha = a;
        c.fillStyle = s.gold ? FIREFLY : LAMP;
        c.beginPath(); c.arc(s.x, s.y, s.r, 0, 6.2832); c.fill();
        if (s.r > 1.2) {
          c.globalAlpha = a * 0.35;
          c.fillRect(s.x - 4, s.y - 0.25, 8, 0.5); c.fillRect(s.x - 0.25, s.y - 4, 0.5, 8);
        }
      }
      c.globalAlpha = 1;
    }
    /* Shooting stars: one every 4 to 10 s, a short gold-white streak falling to the left. */
    var meteors = [], nextMeteor = 0, skyLast = 0;
    function drawMeteors(t) {
      var dt = skyLast ? Math.min(0.05, (t - skyLast) / 1000) : 0; skyLast = t;
      if (!nextMeteor) nextMeteor = t + 2500 + Math.random() * 3000;
      if (t > nextMeteor) {
        var ang = (200 + Math.random() * 18) * Math.PI / 180, sp = 650 + Math.random() * 400;
        meteors.push({ x: sky.w * (0.3 + Math.random() * 0.7), y: sky.h * Math.random() * 0.45,
          vx: Math.cos(ang) * sp, vy: -Math.sin(ang) * sp, len: 110 + Math.random() * 110, age: 0, life: 0.8 + Math.random() * 0.5 });
        nextMeteor = t + 4000 + Math.random() * 6000;
      }
      var c = sky.ctx;
      for (var i = meteors.length - 1; i >= 0; i--) {
        var m = meteors[i];
        m.age += dt; m.x += m.vx * dt; m.y += m.vy * dt;
        if (m.age > m.life) { meteors.splice(i, 1); continue; }
        var k = m.age / m.life, fade = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8;
        var sp2 = Math.sqrt(m.vx * m.vx + m.vy * m.vy), tx = m.x - m.vx / sp2 * m.len, ty = m.y - m.vy / sp2 * m.len;
        var g = c.createLinearGradient(m.x, m.y, tx, ty);
        g.addColorStop(0, "rgba(255,253,242," + (0.95 * fade) + ")");
        g.addColorStop(0.25, "rgba(252,231,184," + (0.45 * fade) + ")");
        g.addColorStop(1, "rgba(252,231,184,0)");
        c.strokeStyle = g; c.lineWidth = 1.4; c.lineCap = "round";
        c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(tx, ty); c.stroke();
        c.globalAlpha = fade; c.fillStyle = LAMP;
        c.beginPath(); c.arc(m.x, m.y, 1.6, 0, 6.2832); c.fill(); c.globalAlpha = 1;
      }
    }
    function loopSky(t) { drawSky(t); drawMeteors(t); skyRaf = requestAnimationFrame(loopSky); }
    function startSky() {
      cancelAnimationFrame(skyRaf); meteors = []; skyLast = 0; nextMeteor = 0;
      if (reduce.matches || document.hidden) { drawSky(0); return; }
      skyRaf = requestAnimationFrame(loopSky);
    }
    buildStars(); startSky();
    var resizeT;
    window.addEventListener("resize", function () { clearTimeout(resizeT); resizeT = setTimeout(function () { buildStars(); startSky(); }, 150); });
    document.addEventListener("visibilitychange", startSky);
    reduce.addEventListener && reduce.addEventListener("change", startSky);
  }

  /* Hero moon: the lit part sweeps through one lunation every 24 s. Same geometry as the phase strip. */
  var heroLit = document.getElementById("heroLit");
  if (heroLit) {
    var R = 44, C = 50;
    function litPath(p) {
      p = ((p % 1) + 1) % 1;
      if (p < 0.004 || p > 0.996) return "";
      var rx = Math.abs(Math.cos(2 * Math.PI * p)) * R;
      var waxing = p < 0.5, gibbous = (1 - Math.cos(2 * Math.PI * p)) / 2 > 0.5;
      var s1 = waxing ? 1 : 0, s2 = waxing ? (gibbous ? 1 : 0) : (gibbous ? 0 : 1);
      return "M" + C + " " + (C - R) + "A" + R + " " + R + " 0 0 " + s1 + " " + C + " " + (C + R) +
        "A" + rx.toFixed(2) + " " + R + " 0 0 " + s2 + " " + C + " " + (C - R) + "Z";
    }
    var heroRaf = 0, heroOn = false, prev = 0, phase = 0.18;
    function loopHero(t) {
      if (prev) phase += Math.min(50, t - prev) / 24000;
      prev = t;
      heroLit.setAttribute("d", litPath(phase));
      heroRaf = requestAnimationFrame(loopHero);
    }
    function syncHero() {
      cancelAnimationFrame(heroRaf); prev = 0;
      if (heroOn && !reduce.matches && !document.hidden) { heroRaf = requestAnimationFrame(loopHero); }
      else if (reduce.matches) heroLit.setAttribute("d", litPath(0.18));
    }
    onScreen(heroLit.ownerSVGElement, function (v) { heroOn = v; syncHero(); });
    document.addEventListener("visibilitychange", syncHero);
    reduce.addEventListener && reduce.addEventListener("change", syncHero);
  }

  /* Lanterns: small warm lights rising slowly from the lake, each in a mood-vial colour. */
  var lakeCanvas = document.querySelector(".lake canvas");
  if (lakeCanvas) {
    var moods = ["--mood-0", "--mood-1", "--mood-2", "--mood-3", "--mood-4"].map(function (n) { return token(n, GOLD); });
    var lamps = [], lake, lakeRaf = 0, lakeOn = false, last = 0;
    function spawn(initial) {
      return {
        x: Math.random() * lake.w,
        y: initial ? lake.h * (0.35 + Math.random() * 0.65) : lake.h + 10,
        v: 6 + Math.random() * 12, drift: Math.random() * 6.28,
        r: 1.6 + Math.random() * 2.2, col: moods[(Math.random() * 5) | 0], life: 0.6 + Math.random() * 0.4
      };
    }
    function buildLake() {
      lake = fitCanvas(lakeCanvas);
      lamps = [];
      var n = Math.round(Math.min(46, lake.w / 26));
      for (var i = 0; i < n; i++) lamps.push(spawn(true));
    }
    function drawLake(dt) {
      var c = lake.ctx;
      c.clearRect(0, 0, lake.w, lake.h);
      for (var i = 0; i < lamps.length; i++) {
        var l = lamps[i];
        l.y -= l.v * dt; l.drift += dt * 0.6; l.x += Math.sin(l.drift) * 0.15;
        if (l.y < -10) lamps[i] = l = spawn(false);
        var fade = Math.min(1, l.y / (lake.h * 0.45)) * l.life;
        var g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * 6);
        g.addColorStop(0, l.col); g.addColorStop(1, "rgba(0,0,0,0)");
        c.globalAlpha = 0.5 * fade; c.fillStyle = g;
        c.beginPath(); c.arc(l.x, l.y, l.r * 6, 0, 6.2832); c.fill();
        c.globalAlpha = 0.95 * fade; c.fillStyle = LAMP;
        c.beginPath(); c.arc(l.x, l.y, l.r * 0.55, 0, 6.2832); c.fill();
      }
      c.globalAlpha = 1;
    }
    function loopLake(t) {
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      drawLake(dt); lakeRaf = requestAnimationFrame(loopLake);
    }
    function syncLake() {
      cancelAnimationFrame(lakeRaf); last = 0;
      if (reduce.matches) { drawLake(0); return; }
      if (lakeOn && !document.hidden) lakeRaf = requestAnimationFrame(loopLake);
    }
    buildLake();
    onScreen(lakeCanvas.parentNode, function (v) { lakeOn = v; syncLake(); });
    document.addEventListener("visibilitychange", syncLake);
    reduce.addEventListener && reduce.addEventListener("change", syncLake);
    window.addEventListener("resize", function () { buildLake(); syncLake(); });
  }

  /* Phase strip: moons light up in order, then a soft glow walks through the cycle while it is on screen. */
  var phaseRow = document.querySelector(".phase-row");
  if (phaseRow) {
    var phaseItems = phaseRow.querySelectorAll("li"), nowIdx = -1, phaseTimer = 0, phaseOn = false;
    phaseItems.forEach(function (li, i) { li.style.setProperty("--i", i); });
    function stepPhase() {
      if (nowIdx >= 0) phaseItems[nowIdx].classList.remove("now");
      nowIdx = (nowIdx + 1) % phaseItems.length;
      phaseItems[nowIdx].classList.add("now");
    }
    function syncPhases() {
      clearInterval(phaseTimer);
      if (reduce.matches) { phaseRow.classList.add("in"); if (nowIdx >= 0) phaseItems[nowIdx].classList.remove("now"); nowIdx = -1; return; }
      if (phaseOn && !document.hidden) {
        phaseRow.classList.add("in");
        phaseTimer = setInterval(stepPhase, 1600);
      }
    }
    onScreen(phaseRow, function (v) { phaseOn = v; syncPhases(); });
    document.addEventListener("visibilitychange", syncPhases);
    reduce.addEventListener && reduce.addEventListener("change", syncPhases);
  }

  /* Ritual card II: the journal line types itself, a few sample lines in turn. The first line stays in the HTML. */
  var line = document.querySelector(".lantern-line[data-lines]");
  if (line) {
    var lines = line.getAttribute("data-lines").split("|"), caret = line.querySelector(".caret");
    var text = document.createTextNode(lines[0]);
    while (line.firstChild && line.firstChild !== caret) line.removeChild(line.firstChild);
    line.insertBefore(text, caret);
    var li = 0, pos = lines[0].length, deleting = false, typeT = 0, lineOn = false;
    function tick() {
      var cur = lines[li], wait = 70;
      if (!deleting) {
        if (pos < cur.length) { pos++; wait = 55 + Math.random() * 70; }
        else { deleting = true; wait = 2600; }
      } else if (pos > 0) { pos--; wait = 28; }
      else { deleting = false; li = (li + 1) % lines.length; cur = lines[li]; wait = 500; }
      text.nodeValue = lines[li].slice(0, pos);
      typeT = setTimeout(tick, wait);
    }
    function syncLine() {
      clearTimeout(typeT);
      if (reduce.matches) { li = 0; pos = lines[0].length; deleting = false; text.nodeValue = lines[0]; return; }
      if (lineOn && !document.hidden) typeT = setTimeout(tick, 1200);
    }
    onScreen(line, function (v) { lineOn = v; syncLine(); });
    document.addEventListener("visibilitychange", syncLine);
    reduce.addEventListener && reduce.addEventListener("change", syncLine);
  }

  /* Hero: the moon leans toward the pointer; the art drifts up a little slower than the page scrolls. */
  var hero = document.querySelector(".hero"), heroArt = document.querySelector(".hero .art"), heroMoon = document.querySelector(".hero-moon");
  if (hero && heroArt && heroMoon) {
    var fine = window.matchMedia("(pointer: fine)");
    hero.addEventListener("pointermove", function (e) {
      if (reduce.matches || !fine.matches) return;
      var r = hero.getBoundingClientRect();
      var dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
      heroMoon.style.translate = (dx * 18).toFixed(1) + "px " + (dy * 12).toFixed(1) + "px";
    });
    hero.addEventListener("pointerleave", function () { heroMoon.style.translate = ""; });
    var scrollRaf = 0;
    window.addEventListener("scroll", function () {
      if (reduce.matches || scrollRaf) return;
      scrollRaf = requestAnimationFrame(function () {
        scrollRaf = 0;
        var y = window.scrollY;
        heroArt.style.translate = y < window.innerHeight * 1.2 ? "0 " + (y * 0.12).toFixed(1) + "px" : heroArt.style.translate;
      });
    }, { passive: true });
  }

  /* Seals: index for the staggered entrance. */
  document.querySelectorAll(".seals li").forEach(function (el, i) { el.style.setProperty("--i", i % 4); });

  /* Reveal on scroll. Siblings that arrive together come in one after another. */
  var reveals = document.querySelectorAll(".reveal");
  function reveal(el, n) {
    if (n) {
      el.style.transitionDelay = Math.min(n, 5) * 110 + "ms";
      setTimeout(function () { el.style.transitionDelay = ""; }, 1700);
    }
    el.classList.add("in");
  }
  if ("IntersectionObserver" in window && !reduce.matches) {
    var io = new IntersectionObserver(function (entries) {
      var parents = [], counts = [];
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var k = parents.indexOf(e.target.parentNode);
        if (k < 0) { k = parents.push(e.target.parentNode) - 1; counts[k] = 0; }
        reveal(e.target, counts[k]++);
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
    reduce.addEventListener && reduce.addEventListener("change", function () { if (reduce.matches) reveals.forEach(function (el) { el.classList.add("in"); }); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }
})();
