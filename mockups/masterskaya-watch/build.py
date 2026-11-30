#!/usr/bin/env python3
"""Собирает статичные страницы макета из data/masterskaya.json в папку site/.
Скрипт запускается один раз перед публикацией; в браузере JSON не читается."""
import json, html, re, pathlib
ROOT = pathlib.Path(__file__).parent
D = json.loads((ROOT / 'data/masterskaya.json').read_text(encoding='utf-8'))
G = json.loads((ROOT / 'tools/gears.json').read_text(encoding='utf-8'))
OUT = ROOT / 'site'

def t(v):
    """Текст из JSON: заглушка [вставить …] подсвечивается."""
    s = html.escape(v or '')
    return re.sub(r'\[вставить[^\]]*\]', lambda m: f'<span class="ph">{m.group(0)}</span>', s)

def is_ph(v): return (not v) or v.startswith('[вставить')

NAME = t(D['name'])
LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M16 8v8l5 3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'
BURGER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
PAGES = [('index.html', 'Главная'), ('katalog.html', 'Каталог'), ('zakaz.html', 'Заказ')]

def call_btn(cls='btn ghost'):
    if is_ph(D['phone']):
        return f'<span class="{cls} static">Позвонить · {t(D["phone"])}</span>'
    tel = re.sub(r'[^\d+]', '', D['phone'])
    return f'<a class="{cls}" href="tel:{tel}"><span class="u">Позвонить</span></a>'

def gis_link():
    href = D['link_2gis'] or 'https://2gis.ru/'
    return f'<a class="link" href="{html.escape(href)}" rel="noopener">Открыть в 2ГИС</a>'

def head(title, cur, scripts=()):
    nav = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == cur else ""}>{n}</a>' for h, n in PAGES)
    js = ''.join(f'<script src="{s}" defer></script>' for s in ('motion.js', *scripts))
    return f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="light dark">
<title>{title}</title>
<script>(function(){{var r=document.documentElement;r.classList.add('js');if(!('CSSViewTransitionRule' in window))r.classList.add('no-vt');try{{var t=localStorage.getItem('theme');if(t==='dark'||t==='light')r.setAttribute('data-theme',t)}}catch(e){{}}setTimeout(function(){{if(!window.motionReady)r.classList.remove('js')}},3000)}})();</script>
<link rel="stylesheet" href="style.css">
<link rel="stylesheet" href="motion.css">
{js}
</head>
<body>
<a class="skip" href="#main">К содержанию</a>
<div class="plaque">Макет для {NAME} — не для публикации</div>
<header class="top"><div class="wrap">
<a class="brand" href="index.html">{LOGO}<span>{NAME}</span></a>
<nav class="nav" aria-label="Разделы">{nav}</nav>
<div class="tools">
<button class="icon-btn" type="button" data-theme-toggle aria-pressed="false" aria-label="Тёмная тема">{SUN}</button>
<button class="icon-btn burger" type="button" data-menu-open aria-controls="menu" aria-expanded="false" aria-label="Меню">{BURGER}</button>
</div>
</div></header>
<div class="menu-shade"></div>
<aside class="menu-panel" id="menu" aria-hidden="true" aria-label="Меню">
<button class="icon-btn close" type="button" aria-label="Закрыть меню">{CROSS}</button>
<nav aria-label="Разделы">{nav}</nav>
</aside>
<main id="main">
'''

def foot():
    nav = ''.join(f'<a href="{h}">{n}</a>' for h, n in PAGES)
    return f'''</main>
<footer class="foot"><div class="wrap">
<span>{NAME} · {t(D["address"])}</span>
<nav aria-label="Разделы">{nav}</nav>
</div></footer>
</body>
</html>
'''

def watch():
    slices = ''.join(f'<i class="slice" style="--z:{z/2:.2f}"></i>' for z in range(-1, 2)) if False else ''.join(f'<i class="slice" style="--z:{(k/13-.5):.3f}"></i>' for k in range(14))
    idx = ''.join(f'<i class="idx{" major" if i % 3 == 0 else ""}" style="--i:{i}"></i>' for i in range(12))
    seg = '<div class="seg"><div class="seg"><div class="seg"></div></div></div>'
    return f'''<div class="watch-wrap">
<div class="watch-stage" data-watch tabindex="0" role="img" aria-label="Наручные часы. Потяните мышью или пальцем, чтобы повернуть.">
<div class="watch">
<div class="strap strap-top">{seg}</div>
<div class="strap strap-bot">{seg}</div>
<div class="case">{slices}<div class="caseback"></div><div class="crown"></div><div class="bezel"></div>
<div class="dial">{idx}<div class="hand h"></div><div class="hand m"></div><div class="hand s"></div><div class="cap"></div></div>
<div class="crystal"></div></div>
</div></div>
<p class="watch-hint">Потяните часы, чтобы повернуть</p>
</div>'''

def gears():
    return f'''<div class="gears" data-gears aria-hidden="true">
<svg viewBox="0 0 210 185"><g transform="translate(72 72)"><path class="gear g1" fill-rule="evenodd" style="transform:rotate(1.25deg)" d="{G["g1"]}"/></g><g transform="translate(157.2 131.7)"><path class="gear g2" fill-rule="evenodd" style="transform:rotate(-1deg)" d="{G["g2"]}"/></g></svg>
</div>'''

LOOKS = {'light': ('#F7F5F0', '#1B1D21'), 'dark': ('#1B1D21', '#F3F1EC'), 'brass': ('#B99A5B', '#1B1D21')}

def mini_watch(look, k):
    dial, ink = LOOKS.get(look, LOOKS['light'])
    m, h = (10 + k * 17) % 60 * 6, (2 + k * 5) % 12 * 30 + 15
    ticks = ''.join(f'<line x1="60" y1="27" x2="60" y2="{33 if i % 3 == 0 else 30}" stroke="{ink}" stroke-width="{2 if i % 3 == 0 else 1}" transform="rotate({i*30} 60 70)"/>' for i in range(12))
    return f'''<svg class="card-art" viewBox="0 0 120 140" aria-hidden="true"><rect x="40" y="0" width="40" height="140" rx="6" fill="var(--strap)"/>
<circle cx="60" cy="70" r="46" fill="url(#case)"/><rect x="104" y="64" width="7" height="12" rx="2" fill="#9a7c45"/><circle cx="60" cy="70" r="39" fill="{dial}"/>{ticks}
<line x1="60" y1="70" x2="60" y2="48" stroke="{ink}" stroke-width="3" stroke-linecap="round" transform="rotate({h} 60 70)"/>
<line x1="60" y1="70" x2="60" y2="38" stroke="{ink}" stroke-width="2" stroke-linecap="round" transform="rotate({m} 60 70)"/><circle cx="60" cy="70" r="2.5" fill="#B99A5B"/></svg>'''

SVG_DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="case" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e7d3a4"/><stop offset="1" stop-color="#8f7340"/></linearGradient></defs></svg>'

def cards(items):
    return '<ul class="cards">' + ''.join(
        f'<li class="card reveal">{mini_watch(it["look"], k)}<h3>{t(it["model"])}</h3><p>{t(it["price"])}</p><a class="link" href="zakaz.html">Заказать</a></li>'
        for k, it in enumerate(items)) + '</ul>'

def contacts():
    rating = ''
    if D['rating']:
        rating = f'<div class="contact-row"><dt>Рейтинг</dt><dd>{t(D["rating"])} · {t(D["ratings_count"])} оценок</dd></div>'
    return f'''<section class="section contacts" aria-labelledby="h-addr"><div class="wrap">
<div class="section-head reveal"><span class="eyebrow">Адрес и часы работы</span><h2 id="h-addr">Приходите в магазин</h2></div>
<div class="reveal"><dl>
<div class="contact-row"><dt>Адрес</dt><dd>{t(D["city"])}, {t(D["address"])}</dd></div>
<div class="contact-row"><dt>Часы работы</dt><dd>{t(D["hours"])}</dd></div>
<div class="contact-row"><dt>Телефон</dt><dd>{t(D["phone"])}</dd></div>{rating}
</dl><div class="btns" style="margin-top:20px">{call_btn()}{gis_link()}</div></div>
</div></section>'''

def reviews():
    if not D['reviews']: return ''
    items = ''.join(f'<blockquote class="reveal"><p>{html.escape(r["text"])}</p><footer>{html.escape(r["author"])}</footer></blockquote>' for r in D['reviews'])
    return f'<section class="section"><div class="wrap"><h2>Отзывы</h2>{items}</div></section>'

FACTS = f'''<div><dt>Гарантия</dt><dd>{t(D["warranty"])}</dd></div>
<div><dt>Доставка</dt><dd>{t(D["delivery"])}</dd></div>
<div><dt>Оплата</dt><dd>{t(D["payment"])}</dd></div>'''

index = head(f'{D["type"]} — макет', 'index.html', ('watch.js',)) + SVG_DEFS + f'''<section class="hero"><div class="wrap">
<div>
<span class="eyebrow">{html.escape(D["type"])}</span>
<h1 class="hero-title"><span class="line"><span class="line-inner" style="--i:0">Часы</span></span></h1>
<div class="hero-rule"></div>
<p class="lead">{t(D["about"])}. {t(D["city"])}, {t(D["address"])}.</p>
<div class="btns"><a class="btn" href="katalog.html"><span class="u">Смотреть каталог</span></a>{call_btn()}</div>
</div>
{watch()}
</div></section>
<section class="section catalog" aria-labelledby="h-cat"><div class="wrap">
<div class="cat-aside">
<div class="section-head reveal"><span class="eyebrow">Каталог</span><h2 id="h-cat">В магазине</h2></div>
{gears()}
</div>
<div>{cards(D["catalog"][:4])}<a class="link" href="katalog.html">Весь каталог</a></div>
</div></section>
<section class="section" aria-labelledby="h-about"><div class="wrap">
<div class="section-head reveal"><span class="eyebrow">О магазине</span><h2 id="h-about" class="about-text">{t(D["about"])}</h2></div>
<dl class="facts reveal">{FACTS}</dl>
</div></section>
{reviews()}
<section class="cta-band" aria-labelledby="h-zak"><div class="wrap">
<div class="reveal"><span class="eyebrow">Заказ</span><h2 id="h-zak" style="margin-top:10px">Выбрали модель?</h2><p class="muted" style="margin-top:12px">Оставьте телефон, и магазин свяжется с вами.</p></div>
<div class="btns reveal"><a class="btn" href="zakaz.html"><span class="u">Оформить заказ</span></a></div>
</div></section>
{contacts()}
''' + foot()

katalog = head(f'Каталог — {D["type"]} — макет', 'katalog.html') + SVG_DEFS + f'''<div class="wrap">
<div class="page-head"><span class="eyebrow">Каталог</span><h1>Каталог</h1></div>
{cards(D["catalog"])}
<dl class="facts reveal" style="margin-bottom:72px">{FACTS}</dl>
</div>
''' + foot()

needs = ['Часы', 'Ремешок', 'Подарок', 'Другое']
chips = ''.join(f'<label class="chip"><input type="radio" name="need" value="{n}"><span>{n}</span></label>' for n in needs)
zakaz = head(f'Заказ — {D["type"]} — макет', 'zakaz.html', ('form.js',)) + f'''<div class="wrap">
<div class="page-head"><span class="eyebrow">Заказ в магазине</span><h1>Заказ</h1></div>
<form class="form" id="zakaz" novalidate>
<fieldset><legend>Что интересует</legend><div class="chips">{chips}</div><p class="err" id="err-need" role="alert"></p></fieldset>
<div class="field"><label class="label" for="model">Модель или марка <span class="opt">(необязательно)</span></label><input id="model" name="model" autocomplete="off"></div>
<div class="field"><label class="label" for="name">Имя</label><input id="name" name="name" autocomplete="given-name" required><p class="err" id="err-name" role="alert"></p></div>
<div class="field"><label class="label" for="phone">Телефон</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required><p class="err" id="err-phone" role="alert"></p></div>
<p class="nojs-note">Чтобы оформить заказ, включите JavaScript или позвоните: {t(D["phone"])}.</p>
<div class="btns"><button class="btn" type="submit" disabled><span class="u">Оформить заказ</span></button></div>
</form>
</div>
''' + foot()

prinyato = head(f'Заказ принят — {D["type"]} — макет', '') + f'''<div class="wrap">
<div class="done">
<span class="eyebrow">Заказ в магазине</span>
<h1 style="font-size:clamp(2.4rem,7vw,4.2rem)">Заказ принят (макет)</h1>
<div class="summary" id="summary"></div>
<div class="btns"><a class="btn" href="index.html"><span class="u">На главную</span></a><a class="btn ghost" href="katalog.html"><span class="u">Каталог</span></a></div>
</div>
</div>
<script>(function(){{try{{var d=JSON.parse(sessionStorage.getItem('zakaz-last')||'null');if(!d)return;var box=document.getElementById('summary');[['Что интересует',d.need],['Модель или марка',d.model],['Имя',d.name],['Телефон',d.phone]].forEach(function(r){{if(!r[1])return;var p=document.createElement('p');p.textContent=r[0]+': '+r[1];box.appendChild(p)}})}}catch(e){{}}}})();</script>
''' + foot()

OUT.mkdir(exist_ok=True)
for old in ('uslugi.html', 'zapis.html'):
    (OUT / old).unlink(missing_ok=True)
for name, body in [('index.html', index), ('katalog.html', katalog), ('zakaz.html', zakaz), ('prinyato.html', prinyato)]:
    (OUT / name).write_text(body, encoding='utf-8')
print('ok')
