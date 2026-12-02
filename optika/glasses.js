/* Очки на главной: дужки складываются, пока блок «Оправы» входит в экран.
   Угол дужек — функция прогресса прокрутки; когда блок не виден, расчёт не идёт. */
(function () {
  'use strict';
  var box = document.querySelector('[data-glasses]');
  var frames = document.querySelector('[data-frames]');
  if (!box || !frames || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var left = box.querySelector('[data-temple="l"]');
  var right = box.querySelector('[data-temple="r"]');
  // Открытые дужки уходят назад (укорочены), сложенные лежат за стёклами во всю длину.
  var OPEN_A = -150, OPEN_S = 0.32;
  var queued = false;

  function ease(p) { return p * p * (3 - 2 * p); }

  function update() {
    queued = false;
    var vh = window.innerHeight;
    var top = frames.getBoundingClientRect().top;
    var glassesBottom = box.getBoundingClientRect().bottom;
    // Складывание заканчивается, пока очки ещё видны: не позже, чем их низ поднимется к 30 % экрана.
    var gap = top - glassesBottom;
    var range = Math.max(140, Math.min(vh * 0.45, vh * 0.7 - gap));
    var p = Math.min(1, Math.max(0, (vh - top) / range));
    var k = ease(p);
    var a = (OPEN_A * (1 - k)).toFixed(2);
    var s = (OPEN_S + (1 - OPEN_S) * k).toFixed(3);
    left.setAttribute('transform', 'translate(48 92) rotate(' + a + ') scale(' + s + ' 1)');
    right.setAttribute('transform', 'translate(352 92) scale(-1 1) rotate(' + a + ') scale(' + s + ' 1)');
  }
  function onScroll() { if (!queued) { queued = true; requestAnimationFrame(update); } }

  var active = false;
  new IntersectionObserver(function (entries) {
    active = entries[0].isIntersecting;
    onScroll();
  }, { rootMargin: '0px 0px 0px 0px' }).observe(frames);
  window.addEventListener('scroll', function () { if (active) onScroll(); }, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();
