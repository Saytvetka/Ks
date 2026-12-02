/* Общие анимации макета: появление блоков и карточек, меню, запасной переход между страницами. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  window.motionReady = true;

  // Появление блоков и списков карточек при прокрутке, один раз.
  var items = document.querySelectorAll('.reveal, [data-stagger]');
  if ('IntersectionObserver' in window && !reduce.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // Меню на телефоне.
  var panel = document.getElementById('menu');
  var shade = document.querySelector('.menu-shade');
  var opener = document.querySelector('[data-menu-open]');
  var lastFocus = null;
  function setOpen(open) {
    if (!panel) return;
    root.classList.toggle('menu-open', open);
    panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (opener) opener.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      lastFocus = document.activeElement;
      var first = panel.querySelector('button, a');
      if (first) setTimeout(function () { first.focus(); }, 30);
    } else if (lastFocus) {
      lastFocus.focus();
    }
  }
  if (panel) {
    if (opener) opener.addEventListener('click', function () { setOpen(true); });
    panel.querySelector('.close').addEventListener('click', function () { setOpen(false); });
    if (shade) shade.addEventListener('click', function () { setOpen(false); });
    panel.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { lastFocus = null; setOpen(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && root.classList.contains('menu-open')) setOpen(false);
    });
  }

  // Запасной переход: затухание 250 мс там, где нет View Transitions.
  if (root.classList.contains('no-vt')) {
    document.addEventListener('click', function (e) {
      if (reduce.matches || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest('a[href]');
      if (!a || a.target || a.hasAttribute('download')) return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname) || url.href === location.href) return;
      e.preventDefault();
      root.classList.add('leaving');
      setTimeout(function () { location.href = url.href; }, 250);
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) root.classList.remove('leaving'); });
  }
})();
