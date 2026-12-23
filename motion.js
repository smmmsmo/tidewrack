// The movement on this page. Visitors who ask their device for less motion get a still page.
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function loop(fn) { // fn(seconds since start, seconds since last frame)
    if (still) { fn(0, 0); return; }
    var start = performance.now(), last = start;
    requestAnimationFrame(function f(now) {
      fn(Math.max(0, now - start) / 1000, Math.min(.05, Math.max(0, now - last) / 1000)); last = now; requestAnimationFrame(f);
    });
  }
  function fit(c) { // sharp canvas at any screen density
    var x = c.getContext('2d'), o = { x: x, w: 0, h: 0 };
    function size() {
      var d = Math.min(devicePixelRatio || 1, 2);
      o.w = c.clientWidth; o.h = c.clientHeight; c.width = o.w * d; c.height = o.h * d; x.setTransform(d, 0, 0, d, 0, 0);
      if (o.redraw) o.redraw();
    }
    addEventListener('resize', size); size(); return o;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var mouse = { x: -999, y: -999 };
  addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });
  // A shoal that keeps away from your pointer, jellyfish further down, and bubbles where you click.
  var main = $('main'), c = document.createElement('canvas'); c.className = 'water'; c.setAttribute('aria-hidden', 'true'); main.prepend(c);
  var o = fit(c), fish = [], jelly = [], bubbles = [], lastScroll = scrollY, meter = $('.depth');
  for (var i = 0; i < 46; i++) fish.push({ x: rnd(0, o.w), y: rnd(0, o.h), a: rnd(-.3, .3), v: rnd(45, 85), s: rnd(6, 13), p: rnd(0, 6), c: ['#ff8a63', '#ffd27a', '#9be4dc', '#d7f5ef'][i % 4] });
  for (i = 0; i < 4; i++) jelly.push({ x: (i + .6) / 4.4, y: rnd(0, 1), s: rnd(24, 44), p: rnd(0, 6) });
  function bubble(x, y) { bubbles.push({ x: x, y: y, r: rnd(2, 8), p: rnd(0, 6), v: rnd(50, 110) }); }
  main.addEventListener('pointerdown', function (e) { for (var k = 0; k < 12; k++) bubble(e.clientX + rnd(-18, 18), e.clientY + rnd(-18, 18)); });
  function draw(t, dt) {
    var x = o.x, top = main.getBoundingClientRect().top, d = scrollY - lastScroll; lastScroll = scrollY;
    var end = document.documentElement.scrollHeight - innerHeight, start = $('.surface').offsetHeight - innerHeight * .6;
    var deep = Math.max(0, Math.min(1, (scrollY - start) / Math.max(1, end - start)));
    meter.textContent = Math.round(deep * 400) * 10 + ' m'; meter.style.opacity = deep > 0 ? 1 : 0;
    x.clearRect(0, 0, o.w, o.h); if (top > o.h) return;
    var tx = o.w * (.5 + .42 * Math.sin(t * .13)), ty = o.h * (.5 + .32 * Math.sin(t * .21));
    fish.forEach(function (f) {
      f.y -= d * .5;
      var want = Math.atan2(ty - f.y + Math.sin(f.p) * 170, tx - f.x + Math.cos(f.p * 3) * 260), dx = f.x - mouse.x, dy = f.y - mouse.y, m = Math.hypot(dx, dy), run = 1;
      if (m < 130) { want = Math.atan2(dy, dx); run = 3.2; }
      var turn = Math.atan2(Math.sin(want - f.a), Math.cos(want - f.a)); f.a += turn * dt * (run > 1 ? 9 : 1.1);
      f.x += Math.cos(f.a) * f.v * run * dt; f.y += Math.sin(f.a) * f.v * run * dt;
      if (f.y < -60) f.y = o.h + 50; if (f.y > o.h + 60) f.y = -50;
      x.save(); x.translate(f.x, f.y); x.rotate(f.a); if (Math.cos(f.a) < 0) x.scale(1, -1); x.globalAlpha = .8 - deep * .45; x.fillStyle = f.c;
      var w = Math.sin(t * 9 * run + f.p) * f.s * .35;
      x.beginPath(); x.ellipse(0, 0, f.s, f.s * .46, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(-f.s * .8, 0); x.lineTo(-f.s * 1.6, -f.s * .5 + w); x.lineTo(-f.s * 1.6, f.s * .5 + w); x.fill();
      x.fillStyle = '#04171f'; x.beginPath(); x.arc(f.s * .55, -f.s * .1, f.s * .1, 0, 7); x.fill(); x.restore();
    });
    jelly.forEach(function (j) {
      var pulse = Math.sin(t * 1.6 + j.p), y = ((j.y * (o.h + 200) - t * 9 - scrollY * .3) % (o.h + 200) + o.h + 200) % (o.h + 200) - 100, w = j.s * (1 + pulse * .13), h = j.s * (.95 - pulse * .12), X = j.x * o.w + Math.sin(t * .4 + j.p) * 22;
      x.globalAlpha = Math.max(0, deep - .15) * .75; x.fillStyle = x.strokeStyle = '#8fe9ff'; x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(X - w, y); x.bezierCurveTo(X - w, y - h * 1.4, X + w, y - h * 1.4, X + w, y); x.quadraticCurveTo(X, y + h * .25, X - w, y); x.fill();
      for (var k = -2; k < 3; k++) { x.beginPath(); x.moveTo(X + k * w * .35, y); x.bezierCurveTo(X + k * w * .35 + Math.sin(t * 2 + k + j.p) * 9, y + j.s * .8, X + k * w * .3 - Math.sin(t * 2 + k + j.p) * 9, y + j.s * 1.4, X + k * w * .3, y + j.s * 2); x.stroke(); }
    });
    if (!still && Math.random() < dt * 3) bubble(rnd(0, o.w), o.h + 10);
    x.strokeStyle = '#e6fffb'; x.lineWidth = 1.4;
    bubbles = bubbles.filter(function (b) {
      b.y -= b.v * dt + d * .6; b.x += Math.sin(t * 3 + b.p) * .5; x.globalAlpha = .55; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 7); x.stroke(); return b.y > Math.max(-10, top);
    });
  }
  if (still) { o.redraw = function () { draw(0, 0); }; addEventListener('scroll', function () { draw(0, 0); }); }
  loop(draw);
})();
