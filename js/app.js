/* =====================================================================
   Astha & Neel: app logic
   ===================================================================== */
(function () {
  'use strict';

  const W = window.WEDDING;
  const EVENT_ORDER = ['home', 'groom_home', 'sangeet', 'wedding', 'groom_wedding', 'wedding_allin', 'reception'];
  const GROUP_EVENTS = {
    sangeet: ['sangeet'],
    wedding: ['sangeet', 'wedding', 'reception'],
    all: ['home', 'sangeet', 'wedding'],
    allin: ['home', 'groom_home', 'sangeet', 'wedding_allin', 'reception'],
    neel: ['groom_home', 'sangeet', 'groom_wedding', 'reception']
  };
  const IST = '+05:30';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* private mode */ } },
    del(k) { try { localStorage.removeItem(k); } catch (_) { /* private mode */ } }
  };

  // Shared links (askName) remember the name each person types on their device.
  const who = (guest) => (guest.askName && store.get('my-name')) || guest.name;

  /* ---------------- Date helpers ---------------- */
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function fmtDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return `${DAYS[dow]} ${d} ${MONTHS[m - 1]} ${y}`;
  }
  function fmtTime(hhmm) {
    let [h, m] = hhmm.split(':').map(Number);
    const ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return `${h}:${String(m).padStart(2, '0')} ${ap}`;
  }
  const eventStart = (ev) => new Date(`${ev.date}T${ev.start}:00${IST}`);
  const eventEnd = (ev) => new Date(`${ev.endDate || ev.date}T${ev.end}:00${IST}`);
  // An event has one venue (venue + mapUrl) or several (venues: [{ label, name, address, mapUrl }]).
  const venuesOf = (ev) => ev.venues || [Object.assign({}, ev.venue, { mapUrl: ev.mapUrl })];
  const venueText = (v) => [v.name, v.address].filter(Boolean).join(', ');
  const venueLine = (ev) => venuesOf(ev).map(venueText).join(' → ');
  const mapsUrl = (v) => v.mapUrl || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(venueText(v));

  /* ---------------- Guest resolution ---------------- */
  async function loadGuests() {
    try {
      const res = await fetch('guests.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(res.status);
      const raw = await res.json();
      const out = {};
      Object.keys(raw).forEach((k) => { out[k.trim().toLowerCase()] = raw[k]; });
      return out;
    } catch (e) {
      console.warn('Could not load guests.json. Serve the site over http(s), not file://.', e);
      return {};
    }
  }

  // guests.json stores a one-way fingerprint of each code, never the code itself.
  // The fingerprint is PBKDF2-SHA256 so codes can't be read back from the file.
  const CODE_SALT = 'astha-neel-2027';
  const CODE_ROUNDS = 150000;
  async function fingerprint(code) {
    if (!window.crypto || !crypto.subtle) throw new Error('insecure-context');
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(CODE_SALT), iterations: CODE_ROUNDS }, key, 256);
    return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function resolveGuest(guests) {
    const params = new URLSearchParams(location.search);
    const fromUrl = (params.get('g') || '').trim().toLowerCase();
    const code = fromUrl || (store.get('invite-code') || '');
    let g = null;
    if (code) {
      try { g = guests[await fingerprint(code)]; } catch (e) {
        console.error('Invite lookup needs https or http://localhost (not http://[::] or an IP address).', e);
      }
    }
    if (!g) return { known: false, code: fromUrl, events: [] };

    store.set('invite-code', code);
    const override = Array.isArray(g.events) && g.events.length > 0;
    const wanted = override ? g.events : (GROUP_EVENTS[g.group] || []);
    return {
      known: true,
      remembered: !fromUrl, // opened without ?g=, restored from this device
      code,
      name: g.name || 'there', // blank name → "Hey there!"
      group: g.group || 'custom',
      askName: !!g.askName,
      copyKey: g.greeting && W.GREETINGS[g.greeting] ? g.greeting : override ? 'custom' : (GROUP_EVENTS[g.group] ? g.group : 'custom'),
      events: EVENT_ORDER.filter((id) => wanted.includes(id) && W.EVENTS[id])
    };
  }

  /* ---------------- Images with graceful placeholders ---------------- */
  function placeholder(src, label) {
    const div = document.createElement('div');
    div.className = 'ph';
    div.title = src; // hover shows which file to add
    div.setAttribute('role', 'img');
    div.setAttribute('aria-label', label || 'Photo coming soon');
    return div;
  }
  function imgHTML(src, alt) {
    return `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" data-ph="${esc(src)}">`;
  }
  function wirePlaceholders(root = document) {
    $$('img[data-ph]', root).forEach((img) => {
      const swap = () => img.replaceWith(placeholder(img.dataset.ph, img.alt));
      if (img.complete && img.naturalWidth === 0) swap();
      else img.addEventListener('error', swap, { once: true });
    });
  }

  /* ---------------- Hero ---------------- */
  function renderHero(guest) {
    $('#nameOne').textContent = W.COUPLE.one;
    $('#nameTwo').textContent = W.COUPLE.two;

    const hero = $('#heroPhoto');
    hero.dataset.ph = W.HERO_PHOTO;
    hero.src = W.HERO_PHOTO;
    wirePlaceholders($('.hero-photo'));

    const copy = W.GREETINGS[guest.known ? guest.copyKey : 'guest'];
    const name = guest.known ? guest.name : '';
    $('#greeting').innerHTML =
      `<h2>${esc(copy.title.replace('{name}', name))}</h2><p>${esc(copy.body.replace('{name}', name))}${guest.known && guest.askName && W.SHARED_NOTE ? ' ' + esc(W.SHARED_NOTE) : ''}</p>`;

    if (guest.known && guest.remembered) {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'switch-code';
      sw.textContent = guest.askName ? 'Not your invite? Use a different code' : `Not ${guest.name}? Use a different code`;
      sw.addEventListener('click', () => {
        store.del('invite-code');
        store.del('my-name');
        location.href = location.pathname;
      });
      $('#greeting').appendChild(sw);
    }

    if (!guest.known) {
      const form = $('#codeForm');
      form.hidden = false;
      if (guest.code) {
        $('#codeError').textContent = `We couldn't find the code "${guest.code}". Check your link and try again.`;
        $('#codeInput').value = guest.code;
      }
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const c = $('#codeInput').value.trim().toLowerCase();
        if (!c) return;
        const url = new URL(location.href);
        url.searchParams.set('g', c);
        url.hash = '';
        location.href = url.toString();
      });
    }
  }

  function renderMandala() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '-100 -100 200 200');
    const ring = (n, make) => { for (let i = 0; i < n; i++) { const el = make(); el.setAttribute('transform', `rotate(${(360 / n) * i})`); svg.appendChild(el); } };
    const mk = (tag, attrs) => { const el = document.createElementNS(ns, tag); Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); return el; };
    svg.appendChild(mk('circle', { r: 96, fill: 'none', stroke: '#6B0F1A', 'stroke-width': 1 }));
    ring(36, () => mk('circle', { cx: 0, cy: -90, r: 3, fill: '#D4A017' }));
    ring(16, () => mk('path', { d: 'M0 -82 C12 -64 12 -48 0 -36 C-12 -48 -12 -64 0 -82Z', fill: '#F28C28' }));
    ring(16, () => mk('path', { d: 'M0 -60 C6 -52 6 -46 0 -40 C-6 -46 -6 -52 0 -60Z', fill: '#6B0F1A', transform: 'rotate(11.25)' }));
    svg.appendChild(mk('circle', { r: 34, fill: 'none', stroke: '#D4A017', 'stroke-width': 2 }));
    ring(12, () => mk('path', { d: 'M0 -32 C8 -22 8 -14 0 -8 C-8 -14 -8 -22 0 -32Z', fill: '#0F6B4F' }));
    svg.appendChild(mk('circle', { r: 7, fill: '#D4A017' }));
    $('#mandala').appendChild(svg);
  }

  /* ---------------- Countdown ---------------- */
  // Everyone counts down to the same moment: the wedding ceremony.
  function startCountdown() {
    const c = W.COUNTDOWN;
    const target = new Date(`${c.date}T${c.time}:00${IST}`);
    $('#countdownLabel').textContent = `${c.label}: ${fmtDate(c.date)}`;

    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
      if (s === 0) {
        $('#countdownLabel').textContent = "It's happening! See you there.";
      }
      const d = Math.floor(s / 86400); s -= d * 86400;
      const h = Math.floor(s / 3600); s -= h * 3600;
      const m = Math.floor(s / 60); s -= m * 60;
      $('#cdD').textContent = d; $('#cdH').textContent = pad(h); $('#cdM').textContent = pad(m); $('#cdS').textContent = pad(s);
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------------- Navigation ---------------- */
  function renderNav(guest) {
    const links = [];
    guest.events.forEach((id) => {
      const ev = W.EVENTS[id];
      links.push(id === 'sangeet' ? ['#sangeet', ev.nav, 'is-sangeet'] : [`#event-${id}`, ev.nav]);
    });
    links.push(['#gallery', 'Gallery'], ['#wall', 'The Wall']);
    if (guest.known) links.push(['#rsvp', 'RSVP', 'is-rsvp']);
    $('#navLinks').innerHTML = links.map(([href, label, cls]) => `<a href="${href}"${cls ? ` class="${cls}"` : ''}>${esc(label)}</a>`).join('');
  }

  /* ---------------- Events ---------------- */
  function renderEvents(guest) {
    if (!guest.known || !guest.events.length) return;
    $('#events').hidden = false;
    $('#eventsLead').textContent = guest.events.length === 1
      ? "Here's your event. Save the date!"
      : `You're invited to ${guest.events.length} events. Here's the plan.`;

    $('#eventCards').innerHTML = guest.events.map((id) => {
      const ev = W.EVENTS[id];
      return `
      <article class="event-card event--${id}" id="event-${id}">
        <p class="event-date">${fmtDate(ev.date)}</p>
        <h3>${esc(ev.title)}</h3>
        <p class="event-tag">${esc(ev.tagline)}</p>
        <ol class="schedule">
          ${ev.schedule.map((s) => `<li><time>${fmtTime(s.time)}</time><span>${esc(s.label)}${s.note ? `<small>${esc(s.note)}</small>` : ''}</span></li>`).join('')}
        </ol>
        ${venuesOf(ev).map((v, _, all) => `<div class="venue">${v.label ? `<span class="venue-label">${esc(v.label)}</span>` : ''}<strong>${esc(v.name)}</strong>${v.address ? `<address>${esc(v.address)}</address>` : ''}${all.length > 1 ? `<a class="venue-map" href="${esc(mapsUrl(v))}" target="_blank" rel="noopener">Open in Google Maps</a>` : ''}</div>`).join('')}
        ${ev.dress ? `<p class="dress"><span>Colour code</span>${(ev.colors || []).map((c) => `<i class="swatch" style="background:${esc(c)}"></i>`).join('')}<br>${esc(ev.dress)}</p>` : ''}
        <div class="actions">
          <button class="btn" type="button" data-ics="${id}">Add to Calendar</button>
          ${venuesOf(ev).length === 1 ? `<a class="btn btn-ghost" href="${esc(mapsUrl(venuesOf(ev)[0]))}" target="_blank" rel="noopener">Open in Google Maps</a>` : ''}
        </div>
      </article>`;
    }).join('');

    $('#eventCards').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ics]');
      if (btn) downloadICS(btn.dataset.ics);
    });
  }

  /* ---------------- .ics ---------------- */
  function icsEscape(s) {
    return String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  }
  function icsFold(line) {
    const out = [];
    while (line.length > 74) { out.push(line.slice(0, 74)); line = ' ' + line.slice(74); }
    out.push(line);
    return out.join('\r\n');
  }
  function downloadICS(id) {
    const ev = W.EVENTS[id];
    const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const desc = ev.schedule.map((s) => `${fmtTime(s.time)}: ${s.label}`).join('\n') +
      (ev.dress ? `\n\nColour code: ${ev.dress}` : '') + `\n\n${location.origin}${location.pathname}`;
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Astha and Neel//Wedding//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${id}-2027@astha-neel-wedding`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(eventStart(ev))}`,
      `DTEND:${stamp(eventEnd(ev))}`,
      `SUMMARY:${icsEscape(`${ev.title} · ${W.COUPLE.one} & ${W.COUPLE.two}`)}`,
      `LOCATION:${icsEscape(venueLine(ev))}`,
      `DESCRIPTION:${icsEscape(desc)}`,
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(ev.title + ' tomorrow!')}`, 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ];
    const blob = new Blob([lines.map(icsFold).join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `astha-neel-${id}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------------- Network ---------------- */
  async function post(payload) {
    if (!W.RSVP_ENDPOINT) {
      console.info('[demo mode] RSVP_ENDPOINT is empty; this would have been sent:', payload);
      await new Promise((r) => setTimeout(r, 600));
      return { ok: true, demo: true };
    }
    // text/plain avoids a CORS preflight, which Apps Script can't answer.
    const res = await fetch(W.RSVP_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json().catch(() => ({}));
    if (data.ok === false) throw new Error(data.error || 'Script error');
    return { ok: true };
  }

  /* ---------------- Sangeet ---------------- */
  function renderSangeet(guest) {
    if (!guest.known || !guest.events.includes('sangeet')) return;
    $('#sangeet').hidden = false;
    $('#songForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = $('#songInput');
      const song = input.value.trim();
      const status = $('#songStatus');
      const btn = e.submitter || $('#songForm button');
      if (!song) return;
      btn.disabled = true;
      status.textContent = 'Sending to the DJ…';
      try {
        const r = await post({ type: 'song', code: guest.code, name: who(guest), group: guest.group, song });
        status.textContent = r.demo ? `"${song}" noted (demo mode). Want another?` : `"${song}" is on the list. Want another?`;
        input.value = '';
      } catch (err) {
        status.textContent = "Couldn't reach the DJ booth. Try again in a moment.";
      } finally {
        btn.disabled = false;
      }
    });
  }

  /* ---------------- Gallery ---------------- */
  function renderGallery() {
    const track = $('#galleryTrack');
    const count = $('#galCount');
    const tabs = $$('.tabs [role="tab"]');

    const show = (album) => {
      const items = W.GALLERY[album] || [];
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.album === album)));
      const note = $('#galNote');
      note.textContent = W.GANG_NOTE || '';
      note.hidden = album !== 'gang' || !W.GANG_NOTE;
      track.innerHTML = items.map((p, i) => `
        <figure class="slide">
          <div class="slide-img">${imgHTML(p.src, p.caption || `Photo ${i + 1}`)}</div>
          ${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}
        </figure>`).join('');
      track.scrollLeft = 0;
      wirePlaceholders(track);
      update();
    };
    const slideW = () => { const s = $('.slide', track); return s ? s.getBoundingClientRect().width + 16 : track.clientWidth; };
    const update = () => {
      const n = $$('.slide', track).length;
      const i = Math.min(n, Math.round(track.scrollLeft / slideW()) + 1);
      count.textContent = n ? `${i} / ${n}` : '0 / 0';
    };
    tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.album)));
    $('#galPrev').addEventListener('click', () => track.scrollBy({ left: -slideW(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    $('#galNext').addEventListener('click', () => track.scrollBy({ left: slideW(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); $('#galNext').click(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); $('#galPrev').click(); }
    });
    show('us');
  }

  /* ---------------- Message wall ---------------- */
  const WALL_COLORS = ['#F28C28', '#6B0F1A', '#0F6B4F', '#D4A017', '#FF2E88'];
  const WALL_TILTS = [-1.5, 1, -0.5, 1.5, -1, 0.5];
  let wallItems = [];

  function drawWall() {
    const box = $('#quoteWall');
    const pinned = (W.WALL_PINNED || []).map((q) => Object.assign({ pinned: true }, q));
    const all = pinned.concat(wallItems);
    box.innerHTML = all.map((q, i) => `
      <blockquote class="quote${q.pinned ? ' quote--pinned' : ''}" style="--qc:${WALL_COLORS[i % WALL_COLORS.length]};--r:${WALL_TILTS[i % WALL_TILTS.length]}deg">
        <p>${esc(q.message)}</p>
        <cite>${esc(q.name)}</cite>
      </blockquote>`).join('') +
      (wallItems.length ? '' : '<p class="wall-empty">Your note goes here. Be the first one on the wall!</p>');
  }

  async function loadWall() {
    if (!W.RSVP_ENDPOINT) {
      wallItems = JSON.parse(store.get('demo-wall') || '[]');
      drawWall();
      return;
    }
    $('#quoteWall').innerHTML = '<p class="wall-empty">Loading the wall…</p>';
    try {
      const res = await fetch(`${W.RSVP_ENDPOINT}?action=wall`, { redirect: 'follow' });
      const data = await res.json();
      wallItems = Array.isArray(data.messages) ? data.messages : [];
    } catch (e) {
      console.warn('Could not load wall', e);
      wallItems = [];
    }
    drawWall();
  }

  function renderWallForm(guest) {
    if (!guest.known) return;
    const form = $('#wallForm');
    form.hidden = false;
    if (guest.askName) {
      $('#wallNameField').hidden = false;
      $('#wallName').value = store.get('my-name') || '';
    } else {
      $('#wallFrom').textContent = `Posting as ${guest.name}`;
    }
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = $('#wallMsg').value.trim();
      const status = $('#wallStatus');
      const btn = form.querySelector('button');
      if (!msg) return;
      btn.disabled = true;
      status.textContent = 'Pinning it up…';
      try {
        const name = guest.askName ? $('#wallName').value.trim() : guest.name;
        if (!name) { status.textContent = 'Add your name so we know who it\'s from.'; $('#wallName').focus(); return; }
        if (guest.askName) store.set('my-name', name);
        const r = await post({ type: 'wall', code: guest.code, name, group: guest.group, message: msg });
        wallItems.unshift({ name, message: msg });
        if (r.demo) store.set('demo-wall', JSON.stringify(wallItems));
        drawWall();
        $('#wallMsg').value = '';
        status.textContent = r.demo ? "You're on the wall (demo mode: only you can see it)." : "You're on the wall! Thank you.";
      } catch (err) {
        status.textContent = "That didn't post. Try again in a moment.";
      } finally {
        btn.disabled = false;
      }
    });
  }

  /* ---------------- RSVP ---------------- */
  function renderRSVP(guest) {
    if (!guest.known || !guest.events.length) return;
    $('#rsvp').hidden = false;
    if (W.RSVP_BY) $('#rsvpBy').textContent = `Kindly reply by ${W.RSVP_BY}`;

    const form = $('#rsvpForm');
    $('#rName').value = guest.askName ? (store.get('my-name') || '') : guest.name;
    const syncPlus = () => {
      const coming = (form.querySelector('input[name="coming"]:checked') || {}).value === 'yes';
      const plus = (form.querySelector('input[name="plusone"]:checked') || {}).value === 'yes';
      $('#rPlusWrap').hidden = !coming;
      $('#rPlusNameField').hidden = !(coming && plus);
    };
    form.addEventListener('change', (e) => {
      if (e.target.name === 'coming') $('#rComing').classList.remove('invalid');
      if (e.target.name === 'plusone') $('#rPlus').classList.remove('invalid');
      syncPlus();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = $('#rError');
      err.textContent = '';
      const name = $('#rName').value.trim();
      if (!name) { err.textContent = 'Please add your name.'; $('#rName').focus(); return; }
      if (guest.askName) store.set('my-name', name);
      const picked = form.querySelector('input[name="coming"]:checked');
      if (!picked) {
        $('#rComing').classList.add('invalid');
        err.textContent = 'Please tell us if you\'re coming.';
        form.querySelector('input[name="coming"]').focus();
        return;
      }

      const coming = picked.value === 'yes';
      const plusPicked = form.querySelector('input[name="plusone"]:checked');
      if (coming && !plusPicked) {
        $('#rPlus').classList.add('invalid');
        err.textContent = 'Let us know if you\'re bringing a plus one.';
        form.querySelector('input[name="plusone"]').focus();
        return;
      }
      const plusOne = coming && plusPicked.value === 'yes' ? 'yes' : 'no';
      const plusOneName = plusOne === 'yes' ? $('#rPlusName').value.trim() : '';

      const payload = { type: 'rsvp', code: guest.code, name, group: guest.group, invited: guest.events, coming: picked.value, plusOne, plusOneName };
      const btn = $('#rSubmit');
      btn.disabled = true;
      btn.textContent = 'Sending…';
      try {
        const r = await post(payload);
        store.set(`rsvp-${guest.code}`, JSON.stringify({ at: Date.now(), payload }));
        showThanks(guest, payload, r.demo);
      } catch (ex) {
        console.error(ex);
        err.innerHTML = 'Hmm, that didn\'t go through. Check your connection and try again.' + whatsappFallback(payload);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Send RSVP';
      }
    });

    $('#rAgain').addEventListener('click', () => {
      $('#rThanks').hidden = true;
      form.hidden = false;
      form.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });

    // Returning guest: restore their last answer.
    const prev = store.get(`rsvp-${guest.code}`);
    if (prev) {
      try {
        const { payload } = JSON.parse(prev);
        const inp = payload.coming && form.querySelector(`input[name="coming"][value="${payload.coming}"]`);
        if (!inp) return;
        inp.checked = true;
        if (payload.name) $('#rName').value = payload.name;
        const pInp = payload.plusOne && form.querySelector(`input[name="plusone"][value="${payload.plusOne}"]`);
        if (pInp) pInp.checked = true;
        if (payload.plusOneName) $('#rPlusName').value = payload.plusOneName;
        syncPlus();
        showThanks(guest, payload, false, true);
      } catch (_) { /* ignore */ }
    }
  }

  function whatsappFallback(p) {
    if (!W.CONTACT_WHATSAPP) return '';
    const plus = p.plusOne === 'yes' ? ` +1${p.plusOneName ? ` (${p.plusOneName})` : ''}` : '';
    const text = `RSVP from ${p.name} (${p.code}): ${p.coming === 'yes' ? 'Coming!' + plus : 'Not coming'}`;
    return ` Or <a href="https://wa.me/${esc(W.CONTACT_WHATSAPP)}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">send it on WhatsApp</a>.`;
  }

  function showThanks(guest, p, demo, returning) {
    const title = $('#rThanksTitle');
    const body = $('#rThanksBody');
    if (p.coming === 'yes') {
      title.textContent = returning ? `You're on the list, ${p.name}!` : `Thank you, ${p.name}!`;
      body.textContent = guest.events.includes('sangeet')
        ? 'See you on the dance floor. Stretch beforehand, we mean it.'
        : "We can't wait to celebrate with you.";
    } else {
      title.textContent = `We'll miss you, ${p.name}`;
      body.textContent = "Thanks for letting us know. We'll send photos, and we'll dance one for you.";
    }
    if (demo) body.textContent += ' (Demo mode: RSVP_ENDPOINT isn\'t set yet, so nothing was saved.)';
    $('#rsvpForm').hidden = true;
    const t = $('#rThanks');
    t.hidden = false;
    if (!returning) t.focus();
  }

  /* ---------------- Music ---------------- */
  function setupMusic() {
    const tracks = (W.MUSIC || []).filter((t) => t && t.src);
    if (!tracks.length) return;
    const box = $('#music');
    const btn = $('#musicToggle');
    const title = $('#musicTitle');
    const audio = new Audio();
    audio.preload = 'none'; // nothing downloads until the guest taps play
    let i = 0;
    let wasPlaying = false;

    const load = (n) => { i = (n + tracks.length) % tracks.length; audio.src = tracks[i].src; title.textContent = tracks[i].title; };
    const ui = () => {
      const on = !audio.paused;
      box.classList.toggle('playing', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
      btn.querySelector('.music-icon').textContent = on ? '❚❚' : '♪';
    };
    const play = () => audio.play().catch((e) => console.warn('Music could not play', e));

    load(0);
    box.hidden = false;
    btn.addEventListener('click', () => (audio.paused ? play() : audio.pause()));
    $('#musicNext').addEventListener('click', () => { load(i + 1); play(); });
    audio.addEventListener('play', ui);
    audio.addEventListener('pause', ui);
    audio.addEventListener('ended', () => { load(i + 1); play(); });
    let failures = 0;
    audio.addEventListener('playing', () => { failures = 0; });
    audio.addEventListener('error', () => {
      // Skip a missing or broken file, but stop if every track fails.
      if (++failures < tracks.length) { load(i + 1); play(); } else { ui(); }
    });
    // Pause when the guest switches apps or tabs; resume when they come back.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { wasPlaying = !audio.paused; audio.pause(); }
      else if (wasPlaying) { play(); }
    });
  }

  /* ---------------- Petals ---------------- */
  function startPetals() {
    if (reduceMotion) return;
    const box = $('#petals');
    const colors = ['#F28C28', '#FFB020', '#E8890C', '#B3122E', '#FFD27A'];
    const n = window.innerWidth < 600 ? 12 : 20;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'petal';
      p.style.left = Math.random() * 100 + 'vw';
      p.style.setProperty('--s', 8 + Math.random() * 10 + 'px');
      p.style.setProperty('--c', colors[i % colors.length]);
      p.style.setProperty('--d', 10 + Math.random() * 12 + 's');
      p.style.setProperty('--delay', -Math.random() * 20 + 's');
      p.style.setProperty('--drift', (Math.random() * 120 - 60) + 'px');
      box.appendChild(p);
    }
  }

  /* ---------------- Boot ---------------- */
  async function init() {
    renderMandala();
    startPetals();
    setupMusic();
    renderGallery();
    loadWall();

    const guest = await resolveGuest(await loadGuests());
    document.documentElement.dataset.guest = guest.known ? guest.copyKey : 'none';
    renderHero(guest);
    renderNav(guest);
    startCountdown();
    renderEvents(guest);
    renderSangeet(guest);
    renderWallForm(guest);
    renderRSVP(guest);

    // Re-apply hash scrolling now that hidden sections exist.
    if (location.hash) {
      const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (t) t.scrollIntoView();
    }
  }

  init();
})();
