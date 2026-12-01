/* Форма консультации: проверка полей, черновик в sessionStorage, переход на prinyato.html.
   Данные не уходят в сеть и не попадают в адрес страницы. */
(function () {
  var form = document.getElementById('konsult');
  if (!form) return;
  var KEY = 'konsult-draft';
  var FIELDS = ['need', 'style', 'area', 'time', 'name', 'phone'];
  form.querySelector('[type="submit"]').disabled = false;

  function store(fn) { try { return fn(sessionStorage); } catch (err) { /* хранилище недоступно: черновик не сохраняется */ return null; } }
  function val(k) { var el = form.elements[k]; return (el && el.value || '').trim(); }

  var draft = store(function (s) { return JSON.parse(s.getItem(KEY) || '{}'); }) || {};
  FIELDS.forEach(function (k) { if (draft[k]) form.elements[k].value = draft[k]; });

  function save() { var d = {}; FIELDS.forEach(function (k) { d[k] = val(k); }); store(function (s) { s.setItem(KEY, JSON.stringify(d)); }); }
  form.addEventListener('input', save);
  form.addEventListener('change', save);

  function mark(id, msg) {
    var f = document.getElementById(id), e = f.querySelector('.err');
    f.classList.toggle('bad', !!msg); e.hidden = !msg; e.textContent = msg || '';
    return !msg;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var ok = true;
    ok = mark('f-need', val('need') ? '' : 'Выберите, что нужно') && ok;
    ok = mark('f-time', val('time') ? '' : 'Выберите удобное время') && ok;
    ok = mark('f-name', val('name') ? '' : 'Напишите имя') && ok;
    ok = mark('f-phone', val('phone').replace(/\D/g, '').length >= 10 ? '' : 'Телефон — не меньше 10 цифр') && ok;
    if (!ok) { var bad = form.querySelector('.bad input, .bad select'); if (bad) bad.focus(); return; }
    store(function (s) { s.removeItem(KEY); });
    location.href = 'prinyato.html';
  });
})();
