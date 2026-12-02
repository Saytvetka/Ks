#!/usr/bin/env python3
"""Собирает статичные страницы макета оптики из data/optika.json в папку site/.
Скрипт запускается один раз перед публикацией; в браузере JSON не читается."""
import json, html, re, pathlib

ROOT = pathlib.Path(__file__).parent
D = json.loads((ROOT / 'data/optika.json').read_text(encoding='utf-8'))
OUT = ROOT / 'site'


def t(v):
    """Текст из JSON: заглушка [вставить …] подсвечивается."""
    s = html.escape(v or '')
    return re.sub(r'\[вставить[^\]]*\]', lambda m: f'<span class="ph">{m.group(0)}</span>', s)


def is_ph(v):
    return (not v) or v.startswith('[вставить')


NAME = t(D['name'])
PAGES = [('index.html', 'Главная'), ('opravy.html', 'Оправы и услуги'), ('zapis.html', 'Запись')]
LOGO = ('<svg viewBox="0 0 40 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.6"/>'
        '<circle cx="30" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.6"/>'
        '<path d="M17.5 9.5q2.5-2 5 0" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>')
BURGER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
BOOT = ("<script>(function(){var r=document.documentElement;r.classList.add('js');"
        "if(!('CSSViewTransitionRule' in window))r.classList.add('no-vt');"
        "setTimeout(function(){if(!window.motionReady)r.classList.remove('js')},3000)})();</script>")


def nav(cur, cls='nav'):
    cur_attr = ' aria-current="page"'
    links = ''.join(
        f'<a href="{href}"{cur_attr if href == cur else ""}>{label}</a>' for href, label in PAGES)
    return f'<nav class="{cls}" aria-label="Разделы">{links}</nav>'


def call_btn(cls='btn ghost'):
    if is_ph(D['phone']):
        return f'<span class="{cls} static">Телефон · {t(D["phone"])}</span>'
    tel = re.sub(r'[^\d+]', '', D['phone'])
    return f'<a class="{cls}" href="tel:{tel}"><span class="u">Позвонить</span></a>'


def map_link():
    href = D['link_2gis'] or 'https://2gis.ru/'
    return f'<a class="link" href="{html.escape(href)}" rel="noopener">Открыть в 2ГИС</a>'


def page(fname, title, body, scripts=('motion.js',)):
    s = ''.join(f'<script src="{x}" defer></script>' for x in scripts)
    return f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{title} — Оптика — макет</title>
{BOOT}
<link rel="stylesheet" href="style.css">
<link rel="stylesheet" href="motion.css">
{s}
</head>
<body>
<a class="skip" href="#main">К содержанию</a>
<div class="plaque">Макет сайта для оптики {NAME} — не для публикации</div>
<header class="top"><div class="wrap">
<a class="brand" href="index.html">{LOGO}<span>{NAME}</span></a>
{nav(fname)}
<button class="icon-btn burger" type="button" data-menu-open aria-controls="menu" aria-expanded="false" aria-label="Меню">{BURGER}</button>
</div></header>
<div class="menu-shade"></div>
<aside class="menu-panel" id="menu" aria-hidden="true" aria-label="Меню">
<button class="icon-btn close" type="button" aria-label="Закрыть меню">{CROSS}</button>
{nav(fname)}
</aside>
<main id="main">
{body}
</main>
<footer class="foot"><div class="wrap">
<span>{NAME} · {t(D["address"])}</span>
{nav('', 'foot-nav')}
</div></footer>
</body>
</html>
'''


FRAME_PH = '<div class="frame-ph" aria-hidden="true"><span class="ph">[вставить фото оправы]</span></div>'


def card(item, i, kind):
    art = FRAME_PH if kind == 'brand' else f'<div class="card-num" aria-hidden="true">{i + 1:02d}</div>'
    return (f'<li class="card" style="--i:{i}">{art}<h3>{t(item["name"])}</h3>'
            f'<p>{t(item["what"])}</p><p class="price">{t(item["price"])}</p></li>')


def cards(items, kind, limit=None):
    items = items[:limit] if limit else items
    return f'<ul class="cards cards-{kind}" data-stagger>' + ''.join(card(x, i, kind) for i, x in enumerate(items)) + '</ul>'


GLASSES = '''<svg class="glasses" viewBox="0 0 400 230" role="img" aria-label="Очки">
<g class="temple tl" data-temple="l" transform="translate(48 92) rotate(-150) scale(.32 1)"><path d="M0 0 L116 5 Q132 7 136 28" /></g>
<g class="temple tr" data-temple="r" transform="translate(352 92) scale(-1 1) rotate(-150) scale(.32 1)"><path d="M0 0 L116 5 Q132 7 136 28" /></g>
<path class="lens" d="M58 92 Q58 78 74 76 L168 76 Q184 78 182 96 L176 136 Q170 166 134 166 L104 166 Q66 166 62 134 Z"/>
<path class="lens" d="M342 92 Q342 78 326 76 L232 76 Q216 78 218 96 L224 136 Q230 166 266 166 L296 166 Q334 166 338 134 Z"/>
<path class="glint" d="M78 92 L104 92 M228 92 L254 92"/>
<path class="rim" d="M58 92 Q58 78 74 76 L168 76 Q184 78 182 96 L176 136 Q170 166 134 166 L104 166 Q66 166 62 134 Z"/>
<path class="rim" d="M342 92 Q342 78 326 76 L232 76 Q216 78 218 96 L224 136 Q230 166 266 166 L296 166 Q334 166 338 134 Z"/>
<path class="rim" d="M182 92 Q200 78 218 92"/>
<path class="rim hinge" d="M44 86 L58 86 M342 86 L356 86"/>
</svg>'''

# ---------- главная ----------
facts = (f'<dl class="facts reveal"><div><dt>Адрес</dt><dd>{t(D["address"])}</dd></div>'
         f'<div><dt>Часы работы</dt><dd>{t(D["hours"])}</dd></div>'
         f'<div><dt>Телефон</dt><dd>{t(D["phone"])}</dd></div></dl>')

index_body = f'''<div class="opening"><div class="wrap opening-grid">
<section class="hero" aria-labelledby="hero-title">
<span class="eyebrow">Оптика · {t(D["city"])}</span>
<h1 class="hero-title" id="hero-title"><span class="line"><span class="line-inner" style="--i:0">Оптика:</span></span><span class="line"><span class="line-inner" style="--i:1">очки</span></span><span class="line"><span class="line-inner" style="--i:2">и оправы</span></span></h1>
<div class="hero-rule" aria-hidden="true"></div>
<p class="lead">{NAME} — {t(D["address"])}.</p>
<div class="btns"><a class="btn" href="zapis.html"><span class="u">Записаться</span></a>{call_btn()}</div>
</section>
<div class="glasses-col"><div class="glasses-stick" data-glasses>{GLASSES}</div></div>
<section class="about reveal" aria-labelledby="about-title">
<span class="eyebrow" id="about-title">Об оптике</span>
<p class="about-text">{t(D["about"])}</p>
{facts}
</section>
</div></div>

<section class="section frames" id="opravy" aria-labelledby="frames-title" data-frames>
<div class="wrap">
<div class="section-head reveal"><span class="eyebrow">Бренды</span><h2 id="frames-title">Оправы</h2>
<p class="muted">Бренды и цены — по наличию в салоне.</p></div>
{cards(D["brands"], "brand", 3)}
<div class="section-head reveal sub"><span class="eyebrow">В салоне</span><h2>Услуги</h2></div>
{cards(D["services"], "service", 3)}
<a class="link" href="opravy.html">Все оправы и услуги</a>
</div>
</section>

<section class="cta-band" aria-labelledby="cta-title"><div class="wrap">
<div class="reveal"><span class="eyebrow">Запись</span><h2 id="cta-title">Запишитесь в оптику</h2>
<p class="muted">Выберите, что нужно, день и время. Мы перезвоним и подтвердим.</p></div>
<div class="btns reveal"><a class="btn" href="zapis.html"><span class="u">Записаться</span></a></div>
</div></section>

<section class="section contacts" aria-labelledby="contacts-title"><div class="wrap">
<div class="reveal"><span class="eyebrow">Как найти</span><h2 id="contacts-title">Адрес и часы</h2></div>
<div class="reveal"><dl>
<div class="contact-row"><dt>Адрес</dt><dd>{t(D["address"])}</dd></div>
<div class="contact-row"><dt>Часы работы</dt><dd>{t(D["hours"])}</dd></div>
<div class="contact-row"><dt>Телефон</dt><dd>{t(D["phone"])}</dd></div>
</dl><div class="btns contacts-btns">{map_link()}</div></div>
</div></section>'''

# ---------- оправы и услуги ----------
opravy_body = f'''<div class="wrap">
<div class="page-head"><span class="eyebrow">Оптика {NAME}</span><h1>Оправы и услуги</h1></div>
<section aria-labelledby="b-title" class="group"><h2 id="b-title">Оправы</h2>
<p class="muted">Бренды и цены — по наличию в салоне.</p>
{cards(D["brands"], "brand")}</section>
<section aria-labelledby="s-title" class="group"><h2 id="s-title">Услуги</h2>
{cards(D["services"], "service")}</section>
<section aria-labelledby="c-title" class="group reveal"><h2 id="c-title">Условия</h2>
<dl class="facts facts-2"><div><dt>Гарантия</dt><dd>{t(D["warranty"])}</dd></div>
<div><dt>Сроки изготовления</dt><dd>{t(D["making_time"])}</dd></div></dl></section>
<div class="btns page-cta"><a class="btn" href="zapis.html"><span class="u">Записаться</span></a>{call_btn()}</div>
</div>'''

# ---------- запись ----------
needs = ['Подбор очков'] + (['Проверка зрения'] if D.get('eye_test') else []) + ['Линзы', 'Ремонт', 'Другое']
chips = ''.join(f'<label class="chip"><input type="radio" name="need" value="{n}"><span>{n}</span></label>' for n in needs)
zapis_body = f'''<div class="wrap">
<div class="page-head"><span class="eyebrow">Оптика {NAME}</span><h1>Запись в оптику</h1>
<p class="muted">Заполните форму — оптика перезвонит и подтвердит время.</p></div>
<form class="form" id="zapis" novalidate>
<fieldset><legend>Что нужно</legend><div class="chips">{chips}</div><p class="err" id="err-need" role="alert"></p></fieldset>
<div class="row2">
<div class="field"><label class="label" for="day">Удобный день</label><input id="day" name="day" type="date" required><p class="err" id="err-day" role="alert"></p></div>
<div class="field"><label class="label" for="time">Удобное время</label><input id="time" name="time" type="time" step="900" required><p class="err" id="err-time" role="alert"></p></div>
</div>
<div class="field"><label class="label" for="name">Имя</label><input id="name" name="name" autocomplete="given-name" required><p class="err" id="err-name" role="alert"></p></div>
<div class="field"><label class="label" for="phone">Телефон</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required><p class="err" id="err-phone" role="alert"></p></div>
<div class="field"><label class="label" for="comment">Комментарий <span class="opt">(необязательно)</span></label><textarea id="comment" name="comment" rows="3"></textarea></div>
<p class="nojs-note">Чтобы записаться, включите JavaScript или позвоните: {t(D["phone"])}.</p>
<div class="btns"><button class="btn" type="submit" disabled><span class="u">Записаться</span></button></div>
</form>
</div>'''

prinyato_body = f'''<div class="wrap"><div class="done">
<span class="eyebrow">Запись в оптику</span>
<h1 class="done-title">Заявка принята (макет)</h1>
<p class="muted">В настоящем сайте оптика перезвонит по указанному телефону. Сейчас заявка никуда не отправлена.</p>
<dl class="summary" id="summary" hidden></dl>
<div class="btns"><a class="btn" href="index.html"><span class="u">На главную</span></a>{call_btn()}</div>
</div></div>'''

OUT.mkdir(exist_ok=True)
(OUT / 'index.html').write_text(page('index.html', 'Главная', index_body, ('motion.js', 'glasses.js')), encoding='utf-8')
(OUT / 'opravy.html').write_text(page('opravy.html', 'Оправы и услуги', opravy_body), encoding='utf-8')
(OUT / 'zapis.html').write_text(page('zapis.html', 'Запись', zapis_body, ('motion.js', 'form.js')), encoding='utf-8')
(OUT / 'prinyato.html').write_text(page('prinyato.html', 'Заявка принята', prinyato_body, ('motion.js', 'form.js')), encoding='utf-8')
print('ok')
