// Собирает статичные страницы макета из data/flower-5.json в папку site/.
// Запуск: node mockups/flower-5/build.mjs. На страницах JSON не читается.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const d = JSON.parse(readFileSync(join(root, "data/flower-5.json"), "utf8"));
const out = join(root, "site");

const isPh = (v) => typeof v !== "string" || v.trim() === "" || /^\[.*\]$/.test(v.trim());
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Текст из данных: всё в квадратных скобках подсвечивается.
const t = (s) => esc(s).replace(/\[[^\]]*\]/g, (m) => `<mark class="ph">${m}</mark>`);
const attr = (s) => esc(s);

const PAGES = [
  { id: "home", path: "index.html", title: "Главная" },
  { id: "catalog", path: "catalog/index.html", title: "Каталог" },
  { id: "zakaz", path: "zakaz/index.html", title: "Заказать букет" },
  { id: "otzyvy", path: "otzyvy/index.html", title: "Отзывы" },
];

const CSS = `
:root{--bg:#f7f2e8;--surface:#fffdf8;--ink:#1f2a22;--muted:#5b6459;--accent:#24432f;--accent-ink:#fff;--line:#e2d9c6;--ph:#ffe58a;--err:#a1271b;
--serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Times New Roman",serif;--sans:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
*{box-sizing:border-box}
[hidden]{display:none !important}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 var(--sans);overflow-x:hidden}
img{max-width:100%}
h1,h2,h3{font-family:var(--serif);font-weight:600;line-height:1.15;margin:0 0 .5em;color:var(--accent)}
h1{font-size:clamp(2rem,7vw,3.4rem)}
h2{font-size:clamp(1.55rem,4.5vw,2.2rem)}
h3{font-size:1.2rem}
p{margin:0 0 1em}
a{color:var(--accent)}
.wrap{max-width:1120px;margin:0 auto;padding:0 16px}
mark.ph{background:var(--ph);color:#3b2f00;padding:0 .2em;border-radius:3px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.notice{background:var(--accent);color:var(--accent-ink);font-size:.9rem;text-align:center;padding:8px 16px}
.notice mark.ph{font-weight:600}
header.top{background:var(--surface);border-bottom:1px solid var(--line)}
.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px}
.brand{font-family:var(--serif);font-size:1.3rem;font-weight:600;text-decoration:none;color:var(--accent);min-height:48px;display:flex;align-items:center}
.menu-btn{display:none;align-items:center;gap:8px;min-height:48px;min-width:48px;padding:0 16px;border:1px solid var(--accent);background:transparent;color:var(--accent);border-radius:999px;font:inherit;font-weight:600;cursor:pointer}
nav.main ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px}
nav.main a{display:flex;align-items:center;min-height:48px;padding:0 14px;border-radius:999px;text-decoration:none;color:var(--ink);font-weight:500}
nav.main a:hover{background:#efe7d6}
nav.main a[aria-current="page"]{background:var(--accent);color:var(--accent-ink)}
.panel-head{display:none}
.scrim{position:fixed;inset:0;background:rgba(20,28,22,.45);z-index:30}
@media (max-width:1023.98px){
  .no-js .bar{flex-wrap:wrap;padding-top:8px;padding-bottom:8px}
  .no-js nav.main{width:100%}
  .js .menu-btn{display:inline-flex}
  .js nav.main{position:fixed;top:0;right:0;bottom:0;width:min(86vw,340px);background:var(--surface);z-index:40;padding:16px;transform:translateX(105%);visibility:hidden;transition:transform .3s cubic-bezier(.23,1,.32,1),visibility 0s linear .3s;box-shadow:-8px 0 30px rgba(0,0,0,.15);overflow-y:auto}
  .js nav.main.open{transform:none;visibility:visible;transition:transform .3s cubic-bezier(.23,1,.32,1)}
  .js nav.main ul{flex-direction:column}
  .js .panel-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-family:var(--serif);font-size:1.2rem;color:var(--accent)}
}
.close-btn{min-width:48px;min-height:48px;border:0;background:transparent;font-size:1.8rem;line-height:1;cursor:pointer;color:var(--ink);border-radius:50%}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:.4em;min-height:52px;padding:12px 24px;border-radius:999px;border:2px solid var(--accent);background:var(--accent);color:var(--accent-ink);font:inherit;font-weight:600;text-decoration:none;cursor:pointer;text-align:center}
.btn:hover{filter:brightness(1.12)}
.btn.ghost{background:transparent;color:var(--accent)}
.btn.off{background:var(--surface);color:var(--muted);border-color:var(--line);cursor:default;filter:none}
.btn-row{display:flex;flex-wrap:wrap;gap:12px}
.btn-row .btn{flex:1 1 220px}
section{padding:48px 0}
.lead{font-size:1.15rem;color:var(--muted);max-width:40em}
.hero{padding:32px 0 48px}
.hero-grid{display:grid;gap:24px}
.order-card{background:var(--surface);border:1px solid var(--line);border-radius:24px;padding:28px 22px}
.order-card .btn{width:100%;font-size:1.1rem;min-height:60px}
.photo{aspect-ratio:4/5;border:2px dashed #b9ae95;border-radius:24px;display:flex;align-items:center;justify-content:center;text-align:center;padding:16px;background:repeating-linear-gradient(135deg,#f1ead9 0 14px,#f6f0e2 14px 28px);color:var(--muted)}
.photo.wide{aspect-ratio:3/2}
.contact-strip{padding:0 0 16px}
.about-list{list-style:none;padding:0;margin:0;display:grid;gap:12px}
.about-list li{background:var(--surface);border-left:4px solid var(--accent);padding:14px 18px;border-radius:0 12px 12px 0}
.cats{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))}
.cat{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:20px}
.cat .price{font-weight:600;margin:0 0 .4em}
.cat .note{color:var(--muted);margin:0}
.info{display:grid;gap:16px}
.info dl{margin:0;display:grid;gap:14px;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:20px}
.info dt{font-size:.85rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.info dd{margin:2px 0 0;font-size:1.08rem}
.copy-status{min-height:1.5em;color:var(--accent);font-weight:600;margin:8px 0 0}
.grid{display:grid;gap:20px;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr))}
.card{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:10px}
.card .photo{border-radius:14px}
.card h3{margin:4px 0 0}
.card .price{margin:0;font-weight:600}
.review{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:22px;margin:0}
.review blockquote{margin:0 0 12px;font-family:var(--serif);font-size:1.15rem}
.review figcaption{color:var(--muted)}
.back{display:inline-flex;align-items:center;min-height:48px;padding:0 6px;font-weight:600;text-decoration:none;margin-top:16px}
.page-head{padding:24px 0 8px}
footer{background:var(--accent);color:#e8efe9;padding:40px 0 28px;margin-top:32px}
footer a{color:#fff}
footer .cols{display:grid;gap:24px}
footer ul{list-style:none;padding:0;margin:0}
footer li a{display:inline-flex;align-items:center;min-height:48px}
footer .fname{font-family:var(--serif);font-size:1.3rem;color:#fff;margin:0 0 8px}
footer mark.ph{color:#3b2f00}
footer small{display:block;margin-top:24px;opacity:.8}
form .step{border:0;margin:0 0 24px;padding:0}
form legend{font-family:var(--serif);font-size:1.4rem;color:var(--accent);font-weight:600;margin-bottom:12px;padding:0}
.steps-info{color:var(--muted);font-weight:600;margin-bottom:8px}
.choices{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}
.choice{display:flex;align-items:center;gap:12px;min-height:56px;padding:10px 16px;background:var(--surface);border:2px solid var(--line);border-radius:14px;cursor:pointer}
.choice:has(input:checked){border-color:var(--accent)}
.choice input{width:22px;height:22px;accent-color:var(--accent);margin:0;flex:none}
.field{margin-bottom:18px}
.field label,.field .lbl{display:block;font-weight:600;margin-bottom:6px}
.field input[type=text],.field input[type=tel],.field input[type=datetime-local],.field textarea{width:100%;min-height:52px;padding:12px 14px;border:2px solid var(--line);border-radius:12px;background:var(--surface);font:inherit;color:var(--ink)}
.field textarea{min-height:96px;resize:vertical}
.field input:focus,.field textarea:focus{outline:3px solid #9cc2a8;outline-offset:1px;border-color:var(--accent)}
.hint{color:var(--muted);font-size:.92rem;margin:4px 0 0}
.err{color:var(--err);font-weight:600;margin:6px 0 0;min-height:0}
.form-card{background:var(--surface);border:1px solid var(--line);border-radius:24px;padding:24px 18px;max-width:720px}
.form-card .choice,.form-card .field input,.form-card .field textarea{background:#fff}
.form-nav{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between}
.form-nav .btn{flex:1 1 180px}
.js .reveal{opacity:0;transform:translateY(20px);transition:opacity .5s ease-out,transform .5s ease-out}
.js .reveal.in{opacity:1;transform:none}
@media (min-width:760px){
  .hero-grid{grid-template-columns:1.2fr .8fr;align-items:center}
  .info{grid-template-columns:1fr 1fr}
  footer .cols{grid-template-columns:1.4fr 1fr 1fr}
  .form-card{padding:32px}
  .about-list{grid-template-columns:repeat(3,1fr)}
}
@media (min-width:1024px){ .menu-btn{display:none !important} body{font-size:18px} }
@media (prefers-reduced-motion:no-preference){ html{scroll-behavior:smooth} @view-transition{navigation:auto} }
@media (prefers-reduced-motion:reduce){ *,*::before,*::after{transition:none !important;animation:none !important} .js .reveal{opacity:1;transform:none} }
`;

const JS = `
(function(){
var h=document.documentElement;h.classList.remove('no-js');h.classList.add('js');
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
document.addEventListener('DOMContentLoaded',function(){
  var btn=document.querySelector('.menu-btn'),nav=document.getElementById('menu'),scrim=document.querySelector('.scrim'),closeB=document.querySelector('.close-btn');
  function openM(){nav.classList.add('open');scrim.hidden=false;btn.setAttribute('aria-expanded','true');document.body.style.overflow='hidden';closeB.focus();}
  function closeM(f){nav.classList.remove('open');scrim.hidden=true;btn.setAttribute('aria-expanded','false');document.body.style.overflow='';if(f)btn.focus();}
  if(btn&&nav){
    btn.addEventListener('click',openM);closeB.addEventListener('click',function(){closeM(true)});scrim.addEventListener('click',function(){closeM(true)});
    nav.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){closeM(false)})});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open'))closeM(true)});
    window.matchMedia('(min-width:1024px)').addEventListener('change',function(m){if(m.matches)closeM(false)});
  }
  var els=document.querySelectorAll('.reveal');
  if(reduce||!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});}
  else{var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}})},{rootMargin:'0px 0px -8% 0px'});els.forEach(function(e){io.observe(e)});}
  document.querySelectorAll('[data-copy]').forEach(function(b){
    b.hidden=false;var st=document.getElementById(b.getAttribute('aria-describedby'));
    b.addEventListener('click',function(){
      var v=b.getAttribute('data-copy');
      function ok(){if(st)st.textContent='Телефон скопирован';}
      function fallback(){var ta=document.createElement('textarea');ta.value=v;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');ok();}catch(err){if(st)st.textContent='Не получилось скопировать';}document.body.removeChild(ta);}
      if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(v).then(ok,fallback);}else{fallback();}
    });
  });
  document.querySelectorAll('a.back').forEach(function(a){a.addEventListener('click',function(e){
    try{if(document.referrer&&new URL(document.referrer).origin===location.origin&&history.length>1){e.preventDefault();history.back();}}catch(err){/* обычный переход по ссылке */}
  })});
});
})();
`;

function page({ id, depth, title, body, extraJs = "" }) {
  const up = depth ? "../" : "";
  const nav = PAGES.map((p) => `<li><a href="${up}${p.path}"${p.id === id ? ' aria-current="page"' : ""}>${p.title}</a></li>`).join("");
  const foot = PAGES.map((p) => `<li><a href="${up}${p.path}">${p.title}</a></li>`).join("");
  const phoneLine = isPh(d.phone) ? t(d.phone) : `<a href="tel:${attr(d.phone.replace(/[^+\d]/g, ""))}">${t(d.phone)}</a>`;
  const ig = isPh(d.messengers?.instagram) ? t(d.messengers?.instagram ?? "[ссылка]") : `<a href="${attr(d.messengers.instagram)}" rel="noopener">Instagram</a>`;
  return `<!doctype html>
<html lang="ru" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)} — ${esc(d.name)}</title>
<style>${CSS}</style>
<script>${JS}</script>
</head>
<body>
<div class="notice">Макет для ${t(d.name)} — не для публикации</div>
<header class="top">
  <div class="wrap bar">
    <a class="brand" href="${up}index.html">${t(d.name)}</a>
    <button class="menu-btn" type="button" aria-controls="menu" aria-expanded="false">Меню</button>
    <nav class="main" id="menu" aria-label="Разделы сайта">
      <div class="panel-head"><span>Разделы</span><button class="close-btn" type="button" aria-label="Закрыть меню">×</button></div>
      <ul>${nav}</ul>
    </nav>
  </div>
</header>
<div class="scrim" hidden></div>
<main>
${body}
</main>
<footer>
  <div class="wrap cols">
    <div>
      <p class="fname">${t(d.name)}</p>
      <p>${t(d.type)}, ${t(d.city)}<br>${t(d.address)}</p>
      <p>Телефон: ${phoneLine}<br>Часы: ${t(d.hours)}<br>Instagram: ${ig}</p>
    </div>
    <div>
      <p class="fname">Страницы</p>
      <ul>${foot}<li><a href="${up}prinyato.html">Заявка принята</a></li></ul>
    </div>
  </div>
  <div class="wrap"><small>Макет для ${t(d.name)} — не для публикации</small></div>
</footer>
${extraJs ? `<script>${extraJs}</script>` : ""}
</body>
</html>
`;
}

function contactButtons() {
  const items = [];
  const phone = d.phone;
  if (phone !== undefined) {
    items.push(isPh(phone)
      ? `<span class="btn off" aria-disabled="true">Позвонить · ${t(phone)}</span>`
      : `<a class="btn" href="tel:${attr(phone.replace(/[^+\d]/g, ""))}">Позвонить</a>`);
  }
  for (const [key, label] of [["whatsapp", "WhatsApp"], ["telegram", "Telegram"]]) {
    const v = d.messengers?.[key];
    if (v === undefined) continue;
    items.push(isPh(v)
      ? `<span class="btn ghost off" aria-disabled="true">${label} · ${t(v)}</span>`
      : `<a class="btn ghost" href="${attr(v)}" rel="noopener">${label}</a>`);
  }
  return items.length ? `<div class="btn-row">${items.join("")}</div>` : "";
}

const twoGis = `https://2gis.ru/search/${encodeURIComponent(`${d.city} ${d.address}`)}`;

const home = `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="order-card reveal">
      <h1>Заказать букет</h1>
      <p class="lead">${t(d.type)} в городе ${t(d.city)}. Оставьте заявку в три шага: что нужно, когда и как с вами связаться.</p>
      <a class="btn" href="zakaz/index.html">Заказать букет</a>
    </div>
    <div class="photo reveal" role="img" aria-label="Место под фото букета"><mark class="ph">[фото букета]</mark></div>
  </div>
</section>
<div class="contact-strip"><div class="wrap reveal">${contactButtons()}</div></div>
<section id="about">
  <div class="wrap">
    <h2 class="reveal">О магазине</h2>
    <ul class="about-list">${d.about.map((a) => `<li class="reveal">${t(a)}</li>`).join("")}</ul>
  </div>
</section>
<section id="cats">
  <div class="wrap">
    <h2 class="reveal">Что у нас можно заказать</h2>
    <div class="cats">${d.services.map((s) => `<article class="cat reveal"><h3>${t(s.name)}</h3><p class="price">от ${t(s.price_from)}</p><p class="note">${t(s.note)}</p></article>`).join("")}</div>
    <p class="reveal" style="margin-top:20px"><a class="btn ghost" href="catalog/index.html">Смотреть каталог</a></p>
  </div>
</section>
<section id="contacts">
  <div class="wrap">
    <h2 class="reveal">Адрес, часы и доставка</h2>
    <div class="info">
      <dl class="reveal">
        <div><dt>Адрес</dt><dd>${t(d.city)}, ${t(d.address)}</dd></div>
        <div><dt>Часы работы</dt><dd>${t(d.hours)}</dd></div>
        <div><dt>Телефон</dt><dd>${t(d.phone)}</dd></div>
      </dl>
      <dl class="reveal">
        <div><dt>Доставка</dt><dd>${t(d.delivery)}</dd></div>
      </dl>
    </div>
    <div class="btn-row reveal" style="margin-top:20px">
      <a class="btn" href="${attr(twoGis)}" rel="noopener" target="_blank">Открыть в 2ГИС</a>
      <button class="btn ghost" type="button" data-copy="${attr(d.phone)}" aria-describedby="copy-status" hidden>Скопировать телефон</button>
    </div>
    <p class="copy-status" id="copy-status" role="status" aria-live="polite"></p>
  </div>
</section>`;

const catItems = d.catalog.filter((c) => !isPh(c.name));
const cards = (catItems.length ? catItems : Array.from({ length: 4 }, () => ({ name: "[вставить букет]", price: "[вставить]", photo: "[фото букета]" })))
  .map((c) => `<article class="card reveal"><div class="photo" role="img" aria-label="Место под фото"><mark class="ph">${esc(isPh(c.photo) ? c.photo : "[фото букета]")}</mark></div><h3>${t(c.name)}</h3><p class="price">${t(c.price)}</p></article>`).join("");

const catalog = `
<section class="page-head"><div class="wrap">
  <h1>Каталог</h1>
  <p class="lead">Букеты и композиции. Понравился вариант — оформите заявку, флорист соберёт похожий.</p>
</div></section>
<section style="padding-top:16px"><div class="wrap">
  <div class="grid">${cards}</div>
  <p style="margin-top:28px"><a class="btn" href="../zakaz/index.html">Заказать букет</a></p>
  <a class="back" href="../index.html">← Назад</a>
</div></section>`;

const realReviews = d.reviews.filter((r) => !isPh(r.text));
const revs = (realReviews.length ? realReviews : Array.from({ length: 3 }, () => ({ author: "[имя]", text: "[вставить отзыв]" })))
  .map((r) => `<figure class="review reveal"><blockquote>${t(r.text)}</blockquote><figcaption>${t(r.author)}${!isPh(r.text) && r.rating ? ` · оценка ${esc(r.rating)} из 5` : ""}</figcaption></figure>`).join("");

const otzyvy = `
<section class="page-head"><div class="wrap">
  <h1>Отзывы</h1>
  <p class="lead">Отзывы покупателей приведены дословно.</p>
</div></section>
<section style="padding-top:16px"><div class="wrap">
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))">${revs}</div>
  <a class="back" href="../index.html">← Назад</a>
</div></section>`;

const kinds = ["Букет", "Композиция", "Горшечное растение", "Другое"];
const zakaz = `
<section class="page-head"><div class="wrap">
  <h1>Заказать букет</h1>
  <p class="lead">Три коротких шага. Флорист перезвонит и обсудит детали.</p>
</div></section>
<section style="padding-top:8px"><div class="wrap">
  <form class="form-card" id="order" action="../prinyato.html" method="get">
    <p class="steps-info" id="steps-info" hidden>Шаг <span id="step-n">1</span> из 3</p>
    <fieldset class="step" data-step="1">
      <legend>1. Что нужно</legend>
      <div class="choices" role="radiogroup" aria-describedby="err-kind">
        ${kinds.map((k, i) => `<label class="choice"><input type="radio" id="kind-${i}" data-field="kind" value="${k}"> ${k}</label>`).join("")}
      </div>
      <p class="err" id="err-kind" aria-live="polite"></p>
    </fieldset>
    <fieldset class="step" data-step="2">
      <legend>2. Когда и на какой бюджет</legend>
      <div class="field">
        <label for="when">Дата и время</label>
        <input type="datetime-local" id="when" required aria-describedby="err-when">
        <p class="err" id="err-when" aria-live="polite"></p>
      </div>
      <div class="field">
        <span class="lbl" id="budget-lbl">Бюджет</span>
        <div class="choices" role="radiogroup" aria-labelledby="budget-lbl">
          ${[1, 2, 3].map((i) => `<label class="choice"><input type="radio" id="budget-${i}" data-field="budget" value="${i}"> <mark class="ph">[вставить диапазон]</mark></label>`).join("")}
        </div>
      </div>
      <div class="field">
        <label for="reason">Повод <span style="font-weight:400;color:var(--muted)">— необязательно</span></label>
        <textarea id="reason" maxlength="300"></textarea>
        <p class="hint">День рождения, свидание, извинение — что поможет флористу.</p>
      </div>
    </fieldset>
    <fieldset class="step" data-step="3">
      <legend>3. Как с вами связаться</legend>
      <div class="field">
        <label for="cname">Имя</label>
        <input type="text" id="cname" autocomplete="name" required aria-describedby="err-name">
        <p class="err" id="err-name" aria-live="polite"></p>
      </div>
      <div class="field">
        <label for="cphone">Телефон</label>
        <input type="tel" id="cphone" autocomplete="tel" inputmode="tel" required pattern="(\\D*\\d){10,}\\D*" aria-describedby="err-phone">
        <p class="hint">Не меньше 10 цифр.</p>
        <p class="err" id="err-phone" aria-live="polite"></p>
      </div>
    </fieldset>
    <div class="form-nav">
      <button class="btn ghost" type="button" id="prev" hidden>← Назад</button>
      <button class="btn" type="button" id="next" hidden>Дальше</button>
      <button class="btn" type="submit" id="send">Отправить заявку</button>
    </div>
  </form>
  <a class="back" href="../index.html">← Назад</a>
</div></section>`;

// Поля формы без name: при отправке в адрес страницы ничего не попадает.
const zakazJs = `
(function(){
var f=document.getElementById('order');if(!f)return;
var steps=[].slice.call(f.querySelectorAll('.step')),cur=0;
var prev=document.getElementById('prev'),next=document.getElementById('next'),send=document.getElementById('send');
var info=document.getElementById('steps-info'),num=document.getElementById('step-n');
info.hidden=false;f.noValidate=true;
// Радиокнопки без name не образуют группу: снимаем соседние вручную.
f.querySelectorAll('input[type=radio]').forEach(function(r){r.addEventListener('change',function(){
  f.querySelectorAll('input[data-field="'+r.getAttribute('data-field')+'"]').forEach(function(o){if(o!==r)o.checked=false;});
  if(r.getAttribute('data-field')==='kind')setErr('err-kind','');
});});
function setErr(id,msg){var e=document.getElementById(id);e.textContent=msg;}
function digits(v){return (v.match(/\\d/g)||[]).length;}
function check(i){
  var ok=true,first=null;
  if(i===0){var c=f.querySelector('input[data-field="kind"]:checked');if(!c){setErr('err-kind','Выберите, что нужно');ok=false;first=f.querySelector('#kind-0');}else setErr('err-kind','');}
  if(i===1){var w=document.getElementById('when');if(!w.value){setErr('err-when','Укажите дату и время');ok=false;first=w;}else setErr('err-when','');}
  if(i===2){var n=document.getElementById('cname'),p=document.getElementById('cphone');
    if(!n.value.trim()){setErr('err-name','Введите имя');ok=false;first=first||n;}else setErr('err-name','');
    if(digits(p.value)<10){setErr('err-phone',p.value.trim()?'В номере меньше 10 цифр':'Введите телефон');ok=false;first=first||p;}else setErr('err-phone','');}
  if(first)first.focus();
  return ok;
}
function show(i){cur=i;steps.forEach(function(s,k){s.hidden=k!==i;});prev.hidden=i===0;next.hidden=i===steps.length-1;send.hidden=i!==steps.length-1;num.textContent=String(i+1);
  var l=steps[i].querySelector('legend');if(l){l.setAttribute('tabindex','-1');l.focus({preventScroll:true});}
  f.scrollIntoView({block:'start'});}
next.addEventListener('click',function(){if(check(cur))show(cur+1);});
prev.addEventListener('click',function(){show(cur-1);});
f.addEventListener('submit',function(e){e.preventDefault();for(var i=0;i<steps.length;i++){if(!check(i)){show(i);check(i);return;}}location.href='../prinyato.html';});
steps.forEach(function(s,k){s.hidden=k!==0;});prev.hidden=true;next.hidden=false;send.hidden=true;
})();
`;

const prinyato = `
<section class="page-head"><div class="wrap">
  <h1>Заявка принята (макет)</h1>
  <p class="lead">В настоящей версии сайта заявка ушла бы в магазин, и флорист перезвонил бы по указанному номеру. Сейчас данные никуда не отправлены.</p>
  <div class="btn-row" style="max-width:560px">
    <a class="btn" href="index.html">На главную</a>
    <a class="btn ghost" href="catalog/index.html">В каталог</a>
  </div>
  <a class="back" href="index.html">← Назад</a>
</div></section>`;

const files = [
  ["index.html", page({ id: "home", depth: 0, title: "Цветочный магазин", body: home })],
  ["catalog/index.html", page({ id: "catalog", depth: 1, title: "Каталог", body: catalog })],
  ["zakaz/index.html", page({ id: "zakaz", depth: 1, title: "Заказать букет", body: zakaz, extraJs: zakazJs })],
  ["otzyvy/index.html", page({ id: "otzyvy", depth: 1, title: "Отзывы", body: otzyvy })],
  ["prinyato.html", page({ id: "none", depth: 0, title: "Заявка принята", body: prinyato })],
];
for (const [p, html] of files) {
  mkdirSync(dirname(join(out, p)), { recursive: true });
  writeFileSync(join(out, p), html);
}
console.log("ok:", files.map((f) => f[0]).join(", "));
