// Каналы связи из тегов OSM и ссылки для кнопок. Агент только открывает ссылки, ничего не отправляет.

export const CHANNELS = [
  { id: 'phone', label: 'Позвонить' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'vk', label: 'ВКонтакте' },
  { id: 'website', label: 'Сайт' },
];

const first = (v) => (v ? String(v).split(';')[0].trim() : '');

/** Достаёт из тегов OSM каналы связи. Пустые значения не попадают в результат. */
export function channelsFromTags(t) {
  const channels = {};
  const phone = first(t['contact:phone'] || t.phone || t['contact:mobile'] || t.mobile);
  if (phone) channels.phone = phone;
  for (const id of ['whatsapp', 'telegram', 'instagram', 'vk']) {
    const v = first(t[`contact:${id}`] || t[id]);
    if (v) channels[id] = v;
  }
  const website = first(t.website || t['contact:website']) || null;
  return { channels, website };
}

const digits = (s) => String(s).replace(/\D/g, '');

/** Российский номер в виде +7XXXXXXXXXX; другие номера — только цифры с плюсом. */
export function normalizePhone(raw) {
  let d = digits(raw);
  if (d.length === 11 && d.startsWith('8')) d = '7' + d.slice(1);
  if (d.length === 10) d = '7' + d;
  return d ? '+' + d : '';
}

function handle(v) {
  return String(v).trim().replace(/^@/, '').replace(/\/+$/, '');
}

function isUrl(v) {
  return /^https?:\/\//i.test(String(v).trim());
}

/** Ссылка для кнопки канала. null — если из значения нельзя собрать безопасную ссылку. */
export function channelLink(id, value) {
  const v = String(value || '').trim();
  if (!v) return null;
  switch (id) {
    case 'phone': {
      const p = normalizePhone(v);
      return p.length >= 11 ? `tel:${p}` : null;
    }
    case 'whatsapp':
      if (isUrl(v)) return safeHttp(v);
      return digits(v).length >= 10 ? `https://wa.me/${normalizePhone(v).slice(1)}` : null;
    case 'telegram':
      return isUrl(v) ? safeHttp(v) : `https://t.me/${encodeURIComponent(handle(v))}`;
    case 'instagram':
      return isUrl(v) ? safeHttp(v) : `https://instagram.com/${encodeURIComponent(handle(v))}`;
    case 'vk':
      return isUrl(v) ? safeHttp(v) : `https://vk.com/${encodeURIComponent(handle(v))}`;
    case 'website':
      return safeHttp(isUrl(v) ? v : `http://${v}`);
    default:
      return null;
  }
}

function safeHttp(v) {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

/** Список кнопок связи для карточки: только каналы, которые есть у места. */
export function contactButtons(place) {
  const all = { ...(place.channels || {}), ...(place.website ? { website: place.website } : {}) };
  return CHANNELS.filter((c) => all[c.id]).map((c) => ({ ...c, value: all[c.id], href: channelLink(c.id, all[c.id]) }))
    .filter((c) => c.href);
}
