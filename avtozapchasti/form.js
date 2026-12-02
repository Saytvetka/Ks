/* Форма «Подбор запчасти»: проверка полей, черновик в sessionStorage, переход на prinyato.html.
   Данные не уходят в сеть и не попадают в адрес страницы. */
(function () {
  var form = document.getElementById('podbor');
  if (!form) return;
  var KEY = 'autoparts-podbor:' + location.pathname.replace(/[^/]*$/, '');
  var FIELDS = ['marka', 'model', 'god', 'nuzhno', 'name', 'phone'];
  form.querySelector('[type="submit"]').disabled = false;
  var thisYear = new Date().getFullYear();

  function store(fn) { try { return fn(sessionStorage); } catch (err) { /* хранилище недоступно: черновик не сохраняется */ return null; } }

  var draft = store(function (s) { return JSON.parse(s.getItem(KEY) || '{}'); }) || {};
  FIELDS.forEach(function (k) { if (draft[k]) form.elements[k].value = draft[k]; });

  function read() { var d = {}; FIELDS.forEach(function (k) { d[k] = form.elements[k].value.trim(); }); return d; }
  function save() { var d = read(); store(function (s) { s.setItem(KEY, JSON.stringify(d)); }); }
  /* «Назад» с prinyato.html: черновик уже удалён — форма очищается */
  window.addEventListener('pageshow', function () { if (!store(function (s) { return s.getItem(KEY); })) form.reset(); });
  form.addEventListener('input', save);
  form.addEventListener('change', save);

  function mark(id, msg) {
    var f = document.getElementById(id), e = f.querySelector('.err'), input = f.querySelector('input, textarea');
    f.classList.toggle('bad', !!msg); e.hidden = !msg; e.textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    return !msg;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var d = read(), ok = true, y = +d.god;
    ok = mark('f-marka', d.marka ? '' : 'Укажите марку автомобиля') && ok;
    ok = mark('f-god', !d.god || (/^\d{4}$/.test(d.god) && y >= 1950 && y <= thisYear + 1) ? '' : 'Год — четыре цифры, от 1950 до ' + (thisYear + 1)) && ok;
    ok = mark('f-nuzhno', d.nuzhno ? '' : 'Напишите, какая деталь нужна') && ok;
    ok = mark('f-name', d.name ? '' : 'Напишите имя') && ok;
    ok = mark('f-phone', !d.phone ? 'Укажите телефон' : (d.phone.replace(/\D/g, '').length >= 10 ? '' : 'Телефон — не меньше 10 цифр')) && ok;
    if (!ok) { var bad = form.querySelector('.bad input, .bad textarea'); if (bad) bad.focus(); return; }
    store(function (s) { s.removeItem(KEY); });
    location.href = 'prinyato.html';
  });
})();
