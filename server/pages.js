// HTML-оболочки страниц. Содержимое списков подгружает public/app.js; до загрузки видны скелетоны.

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const MENU = [
  { href: '/', label: 'Список', page: 'list' },
  { href: '/filters', label: 'Фильтры', page: 'filters' },
  { href: '/makety', label: 'Макеты', page: 'makety' },
  { href: '/settings', label: 'Настройки', page: 'settings' },
];

const ASSET_VERSION = Date.now().toString(36);

function head(title, theme) {
  return `<!doctype html>
<html lang="ru" data-theme="${theme === 'dark' ? 'dark' : 'light'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)} · Поиск клиентов</title>
<link rel="stylesheet" href="/app.css?v=${ASSET_VERSION}">
<script src="/app.js?v=${ASSET_VERSION}" defer></script>
</head>`;
}

function menu(active) {
  const items = MENU.map((m) => `<a href="${m.href}" data-nav class="nav-link${m.page === active ? ' is-active' : ''}"${m.page === active ? ' aria-current="page"' : ''}>${m.label}</a>`).join('');
  return `<header class="topbar">
  <a href="/" data-nav class="brand" aria-label="Список"><span class="brand-dot"></span></a>
  <nav class="nav">${items}<form method="post" action="/logout" class="nav-logout"><button type="submit" class="nav-link">Выйти</button></form></nav>
</header>
<div class="progress" hidden><span></span></div>`;
}

function skeletonRows(n) {
  return Array.from({ length: n }, () => '<div class="sk sk-row"></div>').join('');
}

const BODIES = {
  list: () => `<section class="block" id="search-block">
    <div class="sk sk-line" style="width:60%"></div>
    <div class="sk sk-btn"></div>
  </section>
  <section class="block" id="job-block" hidden></section>
  <section class="block">
    <div class="chips" id="category-chips" role="group" aria-label="Категория">
      <button class="chip is-on" data-category="">Все</button>
      <button class="chip" data-category="site">Создание сайта</button>
      <button class="chip" data-category="card">Создание визитки</button>
      <button class="chip" data-category="upgrade">Доработка</button>
    </div>
    <label class="switch-row"><input type="checkbox" id="show-skipped"> <span>Показать пропущенные</span> <span class="muted" id="hidden-count"></span></label>
  </section>
  <section id="list" class="list" aria-live="polite">${skeletonRows(6)}</section>
  <p class="osm-credit">Данные: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></p>`,
  filters: () => `<form id="filters-form" class="stack" novalidate>
    <fieldset class="block"><legend>Ниша</legend><div class="tiles" id="f-niche">${skeletonRows(1)}</div></fieldset>
    <fieldset class="block"><legend>Город</legend><div class="tiles" id="f-city">${skeletonRows(1)}</div></fieldset>
    <fieldset class="block"><legend>Количество</legend><div class="tiles" id="f-amount">${skeletonRows(1)}</div></fieldset>
    <fieldset class="block"><legend>Карты</legend><div class="toggles" id="f-sources">${skeletonRows(1)}</div></fieldset>
    <div class="msg" id="filters-msg" role="status" hidden></div>
    <button type="submit" class="btn btn-red btn-wide" id="filters-save">Сохранить</button>
  </form>`,
  makety: () => `<section class="block">
    <div class="chips" id="task-chips" role="group" aria-label="Статус">
      <button class="chip is-on" data-status="">Все</button>
      <button class="chip" data-status="queued">В очереди</button>
      <button class="chip" data-status="built">Собран</button>
      <button class="chip" data-status="error">Ошибка</button>
    </div>
  </section>
  <div class="msg" id="tasks-msg" role="status" hidden></div>
  <section id="tasks" class="list">${skeletonRows(4)}</section>`,
  settings: (theme) => `<section class="block">
    <h2 class="h2">Фон</h2>
    <div class="tiles" id="theme-tiles">
      <button type="button" class="tile${theme !== 'dark' ? ' is-on' : ''}" data-theme-value="light" aria-pressed="${theme !== 'dark'}">Белый</button>
      <button type="button" class="tile${theme === 'dark' ? ' is-on' : ''}" data-theme-value="dark" aria-pressed="${theme === 'dark'}">Чёрный</button>
    </div>
    <div class="msg" id="theme-msg" role="status" hidden></div>
  </section>
  <section class="block">
    <form method="post" action="/logout"><button type="submit" class="btn btn-black btn-wide">Выйти</button></form>
  </section>`,
};

const TITLES = { list: 'Список', filters: 'Фильтры', makety: 'Макеты', settings: 'Настройки' };

/** Страница с меню. */
export function renderPage(page, theme) {
  return `${head(TITLES[page], theme)}
<body data-page="${page}">
${menu(page)}
<main class="page" id="main">
  <h1 class="h1">${TITLES[page]}</h1>
  ${BODIES[page](theme)}
</main>
<dialog id="dialog" class="dialog"><div class="dialog-body"></div></dialog>
</body></html>`;
}

/** Страница входа: точка-логотип разворачивается в полный экран, затем появляется форма. */
export function renderLogin(theme, { configured }) {
  const form = configured
    ? `<form id="login-form" class="login-form" method="post" action="/login">
        <h1 class="h1">Поиск клиентов</h1>
        <label class="field"><span>Пароль</span><input type="password" name="password" autocomplete="current-password" required autofocus></label>
        <div class="msg msg-error" id="login-msg" role="alert" hidden></div>
        <button type="submit" class="btn btn-red btn-wide">Войти</button>
      </form>`
    : `<form id="hash-form" class="login-form">
        <h1 class="h1">Пароль ещё не задан</h1>
        <p>В Render нет переменной <code>PASSWORD_HASH</code>. Придумай пароль, нажми «Сделать хэш», скопируй строку и вставь её в Render как значение <code>PASSWORD_HASH</code>.</p>
        <label class="field"><span>Новый пароль (не меньше 8 символов)</span><input type="password" name="password" autocomplete="new-password" minlength="8" required></label>
        <div class="msg" id="hash-msg" role="status" hidden></div>
        <button type="submit" class="btn btn-red btn-wide">Сделать хэш</button>
      </form>`;
  return `${head('Вход', theme)}
<body data-page="login" class="login-body">
<div class="login-intro" aria-hidden="true"><span class="login-dot"></span></div>
<main class="login-main">${form}</main>
</body></html>`;
}
