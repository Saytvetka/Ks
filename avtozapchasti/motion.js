/* Анимации макета магазина автозапчастей: появление блоков и плиток, меню, переходы между страницами,
   поршни, связанные с прокруткой. Без скрипта вся страница видна сразу, поршни стоят. */
(function () {
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function loaded() { root.classList.remove('mo-loading'); root.classList.add('mo-loaded'); }
  if (document.readyState === 'complete') loaded(); else window.addEventListener('load', loaded);

  /* Появление блоков и плиток: один раз, без повтора при обратной прокрутке */
  var blocks = document.querySelectorAll('.mo-reveal, .mo-tiles');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('mo-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    blocks.forEach(function (b) { io.observe(b); });
  } else {
    blocks.forEach(function (b) { b.classList.add('mo-in'); });
  }

  /* Переходы между страницами: View Transitions, иначе затухание 250 мс */
  if (!('onpagereveal' in window)) {
    root.classList.add('mo-no-vt');
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || reduced.matches || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var href = a.getAttribute('href');
      if (a.target || !/^[a-z0-9_-]+\.html(#[a-z0-9_-]+)?$/i.test(href)) return;
      e.preventDefault();
      root.classList.add('mo-leaving');
      setTimeout(function () { location.href = href; }, 250);
    });
    window.addEventListener('pageshow', function () { root.classList.remove('mo-leaving'); });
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

  /* Поршни. p — доля пути от верха страницы до блока «Категории» (0…1).
     Коленвал делает два оборота за этот путь; второй поршень в противофазе.
     Положение считается по схеме кривошипа: радиус R, шатун L. Нет прокрутки — нет движения. */
  var engine = document.querySelector('.mo-engine');
  var target = engine && document.getElementById(engine.getAttribute('data-until'));
  if (engine && target) {
    var R = +engine.getAttribute('data-r'), L = +engine.getAttribute('data-l'), CY = +engine.getAttribute('data-cy');
    var parts = [].map.call(engine.querySelectorAll('[data-cyl]'), function (g) {
      return { cx: +g.getAttribute('data-cx'), phase: +g.getAttribute('data-cyl') * Math.PI,
        pst: g.querySelector('.pst'), rod: g.querySelector('.rod'), pin: g.querySelector('.crank-pin') };
    });
    var place = function (a) {
      parts.forEach(function (c) {
        var t = a + c.phase, sx = R * Math.sin(t), sy = -R * Math.cos(t);
        var pinY = CY + sy - Math.sqrt(L * L - sx * sx);
        c.pst.setAttribute('transform', 'translate(0 ' + pinY.toFixed(2) + ')');
        c.rod.setAttribute('x2', (c.cx + sx).toFixed(2)); c.rod.setAttribute('y2', (CY + sy).toFixed(2));
        c.rod.setAttribute('y1', pinY.toFixed(2));
        c.pin.setAttribute('cx', (c.cx + sx).toFixed(2)); c.pin.setAttribute('cy', (CY + sy).toFixed(2));
      });
    };
    var ticking = false;
    var frame = function () {
      ticking = false;
      if (reduced.matches) { place(0); return; }
      var end = target.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.25;
      var p = end > 0 ? Math.min(1, Math.max(0, window.scrollY / end)) : 1;
      place(p * 4 * Math.PI);
    };
    var ask = function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    if (reduced.addEventListener) reduced.addEventListener('change', ask);
    frame();
  }
})();
