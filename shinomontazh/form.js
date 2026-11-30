/* Форма записи: проверка полей, черновик в sessionStorage, переход на prinyato.html.
   Данные не уходят в сеть и не попадают в адрес страницы. */
(function () {
  var form = document.getElementById('zapis');
  if (!form) return;
  var KEY = 'zapis-draft';
  var submit = form.querySelector('[type="submit"]');
  submit.disabled = false;

  function store(fn) { try { return fn(sessionStorage); } catch (err) { /* хранилище недоступно: черновик не сохраняется */ return null; } }

  var draft = store(function (s) { return JSON.parse(s.getItem(KEY) || '{}'); }) || {};
  if (draft.service) { var r = form.querySelector('input[name="service"][value="' + draft.service + '"]'); if (r) r.checked = true; }
  ['date', 'name', 'phone'].forEach(function (k) { if (draft[k]) form.elements[k].value = draft[k]; });

  function read() {
    var s = form.querySelector('input[name="service"]:checked');
    return { service: s ? s.value : '', date: form.elements.date.value, name: form.elements.name.value.trim(), phone: form.elements.phone.value.trim() };
  }
  form.addEventListener('input', function () { var d = read(); store(function (s) { s.setItem(KEY, JSON.stringify(d)); }); });
  form.addEventListener('change', function () { var d = read(); store(function (s) { s.setItem(KEY, JSON.stringify(d)); }); });

  function mark(id, msg) {
    var f = document.getElementById(id), e = f.querySelector('.err');
    f.classList.toggle('bad', !!msg); e.hidden = !msg; e.textContent = msg || '';
    return !msg;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var d = read(), ok = true;
    ok = mark('f-service', d.service ? '' : 'Выберите услугу') && ok;
    ok = mark('f-date', d.date ? '' : 'Укажите дату') && ok;
    ok = mark('f-name', d.name ? '' : 'Напишите имя') && ok;
    ok = mark('f-phone', d.phone.replace(/\D/g, '').length >= 10 ? '' : 'Телефон — не меньше 10 цифр') && ok;
    if (!ok) { var bad = form.querySelector('.bad input'); if (bad) bad.focus(); return; }
    store(function (s) { s.removeItem(KEY); });
    location.href = 'prinyato.html';
  });
})();
