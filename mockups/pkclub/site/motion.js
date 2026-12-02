/* Анимации макета: появление блоков, включение монитора, карточки зон, меню. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.motionReady = true;

  function once(els, cls, opts) {
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || reduce) {
      els.forEach(function (el) { el.classList.add(cls); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add(cls); io.unobserve(e.target); }
      });
    }, opts);
    els.forEach(function (el) { io.observe(el); });
  }

  // Появление блоков при прокрутке.
  once(document.querySelectorAll('.reveal'), 'in', { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

  // Монитор включается один раз, когда блок «Зоны» входит в экран.
  var zones = document.getElementById('zony');
  var monitor = document.querySelector('[data-monitor]');
  if (zones && monitor) {
    if (!('IntersectionObserver' in window) || reduce) {
      monitor.classList.add('on');
    } else {
      var mo = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { monitor.classList.add('on'); mo.disconnect(); }
      }, { threshold: 0.25 });
      mo.observe(zones);
    }
  }

  // Карточки зон выезжают по очереди.
  once(document.querySelectorAll('[data-cards]'), 'in', { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });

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
      var first = panel.querySelector('button');
      if (first) setTimeout(function () { first.focus(); }, 30);
    } else if (lastFocus) {
      lastFocus.focus();
    }
  }
  if (opener) opener.addEventListener('click', function () { setOpen(true); });
  if (shade) shade.addEventListener('click', function () { setOpen(false); });
  if (panel) {
    panel.querySelector('.close').addEventListener('click', function () { setOpen(false); });
    panel.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) setOpen(false);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 720 && root.classList.contains('menu-open')) setOpen(false);
  });
})();
