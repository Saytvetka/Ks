/* Форма брони автомобиля: проверка полей и дат, черновик в sessionStorage, переход на prinyato.html.
   Данные не уходят в сеть и не попадают в адрес страницы. */
(function () {
  var form = document.getElementById('bron');
  if (!form) return;
  var KEY = 'prokat-bron:' + location.pathname.replace(/[^/]*$/, '');
  var FIELDS = ['klass', 'from', 'to', 'name', 'phone'];
  form.querySelector('[type="submit"]').disabled = false;

  function iso(d) { var m = d.getMonth() + 1, day = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day; }
  var today = iso(new Date());
  form.elements.from.min = today;
  function syncTo() { form.elements.to.min = form.elements.from.value || today; }

  function store(fn) { try { return fn(sessionStorage); } catch (err) { /* хранилище недоступно: черновик не сохраняется */ return null; } }

  var draft = store(function (s) { return JSON.parse(s.getItem(KEY) || '{}'); }) || {};
  FIELDS.forEach(function (k) { if (draft[k]) form.elements[k].value = draft[k]; });
  syncTo();

  function read() {
    var d = {};
    FIELDS.forEach(function (k) { d[k] = form.elements[k].value.trim(); });
    return d;
  }
  function save() { syncTo(); var d = read(); store(function (s) { s.setItem(KEY, JSON.stringify(d)); }); }
  /* «Назад» с prinyato.html: браузер восстанавливает поля сам, а черновик уже удалён — форма очищается */
  window.addEventListener('pageshow', function (e) {
    if (!store(function (s) { return s.getItem(KEY); })) { form.reset(); syncTo(); }
  });
  form.addEventListener('input', save);
  form.addEventListener('change', save);

  function mark(id, msg) {
    var f = document.getElementById(id), e = f.querySelector('.err');
    f.classList.toggle('bad', !!msg); e.hidden = !msg; e.textContent = msg || '';
    return !msg;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var d = read(), ok = true;
    ok = mark('f-klass', d.klass ? '' : 'Выберите класс автомобиля') && ok;
    ok = mark('f-from', !d.from ? 'Укажите дату начала' : (d.from < today ? 'Дата не раньше сегодняшней' : '')) && ok;
    ok = mark('f-to', !d.to ? 'Укажите дату возврата' : (d.from && d.to < d.from ? 'Возврат не раньше начала аренды' : '')) && ok;
    ok = mark('f-name', d.name ? '' : 'Напишите имя') && ok;
    ok = mark('f-phone', d.phone.replace(/\D/g, '').length >= 10 ? '' : 'Телефон — не меньше 10 цифр') && ok;
    if (!ok) { var bad = form.querySelector('.bad input, .bad select'); if (bad) bad.focus(); return; }
    store(function (s) { s.removeItem(KEY); });
    location.href = 'prinyato.html';
  });
})();
