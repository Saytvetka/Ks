/* Форма записи: проверка, черновик в sessionStorage, переход на prinyato.html без данных в адресе.
   На prinyato.html показывает, что было отправлено. Никуда ничего не уходит. */
(function () {
  'use strict';
  var LAST = 'zapis-last', KEY = 'zapis-draft';
  function store(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (err) { /* хранилище недоступно: данные не сохранятся */ } }
  function load(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (err) { /* повреждённые данные: считаем, что их нет */ return null; } }

  var summary = document.getElementById('summary');
  if (summary) {
    var last = load(LAST);
    if (!last) return;
    var rows = [['Что нужно', last.need], ['День', last.day ? last.day.split('-').reverse().join('.') : ''], ['Время', last.time], ['Имя', last.name], ['Телефон', last.phone], ['Комментарий', last.comment]];
    rows.forEach(function (r) {
      if (!r[1]) return;
      var d = document.createElement('div');
      var dt = document.createElement('dt'); dt.textContent = r[0];
      var dd = document.createElement('dd'); dd.textContent = r[1];
      d.appendChild(dt); d.appendChild(dd); summary.appendChild(d);
    });
    summary.hidden = false;
    return;
  }

  var form = document.getElementById('zapis');
  if (!form) return;
  form.querySelector('[type="submit"]').disabled = false;
  var F = ['day', 'time', 'name', 'phone', 'comment'];

  function read() {
    var d = { need: (form.querySelector('input[name="need"]:checked') || {}).value || '' };
    F.forEach(function (f) { d[f] = form.elements[f].value; });
    return d;
  }
  var saved = load(KEY);
  if (saved) {
    var r = saved.need && form.querySelector('input[name="need"][value="' + saved.need + '"]');
    if (r) r.checked = true;
    F.forEach(function (f) { form.elements[f].value = saved[f] || ''; });
  }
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
    var order = ['need', 'day', 'time', 'name', 'phone'];
    var ok = [
      setErr('need', d.need ? '' : 'Выберите, что нужно.'),
      setErr('day', d.day ? '' : 'Выберите день.'),
      setErr('time', d.time ? '' : 'Выберите время.'),
      setErr('name', d.name.trim() ? '' : 'Напишите имя.'),
      setErr('phone', d.phone.replace(/\D/g, '').length >= 10 ? '' : 'Телефон: не меньше 10 цифр.')
    ];
    var bad = order[ok.indexOf(false)];
    if (bad) {
      (bad === 'need' ? form.querySelector('input[name="need"]') : form.elements[bad]).focus();
      return;
    }
    store(LAST, d);
    try { sessionStorage.removeItem(KEY); } catch (err) { /* черновик не удалился: он просто останется в форме */ }
    location.href = 'prinyato.html';
  });
})();
