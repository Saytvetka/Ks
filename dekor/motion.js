/* Движение макета: появление блоков, плитки проектов, светильник, меню на телефоне.
   Класс .js на <html> ставит строка в <head>; без скрипта вся страница видна сразу. */
(function () {
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var hasIO = 'IntersectionObserver' in window;

  function once(selector, cls, options) {
    var els = document.querySelectorAll(selector);
    if (!hasIO) { els.forEach(function (el) { el.classList.add(cls); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add(cls); io.unobserve(e.target); }
      });
    }, options);
    els.forEach(function (el) { io.observe(el); });
  }

  /* Появление блоков и раскрытие плиток: один раз, без повтора при обратной прокрутке */
  once('.mo-reveal', 'mo-in', { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  once('.mo-tiles', 'mo-open', { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });

  /* Светильник: угол зависит от того, сколько осталось прокрутить до блока «Консультация».
     p = 0 вверху страницы, p = 1, когда верх блока дошёл до 35 % высоты экрана.
     Амплитуда затухает к p = 1: светильник успокаивается и загорается ярче. */
  var lamps = document.querySelectorAll('.mo-lamp');
  var target = document.querySelector('[data-lamp-target]');
  function clamp(v) { return Math.min(1, Math.max(0, v)); }
  var ticking = false;
  function frame() {
    ticking = false;
    if (reduced.matches || !target) {
      lamps.forEach(function (l) { l.style.removeProperty('--lamp-a'); l.style.removeProperty('--lamp-glow'); });
      return;
    }
    var vh = window.innerHeight;
    var stop = target.getBoundingClientRect().top + window.scrollY - vh * 0.35;
    var p = stop > 1 ? clamp(window.scrollY / stop) : 1;
    var angle = 12 * Math.sin(p * Math.PI * 3) * Math.pow(1 - p, 0.7);
    lamps.forEach(function (l) {
      l.style.setProperty('--lamp-a', angle.toFixed(2) + 'deg');
      l.style.setProperty('--lamp-glow', (0.3 + 0.7 * p).toFixed(3));
    });
  }
  if (lamps.length) {
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
    window.addEventListener('resize', frame);
    if (reduced.addEventListener) reduced.addEventListener('change', frame);
    frame();
  }

  /* Меню на телефоне: крестик, Esc, затемнение, ссылка */
  var menu = document.querySelector('.mo-menu');
  var opener = document.querySelector('[data-menu-open]');
  if (menu && opener) {
    var panel = menu.querySelector('.mo-menu-panel');
    var open = function () {
      menu.classList.add('is-open'); menu.removeAttribute('inert'); menu.setAttribute('aria-hidden', 'false');
      opener.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden';
      var first = panel.querySelector('button, a'); if (first) first.focus();
    };
    var close = function () {
      if (!menu.classList.contains('is-open')) return;
      menu.classList.remove('is-open'); menu.setAttribute('inert', ''); menu.setAttribute('aria-hidden', 'true');
      opener.setAttribute('aria-expanded', 'false'); document.body.style.overflow = '';
      opener.focus();
    };
    opener.addEventListener('click', open);
    menu.querySelector('.mo-menu-shade').addEventListener('click', close);
    menu.querySelectorAll('[data-menu-close], a').forEach(function (el) { el.addEventListener('click', close); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    window.addEventListener('pageshow', function () { menu.classList.remove('is-open'); document.body.style.overflow = ''; });
  }
})();
