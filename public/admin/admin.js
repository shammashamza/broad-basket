/* Broad Basket — Store Admin */
'use strict';

const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');
const view = document.getElementById('admin-view');
const sidebar = document.getElementById('sidebar');
const sidebarBackdrop = document.getElementById('sidebar-backdrop');

const state = {
  me: null,
  csrf: null,
  permissions: [],
  route: null,
  closeModal: null,
  lastFocus: null,
  loginBusy: false,
  searchTimer: null,
  searchAbort: null,
  pendingCounts: null,
};

const ICONS = {
  dashboard: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"></path>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"></path>',
  orders: '<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"></path>',
  returns: '<path d="M4 9h11a5 5 0 1 1 0 10H8M8 5 4 9l4 4"></path>',
  customers: '<circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"></path>',
  products: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"></path><path d="m4 7.5 8 4.5 8-4.5M12 12v9"></path>',
  categories: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"></path>',
  inventory: '<path d="M4 7h16v14H4zM4 7l2-4h12l2 4M9 11h6"></path>',
  reviews: '<path d="m12 3 2.7 5.7 6.3.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.3-.9L12 3Z"></path>',
  coupons: '<path d="M3 9V5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6Z"></path><path d="M9 9v6M13 9v6"></path>',
  messages: '<path d="M4 5h16v11H8l-4 4V5Z"></path><path d="M8 9h8M8 12h5"></path>',
  subscribers: '<path d="M3 6h18v12H3zM3 7l9 6 9-6"></path>',
  banners: '<path d="M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6"></path><circle cx="8" cy="9" r="1.5"></circle>',
  pages: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7"></path>',
  media: '<rect x="3" y="4" width="18" height="16" rx="1"></rect><circle cx="8.5" cy="9" r="1.8"></circle><path d="m4 18 5-5 4 4 3-3 4 4"></path>',
  shipping: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"></path><circle cx="7" cy="18" r="1.6"></circle><circle cx="17.5" cy="18" r="1.6"></circle>',
  taxes: '<path d="M5 5h14v14H5zM8 15l8-6M9 9h.01M15 15h.01"></path>',
  settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"></path>',
  team: '<circle cx="9" cy="8" r="3"></circle><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5"></path>',
  audit: '<path d="M5 3h14v18H5zM8 7h8M8 11h8M8 15h5"></path>',
  search: '<circle cx="11" cy="11" r="7"></circle><path d="m16.5 16.5 4.5 4.5"></path>',
  plus: '<path d="M12 5v14M5 12h14"></path>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"></path>',
  arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"></path>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"></path>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"></path>',
  download: '<path d="M12 3v13M7 11l5 5 5-5M4 21h16"></path>',
  upload: '<path d="M12 21V8M7 13l5-5 5 5M4 3h16"></path>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"></path>',
  edit: '<path d="M4 20h4L20 8l-4-4L4 16v4Z"></path><path d="m13 6 4 4"></path>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle>',
  check: '<path d="m5 12 4.5 4.5L19 7"></path>',
  x: '<path d="M5 5l14 14M19 5 5 19"></path>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="1"></rect><path d="M16 8V4H4v12h4"></path>',
  external: '<path d="M14 4h6v6M20 4l-9 9M19 14v6H5V5h6"></path>',
  chevronLeft: '<path d="M15 6l-6 6 6 6"></path>',
  chevronRight: '<path d="M9 6l6 6-6 6"></path>',
  printer: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"></path>',
  refresh: '<path d="M20 11a8 8 0 1 0-2 5M20 4v7h-7"></path>',
  alert: '<path d="M12 3 2 21h20L12 3Z"></path><path d="M12 9v5M12 18h.01"></path>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="1"></rect><path d="m3 7 9 6 9-6"></path>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="1"></rect><path d="M8 3v4M16 3v4M3 10h18"></path>',
  box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"></path><path d="m4 7.5 8 4.5 8-4.5M12 12v9"></path>',
  money: '<rect x="3" y="6" width="18" height="12" rx="1"></rect><circle cx="12" cy="12" r="3"></circle><path d="M7 9h.01M17 15h.01"></path>',
  users: '<circle cx="9" cy="8" r="3"></circle><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5"></path>',
  grid: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"></path>',
  image: '<rect x="3" y="4" width="18" height="16" rx="1"></rect><circle cx="8.5" cy="9" r="1.8"></circle><path d="m4 18 5-5 4 4 3-3 4 4"></path>',
  gift: '<rect x="3" y="9" width="18" height="4"></rect><path d="M5 13v8h14v-8M12 9v12M12 9C10 4 5 4 5 7c0 2 3 2 7 2ZM12 9c2-5 7-5 7-2 0 2-3 2-7 2Z"></path>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"></path><path d="M10 21h4"></path>',
  tag: '<path d="M3 12V4h8l10 10-8 8L3 12Z"></path><circle cx="7.5" cy="8.5" r="1.3"></circle>',
};

function icon(name, className = '') {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" class="${className}">${ICONS[name] || ICONS.grid}</svg>`;
}

const NAV = [
  {
    label: 'Overview',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: 'dashboard', perm: 'dashboard' },
      { path: '/notifications', label: 'Notifications', icon: 'bell', perm: 'notifications' },
      { path: '/reports', label: 'Reports', icon: 'chart', perm: 'reports' },
    ],
  },
  {
    label: 'Commerce',
    items: [
      { path: '/orders', label: 'Orders', icon: 'orders', perm: 'orders' },
      { path: '/returns', label: 'Returns', icon: 'returns', perm: 'returns' },
      { path: '/customers', label: 'Customers', icon: 'customers', perm: 'customers' },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { path: '/products', label: 'Products', icon: 'products', perm: 'catalog' },
      { path: '/categories', label: 'Categories', icon: 'categories', perm: 'catalog' },
      { path: '/inventory', label: 'Inventory', icon: 'inventory', perm: 'catalog' },
      { path: '/reviews', label: 'Reviews', icon: 'reviews', perm: 'reviews' },
    ],
  },
  {
    label: 'Marketing',
    items: [
      { path: '/coupons', label: 'Coupons', icon: 'coupons', perm: 'marketing' },
      { path: '/messages', label: 'Messages', icon: 'messages', perm: 'messages' },
      { path: '/subscribers', label: 'Subscribers', icon: 'subscribers', perm: 'marketing' },
    ],
  },
  {
    label: 'Content',
    items: [
      { path: '/banners', label: 'Banners', icon: 'banners', perm: 'content' },
      { path: '/pages', label: 'Pages', icon: 'pages', perm: 'content' },
      { path: '/media', label: 'Media library', icon: 'media', perm: 'content' },
    ],
  },
  {
    label: 'Settings',
    items: [
      { path: '/shipping', label: 'Shipping', icon: 'shipping', perm: 'settings' },
      { path: '/taxes', label: 'Tax rates', icon: 'taxes', perm: 'settings' },
      { path: '/settings', label: 'Store settings', icon: 'settings', perm: 'settings' },
      { path: '/team', label: 'Team & access', icon: 'team', perm: 'staff' },
      { path: '/audit', label: 'Audit log', icon: 'audit', perm: 'audit' },
    ],
  },
];

const STATUS_TONES = {
  active: 'active', paid: 'paid', delivered: 'delivered', approved: 'approved', fulfilled: 'fulfilled',
  subscribed: 'subscribed', published: 'published', pending: 'pending', processing: 'processing',
  unfulfilled: 'unfulfilled', requested: 'requested', draft: 'draft', new: 'new', scheduled: 'scheduled',
  shipped: 'shipped', confirmed: 'confirmed', open: 'open', received: 'received',
  cancelled: 'cancelled', refunded: 'refunded', failed: 'failed', disabled: 'disabled', rejected: 'rejected',
  blocked: 'blocked', archived: 'archived', expired: 'expired', exhausted: 'exhausted',
  partially_refunded: 'refunded', partially_fulfilled: 'processing', hidden: 'disabled',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/`/g, '&#096;');
}

function money(cents) {
  const currency = state.me?.currency || 'QAR';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format((Number(cents) || 0) / 100);
  } catch {
    return `QAR ${((Number(cents) || 0) / 100).toFixed(2)}`;
  }
}

function compactMoney(cents) {
  const value = (Number(cents) || 0) / 100;
  const currency = state.me?.currency || 'QAR';
  if (value >= 1000000) return `${currency} ${(value / 1000000).toFixed(1)}m`;
  if (value >= 1000) return `${currency} ${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  return `${currency} ${Math.round(value)}`;
}

function dollars(cents) {
  return ((Number(cents) || 0) / 100).toFixed(2);
}

function toCents(value) {
  const number = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
}

function formatDate(value, options = {}) {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', ...options }).format(new Date(value));
  } catch {
    return '—';
  }
}

function formatDateTime(value) {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
    }).format(new Date(value));
  } catch {
    return '—';
  }
}

function formatTime(value) {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));
  } catch {
    return '—';
  }
}

function dateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function timeAgo(value) {
  if (!value) return '—';
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return formatDate(value);
}

function initials(name) {
  return String(name || '?').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

function titleCase(value) {
  return String(value ?? '').replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function statusBadge(status) {
  const tone = STATUS_TONES[status] || 'neutral';
  return `<span class="badge badge-${tone}">${escapeHtml(titleCase(status || 'unknown'))}</span>`;
}

function roleLabel(role) {
  return { owner: 'Owner', admin: 'Admin', support: 'Support' }[role] || role;
}

function can(permission) {
  return state.permissions.includes(permission);
}

function canWrite(permission) {
  return can(permission) && state.me?.role !== 'support';
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function parseRoute() {
  const raw = location.hash.replace(/^#/, '') || '/dashboard';
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const segments = path.split('/').filter(Boolean);
  const base = segments[0] || 'dashboard';
  return {
    raw,
    path,
    base,
    id: segments[1] ? decodeURIComponent(segments[1]) : null,
    query: Object.fromEntries(new URLSearchParams(queryPart)),
  };
}

function hashFor(path, query = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, value);
  }
  const queryString = params.toString();
  return `#${path}${queryString ? `?${queryString}` : ''}`;
}

function navigate(path) {
  if (location.hash === path) {
    renderRoute();
  } else {
    location.hash = path;
  }
}

async function api(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { Accept: 'application/json', ...(options.headers || {}) };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (!['GET', 'HEAD'].includes(method) && state.csrf) headers['X-CSRF-Token'] = state.csrf;
  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      credentials: 'same-origin',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (error) {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (response.status === 401 && !options.skipAuthRedirect) {
    showLogin('Your session has expired. Please sign in again.');
    const error = new Error('Session expired.');
    error.silent = true;
    throw error;
  }
  if (response.status === 401 && options.skipAuthRedirect) {
    const error = new Error('Not signed in.');
    error.silent = true;
    throw error;
  }
  if (!response.ok) {
    const error = new Error(payload?.error?.message || `Request failed (${response.status}).`);
    error.status = response.status;
    error.details = payload?.error?.details;
    throw error;
  }
  return payload;
}

function toast(message, type = 'success') {
  const node = document.createElement('div');
  node.className = `toast toast--${type}`;
  node.innerHTML = `${icon(type === 'error' ? 'alert' : 'check')}<span>${escapeHtml(message)}</span>`;
  toastRoot.appendChild(node);
  requestAnimationFrame(() => node.classList.add('is-visible'));
  setTimeout(() => {
    node.classList.remove('is-visible');
    setTimeout(() => node.remove(), 300);
  }, 4200);
}

function openModal({ title, subtitle = '', body = '', footer = '', size = '', onMount, onClose }) {
  closeModal(false);
  state.lastFocus = document.activeElement;
  modalRoot.innerHTML = `
    <div class="modal-backdrop" data-modal-close></div>
    <section class="modal ${size === 'wide' ? 'modal--wide' : size === 'xl' ? 'modal--xl' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header class="modal-head">
        <div><h2 id="modal-title">${escapeHtml(title)}</h2>${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ''}</div>
        <button type="button" class="icon-button modal-close" data-modal-close aria-label="Close">${icon('x')}</button>
      </header>
      <div class="modal-body">${body}</div>
      ${footer ? `<footer class="modal-foot">${footer}</footer>` : ''}
    </section>
  `;
  document.body.classList.add('no-scroll');
  let closed = false;
  const doClose = (restore = true) => {
    if (closed) return;
    closed = true;
    modalRoot.innerHTML = '';
    document.body.classList.remove('no-scroll');
    state.closeModal = null;
    onClose?.();
    if (restore && state.lastFocus?.focus) state.lastFocus.focus({ preventScroll: true });
  };
  state.closeModal = doClose;
  modalRoot.querySelectorAll('[data-modal-close]').forEach((element) => element.addEventListener('click', () => doClose()));
  modalRoot.querySelector('.modal')?.addEventListener('keydown', trapFocus);
  onMount?.(modalRoot.querySelector('.modal-body'), modalRoot.querySelector('.modal'));
  setTimeout(() => {
    modalRoot.querySelector('.modal-body input:not([type="hidden"]), .modal-body select, .modal-body textarea, .modal-body button')?.focus({ preventScroll: true });
  }, 50);
  return doClose;
}

function closeModal(restore = true) {
  state.closeModal?.(restore);
}

function trapFocus(event) {
  if (event.key !== 'Tab') return;
  const focusable = [...event.currentTarget.querySelectorAll('button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.disabled && el.offsetParent !== null);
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

function formModal({
  title, subtitle = '', body, submitLabel = 'Save changes', size = '', onSubmit,
  onMount, footerLeft = '', danger = false,
}) {
  let form;
  let submitButton;
  const doOpen = openModal({
    title,
    subtitle,
    size,
    body: `<form id="modal-form" novalidate><div class="form-error-banner" id="modal-form-error" hidden></div>${body}</form>`,
    footer: `${footerLeft}<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="modal-form" id="modal-submit" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">${escapeHtml(submitLabel)}</button>`,
    onMount: (bodyEl) => {
      form = bodyEl.querySelector('#modal-form');
      submitButton = document.getElementById('modal-submit');
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const errorBox = form.querySelector('#modal-form-error');
        errorBox.hidden = true;
        const data = Object.fromEntries(new FormData(form).entries());
        const original = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = 'Saving…';
        try {
          const result = await onSubmit(data, form);
          if (result !== false) closeModal();
        } catch (error) {
          if (error.silent) return;
          errorBox.textContent = error.message;
          errorBox.hidden = false;
          errorBox.scrollIntoView({ block: 'nearest' });
          submitButton.disabled = false;
          submitButton.textContent = original;
        }
      });
      onMount?.(bodyEl, form);
    },
  });
  return doOpen;
}

function confirmAction({ title = 'Are you sure?', message, confirmLabel = 'Confirm', danger = true, body = '' }) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      resolve(value);
    };
    openModal({
      title,
      size: '',
      body: `
        <div class="confirm-copy">
          <div class="confirm-icon">${icon(danger ? 'trash' : 'alert')}</div>
          <p>${escapeHtml(message || '')}</p>
          ${body}
        </div>
      `,
      footer: `<button type="button" class="btn btn-secondary" data-confirm-no>Cancel</button><button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm-yes>${escapeHtml(confirmLabel)}</button>`,
      onClose: () => finish(false),
      onMount: (bodyEl, modalEl) => {
        modalEl.querySelector('[data-confirm-yes]')?.addEventListener('click', () => {
          finish(true);
          closeModal();
        });
        modalEl.querySelector('[data-confirm-no]')?.addEventListener('click', () => {
          finish(false);
          closeModal();
        });
      },
    });
  });
}

async function copyText(text, label = 'Copied to clipboard.') {
  try {
    await navigator.clipboard.writeText(text);
    toast(label);
  } catch {
    const input = document.createElement('textarea');
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    input.remove();
    toast(label);
  }
}

function field({
  label, name, value = '', type = 'text', required = false, placeholder = '', span = 1,
  hint = '', min, max, step, options = null, rows = 4, disabled = false, id = '', autocomplete = '',
}) {
  const attributes = [
    `name="${escapeAttr(name)}"`,
    id ? `id="${escapeAttr(id)}"` : '',
    type && !options ? `type="${escapeAttr(type)}"` : '',
    required ? 'required' : '',
    placeholder ? `placeholder="${escapeAttr(placeholder)}"` : '',
    min !== undefined ? `min="${escapeAttr(min)}"` : '',
    max !== undefined ? `max="${escapeAttr(max)}"` : '',
    step !== undefined ? `step="${escapeAttr(step)}"` : '',
    disabled ? 'disabled' : '',
    autocomplete ? `autocomplete="${escapeAttr(autocomplete)}"` : '',
  ].filter(Boolean).join(' ');
  let control;
  if (options) {
    control = `<select ${attributes}>${options.map((option) => {
      const optionValue = typeof option === 'object' ? option.value : option;
      const optionLabel = typeof option === 'object' ? option.label : titleCase(option);
      return `<option value="${escapeAttr(optionValue)}" ${String(optionValue) === String(value) ? 'selected' : ''}>${escapeHtml(optionLabel)}</option>`;
    }).join('')}</select>`;
  } else if (type === 'textarea') {
    control = `<textarea ${attributes} rows="${rows}">${escapeHtml(value)}</textarea>`;
  } else {
    control = `<input ${attributes} value="${escapeAttr(value)}">`;
  }
  return `<div class="field ${span === 2 ? 'span-2' : ''}"><label ${id ? `for="${escapeAttr(id)}"` : ''}>${escapeHtml(label)}${required ? ' <span class="optional">required</span>' : ''}</label>${control}${hint ? `<span class="field-hint">${escapeHtml(hint)}</span>` : ''}</div>`;
}

function checkboxField({ name, label, checked = false, hint = '' }) {
  return `<div class="field span-2"><label class="checkbox"><input type="checkbox" name="${escapeAttr(name)}" ${checked ? 'checked' : ''}><span>${escapeHtml(label)}</span></label>${hint ? `<span class="field-hint">${escapeHtml(hint)}</span>` : ''}</div>`;
}

function switchField({ name, label, checked = false, hint = '' }) {
  return `<label class="switch"><input type="checkbox" name="${escapeAttr(name)}" ${checked ? 'checked' : ''}><span class="switch-track"></span><span>${escapeHtml(label)}</span></label>${hint ? `<span class="field-hint">${escapeHtml(hint)}</span>` : ''}`;
}

function imageField({ name = 'imageUrl', value = '', label = 'Image' }) {
  return `
    <div class="field span-2">
      <label>${escapeHtml(label)}</label>
      <div class="image-field">
        <div class="image-preview" data-image-preview>${value ? `<img src="${escapeAttr(value)}" alt="">` : 'No image'}</div>
        <div class="image-controls">
          <input type="text" name="${escapeAttr(name)}" value="${escapeAttr(value)}" placeholder="/uploads/… or https://…" data-image-url>
          <label class="btn btn-secondary btn-sm upload-btn">${icon('upload')} Upload image<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-image-upload hidden></label>
          <span class="field-hint">PNG, JPEG, WebP, or GIF. Max 5MB. Uploads are stored in the media library.</span>
        </div>
      </div>
    </div>
  `;
}

function wireImageField(scope) {
  scope.querySelectorAll('.image-field').forEach((container) => {
    const urlInput = container.querySelector('[data-image-url]');
    const uploadInput = container.querySelector('[data-image-upload]');
    const preview = container.querySelector('[data-image-preview]');
    if (!urlInput || !preview) return;
    const update = () => {
      preview.innerHTML = urlInput.value.trim() ? `<img src="${escapeAttr(urlInput.value.trim())}" alt="">` : 'No image';
    };
    urlInput.addEventListener('input', update);
    uploadInput?.addEventListener('change', async () => {
      const file = uploadInput.files?.[0];
      if (!file) return;
      try {
        uploadInput.disabled = true;
        const url = await uploadImage(file);
        urlInput.value = url;
        update();
        toast('Image uploaded.');
      } catch (error) {
        toast(error.message, 'error');
      } finally {
        uploadInput.disabled = false;
        uploadInput.value = '';
      }
    });
  });
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });
}

async function uploadImage(file) {
  if (!file.type.match(/^image\/(png|jpeg|webp|gif)$/)) throw new Error('Choose a PNG, JPEG, WebP, or GIF image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Images must be 5MB or smaller.');
  const dataUrl = await fileToDataUrl(file);
  const payload = await api('/api/admin/media', { method: 'POST', body: { dataUrl, filename: file.name, altText: '' } });
  return payload.data.url;
}

function dataTable(columns, rows, empty = {}) {
  const header = columns.map((column) => `<th class="${column.align === 'right' ? 'num' : ''}">${escapeHtml(column.label)}</th>`).join('');
  const body = rows.length
    ? rows.map((row) => `<tr>${row.map((cell, index) => `<td class="${columns[index]?.align === 'right' ? 'num' : ''}">${cell}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${columns.length}" class="table-empty">${icon('box')}<strong>${escapeHtml(empty.title || 'Nothing here yet')}</strong><span>${escapeHtml(empty.text || '')}</span></td></tr>`;
  return `<div class="table-wrap"><table class="data-table"><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function pager(pagination, path, query = {}) {
  if (!pagination || pagination.pages <= 1) {
    return `<div class="table-foot"><span class="table-foot-info">${pagination?.total ?? 0} ${pagination?.total === 1 ? 'record' : 'records'}</span></div>`;
  }
  const pageLink = (page) => hashFor(path, { ...query, page });
  const pages = [];
  const totalPages = pagination.pages;
  const start = Math.max(1, pagination.page - 2);
  const end = Math.min(totalPages, start + 4);
  for (let page = start; page <= end; page += 1) {
    pages.push(`<a class="page-btn ${page === pagination.page ? 'is-active' : ''}" href="${pageLink(page)}">${page}</a>`);
  }
  return `
    <div class="table-foot">
      <span class="table-foot-info">Page ${pagination.page} of ${totalPages} · ${pagination.total} records</span>
      <div class="pagination">
        <a class="page-btn ${pagination.page <= 1 ? 'is-disabled' : ''}" href="${pageLink(Math.max(1, pagination.page - 1))}" aria-label="Previous page">${icon('chevronLeft')}</a>
        ${pages.join('')}
        <a class="page-btn ${pagination.page >= totalPages ? 'is-disabled' : ''}" href="${pageLink(Math.min(totalPages, pagination.page + 1))}" aria-label="Next page">${icon('chevronRight')}</a>
      </div>
    </div>
  `;
}

function pageHeader({ kicker = '', title, description = '', actions = '' }) {
  return `
    <div class="page-header">
      <div class="page-header-copy">
        ${kicker ? `<div class="page-kicker"><span class="eyebrow">${escapeHtml(kicker)}</span></div>` : ''}
        <h1>${title}</h1>
        ${description ? `<p>${escapeHtml(description)}</p>` : ''}
      </div>
      ${actions ? `<div class="page-actions">${actions}</div>` : ''}
    </div>
  `;
}

function emptyPanel(title, text, action = '') {
  return `<div class="empty-panel">${icon('box')}<h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p>${action ? `<div style="margin-top:14px">${action}</div>` : ''}</div>`;
}

function showLoading() {
  view.innerHTML = '<div class="page-loading"><div class="spinner"></div><span>Loading…</span></div>';
}

function setDocumentTitle(title) {
  document.title = `${title} — Broad Basket Admin`;
}

function setBreadcrumb(route) {
  const item = NAV.flatMap((group) => group.items).find((entry) => entry.path === `/${route.base}`);
  let label = item?.label || titleCase(route.base);
  if (route.base === 'orders' && route.id) label = `Order #${route.id}`;
  if (route.base === 'customers' && route.id) label = 'Customer';
  document.getElementById('breadcrumb').innerHTML = `<span>Broad Basket</span><i>/</i><strong>${escapeHtml(label)}</strong>`;
  setDocumentTitle(label);
}

function renderNav(route) {
  const nav = document.getElementById('sidebar-nav');
  const groups = NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.perm)),
  })).filter((group) => group.items.length);
  nav.innerHTML = groups.map((group) => `
    <div class="nav-group">
      <div class="nav-group-label">${escapeHtml(group.label)}</div>
      ${group.items.map((item) => `
        <a class="nav-item ${route.base === item.path.slice(1) ? 'is-active' : ''}" href="#${item.path}">
          ${icon(item.icon)}<span>${escapeHtml(item.label)}</span>
        </a>
      `).join('')}
    </div>
  `).join('');
}

function updateUserChrome() {
  const user = state.me;
  if (!user) return;
  const names = document.querySelectorAll('#sidebar-user-name');
  names.forEach((element) => { element.textContent = user.name; });
  document.querySelectorAll('#sidebar-user-role').forEach((element) => { element.textContent = roleLabel(user.role); });
  document.querySelectorAll('.avatar--topbar, #sidebar-avatar').forEach((element) => {
    element.textContent = initials(user.name);
    element.title = user.name;
  });
}

function showLogin(message = '') {
  state.me = null;
  state.csrf = null;
  state.permissions = [];
  document.getElementById('admin-shell').hidden = true;
  document.getElementById('login-screen').hidden = false;
  document.body.classList.remove('no-scroll');
  toastRoot.innerHTML = '';
  closeModal(false);
  if (message) {
    const error = document.getElementById('login-error');
    error.textContent = message;
  }
  setTimeout(() => document.getElementById('login-email')?.focus(), 60);
}

function showShell() {
  document.getElementById('login-screen').hidden = true;
  document.getElementById('admin-shell').hidden = false;
  updateUserChrome();
  renderNav(state.route || parseRoute());
}

async function loadMe({ silent = false } = {}) {
  const payload = await api('/api/admin/session', { skipAuthRedirect: silent });
  if (!payload.data.authenticated) {
    const error = new Error('Not signed in.');
    error.silent = true;
    throw error;
  }
  state.me = payload.data.staff;
  state.csrf = payload.data.csrfToken;
  state.permissions = payload.data.permissions || [];
  state.me.storeName = payload.data.storeName;
  state.me.currency = payload.data.currency;
  state.me.currencySymbol = payload.data.currencySymbol;
}


function applyLoginPayload(payload) {
  state.me = payload.data.staff;
  state.csrf = payload.data.csrfToken;
  state.permissions = payload.data.permissions || [];
  state.me.storeName = payload.data.storeName;
  state.me.currency = payload.data.currency;
  state.me.currencySymbol = payload.data.currency === 'QAR' ? 'QAR' : payload.data.currency;
}

async function startAdminGoogleSignIn(button) {
  const error = document.getElementById('login-error');
  error.textContent = '';
  button.disabled = true;
  try {
    const response = await fetch('/api/store/auth/google/config', { credentials: 'same-origin' });
    const payload = await response.json().catch(() => null);
    if (!payload?.data?.enabled || !payload?.data?.supabaseUrl) {
      throw new Error('Google sign-in is not set up yet. Please use email and password for now.');
    }
    const redirectTo = `${location.origin}/admin/`;
    location.href = `${payload.data.supabaseUrl}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`;
  } catch (err) {
    error.textContent = err.message;
    button.disabled = false;
  }
}

async function handleAdminGoogleCallback() {
  const hash = location.hash || '';
  if (!hash.includes('access_token=') && !hash.includes('error_description=')) return false;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  history.replaceState(null, '', `${location.pathname}#/dashboard`);
  const accessToken = params.get('access_token');
  if (!accessToken) {
    showLogin(params.get('error_description') || 'Google sign-in was cancelled.');
    return true;
  }
  try {
    const response = await fetch('/api/admin/auth/google', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ accessToken }),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new Error(payload?.error?.message || 'Google sign-in failed.');
    applyLoginPayload(payload);
    showShell();
    loadAdminNotifications();
    await renderRoute();
    toast(`Welcome back, ${payload.data.staff.name.split(' ')[0]}.`);
  } catch (err) {
    showLogin(err.message);
  }
  return true;
}

async function handleLogin(event) {
  event.preventDefault();
  if (state.loginBusy) return;
  const form = event.currentTarget;
  const error = document.getElementById('login-error');
  const button = document.getElementById('login-submit');
  const data = Object.fromEntries(new FormData(form).entries());
  error.textContent = '';
  state.loginBusy = true;
  button.disabled = true;
  button.querySelector('span').textContent = 'Signing in…';
  try {
    const response = await fetch('/api/admin/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: data.email, password: data.password, remember: Boolean(data.remember) }),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new Error(payload?.error?.message || 'Could not sign in.');
    applyLoginPayload(payload);
    form.reset();
    showShell();
    loadAdminNotifications();
    const route = parseRoute();
    if (route.base === 'login') location.hash = '#/dashboard';
    else await renderRoute();
    toast(`Welcome back, ${payload.data.staff.name.split(' ')[0]}.`);
  } catch (err) {
    error.textContent = err.message;
    button.disabled = false;
    button.querySelector('span').textContent = 'Sign in';
  } finally {
    state.loginBusy = false;
  }
}

async function handleSignout() {
  try {
    await api('/api/admin/logout', { method: 'POST' });
  } catch (error) {
    if (!error.silent) toast(error.message, 'error');
  }
  state.me = null;
  state.csrf = null;
  state.permissions = [];
  showLogin();
  document.getElementById('login-email').value = '';
  document.getElementById('login-password').value = '';
  document.getElementById('login-error').textContent = '';
  document.getElementById('login-submit').disabled = false;
  document.getElementById('login-submit').querySelector('span').textContent = 'Sign in';
  history.replaceState(null, '', location.pathname);
}

const pageRenderers = {
  dashboard: renderDashboard,
  notifications: renderNotifications,
  reports: renderReports,
  orders: (route) => (route.id ? renderOrderDetail(route) : renderOrders(route)),
  returns: renderReturns,
  customers: (route) => (route.id ? renderCustomerDetail(route) : renderCustomers(route)),
  products: renderProducts,
  categories: renderCategories,
  inventory: renderInventory,
  reviews: renderReviews,
  coupons: renderCoupons,
  messages: renderMessages,
  subscribers: renderSubscribers,
  banners: renderBanners,
  pages: renderPages,
  media: renderMedia,
  shipping: renderShipping,
  taxes: renderTaxes,
  settings: renderSettings,
  team: renderTeam,
  audit: renderAudit,
};

const ROUTE_PERMISSIONS = {
  products: 'catalog',
  categories: 'catalog',
  inventory: 'catalog',
  coupons: 'marketing',
  subscribers: 'marketing',
  banners: 'content',
  pages: 'content',
  media: 'content',
  shipping: 'settings',
  taxes: 'settings',
  settings: 'settings',
  team: 'staff',
  audit: 'audit',
  notifications: 'notifications',
};

async function renderRoute() {
  if (!state.me) return;
  const route = parseRoute();
  state.route = route;
  renderNav(route);
  setBreadcrumb(route);
  closeSidebar();
  document.getElementById('search-results').hidden = true;
  document.getElementById('global-search-input').value = '';
  showLoading();
  window.scrollTo({ top: 0, behavior: 'instant' });
  const renderer = pageRenderers[route.base];
  const requiredPermission = ROUTE_PERMISSIONS[route.base];
  try {
    if (!renderer) {
      renderNotFound(route);
    } else if (requiredPermission && !can(requiredPermission)) {
      view.innerHTML = emptyPanel(
        'You do not have access to this area',
        'Your role is limited to orders, customers, returns, reviews, messages, and reports. Ask an owner if you need broader access.',
        '<a class="btn btn-primary" href="#/dashboard">Back to dashboard</a>',
      );
    } else {
      await renderer(route);
    }
  } catch (error) {
    if (error.silent) return;
    console.error(error);
    view.innerHTML = `
      <div class="empty-panel" style="margin-top:40px">
        ${icon('alert')}
        <h3>That page didn't load</h3>
        <p>${escapeHtml(error.message)}</p>
        <div style="margin-top:14px"><button class="btn btn-primary" id="retry-render">${icon('refresh')} Try again</button></div>
      </div>
    `;
    document.getElementById('retry-render')?.addEventListener('click', () => renderRoute());
  }
}

function renderNotFound() {
  view.innerHTML = `
    <div class="empty-panel" style="margin-top:40px">
      ${icon('alert')}
      <h3>Page not found</h3>
      <p>The admin page you're looking for doesn't exist. Head back to the dashboard.</p>
      <div style="margin-top:14px"><a class="btn btn-primary" href="#/dashboard">Go to dashboard</a></div>
    </div>
  `;
}

function openSidebar() {
  sidebar.classList.add('is-open');
  sidebarBackdrop.classList.add('is-open');
  document.body.classList.add('no-scroll');
}

function closeSidebar() {
  sidebar.classList.remove('is-open');
  sidebarBackdrop.classList.remove('is-open');
  document.body.classList.remove('no-scroll');
}

function changeBadge(value) {
  const number = Number(value) || 0;
  const tone = number > 0 ? 'positive' : number < 0 ? 'negative' : 'neutral';
  return `<span class="kpi-change ${tone}">${number > 0 ? icon('arrowUp') : number < 0 ? icon('arrowDown') : ''}${Math.abs(number).toFixed(1)}%</span>`;
}

function kpiCard({ label, value, iconName, change, foot }) {
  return `
    <article class="kpi-card">
      <div class="kpi-label"><span>${escapeHtml(label)}</span><span class="kpi-icon">${icon(iconName)}</span></div>
      <div class="kpi-value">${value}</div>
      <div class="kpi-foot">${change !== undefined ? changeBadge(change) : ''}<span>${escapeHtml(foot)}</span></div>
    </article>
  `;
}

function revenueChart(points) {
  const width = 820;
  const height = 245;
  const padding = { left: 52, right: 16, top: 18, bottom: 30 };
  const values = points.map((point) => point.revenueCents / 100);
  const max = Math.max(1, ...values);
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const xFor = (index) => padding.left + (points.length <= 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
  const yFor = (value) => padding.top + plotHeight - (value / max) * plotHeight;
  const linePoints = points.map((point, index) => `${xFor(index).toFixed(1)},${yFor(point.revenueCents / 100).toFixed(1)}`).join(' ');
  const area = `M ${padding.left} ${padding.top + plotHeight} L ${linePoints.replaceAll(' ', ' L ')} L ${padding.left + plotWidth} ${padding.top + plotHeight} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => max * fraction);
  const labelIndexes = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])];
  const dots = points.length <= 40 ? points.map((point, index) => `
    <circle cx="${xFor(index).toFixed(1)}" cy="${yFor(point.revenueCents / 100).toFixed(1)}" r="2.6" fill="#e36f54" opacity="${index === points.length - 1 ? 1 : 0.55}">
      <title>${escapeHtml(formatDate(point.date))}: ${money(point.revenueCents)}</title>
    </circle>
  `).join('') : '';
  return `
    <div class="chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Revenue over time">
        <defs>
          <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#e36f54" stop-opacity="0.22"/>
            <stop offset="1" stop-color="#e36f54" stop-opacity="0"/>
          </linearGradient>
        </defs>
        ${ticks.map((tick) => {
          const y = yFor(tick);
          return `<line x1="${padding.left}" y1="${y.toFixed(1)}" x2="${padding.left + plotWidth}" y2="${y.toFixed(1)}" stroke="#e2ded4" stroke-width="1"/>
            <text x="${padding.left - 10}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-family="Segoe UI, sans-serif" font-size="8.5" fill="#9a9b91">${compactMoney(tick * 100)}</text>`;
        }).join('')}
        <path d="${area}" fill="url(#revenueFill)"/>
        <polyline points="${linePoints}" fill="none" stroke="#e36f54" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
        ${dots}
        ${labelIndexes.map((index) => {
          const point = points[index];
          if (!point) return '';
          return `<text x="${xFor(index).toFixed(1)}" y="${height - 8}" text-anchor="${index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}" font-family="Segoe UI, sans-serif" font-size="8.5" fill="#9a9b91">${escapeHtml(formatDate(point.date, { year: undefined }))}</text>`;
        }).join('')}
      </svg>
    </div>
  `;
}

async function renderDashboard(route) {
  const range = ['7d', '30d', '90d'].includes(route.query.range) ? route.query.range : '30d';
  const payload = await api(`/api/admin/dashboard?range=${range}`);
  const data = payload.data;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const rangeLabels = { '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days' };
  const taskItems = [
    { label: 'Orders awaiting fulfilment', sub: 'Pending, confirmed, or processing', count: data.tasks.unfulfilled, icon: 'orders', href: '#/orders?fulfillmentStatus=unfulfilled' },
    { label: 'Reviews to moderate', sub: 'Waiting for approval', count: data.tasks.pendingReviews, icon: 'reviews', href: '#/reviews?status=pending' },
    { label: 'New messages', sub: 'From the contact form', count: data.tasks.newMessages, icon: 'messages', href: '#/messages?status=new' },
    { label: 'Return requests', sub: 'Awaiting a decision', count: data.tasks.requestedReturns, icon: 'returns', href: '#/returns?status=requested' },
    { label: 'Low stock pieces', sub: 'At or below threshold', count: data.tasks.lowStock, icon: 'inventory', href: '#/inventory?filter=low' },
  ];
  const recentOrders = data.recentOrders.map((order) => [
    `<a class="row-link" href="#/orders/${order.id}">${escapeHtml(order.number)}</a><div class="cell-sub">${escapeHtml(order.customerName)}</div>`,
    `<span class="cell-sub">${formatDate(order.placedAt)}</span>`,
    `<span class="mono">${money(order.totalCents)}</span>`,
    statusBadge(order.status),
    statusBadge(order.paymentStatus),
  ]);
  view.innerHTML = `
    <div class="dash-head">
      <div>
        <div class="page-kicker"><span class="eyebrow">${escapeHtml(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))}</span></div>
        <h1>${greeting}, <em>${escapeHtml(state.me.name.split(' ')[0])}.</em></h1>
        <p>Here's how the basket is doing. ${rangeLabels[range]} · compared with the previous period.</p>
      </div>
      <div class="page-actions">
        <div class="range-tabs">
          ${['7d', '30d', '90d'].map((option) => `<a class="${range === option ? 'is-active' : ''}" href="${hashFor('/dashboard', { range: option })}">${option.replace('d', ' days')}</a>`).join('')}
        </div>
        <a class="btn btn-secondary" href="#/reports?range=${range}">${icon('chart')} Full report</a>
      </div>
    </div>

    <div class="kpi-grid">
      ${kpiCard({ label: 'Net revenue', value: money(data.metrics.revenueCents), iconName: 'money', change: data.metrics.changes.revenue, foot: 'vs previous period' })}
      ${kpiCard({ label: 'Orders', value: data.metrics.orders.toLocaleString(), iconName: 'orders', change: data.metrics.changes.orders, foot: 'vs previous period' })}
      ${kpiCard({ label: 'Customers', value: data.metrics.customers.toLocaleString(), iconName: 'users', change: data.metrics.changes.customers, foot: `${data.metrics.newCustomers} new this period` })}
      ${kpiCard({ label: 'Average order', value: money(data.metrics.aovCents), iconName: 'chart', change: data.metrics.changes.aov, foot: `${data.metrics.units} units sold` })}
    </div>

    <div class="dashboard-grid">
      <div class="stack">
        <section class="card">
          <div class="card-head">
            <div><h2>Revenue</h2><p>Net of refunds, excluding cancelled orders</p></div>
            <div class="chart-legend"><span><i class="legend-dot"></i> Revenue</span></div>
          </div>
          <div class="chart-stats">
            <div class="chart-stat"><strong>${money(data.metrics.revenueCents)}</strong><span>${rangeLabels[range]}</span></div>
            <div class="chart-stat"><strong>${data.metrics.orders}</strong><span>Orders</span></div>
            <div class="chart-stat"><strong>${money(data.metrics.aovCents)}</strong><span>Average order</span></div>
          </div>
          ${revenueChart(data.series)}
        </section>

        <section class="card">
          <div class="card-head"><div><h2>Recent orders</h2><p>The latest activity across the store</p></div><a class="card-link" href="#/orders">All orders ${icon('arrow')}</a></div>
          ${dataTable(
            [{ label: 'Order' }, { label: 'Date' }, { label: 'Total', align: 'right' }, { label: 'Status' }, { label: 'Payment' }],
            recentOrders,
            { title: 'No orders yet', text: 'Orders placed at checkout will appear here.' },
          )}
        </section>

        <section class="card">
          <div class="card-head"><div><h2>Latest activity</h2><p>Order events from the team and storefront</p></div></div>
          <div class="activity-list">
            ${data.activity.length ? data.activity.map((event) => `
              <a class="activity-item" href="#/orders/${event.orderId}">
                <span class="activity-dot">${icon(event.type === 'refunded' ? 'money' : event.type === 'note' ? 'edit' : 'orders')}</span>
                <div><p>${escapeHtml(event.message)}</p><small>${escapeHtml(event.orderNumber)} · ${event.staffName ? `${escapeHtml(event.staffName)} · ` : ''}${timeAgo(event.createdAt)}</small></div>
              </a>
            `).join('') : '<div class="search-empty">No activity yet.</div>'}
          </div>
        </section>
      </div>

      <div class="stack">
        <section class="card">
          <div class="card-head"><div><h2>Needs attention</h2><p>Small things worth tending to</p></div></div>
          <div class="task-list">
            ${taskItems.map((task) => `
              <a class="task-item" href="${task.href}">
                <span class="task-icon">${icon(task.icon)}</span>
                <span class="task-copy"><strong>${escapeHtml(task.label)}</strong><small>${escapeHtml(task.sub)}</small></span>
                <span class="task-count ${task.count ? 'is-urgent' : ''}">${task.count}</span>
              </a>
            `).join('')}
          </div>
        </section>

        <section class="card">
          <div class="card-head"><div><h2>Top products</h2><p>By revenue, ${rangeLabels[range].toLowerCase()}</p></div><a class="card-link" href="#/products">Catalog ${icon('arrow')}</a></div>
          <div class="top-list">
            ${data.topProducts.length ? data.topProducts.map((product) => `
              <div class="top-list-item">
                ${product.imageUrl ? `<img src="${escapeAttr(product.imageUrl)}" alt="">` : `<span class="thumb"></span>`}
                <div class="top-list-copy"><strong>${escapeHtml(product.name)}</strong><small>${product.qty} sold</small></div>
                <span class="top-list-value">${money(product.revenueCents)}</span>
              </div>
            `).join('') : '<div class="search-empty">No product sales in this period.</div>'}
          </div>
        </section>

        <section class="card">
          <div class="card-head"><div><h2>Low stock</h2><p>Pieces close to selling out</p></div><a class="card-link" href="#/inventory?filter=low">Inventory ${icon('arrow')}</a></div>
          <div class="top-list">
            ${data.lowStock.length ? data.lowStock.map((product) => `
              <a class="top-list-item" href="#/inventory?search=${encodeURIComponent(product.sku)}">
                ${product.imageUrl ? `<img src="${escapeAttr(product.imageUrl)}" alt="">` : ''}
                <div class="top-list-copy"><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.sku)}</small></div>
                <span class="badge badge-low">${product.stock} left</span>
              </a>
            `).join('') : '<div class="search-empty">Everything is comfortably in stock.</div>'}
          </div>
        </section>
      </div>
    </div>
  `;
}

async function renderReports(route) {
  const range = ['7d', '30d', '90d', '12m'].includes(route.query.range) ? route.query.range : '30d';
  const payload = await api(`/api/admin/reports?range=${range}`);
  const data = payload.data;
  const labels = { '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days', '12m': 'Last 12 months' };
  const paymentMax = Math.max(1, ...data.paymentMethods.map((method) => method.revenueCents));
  const statusTotal = Math.max(1, Object.values(data.statusSplit).reduce((sum, count) => sum + count, 0));
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Analytics',
      title: 'Reports',
      description: 'A clear view of sales, products, customers, payments, and the health of your inventory.',
      actions: `
        <div class="range-tabs">
          ${['7d', '30d', '90d', '12m'].map((option) => `<a class="${range === option ? 'is-active' : ''}" href="${hashFor('/reports', { range: option })}">${option === '12m' ? '12 months' : option.replace('d', ' days')}</a>`).join('')}
        </div>
        <button class="btn btn-secondary" id="print-report">${icon('printer')} Print</button>
      `,
    })}
    <div class="summary-pills">
      <span class="summary-pill"><span>Period</span><strong>${formatDate(data.range.start)} – ${formatDate(data.range.end)}</strong></span>
      <span class="summary-pill"><span>Gross sales</span><strong>${money(data.metrics.grossCents)}</strong></span>
      <span class="summary-pill"><span>Discounts</span><strong>${money(data.metrics.discountsCents)}</strong></span>
      <span class="summary-pill"><span>Tax collected</span><strong>${money(data.metrics.taxCents)}</strong></span>
    </div>

    <div class="kpi-grid">
      ${kpiCard({ label: 'Net revenue', value: money(data.metrics.revenueCents), iconName: 'money', change: data.changes.revenue, foot: 'vs previous period' })}
      ${kpiCard({ label: 'Orders', value: data.metrics.orders.toLocaleString(), iconName: 'orders', change: data.changes.orders, foot: 'vs previous period' })}
      ${kpiCard({ label: 'Average order', value: money(data.metrics.aovCents), iconName: 'chart', change: data.changes.aov, foot: 'vs previous period' })}
      ${kpiCard({ label: 'Units sold', value: data.metrics.units.toLocaleString(), iconName: 'box', change: data.changes.units, foot: 'vs previous period' })}
    </div>

    <section class="card" style="margin-bottom:18px">
      <div class="card-head">
        <div><h2>Sales over time</h2><p>${escapeHtml(labels[range])}</p></div>
        <div class="chart-legend"><span><i class="legend-dot"></i> Net revenue</span></div>
      </div>
      <div class="chart-stats">
        <div class="chart-stat"><strong>${money(data.metrics.revenueCents)}</strong><span>Net revenue</span></div>
        <div class="chart-stat"><strong>${money(data.metrics.refundsCents)}</strong><span>Refunded</span></div>
        <div class="chart-stat"><strong>${data.metrics.customers}</strong><span>Buying customers</span></div>
      </div>
      ${revenueChart(data.series)}
    </section>

    <div class="two-col" style="margin-bottom:18px">
      <section class="card">
        <div class="card-head"><div><h2>Top products</h2><p>Ranked by revenue</p></div></div>
        ${dataTable(
          [{ label: 'Product' }, { label: 'Units', align: 'right' }, { label: 'Revenue', align: 'right' }],
          data.topProducts.map((product) => [
            `<div class="product-cell">${product.imageUrl ? `<img class="thumb thumb--sm" src="${escapeAttr(product.imageUrl)}" alt="">` : ''}<div class="cell-main"><strong>${escapeHtml(product.name)}</strong></div></div>`,
            `<span class="mono">${product.qty}</span>`,
            `<span class="mono">${money(product.revenueCents)}</span>`,
          ]),
          { title: 'No product sales', text: 'No sales recorded in this period.' },
        )}
      </section>
      <section class="card">
        <div class="card-head"><div><h2>Payment mix</h2><p>Revenue by payment method</p></div></div>
        <div class="card-body" style="display:grid;gap:16px">
          ${data.paymentMethods.length ? data.paymentMethods.map((method) => `
            <div>
              <div style="display:flex;justify-content:space-between;gap:15px;font-size:10.5px;margin-bottom:5px"><span>${escapeHtml(titleCase(method.method))}</span><strong>${money(method.revenueCents)}</strong></div>
              <div class="usage-meter" style="width:100%;height:5px"><i style="width:${Math.round(method.revenueCents / paymentMax * 100)}%"></i></div>
              <div class="cell-sub">${method.orders} ${method.orders === 1 ? 'order' : 'orders'}</div>
            </div>
          `).join('') : '<div class="search-empty">No payments in this period.</div>'}
        </div>
      </section>
    </div>

    <div class="two-col" style="margin-bottom:18px">
      <section class="card">
        <div class="card-head"><div><h2>Top customers</h2><p>By net spend</p></div><a class="card-link" href="#/customers">All customers ${icon('arrow')}</a></div>
        ${dataTable(
          [{ label: 'Customer' }, { label: 'Orders', align: 'right' }, { label: 'Spend', align: 'right' }],
          data.topCustomers.map((customer) => [
            `<div class="cell-main"><a class="row-link" href="#/customers/${customer.customerId}">${escapeHtml(customer.name)}</a><small>${escapeHtml(customer.email)}</small></div>`,
            customer.orders,
            `<span class="mono">${money(customer.revenueCents)}</span>`,
          ]),
          { title: 'No customer data', text: 'Customer rankings appear after orders are placed.' },
        )}
      </section>
      <section class="card">
        <div class="card-head"><div><h2>Order status</h2><p>How orders ended the period</p></div></div>
        <div class="card-body" style="display:grid;gap:12px">
          ${Object.entries(data.statusSplit).length ? Object.entries(data.statusSplit).sort((a, b) => b[1] - a[1]).map(([status, count]) => `
            <div>
              <div style="display:flex;justify-content:space-between;gap:10px;font-size:10.5px;margin-bottom:4px"><span>${statusBadge(status)}</span><strong>${count}</strong></div>
              <div class="usage-meter" style="width:100%;height:4px"><i style="width:${Math.round(count / statusTotal * 100)}%"></i></div>
            </div>
          `).join('') : '<div class="search-empty">No orders in this period.</div>'}
        </div>
      </section>
    </div>

    <div class="${can('settings') ? 'two-col' : ''}">
      <section class="card">
        <div class="card-head"><div><h2>Inventory health</h2><p>Current snapshot</p></div>${can('catalog') ? `<a class="card-link" href="#/inventory">Manage ${icon('arrow')}</a>` : ''}</div>
        <div class="card-body">
          <div class="stat-inline" style="padding:0;border:0">
            <div><strong>${data.inventory.skus}</strong><span>SKUs</span></div>
            <div><strong>${data.inventory.units}</strong><span>Units</span></div>
            <div><strong>${money(data.inventory.costValueCents)}</strong><span>Cost value</span></div>
            <div><strong>${data.inventory.lowStock}</strong><span>Low stock</span></div>
          </div>
        </div>
      </section>
      ${can('settings') ? `<section class="card">
        <div class="card-head"><div><h2>Export data</h2><p>Download CSV files for accounting or analysis</p></div></div>
        <div class="card-body" style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn btn-secondary" href="/api/admin/export/orders?from=${dateInput(data.range.start)}&to=${dateInput(data.range.end)}">${icon('download')} Orders</a>
          <a class="btn btn-secondary" href="/api/admin/export/products">${icon('download')} Products</a>
          <a class="btn btn-secondary" href="/api/admin/export/customers">${icon('download')} Customers</a>
          <a class="btn btn-secondary" href="/api/admin/subscribers/export">${icon('download')} Subscribers</a>
        </div>
      </section>` : ''}
    </div>
  `;
  document.getElementById('print-report')?.addEventListener('click', () => window.print());
}

async function getCategories(force = false) {
  if (!force && state.categories) return state.categories;
  const payload = await api('/api/admin/categories');
  state.categories = payload.data;
  return state.categories;
}

function categoryOptions(categories, includeAll = true) {
  return [
    ...(includeAll ? [{ value: '', label: 'All categories' }] : [{ value: '', label: 'Uncategorized' }]),
    ...categories.map((category) => ({ value: category.id, label: category.name })),
  ];
}

function stockBadge(product) {
  if (product.stock <= 0) return '<span class="badge badge-cancelled">Out of stock</span>';
  if (product.stock <= product.lowStockThreshold) return `<span class="badge badge-low">Low · ${product.stock}</span>`;
  return `<span class="badge badge-active">${product.stock} in stock</span>`;
}

async function renderProducts(route) {
  const query = {
    search: route.query.search || '',
    status: route.query.status || '',
    category: route.query.category || '',
    stock: route.query.stock || '',
    page: route.query.page || '1',
  };
  const categories = await getCategories();
  const params = new URLSearchParams({ limit: '20', page: query.page });
  if (query.search) params.set('search', query.search);
  if (query.status) params.set('status', query.status);
  if (query.category) params.set('category', query.category);
  if (query.stock) params.set('stock', query.stock);
  const payload = await api(`/api/admin/products?${params.toString()}`);
  const products = payload.data;
  const summary = payload.summary || {};
  const counts = { active: summary.active || 0, draft: summary.draft || 0, archived: summary.archived || 0 };
  const rows = products.map((product) => [
    `<div class="product-cell">
      ${product.imageUrl ? `<img class="thumb" src="${escapeAttr(product.imageUrl)}" alt="">` : '<span class="thumb"></span>'}
      <div class="cell-main"><a class="row-link" href="#/products?search=${encodeURIComponent(product.sku)}">${escapeHtml(product.name)}</a><small>${escapeHtml(product.sku)}${product.featured ? ' · Featured' : ''}</small></div>
    </div>`,
    `<span class="cell-sub">${escapeHtml(product.category?.name || 'Uncategorized')}</span>`,
    `<div class="cell-main"><strong class="mono">${money(product.priceCents)}</strong>${product.comparePriceCents ? `<small>was ${money(product.comparePriceCents)}</small>` : ''}</div>`,
    stockBadge(product),
    statusBadge(product.status),
    `<span class="cell-sub">${formatDate(product.updatedAt)}</span>`,
    `<div class="actions">
      <button class="btn btn-sm btn-secondary" data-edit-product="${product.id}">${icon('edit')} Edit</button>
      <button class="icon-button" data-delete-product="${product.id}" aria-label="Delete ${escapeAttr(product.name)}" title="Delete product">${icon('trash')}</button>
    </div>`,
  ]);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Catalog',
      title: 'Products',
      description: 'Manage the basket, pricing, stock, imagery, and every detail customers see.',
      actions: `<button class="btn btn-primary" id="add-product">${icon('plus')} Add product</button>`,
    })}
    <div class="summary-pills">
      <a class="summary-pill ${!query.status ? 'is-active' : ''}" href="${hashFor('/products', { search: query.search, stock: query.stock, category: query.category })}">All <strong>${counts.active + counts.draft + counts.archived}</strong></a>
      <a class="summary-pill ${query.status === 'active' ? 'is-active' : ''}" href="${hashFor('/products', { status: 'active', search: query.search })}">Active <strong>${counts.active}</strong></a>
      <a class="summary-pill ${query.status === 'draft' ? 'is-active' : ''}" href="${hashFor('/products', { status: 'draft' })}">Drafts <strong>${counts.draft}</strong></a>
      <a class="summary-pill ${query.status === 'archived' ? 'is-active' : ''}" href="${hashFor('/products', { status: 'archived' })}">Archived <strong>${counts.archived}</strong></a>
    </div>
    <form id="product-filters" class="toolbar">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(query.search)}" placeholder="Search name, SKU, tags…"></div>
        <select class="filter-select" name="status">
          <option value="">All statuses</option>
          ${['active', 'draft', 'archived'].map((status) => `<option value="${status}" ${query.status === status ? 'selected' : ''}>${titleCase(status)}</option>`).join('')}
        </select>
        <select class="filter-select" name="category">
          ${categoryOptions(categories).map((option) => `<option value="${escapeAttr(option.value)}" ${String(option.value) === String(query.category) ? 'selected' : ''}>${escapeHtml(option.label)}</option>`).join('')}
        </select>
        <select class="filter-select" name="stock">
          <option value="">Any stock</option>
          <option value="low" ${query.stock === 'low' ? 'selected' : ''}>Low stock</option>
          <option value="out" ${query.stock === 'out' ? 'selected' : ''}>Out of stock</option>
        </select>
        <button class="btn btn-secondary btn-sm" type="submit">Filter</button>
        ${(query.search || query.status || query.category || query.stock) ? '<a class="btn btn-ghost btn-sm" href="#/products">Clear</a>' : ''}
      </div>
      <div class="toolbar-right"><span class="table-foot-info">${payload.pagination.total} ${payload.pagination.total === 1 ? 'product' : 'products'}</span></div>
    </form>
    <section class="card">
      ${dataTable(
        [{ label: 'Product' }, { label: 'Category' }, { label: 'Price' }, { label: 'Stock' }, { label: 'Status' }, { label: 'Updated' }, { label: 'Actions', align: 'right' }],
        rows,
        { title: 'No products found', text: 'Try clearing the filters or add your first product.' },
      )}
      ${pager(payload.pagination, '/products', { search: query.search, status: query.status, category: query.category, stock: query.stock })}
    </section>
  `;
  document.getElementById('add-product').addEventListener('click', () => openProductForm(null, categories));
  document.querySelectorAll('[data-edit-product]').forEach((button) => {
    button.addEventListener('click', () => openProductForm(Number(button.dataset.editProduct), categories));
  });
  document.querySelectorAll('[data-delete-product]').forEach((button) => {
    button.addEventListener('click', () => deleteProduct(Number(button.dataset.deleteProduct)));
  });
  document.getElementById('product-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/products', data);
  });
}

async function openProductForm(productId, categories) {
  let product = null;
  if (productId) {
    const payload = await api(`/api/admin/products/${productId}`);
    product = payload.data.product;
  }
  const gallery = product?.gallery?.join('\n') || '';
  const tags = product?.tags?.join(', ') || '';
  const body = `
    <div class="form-section">
      <div class="form-section-head"><h3>Basics</h3><p>The name and identity of this piece.</p></div>
      <div class="form-grid">
        ${field({ label: 'Product name', name: 'name', value: product?.name || '', required: true, span: 2, placeholder: 'e.g. Cloud Bunny Plush' })}
        ${field({ label: 'Slug', name: 'slug', value: product?.slug || '', placeholder: 'auto-generated if blank', hint: 'Used in the storefront URL.' })}
        ${field({ label: 'SKU', name: 'sku', value: product?.sku || '', placeholder: 'BB-TOY-001' })}
        ${field({ label: 'Category', name: 'categoryId', value: product?.categoryId || '', options: categoryOptions(categories, false) })}
        ${field({ label: 'Status', name: 'status', value: product?.status || 'draft', options: ['draft', 'active', 'archived'] })}
        ${field({ label: 'Badge', name: 'badge', value: product?.badge || '', placeholder: 'Bestseller, New, Limited…' })}
        ${field({ label: 'Weight (grams)', name: 'weightGrams', type: 'number', value: product?.weightGrams ?? 0, min: 0 })}
      </div>
    </div>
    <div class="form-section">
      <div class="form-section-head"><h3>Pricing & inventory</h3><p>Prices are in ${escapeHtml(state.me.currency || 'QAR')}. Inventory changes are logged.</p></div>
      <div class="form-grid">
        ${field({ label: 'Price', name: 'price', type: 'number', value: product ? dollars(product.priceCents) : '', required: true, min: 0, step: '0.01', placeholder: '0.00' })}
        ${field({ label: 'Compare-at price', name: 'comparePrice', type: 'number', value: product?.comparePriceCents ? dollars(product.comparePriceCents) : '', min: 0, step: '0.01', hint: 'Shown struck through when higher than price.' })}
        ${field({ label: 'Cost per unit', name: 'cost', type: 'number', value: product?.costCents ? dollars(product.costCents) : '', min: 0, step: '0.01', hint: 'Used for inventory value and margin.' })}
        ${field({ label: 'Stock', name: 'stock', type: 'number', value: product?.stock ?? 0, required: true, min: 0, step: '1' })}
        ${field({ label: 'Low stock threshold', name: 'lowStockThreshold', type: 'number', value: product?.lowStockThreshold ?? 5, min: 0, step: '1' })}
        <div class="field"><label>Featured</label><label class="checkbox"><input type="checkbox" name="featured" ${product?.featured ? 'checked' : ''}><span>Feature on the storefront home page</span></label></div>
      </div>
    </div>
    <div class="form-section">
      <div class="form-section-head"><h3>Story & details</h3><p>Describe the piece and what makes it lovely.</p></div>
      <div class="form-grid">
        ${field({ label: 'Description', name: 'description', type: 'textarea', value: product?.description || '', span: 2, rows: 4, placeholder: 'A short, evocative description…' })}
        ${field({ label: 'Details & materials', name: 'details', type: 'textarea', value: product?.details || '', span: 2, rows: 4, placeholder: 'Dimensions, materials, care…' })}
        ${field({ label: 'Tags', name: 'tags', value: tags, span: 2, placeholder: 'toys, wooden, gift', hint: 'Comma-separated. Used in storefront search.' })}
      </div>
    </div>
    <div class="form-section">
      <div class="form-section-head"><h3>Media</h3><p>The primary image appears in grids and at checkout.</p></div>
      <div class="form-grid">
        ${imageField({ value: product?.imageUrl || '', label: 'Primary image' })}
        ${field({ label: 'Gallery image URLs', name: 'gallery', type: 'textarea', value: gallery, span: 2, rows: 3, placeholder: 'One image URL per line', hint: 'Upload images from the media library and paste the URLs here.' })}
      </div>
    </div>
    <div class="form-section">
      <div class="form-section-head"><h3>Search engine listing</h3><p>Optional metadata for search results.</p></div>
      <div class="form-grid">
        ${field({ label: 'SEO title', name: 'seoTitle', value: product?.seoTitle || '', span: 2, placeholder: 'Product name | Broad Basket' })}
        ${field({ label: 'SEO description', name: 'seoDescription', type: 'textarea', value: product?.seoDescription || '', span: 2, rows: 2 })}
      </div>
    </div>
  `;
  formModal({
    title: product ? 'Edit product' : 'Add product',
    subtitle: product ? `Editing ${product.name}` : 'Create a new little joy for the basket.',
    body,
    size: 'xl',
    submitLabel: product ? 'Save product' : 'Create product',
    onMount: (bodyEl) => wireImageField(bodyEl),
    onSubmit: async (data, form) => {
      if (!data.name?.trim()) throw new Error('Product name is required.');
      if (data.price === '' || Number(data.price) < 0) throw new Error('Enter a valid price.');
      const body = {
        name: data.name.trim(),
        slug: data.slug.trim(),
        sku: data.sku.trim(),
        categoryId: data.categoryId ? Number(data.categoryId) : null,
        status: data.status,
        badge: data.badge,
        weightGrams: Number(data.weightGrams) || 0,
        priceCents: toCents(data.price),
        comparePriceCents: toCents(data.comparePrice),
        costCents: toCents(data.cost),
        stock: Number(data.stock) || 0,
        lowStockThreshold: Number(data.lowStockThreshold) || 0,
        featured: form.querySelector('[name="featured"]').checked,
        description: data.description,
        details: data.details,
        tags: data.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
        imageUrl: data.imageUrl,
        gallery: data.gallery.split('\n').map((url) => url.trim()).filter(Boolean),
        seoTitle: data.seoTitle,
        seoDescription: data.seoDescription,
      };
      if (product) await api(`/api/admin/products/${product.id}`, { method: 'PATCH', body });
      else await api('/api/admin/products', { method: 'POST', body });
      state.categories = null;
      toast(product ? 'Product saved.' : 'Product created.');
      await renderRoute();
    },
  });
}

async function deleteProduct(id) {
  const confirmed = await confirmAction({
    title: 'Delete this product?',
    message: 'If the product appears in existing orders it will be archived instead, preserving order history.',
    confirmLabel: 'Delete product',
  });
  if (!confirmed) return;
  try {
    const payload = await api(`/api/admin/products/${id}`, { method: 'DELETE' });
    toast(payload.data.message);
    await renderRoute();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function renderCategories() {
  const categories = await getCategories(true);
  const rows = categories.map((category) => [
    `<div class="product-cell">${category.imageUrl ? `<img class="thumb" src="${escapeAttr(category.imageUrl)}" alt="">` : '<span class="thumb"></span>'}<div class="cell-main"><strong>${escapeHtml(category.name)}</strong><small>/${escapeHtml(category.slug)}</small></div></div>`,
    `<span class="cell-sub">${escapeHtml(category.description || '—')}</span>`,
    `<span class="badge badge-neutral no-dot">${category.productCount} ${category.productCount === 1 ? 'product' : 'products'}</span>`,
    category.sortOrder,
    statusBadge(category.status),
    `<div class="actions"><button class="btn btn-sm btn-secondary" data-edit-category="${category.id}">${icon('edit')} Edit</button><button class="icon-button" data-delete-category="${category.id}" aria-label="Delete category">${icon('trash')}</button></div>`,
  ]);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Catalog',
      title: 'Categories',
      description: 'Organize the basket into the three little worlds customers browse.',
      actions: `<button class="btn btn-primary" id="add-category">${icon('plus')} Add category</button>`,
    })}
    <section class="card">
      ${dataTable(
        [{ label: 'Category' }, { label: 'Description' }, { label: 'Products' }, { label: 'Sort' }, { label: 'Status' }, { label: 'Actions', align: 'right' }],
        rows,
        { title: 'No categories yet', text: 'Add a category to begin organizing your catalog.' },
      )}
    </section>
  `;
  document.getElementById('add-category').addEventListener('click', () => openCategoryForm(null));
  document.querySelectorAll('[data-edit-category]').forEach((button) => {
    const category = categories.find((entry) => entry.id === Number(button.dataset.editCategory));
    button.addEventListener('click', () => openCategoryForm(category));
  });
  document.querySelectorAll('[data-delete-category]').forEach((button) => {
    button.addEventListener('click', () => deleteCategory(Number(button.dataset.deleteCategory)));
  });
}

function openCategoryForm(category) {
  formModal({
    title: category ? 'Edit category' : 'Add category',
    body: `
      <div class="form-grid">
        ${field({ label: 'Name', name: 'name', value: category?.name || '', required: true, span: 2, placeholder: "e.g. Kids' Toys" })}
        ${field({ label: 'Slug', name: 'slug', value: category?.slug || '', placeholder: 'auto-generated if blank' })}
        ${field({ label: 'Status', name: 'status', value: category?.status || 'active', options: ['active', 'hidden'] })}
        ${field({ label: 'Description', name: 'description', type: 'textarea', value: category?.description || '', span: 2, rows: 3 })}
        ${imageField({ value: category?.imageUrl || '', label: 'Category image' })}
        ${field({ label: 'Sort order', name: 'sortOrder', type: 'number', value: category?.sortOrder ?? 0, min: 0, step: 1 })}
        ${field({ label: 'SEO title', name: 'seoTitle', value: category?.seoTitle || '' })}
        ${field({ label: 'SEO description', name: 'seoDescription', type: 'textarea', value: category?.seoDescription || '', rows: 2 })}
      </div>
    `,
    submitLabel: category ? 'Save category' : 'Create category',
    onMount: (bodyEl) => wireImageField(bodyEl),
    onSubmit: async (data) => {
      if (!data.name?.trim()) throw new Error('Category name is required.');
      const body = {
        name: data.name.trim(), slug: data.slug.trim(), status: data.status,
        description: data.description, imageUrl: data.imageUrl, sortOrder: Number(data.sortOrder) || 0,
        seoTitle: data.seoTitle, seoDescription: data.seoDescription,
      };
      if (category) await api(`/api/admin/categories/${category.id}`, { method: 'PATCH', body });
      else await api('/api/admin/categories', { method: 'POST', body });
      state.categories = null;
      toast(category ? 'Category saved.' : 'Category created.');
      await renderRoute();
    },
  });
}

async function deleteCategory(id) {
  const confirmed = await confirmAction({ title: 'Delete this category?', message: 'Categories can only be deleted when they have no products. This cannot be undone.', confirmLabel: 'Delete category' });
  if (!confirmed) return;
  try {
    await api(`/api/admin/categories/${id}`, { method: 'DELETE' });
    state.categories = null;
    toast('Category deleted.');
    await renderRoute();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function inventoryStatus(product) {
  if (product.stock <= 0) return '<span class="badge badge-cancelled">Out of stock</span>';
  if (product.stock <= product.lowStockThreshold) return `<span class="badge badge-low">Low stock</span>`;
  return '<span class="badge badge-active">In stock</span>';
}

async function renderInventory(route) {
  const tab = route.query.tab === 'logs' ? 'logs' : 'stock';
  const filter = route.query.filter || '';
  const query = { search: route.query.search || '', filter, category: route.query.category || '', page: route.query.page || '1', reason: route.query.reason || '' };
  const categories = await getCategories();
  if (tab === 'logs') {
    const params = new URLSearchParams({ limit: '25', page: query.page });
    if (query.reason) params.set('reason', query.reason);
    const payload = await api(`/api/admin/inventory/logs?${params.toString()}`);
    const rows = payload.data.map((log) => [
      `<div class="cell-main"><strong>${escapeHtml(log.productName)}</strong><small>${escapeHtml(log.sku)}</small></div>`,
      `<span class="badge ${log.delta > 0 ? 'badge-active' : 'badge-cancelled'} no-dot">${log.delta > 0 ? '+' : ''}${log.delta}</span>`,
      `<span class="mono">${log.stockAfter}</span>`,
      `<span class="cell-sub">${escapeHtml(titleCase(log.reason))}</span>`,
      `<span class="cell-sub">${escapeHtml(log.note || '—')}</span>`,
      `<span class="cell-sub">${escapeHtml(log.staffName || 'System')}</span>`,
      `<span class="cell-sub">${formatDateTime(log.createdAt)}</span>`,
    ]);
    view.innerHTML = `
      ${pageHeader({
        kicker: 'Catalog',
        title: 'Inventory',
        description: 'Track every unit, understand stock value, and keep an auditable record of every movement.',
        actions: `<a class="btn btn-secondary" href="#/inventory">${icon('inventory')} Stock levels</a>`,
      })}
      <div class="segmented" style="margin-bottom:16px">
        <a href="#/inventory">Stock levels</a>
        <a class="is-active" href="#/inventory?tab=logs">Movement log</a>
      </div>
      <form class="toolbar" id="log-filters">
        <div class="toolbar-left">
          <select class="filter-select" name="reason">
            <option value="">All reasons</option>
            ${['opening_stock', 'received', 'sale', 'order', 'restock', 'adjustment', 'damaged', 'theft', 'return', 'recount', 'product_edit', 'other'].map((reason) => `<option value="${reason}" ${query.reason === reason ? 'selected' : ''}>${titleCase(reason)}</option>`).join('')}
          </select>
          <button class="btn btn-secondary btn-sm" type="submit">Filter</button>
          ${query.reason ? '<a class="btn btn-ghost btn-sm" href="#/inventory?tab=logs">Clear</a>' : ''}
        </div>
      </form>
      <section class="card">
        ${dataTable(
          [{ label: 'Product' }, { label: 'Change' }, { label: 'Stock after' }, { label: 'Reason' }, { label: 'Note' }, { label: 'By' }, { label: 'When' }],
          rows,
          { title: 'No inventory movements', text: 'Stock changes will appear here as orders are placed and inventory is adjusted.' },
        )}
        ${pager(payload.pagination, '/inventory', { tab: 'logs', reason: query.reason })}
      </section>
    `;
    document.getElementById('log-filters').addEventListener('submit', (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.currentTarget).entries());
      location.hash = hashFor('/inventory', { tab: 'logs', reason: data.reason });
    });
    return;
  }

  const params = new URLSearchParams();
  if (query.search) params.set('search', query.search);
  if (query.filter) params.set('filter', query.filter);
  if (query.category) params.set('category', query.category);
  const payload = await api(`/api/admin/inventory?${params.toString()}`);
  const summary = payload.summary;
  const rows = payload.data.map((product) => [
    `<div class="product-cell">${product.imageUrl ? `<img class="thumb" src="${escapeAttr(product.imageUrl)}" alt="">` : '<span class="thumb"></span>'}<div class="cell-main"><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.sku)}</small></div></div>`,
    `<span class="cell-sub">${escapeHtml(product.category?.name || '—')}</span>`,
    `<div class="cell-main"><strong>${product.stock}</strong><small>threshold ${product.lowStockThreshold}</small></div>`,
    inventoryStatus(product),
    `<span class="mono">${money(product.inventoryValueCents)}</span>`,
    `<span class="cell-sub">${escapeHtml(product.stockStatus?.replaceAll('_', ' '))}</span>`,
    `<div class="actions"><button class="btn btn-sm btn-secondary" data-adjust-stock="${product.id}" data-stock="${product.stock}" data-name="${escapeAttr(product.name)}">${icon('edit')} Adjust</button></div>`,
  ]);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Catalog',
      title: 'Inventory',
      description: 'Track every unit, understand stock value, and keep an auditable record of every movement.',
      actions: `<a class="btn btn-secondary" href="#/inventory?tab=logs">${icon('audit')} Movement log</a>`,
    })}
    <div class="kpi-grid">
      ${kpiCard({ label: 'SKUs tracked', value: summary.skuCount, iconName: 'box', foot: 'active products' })}
      ${kpiCard({ label: 'Units on hand', value: summary.units.toLocaleString(), iconName: 'inventory', foot: 'across all products' })}
      ${kpiCard({ label: 'Inventory cost', value: money(summary.costValueCents), iconName: 'money', foot: 'at current unit cost' })}
      ${kpiCard({ label: 'Needs attention', value: summary.lowStock + summary.outOfStock, iconName: 'alert', foot: `${summary.lowStock} low · ${summary.outOfStock} out` })}
    </div>
    <div class="segmented" style="margin-bottom:16px">
      <a class="is-active" href="#/inventory">Stock levels</a>
      <a href="#/inventory?tab=logs">Movement log</a>
    </div>
    <form class="toolbar" id="inventory-filters">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(query.search)}" placeholder="Search product or SKU…"></div>
        <select class="filter-select" name="filter">
          <option value="">All stock</option>
          <option value="low" ${query.filter === 'low' ? 'selected' : ''}>Low stock</option>
          <option value="out" ${query.filter === 'out' ? 'selected' : ''}>Out of stock</option>
        </select>
        <select class="filter-select" name="category">
          ${categoryOptions(categories).map((option) => `<option value="${escapeAttr(option.value)}" ${String(option.value) === String(query.category) ? 'selected' : ''}>${escapeHtml(option.label)}</option>`).join('')}
        </select>
        <button class="btn btn-secondary btn-sm" type="submit">Filter</button>
        ${(query.search || query.filter || query.category) ? '<a class="btn btn-ghost btn-sm" href="#/inventory">Clear</a>' : ''}
      </div>
    </form>
    <section class="card">
      ${dataTable(
        [{ label: 'Product' }, { label: 'Category' }, { label: 'Stock' }, { label: 'Status' }, { label: 'Cost value', align: 'right' }, { label: 'State' }, { label: 'Actions', align: 'right' }],
        rows,
        { title: 'No inventory items', text: 'Add products to start tracking inventory.' },
      )}
    </section>
  `;
  document.getElementById('inventory-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/inventory', data);
  });
  document.querySelectorAll('[data-adjust-stock]').forEach((button) => {
    button.addEventListener('click', () => openStockAdjust(Number(button.dataset.adjustStock), Number(button.dataset.stock), button.dataset.name));
  });
}

function openStockAdjust(productId, stock, name) {
  formModal({
    title: 'Adjust stock',
    subtitle: `${name} · currently ${stock} units`,
    body: `
      <div class="notice" style="margin-bottom:15px">${icon('alert')}<div>Stock adjustments are recorded in the movement log with your name and the reason. Use a negative number to remove stock.</div></div>
      <div class="form-grid">
        ${field({ label: 'Change', name: 'delta', type: 'number', value: '', required: true, step: 1, placeholder: 'e.g. 12 or -3', hint: `New stock will be ${stock} plus this number.` })}
        ${field({ label: 'Reason', name: 'reason', value: 'received', options: [
          { value: 'received', label: 'Stock received' }, { value: 'adjustment', label: 'Manual adjustment' },
          { value: 'damaged', label: 'Damaged' }, { value: 'theft', label: 'Lost or stolen' },
          { value: 'return', label: 'Customer return' }, { value: 'recount', label: 'Stock recount' },
          { value: 'other', label: 'Other' },
        ] })}
        ${field({ label: 'Note', name: 'note', type: 'textarea', value: '', span: 2, rows: 3, placeholder: 'Optional context for the team' })}
      </div>
    `,
    submitLabel: 'Apply adjustment',
    onSubmit: async (data) => {
      const delta = Number(data.delta);
      if (!Number.isInteger(delta) || delta === 0) throw new Error('Enter a non-zero whole number.');
      if (stock + delta < 0) throw new Error(`Only ${stock} units are available.`);
      await api(`/api/admin/inventory/${productId}/adjust`, { method: 'POST', body: { delta, reason: data.reason, note: data.note } });
      toast('Inventory adjusted.');
      await renderRoute();
    },
  });
}

async function renderOrders(route) {
  const query = {
    search: route.query.search || '',
    status: route.query.status || '',
    paymentStatus: route.query.paymentStatus || '',
    fulfillmentStatus: route.query.fulfillmentStatus || '',
    from: route.query.from || '',
    to: route.query.to || '',
    page: route.query.page || '1',
  };
  const params = new URLSearchParams({ limit: '20', page: query.page, sort: 'newest' });
  for (const [key, value] of Object.entries(query)) if (key !== 'page' && value) params.set(key, value);
  const payload = await api(`/api/admin/orders?${params.toString()}`);
  const summary = payload.summary || {};
  const rows = payload.data.map((order) => [
    `<div class="cell-main"><a class="row-link" href="#/orders/${order.id}">${escapeHtml(order.number)}</a><small>${order.itemCount} ${order.itemCount === 1 ? 'item' : 'items'}${order.returnCount ? ` · ${order.returnCount} return` : ''}</small></div>`,
    `<div class="cell-main"><strong>${escapeHtml(order.customerName)}</strong><small>${escapeHtml(order.email)}</small></div>`,
    `<span class="cell-sub nowrap">${formatDate(order.placedAt)}</span>`,
    `<span class="mono">${money(order.totalCents)}</span>`,
    statusBadge(order.paymentStatus),
    statusBadge(order.fulfillmentStatus),
    statusBadge(order.status),
    `<div class="actions"><a class="btn btn-sm btn-secondary" href="#/orders/${order.id}">${icon('eye')} View</a></div>`,
  ]);
  const exportParams = new URLSearchParams();
  if (query.status) exportParams.set('status', query.status);
  if (query.from) exportParams.set('from', query.from);
  if (query.to) exportParams.set('to', query.to);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Commerce',
      title: 'Orders',
      description: 'Every order, from first payment to delivery. Open an order to manage fulfilment, payments, refunds, and notes.',
      actions: `<a class="btn btn-secondary" href="/api/admin/export/orders?${exportParams.toString()}">${icon('download')} Export CSV</a>`,
    })}
    <div class="summary-pills">
      <a class="summary-pill ${!query.status ? 'is-active' : ''}" href="${hashFor('/orders', { search: query.search })}">All <strong>${Object.values(summary).reduce((sum, count) => sum + count, 0)}</strong></a>
      ${['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'].map((status) => `
        <a class="summary-pill ${query.status === status ? 'is-active' : ''}" href="${hashFor('/orders', { status })}">${titleCase(status)} <strong>${summary[status] || 0}</strong></a>
      `).join('')}
    </div>
    <form class="toolbar" id="order-filters">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(query.search)}" placeholder="Order, customer, email…"></div>
        <select class="filter-select" name="status">
          <option value="">All statuses</option>
          ${['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'].map((status) => `<option value="${status}" ${query.status === status ? 'selected' : ''}>${titleCase(status)}</option>`).join('')}
        </select>
        <select class="filter-select" name="paymentStatus">
          <option value="">Any payment</option>
          ${['pending', 'paid', 'partially_refunded', 'refunded', 'failed'].map((status) => `<option value="${status}" ${query.paymentStatus === status ? 'selected' : ''}>${titleCase(status)}</option>`).join('')}
        </select>
        <select class="filter-select" name="fulfillmentStatus">
          <option value="">Any fulfilment</option>
          ${['unfulfilled', 'partially_fulfilled', 'fulfilled'].map((status) => `<option value="${status}" ${query.fulfillmentStatus === status ? 'selected' : ''}>${titleCase(status)}</option>`).join('')}
        </select>
        <input class="filter-select" type="date" name="from" value="${escapeAttr(query.from)}" aria-label="From date">
        <input class="filter-select" type="date" name="to" value="${escapeAttr(query.to)}" aria-label="To date">
        <button class="btn btn-secondary btn-sm" type="submit">Filter</button>
        ${(query.search || query.status || query.paymentStatus || query.fulfillmentStatus || query.from || query.to) ? '<a class="btn btn-ghost btn-sm" href="#/orders">Clear</a>' : ''}
      </div>
    </form>
    <section class="card">
      ${dataTable(
        [{ label: 'Order' }, { label: 'Customer' }, { label: 'Date' }, { label: 'Total', align: 'right' }, { label: 'Payment' }, { label: 'Fulfilment' }, { label: 'Status' }, { label: 'Actions', align: 'right' }],
        rows,
        { title: 'No orders found', text: 'Try a different filter, or orders will appear here after checkout.' },
      )}
      ${pager(payload.pagination, '/orders', query)}
    </section>
  `;
  document.getElementById('order-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/orders', data);
  });
}

async function renderOrderDetail(route) {
  const payload = await api(`/api/admin/orders/${route.id}`);
  const detail = payload.data;
  const { order, customer, events, payments, refunds, returns, balanceDueCents } = detail;
  const terminal = ['cancelled', 'refunded'].includes(order.status);
  const statusOptions = [...['pending', 'confirmed', 'processing', 'shipped', 'delivered'], ...(terminal ? [order.status] : [])];
  const items = order.items.map((item) => `
    <div class="order-line">
      ${item.imageUrl ? `<img src="${escapeAttr(item.imageUrl)}" alt="">` : '<span></span>'}
      <div><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.sku)} · ${money(item.unitPriceCents)} each</p></div>
      <span class="qty">×${item.qty}</span>
      <span class="line-total">${money(item.totalCents)}</span>
    </div>
  `).join('');
  const eventList = events.length ? events.map((event) => `
    <div class="timeline-item ${['order_placed', 'fulfilled', 'refunded', 'status_changed'].includes(event.type) ? 'is-key' : ''}">
      <span class="timeline-dot"></span>
      <div class="timeline-copy"><p>${escapeHtml(event.message)}</p><small>${event.staffName ? `${escapeHtml(event.staffName)} · ` : ''}${formatDateTime(event.createdAt)}</small></div>
    </div>
  `).join('') : '<div class="search-empty">No activity yet.</div>';
  const paymentRows = [
    ...payments.map((payment) => `<div class="detail-row"><span>${escapeHtml(titleCase(payment.provider))}${payment.reference ? ` · ${escapeHtml(payment.reference)}` : ''}<br><small>${formatDateTime(payment.createdAt)}</small></span><span>${money(payment.amountCents)}<br><small>${statusBadge(payment.status)}</small></span></div>`),
    ...refunds.map((refund) => `<div class="detail-row"><span>Refund<br><small>${formatDateTime(refund.createdAt)}</small></span><span style="color:var(--danger)">−${money(refund.amountCents)}<br><small>${escapeHtml(refund.reason || '')}</small></span></div>`),
  ].join('') || '<div class="search-empty">No payments recorded yet.</div>';
  const returnList = returns.map((entry) => `<div class="detail-row"><span>Return #${entry.id} · ${formatDate(entry.createdAt)}<br><small>${escapeHtml(entry.reason)}</small></span><span>${statusBadge(entry.status)}</span></div>`).join('');
  view.innerHTML = `
    <div class="order-head">
      <div>
        <a class="btn btn-ghost btn-sm" href="#/orders" style="margin-left:-8px;margin-bottom:9px">${icon('arrowLeft')} All orders</a>
        <h1>${escapeHtml(order.number)} ${statusBadge(order.status)} ${statusBadge(order.paymentStatus)}</h1>
        <p>Placed ${formatDateTime(order.placedAt)} · ${order.itemCount} ${order.itemCount === 1 ? 'item' : 'items'} · ${escapeHtml(order.shippingMethod)}</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-secondary" id="print-invoice">${icon('printer')} Invoice</button>
        <button class="btn btn-secondary" id="create-return">${icon('returns')} Return</button>
        ${!terminal ? `<button class="btn btn-secondary" id="refund-order">${icon('money')} Refund</button><button class="btn btn-danger-ghost" id="cancel-order">Cancel order</button>` : ''}
      </div>
    </div>

    <div class="order-detail-grid">
      <div class="stack">
        <section class="card">
          <div class="card-head"><div><h2>Items</h2><p>${order.itemCount} ${order.itemCount === 1 ? 'piece' : 'pieces'} in this order</p></div>${returns.length ? `<span class="badge badge-returned">${returns.length} return${returns.length === 1 ? '' : 's'}</span>` : ''}</div>
          <div class="order-lines">${items}</div>
          <div class="total-list">
            <div><span>Subtotal</span><span>${money(order.subtotalCents)}</span></div>
            ${order.discountCents ? `<div><span>Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ''}</span><span>−${money(order.discountCents)}</span></div>` : ''}
            <div><span>Shipping · ${escapeHtml(order.shippingMethod)}</span><span>${order.shippingCents === 0 ? 'Free' : money(order.shippingCents)}</span></div>
            <div><span>Tax</span><span>${money(order.taxCents)}</span></div>
            ${order.refundedCents ? `<div><span>Refunded</span><span>−${money(order.refundedCents)}</span></div>` : ''}
            <div class="grand"><span>Total</span><span>${money(order.totalCents)}</span></div>
          </div>
        </section>

        <section class="card">
          <div class="card-head"><div><h2>Timeline</h2><p>Every event on this order</p></div></div>
          <div class="card-body">
            <div class="timeline">${eventList}</div>
            <form class="note-form" id="order-note-form">
              <input name="message" placeholder="Add an internal note for the team…" required maxlength="2000" aria-label="Internal note">
              <button class="btn btn-secondary btn-sm" type="submit">${icon('plus')} Add</button>
            </form>
          </div>
        </section>

        ${returns.length ? `<section class="card"><div class="card-head"><div><h2>Returns</h2><p>Linked to this order</p></div><a class="card-link" href="#/returns?search=${encodeURIComponent(order.number)}">Manage ${icon('arrow')}</a></div><div class="card-body">${returnList}</div></section>` : ''}

        <section class="card">
          <div class="card-head"><div><h2>Manage order</h2><p>Update status, fulfilment, tracking, and internal notes</p></div></div>
          <div class="card-body">
            <form id="order-status-form" class="status-form">
              <div class="form-grid">
                ${field({ label: 'Order status', name: 'status', value: order.status, options: statusOptions, disabled: terminal })}
                ${field({ label: 'Payment status', name: 'paymentStatus', value: order.paymentStatus, options: ['pending', 'paid', 'partially_refunded', 'refunded', 'failed'] })}
                ${field({ label: 'Fulfilment status', name: 'fulfillmentStatus', value: order.fulfillmentStatus, options: ['unfulfilled', 'partially_fulfilled', 'fulfilled'] })}
                ${field({ label: 'Carrier', name: 'carrier', value: order.carrier, placeholder: 'UPS, FedEx, DHL…' })}
                ${field({ label: 'Tracking number', name: 'trackingNumber', value: order.trackingNumber })}
                ${field({ label: 'Tracking URL', name: 'trackingUrl', value: order.trackingUrl, placeholder: 'https://…' })}
                ${field({ label: 'Internal notes', name: 'adminNotes', type: 'textarea', value: order.adminNotes, span: 2, rows: 3, placeholder: 'Notes visible only to the team' })}
              </div>
              <div class="form-actions" style="margin-top:4px;padding-top:12px"><button class="btn btn-primary" type="submit">${icon('check')} Save order</button></div>
            </form>
          </div>
        </section>
      </div>

      <div class="stack">
        <section class="card">
          <div class="card-head"><div><h2>Customer</h2></div>${customer ? `<a class="card-link" href="#/customers/${customer.id}">Profile ${icon('arrow')}</a>` : ''}</div>
          <div class="card-body">
            <div class="customer-hero" style="margin-bottom:14px">
              <span class="customer-avatar" style="width:42px;height:42px;font-size:13px">${initials(order.customerName)}</span>
              <div><h3 style="font-size:13px;font-weight:600">${escapeHtml(order.customerName)}</h3><p><a class="link-quiet" href="mailto:${escapeAttr(order.email)}">${escapeHtml(order.email)}</a></p></div>
            </div>
            <div class="detail-list">
              <div class="detail-row"><span>Phone</span><span>${escapeHtml(order.phone || '—')}</span></div>
              <div class="detail-row"><span>Orders</span><span>${customer?.orderCount ?? 1}</span></div>
              <div class="detail-row"><span>Lifetime value</span><span>${money(customer?.totalSpentCents || order.totalCents)}</span></div>
              <div class="detail-row"><span>Customer since</span><span>${customer ? formatDate(customer.createdAt) : 'Guest'}</span></div>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-head"><div><h2>Shipping</h2></div></div>
          <div class="card-body">
            <div class="address-block">
              <strong>${escapeHtml(order.shippingAddress.name || order.customerName)}</strong><br>
              ${escapeHtml(order.shippingAddress.line1 || '')}${order.shippingAddress.line2 ? `<br>${escapeHtml(order.shippingAddress.line2)}` : ''}<br>
              ${escapeHtml(order.shippingAddress.city || '')}${order.shippingAddress.state ? `, ${escapeHtml(order.shippingAddress.state)}` : ''} ${escapeHtml(order.shippingAddress.postalCode || '')}<br>
              ${escapeHtml(order.shippingAddress.country || '')}
            </div>
            <div class="divider"></div>
            <div class="detail-list">
              <div class="detail-row"><span>Method</span><span>${escapeHtml(order.shippingMethod)}</span></div>
              <div class="detail-row"><span>Carrier</span><span>${escapeHtml(order.carrier || 'Not set')}</span></div>
              <div class="detail-row"><span>Tracking</span><span>${order.trackingNumber ? escapeHtml(order.trackingNumber) : 'Not set'}</span></div>
            </div>
            ${order.notes ? `<div class="notice" style="margin-top:12px">${icon('mail')}<div><strong>Customer note:</strong> ${escapeHtml(order.notes)}</div></div>` : ''}
          </div>
        </section>

        <section class="card">
          <div class="card-head"><div><h2>Payment</h2></div><button class="card-link" id="record-payment" type="button">Record payment</button></div>
          <div class="card-body">
            <div class="detail-list">
              <div class="detail-row"><span>Total</span><span>${money(order.totalCents)}</span></div>
              <div class="detail-row"><span>Paid</span><span>${money(detail.paidCents)}</span></div>
              <div class="detail-row"><span>Refunded</span><span>${money(order.refundedCents)}</span></div>
              <div class="detail-row"><span>Balance due</span><span style="color:${balanceDueCents > 0 ? 'var(--danger)' : 'var(--success)'}">${money(balanceDueCents)}</span></div>
            </div>
            <div class="divider"></div>
            ${paymentRows}
          </div>
        </section>
      </div>
    </div>
  `;

  document.getElementById('print-invoice').addEventListener('click', () => printInvoice(detail));
  document.getElementById('create-return').addEventListener('click', () => openNewReturn(detail));
  document.getElementById('refund-order')?.addEventListener('click', () => openRefundModal(detail));
  document.getElementById('cancel-order')?.addEventListener('click', () => openCancelOrder(detail));
  document.getElementById('record-payment').addEventListener('click', () => openRecordPayment(detail));
  document.getElementById('order-status-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<span>Saving…</span>';
    try {
      const data = Object.fromEntries(new FormData(form).entries());
      await api(`/api/admin/orders/${order.id}`, { method: 'PATCH', body: data });
      toast('Order updated.');
      await renderRoute();
    } catch (error) {
      toast(error.message, 'error');
      button.disabled = false;
      button.innerHTML = original;
    }
  });
  document.getElementById('order-note-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const message = form.querySelector('[name="message"]').value.trim();
    if (!message) return;
    try {
      await api(`/api/admin/orders/${order.id}/notes`, { method: 'POST', body: { message } });
      toast('Note added.');
      await renderRoute();
    } catch (error) {
      toast(error.message, 'error');
    }
  });
}

async function openRefundModal(detail) {
  const remaining = detail.order.totalCents - detail.order.refundedCents;
  formModal({
    title: 'Issue a refund',
    subtitle: `Order ${detail.order.number} · ${money(remaining)} remaining`,
    body: `
      <div class="notice" style="margin-bottom:15px">${icon('alert')}<div>Refunds are recorded immediately in the admin. No real money moves in this demo. A full refund marks the order as refunded.</div></div>
      <div class="form-grid">
        ${field({ label: 'Refund amount', name: 'amount', type: 'number', value: dollars(remaining), required: true, min: 0.01, max: dollars(remaining), step: '0.01' })}
        ${field({ label: 'Reason', name: 'reason', value: '', placeholder: 'Customer request, damaged…' })}
        ${checkboxField({ name: 'restock', label: 'Return items to inventory', checked: false, hint: 'Only use this when the items have physically returned.' })}
      </div>
    `,
    submitLabel: 'Issue refund',
    danger: true,
    onSubmit: async (data) => {
      const amountCents = toCents(data.amount);
      if (amountCents <= 0) throw new Error('Enter a refund amount greater than zero.');
      if (amountCents > remaining) throw new Error(`Maximum refund is ${money(remaining)}.`);
      await api(`/api/admin/orders/${detail.order.id}/refund`, {
        method: 'POST',
        body: { amount: data.amount, reason: data.reason, restock: Boolean(data.restock) },
      });
      toast('Refund issued.');
      await renderRoute();
    },
  });
}

async function openRecordPayment(detail) {
  const balance = detail.balanceDueCents;
  formModal({
    title: 'Record a payment',
    subtitle: `Order ${detail.order.number}`,
    body: `
      <div class="notice" style="margin-bottom:15px">${icon('money')}<div>Use this to record cash, bank transfers, or payments taken outside the storefront. The order's payment status will update when the balance is covered.</div></div>
      <div class="form-grid">
        ${field({ label: 'Amount', name: 'amount', type: 'number', value: dollars(balance), required: true, min: 0.01, step: '0.01' })}
        ${field({ label: 'Method', name: 'provider', value: 'manual', options: [{ value: 'manual', label: 'Manual' }, { value: 'cash', label: 'Cash' }, { value: 'card', label: 'Card' }, { value: 'bank', label: 'Bank transfer' }, { value: 'other', label: 'Other' }] })}
        ${field({ label: 'Reference', name: 'reference', value: '', span: 2, placeholder: 'Transaction ID or note' })}
      </div>
    `,
    submitLabel: 'Record payment',
    onSubmit: async (data) => {
      const amountCents = toCents(data.amount);
      if (amountCents <= 0) throw new Error('Enter an amount greater than zero.');
      await api(`/api/admin/orders/${detail.order.id}/payments`, {
        method: 'POST',
        body: { amount: data.amount, provider: data.provider, reference: data.reference },
      });
      toast('Payment recorded.');
      await renderRoute();
    },
  });
}

async function openCancelOrder(detail) {
  const canRefund = detail.order.paymentStatus === 'paid' || detail.paidCents > 0;
  formModal({
    title: 'Cancel this order?',
    subtitle: `Order ${detail.order.number}`,
    body: `
      <div class="notice" style="margin-bottom:15px">${icon('alert')}<div>Cancelling returns reserved inventory to stock. This cannot be undone. ${canRefund ? 'Choose whether to refund the customer as part of the cancellation.' : 'No payment has been captured.'}</div></div>
      <div class="form-grid">
        ${field({ label: 'Reason', name: 'reason', type: 'textarea', value: '', required: true, span: 2, rows: 3, placeholder: 'Why is this order being cancelled?' })}
        ${canRefund ? checkboxField({ name: 'refund', label: `Refund ${money(detail.order.totalCents - detail.order.refundedCents)} to the customer`, checked: true }) : ''}
      </div>
    `,
    submitLabel: 'Cancel order',
    danger: true,
    onSubmit: async (data) => {
      if (!data.reason?.trim()) throw new Error('Please give a reason for the cancellation.');
      await api(`/api/admin/orders/${detail.order.id}/cancel`, {
        method: 'POST',
        body: { reason: data.reason, refund: Boolean(data.refund) },
      });
      toast('Order cancelled.');
      await renderRoute();
    },
  });
}

async function openNewReturn(orderDetail = null, existingOrders = null) {
  let orders = existingOrders;
  if (!orders) {
    const payload = await api('/api/admin/orders?limit=50&sort=newest');
    orders = payload.data;
  }
  if (!orders.length) {
    toast('There are no orders to create a return for.', 'error');
    return;
  }
  const options = orders.map((order) => ({ value: order.id, label: `${order.number} · ${order.customerName} · ${money(order.totalCents)}` }));
  formModal({
    title: 'Create a return',
    subtitle: 'Record a return request or approved return for an existing order.',
    body: `
      <div class="form-grid">
        ${field({ label: 'Order', name: 'orderId', value: orderDetail?.order.id || options[0].value, options, required: true, span: 2 })}
        ${field({ label: 'Initial status', name: 'status', value: 'requested', options: [{ value: 'requested', label: 'Requested' }, { value: 'approved', label: 'Approved' }, { value: 'received', label: 'Received' }] })}
        ${field({ label: 'Reason', name: 'reason', type: 'textarea', value: '', required: true, span: 2, rows: 3, placeholder: 'What is being returned and why?' })}
        ${field({ label: 'Internal note', name: 'adminNotes', type: 'textarea', value: '', span: 2, rows: 2, placeholder: 'Optional' })}
      </div>
      <div class="notice" style="margin-top:14px">${icon('alert')}<div>Marking a return as <strong>refunded</strong> later will refund the remaining order balance and restock the items.</div></div>
    `,
    submitLabel: 'Create return',
    onSubmit: async (data) => {
      const orderId = Number(data.orderId);
      const selected = orders.find((order) => order.id === orderId);
      const detail = orderDetail && orderDetail.order.id === orderId ? orderDetail : await api(`/api/admin/orders/${orderId}`).then((res) => res.data);
      const sourceItems = detail.items || detail.order?.items || [];
      await api('/api/admin/returns', {
        method: 'POST',
        body: { orderId, status: data.status, reason: data.reason, adminNotes: data.adminNotes, items: sourceItems.map((item) => ({ name: item.name, qty: item.qty })) },
      });
      toast(`Return created for ${selected?.number || 'order'}.`);
      await renderRoute();
    },
  });
}

async function renderReturns(route) {
  const query = { search: route.query.search || '', status: route.query.status || '', page: route.query.page || '1' };
  const params = new URLSearchParams({ limit: '20', page: query.page });
  if (query.search) params.set('search', query.search);
  if (query.status) params.set('status', query.status);
  const payload = await api(`/api/admin/returns?${params.toString()}`);
  const summary = payload.summary || {};
  const rows = payload.data.map((entry) => [
    `<div class="cell-main"><a class="row-link" href="#/orders/${entry.orderId}">Return #${entry.id}</a><small>${escapeHtml(entry.orderNumber)}</small></div>`,
    `<div class="cell-main"><strong>${escapeHtml(entry.customerName)}</strong><small>${escapeHtml(entry.email)}</small></div>`,
    `<div class="return-items">${entry.items?.length ? entry.items.map((item) => `<span class="return-item-pill">${escapeHtml(item.name)} ×${item.qty}</span>`).join('') : '<span class="cell-sub">Items not specified</span>'}</div>`,
    `<div class="return-reason">${escapeHtml(entry.reason)}</div>`,
    statusBadge(entry.status),
    `<span class="cell-sub">${formatDate(entry.createdAt)}</span>`,
    `<div class="actions"><button class="btn btn-sm btn-secondary" data-edit-return="${entry.id}">${icon('edit')} Update</button></div>`,
  ]);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Commerce',
      title: 'Returns',
      description: 'Manage the full return lifecycle — requests, approvals, receiving, and refunds.',
      actions: `<button class="btn btn-primary" id="new-return">${icon('plus')} New return</button>`,
    })}
    <div class="summary-pills">
      <a class="summary-pill ${!query.status ? 'is-active' : ''}" href="#/returns">All <strong>${Object.values(summary).reduce((sum, count) => sum + count, 0)}</strong></a>
      ${['requested', 'approved', 'received', 'refunded', 'rejected'].map((status) => `<a class="summary-pill ${query.status === status ? 'is-active' : ''}" href="#/returns?status=${status}">${titleCase(status)} <strong>${summary[status] || 0}</strong></a>`).join('')}
    </div>
    <form class="toolbar" id="return-filters">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(query.search)}" placeholder="Order, customer, email…"></div>
        <select class="filter-select" name="status">
          <option value="">All statuses</option>
          ${['requested', 'approved', 'rejected', 'received', 'refunded'].map((status) => `<option value="${status}" ${query.status === status ? 'selected' : ''}>${titleCase(status)}</option>`).join('')}
        </select>
        <button class="btn btn-secondary btn-sm" type="submit">Filter</button>
        ${(query.search || query.status) ? '<a class="btn btn-ghost btn-sm" href="#/returns">Clear</a>' : ''}
      </div>
    </form>
    <section class="card">
      ${dataTable(
        [{ label: 'Return' }, { label: 'Customer' }, { label: 'Items' }, { label: 'Reason' }, { label: 'Status' }, { label: 'Requested' }, { label: 'Actions', align: 'right' }],
        rows,
        { title: 'No returns', text: 'Returns created by the team or requested by customers will appear here.' },
      )}
      ${pager(payload.pagination, '/returns', { search: query.search, status: query.status })}
    </section>
  `;
  document.getElementById('new-return').addEventListener('click', () => openNewReturn());
  document.getElementById('return-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/returns', data);
  });
  document.querySelectorAll('[data-edit-return]').forEach((button) => {
    const entry = payload.data.find((row) => row.id === Number(button.dataset.editReturn));
    button.addEventListener('click', () => openReturnUpdate(entry));
  });
}

function openReturnUpdate(entry) {
  formModal({
    title: `Return #${entry.id}`,
    subtitle: `${entry.orderNumber} · ${entry.customerName}`,
    body: `
      <div class="notice" style="margin-bottom:15px">${icon('alert')}<div>Changing the status to <strong>Refunded</strong> refunds the remaining order balance and restocks the items. This is immediate and cannot be undone.</div></div>
      <div class="form-grid">
        ${field({ label: 'Status', name: 'status', value: entry.status, options: ['requested', 'approved', 'rejected', 'received', 'refunded'] })}
        ${field({ label: 'Reason', name: 'reason', value: entry.reason, disabled: true })}
        ${field({ label: 'Internal notes', name: 'adminNotes', type: 'textarea', value: entry.adminNotes, span: 2, rows: 4, placeholder: 'What happened, and what did we agree?' })}
      </div>
    `,
    submitLabel: 'Update return',
    onSubmit: async (data) => {
      await api(`/api/admin/returns/${entry.id}`, { method: 'PATCH', body: { status: data.status, adminNotes: data.adminNotes } });
      toast(data.status === 'refunded' ? 'Return refunded and inventory restored.' : 'Return updated.');
      await renderRoute();
    },
  });
}

async function printInvoice(detail) {
  const win = window.open('', '_blank');
  if (!win) {
    toast('Allow pop-ups to print an invoice.', 'error');
    return;
  }
  win.document.write('<!doctype html><title>Preparing invoice…</title><body style="font-family:Segoe UI,sans-serif;padding:40px;color:#555">Preparing invoice…</body>');
  try {
    let settings = {
      store_name: state.me.storeName || 'Broad Basket',
      store_address: '',
      support_email: '',
    };
    try {
      const settingsPayload = await api('/api/admin/settings');
      settings = settingsPayload.data.settings;
    } catch {
      // Support staff cannot read full settings; a minimal invoice is still useful.
    }
    const order = detail.order;
    const items = order.items.map((item) => `<tr><td>${escapeHtml(item.name)}<br><small>${escapeHtml(item.sku)}</small></td><td style="text-align:center">${item.qty}</td><td style="text-align:right">${money(item.unitPriceCents)}</td><td style="text-align:right">${money(item.totalCents)}</td></tr>`).join('');
    win.document.open();
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${escapeHtml(order.number)}</title>
      <style>
        *{box-sizing:border-box}body{font-family:"Segoe UI",Arial,sans-serif;color:#20231f;margin:0;padding:46px;font-size:12px;line-height:1.5}
        .head{display:flex;justify-content:space-between;border-bottom:2px solid #20231f;padding-bottom:20px;margin-bottom:26px}
        .brand{font-family:Georgia,serif;font-size:28px;letter-spacing:-.03em}.brand em{color:#b2603e}
        .muted{color:#777;font-size:10px}.right{text-align:right}h1{font-size:20px;margin:0 0 4px;font-weight:600}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-bottom:26px}.label{font-size:8px;text-transform:uppercase;letter-spacing:.12em;color:#888;margin-bottom:4px}
        table{width:100%;border-collapse:collapse;margin-bottom:20px}th{text-align:left;font-size:8px;text-transform:uppercase;letter-spacing:.1em;color:#888;border-bottom:1px solid #ddd;padding:8px 4px}td{border-bottom:1px solid #eee;padding:10px 4px;vertical-align:top}
        .totals{width:280px;margin-left:auto}.totals div{display:flex;justify-content:space-between;padding:4px 0;color:#666}.totals .grand{border-top:1px solid #20231f;color:#20231f;font-weight:600;font-size:14px;margin-top:6px;padding-top:9px}
        .note{margin-top:28px;padding:12px;background:#f6f2eb;color:#666;font-size:10px}.footer{margin-top:48px;border-top:1px solid #ddd;padding-top:12px;color:#888;font-size:9px;display:flex;justify-content:space-between}
      </style></head><body>
        <div class="head"><div><div class="brand">Broad Basket</div><div class="muted">${escapeHtml(settings.store_address || '')}<br>${escapeHtml(settings.support_email || '')}</div></div><div class="right"><h1>Invoice</h1><div class="muted">${escapeHtml(order.number)}<br>${formatDate(order.placedAt)}</div></div></div>
        <div class="grid"><div><div class="label">Billed to</div><strong>${escapeHtml(order.customerName)}</strong><br>${escapeHtml(order.email)}<br>${escapeHtml(order.shippingAddress.line1 || '')}<br>${escapeHtml(order.shippingAddress.city || '')} ${escapeHtml(order.shippingAddress.postalCode || '')}<br>${escapeHtml(order.shippingAddress.country || '')}</div><div><div class="label">Payment</div>${escapeHtml(titleCase(order.paymentMethod))} · ${escapeHtml(titleCase(order.paymentStatus))}<br>${escapeHtml(order.shippingMethod)}<br>${order.trackingNumber ? `Tracking ${escapeHtml(order.trackingNumber)}` : ''}</div></div>
        <table><thead><tr><th>Item</th><th style="text-align:center">Qty</th><th style="text-align:right">Price</th><th style="text-align:right">Total</th></tr></thead><tbody>${items}</tbody></table>
        <div class="totals">
          <div><span>Subtotal</span><span>${money(order.subtotalCents)}</span></div>
          ${order.discountCents ? `<div><span>Discount</span><span>−${money(order.discountCents)}</span></div>` : ''}
          <div><span>Shipping</span><span>${order.shippingCents === 0 ? 'Free' : money(order.shippingCents)}</span></div>
          <div><span>Tax</span><span>${money(order.taxCents)}</span></div>
          ${order.refundedCents ? `<div><span>Refunded</span><span>−${money(order.refundedCents)}</span></div>` : ''}
          <div class="grand"><span>Total</span><span>${money(order.totalCents)}</span></div>
        </div>
        ${order.notes ? `<div class="note"><strong>Order note:</strong> ${escapeHtml(order.notes)}</div>` : ''}
        <div class="footer"><span>Thank you for choosing Broad Basket.</span><span>${escapeHtml(settings.store_name || 'Broad Basket')} · ${escapeHtml(settings.support_email || '')}</span></div>
      </body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 350);
  } catch (error) {
    win.close();
    toast(error.message, 'error');
  }
}

async function renderCustomers(route) {
  const query = {
    search: route.query.search || '',
    status: route.query.status || '',
    sort: route.query.sort || 'newest',
    page: route.query.page || '1',
  };
  const params = new URLSearchParams({ limit: '20', page: query.page, sort: query.sort });
  if (query.search) params.set('search', query.search);
  if (query.status) params.set('status', query.status);
  const payload = await api(`/api/admin/customers?${params.toString()}`);
  const summary = payload.summary;
  const rows = payload.data.map((customer) => [
    `<div class="product-cell"><span class="customer-avatar" style="width:32px;height:32px;font-size:10px">${initials(customer.name)}</span><div class="cell-main"><a class="row-link" href="#/customers/${customer.id}">${escapeHtml(customer.name)}</a><small>${escapeHtml(customer.email)}</small></div></div>`,
    `<span class="cell-sub">${escapeHtml(customer.phone || '—')}</span>`,
    `<span class="mono">${customer.orderCount}</span>`,
    `<span class="mono">${money(customer.totalSpentCents)}</span>`,
    `<span class="cell-sub">${customer.lastOrderAt ? formatDate(customer.lastOrderAt) : '—'}</span>`,
    statusBadge(customer.status),
    `<div class="actions"><a class="btn btn-sm btn-secondary" href="#/customers/${customer.id}">${icon('eye')} View</a></div>`,
  ]);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Commerce',
      title: 'Customers',
      description: 'Understand who shops with you, their history, preferences, and the details that make service personal.',
      actions: `<a class="btn btn-secondary" href="/api/admin/export/customers">${icon('download')} Export CSV</a><button class="btn btn-primary" id="add-customer">${icon('plus')} Add customer</button>`,
    })}
    <div class="kpi-grid">
      ${kpiCard({ label: 'Total customers', value: summary.total.toLocaleString(), iconName: 'users', foot: 'all time' })}
      ${kpiCard({ label: 'New this month', value: summary.newCustomers.toLocaleString(), iconName: 'plus', foot: 'last 30 days' })}
      ${kpiCard({ label: 'Repeat customers', value: summary.repeatCustomers.toLocaleString(), iconName: 'refresh', foot: 'more than one order' })}
      ${kpiCard({ label: 'Newsletter', value: summary.subscribers.toLocaleString(), iconName: 'mail', foot: 'marketing opt-ins' })}
    </div>
    <form class="toolbar" id="customer-filters">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(query.search)}" placeholder="Name, email, phone…"></div>
        <select class="filter-select" name="status">
          <option value="">All customers</option>
          <option value="active" ${query.status === 'active' ? 'selected' : ''}>Active</option>
          <option value="blocked" ${query.status === 'blocked' ? 'selected' : ''}>Blocked</option>
        </select>
        <select class="filter-select" name="sort">
          <option value="newest" ${query.sort === 'newest' ? 'selected' : ''}>Newest</option>
          <option value="spent" ${query.sort === 'spent' ? 'selected' : ''}>Highest spend</option>
          <option value="orders" ${query.sort === 'orders' ? 'selected' : ''}>Most orders</option>
          <option value="last-order" ${query.sort === 'last-order' ? 'selected' : ''}>Recent order</option>
          <option value="name" ${query.sort === 'name' ? 'selected' : ''}>Name A–Z</option>
        </select>
        <button class="btn btn-secondary btn-sm" type="submit">Filter</button>
        ${(query.search || query.status) ? '<a class="btn btn-ghost btn-sm" href="#/customers">Clear</a>' : ''}
      </div>
    </form>
    <section class="card">
      ${dataTable(
        [{ label: 'Customer' }, { label: 'Phone' }, { label: 'Orders', align: 'right' }, { label: 'Lifetime value', align: 'right' }, { label: 'Last order' }, { label: 'Status' }, { label: 'Actions', align: 'right' }],
        rows,
        { title: 'No customers found', text: 'Customers are created automatically at checkout.' },
      )}
      ${pager(payload.pagination, '/customers', { search: query.search, status: query.status, sort: query.sort })}
    </section>
  `;
  document.getElementById('add-customer').addEventListener('click', openCustomerCreateForm);
  document.getElementById('customer-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/customers', data);
  });
}

function openCustomerCreateForm() {
  formModal({
    title: 'Add customer',
    subtitle: 'Create a customer record manually, for an in-store or phone order.',
    body: `
      <div class="form-grid">
        ${field({ label: 'Full name', name: 'name', value: '', required: true })}
        ${field({ label: 'Email', name: 'email', type: 'email', value: '', required: true })}
        ${field({ label: 'Phone', name: 'phone', value: '' })}
        ${checkboxField({ name: 'marketingOptIn', label: 'Subscribed to marketing email', checked: false })}
        ${field({ label: 'Team notes', name: 'notes', type: 'textarea', value: '', span: 2, rows: 3, placeholder: 'Context, preferences, or reminders' })}
      </div>
    `,
    submitLabel: 'Add customer',
    onSubmit: async (data) => {
      const payload = await api('/api/admin/customers', { method: 'POST', body: { ...data, marketingOptIn: Boolean(data.marketingOptIn) } });
      toast('Customer added.');
      location.hash = `#/customers/${payload.data.customer.id}`;
      await renderRoute();
    },
  });
}

async function renderCustomerDetail(route) {
  const payload = await api(`/api/admin/customers/${route.id}`);
  const { customer, addresses, orders, stats } = payload.data;
  const addressCards = addresses.length ? addresses.map((address) => `
    <div class="address-card">
      <strong>${escapeHtml(address.label)} ${address.isDefault ? '<span class="badge badge-active no-dot" style="margin-left:4px">Default</span>' : ''}</strong>
      ${escapeHtml(address.name)}<br>${escapeHtml(address.line1)}${address.line2 ? `<br>${escapeHtml(address.line2)}` : ''}<br>${escapeHtml(address.city)}${address.state ? `, ${escapeHtml(address.state)}` : ''} ${escapeHtml(address.postalCode)}<br>${escapeHtml(address.country)}${address.phone ? `<br>${escapeHtml(address.phone)}` : ''}
      <div class="address-actions"><button class="btn btn-sm btn-secondary" data-edit-address="${address.id}">Edit</button><button class="btn btn-sm btn-ghost" data-delete-address="${address.id}">Remove</button></div>
    </div>
  `).join('') : '<div class="search-empty">No saved addresses.</div>';
  const orderRows = orders.map((order) => [
    `<a class="row-link" href="#/orders/${order.id}">${escapeHtml(order.number)}</a>`,
    `<span class="cell-sub">${formatDate(order.placedAt)}</span>`,
    `<span class="mono">${money(order.totalCents)}</span>`,
    statusBadge(order.status),
    statusBadge(order.paymentStatus),
  ]);
  view.innerHTML = `
    <a class="btn btn-ghost btn-sm" href="#/customers" style="margin-left:-8px;margin-bottom:12px">${icon('arrowLeft')} All customers</a>
    <div class="page-header">
      <div class="customer-hero">
        <span class="customer-avatar">${initials(customer.name)}</span>
        <div><h1>${escapeHtml(customer.name)}</h1><p>${escapeHtml(customer.email)} · Customer since ${formatDate(customer.createdAt)}</p></div>
      </div>
      <div class="page-actions">
        <button class="btn btn-secondary" id="edit-customer">${icon('edit')} Edit</button>
        <button class="btn ${customer.status === 'blocked' ? 'btn-primary' : 'btn-danger-ghost'}" id="toggle-customer-status">${customer.status === 'blocked' ? 'Unblock customer' : 'Block customer'}</button>
      </div>
    </div>
    <div class="kpi-grid">
      ${kpiCard({ label: 'Lifetime value', value: money(customer.totalSpentCents), iconName: 'money', foot: `${customer.orderCount} orders` })}
      ${kpiCard({ label: 'Average order', value: money(stats.averageOrderCents), iconName: 'chart', foot: 'net of refunds' })}
      ${kpiCard({ label: 'First order', value: stats.firstOrderAt ? formatDate(stats.firstOrderAt) : '—', iconName: 'calendar', foot: 'customer history' })}
      ${kpiCard({ label: 'Marketing', value: customer.marketingOptIn ? 'Subscribed' : 'Opted out', iconName: 'mail', foot: 'email consent' })}
    </div>
    <div class="two-col">
      <div class="stack">
        <section class="card">
          <div class="card-head"><div><h2>Orders</h2><p>Latest ${orders.length} orders</p></div></div>
          ${dataTable(
            [{ label: 'Order' }, { label: 'Date' }, { label: 'Total', align: 'right' }, { label: 'Order status' }, { label: 'Payment' }],
            orderRows,
            { title: 'No orders yet', text: 'This customer has not placed an order.' },
          )}
        </section>
        <section class="card">
          <div class="card-head"><div><h2>Team notes</h2><p>Service context, preferences, and reminders</p></div></div>
          <div class="card-body"><p class="profile-note">${escapeHtml(customer.notes || 'No notes yet. Use Edit to add context for the team.')}</p></div>
        </section>
      </div>
      <div class="stack">
        <section class="card">
          <div class="card-head"><div><h2>Contact</h2></div></div>
          <div class="card-body"><div class="detail-list">
            <div class="detail-row"><span>Email</span><a href="mailto:${escapeAttr(customer.email)}">${escapeHtml(customer.email)}</a></div>
            <div class="detail-row"><span>Phone</span><span>${escapeHtml(customer.phone || '—')}</span></div>
            <div class="detail-row"><span>Status</span><span>${statusBadge(customer.status)}</span></div>
            <div class="detail-row"><span>Last order</span><span>${customer.lastOrderAt ? formatDate(customer.lastOrderAt) : '—'}</span></div>
            <div class="detail-row"><span>Refunded</span><span>${money(stats.refundedCents)}</span></div>
          </div></div>
        </section>
        <section class="card">
          <div class="card-head"><div><h2>Addresses</h2><p>Saved delivery details</p></div><button class="card-link" id="add-address" type="button">${icon('plus')} Add</button></div>
          <div class="card-body"><div class="address-grid">${addressCards}</div></div>
        </section>
      </div>
    </div>
  `;
  document.getElementById('edit-customer').addEventListener('click', () => openCustomerForm(customer));
  document.getElementById('toggle-customer-status').addEventListener('click', () => toggleCustomerStatus(customer));
  document.getElementById('add-address').addEventListener('click', () => openAddressForm(customer, null));
  document.querySelectorAll('[data-edit-address]').forEach((button) => {
    const address = addresses.find((entry) => entry.id === Number(button.dataset.editAddress));
    button.addEventListener('click', () => openAddressForm(customer, address));
  });
  document.querySelectorAll('[data-delete-address]').forEach((button) => {
    button.addEventListener('click', () => deleteAddress(customer, Number(button.dataset.deleteAddress)));
  });
}

function openCustomerForm(customer) {
  formModal({
    title: 'Edit customer',
    subtitle: customer.email,
    body: `
      <div class="form-grid">
        ${field({ label: 'Full name', name: 'name', value: customer.name, required: true })}
        ${field({ label: 'Email', name: 'email', type: 'email', value: customer.email, required: true })}
        ${field({ label: 'Phone', name: 'phone', value: customer.phone })}
        ${field({ label: 'Status', name: 'status', value: customer.status, options: [{ value: 'active', label: 'Active' }, { value: 'blocked', label: 'Blocked' }] })}
        ${field({ label: 'Team notes', name: 'notes', type: 'textarea', value: customer.notes, span: 2, rows: 4, placeholder: 'Preferences, context, reminders…' })}
        ${checkboxField({ name: 'marketingOptIn', label: 'Subscribed to marketing email', checked: customer.marketingOptIn })}
      </div>
    `,
    submitLabel: 'Save customer',
    onSubmit: async (data) => {
      await api(`/api/admin/customers/${customer.id}`, { method: 'PATCH', body: { ...data, marketingOptIn: Boolean(data.marketingOptIn) } });
      toast('Customer saved.');
      await renderRoute();
    },
  });
}

async function toggleCustomerStatus(customer) {
  const blocking = customer.status !== 'blocked';
  const confirmed = await confirmAction({
    title: blocking ? 'Block this customer?' : 'Unblock this customer?',
    message: blocking ? 'They will be unable to place new orders. Existing orders are unaffected.' : 'They will be able to place orders again.',
    confirmLabel: blocking ? 'Block customer' : 'Unblock customer',
    danger: blocking,
  });
  if (!confirmed) return;
  try {
    await api(`/api/admin/customers/${customer.id}`, { method: 'PATCH', body: { status: blocking ? 'blocked' : 'active' } });
    toast(blocking ? 'Customer blocked.' : 'Customer unblocked.');
    await renderRoute();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function openAddressForm(customer, address) {
  formModal({
    title: address ? 'Edit address' : 'Add address',
    subtitle: customer.name,
    body: `
      <div class="form-grid">
        ${field({ label: 'Label', name: 'label', value: address?.label || 'Home', placeholder: 'Home, Studio…' })}
        ${field({ label: 'Recipient', name: 'name', value: address?.name || customer.name, required: true })}
        ${field({ label: 'Street', name: 'line1', value: address?.line1 || '', required: true, span: 2 })}
        ${field({ label: 'Apartment, suite', name: 'line2', value: address?.line2 || '', span: 2 })}
        ${field({ label: 'City', name: 'city', value: address?.city || '', required: true })}
        ${field({ label: 'State / region', name: 'state', value: address?.state || '' })}
        ${field({ label: 'Postal code', name: 'postalCode', value: address?.postalCode || '', required: true })}
        ${field({ label: 'Country', name: 'country', value: address?.country || '', required: true })}
        ${field({ label: 'Phone', name: 'phone', value: address?.phone || '' })}
        ${checkboxField({ name: 'isDefault', label: 'Use as default address', checked: address?.isDefault || false })}
      </div>
    `,
    submitLabel: address ? 'Save address' : 'Add address',
    onSubmit: async (data) => {
      const body = { ...data, isDefault: Boolean(data.isDefault) };
      if (address) await api(`/api/admin/customers/${customer.id}/addresses/${address.id}`, { method: 'PATCH', body });
      else await api(`/api/admin/customers/${customer.id}/addresses`, { method: 'POST', body });
      toast(address ? 'Address saved.' : 'Address added.');
      await renderRoute();
    },
  });
}

async function deleteAddress(customer, addressId) {
  const confirmed = await confirmAction({ title: 'Remove this address?', message: 'This removes the saved address from the customer profile.', confirmLabel: 'Remove address' });
  if (!confirmed) return;
  try {
    await api(`/api/admin/customers/${customer.id}/addresses/${addressId}`, { method: 'DELETE' });
    toast('Address removed.');
    await renderRoute();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function reviewStars(rating) {
  return `<span class="review-stars" aria-label="${escapeAttr(rating)} out of 5">${Array.from({ length: 5 }, () => `<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.7 6.3.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.3-.9L12 3Z"></path></svg>`).join('')}</span>`;
}

async function renderReviews(route) {
  const query = { status: route.query.status || '', rating: route.query.rating || '', search: route.query.search || '', page: route.query.page || '1' };
  const params = new URLSearchParams({ limit: '20', page: query.page });
  if (query.status) params.set('status', query.status);
  if (query.rating) params.set('rating', query.rating);
  if (query.search) params.set('search', query.search);
  const payload = await api(`/api/admin/reviews?${params.toString()}`);
  const summary = payload.summary || {};
  const cards = payload.data.map((review) => `
    <article class="review-admin-card">
      <div class="review-admin-main">
        <div class="review-admin-head">
          ${reviewStars(review.rating)}
          <strong>${escapeHtml(review.title || 'Untitled review')}</strong>
          ${statusBadge(review.status)}
          <span>${formatDate(review.createdAt)}</span>
        </div>
        <p>${escapeHtml(review.body)}</p>
        <div class="review-product"><span>by ${escapeHtml(review.name)}</span><span>·</span>${review.productImage ? `<img src="${escapeAttr(review.productImage)}" alt="">` : ''}<span>${escapeHtml(review.productName)}</span></div>
        ${review.adminReply ? `<div class="review-reply"><strong>Broad Basket reply</strong>${escapeHtml(review.adminReply)}</div>` : ''}
      </div>
      <div class="review-admin-actions">
        ${review.status !== 'approved' ? `<button class="btn btn-sm btn-primary" data-review-status="approved" data-id="${review.id}">${icon('check')} Approve</button>` : ''}
        ${review.status !== 'rejected' ? `<button class="btn btn-sm btn-secondary" data-review-status="rejected" data-id="${review.id}">${icon('x')} Reject</button>` : ''}
        <button class="btn btn-sm btn-secondary" data-edit-review="${review.id}">${icon('edit')} Reply</button>
        <button class="icon-button" data-delete-review="${review.id}" aria-label="Delete review">${icon('trash')}</button>
      </div>
    </article>
  `).join('');
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Catalog',
      title: 'Reviews',
      description: 'Moderate customer reviews, reply as Broad Basket, and keep the shop’s reputation honest.',
      actions: '',
    })}
    <div class="summary-pills">
      <a class="summary-pill ${!query.status ? 'is-active' : ''}" href="#/reviews">All <strong>${(summary.pending || 0) + (summary.approved || 0) + (summary.rejected || 0)}</strong></a>
      <a class="summary-pill ${query.status === 'pending' ? 'is-active' : ''}" href="#/reviews?status=pending">Pending <strong>${summary.pending || 0}</strong></a>
      <a class="summary-pill ${query.status === 'approved' ? 'is-active' : ''}" href="#/reviews?status=approved">Approved <strong>${summary.approved || 0}</strong></a>
      <a class="summary-pill ${query.status === 'rejected' ? 'is-active' : ''}" href="#/reviews?status=rejected">Rejected <strong>${summary.rejected || 0}</strong></a>
    </div>
    <form class="toolbar" id="review-filters">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(query.search)}" placeholder="Review, customer, product…"></div>
        <select class="filter-select" name="status">
          <option value="">All statuses</option>
          ${['pending', 'approved', 'rejected'].map((status) => `<option value="${status}" ${query.status === status ? 'selected' : ''}>${titleCase(status)}</option>`).join('')}
        </select>
        <select class="filter-select" name="rating">
          <option value="">All ratings</option>
          ${[5, 4, 3, 2, 1].map((rating) => `<option value="${rating}" ${String(query.rating) === String(rating) ? 'selected' : ''}>${rating} stars</option>`).join('')}
        </select>
        <button class="btn btn-secondary btn-sm" type="submit">Filter</button>
        ${(query.search || query.status || query.rating) ? '<a class="btn btn-ghost btn-sm" href="#/reviews">Clear</a>' : ''}
      </div>
    </form>
    <div class="review-admin-list">
      ${cards || emptyPanel('No reviews found', 'Try a different filter. New customer reviews arrive here for moderation.')}
    </div>
    <section class="card" style="margin-top:14px">${pager(payload.pagination, '/reviews', { search: query.search, status: query.status, rating: query.rating })}</section>
  `;
  document.getElementById('review-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/reviews', data);
  });
  document.querySelectorAll('[data-review-status]').forEach((button) => {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await api(`/api/admin/reviews/${button.dataset.id}`, { method: 'PATCH', body: { status: button.dataset.reviewStatus } });
        toast(`Review ${button.dataset.reviewStatus}.`);
        await renderRoute();
      } catch (error) {
        toast(error.message, 'error');
        button.disabled = false;
      }
    });
  });
  document.querySelectorAll('[data-edit-review]').forEach((button) => {
    const review = payload.data.find((entry) => entry.id === Number(button.dataset.editReview));
    button.addEventListener('click', () => openReviewModal(review));
  });
  document.querySelectorAll('[data-delete-review]').forEach((button) => {
    button.addEventListener('click', () => deleteReview(Number(button.dataset.deleteReview)));
  });
}

function openReviewModal(review) {
  formModal({
    title: 'Review & reply',
    subtitle: `${review.productName} · ${review.name}`,
    body: `
      <div class="review-admin-card" style="margin-bottom:16px"><div class="review-admin-main"><div class="review-admin-head">${reviewStars(review.rating)}<strong>${escapeHtml(review.title || 'Customer review')}</strong></div><p>${escapeHtml(review.body)}</p></div></div>
      <div class="form-grid">
        ${field({ label: 'Status', name: 'status', value: review.status, options: ['pending', 'approved', 'rejected'] })}
        ${field({ label: 'Customer', name: 'customer', value: review.name, disabled: true })}
        ${field({ label: 'Broad Basket reply', name: 'adminReply', type: 'textarea', value: review.adminReply, span: 2, rows: 4, placeholder: 'A public reply shown beneath the review.' })}
      </div>
    `,
    submitLabel: 'Save review',
    onSubmit: async (data) => {
      await api(`/api/admin/reviews/${review.id}`, { method: 'PATCH', body: { status: data.status, adminReply: data.adminReply } });
      toast('Review updated.');
      await renderRoute();
    },
  });
}

async function deleteReview(id) {
  const confirmed = await confirmAction({ title: 'Delete this review?', message: 'The review and any Broad Basket reply will be permanently removed.', confirmLabel: 'Delete review' });
  if (!confirmed) return;
  try {
    await api(`/api/admin/reviews/${id}`, { method: 'DELETE' });
    toast('Review deleted.');
    await renderRoute();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function couponValueLabel(coupon) {
  if (coupon.type === 'percentage') return `${coupon.value}%`;
  if (coupon.type === 'fixed') return money(coupon.value);
  return 'Free shipping';
}

async function renderCoupons(route) {
  const query = { search: route.query.search || '', status: route.query.status || '', page: route.query.page || '1' };
  const params = new URLSearchParams({ limit: '50', page: query.page });
  if (query.search) params.set('search', query.search);
  if (query.status) params.set('status', query.status);
  const payload = await api(`/api/admin/coupons?${params.toString()}`);
  const summary = payload.summary || {};
  const rows = payload.data.map((coupon) => [
    `<div class="cell-main"><span class="coupon-code">${escapeHtml(coupon.code)}<button class="copy-btn" data-copy-code="${escapeAttr(coupon.code)}" aria-label="Copy code">${icon('copy')}</button></span><small>${escapeHtml(coupon.description || '—')}</small></div>`,
    `<strong>${couponValueLabel(coupon)}</strong>`,
    `<span class="cell-sub">${coupon.minOrderCents ? `Min. ${money(coupon.minOrderCents)}` : 'No minimum'}</span>`,
    `<div class="cell-main"><strong>${coupon.usedCount}${coupon.usageLimit ? ` / ${coupon.usageLimit}` : ''}</strong>${coupon.usageLimit ? `<div class="usage-meter"><i style="width:${Math.min(100, Math.round(coupon.usedCount / coupon.usageLimit * 100))}%"></i></div>` : '<small>Unlimited</small>'}</div>`,
    `<span class="cell-sub">${coupon.startsAt ? formatDate(coupon.startsAt) : 'Now'} – ${coupon.endsAt ? formatDate(coupon.endsAt) : 'No end'}</span>`,
    `<span class="badge badge-${STATUS_TONES[coupon.state] || 'neutral'}">${titleCase(coupon.state)}</span>`,
    `<div class="actions"><button class="btn btn-sm btn-secondary" data-edit-coupon="${coupon.id}">${icon('edit')} Edit</button><button class="icon-button" data-delete-coupon="${coupon.id}" aria-label="Delete coupon">${icon('trash')}</button></div>`,
  ]);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Marketing',
      title: 'Coupons',
      description: 'Create quiet incentives — percentage discounts, fixed amounts, or complimentary shipping.',
      actions: `<button class="btn btn-primary" id="add-coupon">${icon('plus')} Create coupon</button>`,
    })}
    <div class="kpi-grid">
      ${kpiCard({ label: 'Total coupons', value: summary.total || 0, iconName: 'coupons', foot: 'all time' })}
      ${kpiCard({ label: 'Active', value: summary.active || 0, iconName: 'check', foot: 'currently redeemable' })}
      ${kpiCard({ label: 'Redemptions', value: summary.redemptions || 0, iconName: 'tag', foot: 'times used' })}
      ${kpiCard({ label: 'Checkout savings', value: 'Live', iconName: 'money', foot: 'validated server-side' })}
    </div>
    <form class="toolbar" id="coupon-filters">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(query.search)}" placeholder="Search code or description…"></div>
        <select class="filter-select" name="status">
          <option value="">All statuses</option>
          <option value="active" ${query.status === 'active' ? 'selected' : ''}>Active</option>
          <option value="disabled" ${query.status === 'disabled' ? 'selected' : ''}>Disabled</option>
        </select>
        <button class="btn btn-secondary btn-sm" type="submit">Filter</button>
        ${(query.search || query.status) ? '<a class="btn btn-ghost btn-sm" href="#/coupons">Clear</a>' : ''}
      </div>
    </form>
    <section class="card">
      ${dataTable(
        [{ label: 'Code' }, { label: 'Discount' }, { label: 'Minimum' }, { label: 'Usage' }, { label: 'Window' }, { label: 'State' }, { label: 'Actions', align: 'right' }],
        rows,
        { title: 'No coupons yet', text: 'Create a promotion to welcome customers or reward repeat orders.' },
      )}
      ${pager(payload.pagination, '/coupons', { search: query.search, status: query.status })}
    </section>
  `;
  document.getElementById('add-coupon').addEventListener('click', () => openCouponForm(null));
  document.getElementById('coupon-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/coupons', data);
  });
  document.querySelectorAll('[data-edit-coupon]').forEach((button) => {
    const coupon = payload.data.find((entry) => entry.id === Number(button.dataset.editCoupon));
    button.addEventListener('click', () => openCouponForm(coupon));
  });
  document.querySelectorAll('[data-delete-coupon]').forEach((button) => {
    button.addEventListener('click', () => deleteCoupon(Number(button.dataset.deleteCoupon)));
  });
  document.querySelectorAll('[data-copy-code]').forEach((button) => {
    button.addEventListener('click', () => copyText(button.dataset.copyCode, 'Coupon code copied.'));
  });
}

function openCouponForm(coupon) {
  formModal({
    title: coupon ? 'Edit coupon' : 'Create coupon',
    subtitle: coupon ? coupon.code : 'A new offer for the storefront.',
    body: `
      <div class="form-grid">
        ${field({ label: 'Code', name: 'code', value: coupon?.code || '', required: true, span: 2, placeholder: 'BROAD10', hint: 'Letters, numbers, hyphens, and underscores.' })}
        ${field({ label: 'Description', name: 'description', value: coupon?.description || '', span: 2, placeholder: 'What is this offer for?' })}
        ${field({ label: 'Type', name: 'type', value: coupon?.type || 'percentage', id: 'coupon-type', options: [{ value: 'percentage', label: 'Percentage off' }, { value: 'fixed', label: 'Fixed amount off' }, { value: 'free_shipping', label: 'Free shipping' }] })}
        ${field({ label: 'Status', name: 'status', value: coupon?.status || 'active', options: ['active', 'disabled'] })}
        <div class="span-2" data-coupon-value="percentage"><div class="form-grid" style="grid-template-columns:1fr 1fr">${field({ label: 'Percentage off', name: 'value', type: 'number', value: coupon?.type === 'percentage' ? coupon.value : 10, min: 1, max: 100, hint: '1–100.' })}</div></div>
        <div class="span-2" data-coupon-value="fixed"><div class="form-grid" style="grid-template-columns:1fr 1fr">${field({ label: 'Amount off', name: 'valueCents', type: 'number', value: coupon?.type === 'fixed' ? dollars(coupon.value) : '', min: 0.01, step: '0.01', hint: 'In store currency.' })}</div></div>
        ${field({ label: 'Minimum order', name: 'minOrderCents', type: 'number', value: coupon?.minOrderCents ? dollars(coupon.minOrderCents) : '0', min: 0, step: '0.01', hint: '0 for no minimum.' })}
        ${field({ label: 'Usage limit', name: 'usageLimit', type: 'number', value: coupon?.usageLimit || 0, min: 0, step: 1, hint: '0 for unlimited.' })}
        ${field({ label: 'Starts', name: 'startsAt', type: 'date', value: dateInput(coupon?.startsAt) })}
        ${field({ label: 'Ends', name: 'endsAt', type: 'date', value: dateInput(coupon?.endsAt) })}
      </div>
      <div class="notice" style="margin-top:14px">${icon('tag')}<div>Coupon rules are validated again at checkout. Limits and dates are enforced server-side.</div></div>
    `,
    submitLabel: coupon ? 'Save coupon' : 'Create coupon',
    onMount: (bodyEl, form) => {
      const type = form.querySelector('[name="type"]');
      const toggle = () => {
        form.querySelectorAll('[data-coupon-value]').forEach((element) => {
          element.hidden = element.dataset.couponValue !== type.value;
        });
      };
      type.addEventListener('change', toggle);
      toggle();
    },
    onSubmit: async (data) => {
      if (!data.code?.trim()) throw new Error('Coupon code is required.');
      if (!/^[A-Za-z0-9_-]{3,30}$/.test(data.code.trim())) throw new Error('Code must be 3–30 letters, numbers, hyphens, or underscores.');
      const body = {
        code: data.code.trim().toUpperCase(),
        description: data.description,
        type: data.type,
        minOrderCents: toCents(data.minOrderCents),
        usageLimit: Number(data.usageLimit) || 0,
        startsAt: data.startsAt || null,
        endsAt: data.endsAt || null,
        status: data.status,
      };
      if (data.type === 'percentage') {
        body.value = Number(data.value);
        if (!body.value || body.value < 1 || body.value > 100) throw new Error('Percentage must be between 1 and 100.');
      } else if (data.type === 'fixed') {
        body.valueCents = toCents(data.valueCents);
        if (body.valueCents < 1) throw new Error('Enter a fixed discount amount.');
      }
      if (coupon) await api(`/api/admin/coupons/${coupon.id}`, { method: 'PATCH', body });
      else await api('/api/admin/coupons', { method: 'POST', body });
      toast(coupon ? 'Coupon saved.' : 'Coupon created.');
      await renderRoute();
    },
  });
}

async function deleteCoupon(id) {
  const confirmed = await confirmAction({ title: 'Delete this coupon?', message: 'The code will stop working immediately. Past redemptions remain in order history.', confirmLabel: 'Delete coupon' });
  if (!confirmed) return;
  try {
    await api(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    toast('Coupon deleted.');
    await renderRoute();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function renderMessages(route) {
  const query = { search: route.query.search || '', status: route.query.status || '', page: route.query.page || '1' };
  const params = new URLSearchParams({ limit: '50', page: query.page });
  if (query.search) params.set('search', query.search);
  if (query.status) params.set('status', query.status);
  const payload = await api(`/api/admin/messages?${params.toString()}`);
  const summary = payload.summary || {};
  const messages = payload.data;
  const selected = messages.find((message) => String(message.id) === String(route.query.id)) || messages[0] || null;
  const list = messages.map((message) => `
    <a class="message-item ${selected?.id === message.id ? 'is-active' : ''}" href="${hashFor('/messages', { ...query, id: message.id })}">
      <div class="message-item-top"><strong>${escapeHtml(message.name)}</strong><span class="message-item-date">${formatDate(message.createdAt)}</span></div>
      <div class="message-item-subject">${escapeHtml(message.subject)} ${statusBadge(message.status)}</div>
      <div class="message-item-preview">${escapeHtml(message.message)}</div>
    </a>
  `).join('');
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Marketing',
      title: 'Messages',
      description: 'A shared inbox for customer questions, trade inquiries, and notes from the storefront.',
      actions: '',
    })}
    <div class="summary-pills">
      <a class="summary-pill ${!query.status ? 'is-active' : ''}" href="#/messages">All <strong>${(summary.new || 0) + (summary.open || 0) + (summary.closed || 0)}</strong></a>
      ${['new', 'open', 'closed'].map((status) => `<a class="summary-pill ${query.status === status ? 'is-active' : ''}" href="#/messages?status=${status}">${titleCase(status)} <strong>${summary[status] || 0}</strong></a>`).join('')}
    </div>
    <form class="toolbar" id="message-filters">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(query.search)}" placeholder="Name, email, subject…"></div>
        <select class="filter-select" name="status">
          <option value="">All statuses</option>
          ${['new', 'open', 'closed'].map((status) => `<option value="${status}" ${query.status === status ? 'selected' : ''}>${titleCase(status)}</option>`).join('')}
        </select>
        <button class="btn btn-secondary btn-sm" type="submit">Filter</button>
        ${(query.search || query.status) ? '<a class="btn btn-ghost btn-sm" href="#/messages">Clear</a>' : ''}
      </div>
    </form>
    ${messages.length ? `
      <div class="message-layout">
        <div class="message-list">
          <div class="message-list-head"><h2>Inbox</h2><span class="cell-sub">${payload.pagination.total} messages</span></div>
          ${list}
        </div>
        <div class="message-detail">
          ${selected ? `
            <div class="message-detail-head">
              <div><h2>${escapeHtml(selected.subject)}</h2><p>${escapeHtml(selected.name)} · <a class="link-quiet" href="mailto:${escapeAttr(selected.email)}">${escapeHtml(selected.email)}</a> · ${formatDateTime(selected.createdAt)}</p></div>
              <div class="page-actions">${statusBadge(selected.status)}<button class="icon-button" id="delete-message" aria-label="Delete message">${icon('trash')}</button></div>
            </div>
            <div class="message-body">${escapeHtml(selected.message)}</div>
            <div class="message-reply-box">
              <h3>Manage message</h3>
              <form id="message-form" class="form-grid">
                ${field({ label: 'Status', name: 'status', value: selected.status, options: ['new', 'open', 'closed'] })}
                ${field({ label: 'Customer', name: 'name', value: selected.name, disabled: true })}
                ${field({ label: 'Internal / reply draft', name: 'adminReply', type: 'textarea', value: selected.adminReply, span: 2, rows: 4, placeholder: 'Write the reply you will send, or a note for the team…' })}
              </form>
              <div class="form-actions" style="border-top:0;padding-top:10px;margin-top:8px">
                <a class="btn btn-secondary left" href="mailto:${escapeAttr(selected.email)}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}">${icon('mail')} Open email</a>
                <button class="btn btn-primary" type="submit" form="message-form">${icon('check')} Save message</button>
              </div>
              <p class="field-hint" style="margin-top:8px">Replies are stored in the admin for your records. Connect an email provider to send them automatically.</p>
            </div>
          ` : '<div class="message-empty">Select a message to read it.</div>'}
        </div>
      </div>
      ${payload.pagination.pages > 1 ? `<section class="card" style="margin-top:14px">${pager(payload.pagination, '/messages', { search: query.search, status: query.status, id: selected?.id })}</section>` : ''}
    ` : emptyPanel('The inbox is quiet', 'Messages sent through the storefront contact form will appear here.')}
  `;
  document.getElementById('message-filters')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/messages', data);
  });
  document.getElementById('message-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = document.querySelector('button[form="message-form"]');
    button.disabled = true;
    try {
      const data = Object.fromEntries(new FormData(form).entries());
      await api(`/api/admin/messages/${selected.id}`, { method: 'PATCH', body: { status: data.status, adminReply: data.adminReply } });
      toast('Message updated.');
      location.hash = hashFor('/messages', { ...query, id: selected.id });
      await renderRoute();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  });
  document.getElementById('delete-message')?.addEventListener('click', async () => {
    const confirmed = await confirmAction({ title: 'Delete this message?', message: 'The message will be permanently removed from the inbox.', confirmLabel: 'Delete message' });
    if (!confirmed) return;
    try {
      await api(`/api/admin/messages/${selected.id}`, { method: 'DELETE' });
      toast('Message deleted.');
      location.hash = hashFor('/messages', { status: query.status, search: query.search });
      await renderRoute();
    } catch (error) {
      toast(error.message, 'error');
    }
  });
}

async function renderSubscribers(route) {
  const query = { search: route.query.search || '', status: route.query.status || '', page: route.query.page || '1' };
  const params = new URLSearchParams({ limit: '50', page: query.page });
  if (query.search) params.set('search', query.search);
  if (query.status) params.set('status', query.status);
  const payload = await api(`/api/admin/subscribers?${params.toString()}`);
  const rows = payload.data.map((subscriber) => [
    `<div class="cell-main"><strong>${escapeHtml(subscriber.email)}</strong><small>Joined ${formatDate(subscriber.createdAt)}</small></div>`,
    statusBadge(subscriber.status),
    `<span class="cell-sub">${escapeHtml(titleCase(subscriber.source))}</span>`,
    `<span class="cell-sub">${formatDate(subscriber.createdAt)}</span>`,
    `<div class="actions"><button class="btn btn-sm btn-secondary" data-toggle-subscriber="${subscriber.id}" data-status="${subscriber.status === 'subscribed' ? 'unsubscribed' : 'subscribed'}">${subscriber.status === 'subscribed' ? 'Unsubscribe' : 'Resubscribe'}</button><button class="icon-button" data-delete-subscriber="${subscriber.id}" aria-label="Delete subscriber">${icon('trash')}</button></div>`,
  ]);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Marketing',
      title: 'Subscribers',
      description: 'The people who have asked to hear from Broad Basket. Keep the list clean and consent explicit.',
      actions: `<button class="btn btn-secondary" id="export-subscribers">${icon('download')} Export CSV</button><button class="btn btn-primary" id="add-subscriber">${icon('plus')} Add subscriber</button>`,
    })}
    <div class="kpi-grid">
      ${kpiCard({ label: 'Total subscribers', value: payload.pagination.total.toLocaleString(), iconName: 'subscribers', foot: 'matching current filter' })}
      ${kpiCard({ label: 'Subscribed', value: payload.data.filter((row) => row.status === 'subscribed').length, iconName: 'check', foot: 'on this page' })}
      ${kpiCard({ label: 'Unsubscribed', value: payload.data.filter((row) => row.status === 'unsubscribed').length, iconName: 'x', foot: 'on this page' })}
      ${kpiCard({ label: 'Source', value: 'Storefront', iconName: 'mail', foot: 'newsletter forms' })}
    </div>
    <form class="toolbar" id="subscriber-filters">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(query.search)}" placeholder="Search email…"></div>
        <select class="filter-select" name="status">
          <option value="">All statuses</option>
          <option value="subscribed" ${query.status === 'subscribed' ? 'selected' : ''}>Subscribed</option>
          <option value="unsubscribed" ${query.status === 'unsubscribed' ? 'selected' : ''}>Unsubscribed</option>
        </select>
        <button class="btn btn-secondary btn-sm" type="submit">Filter</button>
        ${(query.search || query.status) ? '<a class="btn btn-ghost btn-sm" href="#/subscribers">Clear</a>' : ''}
      </div>
    </form>
    <section class="card">
      ${dataTable(
        [{ label: 'Email' }, { label: 'Status' }, { label: 'Source' }, { label: 'Joined' }, { label: 'Actions', align: 'right' }],
        rows,
        { title: 'No subscribers yet', text: 'Newsletter signups from the storefront will appear here.' },
      )}
      ${pager(payload.pagination, '/subscribers', { search: query.search, status: query.status })}
    </section>
  `;
  document.getElementById('export-subscribers').addEventListener('click', () => { window.location.href = '/api/admin/subscribers/export'; });
  document.getElementById('add-subscriber').addEventListener('click', () => openSubscriberForm());
  document.getElementById('subscriber-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/subscribers', data);
  });
  document.querySelectorAll('[data-toggle-subscriber]').forEach((button) => {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await api(`/api/admin/subscribers/${button.dataset.toggleSubscriber}`, { method: 'PATCH', body: { status: button.dataset.status } });
        toast('Subscriber updated.');
        await renderRoute();
      } catch (error) {
        toast(error.message, 'error');
        button.disabled = false;
      }
    });
  });
  document.querySelectorAll('[data-delete-subscriber]').forEach((button) => {
    button.addEventListener('click', async () => {
      const confirmed = await confirmAction({ title: 'Delete this subscriber?', message: 'They will be removed from the list. This does not notify them.', confirmLabel: 'Delete subscriber' });
      if (!confirmed) return;
      try {
        await api(`/api/admin/subscribers/${button.dataset.deleteSubscriber}`, { method: 'DELETE' });
        toast('Subscriber deleted.');
        await renderRoute();
      } catch (error) {
        toast(error.message, 'error');
      }
    });
  });
}

function openSubscriberForm() {
  formModal({
    title: 'Add subscriber',
    body: `<div class="form-grid">${field({ label: 'Email address', name: 'email', type: 'email', required: true, span: 2, placeholder: 'name@example.com' })}<div class="notice span-2">${icon('alert')}<div>Only add people who have given permission to receive email from Broad Basket.</div></div></div>`,
    submitLabel: 'Add subscriber',
    onSubmit: async (data) => {
      await api('/api/admin/subscribers', { method: 'POST', body: { email: data.email } });
      toast('Subscriber added.');
      await renderRoute();
    },
  });
}

async function renderBanners() {
  const payload = await api('/api/admin/banners');
  const banners = payload.data;
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Content',
      title: 'Banners',
      description: 'Editorial moments for the storefront home page and shop. Upload wide imagery and point it somewhere beautiful.',
      actions: `<button class="btn btn-primary" id="add-banner">${icon('plus')} Add banner</button>`,
    })}
    ${banners.length ? `<div class="media-grid">
      ${banners.map((banner) => `
        <article class="media-card">
          <div class="media-preview" style="aspect-ratio:16/7">${banner.imageUrl ? `<img src="${escapeAttr(banner.imageUrl)}" alt="">` : ''}</div>
          <div class="media-meta">
            <strong>${escapeHtml(banner.title)}</strong>
            <small>${escapeHtml(banner.placement)} · sort ${banner.sortOrder} · ${banner.enabled ? 'enabled' : 'hidden'}</small>
          </div>
          <div class="media-actions">
            <button class="btn btn-sm btn-secondary" data-edit-banner="${banner.id}">${icon('edit')} Edit</button>
            <button class="btn btn-sm btn-ghost" data-delete-banner="${banner.id}">Delete</button>
          </div>
        </article>
      `).join('')}
    </div>` : emptyPanel('No banners yet', 'Add an editorial banner to the home page or shop.', '<button class="btn btn-primary" id="empty-add-banner">Add banner</button>')}
  `;
  document.getElementById('add-banner')?.addEventListener('click', () => openBannerForm(null));
  document.getElementById('empty-add-banner')?.addEventListener('click', () => openBannerForm(null));
  document.querySelectorAll('[data-edit-banner]').forEach((button) => {
    const banner = banners.find((entry) => entry.id === Number(button.dataset.editBanner));
    button.addEventListener('click', () => openBannerForm(banner));
  });
  document.querySelectorAll('[data-delete-banner]').forEach((button) => {
    button.addEventListener('click', async () => {
      const confirmed = await confirmAction({ title: 'Delete this banner?', message: 'It will disappear from the storefront immediately.', confirmLabel: 'Delete banner' });
      if (!confirmed) return;
      try {
        await api(`/api/admin/banners/${button.dataset.deleteBanner}`, { method: 'DELETE' });
        toast('Banner deleted.');
        await renderRoute();
      } catch (error) { toast(error.message, 'error'); }
    });
  });
}

function openBannerForm(banner) {
  formModal({
    title: banner ? 'Edit banner' : 'Add banner',
    size: 'wide',
    body: `
      <div class="form-grid">
        ${field({ label: 'Title', name: 'title', value: banner?.title || '', required: true, span: 2 })}
        ${field({ label: 'Subtitle', name: 'subtitle', value: banner?.subtitle || '', span: 2 })}
        ${imageField({ value: banner?.imageUrl || '', label: 'Banner image' })}
        ${field({ label: 'Link', name: 'linkUrl', value: banner?.linkUrl || '', placeholder: '#/shop?category=kids-toys', hint: 'Use a storefront hash link or https:// URL.' })}
        ${field({ label: 'Placement', name: 'placement', value: banner?.placement || 'home', options: [{ value: 'home', label: 'Home page' }, { value: 'shop', label: 'Shop' }, { value: 'announcement', label: 'Announcement' }] })}
        ${field({ label: 'Sort order', name: 'sortOrder', type: 'number', value: banner?.sortOrder ?? 0, min: 0 })}
        ${checkboxField({ name: 'enabled', label: 'Banner is visible on the storefront', checked: banner?.enabled ?? true })}
      </div>
    `,
    submitLabel: banner ? 'Save banner' : 'Create banner',
    onMount: (bodyEl) => wireImageField(bodyEl),
    onSubmit: async (data) => {
      if (!data.title?.trim()) throw new Error('Banner title is required.');
      const body = { ...data, enabled: Boolean(data.enabled), sortOrder: Number(data.sortOrder) || 0 };
      if (banner) await api(`/api/admin/banners/${banner.id}`, { method: 'PATCH', body });
      else await api('/api/admin/banners', { method: 'POST', body });
      toast(banner ? 'Banner saved.' : 'Banner created.');
      await renderRoute();
    },
  });
}

async function renderPages(route) {
  const search = route.query.search || '';
  const payload = await api(`/api/admin/pages${search ? `?search=${encodeURIComponent(search)}` : ''}`);
  const pages = payload.data;
  const rows = pages.map((page) => [
    `<div class="cell-main"><strong>${escapeHtml(page.title)}</strong><small>/${escapeHtml(page.slug)}</small></div>`,
    statusBadge(page.status),
    `<span class="cell-sub">${formatDate(page.updatedAt)}</span>`,
    `<div class="actions">
      <a class="btn btn-sm btn-secondary" href="/#/page/${encodeURIComponent(page.slug)}" target="_blank" rel="noopener">${icon('external')} View</a>
      <button class="btn btn-sm btn-secondary" data-edit-page="${page.id}">${icon('edit')} Edit</button>
      <button class="icon-button" data-delete-page="${page.id}" aria-label="Delete page">${icon('trash')}</button>
    </div>`,
  ]);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Content',
      title: 'Pages',
      description: 'The words behind the shop — story, policies, care guides, and anything else customers need to know.',
      actions: `<button class="btn btn-primary" id="add-page">${icon('plus')} Add page</button>`,
    })}
    <form class="toolbar" id="page-filters">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(search)}" placeholder="Search pages…"></div>
        <button class="btn btn-secondary btn-sm" type="submit">Search</button>
        ${search ? '<a class="btn btn-ghost btn-sm" href="#/pages">Clear</a>' : ''}
      </div>
    </form>
    <section class="card">
      ${dataTable(
        [{ label: 'Page' }, { label: 'Status' }, { label: 'Updated' }, { label: 'Actions', align: 'right' }],
        rows,
        { title: 'No pages found', text: 'Add a page for your story, policies, or care guides.' },
      )}
    </section>
  `;
  document.getElementById('add-page').addEventListener('click', () => openPageForm(null));
  document.getElementById('page-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/pages', data);
  });
  document.querySelectorAll('[data-edit-page]').forEach((button) => {
    const page = pages.find((entry) => entry.id === Number(button.dataset.editPage));
    button.addEventListener('click', () => openPageForm(page));
  });
  document.querySelectorAll('[data-delete-page]').forEach((button) => {
    button.addEventListener('click', async () => {
      const page = pages.find((entry) => entry.id === Number(button.dataset.deletePage));
      const confirmed = await confirmAction({ title: `Delete ${page?.title || 'this page'}?`, message: 'This page will no longer be available on the storefront.', confirmLabel: 'Delete page' });
      if (!confirmed) return;
      try {
        await api(`/api/admin/pages/${button.dataset.deletePage}`, { method: 'DELETE' });
        toast('Page deleted.');
        await renderRoute();
      } catch (error) { toast(error.message, 'error'); }
    });
  });
}

function openPageForm(page) {
  formModal({
    title: page ? 'Edit page' : 'Add page',
    subtitle: page ? `/${page.slug}` : 'Create a new page for the storefront.',
    size: 'xl',
    body: `
      <div class="form-grid">
        ${field({ label: 'Title', name: 'title', value: page?.title || '', required: true })}
        ${field({ label: 'Slug', name: 'slug', value: page?.slug || '', placeholder: 'auto-generated if blank' })}
        ${field({ label: 'Status', name: 'status', value: page?.status || 'published', options: ['published', 'draft'] })}
        ${field({ label: 'SEO title', name: 'seoTitle', value: page?.seoTitle || '' })}
        ${field({ label: 'SEO description', name: 'seoDescription', type: 'textarea', value: page?.seoDescription || '', span: 2, rows: 2 })}
        ${field({ label: 'Content (HTML)', name: 'content', type: 'textarea', value: page?.content || '', span: 2, rows: 18, hint: 'Supports headings, paragraphs, links, lists, and blockquotes.', placeholder: '<p>Write the page…</p>' })}
      </div>
    `,
    submitLabel: page ? 'Save page' : 'Create page',
    onSubmit: async (data) => {
      if (!data.title?.trim()) throw new Error('Page title is required.');
      if (page) await api(`/api/admin/pages/${page.id}`, { method: 'PATCH', body: data });
      else await api('/api/admin/pages', { method: 'POST', body: data });
      toast(page ? 'Page saved.' : 'Page created.');
      await renderRoute();
    },
  });
}

async function renderMedia(route) {
  const search = route.query.search || '';
  const payload = await api(`/api/admin/media${search ? `?search=${encodeURIComponent(search)}` : ''}`);
  const media = payload.data;
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Content',
      title: 'Media library',
      description: 'Every image uploaded to Broad Basket. Use these URLs in products, categories, banners, and pages.',
      actions: `<button class="btn btn-primary" id="upload-media">${icon('upload')} Upload images</button>`,
    })}
    <form class="toolbar" id="media-filters">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(search)}" placeholder="Search filename or alt text…"></div>
        <button class="btn btn-secondary btn-sm" type="submit">Search</button>
        ${search ? '<a class="btn btn-ghost btn-sm" href="#/media">Clear</a>' : ''}
      </div>
    </form>
    <div class="dropzone" id="media-dropzone">
      ${icon('upload')}
      <strong>Drop images here, or click to upload</strong>
      <p>PNG, JPEG, WebP, or GIF · up to 5MB each</p>
      <input type="file" id="media-file-input" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden>
    </div>
    <div id="upload-progress" class="upload-progress"></div>
    ${media.length ? `<div class="media-grid">
      ${media.map((item) => `
        <article class="media-card">
          <div class="media-preview"><img src="${escapeAttr(item.url)}" alt="${escapeAttr(item.altText)}" loading="lazy"></div>
          <div class="media-meta">
            <strong title="${escapeAttr(item.filename)}">${escapeHtml(item.filename)}</strong>
            <small>${Math.max(1, Math.round(item.sizeBytes / 1024))} KB · ${formatDate(item.createdAt)}</small>
          </div>
          <div class="media-actions">
            <button class="btn btn-sm btn-secondary" data-copy-media="${escapeAttr(item.url)}" title="Copy URL">${icon('copy')} Copy</button>
            <button class="btn btn-sm btn-secondary" data-edit-media="${item.id}" title="Edit alt text">${icon('edit')}</button>
            <button class="icon-button" data-delete-media="${item.id}" aria-label="Delete media">${icon('trash')}</button>
          </div>
        </article>
      `).join('')}
    </div>` : emptyPanel('No media yet', 'Upload images to use across the storefront.')}
  `;
  const input = document.getElementById('media-file-input');
  const dropzone = document.getElementById('media-dropzone');
  document.getElementById('upload-media').addEventListener('click', () => input.click());
  dropzone.addEventListener('click', (event) => { if (event.target !== input) input.click(); });
  input.addEventListener('change', async () => {
    await uploadMediaFiles([...input.files]);
    input.value = '';
  });
  ['dragenter', 'dragover'].forEach((eventName) => dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add('is-dragging');
  }));
  ['dragleave', 'drop'].forEach((eventName) => dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove('is-dragging');
  }));
  dropzone.addEventListener('drop', async (event) => {
    const files = [...event.dataTransfer.files];
    await uploadMediaFiles(files);
  });
  document.getElementById('media-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/media', data);
  });
  document.querySelectorAll('[data-copy-media]').forEach((button) => {
    button.addEventListener('click', () => copyText(new URL(button.dataset.copyMedia, location.origin).href, 'Image URL copied.'));
  });
  document.querySelectorAll('[data-edit-media]').forEach((button) => {
    const item = media.find((entry) => entry.id === Number(button.dataset.editMedia));
    button.addEventListener('click', () => openMediaEdit(item));
  });
  document.querySelectorAll('[data-delete-media]').forEach((button) => {
    button.addEventListener('click', async () => {
      const confirmed = await confirmAction({ title: 'Delete this image?', message: 'The file will be removed from the media library. Existing references to its URL will break.', confirmLabel: 'Delete image' });
      if (!confirmed) return;
      try {
        await api(`/api/admin/media/${button.dataset.deleteMedia}`, { method: 'DELETE' });
        toast('Image deleted.');
        await renderRoute();
      } catch (error) { toast(error.message, 'error'); }
    });
  });
}

async function uploadMediaFiles(files) {
  if (!files.length) return;
  const progress = document.getElementById('upload-progress');
  let uploaded = 0;
  for (const file of files) {
    progress.textContent = `Uploading ${uploaded + 1} of ${files.length}…`;
    try {
      await uploadImage(file);
      uploaded += 1;
    } catch (error) {
      toast(`${file.name}: ${error.message}`, 'error');
    }
  }
  progress.textContent = uploaded ? `${uploaded} image${uploaded === 1 ? '' : 's'} uploaded.` : '';
  if (uploaded) {
    toast(`${uploaded} image${uploaded === 1 ? '' : 's'} uploaded.`);
    await renderRoute();
  }
}

function openMediaEdit(item) {
  formModal({
    title: 'Edit image',
    subtitle: item.filename,
    body: `
      <div class="form-grid">
        <div class="span-2"><div class="media-preview" style="max-width:260px;border:1px solid var(--line)"><img src="${escapeAttr(item.url)}" alt=""></div></div>
        ${field({ label: 'Alt text', name: 'altText', value: item.altText, span: 2, hint: 'Describe the image for accessibility and search.' })}
        ${field({ label: 'Filename', name: 'filename', value: item.filename, span: 2 })}
      </div>
    `,
    submitLabel: 'Save image',
    onSubmit: async (data) => {
      await api(`/api/admin/media/${item.id}`, { method: 'PATCH', body: data });
      toast('Image updated.');
      await renderRoute();
    },
  });
}

async function renderShipping() {
  const payload = await api('/api/admin/shipping');
  const methods = payload.data;
  const rows = methods.map((method) => [
    `<div class="cell-main"><strong>${escapeHtml(method.name)}</strong><small>${escapeHtml(method.description || '—')}</small></div>`,
    `<span class="mono">${method.rateCents === 0 ? 'Free' : money(method.rateCents)}</span>`,
    `<span class="cell-sub">${method.freeOverCents ? `Free over ${money(method.freeOverCents)}` : '—'}</span>`,
    `<span class="cell-sub">${escapeHtml(method.eta || '—')}</span>`,
    `<span class="cell-sub">${escapeHtml(method.countries || '*')}</span>`,
    statusBadge(method.enabled ? 'active' : 'disabled'),
    `<div class="actions"><button class="btn btn-sm btn-secondary" data-edit-shipping="${method.id}">${icon('edit')} Edit</button><button class="icon-button" data-delete-shipping="${method.id}" aria-label="Delete shipping method">${icon('trash')}</button></div>`,
  ]);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Settings',
      title: 'Shipping',
      description: 'Delivery methods, rates, thresholds, and expectations. Checkout recalculates these rules on every order.',
      actions: `<button class="btn btn-primary" id="add-shipping">${icon('plus')} Add method</button>`,
    })}
    <div class="notice" style="margin-bottom:15px">${icon('truck')}<div><strong>How rates work:</strong> the base rate applies unless the order subtotal meets the free-shipping threshold. Customers see all enabled methods at checkout.</div></div>
    <section class="card">
      ${dataTable(
        [{ label: 'Method' }, { label: 'Rate', align: 'right' }, { label: 'Free over' }, { label: 'Estimated delivery' }, { label: 'Countries' }, { label: 'Status' }, { label: 'Actions', align: 'right' }],
        rows,
        { title: 'No shipping methods', text: 'Add a delivery method so customers can check out.' },
      )}
    </section>
  `;
  document.getElementById('add-shipping').addEventListener('click', () => openShippingForm(null));
  document.querySelectorAll('[data-edit-shipping]').forEach((button) => {
    const method = methods.find((entry) => entry.id === Number(button.dataset.editShipping));
    button.addEventListener('click', () => openShippingForm(method));
  });
  document.querySelectorAll('[data-delete-shipping]').forEach((button) => {
    button.addEventListener('click', async () => {
      const confirmed = await confirmAction({ title: 'Delete this shipping method?', message: 'Customers will no longer be able to choose it at checkout. Existing orders retain their shipping details.', confirmLabel: 'Delete method' });
      if (!confirmed) return;
      try {
        await api(`/api/admin/shipping/${button.dataset.deleteShipping}`, { method: 'DELETE' });
        toast('Shipping method deleted.');
        await renderRoute();
      } catch (error) { toast(error.message, 'error'); }
    });
  });
}

function openShippingForm(method) {
  formModal({
    title: method ? 'Edit shipping method' : 'Add shipping method',
    body: `
      <div class="form-grid">
        ${field({ label: 'Name', name: 'name', value: method?.name || '', required: true, span: 2, placeholder: 'Standard delivery' })}
        ${field({ label: 'Description', name: 'description', value: method?.description || '', span: 2 })}
        ${field({ label: 'Rate', name: 'rateCents', type: 'number', value: method ? dollars(method.rateCents) : '', min: 0, step: '0.01', hint: 'Base delivery charge.' })}
        ${field({ label: 'Free over', name: 'freeOverCents', type: 'number', value: method?.freeOverCents ? dollars(method.freeOverCents) : '', min: 0, step: '0.01', hint: '0 for no free threshold.' })}
        ${field({ label: 'Minimum order', name: 'minOrderCents', type: 'number', value: method?.minOrderCents ? dollars(method.minOrderCents) : '0', min: 0, step: '0.01' })}
        ${field({ label: 'ETA', name: 'eta', value: method?.eta || '', placeholder: '5–7 business days' })}
        ${field({ label: 'Countries', name: 'countries', value: method?.countries || '*', hint: 'Comma-separated country names, or * for all.' })}
        ${field({ label: 'Sort order', name: 'sortOrder', type: 'number', value: method?.sortOrder ?? 0, min: 0 })}
        ${checkboxField({ name: 'enabled', label: 'Available at checkout', checked: method?.enabled ?? true })}
      </div>
    `,
    submitLabel: method ? 'Save method' : 'Add method',
    onSubmit: async (data) => {
      const body = {
        name: data.name, description: data.description,
        rateCents: toCents(data.rateCents), freeOverCents: toCents(data.freeOverCents),
        minOrderCents: toCents(data.minOrderCents), eta: data.eta, countries: data.countries,
        sortOrder: Number(data.sortOrder) || 0, enabled: Boolean(data.enabled),
      };
      if (method) await api(`/api/admin/shipping/${method.id}`, { method: 'PATCH', body });
      else await api('/api/admin/shipping', { method: 'POST', body });
      toast(method ? 'Shipping method saved.' : 'Shipping method added.');
      await renderRoute();
    },
  });
}

async function renderTaxes() {
  const payload = await api('/api/admin/taxes');
  const rates = payload.data;
  const rows = rates.map((rate) => [
    `<div class="cell-main"><strong>${escapeHtml(rate.name)}</strong><small>${rate.enabled ? 'Applied at checkout' : 'Disabled'}</small></div>`,
    `<span class="cell-sub">${escapeHtml(rate.country || '*')}</span>`,
    `<span class="cell-sub">${escapeHtml(rate.state || 'All regions')}</span>`,
    `<span class="mono">${(rate.rateBps / 100).toFixed(2)}%</span>`,
    statusBadge(rate.enabled ? 'active' : 'disabled'),
    `<div class="actions"><button class="btn btn-sm btn-secondary" data-edit-tax="${rate.id}">${icon('edit')} Edit</button><button class="icon-button" data-delete-tax="${rate.id}" aria-label="Delete tax rate">${icon('trash')}</button></div>`,
  ]);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Settings',
      title: 'Tax rates',
      description: 'Location-aware tax rates. The most specific match for the shipping address wins at checkout.',
      actions: `<button class="btn btn-primary" id="add-tax">${icon('plus')} Add tax rate</button>`,
    })}
    <div class="notice" style="margin-bottom:15px">${icon('taxes')}<div><strong>How tax is calculated:</strong> rates apply to the discounted subtotal plus shipping. Use <strong>*</strong> as the country for a default rate, or add a specific country and region for local rules.</div></div>
    <section class="card">
      ${dataTable(
        [{ label: 'Name' }, { label: 'Country' }, { label: 'Region' }, { label: 'Rate', align: 'right' }, { label: 'Status' }, { label: 'Actions', align: 'right' }],
        rows,
        { title: 'No tax rates', text: 'Add a rate so tax can be calculated at checkout.' },
      )}
    </section>
  `;
  document.getElementById('add-tax').addEventListener('click', () => openTaxForm(null));
  document.querySelectorAll('[data-edit-tax]').forEach((button) => {
    const rate = rates.find((entry) => entry.id === Number(button.dataset.editTax));
    button.addEventListener('click', () => openTaxForm(rate));
  });
  document.querySelectorAll('[data-delete-tax]').forEach((button) => {
    button.addEventListener('click', async () => {
      const confirmed = await confirmAction({ title: 'Delete this tax rate?', message: 'Checkout will fall back to a broader matching rate, or charge no tax.', confirmLabel: 'Delete tax rate' });
      if (!confirmed) return;
      try {
        await api(`/api/admin/taxes/${button.dataset.deleteTax}`, { method: 'DELETE' });
        toast('Tax rate deleted.');
        await renderRoute();
      } catch (error) { toast(error.message, 'error'); }
    });
  });
}

function openTaxForm(rate) {
  formModal({
    title: rate ? 'Edit tax rate' : 'Add tax rate',
    body: `
      <div class="form-grid">
        ${field({ label: 'Name', name: 'name', value: rate?.name || '', required: true, span: 2, placeholder: 'Standard sales tax' })}
        ${field({ label: 'Country', name: 'country', value: rate?.country || '*', hint: 'Country name or * for all.' })}
        ${field({ label: 'State / region', name: 'state', value: rate?.state || '', hint: 'Blank applies to all regions.' })}
        ${field({ label: 'Rate (%)', name: 'ratePercent', type: 'number', value: rate ? (rate.rateBps / 100).toFixed(2) : '8', required: true, min: 0, max: 100, step: '0.01' })}
        ${checkboxField({ name: 'enabled', label: 'Enabled at checkout', checked: rate?.enabled ?? true })}
      </div>
    `,
    submitLabel: rate ? 'Save tax rate' : 'Add tax rate',
    onSubmit: async (data) => {
      const rateBps = Math.round(Number(data.ratePercent) * 100);
      if (!Number.isFinite(rateBps) || rateBps < 0 || rateBps > 10000) throw new Error('Enter a rate between 0 and 100%.');
      const body = { name: data.name, country: data.country, state: data.state, rateBps, enabled: Boolean(data.enabled) };
      if (rate) await api(`/api/admin/taxes/${rate.id}`, { method: 'PATCH', body });
      else await api('/api/admin/taxes', { method: 'POST', body });
      toast(rate ? 'Tax rate saved.' : 'Tax rate added.');
      await renderRoute();
    },
  });
}

const SETTINGS_TABS = [
  { id: 'store', label: 'Store details' },
  { id: 'checkout', label: 'Checkout & payments' },
  { id: 'homepage', label: 'Homepage content' },
  { id: 'social', label: 'Social & footer' },
];

async function renderSettings(route) {
  const payload = await api('/api/admin/settings');
  const settings = payload.data.settings;
  const tab = SETTINGS_TABS.some((entry) => entry.id === route.query.tab) ? route.query.tab : 'store';
  let fieldsHtml = '';
  if (tab === 'store') {
    fieldsHtml = `
      ${field({ label: 'Store name', name: 'store_name', value: settings.store_name, required: true })}
      ${field({ label: 'Tagline', name: 'tagline', value: settings.tagline })}
      ${field({ label: 'Support email', name: 'support_email', type: 'email', value: settings.support_email })}
      ${field({ label: 'Support phone', name: 'support_phone', value: settings.support_phone })}
      ${field({ label: 'Store address', name: 'store_address', value: settings.store_address, span: 2 })}
      ${field({ label: 'Currency code', name: 'currency', value: settings.currency, hint: 'Three-letter ISO code, e.g. QAR, AED, USD.' })}
      ${field({ label: 'Currency symbol', name: 'currency_symbol', value: settings.currency_symbol })}
      ${field({ label: 'Locale', name: 'locale', value: settings.locale, hint: 'e.g. en-US, en-GB.' })}
      ${field({ label: 'Order prefix', name: 'order_prefix', value: settings.order_prefix, hint: 'Used in order numbers.' })}
      ${field({ label: 'Meta description', name: 'meta_description', type: 'textarea', value: settings.meta_description, span: 2, rows: 3, hint: 'Shown in search engine results.' })}
      ${field({ label: 'Footer note', name: 'footer_note', value: settings.footer_note, span: 2 })}
    `;
  } else if (tab === 'checkout') {
    fieldsHtml = `
      <div class="settings-section-head form-section-head span-2"><h3>Checkout availability</h3><p>Control whether customers can complete an order.</p></div>
      ${switchField({ name: 'checkout_enabled', label: 'Checkout is open', checked: settings.checkout_enabled === '1' })}
      ${switchField({ name: 'announcement_enabled', label: 'Show the announcement bar', checked: settings.announcement_enabled === '1' })}
      ${switchField({ name: 'order_timeline_enabled', label: 'Show order timeline to customers', checked: settings.order_timeline_enabled !== '0' })}
      ${field({ label: 'Announcement text', name: 'announcement', value: settings.announcement, span: 2 })}
      <div class="divider"></div>
      <div class="form-section-head span-2"><h3>Payment methods</h3><p>These options appear at checkout. Card payments are simulated in this demo.</p></div>
      ${switchField({ name: 'payment_card', label: 'Card payment (demo)', checked: settings.payment_card === '1' })}
      ${switchField({ name: 'payment_cod', label: 'Cash on delivery', checked: settings.payment_cod === '1' })}
      ${switchField({ name: 'payment_bank', label: 'Bank transfer', checked: settings.payment_bank === '1' })}
      ${field({ label: 'Bank transfer instructions', name: 'bank_instructions', type: 'textarea', value: settings.bank_instructions, span: 2, rows: 3 })}
      <div class="divider"></div>
      <div class="form-section-head span-2"><h3>Taxes, shipping & policies</h3><p>Defaults used by the storefront and checkout.</p></div>
      <div class="notice span-2">${icon('settings')}<div>Tax rates are managed on the <a href="#/taxes">Tax rates</a> page. Shipping rates and free-shipping thresholds live on the <a href="#/shipping">Shipping</a> page.</div></div>
      ${field({ label: 'Low stock threshold', name: 'low_stock_threshold', type: 'number', value: settings.low_stock_threshold, min: 0, step: 1, hint: 'Default for new products.' })}
      ${field({ label: 'Returns window (days)', name: 'returns_window_days', type: 'number', value: settings.returns_window_days, min: 0, step: 1 })}
      ${switchField({ name: 'tax_inclusive', label: 'Prices include tax', checked: settings.tax_inclusive === '1' })}
    `;
  } else if (tab === 'homepage') {
    fieldsHtml = `
      ${field({ label: 'Hero kicker', name: 'hero_kicker', value: settings.hero_kicker })}
      ${field({ label: 'Hero CTA label', name: 'hero_cta', value: settings.hero_cta })}
      ${field({ label: 'Hero heading', name: 'hero_title', value: settings.hero_title, span: 2 })}
      ${field({ label: 'Hero subtitle', name: 'hero_subtitle', type: 'textarea', value: settings.hero_subtitle, span: 2, rows: 3 })}
      ${imageField({ name: 'hero_image', value: settings.hero_image, label: 'Hero image' })}
      <div class="divider span-2"></div>
      ${field({ label: 'Story heading', name: 'story_title', value: settings.story_title, span: 2 })}
      ${field({ label: 'Story body', name: 'story_body', type: 'textarea', value: settings.story_body, span: 2, rows: 5 })}
      ${imageField({ name: 'story_image', value: settings.story_image, label: 'Story image' })}
    `;
  } else {
    fieldsHtml = `
      ${field({ label: 'Instagram URL', name: 'instagram_url', type: 'url', value: settings.instagram_url, span: 2 })}
      ${field({ label: 'Pinterest URL', name: 'pinterest_url', type: 'url', value: settings.pinterest_url, span: 2 })}
      ${field({ label: 'Footer note', name: 'footer_note', value: settings.footer_note, span: 2 })}
      ${field({ label: 'Support email', name: 'support_email', type: 'email', value: settings.support_email, span: 2 })}
    `;
  }
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Settings',
      title: 'Store settings',
      description: 'The identity, rules, and editorial voice of the storefront. Changes take effect immediately.',
      actions: `<a class="btn btn-secondary" href="/" target="_blank" rel="noopener">${icon('external')} View storefront</a>`,
    })}
    <div class="settings-layout">
      <nav class="settings-nav">
        ${SETTINGS_TABS.map((entry) => `<a class="${tab === entry.id ? 'is-active' : ''}" href="${hashFor('/settings', { tab: entry.id })}">${escapeHtml(entry.label)}</a>`).join('')}
      </nav>
      <div class="settings-panel">
        <form id="settings-form">
          <section class="card settings-section"><div class="card-body"><div class="form-grid">${fieldsHtml}</div></div></section>
          <div class="settings-actions"><span class="settings-note" style="margin-right:auto">Changes are saved to the live storefront.</span><button type="submit" class="btn btn-primary" id="save-settings">${icon('check')} Save settings</button></div>
        </form>
      </div>
    </div>
  `;
  wireImageField(view);
  document.getElementById('settings-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = document.getElementById('save-settings');
    const data = Object.fromEntries(new FormData(form).entries());
    const values = {};
    const add = (key, value) => { values[key] = value; };
    if (tab === 'store') {
      for (const key of ['store_name', 'tagline', 'support_email', 'support_phone', 'store_address', 'currency', 'currency_symbol', 'locale', 'order_prefix', 'meta_description', 'footer_note']) add(key, data[key] ?? '');
    } else if (tab === 'checkout') {
      for (const key of ['announcement', 'bank_instructions']) add(key, data[key] ?? '');
      add('checkout_enabled', form.querySelector('[name="checkout_enabled"]').checked ? '1' : '0');
      add('announcement_enabled', form.querySelector('[name="announcement_enabled"]').checked ? '1' : '0');
      add('order_timeline_enabled', form.querySelector('[name="order_timeline_enabled"]').checked ? '1' : '0');
      for (const key of ['payment_card', 'payment_cod', 'payment_bank', 'tax_inclusive']) add(key, form.querySelector(`[name="${key}"]`).checked ? '1' : '0');
      add('low_stock_threshold', String(Number(data.low_stock_threshold) || 0));
      add('returns_window_days', String(Number(data.returns_window_days) || 0));
    } else if (tab === 'homepage') {
      for (const key of ['hero_kicker', 'hero_title', 'hero_subtitle', 'hero_cta', 'story_title', 'story_body', 'hero_image', 'story_image']) add(key, data[key] ?? '');
    } else {
      for (const key of ['instagram_url', 'pinterest_url', 'footer_note', 'support_email']) add(key, data[key] ?? '');
    }
    button.disabled = true;
    button.textContent = 'Saving…';
    try {
      await api('/api/admin/settings', { method: 'PUT', body: { settings: values } });
      toast('Settings saved.');
      await renderRoute();
    } catch (error) {
      toast(error.message, 'error');
      button.disabled = false;
      button.innerHTML = `${icon('check')} Save settings`;
    }
  });
}

async function renderTeam() {
  const payload = await api('/api/admin/staff');
  const staff = payload.data;
  const isOwner = state.me.role === 'owner';
  const cards = staff.map((member) => `
    <article class="team-card">
      <div class="team-card-head">
        <span class="avatar">${initials(member.name)}</span>
        <div><h3>${escapeHtml(member.name)}${member.id === state.me.id ? ' <span class="badge badge-neutral no-dot">You</span>' : ''}</h3><p>${escapeHtml(member.email)}</p></div>
      </div>
      <div class="role-row"><span>Role</span><strong>${roleLabel(member.role)}</strong></div>
      <div class="role-row"><span>Status</span>${statusBadge(member.status === 'active' ? 'active' : 'disabled')}</div>
      <div class="role-row"><span>Last sign-in</span><span>${member.lastLoginAt ? timeAgo(member.lastLoginAt) : 'Never'}</span></div>
      ${isOwner ? `<div class="team-actions">
        <button class="btn btn-sm btn-secondary" data-edit-staff="${member.id}">${icon('edit')} Edit</button>
        ${member.id !== state.me.id ? `<button class="btn btn-sm btn-ghost" data-disable-staff="${member.id}" ${member.status === 'disabled' ? 'disabled' : ''}>Disable</button>` : ''}
      </div>` : ''}
    </article>
  `).join('');
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Settings',
      title: 'Team & access',
      description: 'Who can run Broad Basket, and how much they can see. Roles are enforced on every API request.',
      actions: isOwner ? `<button class="btn btn-primary" id="add-staff">${icon('plus')} Add team member</button>` : '',
    })}
    <div class="role-cards">
      <div class="role-card"><strong>Owner</strong><p>Full access, including team management, settings, and destructive actions. At least one active owner is always required.</p></div>
      <div class="role-card"><strong>Admin</strong><p>Manages the catalog, orders, customers, marketing, content, and settings. Cannot manage team members.</p></div>
      <div class="role-card"><strong>Support</strong><p>Focused access to orders, returns, customers, reviews, messages, and reports. Cannot change catalog or settings.</p></div>
    </div>
    <div class="team-grid">${cards}</div>
  `;
  document.getElementById('add-staff')?.addEventListener('click', () => openStaffForm(null));
  document.querySelectorAll('[data-edit-staff]').forEach((button) => {
    const member = staff.find((entry) => entry.id === Number(button.dataset.editStaff));
    button.addEventListener('click', () => openStaffForm(member));
  });
  document.querySelectorAll('[data-disable-staff]').forEach((button) => {
    button.addEventListener('click', async () => {
      const member = staff.find((entry) => entry.id === Number(button.dataset.disableStaff));
      const confirmed = await confirmAction({ title: `Disable ${member?.name || 'this account'}?`, message: 'They will be signed out immediately and unable to sign in again until re-enabled.', confirmLabel: 'Disable account' });
      if (!confirmed) return;
      try {
        await api(`/api/admin/staff/${button.dataset.disableStaff}`, { method: 'DELETE' });
        toast('Team member disabled.');
        await renderRoute();
      } catch (error) { toast(error.message, 'error'); }
    });
  });
}

function openStaffForm(member) {
  const self = member?.id === state.me.id;
  formModal({
    title: member ? 'Edit team member' : 'Add team member',
    subtitle: member ? member.email : 'Create a secure account for a collaborator.',
    body: `
      <div class="form-grid">
        ${field({ label: 'Name', name: 'name', value: member?.name || '', required: true })}
        ${field({ label: 'Email', name: 'email', type: 'email', value: member?.email || '', required: true })}
        ${field({ label: 'Role', name: 'role', value: member?.role || 'support', options: [{ value: 'owner', label: 'Owner' }, { value: 'admin', label: 'Admin' }, { value: 'support', label: 'Support' }], disabled: self })}
        ${field({ label: 'Status', name: 'status', value: member?.status || 'active', options: [{ value: 'active', label: 'Active' }, { value: 'disabled', label: 'Disabled' }], disabled: self })}
        ${field({ label: member ? 'New password' : 'Password', name: 'password', type: 'password', value: '', required: !member, span: 2, hint: 'At least 8 characters, including a letter and a number. Leave blank to keep the current password.', autocomplete: 'new-password' })}
      </div>
    `,
    submitLabel: member ? 'Save member' : 'Add member',
    onSubmit: async (data) => {
      const body = { name: data.name, email: data.email };
      if (!self) {
        body.role = data.role;
        body.status = data.status;
      }
      if (data.password) body.password = data.password;
      if (member) await api(`/api/admin/staff/${member.id}`, { method: 'PATCH', body });
      else {
        if (!body.password) throw new Error('A password is required for a new team member.');
        await api('/api/admin/staff', { method: 'POST', body });
      }
      toast(member ? 'Team member saved.' : 'Team member added.');
      await renderRoute();
    },
  });
}

async function loadAdminNotifications() {
  if (!state.me) return;
  try {
    const payload = await api('/api/admin/notifications?limit=8', { skipAuthRedirect: true });
    state.adminNotifications = payload.data.notifications;
    state.adminUnread = payload.data.unread;
    const badge = document.getElementById('admin-notification-count');
    if (badge) {
      badge.hidden = !payload.data.unread;
      badge.textContent = payload.data.unread > 9 ? '9+' : String(payload.data.unread);
    }
    renderAdminNotificationMenu();
  } catch (error) {
    if (!error.silent) console.error(error);
  }
}

function renderAdminNotificationMenu() {
  const list = document.getElementById('admin-notification-list');
  if (!list) return;
  const rows = state.adminNotifications || [];
  if (!rows.length) {
    list.innerHTML = '<p class="muted" style="padding:18px">No notifications yet.</p>';
    return;
  }
  list.innerHTML = rows.map((item) => `
    <a class="notification-popover-item ${item.isRead ? '' : 'is-unread'}" href="${escapeAttr(item.link || '#/notifications')}" data-notification-id="${item.id}">
      <span class="notification-popover-icon">${icon(item.type.includes('order') ? 'orders' : item.type.includes('message') ? 'messages' : item.type.includes('stock') ? 'inventory' : 'bell')}</span>
      <span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(formatDateTime(item.createdAt))}</small></span>
    </a>
  `).join('');
}

function toggleAdminNotificationMenu(force) {
  const menu = document.getElementById('admin-notification-menu');
  const button = document.getElementById('admin-notification-button');
  if (!menu || !button) return;
  const open = force ?? menu.hidden;
  menu.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
  if (open) loadAdminNotifications();
}

async function markAdminNotificationRead(id) {
  try {
    await api('/api/admin/notifications/read', { method: 'POST', body: { id } });
    await loadAdminNotifications();
  } catch (error) { toast(error.message, 'error'); }
}

async function renderNotifications() {
  const [feed, settings, templates, outbox] = await Promise.all([
    api('/api/admin/notifications?limit=40'),
    api('/api/admin/notification-settings'),
    api('/api/admin/notification-templates'),
    api('/api/admin/email-outbox'),
  ]);
  const canConfigure = can('settings');
  const data = feed.data;
  const notifications = data.notifications;
  const summary = data.stats;
  const feedHtml = notifications.length ? notifications.map((item) => `
    <article class="notification-row ${item.isRead ? '' : 'is-unread'}">
      <span class="notification-row-icon">${icon(item.type.includes('order') ? 'orders' : item.type.includes('message') ? 'messages' : item.type.includes('stock') ? 'inventory' : item.type.includes('return') ? 'returns' : 'bell')}</span>
      <div class="notification-row-copy">
        <strong>${escapeHtml(item.title)}</strong>
        <p>${escapeHtml(item.body)}</p>
        <small>${escapeHtml(formatDateTime(item.createdAt))}</small>
      </div>
      <div class="notification-row-actions">
        ${item.link ? `<a class="btn btn-ghost btn-sm" href="${escapeAttr(item.link)}" data-notification-link="${item.id}">Open</a>` : ''}
        ${item.isRead ? '' : `<button type="button" class="btn btn-ghost btn-sm" data-notification-read="${item.id}">Mark read</button>`}
      </div>
    </article>
  `).join('') : emptyPanel('All caught up', 'New orders, messages, returns, reviews, and stock alerts will appear here.', '');

  const templateHtml = templates.data.map((template) => `
    <article class="template-row">
      <div class="template-main">
        <span class="badge ${template.audience === 'customer' ? 'badge-subscribed' : 'badge-active'} no-dot">${titleCase(template.audience)}</span>
        <strong>${escapeHtml(template.name)}</strong>
        <code>${escapeHtml(template.key)}</code>
      </div>
      <div class="template-meta">
        <span>${template.channels.includes('in_app') ? 'In-app' : ''}${template.channels.includes('email') ? `${template.channels.includes('in_app') ? ' · ' : ''}Email` : ''}</span>
        <span class="badge ${template.enabled ? 'badge-active' : 'badge-disabled'} no-dot">${template.enabled ? 'On' : 'Off'}</span>
      </div>
      ${canConfigure ? `<button type="button" class="btn btn-secondary btn-sm" data-template-edit="${escapeAttr(template.key)}">Edit</button>` : ''}
    </article>
  `).join('');

  const outboxHtml = outbox.data.length ? outbox.data.map((row) => `
    <tr>
      <td><div class="cell-main"><strong>${escapeHtml(row.subject)}</strong><small>${escapeHtml(row.to)}</small></div></td>
      <td><span class="badge badge-${row.status === 'sent' ? 'active' : row.status === 'failed' ? 'cancelled' : 'pending'} no-dot">${titleCase(row.status)}</span></td>
      <td><span class="cell-sub nowrap">${escapeHtml(formatDateTime(row.createdAt))}</span></td>
      <td class="align-right">${canConfigure && row.status !== 'sent' ? `<button type="button" class="btn btn-ghost btn-sm" data-email-retry="${row.id}">${icon('refresh')} Retry</button>` : ''}</td>
    </tr>
  `).join('') : '<tr><td colspan="4"><p class="muted" style="padding:12px">No emails queued yet.</p></td></tr>';

  view.innerHTML = `
    ${pageHeader({
      kicker: 'Inbox',
      title: 'Notifications',
      description: 'A single place for store alerts, customer notification preferences, templates, delivery channels, and manual messages.',
      actions: `<button class="btn btn-secondary btn-sm" id="notifications-mark-all">${icon('check')} Mark all read</button>${canConfigure ? `<button class="btn btn-primary btn-sm" id="notifications-compose">${icon('mail')} Send a notification</button>` : ''}`,
    })}
    <div class="stats-strip notification-stats">
      <div><span>Unread</span><strong>${data.unread}</strong></div>
      <div><span>All alerts</span><strong>${summary.total}</strong></div>
      <div><span>Verified customers</span><strong>${summary.customers}</strong></div>
      <div><span>Emails queued</span><strong>${summary.emailsQueued}</strong></div>
      <div><span>Emails sent</span><strong>${summary.emailsSent}</strong></div>
    </div>
    <div class="notification-layout">
      <section class="card notification-feed-card">
        <div class="card-head"><div><h2>Inbox</h2><p>Operational notifications generated by the store.</p></div><a class="link-button" href="#/audit">View audit log →</a></div>
        <div class="notification-feed">${feedHtml}</div>
      </section>
      <aside class="card notification-settings-card">
        <div class="card-head"><div><h2>Delivery settings</h2><p>Triggers and channels for the whole store.</p></div></div>
        ${canConfigure ? `
        <form id="notification-settings-form" class="notification-settings-form">
          <div class="form-section-head"><h3>Admin alerts</h3><p>Sent to the store team.</p></div>
          ${switchField({ name: 'newOrder', label: 'New orders', checked: settings.data.events.newOrder })}
          ${switchField({ name: 'lowStock', label: 'Low stock', checked: settings.data.events.lowStock })}
          ${switchField({ name: 'messages', label: 'Contact messages', checked: settings.data.events.messages })}
          ${switchField({ name: 'reviews', label: 'New reviews', checked: settings.data.events.reviews })}
          ${switchField({ name: 'returns', label: 'Return requests', checked: settings.data.events.returns })}
          ${switchField({ name: 'accounts', label: 'New customer accounts', checked: settings.data.events.accounts })}
          <div class="form-section-head" style="margin-top:20px"><h3>Customer alerts</h3><p>Global switches; customers can refine these in their account.</p></div>
          ${switchField({ name: 'orderUpdates', label: 'Order updates', checked: settings.data.customerEvents.orderUpdates })}
          ${switchField({ name: 'deliveryUpdates', label: 'Delivery and tracking', checked: settings.data.customerEvents.deliveryUpdates })}
          ${switchField({ name: 'offers', label: 'Offers and welcome notes', checked: settings.data.customerEvents.offers })}
          <div class="form-section-head" style="margin-top:20px"><h3>Email delivery</h3><p>${settings.data.emails.providerConfigured ? 'Resend is configured.' : 'No email provider is configured; messages are queued in the outbox.'}</p></div>
          ${switchField({ name: 'emailsEnabled', label: 'Enable email channel', checked: settings.data.emails.enabled })}
          ${field({ label: 'Admin notification email', name: 'adminEmail', type: 'email', value: settings.data.emails.adminEmail, span: 2 })}
          <button class="btn btn-primary" type="submit">Save delivery settings</button>
        </form>` : '<p class="muted" style="padding:16px">Only managers can change delivery settings.</p>'}
      </aside>
    </div>
    <section class="card" style="margin-top:20px">
      <div class="card-head"><div><h2>Notification templates</h2><p>Edit the subject and body sent for each trigger. Use placeholders such as <code>{{order_number}}</code>.</p></div></div>
      <div class="template-list">${templateHtml}</div>
    </section>
    <section class="card" style="margin-top:20px">
      <div class="card-head"><div><h2>Email outbox</h2><p>Every email is recorded here before delivery. Provider: ${escapeHtml(settings.data.emails.providerConfigured ? 'Resend' : 'local outbox — no provider configured')}.</p></div></div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Message</th><th>Status</th><th>Created</th><th></th></tr></thead><tbody>${outboxHtml}</tbody></table></div>
    </section>
  `;

  document.getElementById('notifications-mark-all').addEventListener('click', async () => {
    await api('/api/admin/notifications/read', { method: 'POST', body: { all: true } });
    await loadAdminNotifications();
    await renderNotifications();
    toast('All notifications marked read.');
  });
  document.querySelectorAll('[data-notification-read]').forEach((button) => {
    button.addEventListener('click', async () => {
      await markAdminNotificationRead(button.dataset.notificationRead);
      await renderNotifications();
    });
  });
  document.querySelectorAll('[data-notification-link]').forEach((link) => {
    link.addEventListener('click', () => markAdminNotificationRead(link.dataset.notificationLink));
  });
  if (canConfigure) {
    const settingsForm = document.getElementById('notification-settings-form');
    settingsForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = new FormData(settingsForm);
      const body = {
        newOrder: form.has('newOrder'), lowStock: form.has('lowStock'), messages: form.has('messages'),
        reviews: form.has('reviews'), returns: form.has('returns'), accounts: form.has('accounts'),
        orderUpdates: form.has('orderUpdates'), deliveryUpdates: form.has('deliveryUpdates'), offers: form.has('offers'),
        emailsEnabled: form.has('emailsEnabled'), adminEmail: form.get('adminEmail'),
      };
      const button = settingsForm.querySelector('button[type="submit"]');
      button.disabled = true;
      try {
        await api('/api/admin/notification-settings', { method: 'PUT', body });
        toast('Notification settings saved.');
        await renderNotifications();
        await loadAdminNotifications();
      } catch (error) { toast(error.message, 'error'); button.disabled = false; }
    });
    document.getElementById('notifications-compose').addEventListener('click', openComposeNotification);
    document.querySelectorAll('[data-template-edit]').forEach((button) => {
      button.addEventListener('click', () => openTemplateEditor(templates.data.find((item) => item.key === button.dataset.templateEdit)));
    });
    document.querySelectorAll('[data-email-retry]').forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          const result = await api(`/api/admin/email-outbox/${button.dataset.emailRetry}/retry`, { method: 'POST' });
          toast(result.data.sent ? 'Email delivered.' : 'Email is still queued. Configure RESEND_API_KEY and MAIL_FROM to deliver.', result.data.sent ? 'success' : 'error');
          await renderNotifications();
        } catch (error) { toast(error.message, 'error'); }
      });
    });
  }
}

function openComposeNotification() {
  openModal({
    title: 'Send a notification',
    subtitle: 'Queue an in-app notice, an email, or both. All sends are audited.',
    body: `
      <form id="compose-notification-form" class="form-grid">
        ${field({ label: 'Recipients', name: 'audience', type: 'select', value: 'all', options: [{ value: 'all', label: 'All verified customers' }, { value: 'subscribed', label: 'Marketing subscribers' }, { value: 'specific', label: 'One email address' }], span: 2 })}
        ${field({ label: 'Email address (specific only)', name: 'email', type: 'email', span: 2 })}
        ${field({ label: 'Subject', name: 'subject', required: true, span: 2 })}
        ${field({ label: 'Message', name: 'body', type: 'textarea', rows: 5, required: true, span: 2 })}
        <div class="field span-2"><label>Channels</label><label class="checkbox"><input type="checkbox" name="inApp" checked><span>In-app notification</span></label><label class="checkbox"><input type="checkbox" name="email"><span>Email (queued in outbox)</span></label></div>
      </form>
    `,
    footer: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="compose-notification-form" class="btn btn-primary">Send notification</button>`,
    onMount: (bodyEl) => {
      bodyEl.querySelector('#compose-notification-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const channels = [];
        if (form.has('inApp')) channels.push('in_app');
        if (form.has('email')) channels.push('email');
        try {
          const result = await api('/api/admin/notifications/send', {
            method: 'POST',
            body: { audience: form.get('audience'), email: form.get('email'), subject: form.get('subject'), body: form.get('body'), channels },
          });
          toast(`Queued for ${result.data.recipients} recipient(s).`);
          closeModal();
          await renderNotifications();
        } catch (error) { toast(error.message, 'error'); }
      });
    },
  });
}

function openTemplateEditor(template) {
  openModal({
    title: template.name,
    subtitle: `Trigger: ${template.key} · placeholders are filled at send time`,
    body: `
      <form id="template-form" class="form-grid">
        ${field({ label: 'Subject', name: 'subject', value: template.subject, required: true, span: 2 })}
        ${field({ label: 'Body', name: 'body', value: template.body, type: 'textarea', rows: 7, required: true, span: 2 })}
        <div class="field"><label class="checkbox"><input type="checkbox" name="inApp" ${template.channels.includes('in_app') ? 'checked' : ''}><span>In-app</span></label></div>
        <div class="field"><label class="checkbox"><input type="checkbox" name="email" ${template.channels.includes('email') ? 'checked' : ''}><span>Email</span></label></div>
        <div class="field span-2">${switchField({ name: 'enabled', label: 'Trigger enabled', checked: template.enabled })}</div>
      </form>
    `,
    footer: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="template-form" class="btn btn-primary">Save template</button>`,
    onMount: (bodyEl) => {
      bodyEl.querySelector('#template-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const channels = [];
        if (form.has('inApp')) channels.push('in_app');
        if (form.has('email')) channels.push('email');
        try {
          await api(`/api/admin/notification-templates/${encodeURIComponent(template.key)}`, {
            method: 'PUT',
            body: { subject: form.get('subject'), body: form.get('body'), channels, enabled: form.has('enabled') },
          });
          toast('Template saved.');
          closeModal();
          await renderNotifications();
        } catch (error) { toast(error.message, 'error'); }
      });
    },
  });
}

async function renderAudit(route) {
  const query = { search: route.query.search || '', action: route.query.action || '', from: route.query.from || '', to: route.query.to || '', page: route.query.page || '1' };
  const params = new URLSearchParams({ limit: '30', page: query.page });
  for (const [key, value] of Object.entries(query)) if (key !== 'page' && value) params.set(key, value);
  const payload = await api(`/api/admin/audit-logs?${params.toString()}`);
  const rows = payload.data.map((entry) => [
    `<span class="cell-sub nowrap">${formatDateTime(entry.createdAt)}</span>`,
    `<div class="cell-main"><strong>${escapeHtml(entry.staffName || 'System')}</strong><small class="audit-ip">${escapeHtml(entry.ip || '')}</small></div>`,
    `<span class="audit-action">${escapeHtml(entry.action)}</span>`,
    `<span class="cell-sub">${escapeHtml(entry.entityType || '—')}${entry.entityId ? ` #${escapeHtml(entry.entityId)}` : ''}</span>`,
    `<div class="audit-details">${escapeHtml(entry.details || '')}</div>`,
  ]);
  view.innerHTML = `
    ${pageHeader({
      kicker: 'Settings',
      title: 'Audit log',
      description: 'A permanent record of the changes made by the team. Useful for accountability, support, and investigations.',
      actions: '',
    })}
    <form class="toolbar" id="audit-filters">
      <div class="toolbar-left">
        <div class="search-field">${icon('search')}<input type="search" name="search" value="${escapeAttr(query.search)}" placeholder="Action, person, details…"></div>
        <select class="filter-select" name="action">
          <option value="">All actions</option>
          ${['auth', 'product', 'category', 'inventory', 'order', 'return', 'customer', 'coupon', 'page', 'banner', 'media', 'settings', 'staff'].map((action) => `<option value="${action}" ${query.action === action ? 'selected' : ''}>${titleCase(action)}</option>`).join('')}
        </select>
        <input class="filter-select" type="date" name="from" value="${escapeAttr(query.from)}" aria-label="From date">
        <input class="filter-select" type="date" name="to" value="${escapeAttr(query.to)}" aria-label="To date">
        <button class="btn btn-secondary btn-sm" type="submit">Filter</button>
        ${(query.search || query.action || query.from || query.to) ? '<a class="btn btn-ghost btn-sm" href="#/audit">Clear</a>' : ''}
      </div>
    </form>
    <section class="card">
      ${dataTable(
        [{ label: 'When' }, { label: 'Who' }, { label: 'Action' }, { label: 'Entity' }, { label: 'Details' }],
        rows,
        { title: 'No audit entries', text: 'Team activity will be recorded here automatically.' },
      )}
      ${pager(payload.pagination, '/audit', { search: query.search, action: query.action, from: query.from, to: query.to })}
    </section>
  `;
  document.getElementById('audit-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    location.hash = hashFor('/audit', data);
  });
}

async function openProfile() {
  const me = state.me;
  openModal({
    title: 'Your profile',
    subtitle: `${roleLabel(me.role)} · ${me.email}`,
    body: `
      <div class="form-section">
        <div class="form-section-head"><h3>Profile</h3><p>Your name and sign-in email.</p></div>
        <form id="profile-info-form" class="form-grid">
          ${field({ label: 'Name', name: 'name', value: me.name, required: true })}
          ${field({ label: 'Email', name: 'email', type: 'email', value: me.email, required: true })}
          <div class="span-2" style="display:flex;justify-content:flex-end"><button class="btn btn-primary btn-sm" type="submit">Save profile</button></div>
        </form>
      </div>
      <div class="form-section">
        <div class="form-section-head"><h3>Change password</h3><p>Other sessions will be signed out when you change your password.</p></div>
        <form id="profile-password-form" class="form-grid">
          ${field({ label: 'Current password', name: 'currentPassword', type: 'password', required: true, autocomplete: 'current-password', span: 2 })}
          ${field({ label: 'New password', name: 'newPassword', type: 'password', required: true, autocomplete: 'new-password' })}
          ${field({ label: 'Confirm new password', name: 'confirmPassword', type: 'password', required: true, autocomplete: 'new-password' })}
          <div class="span-2" style="display:flex;justify-content:flex-end"><button class="btn btn-secondary btn-sm" type="submit">Update password</button></div>
        </form>
      </div>
    `,
    footer: '<button type="button" class="btn btn-secondary" data-modal-close>Close</button>',
    onMount: (bodyEl) => {
      const infoForm = bodyEl.querySelector('#profile-info-form');
      infoForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(infoForm).entries());
        const button = infoForm.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
          await api('/api/admin/me', { method: 'PATCH', body: data });
          await loadMe();
          updateUserChrome();
          renderNav(state.route);
          toast('Profile updated.');
          button.disabled = false;
        } catch (error) {
          toast(error.message, 'error');
          button.disabled = false;
        }
      });
      const passwordForm = bodyEl.querySelector('#profile-password-form');
      passwordForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(passwordForm).entries());
        if (data.newPassword !== data.confirmPassword) {
          toast('New passwords do not match.', 'error');
          return;
        }
        const button = passwordForm.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
          const payload = await api('/api/admin/me/password', { method: 'POST', body: { currentPassword: data.currentPassword, newPassword: data.newPassword } });
          toast(payload.data.message);
          passwordForm.reset();
        } catch (error) {
          toast(error.message, 'error');
        } finally {
          button.disabled = false;
        }
      });
    },
  });
}

async function runGlobalSearch(value) {
  const input = document.getElementById('global-search-input');
  const results = document.getElementById('search-results');
  const term = String(value ?? '').trim();
  if (term.length < 2) {
    results.hidden = true;
    results.innerHTML = '';
    return;
  }
  try {
    const payload = await api(`/api/admin/search?q=${encodeURIComponent(term)}`);
    const groups = [
      ['Products', payload.data.products],
      ['Orders', payload.data.orders],
      ['Customers', payload.data.customers],
      ['Pages', payload.data.pages],
    ].filter(([, items]) => items.length);
    if (!groups.length) {
      results.innerHTML = '<div class="search-empty">No matches for “' + escapeHtml(term) + '”.</div>';
    } else {
      results.innerHTML = groups.map(([label, items]) => `
        <div class="search-group">${escapeHtml(label)}</div>
        ${items.map((item) => `
          <a class="search-result" href="${escapeAttr(item.href)}" data-search-result>
            ${item.image ? `<img src="${escapeAttr(item.image)}" alt="">` : ''}
            <span class="search-result-copy"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.subtitle || '')}</small></span>
          </a>
        `).join('')}
      `).join('');
    }
    results.hidden = false;
    results.querySelectorAll('[data-search-result]').forEach((link) => link.addEventListener('click', () => {
      results.hidden = true;
      input.value = '';
    }));
  } catch (error) {
    if (!error.silent) {
      results.innerHTML = `<div class="search-empty">${escapeHtml(error.message)}</div>`;
      results.hidden = false;
    }
  }
}

function bindEvents() {
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('google-signin')?.addEventListener('click', (event) => startAdminGoogleSignIn(event.currentTarget));
  document.getElementById('toggle-password').addEventListener('click', () => {
    const input = document.getElementById('login-password');
    const toggle = document.getElementById('toggle-password');
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    toggle.textContent = showing ? 'Show' : 'Hide';
  });
  document.querySelectorAll('[data-demo-email]').forEach((button) => {
    button.addEventListener('click', () => {
      document.getElementById('login-email').value = button.dataset.demoEmail;
      document.getElementById('login-password').value = button.dataset.demoPassword;
      document.getElementById('login-error').textContent = '';
      document.getElementById('login-submit').focus();
    });
  });
  document.getElementById('admin-notification-button').addEventListener('click', (event) => {
    event.stopPropagation();
    toggleAdminNotificationMenu();
  });
  document.getElementById('admin-notification-read-all').addEventListener('click', async (event) => {
    event.stopPropagation();
    await api('/api/admin/notifications/read', { method: 'POST', body: { all: true } });
    await loadAdminNotifications();
    if (state.route?.base === 'notifications') await renderNotifications();
  });
  document.getElementById('admin-notification-list').addEventListener('click', (event) => {
    const item = event.target.closest('[data-notification-id]');
    if (!item) return;
    item.classList.remove('is-unread');
    api('/api/admin/notifications/read', { method: 'POST', body: { id: Number(item.dataset.notificationId) } })
      .then(() => loadAdminNotifications()).catch(() => {});
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.notification-center')) toggleAdminNotificationMenu(false);
  });
  document.getElementById('signout-button').addEventListener('click', handleSignout);
  document.getElementById('sidebar-user').addEventListener('click', openProfile);
  document.getElementById('topbar-avatar').addEventListener('click', openProfile);
  document.getElementById('mobile-menu').addEventListener('click', openSidebar);
  document.getElementById('sidebar-close').addEventListener('click', closeSidebar);
  sidebarBackdrop.addEventListener('click', closeSidebar);
  document.querySelector('.sidebar-nav').addEventListener('click', (event) => {
    if (event.target.closest('.nav-item')) closeSidebar();
  });

  const searchInput = document.getElementById('global-search-input');
  const searchResults = document.getElementById('search-results');
  searchInput.addEventListener('input', () => {
    clearTimeout(state.searchTimer);
    state.searchTimer = setTimeout(() => runGlobalSearch(searchInput.value), 220);
  });
  searchInput.addEventListener('focus', () => {
    if (searchInput.value.trim().length >= 2) runGlobalSearch(searchInput.value);
  });
  document.getElementById('global-search').addEventListener('click', () => {
    if (window.innerWidth <= 720) {
      document.getElementById('global-search').classList.add('is-expanded');
      searchInput.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('#global-search')) {
      searchResults.hidden = true;
      document.getElementById('global-search').classList.remove('is-expanded');
    }
  });
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      document.getElementById('global-search').classList.add('is-expanded');
      searchInput.focus();
      return;
    }
    if (event.key === 'Escape') {
      if (modalRoot.innerHTML) closeModal();
      else if (sidebar.classList.contains('is-open')) closeSidebar();
      else if (searchResults && !searchResults.hidden) {
        searchResults.hidden = true;
        searchInput.blur();
      }
    }
  });
  window.addEventListener('hashchange', () => renderRoute());
}

async function init() {
  bindEvents();
  if (await handleAdminGoogleCallback()) return;
  try {
    await loadMe({ silent: true });
    showShell();
    loadAdminNotifications();
    if (!location.hash) history.replaceState(null, '', '#/dashboard');
    await renderRoute();
  } catch (error) {
    if (!error.silent) console.error(error);
    showLogin();
  }
}

init();


