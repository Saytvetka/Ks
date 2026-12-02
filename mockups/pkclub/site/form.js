/* Форма «Бронь места»: проверка полей, данные в sessionStorage, переход на prinyato.html.
   Никуда не отправляется, в адрес страницы ничего не попадает. */
(function () {
  'use strict';
  var form = document.getElementById('bron');
  if (!form) return;

  // Дата не раньше сегодняшней.
  var date = form.elements.date;
  var now = new Date();
  var today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  date.min = today;

  function setErr(name, msg, el) {
    var box = document.getElementById('err-' + name);
    if (box) box.textContent = msg || '';
    if (el) {
      if (msg) {
        el.setAttribute('aria-invalid', 'true');
        el.setAttribute('aria-describedby', 'err-' + name);
      } else {
        el.removeAttribute('aria-invalid');
        el.removeAttribute('aria-describedby');
      }
    }
  }

  function check() {
    var f = form.elements;
    var errs = [];
    var zone = form.querySelector('input[name="zone"]:checked');
    setErr('zone', zone ? '' : 'Выберите зону.');
    if (!zone) errs.push(form.querySelector('input[name="zone"]'));

    var seats = parseInt(f.seats.value, 10);
    var seatsOk = seats >= 1 && seats <= 10;
    setErr('seats', seatsOk ? '' : 'Выберите от 1 до 10 мест.', f.seats);
    if (!seatsOk) errs.push(f.seats);

    var dateOk = !!f.date.value && f.date.value >= today;
    setErr('date', dateOk ? '' : (f.date.value ? 'Дата не может быть в прошлом.' : 'Укажите дату.'), f.date);
    if (!dateOk) errs.push(f.date);

    var timeOk = !!f.time.value;
    setErr('time', timeOk ? '' : 'Укажите время.', f.time);
    if (!timeOk) errs.push(f.time);

    var nameOk = f.name.value.trim().length >= 2;
    setErr('name', nameOk ? '' : 'Напишите имя.', f.name);
    if (!nameOk) errs.push(f.name);

    var digits = f.phone.value.replace(/\D/g, '');
    var phoneOk = digits.length >= 10;
    setErr('phone', phoneOk ? '' : 'В телефоне должно быть не меньше 10 цифр.', f.phone);
    if (!phoneOk) errs.push(f.phone);

    return errs;
  }

  var tried = false;
  form.addEventListener('input', function () { if (tried) check(); });
  form.addEventListener('change', function () { if (tried) check(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    tried = true;
    var errs = check();
    if (errs.length) { errs[0].focus(); return; }
    var f = form.elements;
    var parts = f.date.value.split('-');
    var data = {
      zone: form.querySelector('input[name="zone"]:checked').value,
      seats: f.seats.value,
      date: parts[2] + '.' + parts[1] + '.' + parts[0],
      time: f.time.value,
      name: f.name.value.trim(),
      phone: f.phone.value.trim(),
      comment: f.comment.value.trim()
    };
    try { sessionStorage.setItem('bron-last', JSON.stringify(data)); } catch (err) { /* хранилище недоступно: на prinyato.html не будет сводки */ }
    window.location.href = 'prinyato.html';
  });
})();
