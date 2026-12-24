/* Broad Basket storefront */
'use strict';

const app = document.getElementById('app');
const cartRoot = document.getElementById('cart-root');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');

const CART_KEY = 'bb_cart_v2';
const ORDER_KEY = 'bb_orders_v2';

const state = {
  bootstrap: null,
  cart: loadJson(CART_KEY, []),
  cartOpen: false,
  menuOpen: false,
  searchOpen: false,
  lastPath: null,
  checkout: {
    quote: null,
    coupon: '',
    shippingMethodId: null,
    loading: false,
  },
  orderEmail: '',
  customer: null,
  customerCsrf: null,
  customerUnread: 0,
  customerPreferences: null,
  account: null,
  auth: { mode: 'login', email: '', preview: null, notice: '', code: '' },
  postAuthHash: null,
};

const categoriesBySlug = new Map();

function loadJson(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  updateCartCount();
}

function loadOrders() {
  return loadJson(ORDER_KEY, {});
}

function rememberOrder(number, email) {
  const orders = loadOrders();
  orders[number] = { email, at: new Date().toISOString() };
  localStorage.setItem(ORDER_KEY, JSON.stringify(orders));
}

async function customerApi(path, options = {}) {
  const method = options.method || 'GET';
  return api(path, {
    ...options,
    headers: {
      ...(method !== 'GET' && state.customerCsrf ? { 'x-csrf-token': state.customerCsrf } : {}),
      ...(options.headers || {}),
    },
  });
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    body: options.body && typeof options.body !== 'string' ? JSON.stringify(options.body) : options.body,
  });
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const error = new Error(payload?.error?.message || 'Something went wrong. Please try again.');
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function initials(name) {
  return String(name || 'You').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

function money(cents) {
  const settings = state.bootstrap?.settings || {};
  const currency = /^[A-Z]{3}$/.test(settings.currency || '') ? settings.currency : 'QAR';
  try {
    return new Intl.NumberFormat(settings.locale || 'en-QA', {
      style: 'currency',
      currency,
      minimumFractionDigits: Math.abs(Number(cents) || 0) % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format((Number(cents) || 0) / 100);
  } catch {
    return `QAR ${((Number(cents) || 0) / 100).toFixed(2)}`;
  }
}

function formatDate(value, options = {}) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(state.bootstrap?.settings?.locale || 'en-US', {
    month: 'short', day: 'numeric', year: 'numeric', ...options,
  }).format(new Date(value));
}

function slugToTitle(slug) {
  return String(slug || '').split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

const icons = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>',
  arrowLeft: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"></path></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>',
  minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"></path></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"></path></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"></path></svg>',
  refresh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 5M20 4v7h-7"></path></svg>',
  bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"></path><path d="M10 21h4"></path></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"></path></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.7 6.3.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.3-.9L12 3Z"></path></svg>',
  truck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"></path><circle cx="7" cy="18" r="1.5"></circle><circle cx="17.5" cy="18" r="1.5"></circle></svg>',
  return: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h11a5 5 0 1 1 0 10H8M8 5 4 9l4 4"></path></svg>',
  leaf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4C11 4 5 8 5 15c0 3 2 5 5 5 7 0 10-7 10-16Z"></path><path d="M4 21c2-6 6-9 12-12"></path></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m3 7 9 6 9-6"></path></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z"></path><circle cx="12" cy="9" r="2.5"></circle></svg>',
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"></path></svg>',
  gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="4"></rect><path d="M5 13v8h14v-8M12 9v12M12 9C10 4 5 4 5 7c0 2 3 2 7 2ZM12 9c2-5 7-5 7-2 0 2-3 2-7 2Z"></path></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 5.8a5.4 5.4 0 0 0-7.6 0L12 7l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 22l8.8-8.6a5.4 5.4 0 0 0 0-7.6Z"></path></svg>',
  flower: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2.6"></circle><path d="M12 2.5c2.8 0 4 2.6 3 5.2 2.6-1 5.2.2 5.2 3s-2.6 4-5.2 3c1 2.6-.2 5.2-3 5.2s-4-2.6-3-5.2c-2.6 1-5.2-.2-5.2-3s2.6-4 5.2-3c-1-2.6.2-5.2 3-5.2Z"></path></svg>',
};

function stars(rating, count = 0) {
  const rounded = Math.round(Number(rating) || 0);
  const starHtml = Array.from({ length: 5 }, (_, index) => (
    `<span class="star ${index < rounded ? 'is-filled' : ''}">${icons.star}</span>`
  )).join('');
  return `<span class="rating-stars" aria-label="${escapeHtml(rating || 0)} out of 5 stars">${starHtml}</span>${count ? `<span class="rating-count">(${count})</span>` : ''}`;
}

function setDocumentMeta(title, description) {
  const base = state.bootstrap?.settings?.store_name || 'Broad Basket';
  document.title = title ? `${title} — ${base}` : `${base} — Little joys & lovely things`;
  if (description) {
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', description);
  }
}

function productCard(product, index = 0) {
  const image = product.imageUrl || '/assets/editorial/hero.svg';
  const onSale = product.comparePriceCents > product.priceCents;
  const isOut = product.stock <= 0;
  return `
    <article class="product-card" style="--index:${index}">
      <div class="product-media-wrap">
        <a class="product-media" href="#/product/${encodeURIComponent(product.slug)}" aria-label="${escapeHtml(product.name)}">
          <img src="${escapeHtml(image)}" alt="${escapeHtml(product.name)}" loading="lazy" decoding="async">
          ${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ''}
          ${isOut ? '<span class="product-badge product-badge--sold">Sold out</span>' : ''}
        </a>
        <button class="quick-add" type="button" data-add="${product.id}" ${isOut ? 'disabled' : ''}>
          <span>${isOut ? 'Sold out' : 'Add to basket'}</span>
          ${isOut ? '' : icons.plus}
        </button>
        <a class="product-peek" href="#/product/${encodeURIComponent(product.slug)}" aria-label="View ${escapeHtml(product.name)}">
          <span>View</span>${icons.arrow}
        </a>
      </div>
      <div class="product-info">
        <div class="product-line">
          <span>${escapeHtml(product.category?.name || 'Broad Basket')}</span>
          ${product.rating ? `<span class="product-rating">${icons.star}${escapeHtml(product.rating)}</span>` : ''}
        </div>
        <h3><a href="#/product/${encodeURIComponent(product.slug)}">${escapeHtml(product.name)}</a></h3>
        <p class="product-price">
          <span>${money(product.priceCents)}</span>
          ${onSale ? `<s>${money(product.comparePriceCents)}</s>` : ''}
        </p>
      </div>
    </article>
  `;
}

function productGrid(products, className = '') {
  if (!products.length) return `<div class="empty-state"><span class="eyebrow">Nothing here yet</span><h3>No treasures found.</h3><p>Try a different category or search term.</p><a class="button button--outline" href="#/shop">View everything</a></div>`;
  return `<div class="product-grid ${className}">${products.map((product, index) => productCard(product, index)).join('')}</div>`;
}

function sectionHeading(kicker, title, link) {
  return `
    <div class="section-heading reveal">
      <div>
        <span class="eyebrow">${escapeHtml(kicker)}</span>
        <h2>${escapeHtml(title)}</h2>
      </div>
      ${link ? `<a class="text-link" href="${link.href}">${escapeHtml(link.label)} ${icons.arrow}</a>` : ''}
    </div>
  `;
}

function uniqueProducts(list) {
  const seen = new Set();
  return list.filter((product) => {
    if (!product || seen.has(product.id)) return false;
    seen.add(product.id);
    return true;
  });
}

async function loadCustomerSession() {
  try {
    const payload = await api('/api/store/auth/session');
    state.customer = payload.data.authenticated ? payload.data.customer : null;
    state.customerCsrf = payload.data.authenticated ? payload.data.csrfToken : null;
    state.customerUnread = payload.data.authenticated ? payload.data.unreadNotifications : 0;
    state.customerPreferences = payload.data.authenticated ? payload.data.preferences : null;
    applyCustomerChrome();
    return payload.data;
  } catch {
    state.customer = null;
    applyCustomerChrome();
    return null;
  }
}

function applyCustomerChrome() {
  const signedIn = Boolean(state.customer);
  const account = document.getElementById('account-toggle');
  if (account) {
    account.classList.toggle('is-signed-in', signedIn);
    account.setAttribute('aria-label', signedIn ? `Your account, ${state.customer.name}` : 'Sign in or create an account');
    account.title = signedIn ? state.customer.name : 'Sign in';
  }
  const badge = document.getElementById('account-badge');
  if (badge) {
    badge.hidden = !signedIn || state.customerUnread < 1;
    badge.textContent = state.customerUnread > 9 ? '9+' : String(state.customerUnread);
  }
  const dockBadge = document.getElementById('dock-account-count');
  if (dockBadge) {
    dockBadge.hidden = !signedIn || state.customerUnread < 1;
    dockBadge.textContent = state.customerUnread > 9 ? '9+' : String(state.customerUnread);
  }
  document.querySelectorAll('[data-dock-account]').forEach((item) => {
    const label = item.querySelector('span:not(.dock-count)');
    if (label) label.textContent = signedIn ? 'Account' : 'Sign in';
  });
}

const GOOGLE_BUTTON = `
  <div class="auth-divider"><span>or</span></div>
  <button type="button" class="button button--google button--full" id="google-signin">
    <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"/></svg>
    <span>Continue with Google</span>
  </button>`;

async function startGoogleSignIn(button) {
  const error = document.getElementById('auth-error');
  if (error) error.textContent = '';
  button.disabled = true;
  try {
    const payload = await api('/api/store/auth/google/config');
    if (!payload.data.enabled || !payload.data.supabaseUrl) {
      throw new Error('Google sign-in is not set up yet. Please use email and password for now.');
    }
    const redirectTo = `${location.origin}/`;
    location.href = `${payload.data.supabaseUrl}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`;
  } catch (err) {
    if (error) error.textContent = err.message;
    button.disabled = false;
  }
}

async function handleGoogleCallback() {
  const hash = location.hash || '';
  if (!hash.includes('access_token=') && !hash.includes('error_description=')) return false;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  history.replaceState(null, '', `${location.pathname}${location.search}#/account`);
  const accessToken = params.get('access_token');
  if (!accessToken) {
    state.auth = { ...state.auth, mode: 'login', notice: params.get('error_description') || 'Google sign-in was cancelled.' };
    return true;
  }
  try {
    const payload = await api('/api/store/auth/google', { method: 'POST', body: { accessToken } });
    setCustomerPayload(payload.data);
    state.auth = { ...state.auth, notice: '' };
    showToast(`Welcome, ${payload.data.customer.name}.`);
  } catch (err) {
    state.auth = { ...state.auth, mode: 'login', notice: err.message };
  }
  return true;
}

async function boot() {
  try {
    const payload = await api('/api/store/bootstrap');
    state.bootstrap = payload.data;
    (state.bootstrap.categories || []).forEach((category) => categoriesBySlug.set(category.slug, category));
    applyChrome();
    await handleGoogleCallback();
    if (!state.customer) await loadCustomerSession();
    updateCartCount();
    await renderRoute();
    window.addEventListener('hashchange', renderRoute);
    const onScroll = () => document.getElementById('site-header')?.classList.toggle('is-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  } catch (error) {
    app.innerHTML = `
      <div class="fatal-error">
        <span class="eyebrow">A small snag</span>
        <h1>We couldn't open the basket.</h1>
        <p>${escapeHtml(error.message)}</p>
        <button class="button button--dark" id="retry-boot">Try again</button>
      </div>
    `;
    document.getElementById('retry-boot')?.addEventListener('click', () => boot());
  }
}

function applyChrome() {
  const settings = state.bootstrap.settings;
  const announcement = document.getElementById('announcement');
  if (announcement) {
    if (settings.announcement && settings.announcement_enabled === '1') {
      announcement.innerHTML = `<p>${escapeHtml(settings.announcement)}</p>`;
      announcement.hidden = false;
    } else {
      announcement.hidden = true;
    }
  }
  const year = document.getElementById('footer-year');
  if (year) year.textContent = new Date().getFullYear();
  const footerTagline = document.querySelector('.footer-tagline');
  if (footerTagline) footerTagline.textContent = settings.tagline || '';
  const footerNote = document.querySelector('.footer-note');
  if (footerNote) footerNote.textContent = settings.footer_note || '';
  const social = document.querySelector('.footer-social');
  if (social) {
    social.innerHTML = `
      ${settings.instagram_url ? `<a href="${escapeHtml(settings.instagram_url)}" target="_blank" rel="noopener">Instagram</a>` : ''}
      ${settings.pinterest_url ? `<a href="${escapeHtml(settings.pinterest_url)}" target="_blank" rel="noopener">Pinterest</a>` : ''}
    `;
  }
  document.querySelectorAll('.brand-name').forEach((element) => {
    element.textContent = (settings.store_name || 'Broad Basket').toLowerCase();
  });
  const currencyPill = document.querySelector('.currency-pill');
  if (currencyPill) currencyPill.textContent = settings.currency || 'QAR';
}

function startNavigation() {
  document.body.classList.add('is-navigating');
}

function endNavigation() {
  document.body.classList.remove('is-navigating');
}

async function renderRoute() {
  const route = parseRoute();
  const pathKey = route.path;
  const shouldScroll = state.lastPath !== pathKey;
  state.lastPath = pathKey;
  if (shouldScroll) window.scrollTo({ top: 0, behavior: 'instant' });
  startNavigation();
  closeSearch(false);
  closeMobileNav(false);
  try {
    switch (route.name) {
      case 'home': await renderHome(route); break;
      case 'shop': await renderShop(route); break;
      case 'product': await renderProduct(route); break;
      case 'checkout': await renderCheckout(route); break;
      case 'order': await renderOrder(route); break;
      case 'account': await renderAccount(route); break;
      case 'lookup': location.hash = '#/account'; break;
      case 'page': await renderPage(route); break;
      case 'contact': renderContact(route); break;
      default: renderNotFound();
    }
    updateActiveNav(route);
    initReveals();
  } catch (error) {
    console.error(error);
    app.innerHTML = errorPage(error);
  } finally {
    endNavigation();
    animatePageIn();
    app.focus({ preventScroll: true });
  }
}

function animatePageIn() {
  if (!app.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  app.animate(
    [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }],
    { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  );
}

function parseRoute() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const query = Object.fromEntries(new URLSearchParams(queryPart));
  const segments = path.split('/').filter(Boolean);
  if (!segments.length) return { name: 'home', path, query };
  if (segments[0] === 'shop') return { name: 'shop', path, query };
  if (segments[0] === 'product' && segments[1]) return { name: 'product', path, query, slug: decodeURIComponent(segments.slice(1).join('/')) };
  if (segments[0] === 'checkout') return { name: 'checkout', path, query };
  if (segments[0] === 'order' && segments[1]) return { name: 'order', path, query, number: decodeURIComponent(segments[1]) };
  if (segments[0] === 'account') return { name: 'account', path, query };
  if (segments[0] === 'lookup') return { name: 'lookup', path, query };
  if (segments[0] === 'page' && segments[1]) return { name: 'page', path, query, slug: segments[1] };
  if (segments[0] === 'contact') return { name: 'contact', path, query };
  if (segments[0] === 'about') return { name: 'page', path, query, slug: 'about' };
  return { name: 'notfound', path, query };
}

function updateActiveNav(route) {
  document.querySelectorAll('[data-nav]').forEach((link) => link.classList.remove('is-active'));
  if (route.name === 'shop') {
    const key = route.query.category || 'shop';
    document.querySelectorAll(`[data-nav="${CSS.escape(key)}"]`).forEach((link) => link.classList.add('is-active'));
  }
  if (route.name === 'page' && route.slug === 'about') {
    document.querySelector('[data-nav="story"]')?.classList.add('is-active');
  }
  document.querySelectorAll('.mobile-dock .dock-item').forEach((item) => item.classList.remove('is-active'));
  if (route.name === 'home') document.querySelector('[data-dock-home]')?.classList.add('is-active');
  if (route.name === 'shop') document.querySelector('.mobile-dock a[href="#/shop"]')?.classList.add('is-active');
  if (['account', 'order'].includes(route.name)) document.querySelector('[data-dock-account]')?.classList.add('is-active');
}

async function renderHome() {
  setDocumentMeta('', state.bootstrap.settings.meta_description);
  const settings = state.bootstrap.settings;
  const featured = uniqueProducts([...(state.bootstrap.featured || []), ...(state.bootstrap.newest || [])]).slice(0, 8);
  const categories = state.bootstrap.categories || [];
  const reviews = (state.bootstrap.reviews || []).slice(0, 3);
  const homeBanners = (state.bootstrap.banners || []).filter((banner) => banner.placement === 'home');
  const heroToy = featured.find((product) => product.category?.slug === 'kids-toys');
  const heroJewel = featured.find((product) => product.category?.slug === 'jewellery');
  const titleParts = String(settings.hero_title || 'Big joy. Little wonders.').split('. ');
  const heroHeadline = titleParts.length > 1
    ? `${escapeHtml(titleParts[0])}.<br><em>${escapeHtml(titleParts.slice(1).join('. '))}</em>`
    : escapeHtml(settings.hero_title || 'Big joy. Little wonders.');
  const average = reviews.length ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1) : '5.0';
  const tones = ['coral', 'sky', 'lilac'];
  const headlineWords = ['Big imaginations', 'Twirl-worthy style', 'A little sparkle'];
  const categoryCtas = ['Explore the toys', 'Find their next favourite', 'Shop the sparkle'];
  const tickerItems = ['Little toys, big imaginations', 'Dress-up days', 'Pearls & little sparkles', 'Curated in Doha', 'Gift wrapping, always'];
  app.innerHTML = `
    <section class="hero hero--broad">
      <span class="hero-decor hero-decor--dot"></span>
      <span class="hero-decor hero-decor--ring"></span>
      <span class="hero-decor hero-decor--flower">${icons.flower}</span>
      <div class="hero-copy reveal">
        <span class="eyebrow"><span class="eyebrow-dot"></span>${escapeHtml(settings.hero_kicker || 'New season · Doha')}</span>
        <h1 class="hero-title">${heroHeadline}</h1>
        <p class="hero-lede">${escapeHtml(settings.hero_subtitle || '')}</p>
        <div class="hero-actions">
          <a class="button button--dark button--lift" href="#/shop">${escapeHtml(settings.hero_cta || 'Shop the new edit')} ${icons.arrow}</a>
          <a class="button button--ghost" href="#/shop?category=jewellery">A little sparkle ${icons.spark}</a>
        </div>
        <div class="hero-meta-row">
          <span>${icons.truck} Free Qatar delivery over ${money(Number(settings.free_shipping_threshold_cents || 25000))}</span>
          <span>${icons.gift} Complimentary gift wrap</span>
        </div>
      </div>
      <div class="hero-visual reveal">
        <div class="hero-image-frame">
          <img src="${escapeHtml(settings.hero_image || '/assets/editorial/hero.svg')}" alt="A playful Broad Basket scene with a bunny plush, a dress, and pearl jewellery" fetchpriority="high">
          <div class="hero-image-tag">${icons.spark} The new edit · 2026</div>
        </div>
        <div class="hero-sticker" aria-hidden="true">
          <span>Little</span><strong>joys</strong><span>inside</span>
        </div>
        ${heroToy ? `
          <a class="hero-chip hero-chip--toy" href="#/product/${encodeURIComponent(heroToy.slug)}">
            <img src="${escapeHtml(heroToy.imageUrl)}" alt="">
            <span><small>Most loved</small><strong>${escapeHtml(heroToy.name)}</strong><em>${money(heroToy.priceCents)}</em></span>
            ${icons.arrow}
          </a>
        ` : ''}
        ${heroJewel ? `
          <a class="hero-chip hero-chip--jewel" href="#/product/${encodeURIComponent(heroJewel.slug)}">
            <img src="${escapeHtml(heroJewel.imageUrl)}" alt="">
            <span><small>New sparkle</small><strong>${escapeHtml(heroJewel.name)}</strong><em>${money(heroJewel.priceCents)}</em></span>
            ${icons.arrow}
          </a>
        ` : ''}
      </div>
    </section>

    <div class="ticker" aria-hidden="true">
      <div class="ticker-track">
        ${[...tickerItems, ...tickerItems].map((item) => `<span>${escapeHtml(item)} <i>${icons.spark}</i></span>`).join('')}
      </div>
    </div>

    <section class="section category-worlds">
      ${sectionHeading('Three little worlds', 'A whole basket of lovely.', { href: '#/shop', label: 'Shop everything' })}
      <div class="world-grid">
        ${categories.map((category, index) => `
          <a class="world-card world-card--${tones[index % tones.length]} reveal" href="#/shop?category=${encodeURIComponent(category.slug)}">
            <img src="${escapeHtml(category.imageUrl)}" alt="${escapeHtml(category.name)}" loading="lazy">
            <span class="world-shade"></span>
            <span class="world-index">0${index + 1}</span>
            <div class="world-content">
              <span class="world-kicker">${escapeHtml(headlineWords[index] || 'Something lovely')}</span>
              <h3>${escapeHtml(category.name)}</h3>
              <p>${escapeHtml(category.description)}</p>
              <span class="world-cta">${escapeHtml(categoryCtas[index] || 'Explore')} ${icons.arrow}</span>
            </div>
            <span class="world-count">${category.productCount || 0} pieces</span>
          </a>
        `).join('')}
      </div>
    </section>

    <section class="section section--products">
      <div class="section-heading reveal">
        <div>
          <span class="eyebrow">The new edit</span>
          <h2>Little joys, big favourites.</h2>
        </div>
        <div class="edit-links">
          <a class="is-active" href="#/shop">All</a>
          ${categories.map((category) => `<a href="#/shop?category=${encodeURIComponent(category.slug)}">${escapeHtml(category.name.replace('Fancy ', ''))}</a>`).join('')}
          <a class="text-link" href="#/shop">Shop all ${icons.arrow}</a>
        </div>
      </div>
      ${productGrid(featured)}
    </section>

    <section class="service-band">
      <div class="service-item reveal">
        <span class="service-icon">${icons.truck}</span>
        <div><strong>Doha delivery, beautifully packed</strong><p>Free across Qatar over ${money(Number(settings.free_shipping_threshold_cents || 25000))}. GCC and worldwide shipping available.</p></div>
      </div>
      <div class="service-item reveal">
        <span class="service-icon">${icons.gift}</span>
        <div><strong>Gift wrapping, on us</strong><p>Add a little note at checkout and we will make it feel special.</p></div>
      </div>
      <div class="service-item reveal">
        <span class="service-icon">${icons.return}</span>
        <div><strong>${escapeHtml(settings.returns_window_days || 30)}-day easy returns</strong><p>Changed your mind? Send it back in its original condition.</p></div>
      </div>
      <div class="service-item reveal">
        <span class="service-icon">${icons.heart}</span>
        <div><strong>Thoughtfully chosen</strong><p>Small-batch pieces, lovely materials, and things made to be kept.</p></div>
      </div>
    </section>

    ${homeBanners.length ? `
      <section class="section promo-section">
        ${sectionHeading('Made for the moment', 'A little something for every kind of day.', null)}
        <div class="promo-grid">
          ${homeBanners.map((banner, index) => `
            <a class="promo-card ${index === 0 ? 'promo-card--wide' : ''} reveal" href="${escapeHtml(banner.linkUrl || '#/shop')}">
              <img src="${escapeHtml(banner.imageUrl)}" alt="${escapeHtml(banner.title)}" loading="lazy">
              <span class="promo-shade"></span>
              <div class="promo-copy">
                <span class="eyebrow">${index === 0 ? 'Playtime, elevated' : index === 1 ? 'Everyday sparkle' : 'Little wardrobes'}</span>
                <h2>${escapeHtml(banner.title)}</h2>
                <p>${escapeHtml(banner.subtitle)}</p>
                <span class="button button--light">Shop the edit ${icons.arrow}</span>
              </div>
            </a>
          `).join('')}
        </div>
      </section>
    ` : ''}

    <section class="section story-section story-section--basket">
      <div class="story-media reveal">
        <img src="${escapeHtml(settings.story_image || '/assets/editorial/story.svg')}" alt="Shelves of toys, folded clothing, and jewellery in the Broad Basket studio" loading="lazy">
        <span class="story-caption">Our little corner of Doha</span>
        <span class="story-sticker">${icons.spark} Curated with care</span>
      </div>
      <div class="story-copy reveal">
        <span class="eyebrow">The Broad Basket story</span>
        <h2>${escapeHtml(settings.story_title || 'Made for play. Chosen with love.')}</h2>
        <p>${escapeHtml(settings.story_body || '')}</p>
        <a class="text-link" href="#/page/about">Read our story ${icons.arrow}</a>
        <div class="story-stats">
          <div><strong>3</strong><span>Little worlds</span></div>
          <div><strong>Doha</strong><span>Curated at home</span></div>
          <div><strong>Always</strong><span>Gift wrapped</span></div>
        </div>
      </div>
    </section>

    ${reviews.length ? `
      <section class="section reviews-section reviews-section--basket">
        <div class="reviews-intro reveal">
          <span class="eyebrow">Happy homes</span>
          <h2>Loved by little ones &amp; their grown-ups.</h2>
          <p>Little notes from the people who have let a piece from Broad Basket into their everyday.</p>
          <div class="reviews-rating">
            <strong>${average}</strong>
            ${stars(Number(average))}
            <span>from our community reviews</span>
          </div>
        </div>
        <div class="review-grid">
          ${reviews.map((review) => `
            <article class="review-card reveal">
              <div class="review-card-top">${stars(review.rating)}<span>${formatDate(review.createdAt, { month: 'long', year: 'numeric' })}</span></div>
              <h3>${escapeHtml(review.title || 'A lovely thing')}</h3>
              <p>“${escapeHtml(review.body)}”</p>
              <footer><span>${escapeHtml(review.name)}</span><small>${escapeHtml(review.productName)}</small></footer>
            </article>
          `).join('')}
        </div>
      </section>
    ` : ''}

    <section class="gift-banner reveal">
      <span class="gift-banner-orbit"></span>
      <div class="gift-banner-copy">
        <span class="eyebrow">A little help?</span>
        <h2>Find something lovely,<br>without the guesswork.</h2>
        <p>Tell us who it is for and we will put together a few ideas — from first-birthday toys to a little everyday sparkle.</p>
      </div>
      <div class="gift-banner-actions">
        <a class="button button--dark" href="#/contact">Ask us for ideas ${icons.arrow}</a>
        <span>${icons.gift} Gift wrapping included</span>
      </div>
    </section>

    <section class="newsletter-band">
      <div>
        <span class="eyebrow">Notes from the basket</span>
        <h2>A little joy in your inbox.</h2>
      </div>
      <div>
        <p>New arrivals, thoughtful gift ideas, and small reasons to smile — sent occasionally, never often.</p>
        <form class="inline-newsletter" data-newsletter>
          <label class="sr-only" for="home-newsletter">Email address</label>
          <input id="home-newsletter" type="email" name="email" placeholder="Your email address" required>
          <button class="button button--dark" type="submit">Join the list ${icons.arrow}</button>
        </form>
      </div>
    </section>
  `;
}

function shopUrl({ category = '', search = '', sort = '', page = 1 } = {}) {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (search) params.set('search', search);
  if (sort) params.set('sort', sort);
  if (page && Number(page) > 1) params.set('page', String(page));
  const query = params.toString();
  return `#/shop${query ? `?${query}` : ''}`;
}

async function renderShop(route) {
  const categorySlug = route.query.category || '';
  const search = route.query.search || '';
  const sort = route.query.sort || 'featured';
  const page = Math.max(1, Number(route.query.page) || 1);
  const category = categoriesBySlug.get(categorySlug);
  setDocumentMeta(category ? category.name : 'Shop all', category?.description || 'Shop playful toys, beautiful clothing, and fancy jewellery from Broad Basket.');
  const params = new URLSearchParams({ limit: '12', page: String(page), sort });
  if (categorySlug) params.set('category', categorySlug);
  if (search) params.set('search', search);
  const payload = await api(`/api/store/products?${params.toString()}`);
  const products = payload.data;
  const pagination = payload.pagination;
  const total = pagination.total;
  const title = category ? category.name : search ? `Search: “${search}”` : 'All the lovely things';
  const description = category?.description || 'Playful toys, beautiful clothing, and fancy jewellery — all in one delightfully broad basket.';
  app.innerHTML = `
    <section class="shop-header shop-header--basket">
      <div class="shop-header-copy">
        <a class="back-link" href="#/">${icons.arrowLeft} Back to home</a>
        <span class="eyebrow">${category ? 'A little world' : 'The whole basket'}</span>
        <h1>${escapeHtml(title)}</h1>
        <p>${escapeHtml(description)}</p>
      </div>
      <div class="shop-header-aside">
        <span class="shop-count">${String(total).padStart(2, '0')}</span>
        <span>lovely pieces<br>to discover</span>
      </div>
    </section>

    <section class="shop-body">
      <div class="shop-toolbar">
        <div class="filter-pills">
          <a class="filter-pill ${!categorySlug ? 'is-active' : ''}" href="${shopUrl({ search, sort })}">All</a>
          ${(state.bootstrap.categories || []).map((item) => `
            <a class="filter-pill ${categorySlug === item.slug ? 'is-active' : ''}" href="${shopUrl({ category: item.slug, search, sort })}">${escapeHtml(item.name)} <span>${item.productCount}</span></a>
          `).join('')}
        </div>
        <div class="shop-controls">
          <form class="shop-search" id="shop-search-form" role="search">
            <label class="sr-only" for="shop-search">Search products</label>
            <input id="shop-search" type="search" name="search" value="${escapeHtml(search)}" placeholder="Search the basket">
            <button type="submit" aria-label="Search">${icons.arrow}</button>
          </form>
          <label class="sort-control">
            <span class="sr-only">Sort products</span>
            <select id="shop-sort">
              <option value="featured" ${sort === 'featured' ? 'selected' : ''}>Featured</option>
              <option value="newest" ${sort === 'newest' ? 'selected' : ''}>Newest</option>
              <option value="price-asc" ${sort === 'price-asc' ? 'selected' : ''}>Price: low to high</option>
              <option value="price-desc" ${sort === 'price-desc' ? 'selected' : ''}>Price: high to low</option>
              <option value="name" ${sort === 'name' ? 'selected' : ''}>A–Z</option>
            </select>
          </label>
        </div>
      </div>

      <div class="shop-results">
        <span class="result-count">${total} ${total === 1 ? 'lovely piece' : 'lovely pieces'}${search ? ` for “${escapeHtml(search)}”` : ''}</span>
        ${search ? `<a class="clear-search" href="${shopUrl({ category: categorySlug, sort })}">Clear search ${icons.close}</a>` : ''}
      </div>

      ${productGrid(products)}

      ${pagination.pages > 1 ? `
        <nav class="pagination" aria-label="Pagination">
          ${page > 1 ? `<a class="page-btn" href="${shopUrl({ category: categorySlug, search, sort, page: page - 1 })}" aria-label="Previous page">${icons.arrowLeft}</a>` : '<span class="page-btn is-disabled">' + icons.arrowLeft + '</span>'}
          ${Array.from({ length: pagination.pages }, (_, index) => index + 1).map((number) => `
            <a class="page-btn ${number === page ? 'is-active' : ''}" href="${shopUrl({ category: categorySlug, search, sort, page: number })}">${number}</a>
          `).join('')}
          ${page < pagination.pages ? `<a class="page-btn" href="${shopUrl({ category: categorySlug, search, sort, page: page + 1 })}" aria-label="Next page">${icons.arrow}</a>` : '<span class="page-btn is-disabled">' + icons.arrow + '</span>'}
        </nav>
      ` : ''}
    </section>
  `;
  document.getElementById('shop-search-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = document.getElementById('shop-search').value.trim();
    location.hash = shopUrl({ category: categorySlug, search: value, sort });
  });
  document.getElementById('shop-sort')?.addEventListener('change', (event) => {
    location.hash = shopUrl({ category: categorySlug, search, sort: event.target.value });
  });
}

async function renderProduct(route) {
  const payload = await api(`/api/store/products/${encodeURIComponent(route.slug)}`);
  const { product, reviews, distribution, related } = payload.data;
  const images = uniqueProducts([{ id: 'main', imageUrl: product.imageUrl }, ...(product.gallery || []).map((url, index) => ({ id: `g-${index}`, imageUrl: url }))]).map((item) => item.imageUrl);
  const ratingCounts = new Map(distribution.map((row) => [row.rating, row.count]));
  const totalReviews = reviews.length;
  setDocumentMeta(product.name, product.seoDescription || product.description);
  app.innerHTML = `
    <div class="product-page">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="#/">Home</a><span>/</span>
        <a href="${shopUrl({ category: product.category?.slug })}">${escapeHtml(product.category?.name || 'Shop')}</a><span>/</span>
        <span>${escapeHtml(product.name)}</span>
      </nav>

      <section class="product-detail">
        <div class="product-gallery">
          <div class="gallery-main" id="gallery-main">
            <img id="gallery-image" src="${escapeHtml(images[0])}" alt="${escapeHtml(product.name)}">
            ${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ''}
            ${product.comparePriceCents > product.priceCents ? '<span class="sale-flag">A little treat</span>' : ''}
          </div>
          ${images.length > 1 ? `<div class="gallery-thumbs">${images.map((image, index) => `
            <button class="gallery-thumb ${index === 0 ? 'is-active' : ''}" type="button" data-gallery="${escapeHtml(image)}" aria-label="View image ${index + 1}">
              <img src="${escapeHtml(image)}" alt="">
            </button>
          `).join('')}</div>` : ''}
        </div>

        <div class="product-summary">
          <span class="eyebrow">${escapeHtml(product.category?.name || 'Broad Basket')}</span>
          <h1>${escapeHtml(product.name)}</h1>
          <div class="product-summary-meta">
            <p class="detail-price">${money(product.priceCents)} ${product.comparePriceCents > product.priceCents ? `<s>${money(product.comparePriceCents)}</s>` : ''}</p>
            ${product.rating ? `<button type="button" class="detail-rating" data-scroll-reviews>${stars(product.rating)}<span>${product.rating} · ${product.reviewCount} reviews</span></button>` : '<span class="detail-rating muted">New arrival</span>'}
          </div>
          <p class="product-lede">${escapeHtml(product.description)}</p>
          <div class="product-stock ${product.stockStatus}">
            <span class="stock-dot"></span>
            ${product.stock <= 0 ? 'Currently sold out' : product.stock <= 5 ? `Only ${product.stock} left — a small batch` : 'In stock, ready to wrap'}
          </div>

          <div class="add-row">
            <div class="qty-stepper" aria-label="Quantity">
              <button type="button" data-qty="-1" aria-label="Decrease quantity">${icons.minus}</button>
              <input id="product-qty" type="number" value="1" min="1" max="${Math.max(1, product.stock)}" inputmode="numeric" aria-label="Quantity">
              <button type="button" data-qty="1" aria-label="Increase quantity">${icons.plus}</button>
            </div>
            <button class="button button--dark add-to-bag" type="button" data-add="${product.id}" data-qty-source="product-qty" ${product.stock <= 0 ? 'disabled' : ''}>
              ${product.stock <= 0 ? 'Sold out' : `Add to basket — ${money(product.priceCents)}`}
            </button>
          </div>
          <button class="buy-now" type="button" data-buy="${product.id}" ${product.stock <= 0 ? 'disabled' : ''}>Buy it now ${icons.arrow}</button>

          <div class="product-trust">
            <span>${icons.truck} Free Qatar delivery over ${money(Number(state.bootstrap.settings.free_shipping_threshold_cents || 25000))}</span>
            <span>${icons.return} ${escapeHtml(state.bootstrap.settings.returns_window_days || 30)}-day returns</span>
            <span>${icons.gift} Complimentary gift wrapping</span>
          </div>

          <div class="accordions">
            <details open>
              <summary>Details &amp; materials <span>${icons.plus}</span></summary>
              <div class="accordion-body"><p>${escapeHtml(product.details || product.description)}</p><p class="sku-line">SKU: ${escapeHtml(product.sku)}</p></div>
            </details>
            <details>
              <summary>Shipping &amp; delivery <span>${icons.plus}</span></summary>
              <div class="accordion-body"><p>Orders are prepared within 1–2 business days. Doha standard delivery is complimentary over ${money(Number(state.bootstrap.settings.free_shipping_threshold_cents || 25000))}; express delivery is available at checkout. We also deliver across the GCC and selected international destinations.</p></div>
            </details>
            <details>
              <summary>Care &amp; keeping <span>${icons.plus}</span></summary>
              <div class="accordion-body"><p>Every material asks for something different. Our <a href="#/page/care-guide">care guide</a> has simple instructions for toys, clothing, and jewellery.</p></div>
            </details>
          </div>
        </div>
      </section>

      <section class="product-reviews" id="reviews">
        <div class="reviews-head">
          <div>
            <span class="eyebrow">In their words</span>
            <h2>Little notes from happy homes.</h2>
          </div>
          <button class="button button--outline" type="button" data-review-product="${product.id}" data-review-name="${escapeHtml(product.name)}">Write a review</button>
        </div>
        <div class="reviews-layout">
          <aside class="review-summary">
            <strong>${product.rating || '—'}</strong>
            ${stars(product.rating || 0)}
            <p>${totalReviews} approved ${totalReviews === 1 ? 'review' : 'reviews'}</p>
            <div class="rating-bars">
              ${[5, 4, 3, 2, 1].map((rating) => {
                const count = ratingCounts.get(rating) || 0;
                const percent = totalReviews ? Math.round(count / totalReviews * 100) : 0;
                return `<div><span>${rating}</span><div class="bar"><i style="width:${percent}%"></i></div><span>${count}</span></div>`;
              }).join('')}
            </div>
          </aside>
          <div class="review-list">
            ${reviews.length ? reviews.map((review) => `
              <article class="review-item">
                <header>${stars(review.rating)}<span>${formatDate(review.createdAt)}</span></header>
                <h3>${escapeHtml(review.title || 'A lovely thing')}</h3>
                <p>${escapeHtml(review.body)}</p>
                <footer>${escapeHtml(review.name)} <span>· Verified buyer</span></footer>
                ${review.adminReply ? `<div class="review-reply"><strong>From Broad Basket</strong><p>${escapeHtml(review.adminReply)}</p></div>` : ''}
              </article>
            `).join('') : '<div class="no-reviews"><p>No reviews yet. Be the first to share how it fits into your world.</p></div>'}
          </div>
        </div>
      </section>

      ${related.length ? `
        <section class="section related-products">
          ${sectionHeading('More to love', 'From the same little world', { href: shopUrl({ category: product.category?.slug }), label: `All ${product.category?.name || 'pieces'}` })}
          ${productGrid(related)}
        </section>
      ` : ''}
    </div>
  `;
  document.querySelectorAll('[data-gallery]').forEach((button) => {
    button.addEventListener('click', () => {
      const src = button.dataset.gallery;
      const image = document.getElementById('gallery-image');
      if (image) image.src = src;
      document.querySelectorAll('.gallery-thumb').forEach((thumb) => thumb.classList.remove('is-active'));
      button.classList.add('is-active');
    });
  });
  document.querySelector('[data-scroll-reviews]')?.addEventListener('click', () => {
    document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.querySelectorAll('[data-qty]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById('product-qty');
      if (!input) return;
      const max = Number(input.max) || 1;
      input.value = Math.min(max, Math.max(1, Number(input.value || 1) + Number(button.dataset.qty)));
    });
  });
}

function cartSubtotal() {
  return state.cart.reduce((sum, item) => sum + item.priceCents * item.qty, 0);
}

function cartCount() {
  return state.cart.reduce((sum, item) => sum + item.qty, 0);
}

function updateCartCount() {
  const count = cartCount();
  const element = document.getElementById('cart-count');
  if (element) {
    element.textContent = String(count);
    element.classList.toggle('has-items', count > 0);
    element.classList.remove('pop');
    requestAnimationFrame(() => element.classList.add('pop'));
  }
  const mobileCount = document.getElementById('mobile-bag-count');
  if (mobileCount) {
    mobileCount.textContent = String(count);
    mobileCount.classList.toggle('has-items', count > 0);
  }
  document.getElementById('cart-toggle')?.setAttribute('aria-label', `Open basket, ${count} item${count === 1 ? '' : 's'}`);
  document.getElementById('dock-cart')?.setAttribute('aria-label', `Open basket, ${count} item${count === 1 ? '' : 's'}`);
}

function addToCart(product, qty = 1) {
  if (!product || product.stock <= 0) {
    showToast('This little thing is currently sold out.', 'error');
    return;
  }
  const existing = state.cart.find((item) => item.productId === product.id);
  const max = Math.max(1, Number(product.stock) || 1);
  if (existing) {
    existing.qty = Math.min(max, existing.qty + qty);
    existing.stock = product.stock;
    existing.priceCents = product.priceCents;
  } else {
    state.cart.push({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      priceCents: product.priceCents,
      imageUrl: product.imageUrl,
      stock: product.stock,
      qty: Math.min(max, qty),
    });
  }
  saveCart();
  renderCart();
  openCart();
  showToast(`${product.name} is in your basket.`);
}

function flyToBasket(origin) {
  const target = document.getElementById('cart-toggle');
  if (!origin || !target || !document.body.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const from = origin.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const dot = document.createElement('span');
  dot.className = 'fly-dot';
  dot.style.left = `${from.left + from.width / 2}px`;
  dot.style.top = `${from.top + from.height / 2}px`;
  document.body.appendChild(dot);
  dot.animate([
    { transform: 'translate(0, 0) scale(1)', opacity: 1 },
    { transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.top + to.height / 2 - from.top - from.height / 2}px) scale(0.25)`, opacity: 0.2 },
  ], { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).finished.finally(() => dot.remove());
}

async function findProduct(id) {
  const known = state.bootstrap.featured.find((product) => product.id === Number(id))
    || state.bootstrap.newest.find((product) => product.id === Number(id));
  if (known) return known;
  const listing = await api(`/api/store/products?limit=48`);
  return listing.data.find((product) => product.id === Number(id)) || null;
}

async function handleAdd(button) {
  const id = Number(button.dataset.add);
  const qtyInput = button.dataset.qtySource ? document.getElementById(button.dataset.qtySource) : null;
  const qty = Math.max(1, Number(qtyInput?.value) || 1);
  button.disabled = true;
  const original = button.innerHTML;
  button.innerHTML = '<span>Adding…</span>';
  try {
    const product = await findProduct(id);
    if (!product) throw new Error('This lovely thing is no longer available.');
    flyToBasket(button);
    addToCart(product, qty);
    button.disabled = false;
    button.innerHTML = original;
  } catch (error) {
    showToast(error.message, 'error');
    button.disabled = false;
    button.innerHTML = original;
  }
}

function openCart() {
  state.cartOpen = true;
  document.body.classList.add('no-scroll');
  renderCart();
  const closeButton = cartRoot.querySelector('[data-cart-close]');
  closeButton?.focus({ preventScroll: true });
}

function closeCart() {
  state.cartOpen = false;
  document.body.classList.remove('no-scroll');
  cartRoot.innerHTML = '';
  document.getElementById('cart-toggle')?.focus({ preventScroll: true });
}

function renderCart() {
  if (!state.cartOpen) {
    updateCartCount();
    return;
  }
  const subtotal = cartSubtotal();
  const threshold = Number(state.bootstrap?.settings?.free_shipping_threshold_cents || 25000);
  const remaining = Math.max(0, threshold - subtotal);
  const progress = Math.min(100, threshold ? Math.round(subtotal / threshold * 100) : 100);
  cartRoot.innerHTML = `
    <div class="cart-backdrop" data-cart-close></div>
    <aside class="cart-drawer" role="dialog" aria-modal="true" aria-label="Your basket">
      <header class="cart-head">
        <div><span class="eyebrow">Your little collection</span><h2>Your basket <span>(${cartCount()})</span></h2></div>
        <button class="icon-btn" type="button" data-cart-close aria-label="Close basket">${icons.close}</button>
      </header>
      ${state.cart.length ? `
        <div class="cart-shipping-meter">
          <p>${remaining === 0 ? `<strong>Complimentary Qatar delivery unlocked.</strong>` : `You're ${money(remaining)} away from complimentary delivery.`}</p>
          <div class="meter"><i style="width:${progress}%"></i></div>
        </div>
        <div class="cart-items">
          ${state.cart.map((item) => `
            <article class="cart-item">
              <a href="#/product/${encodeURIComponent(item.slug)}" data-cart-close><img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}"></a>
              <div class="cart-item-info">
                <div class="cart-item-top">
                  <div><h3><a href="#/product/${encodeURIComponent(item.slug)}" data-cart-close>${escapeHtml(item.name)}</a></h3><p>${money(item.priceCents)} each</p></div>
                  <button class="remove-item" type="button" data-cart-remove="${item.productId}" aria-label="Remove ${escapeHtml(item.name)}">${icons.trash}</button>
                </div>
                <div class="cart-item-bottom">
                  <div class="cart-qty">
                    <button type="button" data-cart-dec="${item.productId}" aria-label="Decrease quantity">${icons.minus}</button>
                    <span>${item.qty}</span>
                    <button type="button" data-cart-inc="${item.productId}" aria-label="Increase quantity">${icons.plus}</button>
                  </div>
                  <strong>${money(item.priceCents * item.qty)}</strong>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
        <footer class="cart-foot">
          <div class="cart-subtotal"><span>Subtotal</span><strong>${money(subtotal)}</strong></div>
          <p class="cart-note">Delivery, taxes, and discounts calculated at checkout.</p>
          <a class="button button--dark button--full" href="#/checkout" data-cart-close>Continue to checkout ${icons.arrow}</a>
          <button class="cart-continue" type="button" data-cart-close>Keep browsing</button>
          <div class="cart-secure">${icons.lock}<span>Secure checkout · Demo payments</span></div>
        </footer>
      ` : `
        <div class="cart-empty">
          <span class="cart-empty-mark">${icons.spark}</span>
          <h3>Your basket is waiting.</h3>
          <p>Fill it with something lovely for a little one, or for you.</p>
          <a class="button button--dark" href="#/shop" data-cart-close>Explore the basket</a>
        </div>
      `}
    </aside>
  `;
  cartRoot.querySelectorAll('[data-cart-close]').forEach((element) => {
    element.addEventListener('click', () => closeCart());
  });
  cartRoot.querySelectorAll('[data-cart-inc]').forEach((button) => {
    button.addEventListener('click', () => changeCartQty(Number(button.dataset.cartInc), 1));
  });
  cartRoot.querySelectorAll('[data-cart-dec]').forEach((button) => {
    button.addEventListener('click', () => changeCartQty(Number(button.dataset.cartDec), -1));
  });
  cartRoot.querySelectorAll('[data-cart-remove]').forEach((button) => {
    button.addEventListener('click', () => removeCartItem(Number(button.dataset.cartRemove)));
  });
}

function changeCartQty(productId, delta) {
  const item = state.cart.find((entry) => entry.productId === productId);
  if (!item) return;
  const next = item.qty + delta;
  if (next <= 0) return removeCartItem(productId);
  if (next > (item.stock || 25)) {
    showToast(`Only ${item.stock} available in this batch.`, 'error');
    return;
  }
  item.qty = next;
  saveCart();
  renderCart();
}

function removeCartItem(productId) {
  const item = state.cart.find((entry) => entry.productId === productId);
  state.cart = state.cart.filter((entry) => entry.productId !== productId);
  saveCart();
  renderCart();
  if (item) showToast(`${item.name} removed.`);
}

function openSearch() {
  state.searchOpen = true;
  const overlay = document.getElementById('search-overlay');
  overlay.classList.add('is-open');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.classList.add('no-scroll');
  setTimeout(() => document.getElementById('search-input')?.focus(), 80);
}

function closeSearch(restoreFocus = true) {
  state.searchOpen = false;
  const overlay = document.getElementById('search-overlay');
  overlay.classList.remove('is-open');
  overlay.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('no-scroll');
  if (restoreFocus) document.getElementById('search-toggle')?.focus({ preventScroll: true });
}

function openMobileNav() {
  state.menuOpen = true;
  document.getElementById('mobile-nav').classList.add('is-open');
  document.getElementById('mobile-nav').setAttribute('aria-hidden', 'false');
  document.getElementById('menu-toggle').setAttribute('aria-expanded', 'true');
  document.body.classList.add('no-scroll');
}

function closeMobileNav(restoreFocus = true) {
  state.menuOpen = false;
  document.getElementById('mobile-nav').classList.remove('is-open');
  document.getElementById('mobile-nav').setAttribute('aria-hidden', 'true');
  document.getElementById('menu-toggle').setAttribute('aria-expanded', 'false');
  document.body.classList.remove('no-scroll');
  if (restoreFocus) document.getElementById('menu-toggle')?.focus({ preventScroll: true });
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `${type === 'success' ? icons.check : icons.close}<span>${escapeHtml(message)}</span>`;
  toastRoot.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('is-visible'));
  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 350);
  }, 4200);
}

function openModal({ title, content, onMount, wide = false }) {
  modalRoot.innerHTML = `
    <div class="modal-backdrop" data-modal-close></div>
    <div class="modal ${wide ? 'modal--wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header class="modal-head">
        <h2 id="modal-title">${escapeHtml(title)}</h2>
        <button class="icon-btn" type="button" data-modal-close aria-label="Close">${icons.close}</button>
      </header>
      <div class="modal-body">${content}</div>
    </div>
  `;
  document.body.classList.add('no-scroll');
  modalRoot.querySelectorAll('[data-modal-close]').forEach((element) => element.addEventListener('click', closeModal));
  modalRoot.querySelector('.modal')?.addEventListener('keydown', trapFocus);
  onMount?.(modalRoot.querySelector('.modal-body'));
  setTimeout(() => modalRoot.querySelector('.modal-body input, .modal-body button, .modal-body select')?.focus(), 60);
}

function closeModal() {
  modalRoot.innerHTML = '';
  document.body.classList.remove('no-scroll');
}

function trapFocus(event) {
  if (event.key !== 'Tab') return;
  const focusable = [...event.currentTarget.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.disabled);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function reviewModal(productId, productName) {
  openModal({
    title: `Review ${productName}`,
    content: `
      <p class="modal-intro">Tell us how this piece lives with you. Reviews are read by our small team and published after moderation.</p>
      <form id="review-form" class="form-stack">
        <div class="form-row form-row--two">
          <label>Your name<input name="name" required maxlength="80" autocomplete="name"></label>
          <label>Email<input type="email" name="email" required maxlength="254" autocomplete="email"></label>
        </div>
        <label>Rating
          <select name="rating" required>
            <option value="5">5 — Exceptional</option>
            <option value="4">4 — Lovely</option>
            <option value="3">3 — Good</option>
            <option value="2">2 — Not quite</option>
            <option value="1">1 — Disappointing</option>
          </select>
        </label>
        <label>Title<input name="title" maxlength="140" placeholder="A few words"></label>
        <label>Your review<textarea name="body" rows="5" required minlength="10" maxlength="3000" placeholder="Materials, scale, how it feels in the room…"></textarea></label>
        <p class="form-error" id="review-error" role="alert"></p>
        <button class="button button--dark button--full" type="submit">Submit review</button>
      </form>
    `,
    onMount: (body) => {
      const form = body.querySelector('#review-form');
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const submit = form.querySelector('button[type="submit"]');
        submit.disabled = true;
        submit.textContent = 'Sending…';
        const data = Object.fromEntries(new FormData(form).entries());
        try {
          const payload = await api('/api/store/reviews', { method: 'POST', body: { productId, ...data } });
          body.innerHTML = `<div class="modal-success">${icons.check}<h3>Thank you.</h3><p>${escapeHtml(payload.data.message)}</p><button class="button button--dark" data-modal-close>Close</button></div>`;
          body.querySelector('[data-modal-close]')?.addEventListener('click', closeModal);
        } catch (error) {
          body.querySelector('#review-error').textContent = error.message;
          submit.disabled = false;
          submit.textContent = 'Submit review';
        }
      });
    },
  });
}

async function renderCheckout() {
  setDocumentMeta('Checkout');
  if (!state.cart.length) {
    app.innerHTML = `
      <div class="empty-page">
        <span class="eyebrow">Checkout</span>
        <h1>Your basket is empty.</h1>
        <p>Add a little joy or two, then come back here.</p>
        <a class="button button--dark" href="#/shop">Explore the basket ${icons.arrow}</a>
      </div>
    `;
    return;
  }
  if (!state.customer) {
    state.postAuthHash = '#/checkout';
    renderAccountAuth({ message: 'Sign in or create an account to check out and track this order.' });
    return;
  }
  const settings = state.bootstrap.settings;
  const countryOptions = ['Qatar', 'United Arab Emirates', 'Saudi Arabia', 'Bahrain', 'Kuwait', 'Oman', 'United Kingdom', 'United States', 'Canada', 'France', 'Germany', 'Sweden', 'Australia', 'Japan', 'Singapore', 'India', 'Netherlands', 'Spain', 'Italy', 'Denmark', 'Norway', 'Ireland', 'New Zealand'];
  const customer = state.customer;
  app.innerHTML = `
    <div class="checkout-page">
      <div class="checkout-head">
        <a class="back-link" href="#/shop">${icons.arrowLeft} Continue shopping</a>
        <span class="eyebrow">Secure checkout · QAR</span>
        <h1>A few last lovely details.</h1>
        <p>Tell us where it is going and how you would like to pay. We will take care of the rest.</p>
      </div>
      <form id="checkout-form" class="checkout-layout" novalidate>
        <div class="checkout-main">
          <div class="checkout-account-strip">
            <span class="account-strip-avatar">${escapeHtml(initials(customer.name))}</span>
            <div><strong>Signed in as ${escapeHtml(customer.name)}</strong><p>${escapeHtml(customer.email)} · <a href="#/account">Manage account</a></p></div>
            ${icons.lock}
          </div>
          <section class="checkout-section">
            <div class="checkout-section-head"><span>01</span><h2>Contact</h2></div>
            <div class="form-row form-row--two">
              <label>Full name<input name="name" id="checkout-name" required autocomplete="name" value="${escapeHtml(customer.name)}"></label>
              <label>Email address<input name="email" type="email" id="checkout-email" required autocomplete="email" value="${escapeHtml(customer.email)}" readonly><small class="field-note">Your account email</small></label>
            </div>
            <div class="form-row form-row--two">
              <label>Phone <span class="optional">(optional)</span><input name="phone" type="tel" autocomplete="tel" value="${escapeHtml(customer.phone || '')}"></label>
              <label class="checkbox-label marketing-check"><input type="checkbox" name="marketing" ${customer.marketingOptIn ? 'checked' : ''}><span>Send me occasional notes from the basket</span></label>
            </div>
          </section>

          <section class="checkout-section">
            <div class="checkout-section-head"><span>02</span><h2>Shipping address</h2></div>
            <div class="form-row">
              <label>Country<select name="country" id="shipping-country" required autocomplete="country-name">
                ${countryOptions.map((country) => `<option value="${escapeHtml(country)}" ${country === 'Qatar' ? 'selected' : ''}>${escapeHtml(country)}</option>`).join('')}
              </select></label>
            </div>
            <div class="form-row">
              <label>Street address<input name="line1" required autocomplete="address-line1" placeholder="Street and number"></label>
            </div>
            <div class="form-row">
              <label>Apartment, suite, etc. <span class="optional">(optional)</span><input name="line2" autocomplete="address-line2"></label>
            </div>
            <div class="form-row form-row--three">
              <label>City<input name="city" required autocomplete="address-level2"></label>
              <label>State / region<input name="state" id="shipping-state" autocomplete="address-level1"></label>
              <label>Postal code<input name="postalCode" required autocomplete="postal-code"></label>
            </div>
            <p class="form-error" id="checkout-error" role="alert"></p>
          </section>

          <section class="checkout-section">
            <div class="checkout-section-head"><span>03</span><h2>Delivery method</h2></div>
            <div id="shipping-options" class="shipping-options"><p class="loading-line">Calculating delivery options…</p></div>
          </section>

          <section class="checkout-section">
            <div class="checkout-section-head"><span>04</span><h2>Payment</h2></div>
            <div class="payment-options" id="payment-options">
              ${settings.payment_card === '1' ? `<label class="payment-option"><input type="radio" name="paymentMethod" value="card" checked><span class="payment-copy"><strong>Card payment</strong><small>Demo checkout — no real charge</small></span><span class="payment-mark">VISA</span></label>` : ''}
              ${settings.payment_cod === '1' ? `<label class="payment-option"><input type="radio" name="paymentMethod" value="cod" ${settings.payment_card !== '1' ? 'checked' : ''}><span class="payment-copy"><strong>Cash on delivery</strong><small>Pay when your order arrives</small></span><span class="payment-mark">COD</span></label>` : ''}
              ${settings.payment_bank === '1' ? `<label class="payment-option"><input type="radio" name="paymentMethod" value="bank" ${settings.payment_card !== '1' && settings.payment_cod !== '1' ? 'checked' : ''}><span class="payment-copy"><strong>Bank transfer</strong><small>Instructions sent after ordering</small></span><span class="payment-mark">BANK</span></label>` : ''}
            </div>
            <label class="checkbox-label billing-check"><input type="checkbox" id="billing-same" checked><span>Billing address is the same as shipping</span></label>
            <div id="billing-fields" class="billing-fields" hidden>
              <div class="form-row"><label>Billing country<input name="billingCountry" autocomplete="country"></label></div>
              <div class="form-row"><label>Billing street<input name="billingLine1" autocomplete="billing address-line1"></label></div>
              <div class="form-row form-row--three">
                <label>City<input name="billingCity"></label>
                <label>State<input name="billingState"></label>
                <label>Postal code<input name="billingPostalCode"></label>
              </div>
            </div>
            <div class="demo-notice">${icons.lock}<p><strong>Demonstration store.</strong> Card details are not collected and no real payment is processed. Orders are saved in the admin portal.</p></div>
          </section>

          <section class="checkout-section">
            <div class="checkout-section-head"><span>05</span><h2>Anything else?</h2></div>
            <div class="form-row">
              <label>Order note <span class="optional">(optional)</span><textarea name="notes" rows="3" maxlength="1000" placeholder="A gift note, delivery instruction, or something we should know"></textarea></label>
            </div>
            <label class="checkbox-label terms-check"><input type="checkbox" id="terms" required><span>I agree to the <a href="#/page/shipping-returns" target="_blank">delivery &amp; returns policy</a>.</span></label>
          </section>
        </div>

        <aside class="checkout-aside">
          <div class="order-summary">
            <div class="summary-head"><h2>Your basket</h2><a href="#/shop">Edit</a></div>
            <div class="summary-items">
              ${state.cart.map((item) => `
                <div class="summary-item">
                  <div class="summary-image"><img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}"><span>${item.qty}</span></div>
                  <div><h3>${escapeHtml(item.name)}</h3><p>${money(item.priceCents)}</p></div>
                  <strong>${money(item.priceCents * item.qty)}</strong>
                </div>
              `).join('')}
            </div>

            <div class="coupon-box">
              <label for="coupon-input">Promotion code</label>
              <div><input id="coupon-input" type="text" placeholder="Enter code" autocomplete="off"><button type="button" id="apply-coupon">Apply</button></div>
              <p id="coupon-note" class="coupon-note"></p>
            </div>

            <div class="summary-totals" id="summary-totals">
              <p class="loading-line">Calculating…</p>
            </div>
            <button class="button button--dark button--full place-order" type="submit" id="place-order" disabled>
              <span>Place order</span> ${icons.arrow}
            </button>
            <p class="summary-fine">Delivery and taxes calculated at the final step. By placing your order you agree to our policies.</p>
            <div class="summary-secure">${icons.lock}<span>Secure checkout · Simulated payment</span></div>
          </div>
        </aside>
      </form>
    </div>
  `;

  const form = document.getElementById('checkout-form');
  const billingSame = document.getElementById('billing-same');
  billingSame.addEventListener('change', () => {
    document.getElementById('billing-fields').hidden = billingSame.checked;
  });

  form.querySelectorAll('input[name="paymentMethod"]').forEach((input) => {
    input.addEventListener('change', () => {
      form.querySelectorAll('.payment-option').forEach((option) => option.classList.toggle('is-selected', option.querySelector('input').checked));
    });
    input.dispatchEvent(new Event('change'));
  });

  document.getElementById('shipping-options').addEventListener('change', (event) => {
    const input = event.target.closest('input[name="shippingMethod"]');
    if (!input) return;
    state.checkout.shippingMethodId = Number(input.value);
    document.querySelectorAll('.shipping-option').forEach((option) => option.classList.toggle('is-selected', option.querySelector('input').checked));
    refreshQuote();
  });

  const debouncedQuote = debounce(() => {
    if (document.getElementById('checkout-form')) refreshQuote();
  }, 450);
  document.getElementById('shipping-country').addEventListener('change', () => {
    state.checkout.shippingMethodId = null;
    debouncedQuote();
  });
  document.getElementById('shipping-state').addEventListener('input', debouncedQuote);

  document.getElementById('apply-coupon').addEventListener('click', applyCoupon);
  document.getElementById('coupon-input').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      applyCoupon();
    }
  });

  form.addEventListener('submit', placeOrder);
  await refreshQuote();
}

function debounce(fn, delay) {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}

function shippingOptionHtml(method) {
  return `
    <label class="shipping-option ${state.checkout.shippingMethodId === method.id ? 'is-selected' : ''}">
      <input type="radio" name="shippingMethod" value="${method.id}" ${state.checkout.shippingMethodId === method.id ? 'checked' : ''} ${method.available === false ? 'disabled' : ''}>
      <span class="shipping-copy"><strong>${escapeHtml(method.name)}</strong><small>${escapeHtml(method.description)}${method.eta ? ` · ${escapeHtml(method.eta)}` : ''}</small></span>
      <span class="shipping-rate">${method.rateCents === 0 ? 'Free' : money(method.rateCents)}</span>
    </label>
  `;
}

async function refreshQuote() {
  const country = document.getElementById('shipping-country')?.value || 'Qatar';
  const stateValue = document.getElementById('shipping-state')?.value || '';
  const summary = document.getElementById('summary-totals');
  const orderButton = document.getElementById('place-order');
  if (!summary) return;
  summary.innerHTML = '<p class="loading-line">Calculating…</p>';
  if (orderButton) orderButton.disabled = true;
  try {
    const payload = await api('/api/store/quote', {
      method: 'POST',
      body: {
        items: state.cart.map((item) => ({ productId: item.productId, qty: item.qty })),
        shippingMethodId: state.checkout.shippingMethodId,
        couponCode: state.checkout.coupon,
        country,
        state: stateValue,
      },
    });
    state.checkout.quote = payload.data;
    if (!state.checkout.shippingMethodId) state.checkout.shippingMethodId = payload.data.shippingMethod.id;
    const methods = payload.data.shippingMethods || [];
    const options = document.getElementById('shipping-options');
    if (options) options.innerHTML = methods.map(shippingOptionHtml).join('');
    document.querySelectorAll('.shipping-option').forEach((option) => {
      option.classList.toggle('is-selected', option.querySelector('input')?.checked);
    });
    renderSummary();
    if (orderButton) orderButton.disabled = false;
    const note = document.getElementById('coupon-note');
    if (note) {
      if (payload.data.coupon) {
        note.textContent = `${payload.data.coupon.description || 'Promotion applied'} — ${payload.data.coupon.freeShipping ? 'free shipping' : `${money(payload.data.discountCents)} off`}`;
        note.className = 'coupon-note is-success';
      } else if (!state.checkout.coupon) {
        note.textContent = '';
        note.className = 'coupon-note';
      }
    }
  } catch (error) {
    summary.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`;
    const note = document.getElementById('coupon-note');
    if (note && state.checkout.coupon) {
      note.textContent = error.message;
      note.className = 'coupon-note is-error';
    }
    if (orderButton) orderButton.disabled = false;
  }
}

function renderSummary() {
  const quote = state.checkout.quote;
  const container = document.getElementById('summary-totals');
  if (!container || !quote) return;
  container.innerHTML = `
    <div><span>Subtotal</span><span>${money(quote.subtotalCents)}</span></div>
    ${quote.discountCents > 0 ? `<div class="discount-line"><span>Discount ${quote.coupon ? `(${escapeHtml(quote.coupon.code)})` : ''}</span><span>−${money(quote.discountCents)}</span></div>` : ''}
    <div><span>Delivery</span><span>${quote.shippingCents === 0 ? 'Complimentary' : money(quote.shippingCents)}</span></div>
    ${quote.taxCents > 0 ? `<div><span>Tax${quote.taxRate ? ` (${(quote.taxRate.rateBps / 100).toFixed(2)}%)` : ''}</span><span>${money(quote.taxCents)}</span></div>` : ''}
    <div class="total-line"><span>Total</span><strong>${money(quote.totalCents)}</strong></div>
  `;
}

async function applyCoupon() {
  const input = document.getElementById('coupon-input');
  const note = document.getElementById('coupon-note');
  const button = document.getElementById('apply-coupon');
  const code = input.value.trim();
  if (!code) {
    state.checkout.coupon = '';
    await refreshQuote();
    return;
  }
  button.disabled = true;
  button.textContent = '…';
  state.checkout.coupon = code.toUpperCase();
  await refreshQuote();
  button.disabled = false;
  button.textContent = 'Apply';
  if (note?.classList.contains('is-error')) {
    const message = note.textContent;
    state.checkout.coupon = '';
    await refreshQuote();
    note.textContent = message;
    note.className = 'coupon-note is-error';
  }
}

function collectCheckoutForm(form) {
  const data = Object.fromEntries(new FormData(form).entries());
  return data;
}

async function placeOrder(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const errorBox = document.getElementById('checkout-error');
  errorBox.textContent = '';
  if (!form.reportValidity()) return;
  if (!document.getElementById('terms').checked) {
    errorBox.textContent = 'Please agree to the shipping and returns policy before placing your order.';
    document.getElementById('terms').focus();
    return;
  }
  if (!state.checkout.shippingMethodId) {
    errorBox.textContent = 'Please choose a delivery method.';
    return;
  }
  const data = collectCheckoutForm(form);
  const button = document.getElementById('place-order');
  const original = button.innerHTML;
  button.disabled = true;
  button.innerHTML = '<span>Placing your order…</span>';
  try {
    const payload = await api('/api/store/checkout', {
      method: 'POST',
      body: {
        customer: { name: data.name, email: data.email, phone: data.phone },
        shippingAddress: {
          name: data.name, line1: data.line1, line2: data.line2, city: data.city,
          state: data.state, postalCode: data.postalCode, country: data.country, phone: data.phone,
        },
        billingSame: document.getElementById('billing-same').checked,
        billingAddress: {
          name: data.name, line1: data.billingLine1, line2: '', city: data.billingCity,
          state: data.billingState, postalCode: data.billingPostalCode, country: data.billingCountry, phone: data.phone,
        },
        items: state.cart.map((item) => ({ productId: item.productId, qty: item.qty })),
        shippingMethodId: state.checkout.shippingMethodId,
        couponCode: state.checkout.coupon,
        paymentMethod: data.paymentMethod || 'card',
        notes: data.notes,
        marketingOptIn: Boolean(data.marketing),
      },
    });
    const order = payload.data.order;
    sessionStorage.setItem('bb_just_placed', order.number);
    state.cart = [];
    saveCart();
    location.hash = `#/order/${encodeURIComponent(order.number)}`;
  } catch (error) {
    if (error.status === 401) {
      state.customer = null;
      state.customerCsrf = null;
      applyCustomerChrome();
      state.postAuthHash = '#/checkout';
      renderAccountAuth({ message: 'Your session expired. Sign in to place your order.' });
      return;
    }
    errorBox.textContent = error.message;
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    button.disabled = false;
    button.innerHTML = original;
  }
}

async function renderOrder(route) {
  setDocumentMeta(`Order ${route.number}`);
  if (!state.customer) {
    state.postAuthHash = `#/order/${encodeURIComponent(route.number)}`;
    renderAccountAuth({ message: `Sign in to view order ${route.number}.` });
    return;
  }
  let payload;
  try {
    payload = await customerApi(`/api/store/account/orders/${encodeURIComponent(route.number)}`);
  } catch (error) {
    if (error.status === 401) {
      state.customer = null;
      state.customerCsrf = null;
      applyCustomerChrome();
      state.postAuthHash = `#/order/${encodeURIComponent(route.number)}`;
      renderAccountAuth({ message: 'Your session expired. Sign in to view this order.' });
      return;
    }
    throw error;
  }
  const order = payload.data;
  const justPlaced = sessionStorage.getItem('bb_just_placed') === order.number;
  if (justPlaced) sessionStorage.removeItem('bb_just_placed');
  const steps = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
  const currentIndex = order.status === 'cancelled' || order.status === 'refunded' ? -1 : steps.indexOf(order.status);
  const statusLabel = order.status === 'pending' ? 'Order received' : order.status.charAt(0).toUpperCase() + order.status.slice(1);
  app.innerHTML = `
    <div class="order-page">
      ${justPlaced ? `
        <div class="order-success">
          <span class="success-mark">${icons.check}</span>
          <span class="eyebrow">Order ${escapeHtml(order.number)}</span>
          <h1>Thank you. It's yours.</h1>
          <p>A confirmation has been prepared for <strong>${escapeHtml(order.email)}</strong>. We'll be in touch when your little things are wrapped and on their way.</p>
        </div>
      ` : `
        <div class="order-success order-success--compact">
          <span class="eyebrow">Order ${escapeHtml(order.number)}</span>
          <h1>${escapeHtml(statusLabel)}</h1>
          <p>Placed ${formatDate(order.placedAt, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
        </div>
      `}

      <div class="order-layout">
        <div class="order-main">
          <div class="order-account-back"><a class="back-link" href="#/account">${icons.arrowLeft} Back to your account</a><span class="order-live"><i></i> Live order record</span></div>
          ${order.status === 'cancelled' || order.status === 'refunded' ? `
            <div class="order-status-note">${icons.return}<div><strong>${order.status === 'cancelled' ? 'This order was cancelled.' : 'This order was refunded.'}</strong><p>If you have any questions, contact us at ${escapeHtml(state.bootstrap.settings.support_email)}.</p></div></div>
          ` : `
            <div class="order-progress">
              ${steps.map((step, index) => `
                <div class="order-step ${index <= currentIndex ? 'is-complete' : ''}">
                  <span>${index < currentIndex ? icons.check : String(index + 1).padStart(2, '0')}</span>
                  <p>${step === 'pending' ? 'Received' : step.charAt(0).toUpperCase() + step.slice(1)}</p>
                </div>
              `).join('')}
            </div>
          `}

          ${state.bootstrap.settings.order_timeline_enabled === '0' ? '' : `
          <section class="order-card">
            <div class="order-card-head"><h2>Order timeline</h2><button type="button" class="link-button" id="refresh-order-status">Refresh status ${icons.refresh}</button></div>
            <div class="order-timeline" id="order-timeline">
              ${(order.timeline || []).length ? order.timeline.map((event) => `
                <div class="timeline-event">
                  <span class="timeline-dot"></span>
                  <div><strong>${escapeHtml(event.message)}</strong><small>${escapeHtml(formatDate(event.createdAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</small></div>
                </div>
              `).join('') : '<p class="muted">Your order timeline will appear here as it moves.</p>'}
            </div>
          </section>`}

          <section class="order-card">
            <div class="order-card-head"><h2>Your little things</h2><span>${order.itemCount} ${order.itemCount === 1 ? 'item' : 'items'}</span></div>
            <div class="order-items">
              ${order.items.map((item) => `
                <div class="order-item">
                  <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}">
                  <div><h3>${escapeHtml(item.name)}</h3><p>Qty ${item.qty} · ${money(item.unitPriceCents)} each</p></div>
                  <strong>${money(item.totalCents)}</strong>
                </div>
              `).join('')}
            </div>
            <div class="order-totals">
              <div><span>Subtotal</span><span>${money(order.subtotalCents)}</span></div>
              ${order.discountCents ? `<div><span>Discount ${order.couponCode ? `(${escapeHtml(order.couponCode)})` : ''}</span><span>−${money(order.discountCents)}</span></div>` : ''}
              <div><span>Delivery</span><span>${order.shippingCents === 0 ? 'Complimentary' : money(order.shippingCents)}</span></div>
              ${order.taxCents > 0 ? `<div><span>Tax</span><span>${money(order.taxCents)}</span></div>` : ''}
              ${order.refundedCents ? `<div><span>Refunded</span><span>−${money(order.refundedCents)}</span></div>` : ''}
              <div class="total-line"><span>Total</span><strong>${money(order.totalCents)}</strong></div>
            </div>
          </section>

          <section class="order-card order-help">
            <h2>Need anything?</h2>
            <p>Questions about your order, delivery, or a piece once it arrives? We're a small team and we read every message.</p>
            <a class="text-link" href="#/contact">Contact us ${icons.arrow}</a>
          </section>
        </div>

        <aside class="order-aside">
          <section class="order-card">
            <h2>Delivery</h2>
            <p class="order-label">${escapeHtml(order.shippingMethod)}</p>
            <address>${escapeHtml(order.shippingAddress.name)}<br>${escapeHtml(order.shippingAddress.line1)}${order.shippingAddress.line2 ? `<br>${escapeHtml(order.shippingAddress.line2)}` : ''}<br>${escapeHtml(order.shippingAddress.city)}${order.shippingAddress.state ? `, ${escapeHtml(order.shippingAddress.state)}` : ''} ${escapeHtml(order.shippingAddress.postalCode)}<br>${escapeHtml(order.shippingAddress.country)}</address>
            ${order.trackingNumber ? `<div class="tracking-box"><span>Tracking</span><strong>${escapeHtml(order.carrier)} · ${escapeHtml(order.trackingNumber)}</strong>${order.trackingUrl ? `<a class="text-link" href="${escapeHtml(order.trackingUrl)}" target="_blank" rel="noopener">Track package ${icons.arrow}</a>` : ''}</div>` : ''}
          </section>
          <section class="order-card">
            <h2>Payment</h2>
            <p class="order-label">${order.paymentMethod === 'cod' ? 'Cash on delivery' : order.paymentMethod === 'bank' ? 'Bank transfer' : 'Card (demo)'}</p>
            <p class="status-pill status-${escapeHtml(order.paymentStatus)}">${escapeHtml(order.paymentStatus.replaceAll('_', ' '))}</p>
            <p class="order-small">Order ${escapeHtml(order.number)} · ${formatDate(order.placedAt)}</p>
          </section>
          <a class="button button--outline button--full" href="#/shop">Keep browsing</a>
        </aside>
      </div>
    </div>
  `;
  document.getElementById('refresh-order-status')?.addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const latest = await customerApi(`/api/store/account/orders/${encodeURIComponent(route.number)}/refresh`, { method: 'POST' });
      showToast(`Status checked: ${latest.data.status}.`);
      await renderOrder(route);
    } catch (error) {
      showToast(error.message, 'error');
      button.disabled = false;
    }
  });
}

function setCustomerPayload(payload) {
  state.customer = payload.customer;
  state.customerCsrf = payload.csrfToken;
  state.customerUnread = payload.unreadNotifications || 0;
  state.customerPreferences = payload.preferences || null;
  applyCustomerChrome();
}

async function goAfterAuth() {
  const destination = state.postAuthHash || '#/account';
  state.postAuthHash = null;
  if (location.hash === destination) await renderRoute();
  else location.hash = destination;
}

function setAuth(mode, patch = {}) {
  state.auth = { ...state.auth, mode, ...patch };
  renderAccountAuth();
}

function renderAccountAuth({ message = '' } = {}) {
  setDocumentMeta(state.auth.mode === 'signup' ? 'Create your account' : 'Sign in');
  const mode = state.auth.mode;
  const auth = state.auth;
  const notice = message || auth.notice;
  const preview = auth.preview;
  const switchLinks = {
    login: `<p class="auth-switch">New to Broad Basket? <button type="button" class="link-button" data-auth-mode="signup">Create an account</button></p>`,
    signup: `<p class="auth-switch">Already have an account? <button type="button" class="link-button" data-auth-mode="login">Sign in</button></p>`,
  };
  let form = '';
  if (mode === 'login') {
    form = `
      <form id="auth-form" class="auth-form">
        <label>Email address<input name="email" type="email" required autocomplete="email" value="${escapeHtml(auth.email)}"></label>
        <label>Password<input name="password" type="password" required autocomplete="current-password"></label>
        <div class="auth-form-row"><label class="checkbox-label"><input type="checkbox" name="remember" checked><span>Keep me signed in</span></label><button type="button" class="link-button" data-auth-mode="forgot">Forgot password?</button></div>
        <p class="form-error" id="auth-error" role="alert"></p>
        <button class="button button--dark button--full" type="submit">Sign in ${icons.arrow}</button>
        ${GOOGLE_BUTTON}
        ${switchLinks.login}
      </form>`;
  } else if (mode === 'signup') {
    form = `
      <form id="auth-form" class="auth-form">
        <label>Full name<input name="name" required autocomplete="name" maxlength="120"></label>
        <label>Email address<input name="email" type="email" required autocomplete="email" value="${escapeHtml(auth.email)}"></label>
        <label>Password<input name="password" type="password" required autocomplete="new-password" minlength="8"><small class="field-note">At least 8 characters with a number and a letter.</small></label>
        <label class="checkbox-label"><input type="checkbox" name="marketing"><span>Send me occasional notes and offers from the basket</span></label>
        <p class="form-error" id="auth-error" role="alert"></p>
        <button class="button button--dark button--full" type="submit">Create my account ${icons.arrow}</button>
        ${GOOGLE_BUTTON}
        ${switchLinks.signup}
      </form>`;
  } else if (mode === 'verify') {
    form = `
      <form id="auth-form" class="auth-form">
        <div class="auth-icon">${icons.mail}</div>
        <p class="auth-lede">We sent a six-digit code to <strong>${escapeHtml(auth.email)}</strong>. Enter it below to verify your email and open your account.</p>
        <label>Verification code<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code" value="${escapeHtml(auth.code || '')}" class="code-input"></label>
        ${preview ? `<div class="demo-code"><span>Demo inbox</span><strong>${escapeHtml(preview)}</strong><small>No email provider is configured, so the code is shown here for local testing.</small></div>` : ''}
        <p class="form-error" id="auth-error" role="alert"></p>
        <button class="button button--dark button--full" type="submit">Verify email ${icons.arrow}</button>
        <div class="auth-form-row"><button type="button" class="link-button" id="resend-verification">Resend code</button><button type="button" class="link-button" data-auth-mode="login">Use another email</button></div>
      </form>`;
  } else if (mode === 'forgot') {
    form = `
      <form id="auth-form" class="auth-form">
        <p class="auth-lede">Enter the email on your account and we'll send a reset code. For privacy, we show the same message whether or not an account exists.</p>
        <label>Email address<input name="email" type="email" required autocomplete="email" value="${escapeHtml(auth.email)}"></label>
        <p class="form-error" id="auth-error" role="alert"></p>
        <button class="button button--dark button--full" type="submit">Send reset code ${icons.arrow}</button>
        <p class="auth-switch"><button type="button" class="link-button" data-auth-mode="login">Back to sign in</button></p>
      </form>`;
  } else if (mode === 'reset') {
    form = `
      <form id="auth-form" class="auth-form">
        <div class="auth-icon">${icons.lock || icons.check}</div>
        <p class="auth-lede">Choose a new password for <strong>${escapeHtml(auth.email)}</strong>.</p>
        <label>Reset code<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required class="code-input" value="${escapeHtml(auth.code || '')}"></label>
        ${preview ? `<div class="demo-code"><span>Demo inbox</span><strong>${escapeHtml(preview)}</strong><small>No email provider is configured, so the code is shown here for local testing.</small></div>` : ''}
        <label>New password<input name="password" type="password" required autocomplete="new-password" minlength="8"></label>
        <p class="form-error" id="auth-error" role="alert"></p>
        <button class="button button--dark button--full" type="submit">Reset password ${icons.arrow}</button>
        <p class="auth-switch"><button type="button" class="link-button" data-auth-mode="login">Back to sign in</button></p>
      </form>`;
  }
  app.innerHTML = `
    <div class="account-auth-page">
      <section class="auth-story">
        <span class="eyebrow">Your Broad Basket</span>
        <h1>A little place<br>for <em>your</em> things.</h1>
        <p>Keep every order, tracking update, and thoughtful note in one place. Sign in with the email you use at checkout.</p>
        <ul class="auth-benefits">
          <li>${icons.check}<span>Follow every order from Doha to your door</span></li>
          <li>${icons.check}<span>Choose exactly which updates reach you</span></li>
          <li>${icons.check}<span>Checkout faster with saved details</span></li>
        </ul>
        <div class="auth-demo-note">
          <span class="eyebrow">Demo customer</span>
          <p><strong>mariam.alkuwari@example.com</strong><br>Password: <strong>Customer2026!</strong></p>
        </div>
      </section>
      <section class="auth-card">
        <div class="auth-card-head">
          <span class="eyebrow">${mode === 'signup' ? 'Create an account' : mode === 'verify' ? 'Verify your email' : mode === 'forgot' ? 'Password help' : mode === 'reset' ? 'New password' : 'Welcome back'}</span>
          <h2>${mode === 'signup' ? 'Join the basket.' : mode === 'verify' ? 'One quick check.' : mode === 'forgot' ? 'Let’s get you back in.' : mode === 'reset' ? 'Choose a fresh password.' : 'Sign in to your account.'}</h2>
          ${notice ? `<p class="auth-notice">${escapeHtml(notice)}</p>` : ''}
        </div>
        ${form}
        <p class="auth-fine">Protected by secure, HttpOnly sessions and email verification. Read our <a href="#/page/privacy">privacy note</a>.</p>
      </section>
    </div>
  `;
  document.querySelectorAll('[data-auth-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.authMode;
      setAuth(next, { notice: '', preview: next === 'verify' || next === 'reset' ? auth.preview : null });
    });
  });
  document.getElementById('google-signin')?.addEventListener('click', (event) => startGoogleSignIn(event.currentTarget));
  document.getElementById('resend-verification')?.addEventListener('click', async () => {
    try {
      const payload = await api('/api/store/auth/resend-verification', { method: 'POST', body: { email: auth.email } });
      state.auth.preview = payload.data.verificationPreview;
      state.auth.notice = payload.data.message;
      renderAccountAuth();
    } catch (error) {
      document.getElementById('auth-error').textContent = error.message;
    }
  });
  const formEl = document.getElementById('auth-form');
  formEl?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(formEl).entries());
    const error = document.getElementById('auth-error');
    const button = formEl.querySelector('button[type="submit"]');
    error.textContent = '';
    button.disabled = true;
    const original = button.innerHTML;
    button.innerHTML = '<span>Just a moment…</span>';
    try {
      if (mode === 'login') {
        const payload = await api('/api/store/auth/login', { method: 'POST', body: { email: data.email, password: data.password } });
        setCustomerPayload(payload.data);
        await goAfterAuth();
      } else if (mode === 'signup') {
        const payload = await api('/api/store/auth/signup', { method: 'POST', body: { name: data.name, email: data.email, password: data.password, marketingOptIn: Boolean(data.marketing) } });
        state.auth = { mode: 'verify', email: payload.data.email, preview: payload.data.verificationPreview, notice: payload.data.message, code: '' };
        renderAccountAuth();
      } else if (mode === 'verify') {
        const payload = await api('/api/store/auth/verify-email', { method: 'POST', body: { email: auth.email, code: data.code } });
        setCustomerPayload(payload.data);
        await goAfterAuth();
      } else if (mode === 'forgot') {
        const payload = await api('/api/store/auth/forgot-password', { method: 'POST', body: { email: data.email } });
        state.auth = { mode: 'reset', email: data.email, preview: payload.data.resetPreview, notice: payload.data.message, code: '' };
        renderAccountAuth();
      } else if (mode === 'reset') {
        await api('/api/store/auth/reset-password', { method: 'POST', body: { email: auth.email, code: data.code, password: data.password } });
        state.auth = { mode: 'login', email: auth.email, preview: null, notice: 'Password reset. Sign in with your new password.', code: '' };
        renderAccountAuth();
      }
    } catch (err) {
      if (err.status === 403 && err.payload?.error?.details?.verificationRequired) {
        state.auth = { mode: 'verify', email: err.payload.error.details.email || data.email, preview: null, notice: 'Verify your email to continue.', code: '' };
        renderAccountAuth();
        return;
      }
      error.textContent = err.message;
      button.disabled = false;
      button.innerHTML = original;
    }
  });
}

async function loadAccountData() {
  const payload = await customerApi('/api/store/account');
  state.account = payload.data;
  state.customer = payload.data.customer;
  state.customerCsrf = payload.data.csrfToken;
  state.customerUnread = payload.data.unreadNotifications;
  state.customerPreferences = payload.data.preferences;
  applyCustomerChrome();
  return payload.data;
}

async function renderAccount(route) {
  if (!state.customer) {
    setDocumentMeta('Account');
    renderAccountAuth({ message: state.auth.notice });
    return;
  }
  let account;
  try {
    account = await loadAccountData();
  } catch (error) {
    if (error.status === 401) {
      state.customer = null;
      applyCustomerChrome();
      renderAccountAuth({ message: 'Please sign in again.' });
      return;
    }
    throw error;
  }
  setDocumentMeta('Your account');
  const tab = ['orders', 'notifications', 'profile'].includes(route.query.tab) ? route.query.tab : 'orders';
  const orders = account.orders;
  const notifications = account.notifications;
  const unread = account.unreadNotifications;
  const tabs = [
    { key: 'orders', label: 'Orders', count: orders.length },
    { key: 'notifications', label: 'Notifications', count: unread },
    { key: 'profile', label: 'Profile & preferences', count: null },
  ];
  const orderHtml = orders.length ? orders.map((order) => {
    const status = order.status === 'pending' ? 'Order received' : order.status.charAt(0).toUpperCase() + order.status.slice(1);
    return `
      <a class="account-order-card" href="#/order/${encodeURIComponent(order.number)}">
        <div class="account-order-top">
          <div><span class="order-number">${escapeHtml(order.number)}</span><small>${formatDate(order.placedAt, { month: 'short', day: 'numeric', year: 'numeric' })}</small></div>
          <span class="status-pill status-${escapeHtml(order.status)}">${escapeHtml(status)}</span>
        </div>
        <div class="account-order-meta">
          <span>${order.itemCount} ${order.itemCount === 1 ? 'piece' : 'pieces'} · ${money(order.totalCents)}</span>
          ${order.trackingNumber ? `<span>Tracking ${escapeHtml(order.trackingNumber)}</span>` : '<span>Tracking will appear here</span>'}
          <span class="account-order-link">View order ${icons.arrow}</span>
        </div>
      </a>
    `;
  }).join('') : `<div class="account-empty">${icons.gift}<h3>No orders yet.</h3><p>When you find something lovely, it will live here with every update.</p><a class="button button--dark" href="#/shop">Explore the basket ${icons.arrow}</a></div>`;

  const notificationHtml = notifications.length ? notifications.map((item) => `
    <article class="account-notification ${item.isRead ? '' : 'is-unread'}">
      <span class="account-notification-icon">${icons.bell}</span>
      <div><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.body)}</p><small>${escapeHtml(formatDate(item.createdAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</small></div>
      <div class="account-notification-actions">
        ${item.link ? `<a class="link-button" href="${escapeHtml(item.link)}">Open</a>` : ''}
        ${item.isRead ? '' : `<button type="button" class="link-button" data-account-read="${item.id}">Mark read</button>`}
      </div>
    </article>
  `).join('') : `<div class="account-empty">${icons.bell}<h3>No notifications yet.</h3><p>Order confirmations, delivery updates, and little notes will appear here.</p></div>`;

  app.innerHTML = `
    <div class="account-page">
      <header class="account-hero">
        <div class="account-avatar">${escapeHtml(initials(account.customer.name))}</div>
        <div class="account-hero-copy">
          <span class="eyebrow">Your account · Doha</span>
          <h1>Hello, ${escapeHtml(account.customer.name.split(' ')[0])}.</h1>
          <p>${escapeHtml(account.customer.email)} · Email verified</p>
        </div>
        <button type="button" class="button button--ghost" id="account-signout">Sign out</button>
      </header>
      <div class="account-stats">
        <div><span>Orders</span><strong>${account.stats.orders}</strong></div>
        <div><span>Lifetime spend</span><strong>${money(account.stats.spentCents)}</strong></div>
        <div><span>Member since</span><strong>${formatDate(account.customer.createdAt, { month: 'short', year: 'numeric' })}</strong></div>
        <div><span>Unread updates</span><strong>${unread}</strong></div>
      </div>
      <div class="account-layout">
        <aside class="account-nav">
          ${tabs.map((item) => `<a href="#/account?tab=${item.key}" class="${tab === item.key ? 'is-active' : ''}">${item.label}${item.count ? `<span>${item.count}</span>` : ''}</a>`).join('')}
          <a href="#/shop">Continue shopping</a>
        </aside>
        <section class="account-panel">
          ${tab === 'orders' ? `
            <div class="account-panel-head"><div><span class="eyebrow">Order history</span><h2>Your orders</h2><p>Every little thing, from confirmation to your door.</p></div><a class="button button--ghost" href="#/shop">Shop again</a></div>
            <div class="account-orders">${orderHtml}</div>
          ` : tab === 'notifications' ? `
            <div class="account-panel-head"><div><span class="eyebrow">Updates</span><h2>Notifications</h2><p>Order progress, delivery notes, and the occasional treat.</p></div>${unread ? '<button type="button" class="button button--ghost" id="account-read-all">Mark all read</button>' : ''}</div>
            <div class="account-notifications">${notificationHtml}</div>
            <a class="account-pref-link" href="#/account?tab=profile">Manage notification preferences ${icons.arrow}</a>
          ` : `
            <div class="account-panel-head"><div><span class="eyebrow">Your details</span><h2>Profile & preferences</h2><p>Keep your details current and choose how we keep in touch.</p></div></div>
            <form class="account-card account-form" id="account-profile-form">
              <div class="form-section-head"><h3>Profile</h3><p>Your name and contact details.</p></div>
              <div class="form-row form-row--two">
                <label>Full name<input name="name" required value="${escapeHtml(account.customer.name)}"></label>
                <label>Email address<input value="${escapeHtml(account.customer.email)}" readonly></label>
              </div>
              <div class="form-row"><label>Phone<input name="phone" type="tel" value="${escapeHtml(account.customer.phone || '')}"></label></div>
              <label class="checkbox-label"><input type="checkbox" name="marketing" ${account.customer.marketingOptIn ? 'checked' : ''}><span>Send me occasional notes and offers</span></label>
              <button class="button button--dark" type="submit">Save profile</button>
            </form>
            <form class="account-card account-form" id="account-preferences-form">
              <div class="form-section-head"><h3>Notifications</h3><p>Choose which updates you receive in your account and by email.</p></div>
              <div class="account-switches">
                <label class="switch-row"><span><strong>Order updates</strong><small>Confirmation, processing, cancellations, and refunds</small></span><input type="checkbox" name="orderUpdates" ${account.preferences.orderUpdates ? 'checked' : ''}></label>
                <label class="switch-row"><span><strong>Delivery updates</strong><small>Dispatch, tracking, and delivery</small></span><input type="checkbox" name="deliveryUpdates" ${account.preferences.deliveryUpdates ? 'checked' : ''}></label>
                <label class="switch-row"><span><strong>Offers and little notes</strong><small>New arrivals and occasional treats</small></span><input type="checkbox" name="offers" ${account.preferences.offers ? 'checked' : ''}></label>
                <label class="switch-row"><span><strong>In-app notifications</strong><small>Show updates inside your Broad Basket account</small></span><input type="checkbox" name="inApp" ${account.preferences.inApp ? 'checked' : ''}></label>
                <label class="switch-row"><span><strong>Email notifications</strong><small>Send to ${escapeHtml(account.customer.email)}</small></span><input type="checkbox" name="emailUpdates" ${account.preferences.emailUpdates ? 'checked' : ''}></label>
              </div>
              <button class="button button--dark" type="submit">Save notification preferences</button>
            </form>
            <form class="account-card account-form" id="account-password-form">
              <div class="form-section-head"><h3>Password & security</h3><p>Changing your password signs out other devices.</p></div>
              <div class="form-row form-row--three">
                <label>Current password<input name="currentPassword" type="password" required autocomplete="current-password"></label>
                <label>New password<input name="newPassword" type="password" required autocomplete="new-password" minlength="8"></label>
                <label>Confirm password<input name="confirmPassword" type="password" required autocomplete="new-password" minlength="8"></label>
              </div>
              <p class="form-error" id="account-password-error" role="alert"></p>
              <div class="account-security-actions"><button class="button button--dark" type="submit">Update password</button><button class="button button--ghost" type="button" id="revoke-other-sessions">Sign out other devices</button></div>
            </form>
            <div class="account-card account-form">
              <div class="form-section-head"><h3>Your data</h3><p>Download a copy of your account data, or permanently close your account. Order records are retained in anonymised form for accounting.</p></div>
              <div class="account-security-actions"><button class="button button--ghost" type="button" id="export-account-data">Download my data</button><button class="button button--ghost account-danger" type="button" id="delete-account">Delete my account</button></div>
            </div>
          `}
        </section>
      </div>
    </div>
  `;
  document.getElementById('account-signout').addEventListener('click', async () => {
    try {
      await customerApi('/api/store/auth/logout', { method: 'POST' });
    } finally {
      state.customer = null;
      state.customerCsrf = null;
      state.customerUnread = 0;
      state.account = null;
      state.auth = { mode: 'login', email: '', preview: null, notice: 'You have been signed out.', code: '' };
      applyCustomerChrome();
      renderAccountAuth();
    }
  });
  document.getElementById('account-read-all')?.addEventListener('click', async () => {
    await customerApi('/api/store/account/notifications/read', { method: 'POST', body: { all: true } });
    await loadAccountData();
    renderAccount({ query: { tab: 'notifications' } });
  });
  document.querySelectorAll('[data-account-read]').forEach((button) => {
    button.addEventListener('click', async () => {
      await customerApi('/api/store/account/notifications/read', { method: 'POST', body: { id: Number(button.dataset.accountRead) } });
      await loadAccountData();
      renderAccount({ query: { tab: 'notifications' } });
    });
  });
  document.getElementById('account-profile-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      await customerApi('/api/store/account', { method: 'PATCH', body: { name: data.name, phone: data.phone, marketingOptIn: Boolean(data.marketing) } });
      await loadAccountData();
      showToast('Profile updated.');
      renderAccount({ query: { tab: 'profile' } });
    } catch (error) { showToast(error.message, 'error'); }
  });
  document.getElementById('account-preferences-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await customerApi('/api/store/account/notifications', {
        method: 'PATCH',
        body: {
          orderUpdates: data.has('orderUpdates'), deliveryUpdates: data.has('deliveryUpdates'),
          offers: data.has('offers'), inApp: data.has('inApp'), emailUpdates: data.has('emailUpdates'),
        },
      });
      await loadAccountData();
      showToast('Notification preferences saved.');
      renderAccount({ query: { tab: 'profile' } });
    } catch (error) { showToast(error.message, 'error'); }
  });
  document.getElementById('account-password-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    const errorBox = document.getElementById('account-password-error');
    errorBox.textContent = '';
    if (data.newPassword !== data.confirmPassword) {
      errorBox.textContent = 'The new passwords do not match.';
      return;
    }
    try {
      await customerApi('/api/store/account/password', { method: 'POST', body: { currentPassword: data.currentPassword, newPassword: data.newPassword } });
      form.reset();
      showToast('Password updated. Other devices signed out.');
    } catch (error) { errorBox.textContent = error.message; }
  });
  document.getElementById('revoke-other-sessions')?.addEventListener('click', async () => {
    try {
      const payload = await customerApi('/api/store/account/sessions/revoke-others', { method: 'POST' });
      showToast(`${payload.data.revoked} other session(s) signed out.`);
    } catch (error) { showToast(error.message, 'error'); }
  });
  document.getElementById('export-account-data')?.addEventListener('click', async () => {
    try {
      const payload = await customerApi('/api/store/account/export');
      const blob = new Blob([JSON.stringify(payload.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'broad-basket-account-data.json';
      link.click();
      URL.revokeObjectURL(url);
      showToast('Your data download is ready.');
    } catch (error) { showToast(error.message, 'error'); }
  });
  document.getElementById('delete-account')?.addEventListener('click', () => {
    openModal({
      title: 'Delete your account?',
      content: `
        <p class="auth-lede">This removes your profile, addresses, preferences, and notifications. Orders will be anonymised and retained for accounting. This cannot be undone.</p>
        <form id="delete-account-form" class="auth-form">
          <label>Confirm your password<input name="password" type="password" required autocomplete="current-password"></label>
          <p class="form-error" id="delete-account-error" role="alert"></p>
          <div class="account-security-actions"><button type="button" class="button button--ghost" data-modal-close>Keep my account</button><button type="submit" class="button button--dark account-danger">Delete permanently</button></div>
        </form>
      `,
      onMount: (body) => {
        body.querySelector('#delete-account-form').addEventListener('submit', async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = Object.fromEntries(new FormData(form).entries());
          const error = body.querySelector('#delete-account-error');
          error.textContent = '';
          try {
            await customerApi('/api/store/account/delete', { method: 'POST', body: { password: data.password } });
            closeModal();
            state.customer = null;
            state.customerCsrf = null;
            state.customerUnread = 0;
            applyCustomerChrome();
            state.auth = { mode: 'login', email: '', preview: null, notice: 'Your account has been deleted.', code: '' };
            renderAccountAuth();
          } catch (err) { error.textContent = err.message; }
        });
      },
    });
  });
}

async function renderPage(route) {
  const payload = await api(`/api/store/pages/${encodeURIComponent(route.slug)}`);
  const page = payload.data;
  setDocumentMeta(page.title, page.seoDescription);
  app.innerHTML = `
    <div class="content-page">
      <header class="content-hero">
        <span class="eyebrow">Broad Basket · Doha</span>
        <h1>${escapeHtml(page.title)}</h1>
        <p>Updated ${formatDate(page.updatedAt, { month: 'long', year: 'numeric' })}</p>
      </header>
      <div class="content-layout">
        <aside class="content-aside">
          <span class="eyebrow">More to read</span>
          ${(state.bootstrap.pages || []).map((item) => `<a class="${item.slug === page.slug ? 'is-active' : ''}" href="#/page/${encodeURIComponent(item.slug)}">${escapeHtml(item.title)}</a>`).join('')}
          <a href="#/contact">Contact us</a>
        </aside>
        <article class="prose">${page.content}</article>
      </div>
    </div>
  `;
}

function renderContact() {
  setDocumentMeta('Contact');
  const settings = state.bootstrap.settings;
  app.innerHTML = `
    <div class="contact-page">
      <div class="contact-copy">
        <span class="eyebrow">Contact</span>
        <h1>Come say hello.</h1>
        <p>Questions about a piece, an order, or a gift? Send a note. A real person on our small team will reply within two business days.</p>
        <div class="contact-details">
          <div>${icons.mail}<div><span>Email</span><a href="mailto:${escapeHtml(settings.support_email)}">${escapeHtml(settings.support_email)}</a></div></div>
          <div>${icons.pin}<div><span>Studio</span><p>${escapeHtml(settings.store_address)}</p></div></div>
          <div>${icons.spark}<div><span>Hours</span><p>Tuesday–Saturday, 11am–5pm</p></div></div>
        </div>
      </div>
      <form class="contact-form" id="contact-form">
        <div class="form-row form-row--two">
          <label>Your name<input name="name" required maxlength="120" autocomplete="name"></label>
          <label>Email<input name="email" type="email" required maxlength="254" autocomplete="email"></label>
        </div>
        <label>Subject<input name="subject" required maxlength="180" placeholder="What can we help with?"></label>
        <label>Message<textarea name="message" rows="7" required minlength="10" maxlength="4000" placeholder="Tell us a little more…"></textarea></label>
        <p class="form-error" id="contact-error" role="alert"></p>
        <button class="button button--dark" type="submit">Send message ${icons.arrow}</button>
      </form>
    </div>
  `;
  document.getElementById('contact-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    const error = document.getElementById('contact-error');
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = 'Sending…';
    try {
      const payload = await api('/api/store/contact', { method: 'POST', body: data });
      form.innerHTML = `<div class="contact-success">${icons.check}<h2>Message received.</h2><p>${escapeHtml(payload.data.message)}</p><a class="button button--outline" href="#/shop">Back to the shop</a></div>`;
    } catch (err) {
      error.textContent = err.message;
      button.disabled = false;
      button.innerHTML = `Send message ${icons.arrow}`;
    }
  });
}

function renderNotFound() {
  setDocumentMeta('Page not found');
  app.innerHTML = `
    <div class="not-found">
      <span class="huge-type">404</span>
      <span class="eyebrow">A little corner we haven't built yet</span>
      <h1>This page has wandered off.</h1>
      <p>The lovely thing you're looking for may have moved, sold out, or never existed. Let's get you back to something beautiful.</p>
      <div><a class="button button--dark" href="#/shop">Explore the basket ${icons.arrow}</a><a class="text-link" href="#/">Return home</a></div>
    </div>
  `;
}

function errorPage(error) {
  return `
    <div class="fatal-error">
      <span class="eyebrow">Something went quiet</span>
      <h1>We hit a small snag.</h1>
      <p>${escapeHtml(error.message || 'Please try again in a moment.')}</p>
      <div><button class="button button--dark" id="error-retry">Try again</button><a class="text-link" href="#/">Return home</a></div>
    </div>
  `;
}

function initReveals() {
  const elements = document.querySelectorAll('.reveal');
  if (!elements.length) return;
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    elements.forEach((element) => element.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  elements.forEach((element) => observer.observe(element));
}

async function submitNewsletter(form) {
  const input = form.querySelector('input[type="email"]');
  const email = input?.value.trim();
  if (!email) return;
  const button = form.querySelector('button');
  const original = button.innerHTML;
  button.disabled = true;
  button.textContent = 'Joining…';
  try {
    const payload = await api('/api/store/newsletter', { method: 'POST', body: { email } });
    form.innerHTML = `<p class="newsletter-success">${icons.check} ${escapeHtml(payload.data.message)}</p>`;
  } catch (error) {
    showToast(error.message, 'error');
    button.disabled = false;
    button.innerHTML = original;
  }
}

document.addEventListener('click', (event) => {
  const addButton = event.target.closest('[data-add]');
  if (addButton && !addButton.disabled) {
    event.preventDefault();
    handleAdd(addButton);
    return;
  }
  const buyButton = event.target.closest('[data-buy]');
  if (buyButton && !buyButton.disabled) {
    event.preventDefault();
    const id = Number(buyButton.dataset.buy);
    const qty = Number(document.getElementById('product-qty')?.value || 1);
    findProduct(id).then((product) => {
      if (!product) throw new Error('This lovely thing is no longer available.');
      addToCart(product, qty);
      closeCart();
      location.hash = '#/checkout';
    }).catch((error) => showToast(error.message, 'error'));
    return;
  }
  const reviewButton = event.target.closest('[data-review-product]');
  if (reviewButton) {
    event.preventDefault();
    reviewModal(Number(reviewButton.dataset.reviewProduct), reviewButton.dataset.reviewName || 'this piece');
  }
});

document.getElementById('menu-toggle')?.addEventListener('click', openMobileNav);
document.getElementById('mobile-nav-close')?.addEventListener('click', () => closeMobileNav());
document.querySelectorAll('[data-close-nav]').forEach((link) => link.addEventListener('click', () => closeMobileNav(false)));
document.getElementById('search-toggle')?.addEventListener('click', openSearch);
document.getElementById('search-close')?.addEventListener('click', () => closeSearch());
document.getElementById('search-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const term = document.getElementById('search-input').value.trim();
  closeSearch(false);
  location.hash = shopUrl({ search: term });
});
document.getElementById('search-overlay')?.addEventListener('click', (event) => {
  if (event.target.id === 'search-overlay') closeSearch();
});
document.getElementById('cart-toggle')?.addEventListener('click', openCart);
document.getElementById('dock-search')?.addEventListener('click', openSearch);
document.getElementById('dock-cart')?.addEventListener('click', openCart);
document.getElementById('newsletter-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  submitNewsletter(event.currentTarget);
});
document.addEventListener('submit', (event) => {
  if (event.target.matches('[data-newsletter]')) {
    event.preventDefault();
    submitNewsletter(event.target);
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (state.cartOpen) closeCart();
    else if (state.menuOpen) closeMobileNav();
    else if (state.searchOpen) closeSearch();
    else if (modalRoot.innerHTML) closeModal();
  }
});
window.addEventListener('hashchange', () => {
  if (state.cartOpen) closeCart();
});

boot();
