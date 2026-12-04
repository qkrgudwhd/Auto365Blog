/* ══════════════════════════════════════════════════════════════════
   fx.js — 모든 쪽 공통 효과 (2026-12-04 별님)
   별님: 「색상을 1600만 컬러, 트루 컬러 24비트로 … 모든 클릭이나 모든 페이지 전환할 때
          풍선이나 폭죽이 터지는 것 … 마우스 커서도 조금 컸으면」

   · 색: 빨강·초록·파랑을 각각 256단계 → 256×256×256 = 16,777,216 색(24비트 트루 컬러)
   · 누를 때마다: 혜성 + 폭죽 + 별빛, 가끔 풍선
   · 쪽에 들어올 때(페이지 전환): 폭죽 셋 + 풍선 떼
   · 다른 쪽으로 가는 연결을 누르면: 그 자리에서 크게 터진 뒤 0.38초 뒤에 넘어간다
   · 큰 커서: 무지개 화살표 + 따라오는 빛 고리(누를 수 있는 곳 위에서는 커진다)
   🔴 움직임이 불편한 분(prefers-reduced-motion)께는 전부 끈다 — 멀미를 느끼는 분이 계신다
   🔴 손가락(터치) 화면에서는 커서를 바꾸지 않는다(커서가 없으니)
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.PHJFX) return;

  var OFF = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var FINE = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);

  /* ── 24비트 트루 컬러 — 1677만 색 중에서 ──────────────────────
     HSL 로 고르면 색이 몰린다. 빨강·초록·파랑을 0~255 에서 그대로 뽑고,
     너무 어둡거나(밝은 바탕에서 안 보임) 너무 탁한 색(회색)만 다시 뽑는다. */
  function rgb24() {
    var r, g, b, mx, mn;
    do {
      r = (Math.random() * 256) | 0;
      g = (Math.random() * 256) | 0;
      b = (Math.random() * 256) | 0;
      mx = Math.max(r, g, b); mn = Math.min(r, g, b);
    } while (mx < 160 || mx - mn < 90);        // 밝기 · 채도 하한 — 흰 바탕에서도 또렷하게
    return [r, g, b];
  }
  function css(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }
  function hex(c) { return '#' + ((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1); }
  function color24(a) { return css(rgb24(), a); }
  function mix(c, k) {                          // k>0 밝게(흰색 쪽), k<0 어둡게
    return k >= 0
      ? [c[0] + (255 - c[0]) * k | 0, c[1] + (255 - c[1]) * k | 0, c[2] + (255 - c[2]) * k | 0]
      : [c[0] * (1 + k) | 0, c[1] * (1 + k) | 0, c[2] * (1 + k) | 0];
  }

  /* ── 그림판 하나 · 필요할 때만 그린다 ───────────────────────── */
  var cv = null, cx = null, parts = [], running = false, W = 0, H = 0;
  function resize() {
    if (!cv) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function ensure() {
    if (cv) return true;
    if (!document.body) return false;
    cv = document.createElement('canvas');
    cv.id = 'fxcanvas';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000';
    document.body.appendChild(cv);
    cx = cv.getContext('2d');
    resize();
    addEventListener('resize', resize, { passive: true });
    return true;
  }
  function loop() {
    cx.clearRect(0, 0, W, H);
    if (!parts.length) { running = false; return; }
    var keep = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.step(p) !== false) {
        p.draw(p); keep.push(p);
      }
    }
    cx.globalAlpha = 1;
    parts = keep.length > 1800 ? keep.slice(-1800) : keep;     // 휴대폰이 버벅이지 않게
    requestAnimationFrame(loop);
  }
  function add(p) {
    if (OFF || !ensure()) return;
    parts.push(p);
    if (!running) { running = true; requestAnimationFrame(loop); }
  }

  /* 네 갈래 반짝이 별 */
  function star(x, y, r, c, a) {
    cx.save(); cx.globalAlpha = a; cx.fillStyle = c; cx.translate(x, y);
    cx.beginPath();
    for (var k = 0; k < 8; k++) {
      var rr = k % 2 ? r * 0.28 : r, ang = k * Math.PI / 4;
      cx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    cx.closePath(); cx.fill(); cx.restore();
  }

  /* ── 폭죽: 한가운데 번쩍 + 꼬리 끄는 불꽃 + 반짝이 ─────────── */
  function firework(x, y, n) {
    n = n || 60;
    var base = rgb24(), alt = rgb24();
    // 번쩍
    add({ x: x, y: y, t: 0, life: 14, c: base,
      step: function (p) { return ++p.t < p.life; },
      draw: function (p) {
        var a = 1 - p.t / p.life, r = 10 + p.t * 4.5;
        var g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, 'rgba(255,255,255,' + a + ')');
        g.addColorStop(.3, css(p.c, a * .8));
        g.addColorStop(1, css(p.c, 0));
        cx.globalAlpha = 1; cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.fill();
      } });
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2, sp = 1.8 + Math.random() * 5.2;
      var c = Math.random() < .55 ? base : (Math.random() < .6 ? alt : rgb24());
      add({
        x: x, y: y, px: x, py: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        life: 55 + Math.random() * 40, t: 0, c: c, hi: mix(c, .55), s: 1.4 + Math.random() * 2.2,
        tw: Math.random() < .35,
        step: function (p) {
          p.t++; p.px = p.x; p.py = p.y;
          p.vx *= .965; p.vy = p.vy * .965 + .055; p.x += p.vx; p.y += p.vy;
          return p.t < p.life;
        },
        draw: function (p) {
          var a = 1 - p.t / p.life;
          if (p.tw && p.t % 8 < 4) a *= .35;                  // 깜박이는 불꽃
          cx.globalAlpha = a;
          cx.strokeStyle = css(p.c); cx.lineWidth = p.s * 1.2;
          cx.beginPath(); cx.moveTo(p.px - p.vx * 2.2, p.py - p.vy * 2.2); cx.lineTo(p.x, p.y); cx.stroke();
          if (p.t % 7 < 2) star(p.x, p.y, p.s * 2.6, css(p.hi), a);
          else { cx.fillStyle = css(p.c); cx.beginPath(); cx.arc(p.x, p.y, p.s * 1.1, 0, 7); cx.fill(); }
        }
      });
    }
  }

  /* ── 풍선: 위아래 빛이 도는 입체 풍선 · 끈이 흔들린다 ─────── */
  function balloon(x) {
    var r = 15 + Math.random() * 15, c = rgb24();
    add({
      solid: true,
      x: x == null ? Math.random() * (W || innerWidth) : x, y: (H || innerHeight) + r * 2,
      r: r, c: c, lt: mix(c, .6), dk: mix(c, -.35),
      vy: -(1.7 + Math.random() * 1.8), sway: Math.random() * 6.28, t: 0, rot: 0,
      step: function (p) {
        p.t++; p.y += p.vy; p.x += Math.sin(p.sway + p.t / 22) * .7;
        p.rot = Math.sin(p.sway + p.t / 22) * .12;
        return p.y > -p.r * 4;
      },
      draw: function (p) {
        cx.globalAlpha = .95;
        cx.strokeStyle = 'rgba(90,90,110,.5)'; cx.lineWidth = 1;
        cx.beginPath(); cx.moveTo(p.x, p.y + p.r * 1.15);
        cx.quadraticCurveTo(p.x + Math.sin(p.t / 9) * 7, p.y + p.r * 2, p.x, p.y + p.r * 2.9); cx.stroke();
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot);
        var g = cx.createRadialGradient(-p.r * .35, -p.r * .45, p.r * .1, 0, 0, p.r * 1.15);
        g.addColorStop(0, css(p.lt)); g.addColorStop(.55, css(p.c)); g.addColorStop(1, css(p.dk));
        cx.fillStyle = g;
        cx.beginPath(); cx.ellipse(0, 0, p.r * .86, p.r * 1.1, 0, 0, 7); cx.fill();
        cx.fillStyle = css(p.dk);
        cx.beginPath(); cx.moveTo(-4, p.r * 1.14); cx.lineTo(4, p.r * 1.14); cx.lineTo(0, p.r * 1.02); cx.fill();
        cx.fillStyle = 'rgba(255,255,255,.6)';
        cx.beginPath(); cx.ellipse(-p.r * .32, -p.r * .45, p.r * .16, p.r * .3, -.5, 0, 7); cx.fill();
        cx.restore();
      }
    });
  }

  /* ── 반짝이 별빛 ─────────────────────────────────────────── */
  function sparkle(x, y, spread) {
    spread = spread || 14;
    var c = rgb24();
    add({
      x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread, t: 0,
      life: 30 + Math.random() * 22, r: 2.5 + Math.random() * 4.5, c: css(c),
      ph: Math.random() * 6.28, vx: (Math.random() - .5) * .8, vy: .2 + Math.random() * .5,
      step: function (p) { p.t++; p.x += p.vx; p.y += p.vy; return p.t < p.life; },
      draw: function (p) {
        var tw = .55 + .45 * Math.sin(p.ph + p.t / 2.2);
        star(p.x, p.y, p.r * tw, p.c, (1 - p.t / p.life) * tw);
      }
    });
  }

  /* ── 혜성: 무지개 꼬리 ───────────────────────────────────── */
  function comet(x, y) {
    var ang = -Math.PI / 4 - Math.random() * Math.PI / 6 + (Math.random() < .5 ? 0 : -Math.PI / 2);
    var sp = 7 + Math.random() * 3, c = rgb24(), c2 = rgb24();
    add({
      x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, t: 0, life: 40, c: c, c2: c2, trail: [],
      step: function (p) {
        p.t++; p.x += p.vx; p.y += p.vy; p.vx *= .985; p.vy *= .985;
        p.trail.push([p.x, p.y]); if (p.trail.length > 20) p.trail.shift();
        if (p.t % 2 === 0) sparkle(p.x - p.vx * 2, p.y - p.vy * 2);
        return p.t < p.life;
      },
      draw: function (p) {
        var a = 1 - p.t / p.life, n = p.trail.length;
        for (var i = 1; i < n; i++) {
          var k = i / n;
          var cc = [p.c2[0] + (p.c[0] - p.c2[0]) * k | 0, p.c2[1] + (p.c[1] - p.c2[1]) * k | 0,
                    p.c2[2] + (p.c[2] - p.c2[2]) * k | 0];
          cx.strokeStyle = css(cc); cx.globalAlpha = a * k; cx.lineWidth = 1 + i / 3.2;
          cx.beginPath(); cx.moveTo(p.trail[i - 1][0], p.trail[i - 1][1]); cx.lineTo(p.trail[i][0], p.trail[i][1]); cx.stroke();
        }
        cx.globalAlpha = a;
        var g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 14);
        g.addColorStop(0, '#fff'); g.addColorStop(.35, css(p.c)); g.addColorStop(1, css(p.c, 0));
        cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, 14, 0, 7); cx.fill();
      }
    });
  }

  /* ── 묶음 ────────────────────────────────────────────────── */
  function clickBurst(x, y) {
    comet(x, y);
    firework(x, y, 34);
    for (var i = 0; i < 8; i++) sparkle(x, y, 22);
    if (Math.random() < .45) balloon(x + (Math.random() - .5) * 120);
  }
  function celebrate(big) {
    var w = W || innerWidth, h = H || innerHeight;
    var shots = big ? 5 : 3, bl = big ? 16 : 9;
    for (var i = 0; i < shots; i++) (function (k) {
      setTimeout(function () {
        firework(w * (.12 + Math.random() * .76), h * (.16 + Math.random() * .36), big ? 80 : 55);
      }, k * 240);
    })(i);
    for (var j = 0; j < bl; j++) setTimeout(balloon, j * 85);
  }

  /* ── 누를 때마다 ─────────────────────────────────────────── */
  document.addEventListener('pointerdown', function (e) {
    if (OFF || e.button > 0) return;
    clickBurst(e.clientX, e.clientY);
  }, { passive: true, capture: true });

  /* ── 다른 쪽으로 넘어갈 때: 터뜨리고 잠깐 뒤에 이동 ───────── */
  function isPageLink(a, e) {
    if (!a || e.defaultPrevented || e.button !== 0) return false;
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return false;
    if (a.target && a.target !== '_self') return false;
    if (a.hasAttribute('download')) return false;
    var href = a.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || /^(javascript|mailto|tel|sms|data|blob):/i.test(href)) return false;
    var u;
    try { u = new URL(a.href, location.href); } catch (x) { return false; }
    if (u.origin !== location.origin) return false;               // 바깥 사이트는 그대로
    if (u.pathname === location.pathname && u.search === location.search) return false;  // 같은 쪽 안 이동
    return /(\.html?|\/)$/i.test(u.pathname);                      // 쪽(html)만 — 파일 내려받기는 그대로
  }
  document.addEventListener('click', function (e) {
    if (OFF) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!isPageLink(a, e)) return;
    e.preventDefault();
    var go = a.href;
    firework(e.clientX, e.clientY, 90);
    for (var i = 0; i < 6; i++) balloon(e.clientX + (Math.random() - .5) * 260);
    try { sessionStorage.setItem('phjfx-arrive', '1'); } catch (x) { }
    setTimeout(function () { location.href = go; }, 380);
  });

  /* ── 쪽에 들어왔을 때 ────────────────────────────────────── */
  function arrive(big) { if (!OFF) setTimeout(function () { celebrate(big); }, 120); }
  addEventListener('load', function () {
    var fromLink = false;
    try { fromLink = sessionStorage.getItem('phjfx-arrive') === '1'; sessionStorage.removeItem('phjfx-arrive'); } catch (x) { }
    arrive(fromLink);
  });
  addEventListener('pageshow', function (e) { if (e.persisted) arrive(true); });   // 뒤로 가기로 돌아왔을 때

  /* ── 읽은 만큼 차는 무지개 줄 (쪽에 이미 있으면 그대로 둔다) ── */
  function progressBar() {
    if (OFF || document.querySelector('.prog,.phj-prog')) return;
    var bar = document.createElement('div');
    bar.className = 'phj-prog';
    document.body.appendChild(bar);
    var tick = false;
    function draw() {
      tick = false;
      var h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')';
    }
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(draw); } }, { passive: true });
    draw();
  }

  /* ── 큰 커서 ─────────────────────────────────────────────── */
  function svgCursor(stops, size) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 48 48">'
      + '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
      + stops.map(function (c, i) { return '<stop offset="' + (i / (stops.length - 1)) + '" stop-color="' + c + '"/>'; }).join('')
      + '</linearGradient></defs>'
      + '<path d="M7 5 L7 39 L15.5 31 L21.5 44 L28 41 L22 28.5 L34 28.5 Z" transform="translate(2.2 2.2)" fill="rgba(20,10,50,.38)"/>'
      + '<path d="M7 5 L7 39 L15.5 31 L21.5 44 L28 41 L22 28.5 L34 28.5 Z" fill="url(#g)" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>'
      + '</svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")';
  }
  function bigCursor() {
    if (!FINE) return;
    var arrow = svgCursor(['#8b5cf6', '#3b82f6', '#ec4899'], 44);
    var hand = svgCursor(['#f59e0b', '#ef4444', '#d946ef'], 48);
    var st = document.createElement('style');
    st.id = 'phjfx-cursor';
    st.textContent =
      'html,body{cursor:' + arrow + ' 8 6,auto}' +
      'a,button,summary,label,select,[role=button],[onclick],.btn,.cta,.dl,.ch,.book,' +
      'input[type=button],input[type=submit],input[type=checkbox],input[type=radio]{cursor:' + hand + ' 8 6,pointer !important}' +
      'input[type=text],input[type=email],input[type=tel],input[type=number],input[type=search],input:not([type]),textarea{cursor:text}';
    document.head.appendChild(st);
    if (OFF) return;

    // 따라오는 빛 고리 — 색이 1677만 색 안에서 끝없이 돈다
    var ring = document.createElement('div');
    ring.className = 'phj-ring';
    ring.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ring);
    var mx = -100, my = -100, rx = -100, ry = -100, over = false, down = false, seen = false, lastSp = 0;
    addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      if (!seen) { seen = true; rx = mx; ry = my; ring.classList.add('on'); }
      var t = e.target;
      over = !!(t && t.closest && t.closest('a,button,summary,label,select,[role=button],.btn,.cta,.book,input,textarea'));
      var now = performance.now();
      if (now - lastSp > 55) { lastSp = now; sparkle(mx + 10, my + 14, 8); }   // 움직이면 별가루가 남는다
    }, { passive: true });
    document.addEventListener('pointerleave', function () { ring.classList.remove('on'); seen = false; });
    addEventListener('pointerdown', function () { down = true; }, { passive: true });
    addEventListener('pointerup', function () { down = false; }, { passive: true });
    (function follow() {
      rx += (mx - rx) * .22; ry += (my - ry) * .22;
      var sc = down ? .7 : (over ? 1.7 : 1);
      ring.style.transform = 'translate(' + (rx - 22) + 'px,' + (ry - 22) + 'px) scale(' + sc + ')';
      requestAnimationFrame(follow);
    })();
  }

  function boot() { progressBar(); bigCursor(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.PHJFX = {
    off: OFF, rgb24: rgb24, color24: color24, hex: hex,
    firework: firework, balloon: balloon, sparkle: sparkle, comet: comet,
    clickBurst: clickBurst, celebrate: celebrate
  };
})();
