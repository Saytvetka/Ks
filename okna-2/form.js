/* form.js: форма «Замер». Никуда не отправляет. Черновик хранится в sessionStorage этой вкладки. */
(function () {
  'use strict';
  var form = document.querySelector('[data-form]');
  if (!form) return;
  var KEY = 'zamer-draft';
  var submit = form.querySelector('[type=submit]');
  submit.disabled = false;

  var day = form.elements.day;
  var now = new Date();
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  day.min = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());

  function read() {
    var need = [];
    form.querySelectorAll('input[name=need]:checked').forEach(function (c) { need.push(c.value); });
    return { need: need, addr: form.elements.addr.value, day: day.value, name: form.elements.name.value, tel: form.elements.tel.value };
  }
  function save() {
    try { sessionStorage.setItem(KEY, JSON.stringify(read())); } catch (err) { /* хранилище недоступно: черновик не сохраняется */ }
  }
  function restore() {
    var raw = null;
    try { raw = sessionStorage.getItem(KEY); } catch (err) { /* хранилище недоступно: начинаем с пустой формы */ }
    if (!raw) return;
    var v;
    try { v = JSON.parse(raw); } catch (err) { return; }
    form.querySelectorAll('input[name=need]').forEach(function (c) { c.checked = v.need && v.need.indexOf(c.value) !== -1; });
    form.elements.addr.value = v.addr || '';
    day.value = v.day || '';
    form.elements.name.value = v.name || '';
    form.elements.tel.value = v.tel || '';
  }
  restore();
  form.addEventListener('input', save);
  form.addEventListener('change', save);

  function setErr(id, show) {
    var el = document.getElementById(id);
    if (el) el.hidden = !show;
    var field = el && el.closest('.field');
    if (field) field.classList.toggle('has-err', show);
    return show;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = read();
    var digits = v.tel.replace(/\D/g, '');
    var bad = [];
    if (setErr('err-need', v.need.length === 0)) bad.push(form.querySelector('input[name=need]'));
    if (setErr('err-day', !v.day || (day.min && v.day < day.min))) bad.push(day);
    if (setErr('err-name', v.name.trim().length < 2)) bad.push(form.elements.name);
    if (setErr('err-tel', digits.length < 10)) bad.push(form.elements.tel);
    if (bad.length) { bad[0].focus(); return; }
    try { sessionStorage.removeItem(KEY); } catch (err) { /* хранилище недоступно: черновика и так нет */ }
    location.assign('prinyato.html');
  });
})();
