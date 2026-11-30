/* Форма заказа: проверка, черновик в sessionStorage, переход на prinyato.html без данных в адресе. */
(function () {
  'use strict';
  var form = document.getElementById('zakaz');
  if (!form) return;
  var KEY = 'zakaz-draft';
  form.querySelector('[type="submit"]').disabled = false;

  function read() {
    return { need: (form.querySelector('input[name="need"]:checked') || {}).value || '', model: form.elements.model.value, name: form.elements.name.value, phone: form.elements.phone.value };
  }
  function store(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (err) { /* хранилище недоступно: черновик не сохранится */ } }
  try {
    var saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (saved) {
      if (saved.need) { var r = form.querySelector('input[name="need"][value="' + saved.need + '"]'); if (r) r.checked = true; }
      form.elements.model.value = saved.model || '';
      form.elements.name.value = saved.name || '';
      form.elements.phone.value = saved.phone || '';
    }
  } catch (err) { /* повреждённый или недоступный черновик: форма начинается пустой */ }
  form.addEventListener('input', function () { store(KEY, read()); });
  form.addEventListener('change', function () { store(KEY, read()); });

  function setErr(name, msg) {
    document.getElementById('err-' + name).textContent = msg;
    var target = name === 'need' ? form.querySelector('fieldset') : form.elements[name];
    if (msg) target.setAttribute('aria-invalid', 'true'); else target.removeAttribute('aria-invalid');
    return !msg;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = read();
    var ok = [
      setErr('need', d.need ? '' : 'Выберите, что интересует.'),
      setErr('name', d.name.trim() ? '' : 'Напишите имя.'),
      setErr('phone', d.phone.replace(/\D/g, '').length >= 10 ? '' : 'Телефон: не меньше 10 цифр.')
    ];
    var firstBad = ['need', 'name', 'phone'][ok.indexOf(false)];
    if (firstBad) {
      (firstBad === 'need' ? form.querySelector('input[name="need"]') : form.elements[firstBad]).focus();
      return;
    }
    store('zakaz-last', d);
    try { sessionStorage.removeItem(KEY); } catch (err) { /* не удалось убрать черновик: он просто останется в форме */ }
    location.href = 'prinyato.html';
  });
})();
