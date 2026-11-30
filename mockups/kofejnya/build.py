#!/usr/bin/env python3
"""Собирает статичный сайт кофейни из шаблона и data/<имя>.json.

Запуск из папки mockups/kofejnya/:
    python3 build.py data/<имя>.json            # пишет sites/<имя>/
    python3 build.py data/<имя>.json --out DIR  # пишет в DIR

Шаблон: shablon-kofejnya/. Скрипт только подставляет данные: готовые
страницы — обычный HTML со стилями и скриптом внутри, без запросов в сеть.
"""
import argparse
import datetime
import html
import json
import pathlib
import re
import sys
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent
TPL = ROOT / "shablon-kofejnya"
THEMES = ("warm", "dark", "light")
PAGES = {
    "index.html": ("index", 0),
    "menu/index.html": ("menu", 1),
    "predzakaz/index.html": ("predzakaz", 1),
    "prinyato.html": ("prinyato", 0),
}
PH_RE = re.compile(r"\[вставить[^\]]*\]")
SLOT_RE = re.compile(r"\{\{\s*([a-z_]+)\s*\}\}")


class DataError(Exception):
    """Ошибка в data.json, из-за которой сборка останавливается."""


def is_empty(v):
    return v is None or (isinstance(v, str) and (not v.strip() or PH_RE.fullmatch(v.strip())))


def esc(v):
    return html.escape(str(v), quote=True)


def mark(escaped):
    """Подсвечивает каждый [вставить …] в уже экранированном тексте."""
    return PH_RE.sub(lambda m: f'<span class="ph">{m.group(0)}</span>', escaped)


def text(v, fallback):
    """Значение поля как HTML; пустое поле — подсвеченная заглушка."""
    if v is None or (isinstance(v, str) and not v.strip()):
        v = fallback
    return mark(esc(v))


def plain(v, fallback):
    if v is None or (isinstance(v, str) and not v.strip()):
        v = fallback
    return esc(v)


def link_ok(v):
    return isinstance(v, str) and re.match(r"^https://[^\s\"'<>]+$", v.strip()) is not None


def load(path):
    try:
        data = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as e:
        raise DataError(f"не прочитан {path}: {e}") from e
    if not isinstance(data, dict):
        raise DataError("data.json должен быть объектом")
    theme = data.get("theme", "")
    if theme not in THEMES:
        raise DataError(f"theme = {theme!r}; допустимо: {', '.join(THEMES)}")
    for key in ("menu", "about", "reviews"):
        if key in data and not isinstance(data[key], list):
            raise DataError(f"{key} должен быть списком")
    msg = data.get("messengers") or {}
    if not isinstance(msg, dict):
        raise DataError("messengers должен быть объектом")
    for k, v in msg.items():
        if v and not link_ok(v):
            raise DataError(f"messengers.{k}: нужна ссылка https://…, сейчас {v!r}")
    return data


# --- фрагменты ---------------------------------------------------------------

ICONS = {
    "instagram": '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" class="fill"/></svg>',
    "telegram": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4 3 11l6 2 2 6 3-4 5 4z"/><path d="m9 13 9-6"/></svg>',
    "whatsapp": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-2-2l.8-1-1-2z" class="fill"/></svg>',
}
SECTION_ICONS = [
    (r"эспрессо|кофе|капуч|латте|раф|молоч|espresso|coffee", '<path d="M5 9h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M4 21h14"/><path d="M9 3c-1 1 1 2 0 3.5M12.5 3c-1 1 1 2 0 3.5"/>'),
    (r"фильтр|альтернат|воронк|пуровер|v60|кемекс|аэропресс|filter", '<path d="M4 6h16l-6 8h-4z"/><path d="M10 14v2M14 14v2"/><path d="M7 18h10l-1 3H8z"/><path d="M12 2.5v2"/>'),
    (r"десерт|выпечк|торт|круасс|пирож|сладк|завтрак|dessert|bakery", '<path d="M3 16c0-5 4-9 9-9s9 4 9 9z"/><path d="M8 16l1-6M12 16V8M16 16l-1-6"/><path d="M2 19h20"/>'),
    (r"чай|матча|какао|tea", '<path d="M5 10h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M17 12h1a2 2 0 0 1 0 4h-1"/><path d="M11 10c0-3 2-4 4-5-1 2 0 3-2 5"/>'),
]
BEAN_ICON = '<ellipse cx="12" cy="12" rx="6" ry="8.5" transform="rotate(30 12 12)"/><path d="M9.5 5.5c3 3-1 10 2.6 13"/>'


def section_icon(title):
    t = (title or "").lower()
    for pat, svg in SECTION_ICONS:
        if re.search(pat, t):
            return f'<svg class="sec-icon" viewBox="0 0 24 24" aria-hidden="true">{svg}</svg>'
    return f'<svg class="sec-icon" viewBox="0 0 24 24" aria-hidden="true">{BEAN_ICON}</svg>'


def ticker(data):
    words = [s for s, _ in menu_sections(data) if not is_empty(s)]
    if not words:
        words = [data.get("type") or "Кофейня"]
        if not is_empty(data.get("name")):
            words.append(data.get("name"))
    run = "".join(f'<span>{text(w, "")}</span><i aria-hidden="true">✦</i>' for w in words * max(1, 6 // len(words)))
    return (f'<div class="ticker" aria-hidden="true"><div class="ticker-track"><div class="ticker-run">{run}</div>'
            f'<div class="ticker-run">{run}</div></div></div>')


LABELS = {"instagram": "Instagram", "telegram": "Telegram", "whatsapp": "WhatsApp"}


def messengers(data):
    msg = dict(data.get("messengers") or {})
    handle = (data.get("handle") or "").strip().lstrip("@")
    if not msg.get("instagram") and handle and re.fullmatch(r"[A-Za-z0-9._]+", handle):
        msg["instagram"] = f"https://instagram.com/{handle}"
    return [(k, msg[k].strip()) for k in ("instagram", "telegram", "whatsapp") if msg.get(k)]


def social_icons(data):
    return "".join(
        f'<a class="icon-btn" href="{esc(url)}" rel="noopener" aria-label="{LABELS[k]}" title="{LABELS[k]}">{ICONS[k]}</a>'
        for k, url in messengers(data)
    )


def social_buttons(data):
    return "".join(
        f'<a class="btn ghost" href="{esc(url)}" rel="noopener">{ICONS[k]}<span>{LABELS[k]}</span></a>'
        for k, url in messengers(data)
    )


def phone_html(data, button):
    phone = data.get("phone")
    digits = re.sub(r"\D", "", phone or "")
    if is_empty(phone) or len(digits) < 10:
        return text(phone, "[вставить телефон]")
    tel = ("+" if phone.strip().startswith("+") else "") + digits
    if button:
        return f'<a class="btn ghost" href="tel:{tel}">Позвонить: {esc(phone)}</a>'
    return f'<a href="tel:{tel}">{esc(phone)}</a>'


def gis_link(data):
    addr, city = data.get("address"), data.get("city")
    if is_empty(addr):
        return "https://2gis.ru/"
    q = addr if is_empty(city) else f"{city}, {addr}"
    return "https://2gis.ru/search/" + urllib.parse.quote(q)


def menu_sections(data):
    """Разделы меню; пустое меню — один раздел-заглушка."""
    out = []
    for s in data.get("menu") or []:
        if not isinstance(s, dict):
            raise DataError("каждый раздел menu — объект {section, items}")
        items = s.get("items") or []
        if not isinstance(items, list):
            raise DataError("menu[].items должен быть списком")
        out.append((s.get("section"), items))
    return out or [(None, [])]


def menu_rows(items, limit=None):
    rows = items[:limit] if limit else items
    if not rows:
        rows = [{}]
    out = []
    for it in rows:
        if not isinstance(it, dict):
            raise DataError("каждая позиция меню — объект {name, price}")
        note = it.get("note")
        note_html = f'<span class="note">{text(note, "")}</span>' if not is_empty(note) else ""
        out.append(
            f'<li class="row"><span class="item-name">{text(it.get("name"), "[вставить позицию]")}{note_html}</span>'
            f'<span class="dots" aria-hidden="true"></span>'
            f'<span class="price">{text(it.get("price"), "[вставить цену]")}</span></li>'
        )
    return "".join(out)


def menu_short(data):
    cards = []
    for title, items in menu_sections(data)[:3]:
        more = len(items) - 4
        more_html = f'<p class="more">и ещё {more} в полном меню</p>' if more > 0 else ""
        cards.append(
            f'<article class="menu-card reveal">{section_icon(title)}<h3>{text(title, "[вставить раздел меню]")}</h3>'
            f'<ul class="rows">{menu_rows(items, 4)}</ul>{more_html}</article>'
        )
    return "".join(cards)


def menu_full(data):
    secs = menu_sections(data)
    nav = ""
    if len(secs) > 1:
        nav = '<nav class="chips" aria-label="Разделы меню">' + "".join(
            f'<a href="#r{i}">{text(t, "[вставить раздел меню]")}</a>' for i, (t, _) in enumerate(secs, 1)
        ) + "</nav>"
    body = "".join(
        f'<section class="menu-sec reveal" id="r{i}" aria-labelledby="r{i}h"><h2 id="r{i}h">{section_icon(t)}<span>{text(t, "[вставить раздел меню]")}</span></h2>'
        f'<ul class="rows">{menu_rows(items)}</ul></section>'
        for i, (t, items) in enumerate(secs, 1)
    )
    return nav + body


def about_lines(data):
    lines = [a for a in (data.get("about") or []) if not is_empty(a)]
    return lines


def about_html(data):
    lines = about_lines(data)
    if not lines:
        return '<p class="fact"><span class="ph">[вставить факт о кофейне]</span></p>'
    return "".join(f'<p class="fact reveal">{text(a, "")}</p>' for a in lines)


def lead_html(data):
    lines = about_lines(data)
    return text(lines[0], "") if lines else '<span class="ph">[вставить факт о кофейне]</span>'


def reviews_html(data):
    reviews = data.get("reviews") or []
    if not reviews:
        card = ('<figure class="review"><span class="qmark" aria-hidden="true">“</span><blockquote><p><span class="ph">[вставить отзыв]</span></p></blockquote>'
                '<figcaption><span class="ph">[вставить имя и источник]</span></figcaption></figure>')
        return card + card
    out = []
    for r in reviews:
        if isinstance(r, str):
            r = {"text": r}
        if not isinstance(r, dict):
            raise DataError("отзыв — строка или объект {text, author, source}")
        who = " · ".join(text(r.get(k), "") for k in ("author", "source") if not is_empty(r.get(k)))
        cap = f"<figcaption>{who}</figcaption>" if who else ""
        out.append(f'<figure class="review reveal"><span class="qmark" aria-hidden="true">“</span><blockquote><p>{text(r.get("text"), "[вставить отзыв]")}</p></blockquote>{cap}</figure>')
    return "".join(out)


def hours_html(data):
    h = data.get("hours")
    if isinstance(h, list):
        h = [x for x in h if not is_empty(x)]
        if h:
            return "<br>".join(text(x, "") for x in h)
        h = None
    return text(h, "[вставить часы]")


def eyebrow(data):
    parts = [text(data.get("type"), "Кофейня")]
    if not is_empty(data.get("city")):
        parts.append(text(data.get("city"), ""))
    return " · ".join(parts)


# --- сборка ------------------------------------------------------------------


def fill(src, slots, where):
    def rep(m):
        key = m.group(1)
        if key not in slots:
            raise DataError(f"{where}: в шаблоне неизвестное место {{{{{key}}}}}")
        return slots[key]

    return SLOT_RE.sub(rep, src)


def build(data_path, out_dir):
    data = load(data_path)
    common = TPL / "_obshchee"
    css = (common / "stil.css").read_text(encoding="utf-8")
    theme_css = (common / f"tema-{data['theme']}.css").read_text(encoding="utf-8")
    js = (common / "skript.js").read_text(encoding="utf-8")
    shapka = (common / "shapka.html").read_text(encoding="utf-8")
    podval = (common / "podval.html").read_text(encoding="utf-8")

    base = {
        "name": text(data.get("name"), "[вставить название]"),
        "name_plain": plain(data.get("name"), "[вставить название]"),
        "eyebrow": eyebrow(data),
        "city": text(data.get("city"), "[вставить город]"),
        "address": text(data.get("address"), "[вставить адрес]"),
        "hours": hours_html(data),
        "phone": phone_html(data, button=False),
        "phone_button": phone_html(data, button=True),
        "gis_link": esc(gis_link(data)),
        "social_icons": social_icons(data),
        "social_buttons": social_buttons(data),
        "lead": lead_html(data),
        "about": about_html(data),
        "menu_short": menu_short(data),
        "menu_full": menu_full(data),
        "reviews": reviews_html(data),
        "theme": data["theme"],
        "ticker": ticker(data),
        "ill_cup": (common / "ill-chashka.svg").read_text(encoding="utf-8"),
        "ill_shop": (common / "ill-vitrina.svg").read_text(encoding="utf-8"),
        "year": str(datetime.date.today().year),
        "css": css + "\n" + theme_css,
        "js": js,
    }
    out_dir = pathlib.Path(out_dir)
    for rel, (key, depth) in PAGES.items():
        pre = "../" * depth
        slots = dict(base, root=pre or "./", page=key)
        for k in ("index", "menu", "predzakaz"):
            slots[f"cur_{k}"] = ' aria-current="page"' if k == key else ""
        slots["shapka"] = fill(shapka, slots, "shapka.html")
        slots["podval"] = fill(podval, slots, "podval.html")
        page = fill((TPL / rel).read_text(encoding="utf-8"), slots, rel)
        if "{{" in page:
            raise DataError(f"{rel}: осталось неподставленное место")
        target = out_dir / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(page, encoding="utf-8")
    return out_dir


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("data", help="путь к data/<имя>.json")
    ap.add_argument("--out", help="папка вывода (по умолчанию sites/<имя>/)")
    a = ap.parse_args()
    out = a.out or ROOT / "sites" / pathlib.Path(a.data).stem
    try:
        print(f"готово: {build(a.data, out)}")
    except DataError as e:
        print(f"ошибка: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
