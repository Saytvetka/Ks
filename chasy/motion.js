/* Общие анимации макета: появление блоков, меню, тема, запасной переход между страницами. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  window.motionReady = true;

  // Появление блоков при прокрутке, один раз.
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // Тема: светлая по умолчанию, тёмная по кнопке.
  var themeBtns = document.querySelectorAll('[data-theme-toggle]');
  function syncTheme() {
    var dark = root.getAttribute('data-theme') === 'dark';
    themeBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', dark ? 'true' : 'false');
      b.setAttribute('aria-label', dark ? 'Светлая тема' : 'Тёмная тема');
    });
  }
  themeBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (err) { /* хранилище недоступно: тема живёт до перезагрузки */ }
      syncTheme();
    });
  });
  syncTheme();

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
    panel.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); lastFocus = null; }); });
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

  // Шестерёнки: угол связан с прогрессом прокрутки блока «Услуги».
  var gearBox = document.querySelector('[data-gears]');
  if (gearBox && !reduce.matches) {
    var g1 = gearBox.querySelector('.gear.g1');
    var g2 = gearBox.querySelector('.gear.g2');
    var ratio = 16 / 10;
    var active = false, queued = false;
    var update = function () {
      queued = false;
      var r = gearBox.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      var a = p * 300;
      g1.style.transform = 'rotate(' + (1.25 + a).toFixed(2) + 'deg)';
      g2.style.transform = 'rotate(' + (-1 - a * ratio).toFixed(2) + 'deg)';
    };
    var onScroll = function () { if (active && !queued) { queued = true; requestAnimationFrame(update); } };
    new IntersectionObserver(function (entries) {
      active = entries[0].isIntersecting;
      if (active) onScroll();
    }).observe(gearBox);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }
})();
