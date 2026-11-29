#!/usr/bin/env python3
"""Собирает статичные страницы site/ из data/flower-3.json.

Запуск: python3 build.py (из этой папки). Страницы — готовый HTML,
в браузере ничего из JSON не собирается.
"""
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
DATA = json.loads((ROOT / "data" / "flower-3.json").read_text(encoding="utf-8"))
OUT = ROOT / "site"


def is_ph(v):
    return isinstance(v, str) and v.strip().startswith("[")


def t(v, fallback):
    """Текст поля или подсвеченная заглушка."""
    if v is None or (isinstance(v, str) and not v.strip()):
        v = fallback
    s = html.escape(str(v))
    return s


def mark(text):
    """Оборачивает каждый [..] в подсвеченный span."""
    return re.sub(r"\[[^\]<>]+\]", lambda m: f'<span class="ph">{m.group(0)}</span>', text)


def f(v, fallback):
    return mark(t(v, fallback))


NAME = f(DATA.get("name"), "[вставить название]")
NAME_PLAIN = t(DATA.get("name"), "[вставить название]")
PHONE = DATA.get("phone", "")
PHONE_OK = bool(PHONE) and not is_ph(PHONE)
PHONE_DIGITS = re.sub(r"[^\d+]", "", PHONE) if PHONE_OK else ""
MSG = DATA.get("messengers", {}) or {}

PAGES = [
    ("index", "index.html", "Главная"),
    ("catalog", "catalog/index.html", "Каталог"),
    ("zakaz", "zakaz/index.html", "Заказать букет"),
    ("otzyvy", "otzyvy/index.html", "Отзывы"),
]

CSS = r"""
:root{--bg:#f6f1e8;--surface:#fffdf8;--ink:#1d2a22;--muted:#56625a;--green:#1f4a33;--green-2:#2d6a4a;--line:#e2d9c8;--ph-bg:#fff1a8;--ph-ink:#5a4300;--err:#a3261b;--radius:14px;--serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Times New Roman",serif;--sans:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none !important}
html{-webkit-text-size-adjust:100%}
@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}@view-transition{navigation:auto}}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 var(--sans);overflow-x:hidden}
img{max-width:100%}
a{color:var(--green)}
h1,h2,h3{font-family:var(--serif);font-weight:600;line-height:1.15;margin:0 0 .5em;color:var(--green)}
h1{font-size:clamp(2rem,7vw,3.4rem)}
h2{font-size:clamp(1.5rem,4.5vw,2.1rem)}
h3{font-size:1.2rem}
p{margin:0 0 1em}
.wrap{width:100%;max-width:1120px;margin:0 auto;padding:0 16px}
.ph{background:var(--ph-bg);color:var(--ph-ink);outline:2px dashed #d4a800;outline-offset:1px;border-radius:4px;padding:0 .25em;font-weight:600;overflow-wrap:anywhere}
.plate{background:var(--green);color:#fff;font-size:14px;text-align:center;padding:8px 16px}
.plate .ph{color:var(--ph-ink)}
header.top{background:var(--surface);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:20}
.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px}
.brand{font-family:var(--serif);font-size:1.3rem;font-weight:600;text-decoration:none;color:var(--green);min-height:48px;display:flex;align-items:center;min-width:0}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:12px 22px;border-radius:999px;border:2px solid var(--green);background:var(--green);color:#fff;font:600 1rem/1.2 var(--sans);text-decoration:none;cursor:pointer;text-align:center}
.btn:hover{background:var(--green-2);border-color:var(--green-2)}
.btn.ghost{background:transparent;color:var(--green)}
.btn.ghost:hover{background:#e9efe9}
.btn:focus-visible,a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid #c98a00;outline-offset:2px}
.menu-btn{display:none}
.nav ul{list-style:none;margin:0;padding:0;display:flex;gap:4px}
.nav a{display:flex;align-items:center;min-height:48px;padding:0 14px;border-radius:999px;text-decoration:none;color:var(--ink);font-weight:500}
.nav a:hover{background:#ece6da}
.nav a[aria-current=page]{background:var(--green);color:#fff}
.nav .close{display:none}
.scrim{display:none}
@media (max-width:1023.98px){
 .js .menu-btn{display:inline-flex}
 .js .nav{position:fixed;top:0;right:0;bottom:0;width:min(84vw,340px);background:var(--surface);box-shadow:-8px 0 30px rgba(0,0,0,.15);padding:16px;transform:translateX(100%);visibility:hidden;transition:transform .25s ease,visibility 0s .25s;z-index:40;overflow-y:auto}
 .js .nav.open{transform:none;visibility:visible;transition:transform .25s ease}
 .js .nav ul{flex-direction:column;margin-top:8px}
 .js .nav .close{display:inline-flex;margin-left:auto}
 .js .nav-head{display:flex}
 .js .scrim{display:block;position:fixed;inset:0;background:rgba(20,30,24,.45);z-index:30}
 html:not(.js) .top .wrap{flex-wrap:wrap;padding-bottom:8px}
 html:not(.js) .nav ul{flex-wrap:wrap}
}
.nav-head{display:none}
.back{display:inline-flex;align-items:center;min-height:48px;margin:16px 0 0;font-weight:600;text-decoration:none}
main{display:block}
section{padding:48px 0}
.hero{padding:40px 0 48px}
.order{background:var(--green);color:#fff;border-radius:24px;padding:32px 22px;display:grid;gap:20px}
.order h1,.order h2{color:#fff}
.order p{color:#e3ece5;font-size:1.1rem;max-width:36em}
.order .btn{background:#fff;color:var(--green);border-color:#fff;font-size:1.1rem;justify-self:start}
.order .btn:hover{background:#f1ede4}
.contacts{display:flex;flex-wrap:wrap;gap:12px;margin-top:20px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:20px}
.grid{display:grid;gap:16px;grid-template-columns:1fr}
@media (min-width:640px){.grid.two{grid-template-columns:1fr 1fr}.grid.cat{grid-template-columns:1fr 1fr}}
@media (min-width:1024px){.grid.cat{grid-template-columns:repeat(4,1fr)}.grid.three{grid-template-columns:repeat(3,1fr)}.order{padding:48px;grid-template-columns:1.4fr 1fr;align-items:end}}
.photo{aspect-ratio:4/5;border:2px dashed #c9bda6;border-radius:12px;background:repeating-linear-gradient(135deg,#efe7d8 0 12px,#f6f0e4 12px 24px);display:flex;align-items:center;justify-content:center;margin-bottom:14px;padding:12px;text-align:center}
.price{font-weight:700;color:var(--green)}
.info dt{font-weight:700;color:var(--muted);font-size:.9rem;text-transform:uppercase;letter-spacing:.04em;margin-top:14px}
.info dd{margin:2px 0 0;font-size:1.1rem}
ul.facts{padding-left:1.2em;margin:0}
footer.bottom{background:#1a2b21;color:#d9e2db;padding:36px 0 28px;margin-top:24px}
footer.bottom a{color:#fff;display:inline-flex;align-items:center;min-height:48px}
footer.bottom ul{list-style:none;margin:0 0 16px;padding:0;display:flex;flex-wrap:wrap;gap:0 20px}
footer.bottom .ph{color:var(--ph-ink)}
.small{font-size:.9rem;color:var(--muted)}
footer .small{color:#aebbb2}
.js .reveal{opacity:0;transform:translateY(20px);transition:opacity .5s ease,transform .5s ease}
.js .reveal.in{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none !important;animation:none !important;scroll-behavior:auto !important}.js .reveal{opacity:1;transform:none}}
blockquote{margin:0}
.stars{color:#b07d00;letter-spacing:2px}
/* форма */
.steps{display:flex;gap:8px;list-style:none;padding:0;margin:0 0 20px;flex-wrap:wrap}
.steps li{flex:1 1 0;min-width:0;padding:10px 12px;border-radius:10px;background:#ece6da;font-size:.9rem;font-weight:600;color:var(--muted)}
.steps li[aria-current=step]{background:var(--green);color:#fff}
fieldset{border:0;padding:0;margin:0 0 8px;min-width:0}
legend{font-family:var(--serif);font-size:1.4rem;color:var(--green);font-weight:600;margin-bottom:12px;padding:0}
.opt{display:flex;align-items:center;gap:12px;min-height:56px;padding:12px 16px;border:2px solid var(--line);border-radius:12px;background:var(--surface);margin-bottom:10px;cursor:pointer}
.opt:has(input:checked){border-color:var(--green);background:#eef4ef}
.opt input{width:22px;height:22px;accent-color:var(--green);flex:none}
label.f{display:block;font-weight:600;margin:14px 0 6px}
.opt-note{font-weight:400;color:var(--muted)}
input[type=text],input[type=tel],input[type=datetime-local],select,textarea{width:100%;min-height:52px;padding:12px 14px;border:2px solid var(--line);border-radius:12px;background:#fff;font:inherit;color:inherit}
textarea{min-height:100px;resize:vertical}
.err{color:var(--err);font-weight:600;margin:6px 0 0;font-size:.95rem}
[aria-invalid=true]{border-color:var(--err) !important}
.form-nav{display:flex;flex-wrap:wrap;gap:12px;margin-top:20px}
.budget-note{margin-top:6px}
"""

JS = r"""
(function(){
 var d=document,h=d.documentElement;h.classList.add('js');
 var btn=d.querySelector('.menu-btn'),nav=d.getElementById('nav'),scrim=d.querySelector('.scrim');
 function close(){if(!nav)return;nav.classList.remove('open');scrim.hidden=true;btn.setAttribute('aria-expanded','false');d.body.style.overflow='';}
 function open(){nav.classList.add('open');scrim.hidden=false;btn.setAttribute('aria-expanded','true');d.body.style.overflow='hidden';var c=nav.querySelector('.close');if(c)c.focus();}
 if(btn&&nav){btn.addEventListener('click',function(){nav.classList.contains('open')?close():open();});
  nav.querySelector('.close').addEventListener('click',function(){close();btn.focus();});
  scrim.addEventListener('click',close);
  nav.querySelectorAll('a').forEach(function(a){a.addEventListener('click',close);});
  d.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open')){close();btn.focus();}});
  window.matchMedia('(min-width:1024px)').addEventListener('change',function(m){if(m.matches)close();});}
 var rm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 var els=d.querySelectorAll('.reveal');
 if(rm||!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in');});}
 else{var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target);}});},{threshold:.12});els.forEach(function(e){io.observe(e);});}
 d.querySelectorAll('[data-copy]').forEach(function(b){b.hidden=false;b.addEventListener('click',function(){var v=b.getAttribute('data-copy'),l=b.textContent;
  function done(){b.textContent='Телефон скопирован';setTimeout(function(){b.textContent=l;},1800);}
  if(navigator.clipboard){navigator.clipboard.writeText(v).then(done,function(){});}});});
 d.querySelectorAll('a.back').forEach(function(a){a.addEventListener('click',function(e){try{if(d.referrer&&new URL(d.referrer).origin===location.origin&&history.length>1){e.preventDefault();history.back();}}catch(_){} });});
})();
"""


def head(title, depth):
    return f"""<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{title} — {NAME_PLAIN}</title>
<style>{CSS}</style>
</head>
<body>
"""


def header(cur, pre):
    items = "".join(
        f'<li><a href="{pre}{href}"{" aria-current=\"page\"" if key == cur else ""}>{label}</a></li>'
        for key, href, label in PAGES
    )
    return f"""<div class="plate">Макет для {NAME} — не для публикации</div>
<header class="top"><div class="wrap">
<a class="brand" href="{pre}index.html">{NAME}</a>
<button class="btn ghost menu-btn" type="button" aria-expanded="false" aria-controls="nav">Меню</button>
<nav class="nav" id="nav" aria-label="Разделы сайта">
<div class="nav-head"><button class="btn ghost close" type="button" aria-label="Закрыть меню">✕</button></div>
<ul>{items}</ul>
</nav>
<div class="scrim" hidden></div>
</div></header>
"""


def footer(pre):
    items = "".join(f'<li><a href="{pre}{href}">{label}</a></li>' for _, href, label in PAGES)
    return f"""<footer class="bottom"><div class="wrap">
<ul>{items}</ul>
<p>{NAME} · {f(DATA.get("type"), "[вставить тип]")} · {f(DATA.get("city"), "[вставить город]")}</p>
<p>{f(DATA.get("address"), "[вставить адрес]")} · {f(PHONE, "[вставить телефон]")}</p>
<p class="small">Макет — не для публикации.</p>
</div></footer>
<script>{JS}</script>
"""


def back(pre):
    return f'<div class="wrap"><a class="back" href="{pre}index.html">← Назад</a></div>'


def contact_buttons():
    out = []
    if PHONE_OK:
        out.append(f'<a class="btn" href="tel:{PHONE_DIGITS}">Позвонить</a>')
        out.append(f'<button class="btn ghost" type="button" data-copy="{html.escape(PHONE)}" hidden>Скопировать телефон</button>')
    else:
        out.append(f'<p>Телефон: {f(PHONE, "[вставить телефон]")}</p>')
    wa, tg = MSG.get("whatsapp"), MSG.get("telegram")
    if wa and not is_ph(wa):
        out.append(f'<a class="btn ghost" href="{html.escape(wa)}" rel="noopener">WhatsApp</a>')
    if tg and not is_ph(tg):
        out.append(f'<a class="btn ghost" href="{html.escape(tg)}" rel="noopener">Telegram</a>')
    return "\n".join(out)


def write(path, body):
    p = OUT / path
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(body, encoding="utf-8")


# --- главная
about = DATA.get("about") or []
about_html = (
    "<ul class=\"facts\">" + "".join(f"<li>{f(a, '')}</li>" for a in about) + "</ul>"
    if about
    else '<p><span class="ph">[вставить факт о магазине]</span></p><p><span class="ph">[вставить факт о магазине]</span></p>'
)
services = DATA.get("services") or []
svc_html = "".join(
    f"""<article class="card reveal"><h3>{f(s.get("name"), "[вставить категорию]")}</h3>
<p class="price">от {f(s.get("price_from"), "[вставить]")}</p><p>{f(s.get("note"), "[вставить]")}</p>
<a href="catalog/index.html">Смотреть в каталоге</a></article>"""
    for s in services
) or '<article class="card"><h3><span class="ph">[вставить категорию]</span></h3></article>'
rating = DATA.get("rating")
rating_html = f'<dt>Рейтинг</dt><dd>{f(rating, "")}</dd>' if rating and not is_ph(rating) else ""
addr = DATA.get("address", "")
gis = (
    f'<a class="btn ghost" href="https://2gis.ru/search/{html.escape(DATA.get("city", "") + " " + addr)}" rel="noopener">Открыть в 2ГИС</a>'
    if addr and not is_ph(addr)
    else '<a class="btn ghost" href="https://2gis.ru/" rel="noopener">Открыть в 2ГИС</a> <span class="ph">[вставить адрес для поиска]</span>'
)

write("index.html", head("Главная", 0) + header("index", "") + f"""<main>
<section class="hero"><div class="wrap">
<div class="order reveal">
<div><h1>Заказать букет</h1>
<p>Соберём букет под ваш повод и бюджет. Оставьте заявку — флорист свяжется с вами.</p></div>
<a class="btn" href="zakaz/index.html">Заказать букет</a>
</div>
<div class="contacts reveal">{contact_buttons()}</div>
</div></section>

<section id="about"><div class="wrap grid two">
<div class="reveal"><h2>О магазине</h2><p class="small">{NAME} · {f(DATA.get("city"), "[вставить город]")}</p></div>
<div class="card reveal">{about_html}</div>
</div></section>

<section id="categories"><div class="wrap">
<h2 class="reveal">Что у нас есть</h2>
<div class="grid cat">{svc_html}</div>
<p class="reveal" style="margin-top:20px"><a class="btn ghost" href="catalog/index.html">Весь каталог</a></p>
</div></section>

<section id="where"><div class="wrap grid two">
<div class="reveal"><h2>Адрес и доставка</h2>
<dl class="info">
<dt>Адрес</dt><dd>{f(addr, "[вставить адрес]")}</dd>
<dt>Часы работы</dt><dd>{f(DATA.get("hours"), "[вставить часы работы]")}</dd>
{rating_html}
</dl>
<p style="margin-top:20px">{gis}</p></div>
<div class="card reveal"><h3>Доставка</h3><p>{f(DATA.get("delivery"), "[вставить условия доставки]")}</p></div>
</div></section>
</main>
""" + footer("") + "</body></html>\n")

# --- каталог
cat = DATA.get("catalog") or []
if not cat:
    cat = [{"name": "[вставить букет]", "price": "[вставить цену]", "photo": "[фото букета]"}] * 4
cards = "".join(
    f"""<article class="card reveal"><div class="photo">{f(c.get("photo"), "[фото букета]")}</div>
<h3>{f(c.get("name"), "[вставить букет]")}</h3><p class="price">{f(c.get("price"), "[вставить цену]")}</p>
<a class="btn ghost" href="../zakaz/index.html">Заказать</a></article>"""
    for c in cat
)
write("catalog/index.html", head("Каталог", 1) + header("catalog", "../") + back("../") + f"""<main>
<section><div class="wrap">
<h1 class="reveal">Каталог</h1>
<p class="reveal">Букеты и композиции {NAME}. Цены — {f(DATA.get("price_source"), "[вставить источник цен]")}.</p>
<div class="grid cat">{cards}</div>
<p class="reveal" style="margin-top:24px"><a class="btn" href="../zakaz/index.html">Заказать букет</a></p>
</div></section>
</main>
""" + footer("../") + "</body></html>\n")

# --- отзывы
revs = DATA.get("reviews") or []
if revs:
    rv = "".join(
        f"""<blockquote class="card reveal"><p class="stars" aria-label="Оценка {r.get('rating','')}">{'★'*int(r.get('rating') or 0)}</p>
<p>{f(r.get("text"), "[вставить отзыв]")}</p><footer class="small">{f(r.get("author"), "[вставить имя]")}</footer></blockquote>"""
        for r in revs
    )
else:
    rv = "".join(
        '<blockquote class="card reveal"><p><span class="ph">[вставить отзыв]</span></p><footer class="small"><span class="ph">[вставить имя]</span></footer></blockquote>'
        for _ in range(3)
    )
write("otzyvy/index.html", head("Отзывы", 1) + header("otzyvy", "../") + back("../") + f"""<main>
<section><div class="wrap">
<h1 class="reveal">Отзывы</h1>
<p class="reveal">Отзывы покупателей {NAME}.</p>
<div class="grid three">{rv}</div>
</div></section>
</main>
""" + footer("../") + "</body></html>\n")

# --- заказ
FORM_JS = r"""
(function(){
 var form=document.getElementById('order');if(!form)return;
 var steps=[].slice.call(form.querySelectorAll('[data-step]')),bar=[].slice.call(document.querySelectorAll('.steps li')),cur=0,KEY='flower3-order';
 function save(){try{var o={};[].forEach.call(form.elements,function(el){if(!el.name)return;if(el.type==='radio'){if(el.checked)o[el.name]=el.value;}else o[el.name]=el.value;});sessionStorage.setItem(KEY,JSON.stringify(o));}catch(_){}}
 function load(){try{var o=JSON.parse(sessionStorage.getItem(KEY)||'{}');[].forEach.call(form.elements,function(el){if(!(el.name in o))return;if(el.type==='radio')el.checked=el.value===o[el.name];else el.value=o[el.name];});}catch(_){}}
 function show(i,first){cur=i;steps.forEach(function(s,k){s.hidden=k!==i;});bar.forEach(function(b,k){if(k===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});if(first)return;var l=steps[i].querySelector('legend');if(l){l.setAttribute('tabindex','-1');l.focus({preventScroll:true});}form.scrollIntoView({block:'start'});}
 function err(id,msg,field){var e=document.getElementById(id);e.textContent=msg;e.hidden=!msg;if(field){if(msg)field.setAttribute('aria-invalid','true');else field.removeAttribute('aria-invalid');}return !msg;}
 function check(i){
  if(i===0){var ok=!!form.querySelector('input[name=kind]:checked');err('e-kind',ok?'':'Выберите, что нужно.');return ok;}
  if(i===1){var w=form.elements.when;return err('e-when',w.value?'':'Укажите дату и время.',w);}
  var n=form.elements.name,p=form.elements.phone,a=err('e-name',n.value.trim()?'':'Укажите имя.',n);
  var digits=p.value.replace(/\D/g,'').length;var b=err('e-phone',!p.value.trim()?'Укажите телефон.':(digits<10?'В телефоне должно быть не меньше 10 цифр.':''),p);return a&&b;}
 load();steps.forEach(function(s){s.hidden=true;});show(0,true);
 form.querySelectorAll('.f-next').forEach(function(b){b.addEventListener('click',function(){if(check(cur)){save();show(cur+1);}});});
 form.querySelectorAll('.f-prev').forEach(function(b){b.addEventListener('click',function(){save();show(cur-1);});});
 form.addEventListener('input',save);form.addEventListener('change',save);
 form.addEventListener('submit',function(e){e.preventDefault();for(var i=0;i<3;i++){if(!check(i)){show(i);return;}}try{sessionStorage.removeItem(KEY);}catch(_){}location.href='../prinyato.html';});
})();
"""
kinds = ["Букет", "Композиция", "Горшечное растение", "Другое"]
kind_html = "".join(
    f'<label class="opt"><input type="radio" name="kind" value="{k}"> {k}</label>' for k in kinds
)
write("zakaz/index.html", head("Заказать букет", 1) + header("zakaz", "../") + back("../") + f"""<main>
<section><div class="wrap" style="max-width:720px">
<h1>Заказать букет</h1>
<p>Три коротких шага. Флорист {NAME} перезвонит и подтвердит заказ.</p>
<noscript><p class="card">Чтобы отправить заявку, включите JavaScript или позвоните: {f(PHONE, "[вставить телефон]")}.</p></noscript>
<ol class="steps" aria-label="Шаги"><li aria-current="step">1. Что нужно</li><li>2. Когда</li><li>3. Контакты</li></ol>
<form id="order" novalidate autocomplete="on">
<fieldset data-step="0"><legend>Что нужно?</legend>
{kind_html}
<p class="err" id="e-kind" role="alert" hidden></p>
<div class="form-nav"><button class="btn f-next" type="button">Дальше</button></div>
</fieldset>
<fieldset data-step="1"><legend>Когда и на какой бюджет</legend>
<label class="f" for="when">Дата и время</label>
<input type="datetime-local" id="when" name="when" required>
<p class="err" id="e-when" role="alert" hidden></p>
<label class="f" for="budget">Бюджет <span class="opt-note">(необязательно)</span></label>
<select id="budget" name="budget"><option value="">Не выбран</option><option value="range">[вставить диапазон]</option></select>
<p class="small budget-note"><span class="ph">[вставить диапазон]</span></p>
<label class="f" for="reason">Повод <span class="opt-note">(необязательно)</span></label>
<textarea id="reason" name="reason" placeholder="День рождения, свидание, просто так"></textarea>
<div class="form-nav"><button class="btn ghost f-prev" type="button">← Назад</button><button class="btn f-next" type="button">Дальше</button></div>
</fieldset>
<fieldset data-step="2"><legend>Как с вами связаться</legend>
<label class="f" for="name">Имя</label>
<input type="text" id="name" name="name" autocomplete="name" required>
<p class="err" id="e-name" role="alert" hidden></p>
<label class="f" for="phone">Телефон</label>
<input type="tel" id="phone" name="phone" autocomplete="tel" inputmode="tel" required>
<p class="err" id="e-phone" role="alert" hidden></p>
<div class="form-nav"><button class="btn ghost f-prev" type="button">← Назад</button><button class="btn" type="submit">Отправить заявку</button></div>
</fieldset>
</form>
</div></section>
</main>
""" + footer("../") + f"<script>{FORM_JS}</script></body></html>\n")

# --- принято
write("prinyato.html", head("Заявка принята", 0) + header("", "") + back("") + f"""<main>
<section><div class="wrap" style="max-width:720px">
<div class="card reveal">
<h1>Заявка принята (макет)</h1>
<p>Спасибо! В настоящем сайте заявка ушла бы флористу {NAME}. Сейчас данные никуда не отправлены.</p>
<p><a class="btn" href="index.html">На главную</a></p>
</div>
</div></section>
</main>
""" + footer("") + "</body></html>\n")

print("ok")
