/* 3D-часы: поворот мышью или пальцем, возврат в исходный ракурс, стрелки по времени устройства. */
(function () {
  'use strict';
  var stage = document.querySelector('[data-watch]');
  if (!stage) return;
  var watch = stage.querySelector('.watch');
  var hands = { h: stage.querySelector('.hand.h'), m: stage.querySelector('.hand.m'), s: stage.querySelector('.hand.s') };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Стрелки. Углы растут без сброса, чтобы секундная не крутилась назад на 12.
  var timer = null;
  function setHands(animate) {
    var now = new Date();
    var sec = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 1000);
    hands.s.classList.toggle('tick', animate && !reduce.matches);
    hands.s.style.setProperty('--a', (sec * 6) + 'deg');
    hands.m.style.setProperty('--a', (sec * 0.1) + 'deg');
    hands.h.style.setProperty('--a', (sec / 120) + 'deg');
  }
  function loop() {
    setHands(true);
    timer = setTimeout(loop, 1000 - (Date.now() % 1000) + 5);
  }
  function start() { if (timer === null) { setHands(false); timer = setTimeout(loop, 1000 - (Date.now() % 1000) + 5); } }
  function stop() { clearTimeout(timer); timer = null; }
  var visible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible && !document.hidden) start(); else stop(); }).observe(stage);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (visible) start(); });
  start();

  // Поворот.
  var REST = { x: 8, y: -26 };
  var cur = { x: REST.x, y: REST.y };
  var drag = null, raf = 0;
  function apply() { watch.style.transform = 'rotateX(' + cur.x.toFixed(2) + 'deg) rotateY(' + cur.y.toFixed(2) + 'deg)'; }
  function settle() {
    cur.x += (REST.x - cur.x) * 0.12;
    cur.y += (REST.y - cur.y) * 0.12;
    if (Math.abs(REST.x - cur.x) < 0.05 && Math.abs(REST.y - cur.y) < 0.05) { cur.x = REST.x; cur.y = REST.y; apply(); raf = 0; return; }
    apply();
    raf = requestAnimationFrame(settle);
  }
  function release() { if (!raf) raf = requestAnimationFrame(settle); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  stage.addEventListener('pointerdown', function (e) {
    if (reduce.matches) return;
    cancelAnimationFrame(raf); raf = 0;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: cur.x, cy: cur.y };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    cur.y = clamp(drag.cy + (e.clientX - drag.x) * 0.5, -170, 170);
    cur.x = clamp(drag.cx - (e.clientY - drag.y) * 0.5, -70, 70);
    apply();
  });
  function end(e) { if (drag && e.pointerId === drag.id) { drag = null; release(); } }
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('lostpointercapture', end);

  // Клавиатура: стрелки слегка поворачивают, часы возвращаются сами.
  stage.addEventListener('keydown', function (e) {
    if (reduce.matches) return;
    var step = { ArrowLeft: [0, -25], ArrowRight: [0, 25], ArrowUp: [20, 0], ArrowDown: [-20, 0] }[e.key];
    if (!step) return;
    e.preventDefault();
    cancelAnimationFrame(raf); raf = 0;
    cur.x = clamp(cur.x + step[0], -70, 70); cur.y = clamp(cur.y + step[1], -170, 170);
    apply();
    setTimeout(release, 350);
  });
})();
