/* ==========================================================================
   AM.OnlineTaxiBooking - front-end controller
   Public site + role-based SaaS dashboard (sidebar layout).
   NOTE: data helpers below still use localStorage as a DEMO store until the
   Django API (js/api.js) is connected. Replace loadStore/saveStore with AMApi
   calls when the backend is live.
   ========================================================================== */

/* ---------- Helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );

function toast(message, type = 'info') {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.dataset.type = type;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------- Demo data store (replace with API) ---------- */
const STORE_KEY = 'am_taxi_demo_store';

function loadStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveStore(store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

/* ---------- Session + demo auth ---------- */
const SESSION_KEY = 'am_taxi_session';
const USERS = [
  { username: 'admin', password: 'admin123', role: 'super_admin', name: 'Super Admin' },
  { username: 'owner', password: 'owner123', role: 'owner', name: 'Fleet Owner' },
  { username: 'dispatch', password: 'dispatch123', role: 'dispatcher', name: 'Dispatcher' },
  { username: 'driver', password: 'driver123', role: 'driver', name: 'Driver' },
  { username: 'customer', password: 'customer123', role: 'customer', name: 'Customer' },
];

function currentSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

function login(username, password) {
  const user = USERS.find((u) => u.username === username && u.password === password);
  if (!user) return null;
  const session = { username: user.username, role: user.role, name: user.name };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
}

/* ---------- Navigation definition (categories + role access) ---------- */
const ALL_ROLES = ['super_admin', 'owner', 'dispatcher', 'driver', 'customer'];
const STAFF = ['super_admin', 'owner', 'dispatcher'];
const ADMIN_ONLY = ['super_admin', 'owner'];

const NAV = [
  {
    category: 'Main',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: '▦', roles: ALL_ROLES },
    ],
  },
  {
    category: 'Operations',
    items: [
      { id: 'bookings', label: 'Bookings', icon: '✎', roles: ALL_ROLES },
      { id: 'dispatch', label: 'Dispatch', icon: '⇄', roles: STAFF },
      { id: 'gps', label: 'GPS & Live Tracking', icon: '◎', roles: ALL_ROLES },
      { id: 'trips', label: 'Trips', icon: '↝', roles: ALL_ROLES },
    ],
  },
  {
    category: 'Fleet',
    items: [
      { id: 'drivers', label: 'Drivers', icon: '☺', roles: [...STAFF, 'driver'] },
      { id: 'vehicles', label: 'Vehicles', icon: '⛟', roles: [...ADMIN_ONLY, 'dispatcher'] },
    ],
  },
  {
    category: 'People',
    items: [
      { id: 'customers', label: 'Customers', icon: '◉', roles: STAFF },
    ],
  },
  {
    category: 'Finance',
    items: [
      { id: 'payments', label: 'Payments', icon: '$', roles: [...ADMIN_ONLY, 'customer', 'driver'] },
      { id: 'reports', label: 'Reports', icon: '▤', roles: ADMIN_ONLY },
    ],
  },
  {
    category: 'System',
    items: [
      { id: 'settings', label: 'Settings', icon: '⚙', roles: ALL_ROLES },
    ],
  },
];

const MODULE_TITLES = {};
NAV.forEach((g) => g.items.forEach((i) => (MODULE_TITLES[i.id] = i.label)));

const MODULE_FIELDS = {
  bookings: ['Passenger', 'Pickup', 'Dropoff', 'Status'],
  dispatch: ['Ride', 'Driver', 'Vehicle', 'Status'],
  trips: ['Trip', 'Driver', 'Distance', 'Fare'],
  drivers: ['Name', 'License', 'Phone', 'Status'],
  vehicles: ['Plate', 'Model', 'Year', 'Status'],
  customers: ['Name', 'Email', 'Phone', 'Rides'],
  payments: ['Reference', 'Amount', 'Method', 'Status'],
};

/* ---------- Public site (unchanged behaviour) ---------- */
function showPublicPage(page) {
  $$('.public-page').forEach((p) => p.classList.toggle('active', p.id === `page-${page}`));
  $$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === page));
  window.scrollTo({ top: 0, behavior: 'smooth' });
  closeMobileNav();
}

function initPublicNav() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-nav]');
    if (!link) return;
    e.preventDefault();
    location.hash = link.dataset.nav === 'home' ? '' : link.dataset.nav;
  });

  const toggle = $('#nav-toggle');
  const links = $('#nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.classList.toggle('open', open);
    });
  }
}

function closeMobileNav() {
  $('#nav-links')?.classList.remove('open');
  $('#nav-toggle')?.classList.remove('open');
}

function initContactForm() {
  const form = $('#contact-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const store = loadStore();
    store.contacts = store.contacts || [];
    store.contacts.push({ ...data, at: new Date().toISOString() });
    saveStore(store);
    form.reset();
    toast('Message sent. We will reply shortly.', 'success');
  });
}

function initLoginForm() {
  const form = $('#login-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = $('#login-username').value.trim();
    const password = $('#login-password').value;
    const session = login(username, password);
    const error = $('#login-error');
    if (!session) {
      if (error) {
        error.textContent = 'Invalid username or password.';
        error.hidden = false;
      }
      return;
    }
    if (error) error.hidden = true;
    showDashboard();
  });
}

function initSignupForm() {
  const form = $('#signup-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    toast('Signup is handled by the Django backend. Use a demo account to preview.', 'info');
  });
}

/* ---------- Dashboard shell ---------- */
function showDashboard() {
  const session = currentSession();
  if (!session) return showPublic();

  $('#public-app').hidden = true;
  $('#dashboard-app').hidden = false;
  $('#user-name').textContent = session.name;
  $('#user-role').textContent = session.role.replace('_', ' ');
  $('#user-avatar').textContent = session.name.charAt(0).toUpperCase();

  buildSidebar(session);
  navigateTo('dashboard');
}

function showPublic() {
  $('#dashboard-app').hidden = true;
  $('#public-app').hidden = false;
  closeSidebar();
  showPublicPage('home');
}

function buildSidebar(session) {
  const nav = $('#sidebar-nav');
  nav.innerHTML = NAV.map((group) => {
    const visible = group.items.filter((item) => item.roles.includes(session.role));
    if (!visible.length) return '';
    return `
      <div class="nav-group">
        <div class="nav-label">${esc(group.category)}</div>
        ${visible
          .map(
            (item) => `
          <button class="nav-item" type="button" data-module="${esc(item.id)}" title="${esc(item.label)}">
            <span class="nav-icon" aria-hidden="true">${item.icon}</span>
            <span class="nav-text">${esc(item.label)}</span>
          </button>`
          )
          .join('')}
      </div>`;
  }).join('');

  nav.onclick = (e) => {
    const btn = e.target.closest('[data-module]');
    if (!btn) return;
    navigateTo(btn.dataset.module);
    if (isMobile()) closeSidebar();
  };
}

function navigateTo(moduleId) {
  const session = currentSession();
  if (!session) return showPublic();

  // Authorization guard: never render a module the role cannot access.
  const allowed = NAV.some((g) =>
    g.items.some((i) => i.id === moduleId && i.roles.includes(session.role))
  );
  if (!allowed) moduleId = 'dashboard';

  $$('#sidebar-nav .nav-item').forEach((b) =>
    b.classList.toggle('active', b.dataset.module === moduleId)
  );
  $('#page-title').textContent = MODULE_TITLES[moduleId] || 'Dashboard';
  renderModule(moduleId, session);
  // Smooth scroll to top of content on each navigation.
  $('#section-body')?.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- Module rendering: ONLY the selected module is shown ---------- */
function renderModule(moduleId, session) {
  const body = $('#section-body');
  body.classList.remove('fade-in');
  void body.offsetWidth; // restart animation
  body.classList.add('fade-in');

  switch (moduleId) {
    case 'dashboard':
      return renderOverview(session);
    case 'gps':
      return renderGps();
    case 'reports':
      return renderReports();
    case 'settings':
      return renderSettings(session);
    default:
      if (MODULE_FIELDS[moduleId]) return renderTableModule(moduleId, session);
      return emptyState('This module is not available for your role.');
  }
}

function renderTableModule(moduleId, session) {
  const body = $('#section-body');
  const store = loadStore();
  const rows = (store[moduleId] = store[moduleId] || []);
  const fields = MODULE_FIELDS[moduleId];
  const canEdit = STAFF.includes(session.role) || (moduleId === 'bookings' && session.role === 'customer');

  body.innerHTML = `
    <div class="module-toolbar">
      <input class="input search" id="module-search" type="search" placeholder="Search ${esc(MODULE_TITLES[moduleId])}…" />
      ${canEdit ? `<button class="btn btn-primary" id="module-add" type="button">+ Add</button>` : ''}
    </div>
    <div class="glass-card">
      <div class="table-wrap">${tableHtml(fields, rows)}</div>
      ${rows.length ? '' : emptyState(`No ${MODULE_TITLES[moduleId].toLowerCase()} yet.`)}
    </div>`;

  $('#module-search').addEventListener('input', (e) => filterRows(e.target.value));
  const addBtn = $('#module-add');
  if (addBtn) addBtn.addEventListener('click', () => addRow(moduleId, fields));
}

function tableHtml(fields, rows) {
  if (!rows.length) return '';
  return `
    <table class="data-table">
      <thead><tr>${fields.map((f) => `<th>${esc(f)}</th>`).join('')}</tr></thead>
      <tbody>${rows
        .map((r) => `<tr>${fields.map((f) => `<td>${esc(r[f] ?? '')}</td>`).join('')}</tr>`)
        .join('')}</tbody>
    </table>`;
}

function filterRows(term) {
  const q = term.trim().toLowerCase();
  $$('#section-body tbody tr').forEach((tr) => {
    tr.hidden = q && !tr.textContent.toLowerCase().includes(q);
  });
}

function addRow(moduleId, fields) {
  const record = {};
  for (const f of fields) {
    const value = window.prompt(`${MODULE_TITLES[moduleId]}: enter ${f}`);
    if (value === null) return; // cancelled
    record[f] = value.trim();
  }
  const store = loadStore();
  store[moduleId] = store[moduleId] || [];
  store[moduleId].push(record);
  saveStore(store);
  toast(`${MODULE_TITLES[moduleId]} record added.`, 'success');
  navigateTo(moduleId);
}

function emptyState(message) {
  return `<div class="empty-state"><p>${esc(message)}</p></div>`;
}

function stat(label, value, tone = 'mint') {
  return `
    <div class="glass-card stat-card tone-${tone}">
      <div class="stat-label">${esc(label)}</div>
      <div class="stat-value">${esc(value)}</div>
    </div>`;
}

function renderOverview(session) {
  const store = loadStore();
  const count = (k) => (store[k] || []).length;
  $('#section-body').innerHTML = `
    <div class="welcome">
      <h2>Welcome back, ${esc(session.name)}</h2>
      <p class="muted">Here is what is happening across your fleet today.</p>
    </div>
    <div class="stats">
      ${stat('Bookings', count('bookings'), 'mint')}
      ${stat('Active trips', count('trips'), 'cyan')}
      ${stat('Drivers', count('drivers'), 'mint')}
      ${stat('Vehicles', count('vehicles'), 'cyan')}
    </div>
    <div class="glass-card">
      <h3>Quick actions</h3>
      <p class="muted">Use the sidebar to open Bookings, Dispatch or GPS &amp; Live Tracking.</p>
    </div>`;
}

function renderGps() {
  $('#section-body').innerHTML = `
    <div class="glass-card">
      <h3>GPS &amp; Live Tracking</h3>
      <p class="muted">Live driver positions appear here once the Django API and
      WebSocket channel are connected. No simulated locations are shown.</p>
    </div>`;
}

function renderReports() {
  const store = loadStore();
  $('#section-body').innerHTML = `
    <div class="stats">
      ${stat('Total bookings', (store.bookings || []).length, 'mint')}
      ${stat('Total trips', (store.trips || []).length, 'cyan')}
      ${stat('Payments', (store.payments || []).length, 'mint')}
    </div>`;
}

function renderSettings(session) {
  $('#section-body').innerHTML = `
    <div class="glass-card form-card">
      <h3>Account settings</h3>
      <label class="field"><span>Name</span><input class="input" value="${esc(session.name)}" readonly /></label>
      <label class="field"><span>Role</span><input class="input" value="${esc(session.role)}" readonly /></label>
      <p class="muted">Profile changes are saved through the Django API once connected.</p>
    </div>`;
}

/* ---------- Sidebar behaviour (collapse + mobile drawer) ---------- */
const isMobile = () => window.matchMedia('(max-width: 900px)').matches;

function openSidebar() {
  $('#sidebar')?.classList.add('open');
  $('#sidebar-backdrop')?.classList.add('show');
  $('#hamburger')?.classList.add('open');
}

function closeSidebar() {
  $('#sidebar')?.classList.remove('open');
  $('#sidebar-backdrop')?.classList.remove('show');
  $('#hamburger')?.classList.remove('open');
}

function initSidebar() {
  $('#hamburger')?.addEventListener('click', () => {
    $('#sidebar')?.classList.contains('open') ? closeSidebar() : openSidebar();
  });
  $('#sidebar-backdrop')?.addEventListener('click', closeSidebar);

  $('#sidebar-collapse')?.addEventListener('click', () => {
    if (isMobile()) return closeSidebar();
    document.body.classList.toggle('sidebar-collapsed');
  });

  $('#notif-btn')?.addEventListener('click', () => {
    toast('No new notifications.', 'info');
  });

  $('#logout-btn')?.addEventListener('click', doLogout);
  $('#sidebar-logout')?.addEventListener('click', doLogout);
}

function doLogout() {
  logout();
  closeSidebar();
  showPublic();
  toast('You have been logged out.', 'info');
}

/* ---------- Router ---------- */
function route() {
  const hash = location.hash.replace('#', '');
  if (hash === 'dashboard' || hash === 'app') {
    if (currentSession()) return showDashboard();
    return showPublic();
  }
  if (currentSession() && hash === 'dashboard') return showDashboard();
  showPublic();
  if (hash && hash !== 'home' && $(`#page-${hash}`)) showPublicPage(hash);
}

/* ---------- Boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initPublicNav();
  initContactForm();
  initLoginForm();
  initSignupForm();
  initSidebar();
  window.addEventListener('hashchange', route);
  route();
});