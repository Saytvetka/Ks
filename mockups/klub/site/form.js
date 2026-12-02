/* Форма брони: проверка, черновик в sessionStorage, переход на prinyato.html без данных в адресе. */
(function () {
  'use strict';
  var form = document.getElementById('bron');
  if (!form) return;
  var KEY = 'bron-draft';
  var F = form.elements;
  form.querySelector('[type="submit"]').disabled = false;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var now = new Date();
  var today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  F.date.min = today;

  function read() {
    return {
      guests: F.guests.value, date: F.date.value, time: F.time.value,
      zone: (form.querySelector('input[name="zone"]:checked') || {}).value || '',
      name: F.name.value, phone: F.phone.value, comment: F.comment.value
    };
  }
  function store(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (err) { /* хранилище недоступно: черновик не сохранится */ } }
  try {
    var s = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (s) {
      ['guests', 'date', 'time', 'name', 'phone', 'comment'].forEach(function (k) { if (s[k]) F[k].value = s[k]; });
      if (s.zone) { var r = form.querySelector('input[name="zone"][value="' + s.zone + '"]'); if (r) r.checked = true; }
    }
  } catch (err) { /* повреждённый черновик: форма начинается пустой */ }
  form.addEventListener('input', function () { store(KEY, read()); });
  form.addEventListener('change', function () { store(KEY, read()); });

  function setErr(name, msg) {
    document.getElementById('err-' + name).textContent = msg;
    var el = name === 'zone' ? form.querySelector('fieldset') : F[name];
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    return !msg;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = read();
    var g = Number(d.guests);
    var checks = [
      ['guests', Number.isInteger(g) && g >= 1 && g <= 20 ? '' : 'Гостей: от 1 до 20.'],
      ['date', !d.date ? 'Выберите дату.' : (d.date < today ? 'Дата уже прошла.' : '')],
      ['time', d.time ? '' : 'Выберите время.'],
      ['zone', d.zone ? '' : 'Выберите зону.'],
      ['name', d.name.trim() ? '' : 'Напишите имя.'],
      ['phone', d.phone.replace(/\D/g, '').length >= 10 ? '' : 'Телефон: не меньше 10 цифр.']
    ];
    var bad = null;
    checks.forEach(function (c) { if (!setErr(c[0], c[1]) && !bad) bad = c[0]; });
    if (bad) {
      (bad === 'zone' ? form.querySelector('input[name="zone"]') : F[bad]).focus();
      return;
    }
    store('bron-last', d);
    try { sessionStorage.removeItem(KEY); } catch (err) { /* черновик останется в форме */ }
    location.href = 'prinyato.html';
  });
})();
