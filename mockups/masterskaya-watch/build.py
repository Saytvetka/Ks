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
PAGES = [('index.html', 'Главная'), ('uslugi.html', 'Услуги'), ('zapis.html', 'Запись')]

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

def svc_items():
    out = []
    for i, g in enumerate(D['service_groups'], 1):
        first = g['items'][0] if g['items'] else {'name': '[вставить услуги]', 'price': '[вставить цену]'}
        out.append(f'<li><span class="svc-num">{i:02d}</span><h3>{html.escape(g["title"])}</h3><p>{t(first["name"])} · от {t(first["price"])}</p></li>')
    return ''.join(out)

def contacts():
    rating = ''
    if D['rating']:
        rating = f'<div class="contact-row"><dt>Рейтинг</dt><dd>{t(D["rating"])} · {t(D["ratings_count"])} оценок</dd></div>'
    return f'''<section class="section contacts" aria-labelledby="h-addr"><div class="wrap">
<div class="section-head reveal"><span class="eyebrow">Адрес и часы работы</span><h2 id="h-addr">Приходите в мастерскую</h2></div>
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

index = head(f'{D["type"]} — макет', 'index.html', ('watch.js',)) + f'''<section class="hero"><div class="wrap">
<div>
<span class="eyebrow">{html.escape(D["type"])}</span>
<h1 class="hero-title"><span class="line"><span class="line-inner" style="--i:0">Ремонт</span></span><span class="line"><span class="line-inner" style="--i:1">и обслуживание</span></span><span class="line"><span class="line-inner" style="--i:2">часов</span></span></h1>
<div class="hero-rule"></div>
<p class="lead">Замена элементов, продажа ремешков. {t(D["city"])}, {t(D["address"])}.</p>
<div class="btns"><a class="btn" href="zapis.html"><span class="u">Записаться</span></a>{call_btn()}</div>
</div>
{watch()}
</div></section>
<section class="section" aria-labelledby="h-about"><div class="wrap">
<div class="section-head reveal"><span class="eyebrow">О мастерской</span><h2 id="h-about" class="about-text">{t(D["about"])}</h2></div>
<dl class="facts reveal">
<div><dt>Гарантия</dt><dd>{t(D["warranty"])}</dd></div>
<div><dt>Сроки ремонта</dt><dd>{t(D["repair_time"])}</dd></div>
<div><dt>Часы работы</dt><dd>{t(D["hours"])}</dd></div>
</dl>
</div></section>
<section class="section services" aria-labelledby="h-svc"><div class="wrap">
<div>
<div class="section-head reveal"><span class="eyebrow">Услуги</span><h2 id="h-svc">Что делаем</h2></div>
{gears()}
</div>
<div class="reveal"><ul class="svc-list">{svc_items()}</ul><a class="link" href="uslugi.html">Все услуги и цены</a></div>
</div></section>
{reviews()}
<section class="cta-band" aria-labelledby="h-zap"><div class="wrap">
<div class="reveal"><span class="eyebrow">Запись</span><h2 id="h-zap" style="margin-top:10px">Запишитесь на удобный день</h2><p class="muted" style="margin-top:12px">Выберите, что нужно, и оставьте телефон.</p></div>
<div class="btns reveal"><a class="btn" href="zapis.html"><span class="u">Записаться в мастерскую</span></a></div>
</div></section>
{contacts()}
''' + foot()

groups = ''.join(
    f'<section class="group reveal" aria-labelledby="g{i}"><h2 id="g{i}">{html.escape(g["title"])}</h2><table class="price-table"><tbody>' +
    ''.join(f'<tr><td>{t(it["name"])}</td><td>от {t(it["price"])}</td></tr>' for it in g['items']) +
    '</tbody></table></section>' for i, g in enumerate(D['service_groups']))
uslugi = head(f'Услуги — {D["type"]} — макет', 'uslugi.html') + f'''<div class="wrap">
<div class="page-head"><span class="eyebrow">Услуги и цены</span><h1>Услуги</h1></div>
{groups}
<dl class="facts reveal" style="margin-bottom:72px">
<div><dt>Гарантия</dt><dd>{t(D["warranty"])}</dd></div>
<div><dt>Сроки ремонта</dt><dd>{t(D["repair_time"])}</dd></div>
<div><dt>Запись</dt><dd><a class="link" href="zapis.html">Записаться</a></dd></div>
</dl>
</div>
''' + foot()

needs = ['Ремонт', 'Обслуживание', 'Замена ремешка', 'Продажа', 'Другое']
chips = ''.join(f'<label class="chip"><input type="radio" name="need" value="{n}"><span>{n}</span></label>' for n in needs)
zapis = head(f'Запись — {D["type"]} — макет', 'zapis.html', ('form.js',)) + f'''<div class="wrap">
<div class="page-head"><span class="eyebrow">Запись в мастерскую</span><h1>Запись</h1></div>
<form class="form" id="zapis" novalidate>
<fieldset><legend>Что нужно</legend><div class="chips">{chips}</div><p class="err" id="err-need" role="alert"></p></fieldset>
<div class="field"><label class="label" for="brand">Марка часов <span class="opt">(необязательно)</span></label><input id="brand" name="brand" autocomplete="off"></div>
<div class="field"><label class="label" for="day">Удобный день</label><input id="day" name="day" type="date" required><p class="err" id="err-day" role="alert"></p></div>
<div class="field"><label class="label" for="name">Имя</label><input id="name" name="name" autocomplete="given-name" required><p class="err" id="err-name" role="alert"></p></div>
<div class="field"><label class="label" for="phone">Телефон</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required><p class="err" id="err-phone" role="alert"></p></div>
<p class="nojs-note">Чтобы отправить заявку, включите JavaScript или позвоните: {t(D["phone"])}.</p>
<div class="btns"><button class="btn" type="submit" disabled><span class="u">Записаться</span></button></div>
</form>
</div>
''' + foot()

prinyato = head(f'Заявка принята — {D["type"]} — макет', '') + f'''<div class="wrap">
<div class="done">
<span class="eyebrow">Запись в мастерскую</span>
<h1 style="font-size:clamp(2.4rem,7vw,4.2rem)">Заявка принята (макет)</h1>
<div class="summary" id="summary"></div>
<div class="btns"><a class="btn" href="index.html"><span class="u">На главную</span></a><a class="btn ghost" href="uslugi.html"><span class="u">Услуги</span></a></div>
</div>
</div>
<script>(function(){{try{{var d=JSON.parse(sessionStorage.getItem('zapis-last')||'null');if(!d)return;var box=document.getElementById('summary');[['Что нужно',d.need],['Марка',d.brand],['День',d.day&&d.day.split('-').reverse().join('.')],['Имя',d.name],['Телефон',d.phone]].forEach(function(r){{if(!r[1])return;var p=document.createElement('p');p.textContent=r[0]+': '+r[1];box.appendChild(p)}})}}catch(e){{}}}})();</script>
''' + foot()

OUT.mkdir(exist_ok=True)
for name, body in [('index.html', index), ('uslugi.html', uslugi), ('zapis.html', zapis), ('prinyato.html', prinyato)]:
    (OUT / name).write_text(body, encoding='utf-8')
print('ok')
