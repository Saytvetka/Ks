// Интерфейс агента. Страница не перерисовывается по таймеру: опрос задачи поиска меняет только блок задачи.
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Индикатор прогресса: появляется, только если ожидание дольше 300 мс.
  let busy = 0;
  let busyTimer = null;
  function busyStart() {
    busy += 1;
    if (busy === 1) busyTimer = setTimeout(() => { const p = $('.progress'); if (p) p.hidden = false; }, 300);
  }
  function busyEnd() {
    busy = Math.max(0, busy - 1);
    if (busy === 0) { clearTimeout(busyTimer); const p = $('.progress'); if (p) p.hidden = true; }
  }

  /** Запрос к API. Ошибка превращается в Error с текстом с сервера. */
  async function api(method, url, body, { quiet = false } = {}) {
    if (!quiet) busyStart();
    try {
      let res;
      try {
        res = await fetch(url, {
          method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined,
          credentials: 'same-origin',
        });
      } catch {
        throw new Error('Нет связи с сервером. Если сайт долго не открывали, он просыпается около минуты — попробуй ещё раз.');
      }
      if (res.status === 401 && !url.includes('/login')) {
        location.href = '/login';
        throw new Error('Нужно войти заново');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Ошибка сервера (код ${res.status})`);
      return data;
    } finally {
      if (!quiet) busyEnd();
    }
  }

  function showMsg(el, text, kind = '') {
    if (!el) return;
    el.textContent = text;
    el.className = 'msg' + (kind ? ` msg-${kind}` : '');
    el.hidden = !text;
  }

  // Переходы между страницами: текущая гаснет и уезжает вверх, новая проявляется снизу.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-nav]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    e.preventDefault();
    if (url.pathname === location.pathname) return;
    busyStart();
    if (reduced()) { location.href = url.href; return; }
    document.body.classList.add('is-leaving');
    setTimeout(() => { location.href = url.href; }, 260);
  });
  window.addEventListener('pageshow', () => { document.body.classList.remove('is-leaving'); busy = 0; busyEnd(); });

  const prefetched = new Set([location.pathname]);
  function prefetch(href) {
    const path = new URL(href, location.href).pathname;
    if (prefetched.has(path)) return;
    prefetched.add(path);
    const l = document.createElement('link');
    l.rel = 'prefetch';
    l.href = path;
    document.head.appendChild(l);
  }
  function setupPrefetch() {
    const links = $$('a[data-nav]');
    links.forEach((a) => {
      a.addEventListener('pointerenter', () => prefetch(a.href), { once: true });
      a.addEventListener('touchstart', () => prefetch(a.href), { once: true, passive: true });
    });
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 800));
    idle(() => links.forEach((a) => prefetch(a.href)));
  }

  // Окно (промт и т. п.)
  function openDialog(html) {
    const d = $('#dialog');
    $('.dialog-body', d).innerHTML = html;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    if (!d.dataset.bound) {
      d.dataset.bound = '1';
      d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) closeDialog(); });
    }
    return d;
  }
  function closeDialog() {
    const d = $('#dialog');
    if (d.open) d.close(); else d.removeAttribute('open');
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
      return ok;
    }
  }

  function promptDialog(task, warnings = [], note = '') {
    const d = openDialog(`
      <h2 class="h2">Промт для макета: ${esc(task.name)}</h2>
      ${note ? `<div class="msg">${esc(note)}</div>` : ''}
      ${warnings.map((w) => `<div class="msg msg-error">${esc(w)}</div>`).join('')}
      <p class="muted">Папка макета: <code>mockups/${esc(task.slug)}/</code>. Скопируй текст и вставь его в Claude Code.</p>
      <textarea readonly id="prompt-text">${esc(task.prompt)}</textarea>
      <div class="msg" id="copy-msg" role="status" hidden></div>
      <div class="btn-row">
        <button type="button" class="btn btn-red" id="copy-btn">Скопировать</button>
        <a class="btn btn-black" href="https://claude.ai/code" target="_blank" rel="noopener">Открыть Claude Code</a>
        <a class="btn btn-ghost" href="/makety" data-nav>Все задачи</a>
        <button type="button" class="btn btn-ghost" data-close>Закрыть</button>
      </div>`);
    $('#copy-btn', d).addEventListener('click', async () => {
      const ok = await copyText(task.prompt);
      showMsg($('#copy-msg', d), ok ? 'Скопировано. Вставь в Claude Code.' : 'Не удалось скопировать автоматически: выдели текст в поле и скопируй вручную.', ok ? 'ok' : 'error');
    });
  }

  const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');

  // ===== Список =====
  async function pageList() {
    const state = { category: '', showSkipped: false, openId: null };
    let pollTimer = null;

    async function loadSearchBlock() {
      const block = $('#search-block');
      try {
        const [cfg, f] = await Promise.all([api('GET', '/api/config', null, { quiet: true }), api('GET', '/api/filters', null, { quiet: true })]);
        const niche = cfg.niches.find((n) => n.id === f.niche)?.name;
        const city = cfg.cities.find((c) => c.id === f.city)?.name;
        const src = cfg.sources.filter((s) => f.sources.includes(s.id)).map((s) => s.name).join(', ');
        block.innerHTML = `<p>${esc(niche)} · ${esc(city)} · ${f.amount} шт. · ${esc(src)} <a href="/filters" data-nav>изменить</a></p>
          <button type="button" class="btn btn-red" id="search-btn">Найти клиентов</button>`;
        $('#search-btn').addEventListener('click', startSearch);
      } catch (e) {
        block.innerHTML = `<div class="msg msg-error">${esc(e.message)}</div><button class="btn btn-black" id="reload-btn">Повторить</button>`;
        $('#reload-btn').addEventListener('click', loadSearchBlock);
      }
    }

    function renderJob(job) {
      const el = $('#job-block');
      if (!job) { el.hidden = true; return; }
      el.hidden = false;
      const title = `${esc(job.niche)} · ${esc(job.city)} · ${job.amount} шт.`;
      if (job.status === 'queued' || job.status === 'running') {
        el.innerHTML = `<div class="job"><strong>Идёт поиск: ${title}</strong><span>${esc(job.stage)}</span>
          <div class="bar"><span style="width:${job.progress}%"></span></div>
          <span class="muted">Можно уйти со страницы — поиск продолжится на сервере.</span></div>`;
      } else if (job.status === 'error') {
        el.innerHTML = `<div class="job msg-error"><strong>Поиск не удался: ${title}</strong><span>${esc(job.error)}</span>
          <div><button class="btn btn-black" id="retry-btn">Повторить</button></div></div>`;
        $('#retry-btn').addEventListener('click', async () => {
          try { const r = await api('POST', `/api/jobs/${job.id}/retry`); renderJob(r.job); poll(r.job); } catch (e) { showJobError(e); }
        });
      } else {
        const s = job.summary || {};
        const lines = [
          `Найдено мест в OpenStreetMap: ${s.candidates}${s.osmFromCache ? ' (ответ OSM из кэша, моложе суток)' : ''}`,
          `С сайтом: ${s.withWebsite}, проверено сайтов: ${s.sitesChecked}${s.unreachable ? `, не открываются: ${s.unreachable}` : ''}${s.sitesSkipped ? `, не проверено (лимит): ${s.sitesSkipped}` : ''}`,
          `Подходят: ${s.fit}. В список добавлено лучших: ${s.shown} из ${s.requested}`,
        ];
        if (s.shown < s.requested) lines.push(`Подходящих меньше, чем выбрано (${s.requested}): показаны все ${s.shown}.`);
        if (s.noContacts) lines.push(`Без сайта и без контактов в OSM: ${s.noContacts} (у них только адрес).`);
        el.innerHTML = `<div class="job"><strong>Поиск завершён ${fmtDate(job.finishedAt)}: ${title}</strong>${lines.map((l) => `<span>${esc(l)}</span>`).join('')}</div>`;
      }
    }
    function showJobError(e) {
      const el = $('#job-block');
      el.hidden = false;
      el.innerHTML = `<div class="msg msg-error">${esc(e.message)}</div>`;
    }

    function poll(job) {
      clearTimeout(pollTimer);
      if (!job || (job.status !== 'queued' && job.status !== 'running')) return;
      pollTimer = setTimeout(async () => {
        try {
          const { job: next } = await api('GET', `/api/jobs/${job.id}`, null, { quiet: true });
          renderJob(next);
          if (next.status === 'done') loadList();
          poll(next);
        } catch (e) {
          showJobError(e);
          pollTimer = setTimeout(() => poll(job), 5000);
        }
      }, 2000);
    }

    async function startSearch() {
      const btn = $('#search-btn');
      btn.disabled = true;
      try {
        const r = await api('POST', '/api/search');
        renderJob(r.job);
        if (r.alreadyRunning) {
          const el = $('#job-block .job');
          if (el) el.insertAdjacentHTML('afterbegin', '<span class="msg">Новый поиск не начат: уже идёт другой.</span>');
        }
        poll(r.job);
      } catch (e) { showJobError(e); } finally { btn.disabled = false; }
    }

    async function loadList() {
      const list = $('#list');
      const q = new URLSearchParams();
      if (state.category) q.set('category', state.category);
      if (state.showSkipped) q.set('skipped', '1');
      try {
        const data = await api('GET', `/api/places?${q}`, null, { quiet: true });
        $('#hidden-count').textContent = data.hiddenSkipped ? `(скрыто: ${data.hiddenSkipped})` : '';
        if (!data.items.length) {
          list.innerHTML = `<p class="muted">${state.category || state.showSkipped ? 'По этому фильтру записей нет.' : 'Записей пока нет. Нажми «Найти клиентов».'}</p>`;
          return;
        }
        list.innerHTML = data.items.map((p, i) => `<div class="item" data-id="${p.id}">
          <button type="button" class="row" style="animation-delay:${i * 40}ms" aria-expanded="false">
            <span class="row-name">${esc(p.name)}</span>
            <span class="score${p.score >= 60 ? ' hot' : ''}" title="Вероятность покупки">${p.score}</span>
            <span class="row-meta"><span>${esc(p.categoryLabel)}</span><span class="tag tag-${p.status}">${esc(p.statusLabel)}</span></span>
          </button><div class="card-slot"></div></div>`).join('');
        if (state.openId) {
          const item = $(`.item[data-id="${state.openId}"]`);
          if (item) await openCard(item); else state.openId = null;
        }
      } catch (e) {
        list.innerHTML = `<div class="msg msg-error">${esc(e.message)}</div>`;
      }
    }

    async function openCard(item) {
      const id = Number(item.dataset.id);
      const slot = $('.card-slot', item);
      $$('.item.is-open').forEach((o) => { if (o !== item) { o.classList.remove('is-open'); $('.card-slot', o).innerHTML = ''; $('.row', o).setAttribute('aria-expanded', 'false'); } });
      item.classList.add('is-open');
      $('.row', item).setAttribute('aria-expanded', 'true');
      state.openId = id;
      slot.innerHTML = '<div class="card"><div class="sk sk-line"></div><div class="sk sk-line" style="width:70%"></div><div class="sk sk-btn"></div></div>';
      try {
        renderCard(item, await api('GET', `/api/places/${id}`, null, { quiet: true }));
      } catch (e) {
        slot.innerHTML = `<div class="card"><div class="msg msg-error">${esc(e.message)}</div></div>`;
      }
    }

    function contactHtml(b) {
      const m = b.mark || {};
      const external = b.id !== 'phone';
      return `<div class="contact" data-channel="${b.id}">
        <a class="btn btn-black" href="${esc(b.href)}"${external ? ' target="_blank" rel="noopener"' : ''}>${esc(b.label)}</a>
        <span class="muted">${esc(b.value)}</span>
        <div class="contact-marks">
          ${m.contactedOn
    ? `<span>Связался ${esc(new Date(m.contactedOn + 'T12:00:00').toLocaleDateString('ru-RU'))}</span>
               <button class="btn btn-small ${m.answer === 'yes' ? 'btn-red' : 'btn-ghost'}" data-answer="yes" aria-pressed="${m.answer === 'yes'}">Ответили: да</button>
               <button class="btn btn-small ${m.answer === 'no' ? 'btn-black' : 'btn-ghost'}" data-answer="no" aria-pressed="${m.answer === 'no'}">Ответили: нет</button>
               <button class="btn btn-small btn-ghost" data-contacted="0">Снять отметку</button>`
    : '<button class="btn btn-small btn-ghost" data-contacted="1">Отметить «связался»</button>'}
        </div></div>`;
    }

    function renderCard(item, c) {
      const slot = $('.card-slot', item);
      const check = c.siteCheck;
      const siteLine = check ? (check.status === 'ok'
        ? `открывается, код ${check.httpStatus}${check.redirected ? `, переадресация на ${check.finalUrl}` : ''}`
        : check.status === 'blocked' ? check.error : `сайт не открывается: ${check.error}`) : null;
      slot.innerHTML = `<div class="card">
        <dl>
          <dt>Город</dt><dd>${esc(c.city)}</dd>
          <dt>Улица</dt><dd>${c.street ? esc(c.street) : '<span class="muted">нет в OSM</span>'}</dd>
          ${c.openingHours ? `<dt>Часы</dt><dd>${esc(c.openingHours)}</dd>` : ''}
          ${siteLine ? `<dt>Сайт</dt><dd>${esc(siteLine)}</dd>` : ''}
          <dt>Статус</dt><dd>${esc(c.statusLabel)}</dd>
        </dl>
        <div><strong>Что предложить (${esc(c.categoryLabel || 'без категории')})</strong><p>${esc(c.offer || 'Сайт в порядке: предлагать нечего.')}</p></div>
        <div><strong>Вероятность покупки: ${c.score ?? '—'} из 100</strong>
          <ul class="breakdown">${c.breakdown.map((b) => `<li><span>${esc(b.label)}</span><span class="pts">${b.points > 0 ? '+' : ''}${b.points}</span></li>`).join('')}</ul></div>
        <div><strong>Связь</strong>
          <div class="contacts">${c.buttons.length ? c.buttons.map(contactHtml).join('') : '<p class="muted">В OpenStreetMap нет ни одного канала связи. Есть только адрес.</p>'}</div></div>
        <div class="msg" data-card-msg role="status" hidden></div>
        <div class="btn-row">
          <button class="btn btn-red" data-status="in_work"${c.status === 'in_work' ? ' aria-pressed="true"' : ''}>1 — беру в работу</button>
          <button class="btn btn-black" data-status="skipped"${c.status === 'skipped' ? ' aria-pressed="true"' : ''}>2 — пропускаю</button>
          ${c.status !== 'new' ? '<button class="btn btn-ghost" data-status="new">Вернуть на «новое»</button>' : ''}
          <button class="btn btn-ghost" data-mockup${c.category ? '' : ' disabled'}>${c.queuedTaskId ? 'Уже в очереди' : 'Сборка М'}</button>
        </div>
        <a href="${esc(c.osmLink)}" target="_blank" rel="noopener">Объект в OpenStreetMap</a>
      </div>`;
      const msg = $('[data-card-msg]', slot);

      $$('[data-status]', slot).forEach((b) => b.addEventListener('click', async () => {
        try {
          const r = await api('PUT', `/api/places/${c.id}/status`, { status: b.dataset.status });
          if (!r.changed) { showMsg(msg, `Статус уже «${r.statusLabel}», ничего не изменилось.`); return; }
          // Пропущенная запись скрывается из списка, если переключатель выключен.
          await loadList();
          const again = $(`.item[data-id="${c.id}"] [data-card-msg]`);
          showMsg(again || $('#job-block'), `Статус: «${r.statusLabel}».${!again && r.status === 'skipped' ? ' Запись скрыта: включи «Показать пропущенные», чтобы увидеть её.' : ''}`, 'ok');
          if (!again) $('#job-block').hidden = false;
        } catch (e) { showMsg(msg, e.message, 'error'); }
      }));

      $$('.contact', slot).forEach((box) => {
        const channel = box.dataset.channel;
        $$('[data-contacted],[data-answer]', box).forEach((b) => b.addEventListener('click', async () => {
          const body = 'contacted' in b.dataset ? { contacted: b.dataset.contacted === '1' } : { answer: b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.answer };
          try {
            const r = await api('PUT', `/api/places/${c.id}/contacts/${channel}`, body);
            if (!r.changed) { showMsg(msg, 'Отметка уже такая, ничего не изменилось.'); return; }
            const btn = c.buttons.find((x) => x.id === channel);
            btn.mark = r.mark;
            renderCard(item, c);
            showMsg($('[data-card-msg]', $('.card-slot', item)), 'Отметка сохранена.', 'ok');
          } catch (e) { showMsg(msg, e.message, 'error'); }
        }));
      });

      $('[data-mockup]', slot).addEventListener('click', async () => {
        try {
          const r = await api('POST', `/api/places/${c.id}/mockup`);
          c.queuedTaskId = r.task.id;
          $('[data-mockup]', slot).textContent = 'Уже в очереди';
          promptDialog(r.task, r.warnings, r.existing ? `Задача №${r.task.id} уже в очереди — вторую не создаю. Ниже её промт.` : `Задача №${r.task.id} поставлена в очередь.`);
        } catch (e) { showMsg(msg, e.message, 'error'); }
      });
    }

    $('#list').addEventListener('click', (e) => {
      const row = e.target.closest('.row');
      if (!row) return;
      const item = row.closest('.item');
      if (item.classList.contains('is-open')) {
        item.classList.remove('is-open');
        $('.card-slot', item).innerHTML = '';
        row.setAttribute('aria-expanded', 'false');
        state.openId = null;
      } else openCard(item);
    });
    $('#category-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      $$('.chip', e.currentTarget).forEach((c) => c.classList.toggle('is-on', c === chip));
      state.category = chip.dataset.category;
      loadList();
    });
    $('#show-skipped').addEventListener('change', (e) => { state.showSkipped = e.target.checked; loadList(); });

    loadSearchBlock();
    loadList();
    try {
      const { job } = await api('GET', '/api/jobs/latest', null, { quiet: true });
      renderJob(job);
      poll(job);
    } catch (e) { showJobError(e); }
  }

  // ===== Фильтры =====
  async function pageFilters() {
    const form = $('#filters-form');
    const msg = $('#filters-msg');
    let cfg;
    let current;
    try {
      [cfg, current] = await Promise.all([api('GET', '/api/config', null, { quiet: true }), api('GET', '/api/filters', null, { quiet: true })]);
    } catch (e) { showMsg(msg, e.message, 'error'); return; }

    const tiles = (items, selected, name) => items.map((it) => `<button type="button" class="tile${it.id === selected ? ' is-on' : ''}" data-${name}="${esc(it.id)}" aria-pressed="${it.id === selected}">${esc(it.name)}</button>`).join('');
    $('#f-niche').innerHTML = tiles(cfg.niches, current.niche, 'value');
    $('#f-city').innerHTML = tiles(cfg.cities, current.city, 'value');
    $('#f-amount').innerHTML = tiles(cfg.amounts.map((a) => ({ id: String(a), name: String(a) })), String(current.amount), 'value');
    $('#f-sources').innerHTML = cfg.sources.map((s) => `<label class="toggle${s.available ? '' : ' is-off'}">
      <span>${esc(s.name)}${s.available ? '' : ' <span class="soon">скоро</span>'}</span>
      <input type="checkbox" value="${esc(s.id)}"${current.sources.includes(s.id) ? ' checked' : ''}${s.available ? '' : ' disabled'}></label>`).join('');

    ['#f-niche', '#f-city', '#f-amount'].forEach((sel) => $(sel).addEventListener('click', (e) => {
      const t = e.target.closest('.tile');
      if (!t) return;
      $$('.tile', $(sel)).forEach((x) => { x.classList.toggle('is-on', x === t); x.setAttribute('aria-pressed', String(x === t)); });
      showMsg(msg, 'Есть несохранённые изменения.');
    }));
    $('#f-sources').addEventListener('change', () => showMsg(msg, 'Есть несохранённые изменения.'));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pick = (sel) => $(`${sel} .tile.is-on`)?.dataset.value;
      const body = {
        niche: pick('#f-niche'), city: pick('#f-city'), amount: Number(pick('#f-amount')),
        sources: $$('#f-sources input:checked').map((i) => i.value),
      };
      const btn = $('#filters-save');
      btn.disabled = true;
      try {
        const r = await api('PUT', '/api/filters', body);
        showMsg(msg, r.changed ? 'Сохранено. Поиск на странице «Список» возьмёт эти значения.' : 'Ничего не изменилось: эти значения уже были сохранены.', r.changed ? 'ok' : '');
      } catch (err) { showMsg(msg, err.message, 'error'); } finally { btn.disabled = false; }
    });
  }

  // ===== Макеты =====
  async function pageMakety() {
    const state = { status: '' };
    const msg = $('#tasks-msg');

    async function load() {
      const box = $('#tasks');
      try {
        const { items } = await api('GET', `/api/mockups${state.status ? `?status=${state.status}` : ''}`, null, { quiet: true });
        if (!items.length) {
          box.innerHTML = `<p class="muted">${state.status ? 'Задач с таким статусом нет.' : 'Задач пока нет. Нажми «Сборка М» в карточке.'}</p>`;
          return;
        }
        box.innerHTML = items.map((t, i) => `<div class="item" data-id="${t.id}" style="animation:row-in 260ms both ${i * 40}ms">
          <div class="card">
            <div><strong>${esc(t.name)}</strong> <span class="tag tag-${t.status}">${esc(t.statusLabel)}</span></div>
            <div class="muted">${esc(t.niche)} · ${esc(t.city)} · ${esc(t.mode)} · ${fmtDate(t.createdAt)} · <code>mockups/${esc(t.slug)}/</code></div>
            <div class="btn-row">
              ${t.mockupUrl ? `<a class="btn btn-red btn-small" href="${esc(t.mockupUrl)}" target="_blank" rel="noopener">Открыть макет</a>` : ''}
              <button class="btn btn-black btn-small" data-act="prompt">Промт</button>
              <button class="btn btn-ghost btn-small" data-act="edit">Изменить статус</button>
              <button class="btn btn-ghost btn-small" data-act="delete">Удалить задачу</button>
            </div>
            <form class="task-edit" hidden>
              <label class="field"><span>Статус</span><select name="status">
                <option value="queued"${t.status === 'queued' ? ' selected' : ''}>в очереди</option>
                <option value="built"${t.status === 'built' ? ' selected' : ''}>собран</option>
                <option value="error"${t.status === 'error' ? ' selected' : ''}>ошибка</option></select></label>
              <label class="field"><span>Адрес макета (только https://)</span><input name="mockupUrl" type="url" inputmode="url" placeholder="https://…" value="${esc(t.mockupUrl || '')}"></label>
              <div class="msg" data-edit-msg role="status" hidden></div>
              <div class="btn-row"><button type="submit" class="btn btn-red btn-small">Сохранить</button><button type="button" class="btn btn-ghost btn-small" data-act="cancel">Отмена</button></div>
            </form>
          </div></div>`).join('');
      } catch (e) {
        box.innerHTML = `<div class="msg msg-error">${esc(e.message)}</div>`;
      }
    }

    $('#tasks').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const item = btn.closest('.item');
      const id = item.dataset.id;
      const form = $('.task-edit', item);
      if (btn.dataset.act === 'prompt') {
        try { promptDialog(await api('GET', `/api/mockups/${id}`)); } catch (err) { showMsg(msg, err.message, 'error'); }
      } else if (btn.dataset.act === 'edit') {
        form.hidden = !form.hidden;
      } else if (btn.dataset.act === 'cancel') {
        form.hidden = true;
      } else if (btn.dataset.act === 'delete') {
        if (!confirm('Удалить задачу? Промт и адрес макета пропадут. Папка mockups/ в репозитории не тронется.')) return;
        try {
          await api('DELETE', `/api/mockups/${id}`);
          showMsg(msg, 'Задача удалена.', 'ok');
          load();
        } catch (err) { showMsg(msg, err.message, 'error'); }
      }
    });
    $('#tasks').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const item = form.closest('.item');
      const em = $('[data-edit-msg]', form);
      const status = form.status.value;
      const mockupUrl = form.mockupUrl.value.trim();
      if (mockupUrl && !mockupUrl.startsWith('https://')) { showMsg(em, 'Адрес макета должен начинаться с https://', 'error'); return; }
      if (status === 'built' && !mockupUrl) { showMsg(em, 'Статус «собран» нельзя поставить без адреса макета.', 'error'); return; }
      try {
        const r = await api('PUT', `/api/mockups/${item.dataset.id}`, { status, mockupUrl });
        if (!r.changed) { showMsg(em, 'Ничего не изменилось: статус и адрес уже такие.'); return; }
        showMsg(msg, `Сохранено: «${r.task.statusLabel}».`, 'ok');
        load();
      } catch (err) { showMsg(em, err.message, 'error'); }
    });
    $('#task-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      $$('.chip', e.currentTarget).forEach((c) => c.classList.toggle('is-on', c === chip));
      state.status = chip.dataset.status;
      load();
    });
    load();
  }

  // ===== Настройки =====
  function pageSettings() {
    const msg = $('#theme-msg');
    $('#theme-tiles').addEventListener('click', async (e) => {
      const t = e.target.closest('[data-theme-value]');
      if (!t) return;
      const theme = t.dataset.themeValue;
      const before = document.documentElement.dataset.theme;
      document.documentElement.dataset.theme = theme;
      try {
        const r = await api('PUT', '/api/settings/theme', { theme });
        $$('[data-theme-value]').forEach((x) => { x.classList.toggle('is-on', x === t); x.setAttribute('aria-pressed', String(x === t)); });
        showMsg(msg, r.changed ? 'Фон сохранён.' : 'Этот фон уже выбран, ничего не изменилось.', r.changed ? 'ok' : '');
      } catch (err) {
        document.documentElement.dataset.theme = before;
        showMsg(msg, `Фон не сохранён, вернул прежний. ${err.message}`, 'error');
      }
    });
  }

  // ===== Вход =====
  function pageLogin() {
    const login = $('#login-form');
    if (login) {
      login.addEventListener('submit', async (e) => {
        e.preventDefault();
        const m = $('#login-msg');
        try {
          await api('POST', '/login', { password: login.password.value });
          location.href = '/';
        } catch (err) { showMsg(m, err.message, 'error'); login.password.select(); }
      });
    }
    const hash = $('#hash-form');
    if (hash) {
      hash.addEventListener('submit', async (e) => {
        e.preventDefault();
        const m = $('#hash-msg');
        try {
          const r = await api('POST', '/api/make-hash', { password: hash.password.value });
          m.hidden = false;
          m.className = 'msg';
          m.innerHTML = `Скопируй строку целиком и вставь в Render как значение <code>PASSWORD_HASH</code>:<br><code id="hash-value">${esc(r.hash)}</code><br><button type="button" class="btn btn-black btn-small" id="hash-copy">Скопировать</button>`;
          $('#hash-copy').addEventListener('click', async () => {
            const ok = await copyText(r.hash);
            $('#hash-copy').textContent = ok ? 'Скопировано' : 'Не скопировалось — выдели вручную';
          });
        } catch (err) { showMsg(m, err.message, 'error'); }
      });
    }
  }

  const PAGES = { list: pageList, filters: pageFilters, makety: pageMakety, settings: pageSettings, login: pageLogin };
  document.addEventListener('DOMContentLoaded', () => {
    setupPrefetch();
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDialog(); });
    const fn = PAGES[document.body.dataset.page];
    if (fn) fn();
  });
})();
