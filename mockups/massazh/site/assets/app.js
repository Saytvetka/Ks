(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Вход: заголовок открывается по строкам из-под линии (0,6 с).
  var reveal = document.querySelector('.reveal');
  if (reveal) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { reveal.classList.add('is-in'); });
    });
  }

  // 2. Круг дыхания: размер и угол следуют за прокруткой к «Видам массажа».
  var breath = document.querySelector('[data-breath]');
  var target = document.getElementById('vidy');
  if (breath && target) {
    var core = breath.querySelector('.breath-core');
    var orbit = breath.querySelector('.breath-orbit');
    var label = breath.querySelector('.breath-label');
    var ticking = false;
    var lastPhase = '';
    function progress() {
      var start = 0;
      var end = target.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.35;
      if (end <= start) return 1;
      return Math.min(1, Math.max(0, (window.scrollY - start) / (end - start)));
    }
    function draw() {
      ticking = false;
      var p = reduce ? 0 : progress();
      // Два полных вдоха-выдоха на пути до блока: 0 → вдох → выдох → вдох → выдох.
      var wave = (1 - Math.cos(p * Math.PI * 4)) / 2;
      var scale = 0.78 + wave * 0.3;
      var angle = p * 180;
      core.style.transform = 'scale(' + scale.toFixed(4) + ')';
      orbit.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
      var phase = p >= 1 ? 'Выдох' : (Math.sin(p * Math.PI * 4) >= 0 ? 'Вдох' : 'Выдох');
      if (phase !== lastPhase) { label.textContent = phase; lastPhase = phase; }
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(draw); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    draw();
  }

  // 3. Карточки появляются по очереди с задержкой 80 мс.
  var groups = document.querySelectorAll('.stagger');
  groups.forEach(function (g) {
    g.querySelectorAll('.card').forEach(function (c, i) { c.style.setProperty('--i', i); });
  });
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    groups.forEach(function (g) { io.observe(g); });
  } else {
    groups.forEach(function (g) { g.classList.add('is-in'); });
  }

  // Форма записи: проверка и переход без данных в адресе.
  var form = document.getElementById('zapis-form');
  if (form) {
    var date = form.querySelector('#f-date');
    var t = new Date();
    date.min = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');

    function setState(field, ok) { field.classList.toggle('invalid', !ok); return ok; }
    function checkField(field) {
      var name = field.getAttribute('data-field');
      if (name === 'service') return setState(field, !!form.querySelector('input[name="service"]:checked'));
      var input = field.querySelector('input');
      var v = input.value.trim();
      if (name === 'phone') return setState(field, v.replace(/\D/g, '').length >= 10);
      if (name === 'name') return setState(field, v.length >= 2);
      if (name === 'date') return setState(field, !!v && v >= date.min);
      return setState(field, !!v);
    }
    var fields = form.querySelectorAll('[data-field]');
    fields.forEach(function (f) {
      f.addEventListener('change', function () { if (f.classList.contains('invalid')) checkField(f); });
      f.addEventListener('input', function () { if (f.classList.contains('invalid')) checkField(f); });
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var firstBad = null;
      fields.forEach(function (f) { if (!checkField(f) && !firstBad) firstBad = f; });
      if (firstBad) {
        var focusable = firstBad.querySelector('input');
        if (focusable) focusable.focus();
        return;
      }
      // Макет: данные никуда не отправляются и не попадают в адрес.
      form.reset();
      window.location.href = 'prinyato.html';
    });
  }
})();
