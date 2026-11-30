/* Общие анимации макетов проката автомобилей: появление блоков, меню, переходы, тема,
   фирменные детали (дорожная разметка, спидометр, свет фар, ночная дорога).
   Класс .js на <html> ставит строка в <head>; без скрипта вся страница видна сразу. */
(function () {
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Линия загрузки */
  function loaded() { root.classList.remove('mo-loading'); root.classList.add('mo-loaded'); }
  if (document.readyState === 'complete') loaded(); else window.addEventListener('load', loaded);

  /* Появление блоков: один раз, без повтора при обратной прокрутке */
  var scrollTimeline = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  if (scrollTimeline) {
    root.classList.add('mo-scroll-tl');
  } else {
    var blocks = document.querySelectorAll('.mo-reveal');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('mo-in'); io.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      blocks.forEach(function (b) { io.observe(b); });
    } else {
      blocks.forEach(function (b) { b.classList.add('mo-in'); });
    }
  }

  /* Переходы между страницами: View Transitions, иначе затухание 250 мс */
  var hasVT = 'onpagereveal' in window;
  if (!hasVT) {
    root.classList.add('mo-no-vt');
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || reduced.matches || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var href = a.getAttribute('href');
      if (a.target || !/^[a-z0-9_-]+\.html$/i.test(href)) return;
      e.preventDefault();
      root.classList.add('mo-leaving');
      setTimeout(function () { location.href = href; }, 250);
    });
    window.addEventListener('pageshow', function () { root.classList.remove('mo-leaving'); });
  }

  /* Меню на телефоне */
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

  /* A. Дорожная разметка: сдвиг пунктира равен доле прокрученной страницы */
  var roads = document.querySelectorAll('.mo-road, .mo-drive');
  if (roads.length) {
    var ticking = false;
    var frame = function () {
      ticking = false;
      if (reduced.matches) { root.style.removeProperty('--mo-p'); return; }
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      root.style.setProperty('--mo-p', p.toFixed(4));
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
    window.addEventListener('resize', frame);
    if (reduced.addEventListener) reduced.addEventListener('change', frame);
    frame();
  }

  /* B. Спидометр: при появлении стрелка доходит до конца шкалы и возвращается к значению data-value.
     Шкала 0…max соответствует углу -120°…120°. Без значения стрелка остаётся на нуле. */
  var gauges = document.querySelectorAll('.mo-gauge');
  function angle(g, v) {
    var max = parseFloat(g.getAttribute('data-max')) || 1;
    var x = Math.min(max, Math.max(0, v));
    return (-120 + 240 * x / max) + 'deg';
  }
  function settle(g) {
    var v = parseFloat(g.getAttribute('data-value'));
    g.classList.remove('mo-sweep');
    g.style.setProperty('--mo-a', angle(g, isNaN(v) ? 0 : v));
  }
  if (gauges.length) {
    gauges.forEach(function (g) { g.style.setProperty('--mo-a', angle(g, 0)); });
    var run = function (g) {
      g.classList.add('mo-lit');
      if (reduced.matches) { settle(g); return; }
      g.classList.add('mo-sweep');
      g.style.setProperty('--mo-a', angle(g, parseFloat(g.getAttribute('data-max')) || 0));
      setTimeout(function () { settle(g); }, 850);
    };
    if ('IntersectionObserver' in window) {
      var go = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { run(e.target); go.unobserve(e.target); } });
      }, { threshold: 0.6 });
      gauges.forEach(function (g) { go.observe(g); });
    } else {
      gauges.forEach(settle);
    }
  }

  /* C. Свет фар работает на CSS (motion.css), скрипт не нужен. */

  /* Ночная дорога: --mo-p ставит блок A выше; вне экрана бег разметки ставится на паузу */
  var drives = document.querySelectorAll('.mo-drive');
  if (drives.length && 'IntersectionObserver' in window) {
    var dio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('mo-drive-off', !e.isIntersecting); });
    });
    drives.forEach(function (d) { dio.observe(d); });
  }

  /* Тема: светлая по умолчанию, тёмная по кнопке */
  var themeBtn = document.querySelector('[data-theme-toggle]');
  if (themeBtn) {
    var sync = function () { themeBtn.setAttribute('aria-pressed', root.dataset.theme === 'dark' ? 'true' : 'false'); };
    sync();
    themeBtn.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (err) { /* хранилище недоступно: тема действует до перезагрузки */ }
      sync();
    });
  }
})();
