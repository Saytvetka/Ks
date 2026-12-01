#!/usr/bin/env python3
"""Собирает статичные страницы макета из data/dveri.json в папку site/.
Скрипт запускается один раз перед публикацией; в браузере JSON не читается."""
import json, html, re, pathlib
ROOT = pathlib.Path(__file__).parent
D = json.loads((ROOT / 'data/dveri.json').read_text(encoding='utf-8'))
OUT = ROOT / 'site'


def t(v):
    """Текст из JSON: заглушка [вставить …] подсвечивается."""
    s = html.escape(v or '')
    return re.sub(r'\[вставить[^\]]*\]', lambda m: f'<span class="ph">{m.group(0)}</span>', s)


def ph(text):
    return f'<span class="ph">[{html.escape(text)}]</span>'


def is_ph(v):
    return (not v) or v.startswith('[вставить')


NAME = t(D['name'])
NAME_PLAIN = html.escape(D['name'])
LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="7" y="3" width="18" height="26" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 29V3l12 3v26z" fill="currentColor" opacity=".25"/><circle cx="16" cy="17" r="1.4" fill="currentColor"/></svg>'
BURGER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
PAGES = [('index.html', 'Главная'), ('dveri.html', 'Двери'), ('zamer.html', 'Замер')]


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
<title>{title}</title>
<script>(function(){{var r=document.documentElement;r.classList.add('js');if(!('CSSViewTransitionRule' in window))r.classList.add('no-vt');setTimeout(function(){{if(!window.motionReady)r.classList.remove('js')}},3000)}})();</script>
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
<a class="btn small hide-sm" href="zamer.html"><span class="u">Вызвать замерщика</span></a>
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
<span>{NAME} · {t(D["city"])}, {t(D["address"])}</span>
<nav aria-label="Разделы">{nav}</nav>
</div></footer>
</body>
</html>
'''


# Дверь: проём и коробка — общий рисунок, полотно — отдельный слой, который поворачивает motion.js.
DOOR = '''<div class="door-wrap">
<div class="door-scene" data-door role="img" aria-label="Дверь в проёме. При прокрутке страницы створка открывается.">
<svg class="door-base" viewBox="0 0 300 440" aria-hidden="true">
<defs>
<linearGradient id="room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBEFD6"/><stop offset="1" stop-color="#E9C994"/></linearGradient>
<linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6D9A2" stop-opacity=".9"/><stop offset="1" stop-color="#F6D9A2" stop-opacity="0"/></linearGradient>
</defs>
<rect x="0" y="0" width="300" height="440" fill="var(--wall)"/>
<rect x="60" y="40" width="180" height="380" fill="url(#room)"/>
<path d="M60 330h180" stroke="#D9B47A" stroke-width="1"/>
<path d="M60 420 240 420 214 330 86 330Z" fill="#E1BC85" opacity=".55"/>
<rect x="150" y="96" width="62" height="86" fill="#F3DDB3" stroke="#D6B37C" stroke-width="2"/>
<path d="M181 96v86M150 139h62" stroke="#D6B37C" stroke-width="2"/>
<path class="spill" d="M60 420 240 420 300 440 0 440Z" fill="url(#spill)"/>
<path d="M46 432V28h208v404" fill="none" stroke="var(--wood)" stroke-width="14"/>
<path d="M58 420V38h184v382" fill="none" stroke="var(--wood-dark)" stroke-width="3"/>
<path d="M0 433h300" stroke="var(--wood-dark)" stroke-width="2"/>
</svg>
<div class="leaf">
<svg viewBox="0 0 180 380" preserveAspectRatio="none" aria-hidden="true">
<rect width="180" height="380" fill="var(--wood)"/>
<rect x="22" y="24" width="136" height="150" fill="none" stroke="var(--wood-light)" stroke-width="3"/>
<rect x="34" y="36" width="112" height="126" fill="var(--wood-mid)"/>
<rect x="22" y="200" width="136" height="156" fill="none" stroke="var(--wood-light)" stroke-width="3"/>
<rect x="34" y="212" width="112" height="132" fill="var(--wood-mid)"/>
<rect x="148" y="176" width="12" height="40" rx="3" fill="var(--wood-dark)"/>
<rect x="128" y="186" width="30" height="7" rx="3.5" fill="var(--accent)"/>
<circle cx="154" cy="206" r="3" fill="var(--accent)"/>
<rect class="leaf-shade" width="180" height="380" fill="#000"/>
</svg>
</div>
</div>
<p class="door-hint">Прокрутите страницу: створка открывается</p>
</div>'''

# Замок: корпус, цилиндр с ключом, ригель. Щелчок — один раз, когда блок входит в экран.
LOCK = '''<div class="lock" data-lock role="img" aria-label="Дверной замок: ключ поворачивается, ригель выходит.">
<svg viewBox="0 0 260 200" aria-hidden="true">
<rect x="190" y="58" width="44" height="84" rx="4" fill="var(--wood-dark)"/>
<rect x="198" y="88" width="30" height="24" rx="2" fill="#2a1f16"/>
<g class="bolt"><rect x="132" y="90" width="66" height="20" rx="3" fill="var(--accent)"/><rect x="132" y="90" width="66" height="6" rx="3" fill="#D9A866"/></g>
<rect x="30" y="30" width="120" height="140" rx="12" fill="var(--wood-dark)"/>
<rect x="30" y="30" width="120" height="140" rx="12" fill="none" stroke="var(--accent)" stroke-width="3"/>
<circle cx="90" cy="100" r="30" fill="var(--accent)"/>
<circle cx="90" cy="100" r="23" fill="#9C6C33"/>
<g class="key"><rect x="86" y="72" width="8" height="56" rx="3" fill="#F5F0E8"/><circle cx="90" cy="60" r="16" fill="none" stroke="#F5F0E8" stroke-width="7"/><path d="M94 112h8M94 120h6" stroke="#F5F0E8" stroke-width="4"/></g>
<circle class="click-ring" cx="198" cy="100" r="22" fill="none" stroke="var(--accent)" stroke-width="3"/>
</svg>
</div>'''


def photo():
    return f'<div class="photo">{ph("фото двери")}</div>'


def door_cards(items, limit=None, page=False):
    items = items[:limit] if limit else items
    if not items:
        cards = ''.join(f'<li class="card reveal">{photo()}<h3>{ph("вставить модели")}</h3><p>{ph("вставить цену")}</p></li>' for _ in range(3))
    else:
        cards = ''.join(
            f'<li class="card reveal">{photo()}<h3>{t(m.get("name"))}</h3><p>{t(m.get("material", ""))}</p><p class="price">{t(m.get("price") or "[вставить цену]")}</p></li>'
            for m in items)
    return f'<ul class="cards">{cards}</ul>'


def types_list():
    if not D['door_types']:
        return f'<ul class="type-list"><li class="reveal"><span class="num">01</span><h3>{ph("вставить типы")}</h3></li></ul>'
    return '<ul class="type-list">' + ''.join(
        f'<li class="reveal"><span class="num">{k+1:02d}</span><h3>{t(x["name"])}</h3><p>{t(x.get("note", ""))}</p></li>'
        for k, x in enumerate(D['door_types'])) + '</ul>'


def contacts():
    rating = ''
    if D['rating']:
        rating = f'<div class="contact-row"><dt>Рейтинг</dt><dd>{t(D["rating"])} · {t(D["ratings_count"])} оценок</dd></div>'
    return f'''<section class="section contacts" aria-labelledby="h-addr"><div class="wrap">
<div class="section-head reveal"><span class="eyebrow">Адрес и часы работы</span><h2 id="h-addr">Как нас найти</h2></div>
<div class="reveal"><dl>
<div class="contact-row"><dt>Адрес</dt><dd>{t(D["city"])}, {t(D["address"])}</dd></div>
<div class="contact-row"><dt>Часы работы</dt><dd>{t(D["hours"])}</dd></div>
<div class="contact-row"><dt>Телефон</dt><dd>{t(D["phone"])}</dd></div>{rating}
</dl><div class="btns" style="margin-top:20px">{call_btn()}{gis_link()}</div></div>
</div></section>'''


def reviews():
    if not D['reviews']:
        return ''
    items = ''.join(f'<blockquote class="review reveal"><p>{html.escape(r["text"])}</p><footer>{html.escape(r["author"])}</footer></blockquote>' for r in D['reviews'])
    return f'<section class="section"><div class="wrap"><div class="section-head reveal"><span class="eyebrow">Отзывы</span><h2>Что пишут покупатели</h2></div><div class="reviews">{items}</div></div></section>'


FACTS = f'''<div><dt>Монтаж</dt><dd>{t(D["install_terms"])}</dd></div>
<div><dt>Гарантия</dt><dd>{t(D["warranty"])}</dd></div>
<div><dt>Замер</dt><dd>{t(D["measure_terms"])}</dd></div>'''

if D['models']:
    MODELS_HEAD = ('Модели', 'Выберите модель')
    MODELS_BODY = door_cards(D['models'], 3) + '<a class="link" href="dveri.html">Все модели</a>'
else:
    MODELS_HEAD = ('Типы дверей', 'Выберите тип двери')
    MODELS_BODY = types_list() + '<a class="link" href="dveri.html">Подробнее о дверях</a>'

index = head(f'{NAME_PLAIN} — двери', 'index.html') + f'''<section class="hero"><div class="wrap">
<div class="hero-copy">
<span class="eyebrow">{NAME} · {t(D["city"])}</span>
<h1 class="hero-title"><span class="line"><span class="line-inner" style="--i:0">Двери,</span></span><span class="line"><span class="line-inner" style="--i:1">в которые</span></span><span class="line"><span class="line-inner" style="--i:2">приятно входить</span></span></h1>
<div class="hero-rule"></div>
<p class="lead">{t(D["about"])}</p>
<div class="btns"><a class="btn" href="zamer.html"><span class="u">Вызвать замерщика</span></a>{call_btn()}</div>
</div>
{DOOR}
</div></section>
<section class="section" aria-labelledby="h-about"><div class="wrap about">
<div class="section-head reveal"><span class="eyebrow">О компании</span><h2 id="h-about">{NAME}</h2></div>
<div class="reveal"><p class="about-text">{t(D["about"])}</p><dl class="facts">{FACTS}</dl></div>
</div></section>
<section class="section models" id="modeli" data-door-target aria-labelledby="h-models"><div class="wrap">
<div class="section-head reveal"><span class="eyebrow">{MODELS_HEAD[0]}</span><h2 id="h-models">{MODELS_HEAD[1]}</h2></div>
{MODELS_BODY}
</div></section>
<section class="zamer-band" aria-labelledby="h-zamer"><div class="wrap">
{LOCK}
<div class="reveal"><span class="eyebrow">Замер</span><h2 id="h-zamer">Начнём с замера проёма</h2><p class="band-text">{t(D["measure_terms"])}</p>
<div class="btns"><a class="btn" href="zamer.html"><span class="u">Оставить заявку на замер</span></a></div></div>
</div></section>
{reviews()}
{contacts()}
''' + foot()

dveri = head(f'Двери — {NAME_PLAIN}', 'dveri.html') + f'''<div class="wrap">
<div class="page-head"><span class="eyebrow">Модели и типы</span><h1>Двери</h1></div>
<section class="sub" aria-labelledby="h-types"><h2 id="h-types">Типы дверей</h2>{types_list()}</section>
<section class="sub" aria-labelledby="h-mod"><h2 id="h-mod">Модели</h2>{door_cards(D["models"], page=True)}</section>
<dl class="facts reveal">{FACTS}</dl>
<div class="btns page-cta"><a class="btn" href="zamer.html"><span class="u">Вызвать замерщика</span></a></div>
</div>
''' + foot()

kinds = ['Входная', 'Межкомнатная', 'Другое']
chips = ''.join(f'<label class="chip"><input type="radio" name="kind" value="{n}"><span>{n}</span></label>' for n in kinds)
zamer = head(f'Замер — {NAME_PLAIN}', 'zamer.html', ('form.js',)) + f'''<div class="wrap">
<div class="page-head"><span class="eyebrow">Заявка</span><h1>Замер</h1><p class="lead">{t(D["measure_terms"])}</p></div>
<form class="form" id="zamer" novalidate>
<fieldset><legend>Какая дверь нужна</legend><div class="chips">{chips}</div><p class="err" id="err-kind" role="alert"></p></fieldset>
<div class="field"><label class="label" for="size">Размер проёма <span class="opt">(необязательно)</span></label><input id="size" name="size" autocomplete="off" inputmode="text"><p class="hint">Ширина и высота в сантиметрах, если уже измеряли</p></div>
<div class="field"><label class="label" for="district">Район</label><input id="district" name="district" autocomplete="address-level3" required><p class="err" id="err-district" role="alert"></p></div>
<div class="field"><label class="label" for="when">Удобное время</label><input id="when" name="when" type="datetime-local" required><p class="err" id="err-when" role="alert"></p></div>
<div class="field"><label class="label" for="name">Имя</label><input id="name" name="name" autocomplete="given-name" required><p class="err" id="err-name" role="alert"></p></div>
<div class="field"><label class="label" for="phone">Телефон</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required><p class="err" id="err-phone" role="alert"></p></div>
<p class="nojs-note">Чтобы отправить заявку, включите JavaScript или позвоните: {t(D["phone"])}.</p>
<div class="btns"><button class="btn" type="submit" disabled><span class="u">Записаться на замер</span></button></div>
</form>
</div>
''' + foot()

prinyato = head(f'Заявка принята — {NAME_PLAIN}', '') + f'''<div class="wrap">
<div class="done">
<span class="eyebrow">Замер</span>
<h1>Заявка принята (макет)</h1>
<div class="summary" id="summary"></div>
<div class="btns"><a class="btn" href="index.html"><span class="u">На главную</span></a><a class="btn ghost" href="dveri.html"><span class="u">Двери</span></a></div>
</div>
</div>
<script>(function(){{try{{var d=JSON.parse(sessionStorage.getItem('zamer-last')||'null');if(!d)return;var box=document.getElementById('summary');[['Дверь',d.kind],['Размер проёма',d.size],['Район',d.district],['Удобное время',d.when?d.when.replace('T',' '):''],['Имя',d.name],['Телефон',d.phone]].forEach(function(r){{if(!r[1])return;var p=document.createElement('p');p.textContent=r[0]+': '+r[1];box.appendChild(p)}})}}catch(e){{}}}})();</script>
''' + foot()

OUT.mkdir(exist_ok=True)
for name, body in [('index.html', index), ('dveri.html', dveri), ('zamer.html', zamer), ('prinyato.html', prinyato)]:
    (OUT / name).write_text(body, encoding='utf-8')
print('ok')
