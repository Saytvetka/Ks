// Собирает статичные страницы макета из data/demo.json: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const d = JSON.parse(readFileSync(new URL('./data/demo.json', import.meta.url), 'utf8'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Текст в квадратных скобках — подсвеченное место для данных из карточки.
const t = (s) => esc(s).replace(/\[[^\]]+\]/g, (m) => `<mark class="ph">${m}</mark>`);
const isPh = (s) => /^\[.*\]$/.test(String(s).trim());
const brandTitle = isPh(d.name) ? 'Массажный кабинет' : d.name;

const phone = isPh(d.phone) ? t(d.phone) : `<a href="tel:${esc(d.phone_href || d.phone.replace(/[^\d+]/g, ''))}">${esc(d.phone)}</a>`;
const rating = d.rating != null && d.ratings_count != null
  ? `<p class="hero-rating">${esc(d.rating)} · ${esc(d.ratings_count)} оценок</p>` : '';

const head = (title, current) => `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="Массажный кабинет: виды массажа, длительность, цены и запись.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Manrope:wght@400;600&display=swap&subset=cyrillic" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
</head>
<body>
<header class="top">
  <div class="wrap">
    <a class="brand" href="index.html"><span class="brand-dot" aria-hidden="true"></span><span>${t(d.name)}</span></a>
    <nav class="nav" aria-label="Разделы">
      <a href="vidy-massazha.html"${current === 'vidy' ? ' aria-current="page"' : ''}>Виды массажа</a>
      <a href="index.html#kontakty">Контакты</a>
      <a class="btn btn-small" href="zapis.html"${current === 'zapis' ? ' aria-current="page"' : ''}>Записаться</a>
    </nav>
  </div>
</header>
<main>`;

const foot = `</main>
<footer>
  <div class="wrap">
    <span>${t(d.name)}</span>
    <span>${t(d.address)}</span>
  </div>
</footer>
<script src="assets/app.js"></script>
</body>
</html>
`;

const card = (s, i) => `<li class="card">
        <span class="card-num">${String(i + 1).padStart(2, '0')}</span>
        <h3>${t(s.name)}</h3>
        ${s.note ? `<p class="card-note">${t(s.note)}</p>` : ''}
        <div class="card-meta"><span class="dur">${t(s.duration)}</span><span class="price">${t(s.price)}</span></div>
      </li>`;

const breathSvg = `<div class="breath" data-breath aria-hidden="true">
      <svg viewBox="0 0 400 400">
        <circle cx="200" cy="200" r="190" fill="none" stroke="#2E3A35" stroke-opacity="0.12"/>
        <g class="breath-orbit">
          <circle cx="200" cy="200" r="190" fill="none" stroke="#7A9E8E" stroke-width="1.5" stroke-dasharray="2 10" stroke-linecap="round"/>
          <circle cx="200" cy="10" r="7" fill="#7A9E8E"/>
        </g>
        <g class="breath-core">
          <circle cx="200" cy="200" r="150" fill="#7A9E8E" fill-opacity="0.16"/>
          <circle cx="200" cy="200" r="112" fill="#7A9E8E" fill-opacity="0.22"/>
          <circle cx="200" cy="200" r="74" fill="#7A9E8E" fill-opacity="0.9"/>
        </g>
      </svg>
      <span class="breath-label">Вдох</span>
    </div>`;

const index = `${head('Массаж — ' + brandTitle, 'home')}
<section class="hero">
  <div class="wrap">
    <div class="reveal">
      <p class="eyebrow reveal-after">Массажный кабинет</p>
      <span class="reveal-rule" aria-hidden="true"></span>
      <h1>
        <span class="reveal-line" style="--i:0"><span>Час тишины</span></span>
        <span class="reveal-line" style="--i:1"><span>в спокойном</span></span>
        <span class="reveal-line" style="--i:2"><span>темпе</span></span>
      </h1>
      ${rating}
      <p class="hero-lead reveal-after">Выберите вид массажа и удобное время. Мы перезвоним и подтвердим визит.</p>
      <div class="hero-actions reveal-after">
        <a class="btn" href="zapis.html">Записаться</a>
        <a class="btn btn-ghost" href="#vidy">Виды массажа</a>
      </div>
    </div>
    ${breathSvg}
  </div>
</section>

<section class="about">
  <div class="wrap">
    <div>
      <h2>О кабинете</h2>
      <p class="about-text">${t(d.about)}</p>
      ${d.license ? `<p class="about-text">${t(d.license)}</p>` : ''}
    </div>
    <div class="photo"><mark class="ph">[фото кабинета]</mark></div>
  </div>
</section>

<section class="services" id="vidy">
  <div class="wrap">
    <div class="section-head">
      <h2>Виды массажа</h2>
      <p>Длительность и стоимость каждого сеанса.</p>
    </div>
    <ul class="cards stagger">
      ${d.services.slice(0, 3).map(card).join('\n      ')}
    </ul>
    <div class="services-more"><a class="btn btn-ghost" href="vidy-massazha.html">Все виды массажа</a></div>
  </div>
</section>

<section class="cta">
  <div class="wrap">
    <h2>Запись на массаж</h2>
    <p>Оставьте имя и телефон. Мы перезвоним, чтобы подтвердить день и время.</p>
    <a class="btn" href="zapis.html">Выбрать время</a>
  </div>
</section>

<section class="contacts" id="kontakty">
  <dl class="wrap">
    <div><dt>Адрес</dt><dd>${t(d.address)}</dd></div>
    <div><dt>Часы работы</dt><dd>${t(d.hours)}</dd></div>
    <div><dt>Телефон</dt><dd>${phone}</dd></div>
  </dl>
</section>
${foot}`;

const vidy = `${head('Виды массажа — ' + brandTitle, 'vidy')}
<div class="page-head">
  <div class="wrap">
    <h1>Виды массажа</h1>
    <p>Все сеансы, их длительность и стоимость.</p>
  </div>
</div>
<section class="list-section">
  <div class="wrap">
    <ul class="cards stagger">
      ${d.services.map(card).join('\n      ')}
    </ul>
    <div class="services-more"><a class="btn" href="zapis.html">Записаться</a></div>
  </div>
</section>
${foot}`;

const chip = (label, value) => `<label class="chip"><input type="radio" name="service" value="${esc(value)}"><span>${t(label)}</span></label>`;
const zapis = `${head('Запись на массаж — ' + brandTitle, 'zapis')}
<div class="page-head">
  <div class="wrap">
    <h1>Запись на массаж</h1>
  </div>
</div>
<div class="wrap form-wrap">
  <div class="form-side">
    <p>Выберите вид массажа и удобное время. Мы перезвоним, чтобы подтвердить запись.</p>
    <p>Телефон: ${phone}<br>Часы работы: ${t(d.hours)}</p>
  </div>
  <form id="zapis-form" novalidate>
    <fieldset class="field" data-field="service">
      <legend>Вид массажа <span class="req">*</span></legend>
      <div class="chips">
        ${d.services.map((s, i) => chip(s.name, 'service-' + (i + 1))).join('\n        ')}
        ${chip('Не знаю, подскажите', 'ne-znayu')}
      </div>
      <p class="err">Выберите вид массажа или «Не знаю».</p>
    </fieldset>
    <div class="row">
      <div class="field" data-field="date">
        <label class="lbl" for="f-date">Удобный день <span class="req">*</span></label>
        <input type="date" id="f-date" name="date" required>
        <p class="err">Выберите день, не раньше сегодняшнего.</p>
      </div>
      <div class="field" data-field="time">
        <label class="lbl" for="f-time">Удобное время <span class="req">*</span></label>
        <input type="time" id="f-time" name="time" step="900" required>
        <p class="err">Укажите время.</p>
      </div>
    </div>
    <div class="row">
      <div class="field" data-field="name">
        <label class="lbl" for="f-name">Имя <span class="req">*</span></label>
        <input type="text" id="f-name" name="name" autocomplete="given-name" required>
        <p class="err">Напишите, как к вам обращаться.</p>
      </div>
      <div class="field" data-field="phone">
        <label class="lbl" for="f-phone">Телефон <span class="req">*</span></label>
        <input type="tel" id="f-phone" name="phone" autocomplete="tel" inputmode="tel" placeholder="+7 900 000-00-00" required>
        <p class="err">Номер должен содержать не меньше 10 цифр.</p>
      </div>
    </div>
    <div>
      <label class="lbl" for="f-comment">Комментарий</label>
      <textarea id="f-comment" name="comment" maxlength="300"></textarea>
      <p class="hint">Только про время и удобство: когда лучше позвонить, можно ли перенести.</p>
    </div>
    <div class="form-foot">
      <button class="btn" type="submit">Отправить заявку</button>
      <small>Нажимая кнопку, вы соглашаетесь на обратный звонок.</small>
    </div>
  </form>
</div>
${foot}`;

const prinyato = `${head('Заявка принята (макет)', 'done')}
<section class="done">
  <div class="wrap">
    <svg class="done-mark" viewBox="0 0 88 88" aria-hidden="true">
      <circle cx="44" cy="44" r="42" fill="#7A9E8E" fill-opacity="0.18"/>
      <circle cx="44" cy="44" r="28" fill="#7A9E8E"/>
      <path d="M33 44.5l7.5 7.5L56 36.5" fill="none" stroke="#F4F1EC" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <h1>Заявка принята (макет)</h1>
    <p>В рабочей версии здесь будет подтверждение: мы перезвоним в часы работы кабинета.</p>
    <a class="btn btn-ghost" href="index.html">На главную</a>
  </div>
</section>
${foot}`;

for (const [f, html] of Object.entries({ 'index.html': index, 'vidy-massazha.html': vidy, 'zapis.html': zapis, 'prinyato.html': prinyato })) {
  writeFileSync(new URL('./site/' + f, import.meta.url), html);
}
console.log('ok');
