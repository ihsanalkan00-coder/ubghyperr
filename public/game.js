// Unblocked Arcade — catalog, filters, favorites and the game player.
// Catalog data comes from games.json (built from UBGHyper's public unblocked-games repo).
// Games are embedded from that project's public hosting: /g/<slug>/ shells (assets on jsDelivr)
// for games that have one, otherwise the game's folder on its shard.

const SHELL_BASE  = 'https://ubghyper.github.io/g/';
const FOLDER_BASE = 'https://ubghyper.github.io/GameList.github.io/';
const FAV_KEY = 'ua:favs';
const RECENT_KEY = 'ua:recent';
const RECENT_MAX = 12;
const PERKS = ['slope', 'cuphead', '2048', 'retro bowl', 'subway surfers', 'minecraft', 'happy wheels', 'granny', 'terraria', 'fnaf', 'temple run 2', 'among us', 'moto x3m', 'ovo'];

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tagLabel = (t) => (!t ? '' : t === 'rpg' ? 'RPG' : t.charAt(0).toUpperCase() + t.slice(1));
const fmt = (n) => Number(n).toLocaleString('en-US');
// Line icons come from the inline sprite in index.html; every glyph is an <svg class="icon">.
const ic = (n, extra = '') => `<svg class="icon${extra ? ' ' + extra : ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

const SORTS = {
  popular: (a, b) => b.rc - a.rc || b.r - a.r || a.n.localeCompare(b.n),
  rating: (a, b) => rateKey(b) - rateKey(a) || b.rc - a.rc || a.n.localeCompare(b.n),
  new: (a, b) => b.new - a.new || b.rc - a.rc || a.n.localeCompare(b.n),
  az: (a, b) => a.n.localeCompare(b.n, undefined, { sensitivity: 'base' }),
};
const rateKey = (g) => (g.rc >= 3 ? g.r : 0);

const state = {
  all: [], bySlug: new Map(), bytes: null, urls: new Map(),
  q: '', cat: 'All', sort: 'popular',
  favs: new Set(read(FAV_KEY, [])),
  recent: read(RECENT_KEY, []),
  current: null, pending: null,
  tick: null, auto: null,
};

function read(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked or full */ }
}

const el = {
  cats: $('cats'), chips: $('chips'), search: $('search'), sort: $('sort'),
  featured: $('featuredCard'), grid: $('grid'), gridTitle: $('gridTitle'), count: $('count'), empty: $('empty'),
  recent: $('recent'), favs: $('favs'), total: $('gameTotal'),
  player: $('player'), playerTitle: $('playerTitle'), playerMeta: $('playerMeta'), favBtn: $('favBtn'),
  fsBtn: $('fsBtn'), fsIcon: $('fsIcon'), fsLabel: $('fsLabel'), closePlayer: $('closePlayer'), openTab: $('openTab'), stage: $('stage'),
  interstitial: $('interstitial'), skipText: $('skipText'), skipBtn: $('skipBtn'),
};

const playUrl = (g) => (g.sh ? SHELL_BASE : FOLDER_BASE) + encodeURIComponent(g.u) + '/';

// Thumbnails: all 726 WebP files are packed end to end into THUMB_PARTS chunks (thumbs-0.bin …);
// each game carries its byte offset (o) and length (l) in the joined stream.
// Slice one out as a Blob URL and reuse it for the session.
const THUMB_PARTS = 5;

async function loadThumbs() {
  try {
    const parts = await Promise.all(
      Array.from({ length: THUMB_PARTS }, (_, i) => fetch(`thumbs-${i}.bin`).then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.arrayBuffer();
      }))
    );
    const bytes = new Uint8Array(parts.reduce((n, b) => n + b.byteLength, 0));
    let off = 0;
    for (const b of parts) { bytes.set(new Uint8Array(b), off); off += b.byteLength; }
    return bytes;
  } catch {
    return null; // tiles still work, just without pictures
  }
}

function thumb(g) {
  if (!state.bytes || g.o < 0 || !g.l) return '';
  let url = state.urls.get(g.u);
  if (!url) {
    url = URL.createObjectURL(new Blob([state.bytes.subarray(g.o, g.o + g.l)], { type: 'image/webp' }));
    state.urls.set(g.u, url);
  }
  return url;
}

/* ── Catalog ─────────────────────────────────────────────── */

async function init() {
  el.grid.innerHTML = '<p class="grid-msg">Loading games…</p>';
  let data;
  try {
    const res = await fetch('games.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    data = await res.json();
  } catch (err) {
    el.grid.innerHTML = '<p class="grid-msg">The game catalog could not be loaded. Refresh the page to try again.</p>';
    return;
  }
  state.all = data;
  state.bySlug = new Map(data.map((g) => [g.u, g]));
  state.bytes = await loadThumbs();

  el.total.textContent = fmt(data.length);
  el.search.placeholder = `Search ${data.length} games… e.g. slope, cuphead`;

  buildCats();
  buildChips();
  renderFeatured();
  renderGrid();
  renderRecent();
  renderFavs();
  openFromHash();
}

/* ── Filters ─────────────────────────────────────────────── */

function buildCats() {
  const counts = new Map();
  for (const g of state.all) for (const t of g.t) counts.set(t, (counts.get(t) || 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([t]) => t);
  el.cats.innerHTML = ['All', ...top].map((c) =>
    `<button type="button" class="navlink${c === state.cat ? ' active' : ''}" data-cat="${esc(c)}" aria-pressed="${c === state.cat}">${c === 'All' ? 'All games' : esc(tagLabel(c))}</button>`
  ).join('');
}

function buildChips() {
  const names = state.all.map((g) => g.n.toLowerCase());
  const quick = PERKS.filter((p) => names.some((n) => n.includes(p)))
    .sort((a, b) => a.localeCompare(b));
  el.chips.innerHTML = quick.map((q) => `<button type="button" class="chip" data-q="${esc(q)}">${esc(tagLabel(q))}</button>`).join('')
    + `<button type="button" class="chip random" data-random>${ic('shuffle')} Surprise me</button>`;
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  const list = state.all.filter((g) => {
    if (state.cat !== 'All' && !g.t.includes(state.cat)) return false;
    if (!q) return true;
    return g.n.toLowerCase().includes(q) || g.u.toLowerCase().includes(q) || g.t.some((t) => t.includes(q));
  });
  return list.sort(SORTS[state.sort] || SORTS.popular);
}

/* ── Featured card ───────────────────────────────────────── */

function renderFeatured() {
  // Kept out of the hero slot: an entry from the source catalog with an offensive title.
  const HIDE_FROM_HERO = /epstein/i;
  const pool = [...state.all].sort(SORTS.popular).slice(0, 20)
    .filter((g) => g.rc >= 5 && !HIDE_FROM_HERO.test(g.n))
    .sort((a, b) => b.r - a.r).slice(0, 4);
  const g = pool[Math.floor(Math.random() * pool.length)] || [...state.all].sort(SORTS.popular)[0];
  if (!g) return;
  el.featured.innerHTML = `
    <p class="fc-label">Featured game · top rated</p>
    <div class="fc-thumb">${thumb(g) ? `<img src="${thumb(g)}" alt="${esc(g.n)}" width="480" height="300" decoding="async">` : ''}</div>
    <div class="fc-body">
      <h3>${esc(g.n)}</h3>
      <div class="fc-meta">
        ${g.rc ? `<span class="star" title="${g.r.toFixed(1)} average from ${fmt(g.rc)} votes">${ic('star', 'icon-fill')} ${g.r.toFixed(1)}</span><span>${fmt(g.rc)} votes</span>` : '<span class="star">No votes yet</span>'}
        <span>${esc(g.t.slice(0, 3).map(tagLabel).join(', '))}</span>
      </div>
      <p>${esc(g.d)}</p>
      <button type="button" class="btn-play" data-play="${esc(g.u)}">${ic('play', 'icon-fill')} Play now</button>
    </div>`;
}

/* ── Grid ────────────────────────────────────────────────── */

function tileHtml(g) {
  const fav = state.favs.has(g.u);
  const rating = g.rc ? `${ic('star', 'icon-fill')} ${g.r.toFixed(1)}` : 'No rating';
  const ratingTitle = g.rc ? `${g.r.toFixed(1)} average from ${fmt(g.rc)} votes` : 'No votes yet';
  return `<article class="tile">
    <button type="button" class="tile-play" data-play="${esc(g.u)}" aria-label="Play ${esc(g.n)}">
      <span class="tile-thumb">
        ${thumb(g) ? `<img src="${thumb(g)}" alt="" width="300" height="300" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
        ${g.new ? '<span class="badge">New</span>' : ''}${g.bad ? '<span class="badge warn" title="Players reported this game can be glitchy">Buggy</span>' : ''}
        <span class="tile-go" aria-hidden="true">${ic('play', 'icon-fill')}</span>
      </span>
      <span class="tile-name">${esc(g.n)}</span>
      <span class="tile-meta"><span class="star" title="${ratingTitle}">${rating}</span><span class="tag">${esc(tagLabel(g.t[0] || ''))}</span></span>
    </button>
    <button type="button" class="tile-fav" data-fav="${esc(g.u)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(g.n)} ${fav ? 'from' : 'to'} favorites">${ic('heart')}</button>
  </article>`;
}

function renderGrid() {
  const list = filtered();
  el.grid.innerHTML = list.map(tileHtml).join('');
  el.count.textContent = `${fmt(list.length)} ${list.length === 1 ? 'game' : 'games'}`;
  const searching = state.q.trim() !== '';
  el.gridTitle.textContent = state.cat === 'All' ? (searching ? 'Search results' : 'All games') : `${tagLabel(state.cat)} games`;
  if (!list.length) {
    el.empty.innerHTML = `No games match ${searching ? `“${esc(state.q.trim())}”` : 'those filters'}. <button type="button" data-clear="filters">Clear search and filters</button>`;
    el.empty.hidden = false;
  } else {
    el.empty.hidden = true;
  }
}

function clearFilters() {
  state.q = ''; state.cat = 'All';
  el.search.value = '';
  buildCats();
  renderGrid();
}

/* ── Favorites & recently played ─────────────────────────── */

function miniList(slugs) {
  const items = slugs.map((s) => state.bySlug.get(s)).filter(Boolean);
  return '<div class="mini-list">' + items.map((g) =>
    `<button type="button" class="mini-row" data-play="${esc(g.u)}">
      ${thumb(g) ? `<img src="${thumb(g)}" alt="" width="40" height="40" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
      <span><b>${esc(g.n)}</b><small>${esc(tagLabel(g.t[0] || ''))}${g.rc ? ` · ${g.r.toFixed(1)}` : ''}</small></span>
    </button>`).join('') + '</div>';
}

function renderRecent() {
  if (!state.recent.length) {
    el.recent.innerHTML = '<p class="muted">Games you play show up here.</p>';
    return;
  }
  el.recent.innerHTML = '<div class="panel-head"><span></span><button type="button" class="panel-clear" data-clear="recent">Clear</button></div>' + miniList(state.recent);
}

function renderFavs() {
  const slugs = [...state.favs].filter((s) => state.bySlug.has(s));
  if (!slugs.length) {
    el.favs.innerHTML = '<p class="muted">Tap the heart on any game to save it here.</p>';
    return;
  }
  el.favs.innerHTML = '<div class="panel-head"><span></span><button type="button" class="panel-clear" data-clear="favs">Clear all</button></div>' + miniList(slugs);
}

function syncFavUi(slug) {
  const on = state.favs.has(slug);
  document.querySelectorAll('[data-fav]').forEach((btn) => {
    if (btn.dataset.fav !== slug) return;
    const g = state.bySlug.get(slug);
    btn.setAttribute('aria-pressed', String(on));
    if (g) btn.setAttribute('aria-label', `${on ? 'Remove' : 'Add'} ${g.n} ${on ? 'from' : 'to'} favorites`);
  });
  if (state.current && state.current.u === slug) {
    el.favBtn.setAttribute('aria-pressed', String(on));
    el.favBtn.title = on ? 'Remove from favorites' : 'Add to favorites';
  }
}

function toggleFav(slug) {
  if (!state.bySlug.has(slug)) return;
  if (state.favs.has(slug)) state.favs.delete(slug); else state.favs.add(slug);
  write(FAV_KEY, [...state.favs]);
  syncFavUi(slug);
  renderFavs();
}

function addRecent(slug) {
  state.recent = [slug, ...state.recent.filter((s) => s !== slug)].slice(0, RECENT_MAX);
  write(RECENT_KEY, state.recent);
  renderRecent();
}

/* ── Pre-roll interstitial ───────────────────────────────── */

function clearPreRoll() {
  clearInterval(state.tick); clearTimeout(state.auto);
  state.tick = null; state.auto = null;
}

function requestLaunch(slug) {
  const g = state.bySlug.get(slug);
  if (!g) return;
  clearPreRoll();
  state.pending = g;
  let left = 3;
  el.skipBtn.disabled = true;
  el.skipText.textContent = `${g.n} starts in ${left}…`;
  if (!el.interstitial.open) el.interstitial.showModal();
  state.tick = setInterval(() => {
    left -= 1;
    if (left > 0) { el.skipText.textContent = `${g.n} starts in ${left}…`; return; }
    clearInterval(state.tick); state.tick = null;
    el.skipText.textContent = `Starting ${g.n}…`;
    el.skipBtn.disabled = false;
    el.skipBtn.focus();
    state.auto = setTimeout(startPending, 1200);
  }, 1000);
}

function startPending() {
  const g = state.pending;
  clearPreRoll();
  state.pending = null;
  if (el.interstitial.open) el.interstitial.close();
  if (g) openPlayer(g);
}

function cancelPending() {
  clearPreRoll();
  state.pending = null;
}

/* ── Player ──────────────────────────────────────────────── */

function openPlayer(g, { pushHash = true } = {}) {
  state.current = g;
  el.playerTitle.textContent = g.n;
  const bits = [g.rc ? `${g.r.toFixed(1)} from ${fmt(g.rc)} votes` : 'No votes yet', g.t.map(tagLabel).join(', ')];
  if (g.c) bits.push(g.c);
  el.playerMeta.textContent = bits.filter(Boolean).join(' · ');
  el.playerMeta.title = g.c || '';

  const url = playUrl(g);
  el.openTab.href = url;
  el.stage.innerHTML = `<p class="stage-loading"><span>Loading ${esc(g.n)}…</span></p>`;
  const frame = document.createElement('iframe');
  frame.src = url;
  frame.title = g.n;
  frame.allow = 'autoplay; fullscreen; gamepad; accelerometer; gyroscope; clipboard-write';
  frame.setAttribute('allowfullscreen', '');
  frame.setAttribute('referrerpolicy', 'no-referrer');
  frame.addEventListener('load', () => { const note = el.stage.querySelector('.stage-loading'); if (note) note.remove(); });
  el.stage.appendChild(frame);

  syncFavUi(g.u);
  addRecent(g.u);
  if (!el.player.open) el.player.showModal();
  if (pushHash) history.replaceState(null, '', '#play=' + encodeURIComponent(g.u));
}

function closePlayer() {
  if (el.player.open) el.player.close();
}

el.player.addEventListener('close', () => {
  state.current = null;
  el.stage.innerHTML = '';
  if (location.hash.startsWith('#play=')) history.replaceState(null, '', location.pathname + location.search);
  if (document.fullscreenElement === el.player) document.exitFullscreen().catch(() => {});
  updateFsLabel();
});

function updateFsLabel() {
  const on = document.fullscreenElement === el.player || document.webkitFullscreenElement === el.player;
  el.fsLabel.textContent = on ? 'Exit fullscreen' : 'Fullscreen';
  const use = el.fsIcon && el.fsIcon.querySelector('use');
  if (use) use.setAttribute('href', on ? '#i-minimize' : '#i-maximize');
}

function toggleFullscreen() {
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  if (fsEl) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document).catch?.(() => {});
  } else {
    const req = el.player.requestFullscreen || el.player.webkitRequestFullscreen;
    if (req) req.call(el.player).catch?.(() => {});
  }
}

document.addEventListener('fullscreenchange', updateFsLabel);
document.addEventListener('webkitfullscreenchange', updateFsLabel);

el.closePlayer.addEventListener('click', closePlayer);
el.fsBtn.addEventListener('click', toggleFullscreen);
el.favBtn.addEventListener('click', () => { if (state.current) toggleFav(state.current.u); });
el.skipBtn.addEventListener('click', startPending);
el.interstitial.addEventListener('cancel', cancelPending);
el.interstitial.addEventListener('close', () => { if (state.pending) cancelPending(); });

/* ── Inputs ──────────────────────────────────────────────── */

el.search.addEventListener('input', () => { state.q = el.search.value; renderGrid(); });
el.sort.addEventListener('change', () => { state.sort = el.sort.value; renderGrid(); });

document.addEventListener('click', (ev) => {
  const t = ev.target;
  const play = t.closest('[data-play]');
  if (play) { ev.preventDefault(); requestLaunch(play.dataset.play); return; }
  const fav = t.closest('[data-fav]');
  if (fav) { ev.preventDefault(); toggleFav(fav.dataset.fav); return; }
  const clear = t.closest('[data-clear]');
  if (clear) {
    const what = clear.dataset.clear;
    if (what === 'filters') clearFilters();
    if (what === 'recent') { state.recent = []; write(RECENT_KEY, []); renderRecent(); }
    if (what === 'favs') { state.favs.clear(); write(FAV_KEY, []); renderFavs(); renderGrid(); syncFavUi(state.current ? state.current.u : ''); }
    return;
  }
  const cat = t.closest('[data-cat]');
  if (cat) {
    state.cat = cat.dataset.cat;
    el.cats.querySelectorAll('[data-cat]').forEach((b) => {
      const on = b === cat;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    renderGrid();
    return;
  }
  const chip = t.closest('[data-q]');
  if (chip) {
    state.q = chip.dataset.q;
    el.search.value = state.q;
    renderGrid();
    $('grid').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (t.closest('[data-random]')) {
    const pool = filtered();
    const from = pool.length ? pool : state.all;
    if (from.length) requestLaunch(from[Math.floor(Math.random() * from.length)].u);
  }
});

/* ── Deep link: #play=<slug> ─────────────────────────────── */

function openFromHash() {
  const m = /^#play=(.+)$/.exec(location.hash);
  if (!m) return;
  let slug = m[1];
  try { slug = decodeURIComponent(slug); } catch { /* keep raw */ }
  const g = state.bySlug.get(slug);
  if (g) openPlayer(g, { pushHash: false });
}

window.addEventListener('hashchange', () => {
  const m = /^#play=(.+)$/.exec(location.hash);
  if (!m) { if (el.player.open) closePlayer(); return; }
  let slug = m[1];
  try { slug = decodeURIComponent(slug); } catch { /* keep raw */ }
  const g = state.bySlug.get(slug);
  if (g && (!state.current || state.current.u !== g.u)) { cancelPending(); if (el.interstitial.open) el.interstitial.close(); openPlayer(g, { pushHash: false }); }
});

init();
