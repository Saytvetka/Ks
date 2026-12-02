#!/usr/bin/env python3
"""Собирает статичные страницы макета компьютерного клуба из data/pkclub.json в site/.
Запускается перед публикацией; в браузере JSON не читается."""
import json, html, re, pathlib

ROOT = pathlib.Path(__file__).parent
D = json.loads((ROOT / 'data/pkclub.json').read_text(encoding='utf-8'))
OUT = ROOT / 'site'


def t(v):
    """Текст из JSON; заглушка [вставить …] подсвечивается."""
    s = html.escape(v or '')
    return re.sub(r'\[вставить[^\]]*\]', lambda m: f'<span class="ph">{m.group(0)}</span>', s)


def is_ph(v):
    return (not v) or v.startswith('[вставить')


NAME = t(D['name'])
PAGES = [('index.html', 'Главная'), ('tarify.html', 'Тарифы и зоны'), ('bron.html', 'Бронь')]
LOGO = ('<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="6" width="24" height="15" rx="2" fill="none" '
        'stroke="currentColor" stroke-width="1.6"/><path d="M12 26h8M16 21v5" stroke="currentColor" stroke-width="1.6" '
        'stroke-linecap="round"/></svg>')
BURGER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'


def call_btn(cls='btn ghost'):
    if is_ph(D['phone']):
        return f'<span class="{cls} static">Позвонить · {t(D["phone"])}</span>'
    tel = re.sub(r'[^\d+]', '', D['phone'])
    return f'<a class="{cls}" href="tel:{tel}">Позвонить</a>'


def head(title, cur, scripts=()):
    nav = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == cur else ""}>{n}</a>' for h, n in PAGES)
    js = ''.join(f'<script src="{s}" defer></script>' for s in ('motion.js', *scripts))
    return f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0F1424">
<title>{title}</title>
<script>(function(){{var r=document.documentElement;r.classList.add('js');setTimeout(function(){{if(!window.motionReady)r.classList.remove('js')}},3000)}})();</script>
<link rel="stylesheet" href="style.css">
{js}
</head>
<body>
<a class="skip" href="#main">К содержанию</a>
<div class="plaque">Макет для {NAME} · не для публикации</div>
<header class="top"><div class="wrap">
<a class="brand" href="index.html">{LOGO}<span>{NAME}</span></a>
<nav class="nav" aria-label="Разделы">{nav}</nav>
<button class="icon-btn burger" type="button" data-menu-open aria-controls="menu" aria-expanded="false" aria-label="Меню">{BURGER}</button>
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
<span>{NAME} · {t(D["city"])}, {t(D["address"])}</span>
<nav aria-label="Разделы">{nav}</nav>
</div></footer>
</body>
</html>
'''


def tariff_text(z):
    rows = z['tariffs']
    if not rows:
        return t('[вставить тариф]')
    return ' · '.join(t(r['name']) + (f' — {t(r["price"])}' if r.get('price') else '') for r in rows)


def monitor():
    """SVG-монитор. Экран светлеет один раз, когда блок «Зоны» входит в экран (motion.js)."""
    cells = []
    for k, z in enumerate(D['zones'][:3]):
        x = 34 + k * 108
        cells.append(f'<rect class="m-zone" style="--k:{k}" x="{x}" y="86" width="96" height="92" rx="6"/>'
                     f'<text class="m-label" x="{x + 12}" y="112">{html.escape(z["title"].split()[0].upper())}</text>'
                     + ''.join(f'<rect class="m-seat" style="--k:{k}" x="{x + 12 + c * 26}" y="{128 + r * 22}" width="18" height="12" rx="2"/>'
                               for r in range(2) for c in range(3)))
    return f'''<div class="monitor" data-monitor aria-hidden="true">
<svg viewBox="0 0 400 300">
<defs>
<linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3550"/><stop offset="1" stop-color="#0c1a2c"/></linearGradient>
<pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#ffffff" opacity=".035"/></pattern>
</defs>
<rect class="m-body" x="8" y="8" width="384" height="232" rx="12"/>
<rect class="m-off" x="22" y="22" width="356" height="204" rx="4"/>
<g class="m-screen">
<rect x="22" y="22" width="356" height="204" rx="4" fill="url(#glow)"/>
<text class="m-title" x="34" y="56">ЗОНЫ КЛУБА</text>
<rect class="m-bar" x="34" y="66" width="120" height="3" rx="1.5"/>
{''.join(cells)}
<text class="m-status" x="34" y="210">БРОНЬ МЕСТА ОНЛАЙН</text>
<rect x="22" y="22" width="356" height="204" rx="4" fill="url(#scan)"/>
</g>
<circle class="m-led" cx="200" cy="233" r="2.5"/>
<path class="m-stand" d="M176 240h48l10 34h-68z"/>
<rect class="m-stand" x="134" y="272" width="132" height="10" rx="5"/>
</svg>
</div>'''


def zone_cards(full=False):
    out = []
    for k, z in enumerate(D['zones']):
        extra = f'<div class="zc-row"><dt>Места</dt><dd>{t(z["seats"])}</dd></div>' if full else ''
        out.append(f'''<li class="zone-card" style="--i:{k}">
<span class="zc-num">0{k + 1}</span>
<h3>{t(z["title"])}</h3>
<dl>
<div class="zc-row"><dt>Что внутри</dt><dd>{t(z["inside"])}</dd></div>{extra}
<div class="zc-row"><dt>Тариф</dt><dd>{tariff_text(z)}</dd></div>
</dl>
<a class="link" href="bron.html?">Забронировать</a>
</li>''')
    return '<ul class="zone-cards" data-cards>' + ''.join(out) + '</ul>'


def consoles():
    if not D['consoles']:
        return ''
    items = ''.join(f'<li>{t(c)}</li>' for c in D['consoles'])
    return f'''<section class="section" aria-labelledby="h-cons"><div class="wrap">
<div class="section-head reveal"><span class="eyebrow">Приставки</span><h2 id="h-cons">Приставки</h2></div>
<ul class="list reveal">{items}</ul></div></section>'''


def reviews():
    if not D['reviews']:
        return ''
    items = ''.join(f'<blockquote class="review reveal"><p>{html.escape(r["text"])}</p><footer>{html.escape(r["author"])}</footer></blockquote>' for r in D['reviews'])
    return f'''<section class="section" aria-labelledby="h-rev"><div class="wrap">
<div class="section-head reveal"><span class="eyebrow">Отзывы</span><h2 id="h-rev">Что пишут гости</h2></div>
<div class="reviews">{items}</div></div></section>'''


def contacts():
    rating = ''
    if D['rating']:
        rating = f'<div class="contact-row"><dt>Рейтинг</dt><dd>{t(D["rating"])} · {t(D["ratings_count"])} оценок</dd></div>'
    href = html.escape(D['link_2gis'] or 'https://2gis.ru/')
    return f'''<section class="section contacts" aria-labelledby="h-addr"><div class="wrap">
<div class="section-head reveal"><span class="eyebrow">Адрес и часы</span><h2 id="h-addr">Ждём в клубе</h2></div>
<div class="reveal"><dl>
<div class="contact-row"><dt>Адрес</dt><dd>{t(D["city"])}, {t(D["address"])}</dd></div>
<div class="contact-row"><dt>Часы работы</dt><dd>{t(D["hours"])}</dd></div>
<div class="contact-row"><dt>Телефон</dt><dd>{t(D["phone"])}</dd></div>{rating}
</dl><div class="btns">{call_btn()}<a class="link" href="{href}" rel="noopener">Открыть в 2ГИС</a></div></div>
</div></section>'''


title_lines = ['Играй', 'в своей', 'зоне']
hero_title = ''.join(f'<span class="line"><span class="line-inner" style="--i:{i}">{w}</span></span>' for i, w in enumerate(title_lines))

index = head(f'{D["type"]} · макет', 'index.html') + f'''<section class="hero"><div class="wrap">
<div class="hero-text">
<span class="eyebrow">{html.escape(D["type"])} · {t(D["city"])}</span>
<h1 class="hero-title">{hero_title}</h1>
<div class="hero-rule"></div>
<p class="lead">Обычная, VIP и турнирная зоны. Бронь места онлайн.</p>
<div class="btns"><a class="btn" href="bron.html">Забронировать место</a><a class="btn ghost" href="tarify.html">Тарифы и зоны</a></div>
</div>
<div class="photo-ph" role="img" aria-label="Место для фото зала"><span class="ph">[фото зала]</span></div>
</div></section>
<section class="section" aria-labelledby="h-about"><div class="wrap about">
<div class="section-head reveal"><span class="eyebrow">О клубе</span><h2 id="h-about">{NAME}</h2></div>
<div class="reveal"><p class="about-text">{t(D["about"])}</p>
<dl class="facts"><div><dt>Мест в клубе</dt><dd>{t(D["seats_total"])}</dd></div><div><dt>Часы работы</dt><dd>{t(D["hours"])}</dd></div></dl></div>
</div></section>
<section class="section zones" id="zony" aria-labelledby="h-zones"><div class="wrap">
<div class="zones-aside">
<div class="section-head reveal"><span class="eyebrow">Зоны</span><h2 id="h-zones">Три зоны. Выбери свою</h2></div>
{monitor()}
</div>
<div>{zone_cards()}<a class="link more" href="tarify.html">Все тарифы</a></div>
</div></section>
{consoles()}
{reviews()}
<section class="cta-band" aria-labelledby="h-bron"><div class="wrap">
<div class="reveal"><span class="eyebrow">Бронь</span><h2 id="h-bron">Займи место заранее</h2><p class="muted">Выбери зону, дату и время. Клуб перезвонит и подтвердит бронь.</p></div>
<div class="btns reveal"><a class="btn" href="bron.html">Забронировать</a>{call_btn()}</div>
</div></section>
{contacts()}
''' + foot()


def tariff_table(z):
    rows = ''.join(f'<tr><td>{t(r["name"])}</td><td>{t(r["price"])}</td></tr>' if r.get('price')
                   else f'<tr><td colspan="2">{t(r["name"])}</td></tr>' for r in z['tariffs'])
    return f'<table class="tariffs"><thead><tr><th scope="col">Тариф</th><th scope="col">Цена</th></tr></thead><tbody>{rows}</tbody></table>'


zone_blocks = ''.join(f'''<article class="zone-full reveal" id="{z["id"]}">
<div><span class="zc-num">0{k + 1}</span><h2>{t(z["title"])}</h2></div>
<dl>
<div class="zc-row"><dt>Что внутри</dt><dd>{t(z["inside"])}</dd></div>
<div class="zc-row"><dt>Места</dt><dd>{t(z["seats"])}</dd></div>
</dl>
{tariff_table(z)}
</article>''' for k, z in enumerate(D['zones']))

tarify = head(f'Тарифы и зоны · {D["type"]} · макет', 'tarify.html') + f'''<div class="wrap">
<div class="page-head"><span class="eyebrow">Тарифы и зоны</span><h1>Тарифы и зоны</h1><p class="lead">Цены и тарифы по каждой зоне. Мест в клубе: {t(D["seats_total"])}.</p></div>
<div class="zone-list">{zone_blocks}</div>
</div>
{consoles()}
<section class="cta-band"><div class="wrap">
<div><span class="eyebrow">Бронь</span><h2>Выбрал зону?</h2></div>
<div class="btns"><a class="btn" href="bron.html">Забронировать место</a></div>
</div></section>
''' + foot()

zones_opts = ['Обычная', 'VIP', 'Турнирная', 'Другое']
chips = ''.join(f'<label class="chip"><input type="radio" name="zone" value="{z}" required><span>{z}</span></label>' for z in zones_opts)
seats = ''.join(f'<option value="{n}">{n}</option>' for n in range(1, 11))
bron = head(f'Бронь · {D["type"]} · макет', 'bron.html', ('form.js',)) + f'''<div class="wrap">
<div class="page-head"><span class="eyebrow">Бронь места</span><h1>Бронь</h1><p class="lead">Заполни форму, и клуб перезвонит, чтобы подтвердить бронь.</p></div>
<form class="form" id="bron" novalidate>
<fieldset><legend>Зона</legend><div class="chips">{chips}</div><p class="err" id="err-zone" role="alert"></p></fieldset>
<div class="grid2">
<div class="field"><label class="label" for="seats">Количество мест</label><select id="seats" name="seats" required><option value="">Выбрать</option>{seats}</select><p class="err" id="err-seats" role="alert"></p></div>
<div class="field"><label class="label" for="date">Дата</label><input id="date" name="date" type="date" required><p class="err" id="err-date" role="alert"></p></div>
<div class="field"><label class="label" for="time">Время</label><input id="time" name="time" type="time" required><p class="err" id="err-time" role="alert"></p></div>
<div class="field"><label class="label" for="name">Имя</label><input id="name" name="name" autocomplete="given-name" required><p class="err" id="err-name" role="alert"></p></div>
<div class="field"><label class="label" for="phone">Телефон</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="+7"><p class="err" id="err-phone" role="alert"></p></div>
</div>
<div class="field"><label class="label" for="comment">Комментарий <span class="opt">(необязательно)</span></label><textarea id="comment" name="comment" rows="3"></textarea></div>
<p class="nojs-note">Чтобы отправить бронь, включите JavaScript или позвоните: {t(D["phone"])}.</p>
<div class="btns"><button class="btn" type="submit">Забронировать</button></div>
</form>
</div>
''' + foot()

prinyato = head(f'Заявка принята · {D["type"]} · макет', '') + f'''<div class="wrap">
<div class="done">
<span class="eyebrow">Бронь места</span>
<h1>Заявка принята (макет)</h1>
<div class="summary" id="summary"></div>
<div class="btns"><a class="btn" href="index.html">На главную</a><a class="btn ghost" href="tarify.html">Тарифы и зоны</a></div>
</div>
</div>
<script>(function(){{try{{var d=JSON.parse(sessionStorage.getItem('bron-last')||'null');if(!d)return;var box=document.getElementById('summary');[['Зона',d.zone],['Мест',d.seats],['Дата',d.date],['Время',d.time],['Имя',d.name],['Телефон',d.phone],['Комментарий',d.comment]].forEach(function(r){{if(!r[1])return;var p=document.createElement('p');var b=document.createElement('span');b.textContent=r[0];p.appendChild(b);p.appendChild(document.createTextNode(r[1]));box.appendChild(p)}})}}catch(e){{}}}})();</script>
''' + foot()

OUT.mkdir(exist_ok=True)
for name, body in [('index.html', index), ('tarify.html', tarify), ('bron.html', bron), ('prinyato.html', prinyato)]:
    (OUT / name).write_text(body.replace('bron.html?', 'bron.html'), encoding='utf-8')
print('ok')
