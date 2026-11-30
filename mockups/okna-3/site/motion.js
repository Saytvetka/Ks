/* motion.js: общее движение и меню. Одинаковый файл во всех макетах. */
(function () {
  'use strict';
  var d = document, h = d.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hover = window.matchMedia('(hover: hover)').matches;

  /* Меню на телефоне */
  var openBtn = d.querySelector('[data-menu-open]');
  var nav = d.getElementById('nav');
  var scrim = d.querySelector('[data-scrim]');
  var closeBtn = d.querySelector('[data-menu-close]');
  var wide = window.matchMedia('(min-width: 1024px)');
  function isOpen() { return nav && nav.classList.contains('open'); }
  function openMenu() {
    nav.classList.add('open'); scrim.classList.add('open');
    openBtn.setAttribute('aria-expanded', 'true');
    d.body.classList.add('locked');
    if (closeBtn) closeBtn.focus();
  }
  function closeMenu(returnFocus) {
    if (!isOpen()) return;
    nav.classList.remove('open'); scrim.classList.remove('open');
    openBtn.setAttribute('aria-expanded', 'false');
    d.body.classList.remove('locked');
    if (returnFocus) openBtn.focus();
  }
  if (openBtn && nav && scrim) {
    openBtn.addEventListener('click', openMenu);
    scrim.addEventListener('click', function () { closeMenu(true); });
    if (closeBtn) closeBtn.addEventListener('click', function () { closeMenu(true); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
    var onWide = function () { if (wide.matches) closeMenu(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide);
  }

  /* Появление блоков при прокрутке, один раз */
  var blocks = d.querySelectorAll('[data-reveal]');
  if (h.classList.contains('sdt') || reduce || !('IntersectionObserver' in window)) {
    blocks.forEach(function (b) { b.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    blocks.forEach(function (b) { io.observe(b); });
  }

  /* Деталь A: створка открывается вместе с прокруткой к блоку «Услуги» */
  var sash = d.querySelector('[data-sash]');
  if (sash && !reduce) {
    var target = d.querySelector(sash.getAttribute('data-sash')) || sash;
    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight;
      var top = target.getBoundingClientRect().top;
      var p = (vh * 1.05 - top) / (vh * 0.75);
      p = Math.max(0, Math.min(1, p));
      sash.style.setProperty('--open', p.toFixed(3));
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* Деталь B: ручка поворачивается при наведении на «Замер»; на телефоне при появлении */
  var handle = d.querySelector('[data-handle]');
  if (handle) {
    var trigger = d.querySelector('[data-handle-trigger]');
    if (hover && trigger) {
      var on = function () { handle.classList.add('turned'); };
      var off = function () { handle.classList.remove('turned'); };
      trigger.addEventListener('mouseenter', on);
      trigger.addEventListener('mouseleave', off);
      trigger.addEventListener('focus', on);
      trigger.addEventListener('blur', off);
    } else if ('IntersectionObserver' in window) {
      var hio = new IntersectionObserver(function (list) {
        list.forEach(function (en) {
          if (en.isIntersecting) {
            window.setTimeout(function () { handle.classList.add('turned'); }, reduce ? 0 : 500);
            hio.disconnect();
          }
        });
      }, { threshold: 0.6 });
      hio.observe(handle);
    }
  }

  /* Деталь C: пузырёк уровня встаёт по центру при появлении блока «Этапы работы» */
  var level = d.querySelector('[data-level]');
  if (level) {
    var block = d.querySelector(level.getAttribute('data-level')) || level;
    if (reduce || !('IntersectionObserver' in window)) {
      level.classList.add('is-level');
    } else {
      var lio = new IntersectionObserver(function (list) {
        list.forEach(function (en) {
          if (en.isIntersecting) { level.classList.add('is-level'); lio.disconnect(); }
        });
      }, { threshold: 0.25 });
      lio.observe(block);
    }
  }

  /* Запасной переход между страницами, если нет View Transitions */
  if (h.classList.contains('no-vt') && !reduce) {
    d.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest('a[href]');
      if (!a || a.target || a.hasAttribute('download')) return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.protocol !== location.protocol) return;
      if (url.pathname === location.pathname && url.hash) return;
      e.preventDefault();
      h.classList.add('leaving');
      window.setTimeout(function () { location.href = url.href; }, 250);
    });
  }
  window.addEventListener('pageshow', function () { h.classList.remove('leaving'); });

  /* Тема: светлая по умолчанию, тёмная по кнопке */
  var themeBtn = d.querySelector('[data-theme-toggle]');
  if (themeBtn) {
    themeBtn.hidden = false;
    var label = function () {
      var dark = h.getAttribute('data-theme') === 'dark';
      themeBtn.textContent = dark ? 'Светлая тема' : 'Тёмная тема';
      themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    };
    label();
    themeBtn.addEventListener('click', function () {
      var next = h.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      h.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (err) { /* хранилище недоступно: тема только до перезагрузки */ }
      label();
    });
  }
})();
