/* Форма замера: проверка, черновик в sessionStorage, переход на prinyato.html без данных в адресе. */
(function () {
  'use strict';
  var form = document.getElementById('zamer');
  if (!form) return;
  var KEY = 'zamer-draft';
  var TEXT = ['size', 'district', 'when', 'name', 'phone'];
  form.querySelector('[type="submit"]').disabled = false;

  function read() {
    var d = { kind: (form.querySelector('input[name="kind"]:checked') || {}).value || '' };
    TEXT.forEach(function (k) { d[k] = form.elements[k].value; });
    return d;
  }
  function store(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (err) { /* хранилище недоступно: черновик не сохранится */ } }
  try {
    var saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (saved) {
      if (saved.kind) { var r = form.querySelector('input[name="kind"][value="' + saved.kind + '"]'); if (r) r.checked = true; }
      TEXT.forEach(function (k) { form.elements[k].value = saved[k] || ''; });
    }
  } catch (err) { /* повреждённый или недоступный черновик: форма начинается пустой */ }
  form.addEventListener('input', function () { store(KEY, read()); });
  form.addEventListener('change', function () { store(KEY, read()); });

  function setErr(name, msg) {
    document.getElementById('err-' + name).textContent = msg;
    var target = name === 'kind' ? form.querySelector('fieldset') : form.elements[name];
    if (msg) target.setAttribute('aria-invalid', 'true'); else target.removeAttribute('aria-invalid');
    return !msg;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = read();
    var checks = [
      ['kind', d.kind ? '' : 'Выберите тип двери.'],
      ['district', d.district.trim() ? '' : 'Напишите район.'],
      ['when', d.when ? '' : 'Выберите удобное время.'],
      ['name', d.name.trim() ? '' : 'Напишите имя.'],
      ['phone', d.phone.replace(/\D/g, '').length >= 10 ? '' : 'Телефон: не меньше 10 цифр.']
    ];
    var firstBad = null;
    checks.forEach(function (c) { if (!setErr(c[0], c[1]) && !firstBad) firstBad = c[0]; });
    if (firstBad) {
      (firstBad === 'kind' ? form.querySelector('input[name="kind"]') : form.elements[firstBad]).focus();
      return;
    }
    store('zamer-last', d);
    try { sessionStorage.removeItem(KEY); } catch (err) { /* не удалось убрать черновик: он останется в форме */ }
    location.href = 'prinyato.html';
  });
})();
