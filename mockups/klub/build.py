#!/usr/bin/env python3
"""Собирает статичные страницы макета клуба из data/klub.json в папку site/.
Запуск: python3 build.py (из этой папки). В браузере JSON не читается."""
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
D = json.loads((ROOT / 'data' / 'klub.json').read_text(encoding='utf-8'))
OUT = ROOT / 'site'


def is_ph(v):
    return (not v) or (isinstance(v, str) and v.strip().startswith('[вставить'))


def t(v, fallback=''):
    """Текст поля; пустое поле заменяется заглушкой, каждая [вставить …] подсвечивается."""
    s = html.escape(v if (isinstance(v, str) and v.strip()) else fallback)
    return re.sub(r'\[вставить[^\]]*\]', lambda m: f'<span class="ph">{m.group(0)}</span>', s)


NAME = t(D.get('name'), '[вставить название]')
NAME_PLAIN = html.escape(D['name']) if not is_ph(D.get('name')) else 'Клуб-бар'
PAGES = [('index.html', 'Главная'), ('menu.html', 'Меню'), ('bron.html', 'Бронь')]

LOGO = ('<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 5h14l-2 22H11z" fill="none" '
        'stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'
        '<path d="M10.2 16h11.6l-.9 11H11.1z" fill="currentColor" opacity=".55"/></svg>')

# Бокал: стакан-хайбол. Внутренность обрезается clipPath, жидкость двигает glass.js.
GLASS = '''<svg class="glass-svg" viewBox="0 0 140 230" aria-hidden="true" focusable="false">
<defs>
<clipPath id="{id}-in"><path d="M27 22 L113 22 L104 196 Q103 203 96 203 L44 203 Q37 203 36 196 Z"/></clipPath>
<linearGradient id="{id}-liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0A066"/><stop offset=".5" stop-color="#D9793E"/><stop offset="1" stop-color="#8E4420"/></linearGradient>
<linearGradient id="{id}-shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F3E9DC" stop-opacity=".0"/><stop offset=".5" stop-color="#F3E9DC" stop-opacity=".22"/><stop offset="1" stop-color="#F3E9DC" stop-opacity="0"/></linearGradient>
</defs>
<g class="g-tilt">
<g clip-path="url(#{id}-in)">
<g class="g-liquid">
<path class="liq" fill="url(#{id}-liq)" d="M-60 0 Q-30 -5 0 0 T60 0 T120 0 T180 0 T240 0 V320 H-60 Z"/>
<path class="liq-top" fill="none" stroke="#F6C08F" stroke-width="2" stroke-opacity=".8" d="M-60 0 Q-30 -5 0 0 T60 0 T120 0 T180 0 T240 0"/>
<g class="bubbles" fill="#F3E9DC" fill-opacity=".45"><circle cx="52" cy="190" r="2"/><circle cx="74" cy="196" r="1.5"/><circle cx="90" cy="186" r="2.2"/><circle cx="64" cy="180" r="1.2"/></g>
</g>
</g>
<path d="M22 16 L118 16 L108 200 Q106 212 96 212 L44 212 Q34 212 32 200 Z" fill="none" stroke="#F3E9DC" stroke-opacity=".9" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M36 196 L104 196" stroke="#F3E9DC" stroke-opacity=".35" stroke-width="1.2"/>
<path d="M32 30 L40 186" stroke="url(#{id}-shine)" stroke-width="7" stroke-linecap="round"/>
<ellipse cx="70" cy="16" rx="48" ry="3" fill="none" stroke="#F3E9DC" stroke-opacity=".5" stroke-width="1.2"/>
</g>
</svg>'''


def glass(id_):
    return GLASS.replace('{id}', id_)


def call_btn(cls='btn ghost'):
    if is_ph(D.get('phone')):
        return f'<span class="{cls} static">Телефон: {t(D.get("phone"), "[вставить телефон]")}</span>'
    tel = re.sub(r'[^\d+]', '', D['phone'])
    return f'<a class="{cls}" href="tel:{tel}">Позвонить {html.escape(D["phone"])}</a>'


def gis_link():
    href = D.get('link_2gis') or 'https://2gis.ru/'
    return f'<a class="link" href="{html.escape(href)}" rel="noopener">Открыть в 2ГИС</a>'


def head(title, cur, scripts=()):
    nav = ''.join(
        f'<a href="{h}"{" aria-current=\"page\"" if h == cur else ""}>{n}</a>' for h, n in PAGES)
    js = ''.join(f'<script src="{s}" defer></script>' for s in ('motion.js', *scripts))
    return f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#15100D">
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
</div></header>
'''


def foot():
    return f'''<footer class="foot"><div class="wrap">
<p class="foot-name">{NAME}</p>
<p>{t(D.get("address"), "[вставить адрес]")} · {t(D.get("hours"), "[вставить часы работы]")}</p>
<p class="muted">Макет сайта. Заявки никуда не отправляются.</p>
</div></footer>
</body>
</html>
'''


def h1_lines(lines):
    return ''.join(f'<span class="line"><span class="line-in">{l}</span></span>' for l in lines)


def rating_block():
    if is_ph(D.get('rating')):
        return ''
    cnt = '' if is_ph(D.get('reviews_count')) else f' · {html.escape(D["reviews_count"])} оценок'
    return f'<p class="rating">★ {html.escape(D["rating"])}{cnt} · 2ГИС</p>'


def events():
    ev = D.get('events') or []
    if not ev:
        ev = [{'date': '', 'title': '', 'text': ''}] * 3
        lead = f'<p class="lead">{t("", "[вставить мероприятия]")}</p>'
    else:
        lead = ''
    cards = ''.join(f'''<li class="ev-card" style="--i:{i}">
<p class="ev-date">{t(e.get("date"), "[вставить дату]")}</p>
<h3>{t(e.get("title"), "[вставить название]")}</h3>
<p>{t(e.get("text"), "[вставить описание]")}</p>
</li>''' for i, e in enumerate(ev))
    return lead, cards


def menu_sections(limit=None):
    secs = D.get('menu') or []
    if not secs:
        secs = [{'title': '', 'items': [{'name': '', 'price': ''}] * 3}] * 3
    out = []
    for s in secs[:limit] if limit else secs:
        items = s.get('items') or [{'name': '', 'price': ''}]
        rows = ''.join(f'''<li><span class="dish">{t(i.get("name"), "[вставить позицию]")}</span><span class="dots" aria-hidden="true"></span><span class="price">{t(i.get("price"), "[вставить цену]")}</span></li>'''
                       for i in (items[:2] if limit else items))
        out.append(f'<section class="menu-sec"><h3>{t(s.get("title"), "[вставить раздел меню]")}</h3><ul class="menu-list">{rows}</ul></section>')
    return ''.join(out)


def about():
    items = D.get('about') or []
    if not items:
        return f'<p>{t("", "[вставить коротко о заведении]")}</p>'
    return ''.join(f'<p>{t(a)}</p>' for a in items)


def visit():
    return f'''<section class="block visit reveal" aria-labelledby="visit-h">
<div class="wrap">
<h2 id="visit-h">Адрес и часы</h2>
<dl class="facts">
<div><dt>Адрес</dt><dd>{t(D.get("city"), "[вставить город]")}, {t(D.get("address"), "[вставить адрес]")}</dd></div>
<div><dt>Часы</dt><dd>{t(D.get("hours"), "[вставить часы работы]")}</dd></div>
<div><dt>Телефон</dt><dd>{t(D.get("phone"), "[вставить телефон]")}</dd></div>
</dl>
<div class="row">{gis_link()}</div>
</div>
</section>'''


def page_index():
    lead, cards = events()
    return head(f'{NAME_PLAIN}: столики и вечера', 'index.html', ('glass.js',)) + f'''<main id="main">
<div class="stage">
<div class="stage-main">
<section class="hero" aria-labelledby="hero-h">
<p class="eyebrow">{NAME} · {t(D.get("city"), "[вставить город]")}</p>
<h1 id="hero-h" class="enter">{h1_lines(["Вечер", "начинается", "за столиком"])}</h1>
<p class="hero-sub">Музыка, свои люди и место, где вас ждут. Забронируйте стол заранее.</p>
{rating_block()}
<div class="row"><a class="btn" href="bron.html">Забронировать стол</a><a class="btn ghost" href="#menu">Меню</a></div>
<div class="photo" role="img" aria-label="Фото зала"><span class="ph">[фото зала]</span></div>
</section>

<section class="block reveal" aria-labelledby="about-h">
<h2 id="about-h">О заведении</h2>
{about()}
<p class="muted">{t(D.get("hours"), "[вставить часы работы]")}</p>
</section>

<section class="block events" id="afisha" aria-labelledby="ev-h">
<h2 id="ev-h">Мероприятия</h2>
{lead}
<ol class="ev-list">{cards}</ol>
</section>

<section class="block" id="menu" aria-labelledby="menu-h">
<h2 id="menu-h">Меню</h2>
<p class="muted">Коротко: по две позиции из раздела.</p>
<div class="menu-grid">{menu_sections(limit=3)}</div>
<div class="row"><a class="btn ghost" href="menu.html">Всё меню</a></div>
</section>
</div>
<aside class="stage-glass" aria-hidden="true"><div class="glass-sticky">{glass("gA")}<p class="glass-cap">до меню</p></div></aside>
</div>
<a class="glass-mini" href="#menu" aria-label="К меню" tabindex="-1">{glass("gB")}</a>

<section class="block bron-cta reveal" aria-labelledby="bron-h">
<div class="wrap">
<h2 id="bron-h">Бронь</h2>
<p>Стол на вечер: выберите дату, время и зону. Ответим по телефону.</p>
<div class="row"><a class="btn" href="bron.html">Забронировать стол</a>{call_btn()}</div>
</div>
</section>
{visit()}
</main>
''' + foot()


def page_menu():
    return head(f'Меню · {NAME_PLAIN}', 'menu.html') + f'''<main id="main">
<section class="page-hero"><div class="wrap">
<h1 class="enter">{h1_lines(["Меню"])}</h1>
<p class="muted">Разделы и цены как в карточке заведения.</p>
</div></section>
<section class="block"><div class="wrap">
<div class="menu-grid full">{menu_sections()}</div>
<div class="row"><a class="btn" href="bron.html">Забронировать стол</a></div>
</div></section>
</main>
''' + foot()


def page_bron():
    zones = ''.join(f'<label class="chip"><input type="radio" name="zone" value="{html.escape(z)}"><span>{html.escape(z)}</span></label>'
                    for z in D['zones'])
    return head(f'Бронь стола · {NAME_PLAIN}', 'bron.html', ('form.js',)) + f'''<main id="main">
<section class="page-hero"><div class="wrap">
<h1 class="enter">{h1_lines(["Бронь стола"])}</h1>
<p class="muted">Все поля, кроме комментария, обязательны.</p>
</div></section>
<section class="block"><div class="wrap narrow">
<form id="bron" class="form" novalidate>
<div class="grid2">
<div class="field"><label for="guests">Гостей</label><input id="guests" name="guests" type="number" inputmode="numeric" min="1" max="20" step="1" value="2" required aria-describedby="err-guests"><p class="err" id="err-guests" aria-live="polite"></p></div>
<div class="field"><label for="date">Дата</label><input id="date" name="date" type="date" required aria-describedby="err-date"><p class="err" id="err-date" aria-live="polite"></p></div>
<div class="field"><label for="time">Время</label><input id="time" name="time" type="time" required aria-describedby="err-time"><p class="err" id="err-time" aria-live="polite"></p></div>
</div>
<fieldset class="field" aria-describedby="err-zone"><legend>Зона</legend><div class="chips">{zones}</div><p class="err" id="err-zone" aria-live="polite"></p></fieldset>
<div class="grid2">
<div class="field"><label for="name">Имя</label><input id="name" name="name" type="text" autocomplete="name" required aria-describedby="err-name"><p class="err" id="err-name" aria-live="polite"></p></div>
<div class="field"><label for="phone">Телефон</label><input id="phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required aria-describedby="err-phone"><p class="err" id="err-phone" aria-live="polite"></p></div>
</div>
<div class="field"><label for="comment">Комментарий <span class="muted">(необязательно)</span></label><textarea id="comment" name="comment" rows="3"></textarea></div>
<button class="btn" type="submit" disabled>Отправить заявку</button>
<p class="nojs">Чтобы отправить заявку, включите JavaScript или позвоните: {t(D.get("phone"), "[вставить телефон]")}</p>
</form>
</div></section>
</main>
''' + foot()


def page_done():
    return head(f'Заявка принята · {NAME_PLAIN}', '') + f'''<main id="main">
<section class="page-hero done"><div class="wrap narrow">
<h1 class="enter">{h1_lines(["Заявка принята"])}</h1>
<p class="tag">макет</p>
<p id="summary" class="lead">Мы перезвоним, чтобы подтвердить стол.</p>
<div class="row"><a class="btn" href="index.html">На главную</a><a class="btn ghost" href="menu.html">Меню</a></div>
</div></section>
<script>(function(){{try{{var d=JSON.parse(sessionStorage.getItem('bron-last')||'null');if(!d)return;var s=document.getElementById('summary');var p=d.date.split('-');s.textContent='Гостей: '+d.guests+' · '+p[2]+'.'+p[1]+' в '+d.time+' · '+d.zone+'. Мы перезвоним, чтобы подтвердить.';}}catch(e){{/* нет данных заявки: остаётся общий текст */}}}})();</script>
</main>
''' + foot()


for name, fn in [('index.html', page_index), ('menu.html', page_menu), ('bron.html', page_bron), ('prinyato.html', page_done)]:
    (OUT / name).write_text(fn(), encoding='utf-8')
print('ok')
