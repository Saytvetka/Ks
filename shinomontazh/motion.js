/* Общие анимации макетов: появление блоков, меню, переходы, колесо.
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

  /* Фирменная деталь A: угол колеса связан с прогрессом прокрутки страницы */
  var wheels = document.querySelectorAll('.mo-wheel');
  if (wheels.length) {
    var ticking = false;
    var turn = function () {
      ticking = false;
      if (reduced.matches) { wheels.forEach(function (w) { w.style.removeProperty('--mo-turn'); }); return; }
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      wheels.forEach(function (w) { w.style.setProperty('--mo-turn', (p * 540).toFixed(2) + 'deg'); });
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(turn); } }, { passive: true });
    window.addEventListener('resize', turn);
    turn();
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
