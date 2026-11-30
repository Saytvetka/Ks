/* Форма записи: проверка, черновик в sessionStorage, переход на prinyato.html без данных в адресе. */
(function () {
  'use strict';
  var form = document.getElementById('zapis');
  if (!form) return;
  var KEY = 'zapis-draft';
  var submit = form.querySelector('[type="submit"]');
  submit.disabled = false;

  var day = form.elements.day;
  var t = new Date();
  day.min = new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  function read() {
    return { need: (form.querySelector('input[name="need"]:checked') || {}).value || '', brand: form.elements.brand.value, day: day.value, name: form.elements.name.value, phone: form.elements.phone.value };
  }
  function store(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (err) { /* хранилище недоступно: черновик не сохранится */ } }
  try {
    var saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (saved) {
      if (saved.need) { var r = form.querySelector('input[name="need"][value="' + saved.need + '"]'); if (r) r.checked = true; }
      form.elements.brand.value = saved.brand || '';
      day.value = saved.day || '';
      form.elements.name.value = saved.name || '';
      form.elements.phone.value = saved.phone || '';
    }
  } catch (err) { /* повреждённый или недоступный черновик: форма начинается пустой */ }
  form.addEventListener('input', function () { store(KEY, read()); });
  form.addEventListener('change', function () { store(KEY, read()); });

  function setErr(name, msg) {
    var box = document.getElementById('err-' + name);
    box.textContent = msg;
    var target = name === 'need' ? form.querySelector('fieldset') : form.elements[name];
    if (msg) target.setAttribute('aria-invalid', 'true'); else target.removeAttribute('aria-invalid');
    return !msg;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = read();
    var digits = d.phone.replace(/\D/g, '');
    var ok = [
      setErr('need', d.need ? '' : 'Выберите, что нужно.'),
      setErr('day', d.day ? '' : 'Выберите удобный день.'),
      setErr('name', d.name.trim() ? '' : 'Напишите имя.'),
      setErr('phone', digits.length >= 10 ? '' : 'Телефон: не меньше 10 цифр.')
    ];
    var firstBad = ['need', 'day', 'name', 'phone'][ok.indexOf(false)];
    if (firstBad) {
      var el = firstBad === 'need' ? form.querySelector('input[name="need"]') : form.elements[firstBad];
      el.focus();
      return;
    }
    store('zapis-last', d);
    try { sessionStorage.removeItem(KEY); } catch (err) { /* не удалось убрать черновик: он просто останется в форме */ }
    location.href = 'prinyato.html';
  });
})();
