/* 2. Бокал: уровень жидкости и наклон следуют за прокруткой до блока «Меню».
   p = 0 вверху страницы, p = 1, когда верх «Меню» дошёл до 70% высоты окна.
   Бокал выпрямляется от 14° к 0°, поверхность жидкости остаётся горизонтальной. */
(function () {
  'use strict';
  var menu = document.getElementById('menu');
  var svgs = document.querySelectorAll('.glass-svg');
  var mini = document.querySelector('.glass-mini');
  if (!menu || !svgs.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var BOTTOM = 200, TOP = 34, PIVOT_X = 70, PIVOT_Y = 212, MAX_TILT = 14;
  var parts = Array.prototype.map.call(svgs, function (s) {
    return { svg: s, tilt: s.querySelector('.g-tilt'), liquid: s.querySelector('.g-liquid') };
  });
  var queued = false;

  function draw(p) {
    var level = BOTTOM - p * (BOTTOM - TOP);
    var a = reduce.matches ? 0 : MAX_TILT * (1 - p);
    parts.forEach(function (o) {
      o.tilt.setAttribute('transform', 'rotate(' + a.toFixed(2) + ' ' + PIVOT_X + ' ' + PIVOT_Y + ')');
      // Жидкость поворачивается обратно вокруг своей поверхности, чтобы стоять ровно.
      o.liquid.setAttribute('transform', 'rotate(' + (-a).toFixed(2) + ' ' + PIVOT_X + ' ' + level.toFixed(1) + ') translate(0 ' + level.toFixed(1) + ')');
      o.svg.classList.toggle('glass-on', p > 0.08);
    });
  }

  function progress() {
    var start = 0;
    var end = menu.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.7;
    if (end <= start) return 1;
    return Math.min(1, Math.max(0, (window.scrollY - start) / (end - start)));
  }

  function update() {
    queued = false;
    var p = reduce.matches ? 0.65 : progress();
    draw(p);
    if (mini) {
      mini.classList.toggle('gone', menu.getBoundingClientRect().top < window.innerHeight * 0.7);
    }
  }
  function onScroll() { if (!queued) { queued = true; requestAnimationFrame(update); } }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  if (reduce.addEventListener) reduce.addEventListener('change', onScroll);
  update();
})();
