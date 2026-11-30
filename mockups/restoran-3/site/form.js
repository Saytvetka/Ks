/* Форма брони: проверка полей, черновик в sessionStorage, переход на prinyato.html.
   Данные не уходят в сеть и не попадают в адрес страницы. */
(function () {
  var form = document.getElementById('bron');
  if (!form) return;
  var KEY = 'bron-draft';
  var FIELDS = ['guests', 'date', 'time', 'name', 'phone'];
  form.querySelector('[type="submit"]').disabled = false;

  function store(fn) { try { return fn(sessionStorage); } catch (err) { /* хранилище недоступно: черновик не сохраняется */ return null; } }

  var draft = store(function (s) { return JSON.parse(s.getItem(KEY) || '{}'); }) || {};
  FIELDS.forEach(function (k) { if (draft[k]) form.elements[k].value = draft[k]; });

  function read() {
    var d = {};
    FIELDS.forEach(function (k) { d[k] = form.elements[k].value.trim(); });
    return d;
  }
  function save() { var d = read(); store(function (s) { s.setItem(KEY, JSON.stringify(d)); }); }
  form.addEventListener('input', save);
  form.addEventListener('change', save);

  function mark(id, msg) {
    var f = document.getElementById(id), e = f.querySelector('.err');
    f.classList.toggle('bad', !!msg); e.hidden = !msg; e.textContent = msg || '';
    return !msg;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var d = read(), ok = true, g = parseInt(d.guests, 10);
    ok = mark('f-guests', g >= 1 && g <= 12 ? '' : 'Выберите число гостей') && ok;
    ok = mark('f-date', d.date ? '' : 'Укажите дату') && ok;
    ok = mark('f-time', d.time ? '' : 'Укажите время') && ok;
    ok = mark('f-name', d.name ? '' : 'Напишите имя') && ok;
    ok = mark('f-phone', d.phone.replace(/\D/g, '').length >= 10 ? '' : 'Телефон — не меньше 10 цифр') && ok;
    if (!ok) { var bad = form.querySelector('.bad input, .bad select'); if (bad) bad.focus(); return; }
    store(function (s) { s.removeItem(KEY); });
    location.href = 'prinyato.html';
  });
})();
