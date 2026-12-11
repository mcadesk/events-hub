import { CFG, db, app, esc, store, session, go, cedi, priceText, photoUrl, hash, ICONS, placeholder, catPhoto, banner,
  ref, townOptions, catOptions, me, clearMe, toast, regionOf, thumbImg, toGhanaPhone, localPhone, NO_CASH } from './core.js?v=63';
import { SAMPLE_LISTINGS } from './sample.js?v=63';

let REF = null;
const waNumber = (n) => String(n || '').replace(/[^0-9]/g, '');
const waLink = (l) => `https://wa.me/${waNumber(l.whatsapp)}?text=${encodeURIComponent(`Hello ${l.business_name}, I found you on YAHYIAM. I'd like to ask about your services for an event.`)}`;
const isDemo = () => session.get('eh-demo') === '1';
const setDemo = (on) => { session.set('eh-demo', on ? '1' : null); document.getElementById('demo-banner').hidden = !on; };

async function updateAccountLink() {
  const u = await me();
  const a = document.getElementById('account-link');
  if (!a) return;
  a.textContent = u ? 'My account' : 'Sign in';
  a.href = u ? '#/me' : '#/signin';
}
db.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') { clearMe(); updateAccountLink(); }
  if (event === 'PASSWORD_RECOVERY') go('/reset');
  if (event === 'SIGNED_IN' && session.get('eh-oauth')) {
    // Back from "Continue with Google": tidy the address bar and return to where the person was
    session.set('eh-oauth', null);
    const back = session.get('eh-return'); session.set('eh-return', null);
    history.replaceState(null, '', location.pathname + (back && !back.includes('signin') ? back : '#/me'));
    setTimeout(render, 0);
  }
});

/* ---------- router ---------- */
function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(qs || '') };
}

async function render() {
  const { parts, params } = parseHash();
  document.body.classList.remove('has-cta');
  document.querySelector('.sticky-cta')?.remove();
  document.getElementById('demo-banner').hidden = !isDemo();
  try {
    REF = await ref();
    if (parts.length === 0) return home();
    if (['signin', 'me', 'reset'].includes(parts[0])) {
      const dash = await import('./dash.js?v=63');
      return dash.route(parts, params);
    }
    if (parts[0] === 't' && parts[1] && !parts[2]) return townPage(parts[1]);
    if (parts[0] === 't' && parts[1] && parts[2]) return results(parts[1], parts[2], params);
    if (parts[0] === 'l' && parts[1]) return listingPage(parts[1]);
    if (parts[0] === 'f' && parts[1]) return flyerPage(parts[1]);
    if (parts[0] === 'finance') return financePage();
    if (parts[0] === 'permits') return permitsPage();
    if (parts[0] === 'about') return aboutPage();
    if (parts[0] === 'donate') return donatePage();
    if (parts[0] === 'join') return joinPage();
    if (parts[0] === 'list') return listPage();
    return notFound();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="wrap section"><div class="notice error">Sorry, something went wrong loading this page. Check your internet connection and try again.</div></div>`;
  } finally {
    window.scrollTo(0, 0);
  }
}
window.addEventListener('hashchange', render);
document.getElementById('demo-off').addEventListener('click', () => { setDemo(false); render(); });

/* ---------- pages ---------- */
function home() {
  const saved = store.get('eh-town', CFG.defaultTown);
  const town = REF.townBySlug[saved] ? saved : (REF.townBySlug[CFG.defaultTown] ? CFG.defaultTown : REF.towns[0]?.slug);
  document.title = 'YAHYIAM — find everything for your event';
  app.innerHTML = `
  <section class="hero" style="--hero-img:url('${catPhoto('hero', 1400, 800)}')"><div class="wrap">
    <h1>Everything for your event, in one place</h1>
    <p>Find venues, canopies, caterers, market sellers, decorators, artisans, tailors, photographers, delivery riders and more near you — then talk to them directly on WhatsApp.</p>
    <form class="finder" id="finder">
      <div class="finder-row">
        <div class="field"><label for="f-town">Town</label><select id="f-town">${townOptions(town)}</select></div>
        <div class="field"><label for="f-cat">I need</label><select id="f-cat">${catOptions('all', 'Everything')}</select></div>
        <button class="btn btn-gold" type="submit">Find suppliers</button>
      </div>
    </form>
  </div></section>

  <section class="section" style="padding-bottom:0"><div class="wrap" id="flyer-sec"></div><div class="wrap" id="sup-sec"></div></section>

  <section class="section"><div class="wrap">
    <div class="section-head"><h2>Browse by category</h2><a href="#/t/${esc(town)}" id="town-link">See all in your town</a></div>
    <div class="cat-grid">${REF.top.map((c) => `
      <a class="cat cat-photo" href="#/t/${esc(town)}/${esc(c.slug)}" data-cat="${esc(c.slug)}">
        ${catPhoto(c.slug) ? `<img src="${catPhoto(c.slug)}" alt="" loading="lazy" width="480" height="320">` : `<span class="cat-icon" aria-hidden="true">${ICONS[c.slug] || '•'}</span>`}
        <span class="cat-name">${esc(c.name)}</span>
      </a>`).join('')}</div>
  </div></section>

  <section class="section"><div class="wrap">
    <h2>How it works</h2>
    <div class="how">
      <div class="panel"><b>1. Pick your town</b>See suppliers based there, plus those who travel to you.</div>
      <div class="panel"><b>2. Compare</b>Photos, price ranges, reviews and verified badges.</div>
      <div class="panel"><b>3. WhatsApp or call</b>Agree everything directly with the supplier. YAHYIAM is free.</div>
    </div>
  </div></section>

  <section class="section" style="padding-bottom:0"><div class="wrap">
    <div class="donate-band"><div><b>YAHYIAM is free for everyone.</b> If it helps you, please consider donating towards the projects of MEYE CATHOLIC ASOREBA.</div><a class="btn btn-small btn-gold" href="#/donate">Donate</a></div>
  </div></section>

  <section class="section"><div class="wrap">
    <div class="cta-band">
      <div><h3>Do you supply events?</h3><span class="muted">Canopies, food, decor, sewing, sound, transport — list your business free. The first 10 in each town get 3 months featured free.</span></div>
      <a class="btn" href="#/list">List your business</a>
    </div>
  </div></section>`;

  const townSel = document.getElementById('f-town');
  const loadFlyers = () => { const t = REF.townBySlug[townSel.value]; if (t) { flyerSection(t, document.getElementById('flyer-sec')).catch(() => {}); supportersSection(t, document.getElementById('sup-sec')).catch(() => {}); } };
  loadFlyers();
  townSel.addEventListener('change', () => {
    loadFlyers();
    store.set('eh-town', townSel.value);
    document.getElementById('town-link').href = `#/t/${townSel.value}`;
    document.querySelectorAll('[data-cat]').forEach((a) => { a.href = `#/t/${townSel.value}/${a.dataset.cat}`; });
  });
  document.getElementById('finder').addEventListener('submit', (e) => {
    e.preventDefault();
    store.set('eh-town', townSel.value);
    go(`/t/${townSel.value}/${document.getElementById('f-cat').value}`);
  });
}

async function townPage(townSlug) {
  const town = REF.townBySlug[townSlug];
  if (!town) return notFound();
  store.set('eh-town', town.slug);
  document.title = `Event suppliers in ${town.name} — YAHYIAM`;
  app.innerHTML = `<div class="wrap">
    <div class="crumbs"><a href="#/">Home</a> › ${esc(town.name)}</div>
    <h1>Event suppliers in ${esc(town.name)}</h1>
    <p class="muted">${esc(town.districts.name)} · Suppliers based here and those who travel to ${esc(town.name)}.</p>
    <div class="field" style="max-width:320px;margin:12px 0 18px"><label class="muted" for="t-town">Change town</label><select id="t-town">${townOptions(town.slug)}</select></div>
    <div id="flyer-sec" style="margin-bottom:22px"></div>
    <div id="sup-sec"></div>
    <h2>Suppliers by category</h2>
    <div class="cat-grid" id="t-cats">${REF.top.map(() => '<div class="skeleton"></div>').join('')}</div>
    <div class="section"><div class="cta-band"><div><h3>Planning an event here?</h3><span class="muted">Check which permits you need from the police, assembly and fire service.</span></div><a class="btn btn-ghost" href="#/permits">Permits guide</a></div></div>
  </div>`;
  document.getElementById('t-town').addEventListener('change', (e) => go(`/t/${e.target.value}`));
  flyerSection(town, document.getElementById('flyer-sec')).catch(() => {});
  supportersSection(town, document.getElementById('sup-sec')).catch(() => {});

  let counts = {};
  if (isDemo()) {
    sampleFor(town).forEach((l) => l.cats.forEach((s) => { const c = REF.catBySlug[s]; const top = c?.parent_id ? REF.catById[c.parent_id].slug : s; counts[top] = (counts[top] || 0) + 1; }));
  } else {
    const { data } = await db.rpc('town_category_counts', { p_town: town.id });
    (data || []).forEach((r) => { counts[REF.catById[r.category_id]?.slug] = r.n; });
  }
  document.getElementById('t-cats').innerHTML = REF.top.map((c) => `
    <a class="cat cat-photo" href="#/t/${esc(town.slug)}/${esc(c.slug)}">
      ${catPhoto(c.slug) ? `<img src="${catPhoto(c.slug)}" alt="" loading="lazy" width="480" height="320">` : `<span class="cat-icon" aria-hidden="true">${ICONS[c.slug] || '•'}</span>`}
      <span class="cat-name">${esc(c.name)}</span>
      <span class="cat-count">${counts[c.slug] ? `${counts[c.slug]} supplier${counts[c.slug] > 1 ? 's' : ''}` : 'None yet'}</span>
    </a>`).join('');
}

const PAGE = 20;
async function results(townSlug, catSlug, params) {
  const town = REF.townBySlug[townSlug];
  const cat = catSlug === 'all' ? null : REF.catBySlug[catSlug];
  if (!town || (catSlug !== 'all' && !cat)) return notFound();
  store.set('eh-town', town.slug);
  const scope = params.get('scope') || store.get('eh-scope', 'area');
  const verified = params.get('v') === '1';
  const q = params.get('q') || '';
  const sub = params.get('sub') || '';
  const subs = cat ? REF.cats.filter((c) => c.parent_id === cat.id) : [];
  const title = cat ? cat.name : 'All suppliers';
  document.title = `${title} in ${town.name} — YAHYIAM`;

  const qs = (over = {}) => {
    const p = new URLSearchParams({ scope, ...(verified ? { v: '1' } : {}), ...(q ? { q } : {}), ...(sub ? { sub } : {}) });
    Object.entries(over).forEach(([k, v]) => (v === null || v === '' ? p.delete(k) : p.set(k, v)));
    return p.toString();
  };
  const scopeBtn = (val, label) => `<button type="button" data-scope="${val}" aria-pressed="${scope === val}">${label}</button>`;

  app.innerHTML = `<div class="wrap">
    <div class="crumbs"><a href="#/">Home</a> › <a href="#/t/${esc(town.slug)}">${esc(town.name)}</a> › ${esc(title)}</div>
    ${banner(cat ? cat.slug : 'hero', `${esc(title)} <span>in ${esc(town.name)}</span>`)}
    <div class="toolbar">
      <div class="seg" role="group" aria-label="Which suppliers to show">
        ${scopeBtn('area', 'This area')}${scopeBtn('region', esc(regionOf(town)))}${scopeBtn('all', 'All suppliers')}
      </div>
      <form class="filters" id="filters">
        <select id="r-town" aria-label="Town">${townOptions(town.slug)}</select>
        <select id="r-cat" aria-label="Category">${catOptions(catSlug)}</select>
        ${subs.length ? `<select id="r-sub" aria-label="Type"><option value="">All types</option>${subs.map((s) => `<option value="${esc(s.slug)}" ${s.slug === sub ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>` : ''}
        <input type="search" id="r-q" placeholder="Search by name" value="${esc(q)}" aria-label="Search by name">
        <label class="check"><input type="checkbox" id="r-v" ${verified ? 'checked' : ''}> Verified only</label>
      </form>
    </div>
    <p class="muted" id="r-note" style="margin:0 0 12px;font-size:.9rem"></p>
    <div class="results" id="r-list">${'<div class="skeleton"></div>'.repeat(4)}</div>
    <div class="more" id="r-more"></div>
  </div>`;

  document.querySelectorAll('[data-scope]').forEach((b) => b.addEventListener('click', () => { store.set('eh-scope', b.dataset.scope); go(`/t/${town.slug}/${catSlug}?${qs({ scope: b.dataset.scope })}`); }));
  document.getElementById('r-town').addEventListener('change', (e) => go(`/t/${e.target.value}/${catSlug}?${qs()}`));
  document.getElementById('r-cat').addEventListener('change', (e) => go(`/t/${town.slug}/${e.target.value}?${qs({ sub: null })}`));
  document.getElementById('r-sub')?.addEventListener('change', (e) => go(`/t/${town.slug}/${catSlug}?${qs({ sub: e.target.value })}`));
  document.getElementById('r-v').addEventListener('change', (e) => go(`/t/${town.slug}/${catSlug}?${qs({ v: e.target.checked ? '1' : null })}`));
  document.getElementById('filters').addEventListener('submit', (e) => { e.preventDefault(); go(`/t/${town.slug}/${catSlug}?${qs({ q: document.getElementById('r-q').value.trim() })}`); });

  document.getElementById('r-note').textContent = {
    area: `Suppliers based in ${town.name}, plus those who travel here.`,
    region: `Suppliers across the ${regionOf(town)} Region, nearest first.`,
    all: 'Every supplier on YAHYIAM, nearest first.'
  }[scope] || '';

  const filterCat = sub ? REF.catBySlug[sub] : cat;
  let offset = 0;
  const list = document.getElementById('r-list');
  const more = document.getElementById('r-more');

  async function load(first) {
    let rows;
    if (isDemo()) {
      rows = sampleSearch(town, scope, filterCat, q, verified);
      more.innerHTML = '';
    } else {
      const { data, error } = await db.rpc('search_listings', {
        p_town: town.id, p_scope: scope, p_category: filterCat?.id ?? null,
        p_q: q || null, p_verified: verified, p_limit: PAGE, p_offset: offset
      });
      if (error) throw error;
      rows = data;
      if (first && rows.length === 0) db.from('search_misses').insert({ town_id: town.id, category_id: filterCat?.id ?? null, term: q || null }).then(() => {});
      more.innerHTML = rows.length === PAGE ? '<button class="btn btn-ghost" id="r-load">Show more</button>' : '';
      document.getElementById('r-load')?.addEventListener('click', () => { offset += PAGE; load(false).catch(() => toast('Could not load more. Check your connection.', true)); });
    }
    if (first) list.innerHTML = '';
    if (first && rows.length === 0) {
      list.outerHTML = `<div class="empty" id="r-list"><h3>${cat ? `No ${esc(title.toLowerCase())} listed here yet` : (q || verified ? 'No suppliers match your search' : 'No suppliers listed here yet')}</h3>
        <p class="muted">${scope === 'area' ? `Try <b>${esc(regionOf(town))}</b> or <b>All suppliers</b> above to see suppliers further away.` : 'YAHYIAM is new — suppliers are being added every week.'}</p>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
          <a class="btn" href="#/list">Know a supplier? Tell them to list free</a>
          ${isDemo() ? '' : '<button class="btn btn-ghost" id="demo-on">Preview with sample listings</button>'}
        </div></div>`;
      document.getElementById('demo-on')?.addEventListener('click', () => { setDemo(true); render(); });
      return;
    }
    list.insertAdjacentHTML('beforeend', rows.map(card).join(''));
    bindTaps(list);
  }
  await load(true);
}

function card(l) {
  const img = photoUrl(l.photo);
  return `<article class="card ${l.featured_level === 2 ? 'is-top' : l.featured ? 'is-featured' : ''}">
    <a class="card-photo" href="#/l/${esc(l.slug)}" aria-hidden="true" tabindex="-1">${img ? thumbImg(l.photo) : placeholder(l.business_name, hash(l.slug))}</a>
    <div class="card-body">
      <a class="card-title" href="#/l/${esc(l.slug)}">${esc(l.business_name)}</a>
      <div class="card-meta">${esc(l.town_name)}${l.rating ? ` · <span class="stars">★</span> ${l.rating} (${l.review_count})` : ''}${l.distance_km != null && l.travels ? ` · ${Math.round(l.distance_km)} km away` : ''}</div>
      <div class="price">${esc(priceText(l))}</div>
      <div class="badges">
        ${l.featured_level === 2 ? `<span class="badge badge-top badge-mark">Top spot${SCOPE[l.place_level] || ''}</span>` : l.featured ? `<span class="badge badge-featured badge-mark">Featured${SCOPE[l.place_level] || ''}</span>` : ''}
        ${l.verified ? '<span class="badge badge-verified">✓ Verified</span>' : ''}
        ${l.supporter ? '<span class="badge badge-supporter badge-mark">Supporter</span>' : ''}
        ${l.founding ? '<span class="badge badge-founding badge-mark">Founding supplier</span>' : ''}
        ${l.travels ? '<span class="badge badge-travel">Travels to your area</span>' : ''}
        ${l.negotiable ? '<span class="badge">Open to discussion</span>' : ''}
        ${l.discounts ? '<span class="badge">Discounts</span>' : ''}
      </div>
      <div class="card-actions">
        <a class="btn btn-wa" href="${esc(waLink(l))}" target="_blank" rel="noopener" data-tap="whatsapp" data-id="${esc(l.id)}">WhatsApp</a>
        <a class="btn btn-ghost" href="tel:${esc(l.phone)}" data-tap="call" data-id="${esc(l.id)}">Call</a>
      </div>
    </div>
  </article>`;
}

function bindTaps(root) {
  root.querySelectorAll('[data-tap]').forEach((a) => {
    if (a.dataset.bound) return;
    a.dataset.bound = '1';
    a.addEventListener('click', () => logTap(a.dataset.id, a.dataset.tap));
  });
}
function logTap(id, kind) {
  if (!id || String(id).startsWith('sample-')) return;
  db.from('listing_taps').insert({ listing_id: id, kind }).then(() => {});
}

async function listingPage(slug) {
  let l;
  if (slug.startsWith('sample-')) {
    l = SAMPLE_LISTINGS.find((s) => s.slug === slug);
    if (l) l = { ...l, town: REF.townBySlug[l.town_slug], categories: l.cats.map((s) => REF.catBySlug[s]).filter(Boolean), photos: [], reviews: l.reviews || [] };
  } else {
    const { data, error } = await db.from('listings')
      .select('*, towns(name,slug,districts(name,regions(name))), listing_categories(categories(name,slug,parent_id)), listing_photos(path,sort), reviews(id,author_id,rating,comment,event_type,event_month,reply,created_at)')
      .eq('slug', slug).maybeSingle();
    if (error) throw error;
    if (data) l = { ...data, town: data.towns, categories: data.listing_categories.map((x) => x.categories), photos: data.listing_photos.sort((a, b) => a.sort - b.sort), reviews: data.reviews };
  }
  if (!l) return notFound('This listing could not be found. It may have been removed.');
  if (l.owner_id && !isDemo()) { try { const { data: sup } = await db.rpc('is_supporter', { p_user: l.owner_id }); l.supporter = !!sup; } catch {} }
  document.title = `${l.business_name} — YAHYIAM`;
  logTap(l.id, 'view');

  const ratings = l.reviews.map((r) => r.rating);
  const avg = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : null;
  const extra = l.extra || {};
  const extraRows = Object.entries(extra).filter(([, v]) => v !== '' && v != null)
    .map(([k, v]) => `<dt>${esc(k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()))}</dt><dd>${esc(typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v)}</dd>`).join('');
  const photos = l.photos.length ? l.photos.map((p) => `<div><img src="${esc(photoUrl(p.path))}" alt="${esc(l.business_name)} photo" loading="lazy"></div>`).join('')
    : `<div>${placeholder(l.business_name, hash(l.slug))}</div>`;
  const coverage = { town: `${l.town.name} only`, district: `All of ${l.town.districts.name}`, region: `Anywhere in the ${regionOf(l.town)} Region`, nationwide: 'Anywhere in Ghana' }[l.coverage];
  const user = slug.startsWith('sample-') ? null : await me();
  const isOwner = user && user.id === l.owner_id;
  const myReview = user ? l.reviews.find((r) => r.author_id === user.id) : null;
  const outdated = l.last_confirmed_at && (Date.now() - new Date(l.last_confirmed_at)) > 210 * 864e5;
  const statusNote = l.status && l.status !== 'live'
    ? `<div class="notice" style="margin:12px 0">This listing is <b>${esc(l.status)}</b> and not visible to the public yet.${l.reject_reason ? ' Reason: ' + esc(l.reject_reason) : ''}</div>` : '';

  app.innerHTML = `<div class="wrap">
    <div class="crumbs"><a href="#/">Home</a> › <a href="#/t/${esc(l.town.slug)}">${esc(l.town.name)}</a> › ${esc(l.business_name)}</div>
    ${statusNote}
    ${outdated ? '<div class="notice" style="margin:12px 0;background:var(--gold-soft)">These details may be outdated. Confirm with the supplier before you book.</div>' : ''}
    <div class="gallery">${photos}</div>
    <div class="detail">
      <div>
        <h1 style="margin-top:6px">${esc(l.business_name)}</h1>
        <div class="badges" style="margin-bottom:10px">
          ${l.verified ? '<span class="badge badge-verified">✓ Verified by YAHYIAM</span>' : ''}
          ${l.categories.map((c) => `<span class="badge">${esc(c.name)}</span>`).join('')}
        </div>
        ${l.founding || l.supporter ? `<div class="medals">
          ${l.founding ? '<img src="icons/badges/founding.png" alt="YAHYIAM Founding Supplier badge" title="One of the first suppliers listed in this town">' : ''}
          ${l.supporter ? '<img src="icons/badges/supporter.png" alt="YAHYIAM Supporter badge" title="Has donated to the projects of MEYE CATHOLIC ASOREBA">' : ''}
        </div>` : ''}
        <p class="muted" style="margin:0 0 12px">${esc(l.town.name)}, ${esc(l.town.districts.name)}${avg ? ` · <span class="stars">★</span> ${avg} from ${ratings.length} review${ratings.length > 1 ? 's' : ''}` : ''}</p>
        <div class="panel"><h3>About</h3><p style="margin:0;white-space:pre-line">${esc(l.description)}</p></div>
        <div class="panel" style="margin-top:12px"><h3>Details</h3><dl class="kv">
          <dt>Price</dt><dd><b>${esc(priceText(l))}</b>${l.negotiable ? '<br><span class="muted">Open to discussion</span>' : ''}${l.discounts ? `<br><span class="muted">Discounts available${l.discount_note ? ': ' + esc(l.discount_note) : ''}</span>` : ''}</dd>
          <dt>Serves</dt><dd>${esc(coverage)}</dd>
          <dt>Find them</dt><dd>${esc(l.landmark)}, ${esc(l.town.name)}</dd>
          ${l.working_days ? `<dt>Open</dt><dd>${esc(l.working_days)}</dd>` : ''}
          ${l.years_in_business ? `<dt>In business</dt><dd>${esc(l.years_in_business)} years</dd>` : ''}
          ${extraRows}
        </dl></div>
        <div class="panel" style="margin-top:12px"><h3>Reviews</h3>
          ${l.reviews.length ? l.reviews.map((r) => `<div class="review"><span class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
            ${r.event_type ? `<span class="muted"> · ${esc(r.event_type)}</span>` : ''}<p style="margin:4px 0 0">${esc(r.comment || '')}</p>
            ${r.reply ? `<p class="muted" style="margin:6px 0 0;padding-left:10px;border-left:3px solid var(--line)"><b>Reply:</b> ${esc(r.reply)}</p>` : ''}</div>`).join('')
            : '<p class="muted" style="margin:0">No reviews yet.</p>'}
          ${slug.startsWith('sample-') || isOwner ? '' : user ? `
            <form id="review-form" class="form" style="margin-top:14px;border-top:1px solid var(--line);padding-top:14px">
              <b>${myReview ? 'Edit your review' : 'Used this supplier? Leave a review'}</b>
              <div class="field"><label for="rv-rating">Rating</label><select id="rv-rating" required>${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${myReview?.rating === n ? 'selected' : ''}>${'★'.repeat(n)} (${n})</option>`).join('')}</select></div>
              <div class="field"><label for="rv-type">Your event</label><input type="text" id="rv-type" maxlength="60" placeholder="Wedding, funeral, birthday…" value="${esc(myReview?.event_type || '')}"></div>
              <div class="field"><label for="rv-comment">Your review</label><textarea id="rv-comment" maxlength="500" rows="3" required>${esc(myReview?.comment || '')}</textarea></div>
              <button class="btn" type="submit">${myReview ? 'Update review' : 'Post review'}</button>
            </form>`
          : `<p style="margin:14px 0 0"><a href="#/signin" data-return>Sign in to leave a review</a></p>`}
        </div>
        ${slug.startsWith('sample-') ? '' : `<p style="margin:14px 0 0;font-size:.9rem"><a href="#" id="report-link" class="muted">Report this listing</a></p>
        <form id="report-form" class="form panel" hidden style="margin-top:8px">
          <b>What's wrong?</b>
          <select id="rp-reason" required><option value="wrong_number">Wrong phone number</option><option value="closed">Business has closed</option><option value="fake">Fake business</option><option value="scam">Scam or fraud</option><option value="offensive">Offensive content</option><option value="other">Something else</option></select>
          <textarea id="rp-note" rows="2" maxlength="300" placeholder="Tell us more (optional)"></textarea>
          <button class="btn" type="submit">Send report</button>
        </form>`}
      </div>
      <aside class="panel contact-panel">
        <h3>Contact ${esc(l.contact_name || l.business_name)}</h3>
        <a class="btn btn-wa btn-block" href="${esc(waLink(l))}" target="_blank" rel="noopener" data-tap="whatsapp" data-id="${esc(l.id)}">Chat on WhatsApp</a>
        <a class="btn btn-ghost btn-block" href="tel:${esc(l.phone)}" data-tap="call" data-id="${esc(l.id)}">Call ${esc(l.phone)}</a>
        ${slug.startsWith('sample-') || isOwner || l.status !== 'live' ? '' : `<button class="btn btn-gold btn-block" type="button" id="quote-open">Request a quote</button>
        <form id="quote-form" class="form" hidden style="margin:10px 0;border-top:1px solid var(--line);padding-top:12px">
          <b>Tell ${esc(l.business_name)} about your event</b>
          <span class="hint">They will see your request and reply on WhatsApp.</span>
          <div class="field"><label for="qt-type">Type of event</label><input type="text" id="qt-type" maxlength="60" placeholder="Wedding, funeral, birthday…"></div>
          <div class="field"><label for="qt-date">Event date</label><input type="date" id="qt-date" min="${new Date().toISOString().slice(0, 10)}"></div>
          <div class="field"><label for="qt-guests">Number of guests (about)</label><input type="number" id="qt-guests" min="1" max="100000" inputmode="numeric"></div>
          <div class="field"><label for="qt-budget">Your budget in GH₵ (optional)</label><input type="number" id="qt-budget" min="0" step="1" inputmode="numeric"></div>
          <div class="field"><label for="qt-details">What do you need?</label><textarea id="qt-details" rows="3" minlength="5" maxlength="800" required placeholder="For example: 200 chairs, 4 canopies and delivery to Juaben"></textarea></div>
          <div class="field"><label for="qt-name">Your name</label><input type="text" id="qt-name" maxlength="80" required autocomplete="name" value="${esc(user?.full_name || '')}"></div>
          <div class="field"><label for="qt-phone">Your WhatsApp number</label><input type="tel" id="qt-phone" required placeholder="024 123 4567" autocomplete="tel" value="${esc(localPhone(user?.phone || ''))}"></div>
          <button class="btn btn-block" type="submit">Send request</button>
        </form>`}
        <button class="btn btn-ghost btn-block" type="button" id="share">Share</button>
        <div class="safety">Agree prices in writing and avoid paying the full amount before your event.</div>
        <a href="#/finance" class="muted" style="font-size:.9rem">Need money for your event? See event loans →</a>
      </aside>
    </div>
  </div>`;
  document.body.classList.add('has-cta');
  document.body.insertAdjacentHTML('beforeend', `<div class="sticky-cta">
    <a class="btn btn-wa" href="${esc(waLink(l))}" target="_blank" rel="noopener" data-tap="whatsapp" data-id="${esc(l.id)}">WhatsApp</a>
    <a class="btn btn-ghost" href="tel:${esc(l.phone)}" data-tap="call" data-id="${esc(l.id)}">Call</a></div>`);
  bindTaps(document.body);
  document.querySelectorAll('[data-return]').forEach((a) => a.addEventListener('click', () => session.set('eh-return', location.hash)));
  document.getElementById('review-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const row = { listing_id: l.id, author_id: user.id, rating: Number(document.getElementById('rv-rating').value),
      event_type: document.getElementById('rv-type').value.trim() || null, comment: document.getElementById('rv-comment').value.trim() };
    const { error } = myReview ? await db.from('reviews').update(row).eq('id', myReview.id) : await db.from('reviews').insert(row);
    if (error) return toast('Sorry, your review could not be saved.', true);
    toast('Thank you — your review is posted.');
    render();
  });
  document.getElementById('report-link')?.addEventListener('click', async (e) => {
    e.preventDefault();
    if (!(await me())) { session.set('eh-return', location.hash); return go('/signin'); }
    document.getElementById('report-form').hidden = false;
  });
  document.getElementById('report-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = await me();
    const { error } = await db.from('reports').insert({ listing_id: l.id, reporter_id: u.id,
      reason: document.getElementById('rp-reason').value, note: document.getElementById('rp-note').value.trim() || null });
    if (error) return toast('Sorry, the report could not be sent.', true);
    e.target.hidden = true;
    toast('Thank you. Our team will check this listing.');
  });
  document.getElementById('quote-open')?.addEventListener('click', async () => {
    if (!(await me())) { session.set('eh-return', location.hash); toast('Please sign in first — it is free.'); return go('/signin'); }
    const f = document.getElementById('quote-form');
    f.hidden = !f.hidden;
    if (!f.hidden) f.querySelector('input').focus();
  });
  document.getElementById('quote-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = (id) => document.getElementById(id).value.trim();
    const phone = toGhanaPhone(val('qt-phone'));
    if (!phone) return toast('Please enter a valid Ghana phone number.', true);
    const num = (id) => (val(id) === '' ? null : Number(val(id)));
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    const { error } = await db.rpc('request_quote', { p_listing: l.id, p_name: val('qt-name'), p_phone: phone,
      p_event_type: val('qt-type') || null, p_event_date: val('qt-date') || null, p_guests: num('qt-guests'),
      p_budget: num('qt-budget'), p_details: val('qt-details') });
    btn.disabled = false;
    if (error) return toast(error.message || 'Sorry, the request could not be sent.', true);
    e.target.hidden = true;
    document.getElementById('quote-open').outerHTML = '<div class="notice" style="margin:8px 0">✓ Request sent. The supplier will reply on WhatsApp. You can follow it under <a href="#/me/quotes">My account → Quotes</a>.</div>';
  });
  document.getElementById('share').addEventListener('click', async (e) => {
    logTap(l.id, 'share');
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: l.business_name, text: `${l.business_name} on YAHYIAM`, url });
      else { await navigator.clipboard.writeText(url); e.target.textContent = 'Link copied ✓'; }
    } catch {}
  });
}

async function financePage() {
  document.title = 'Finance your event — YAHYIAM';
  const { data: partners } = await db.from('loan_partners').select('id,name,phone,email,towns,products').eq('active', true).order('name');
  const town = store.get('eh-town', CFG.defaultTown);
  app.innerHTML = `<div class="wrap section">
    ${banner('finance', 'Finance your event')}
    <p class="muted prose">Need help paying for a wedding, funeral or celebration? Our partner credit unions, banks and savings &amp; loans offer event loans. Send one enquiry and the partner will contact you.</p>
    <div class="notice" style="margin:14px 0">Loans are offered and approved by the partner institution alone. YAHYIAM is not a lender and never handles your money.</div>
    ${partners && partners.length ? `
      <div class="results" style="margin-bottom:24px">${partners.map((p) => `<div class="panel partner"><h3>${esc(p.name)}</h3>
        ${p.towns ? `<span class="muted">Branches: ${esc(p.towns)}</span>` : ''}
        ${(p.products || []).map((pr) => `<div><b>${esc(pr.name)}</b><br><span class="muted">${pr.min ? cedi(pr.min) : ''}${pr.max ? ' – ' + cedi(pr.max) : ''}${pr.months ? ` · up to ${esc(pr.months)} months` : ''}</span>${pr.requirements ? `<br><span style="font-size:.9rem">${esc(pr.requirements)}</span>` : ''}</div>`).join('')}
      </div>`).join('')}</div>
      <h2>Send an enquiry</h2>
      <form class="form panel" id="loan-form">
        <div class="field"><label for="lp">Partner</label><select id="lp" required>${partners.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="ln">Your name</label><input type="text" id="ln" required></div>
        <div class="field"><label for="lph">Phone</label><input type="tel" id="lph" required placeholder="024 123 4567"></div>
        <div class="field"><label for="lt">Town</label><select id="lt">${townOptions(town)}</select></div>
        <div class="field"><label for="le">Type of event</label><input type="text" id="le" placeholder="Wedding, funeral, outdooring…"></div>
        <div class="field"><label for="ld">Event date</label><input type="date" id="ld"></div>
        <div class="field"><label for="la">Amount needed (GH₵)</label><input type="number" id="la" min="0" step="50"></div>
        <label class="check"><input type="checkbox" id="lc" required> I agree to share these details with the partner I chose</label>
        <button class="btn" type="submit">Send enquiry</button>
        <div id="loan-msg"></div>
      </form>`
    : `<div class="empty"><h3>Loan partners are joining soon</h3><p class="muted">We are speaking with credit unions, banks and savings &amp; loans, starting in Ejisu and Juaben.</p>
        <p class="muted">Are you a financial institution? We'd love to list your event loan products.</p></div>`}
  </div>`;
  document.getElementById('loan-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('loan-msg');
    const t = REF.townBySlug[document.getElementById('lt').value];
    const raw = document.getElementById('lph').value.replace(/[^0-9]/g, '');
    const phone = /^0[0-9]{9}$/.test(raw) ? '+233' + raw.slice(1) : /^233[0-9]{9}$/.test(raw) ? '+' + raw : null;
    if (!phone) { msg.innerHTML = '<div class="notice error">Please enter a valid Ghana phone number, e.g. 024 123 4567.</div>'; return; }
    const { error } = await db.from('loan_enquiries').insert({
      partner_id: document.getElementById('lp').value, name: document.getElementById('ln').value.trim(),
      phone, town_id: t?.id ?? null,
      event_type: document.getElementById('le').value.trim() || null, event_date: document.getElementById('ld').value || null,
      amount: document.getElementById('la').value || null, consent: document.getElementById('lc').checked
    });
    const name = document.getElementById('lp').selectedOptions[0].text;
    msg.innerHTML = error ? '<div class="notice error">Sorry, the enquiry could not be sent. Please try again.</div>'
      : `<div class="notice">Sent. ${esc(name)} will contact you.</div>`;
    if (!error) e.target.reset();
  });
}

function permitsPage() {
  document.title = 'Event permits guide — YAHYIAM';
  app.innerHTML = `<div class="wrap section prose">
    ${banner('permits', 'Event permits guide')}
    <p class="muted">For public events anywhere in Ghana. Small private events at home or in a hall usually need fewer of these — ask the venue.</p>
    <ol class="steps">
      <li><b>Notify the Ghana Police Service</b><br>Public events must be notified to the police under the Public Order Act, 1994 (Act 491). Visit the police station nearest your venue well before the event. They can also arrange security and traffic control.</li>
      <li><b>Get a permit from your Metropolitan, Municipal or District Assembly</b><br>The assembly for the area of your venue — for use of public space, road closures, banners and signage.</li>
      <li><b>Check fire safety with the Ghana National Fire Service</b><br>Large gatherings and venues may need a fire safety inspection or a standby crew.</li>
      <li><b>Inform the traditional authority</b><br>For funerals, festivals and community events, inform the chief and elders and observe any customary rites.</li>
      <li><b>Music licensing</b><br>Playing recorded music in public may need a licence from GHAMRO (Ghana Music Rights Organisation).</li>
    </ol>
    <p class="muted">Office addresses and phone numbers for each office will be added here soon. Always confirm requirements with the office itself.</p>
  </div>`;
}

function aboutPage() {
  document.title = 'About YAHYIAM';
  app.innerHTML = `<div class="wrap section prose">
    ${banner('about', 'About YAHYIAM')}
    <p>YAHYIAM is a free directory that helps families, churches, schools and businesses across Ghana find everything they need for an event — and helps local suppliers get found.</p>
    <p>YAHYIAM is a project of <a href="${esc(CFG.mcaSite)}" target="_blank" rel="noopener"><b>MEYE CATHOLIC ASOREBA</b></a>, a Catholic group in Ghana that proclaims the faith in Asante Twi. Listing is free for every supplier. Optional featured listings pay the local team who visit and verify suppliers.</p>
    <h2>Where the money goes</h2>
    <p>Money left after running YAHYIAM supports the projects and foundation programmes of MEYE CATHOLIC ASOREBA.</p>
    <p><a href="${esc(CFG.mcaSite)}" target="_blank" rel="noopener">Visit the MEYE CATHOLIC ASOREBA website ↗</a> to learn about the mission and its projects.</p>
    <div class="cta-band" style="margin-top:14px"><div><b>YAHYIAM is free, and we'd love your support.</b><br><span class="muted">You are encouraged to donate towards the projects of MEYE CATHOLIC ASOREBA.</span></div><a class="btn btn-gold" href="#/donate">Donate</a></div>
    <p class="muted">A yearly report of what came in and where it went will be published here.</p>
    <h2>Work with us</h2>
    <p>YAHYIAM is run by local people. We especially want to give <b>unemployed young people</b> the chance to earn as field agents, district heads and regional coordinators. <a href="#/join">See how to join the team</a>.</p>
  </div>`;
}

function joinPage() {
  document.title = 'Join the YAHYIAM team';
  app.innerHTML = `<div class="wrap section prose">
    ${banner('about', 'Join the YAHYIAM team')}
    <p>YAHYIAM is built by local people in every town. We give <b>priority to people who are unemployed</b>, so that the site creates work as it grows.</p>
    <h2>The roles</h2>
    <div class="role-cards">
      <div class="panel"><h3>Field agent</h3><p>Visit event suppliers and market sellers in your town, help them list on YAHYIAM, take photos and verify them.</p><p class="muted"><b>Pay:</b> commission. 50% of the first month when a supplier you registered buys a Top spot or Featured place, then 20% of every later payment.</p></div>
      <div class="panel"><h3>District head</h3><p>Run one district (municipality): check applicants, hire and guide field agents, open new towns, and check new listings, flyers and reports from your district on your phone.</p><p class="muted"><b>Pay:</b> 10% of the income from your district every month, plus agent commission on suppliers you register yourself.</p></div>
      <div class="panel"><h3>Regional coordinator</h3><p>Lead the team in a region: appoint and guide district heads, and run any district that has no head yet.</p><p class="muted"><b>Pay:</b> 5% of the income from districts with a head and 15% from districts without one, every month, plus agent commission on suppliers you register yourself.</p></div>
    </div>
    <p class="notice" style="background:var(--gold-soft)"><b>Never collect money.</b> Agents, district heads and coordinators must never ask suppliers or customers for cash. All payments are made online by the client, and your commission comes from YAHYIAM. A client may choose to give you a tip; you may accept it, but never ask for one.</p>
    <p class="notice" style="background:var(--gold-soft)">All pay is commission. It starts small and grows as more suppliers in your area join and pay for extras. It works best alongside other work or study at first.</p>
    <h2>What you need</h2>
    <ul>
      <li>You are 18 or older, live in the area, and have a smartphone with WhatsApp.</li>
      <li>You are honest, polite and willing to walk around your town meeting people.</li>
      <li><b>One of these:</b>
        <ul>
          <li><b>A recommendation from your pastor</b>, who we will call to confirm, or</li>
          <li><b>A parent or guardian as your guarantor</b>: they vouch for your character and agree to help put things right if anything entrusted to you is mishandled.</li>
        </ul></li>
    </ul>
    <h2>How it works</h2>
    <ol>
      <li>Create a free account and fill in the short application.</li>
      <li>Your district head or regional coordinator calls you, then your pastor or guarantor.</li>
      <li>If all is well, you are accepted and your account opens the tools for your role.</li>
    </ol>
    <div class="cta-band" style="margin-top:14px"><div><b>Ready to apply?</b><br><span class="muted">It takes about 5 minutes. Have your pastor's or guarantor's phone number ready.</span></div><a class="btn" href="#/me/join">Apply now</a></div>
  </div>`;
}

function listPage() {
  document.title = 'List your business free — YAHYIAM';
  app.innerHTML = `<div class="wrap section prose">
    ${banner('list', 'List your business free')}
    <p>If you supply anything for events — venues, canopies and chairs, food and drinks, foodstuffs from the market, decor, artisan work like plumbing, wiring, carpentry and upholstery, cloth and sewing, makeup, sound, photos, transport and more — YAHYIAM helps people near you find you and contact you on WhatsApp.</p>
    <ul>
      <li><b>Free forever</b> for a basic listing with photos, prices and your WhatsApp.</li>
      <li><b>First 10 suppliers in each town</b> get 3 months featured free and a Founding supplier badge.</li>
      <li><b>Get verified:</b> a YAHYIAM field agent visits you and adds the Verified badge.</li>
    </ul>
    <div class="medals" style="margin:4px 0 14px" aria-label="YAHYIAM badges">
      <img src="icons/badges/listed.png" alt="Listed on YAHYIAM badge" title="Every listed supplier" loading="lazy">
      <img src="icons/badges/founding.png" alt="Founding Supplier badge" title="First 10 suppliers in each town" loading="lazy">
      <img src="icons/badges/featured.png?v=63" alt="Featured Supplier badge" title="Featured places" loading="lazy">
      <img src="icons/badges/top.png" alt="Top Spot badge" title="Top spots" loading="lazy">
      <img src="icons/badges/supporter.png" alt="Supporter badge" title="Donors to MEYE CATHOLIC ASOREBA projects" loading="lazy">
    </div>
    <div class="cta-band" style="margin-top:8px"><div><b>Ready? It takes about 5 minutes.</b><br><span class="muted">Create a free account, add your photos and prices, and our team will check and publish your listing.</span></div><a class="btn" href="#/me/new" id="list-start">Create my listing</a></div>
    <p class="muted">Prefer help? Our field agents are visiting suppliers to register them in person, starting in Ejisu and Juaben.</p>
    <h2 style="margin-top:24px">Optional: get seen first</h2>
    <p class="muted">Listing is free. If you want to appear above other suppliers, you can pay for a place at the top of your category. Choose how far you want to be seen: your <b>town</b>, your <b>district</b>, your <b>region</b>, or <b>all of Ghana</b>. Wider places show above town places, and each level has only a few places, shared in daily rotation. Wider levels are for suppliers who really serve that whole area.</p>
    <div class="notice" style="background:var(--gold-soft)"><b>No cash to agents.</b> ${NO_CASH} If anyone asks you to pay them in cash, please report it.</div>
    <div id="prices" class="panel">Loading…</div>
  </div>`;
  db.from('place_prices').select('level,position,monthly,slots').then(({ data }) => {
    if (!data) return;
    const get = (lv, pos) => data.find((p) => p.level === lv && p.position === pos);
    const cell = (lv, pos) => { const p = get(lv, pos); return p ? `<td>${cedi(p.monthly)}<br><span class="muted" style="font-size:.8rem">${p.slots} place${p.slots === 1 ? '' : 's'}</span></td>` : '<td>—</td>'; };
    document.getElementById('prices').innerHTML = `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.95rem">
      <thead><tr><th style="text-align:left">Seen in</th><th style="text-align:left">★ Top spot / month</th><th style="text-align:left">Featured / month</th></tr></thead>
      <tbody>${['national', 'region', 'district', 'town', 'town_big'].map((lv) => `<tr><td><b>${LEVEL_NAME[lv]}</b>${lv === 'national' ? '<br><span class="muted" style="font-size:.8rem">every town in Ghana</span>' : lv === 'region' ? '<br><span class="muted" style="font-size:.8rem">every town in your region</span>' : lv === 'district' ? '<br><span class="muted" style="font-size:.8rem">every town in your district</span>' : ''}</td>${cell(lv, 'top')}${cell(lv, 'featured')}</tr>`).join('')}</tbody></table></div>
      <p class="muted" style="margin:8px 0 0;font-size:.88rem">Places are per category. Longer plans cost less: 3 months = 2.7 months' price, 6 months = 4.8, 12 months = 8.4.</p>`;
  });
}

const SCOPE = { national: ' · Ghana-wide', region: ' · Region', district: ' · District' };
const LEVEL_NAME = { national: 'National', region: 'Regional', district: 'District', town: 'Town', town_big: 'Town (big towns, e.g. Kumasi)' };

function notFound(msg = 'This page could not be found.') {
  document.title = 'Not found — YAHYIAM';
  app.innerHTML = `<div class="wrap section"><div class="empty"><h3>Not found</h3><p class="muted">${esc(msg)}</p><a class="btn" href="#/">Go to home page</a></div></div>`;
}


/* ---------- event flyers ---------- */
let SETTINGS = null;
async function settings() {
  if (SETTINGS) return SETTINGS;
  const { data } = await db.from('app_settings').select('key,value');
  SETTINGS = Object.fromEntries((data || []).map((r) => [r.key, r.value]));
  return SETTINGS;
}
const niceDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
async function flyerSection(town, el) {
  const [{ data }, st] = await Promise.all([db.rpc('town_flyers', { p_town: town.id }), settings()]);
  const list = data || [];
  el.innerHTML = `<div class="section-head"><h2>Happening near ${esc(town.name)}</h2><a href="#/me/flyer">Post a flyer</a></div>
    ${list.length ? `<div class="flyers">${list.map((f) => `<a class="flyer" href="#/f/${f.id}">
        <div class="flyer-img">${f.image_path ? thumbImg(f.image_path) : placeholder(f.title, hash(f.id))}</div>
        <div class="flyer-body"><b>${esc(f.title)}</b><span class="muted">${niceDate(f.event_date)}${f.event_time ? ' · ' + esc(f.event_time) : ''}</span><span class="muted">${esc(f.venue_name)}, ${esc(f.town_name)}</span></div>
      </a>`).join('')}</div>`
    : `<div class="cta-band"><div><b>Hosting a programme?</b><br><span class="muted">Post your flyer with directions for one week, seen by people in ${esc(town.name)} and nearby towns${st.flyer_price ? ` — GH₵ ${esc(st.flyer_price)} a week, free with a Top spot, Featured or Founding supplier place, or for donors of GH₵ ${esc(st.donor_flyer_min || '100')} and above` : ''}.</span></div><a class="btn btn-gold" href="#/me/flyer">Post a flyer</a></div>`}`;
}

async function supportersSection(town, el) {
  if (!el || isDemo()) return;
  const { data } = await db.rpc('town_supporters', { p_town: town.id, p_limit: 8 });
  const list = data || [];
  if (!list.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="section-head" style="margin-top:18px"><h2>Recommended near ${esc(town.name)}</h2><a href="#/donate">♥ Our supporters</a></div>
    <p class="muted" style="margin:-6px 0 10px;font-size:.92rem">These businesses donate to the projects of MEYE CATHOLIC ASOREBA. Thank you!</p>
    <div class="flyers">${list.map((s) => `<a class="flyer" href="#/l/${esc(s.slug)}">
      <div class="flyer-img sup-img">${s.photo ? thumbImg(s.photo) : placeholder(s.business_name, hash(s.slug))}</div>
      <div class="flyer-body"><b>${esc(s.business_name)}</b><span class="muted">${esc(s.category || '')}</span><span class="muted">${esc(s.town_name)}</span><span class="badge badge-supporter badge-mark">Supporter</span></div>
    </a>`).join('')}</div>`;
}

async function flyerPage(id) {
  const { data: f } = await db.from('flyers').select('*, towns(name,slug,districts(name))').eq('id', id).maybeSingle();
  if (!f) return notFound('This flyer has ended or could not be found.');
  document.title = `${f.title} — YAHYIAM`;
  const mapUrl = f.map_link && /^https?:\/\//.test(f.map_link) ? f.map_link
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${f.venue_name}, ${f.towns.name}, Ghana`)}`;
  const wa = `https://wa.me/${String(f.contact_phone).replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello, I saw your flyer "${f.title}" on YAHYIAM.`)}`;
  app.innerHTML = `<div class="wrap section">
    <div class="crumbs" style="margin-top:0"><a href="#/">Home</a> › <a href="#/t/${esc(f.towns.slug)}">${esc(f.towns.name)}</a> › Event</div>
    ${f.status !== 'approved' ? `<div class="notice" style="margin-bottom:12px">This flyer is <b>${esc(f.status)}</b> and only you and our team can see it.${f.reject_reason ? ' Reason: ' + esc(f.reject_reason) : ''}</div>` : ''}
    <div class="detail">
      <div>${f.image_path ? `<img class="flyer-full" src="${esc(photoUrl(f.image_path))}" alt="Flyer for ${esc(f.title)}">` : ''}</div>
      <aside class="panel contact-panel">
        <h1 style="font-size:1.6rem;margin:0">${esc(f.title)}</h1>
        <dl class="kv">
          <dt>When</dt><dd><b>${niceDate(f.event_date)}</b>${f.event_time ? ', ' + esc(f.event_time) : ''}</dd>
          <dt>Where</dt><dd>${esc(f.venue_name)}<br><span class="muted">${esc(f.landmark)}, ${esc(f.towns.name)}</span></dd>
        </dl>
        ${f.description ? `<p style="margin:0;white-space:pre-line">${esc(f.description)}</p>` : ''}
        <a class="btn btn-block" href="${esc(mapUrl)}" target="_blank" rel="noopener">📍 Get directions</a>
        <a class="btn btn-wa btn-block" href="${esc(wa)}" target="_blank" rel="noopener">Ask on WhatsApp</a>
        <a class="btn btn-ghost btn-block" href="tel:${esc(f.contact_phone)}">Call ${esc(f.contact_phone)}</a>
        <button class="btn btn-ghost btn-block" id="f-share" type="button">Share this event</button>
      </aside>
    </div></div>`;
  document.getElementById('f-share').addEventListener('click', async (e) => {
    try { if (navigator.share) await navigator.share({ title: f.title, url: location.href }); else { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Link copied ✓'; } } catch {}
  });
}


async function donatePage() {
  document.title = 'Support MEYE CATHOLIC ASOREBA — YAHYIAM';
  const st = await settings();
  app.innerHTML = `<div class="wrap section prose">
    ${banner('about', 'Support our projects')}
    <p><b>YAHYIAM is free</b> for everyone looking for event suppliers, and basic listings are free for every supplier.</p>
    <p>If YAHYIAM has helped you, or you believe in what we do, you are warmly encouraged to donate towards the <b>projects of MEYE CATHOLIC ASOREBA</b>. Every cedi helps.</p>
    <div class="panel"><h3 style="margin-top:0">A thank-you for businesses on YAHYIAM</h3>
      <p style="margin:0 0 8px">If you have a listing on YAHYIAM and donate within a year:</p>
      <ul style="margin:0">
        <li><b>GH₵ ${esc(st.supporter_min || '50')} or more:</b> you join our <b>♥ Supporters</b> for 12 months. Your business gets a Supporter badge, shows just after the paid places in search results, and is recommended to visitors on the town pages.</li>
        <li><b>GH₵ ${esc(st.donor_flyer_min || '100')} or more:</b> all of the above, and you post your <b>event flyers free</b> for 12 months.</li>
      </ul>
      <p class="muted" style="margin:8px 0 0;font-size:.9rem">Smaller gifts add up: everything you give in 12 months counts. Market women and small traders are very welcome.</p></div>
    ${CFG.givingUrl ? `<div class="panel donate-box">
        <h3 style="margin:0">Donate online</h3>
        <p style="margin:6px 0 10px">Give securely by Mobile Money or card through Paystack. Your gift goes straight to MEYE CATHOLIC ASOREBA.</p>
        <a class="btn" href="${esc(CFG.givingUrl)}" target="_blank" rel="noopener">Donate now</a>
        <p class="muted" style="margin:10px 0 0;font-size:.9rem">In the note, write <b>"Donation"</b> and the phone number on your YAHYIAM account, so we can add the Supporter badge to your business. Thank you!</p></div>` : ''}
    ${!CFG.givingUrl && st.donate_number ? `<div class="panel donate-box">
        <h3 style="margin:0">Donate by Mobile Money</h3>
        <p style="margin:6px 0 0;font-size:1.3rem"><b>${esc(st.donate_number)}</b></p>
        ${st.donate_name ? `<p class="muted" style="margin:2px 0 0">Name: ${esc(st.donate_name)}</p>` : ''}
        <p class="muted" style="margin:8px 0 0;font-size:.9rem">Use <b>"Donation"</b> and the phone number on your YAHYIAM account as the reference, so we can add the Supporter badge to your business. Thank you!</p></div>`
      : (CFG.givingUrl ? '' : `<div class="notice">Donation details will be shared here very soon.</div>`)}
    <p class="muted">Learn about the mission and the projects your gift supports on the <a href="${esc(CFG.mcaSite)}" target="_blank" rel="noopener">MEYE CATHOLIC ASOREBA website ↗</a>.</p>
  </div>`;
}

/* ---------- sample data for preview ---------- */
function sampleFor(town) {
  return SAMPLE_LISTINGS.filter((l) => {
    const base = REF.townBySlug[l.town_slug];
    if (!base) return false;
    return base.id === town.id || l.coverage === 'region' || l.coverage === 'nationwide' || (l.coverage === 'district' && base.district_id === town.district_id);
  });
}
function sampleSearch(town, scope, cat, q, verified) {
  const pool = scope === 'area' ? sampleFor(town) : SAMPLE_LISTINGS;
  const catIds = cat ? new Set([cat.id, ...REF.cats.filter((c) => c.parent_id === cat.id).map((c) => c.id)]) : null;
  return pool.filter((l) => (!catIds || l.cats.some((s) => catIds.has(REF.catBySlug[s]?.id)))
      && (!verified || l.verified) && (!q || l.business_name.toLowerCase().includes(q.toLowerCase())))
    .map((l) => {
      const base = REF.townBySlug[l.town_slug];
      const r = l.reviews || [];
      return { ...l, featured_level: l.featured ? 2 : 0, town_name: base?.name, travels: base?.id !== town.id, photo: null,
        rating: r.length ? (r.reduce((a, x) => a + x.rating, 0) / r.length).toFixed(1) : null, review_count: r.length, distance_km: null };
    })
    .sort((a, b) => (b.featured - a.featured) || (b.verified - a.verified) || (a.travels - b.travels));
}

/* ---------- start ---------- */
// If the first load is very slow (weak network), offer a retry instead of an endless "Loading…"
setTimeout(() => {
  if (app.querySelector('.loading')) app.innerHTML = `<div class="wrap section"><div class="empty"><h3>Still loading…</h3><p class="muted">Your connection seems slow.</p><button class="btn" onclick="location.reload()">Try again</button></div></div>`;
}, 20000);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
updateAccountLink();
render();
