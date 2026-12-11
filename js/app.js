/* AM.OnlineTaxiBooking - frontend controller
 * Public site: navigation, contact form, login/signup.
 * Dashboard: role-filtered sidebar, single-module rendering, topbar.
 *
 * NOTE: data functions (loadStore/saveStore) still use localStorage as a
 * temporary store. Replace them with js/api.js calls once the Django API is
 * connected. Keep the function names so callers stay valid.
 */
(function () {
  'use strict';

  // ---------- Helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (v) =>
    String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

  function toast(msg, type = 'info') {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show toast-' + type;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2800);
  }

  // ---------- Temporary data store (replace with API) ----------
  const STORE_KEY = 'amtaxi_store_v1';
  function loadStore() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveStore(s) { localStorage.setItem(STORE_KEY, JSON.stringify(s)); }

  // ---------- Session ----------
  const SESSION_KEY = 'amtaxi_session_v1';
  function currentSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); }
    catch (e) { return null; }
  }
  function login(username, password) {
    // TEMPORARY demo auth. Replace with POST /api/auth/login/ (Django session auth).
    const users = {
      admin: { role: 'superadmin', name: 'Super Admin' },
      owner: { role: 'owner', name: 'Company Owner' },
      dispatch: { role: 'dispatcher', name: 'Dispatcher' },
      driver: { role: 'driver', name: 'Driver' },
      customer: { role: 'customer', name: 'Customer' }
    };
    const u = users[username];
    if (!u || password !== 'demo123') return null;
    const session = { username, role: u.role, name: u.name };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  }
  function logout() {
    localStorage.removeItem(SESSION_KEY);
  }

  // ---------- Navigation config ----------
  const ALL_ROLES = ['superadmin', 'owner', 'dispatcher', 'driver', 'customer'];
  const STAFF = ['superadmin', 'owner', 'dispatcher'];

  // Sidebar categories. roles = who may see the item.
  const MENU = [
    { group: 'Overview', items: [
      { id: 'dashboard', label: 'Dashboard', icon: '&#9632;', roles: ALL_ROLES }
    ]},
    { group: 'Operations', items: [
      { id: 'bookings', label: 'Bookings', icon: '&#128337;', roles: ['superadmin', 'owner', 'dispatcher', 'customer'] },
      { id: 'dispatch', label: 'Dispatch', icon: '&#128205;', roles: ['owner', 'dispatcher'] },
      { id: 'gps', label: 'GPS & Live Tracking', icon: '&#128506;', roles: ['owner', 'dispatcher', 'driver', 'customer'] },
      { id: 'trips', label: 'Trips', icon: '&#128739;', roles: ['owner', 'dispatcher', 'driver', 'customer'] }
    ]},
    { group: 'Fleet & People', items: [
      { id: 'drivers', label: 'Drivers', icon: '&#128100;', roles: ['owner', 'dispatcher'] },
      { id: 'vehicles', label: 'Vehicles', icon: '&#128663;', roles: ['owner', 'dispatcher'] },
      { id: 'customers', label: 'Customers', icon: '&#128101;', roles: ['owner', 'dispatcher'] }
    ]},
    { group: 'Finance', items: [
      { id: 'payments', label: 'Payments', icon: '&#128179;', roles: ['superadmin', 'owner', 'driver', 'customer'] },
      { id: 'reports', label: 'Reports', icon: '&#128202;', roles: ['superadmin', 'owner'] }
    ]},
    { group: 'Administration', items: [
      { id: 'tenants', label: 'Tenants', icon: '&#127970;', roles: ['superadmin'] },
      { id: 'settings', label: 'Settings', icon: '&#9881;', roles: ALL_ROLES }
    ]}
  ];

  const SECTION_TITLES = {};
  MENU.forEach(g => g.items.forEach(i => { SECTION_TITLES[i.id] = i.label; }));

  // Module content. Each entry renders into #section-body when selected.
  // Data is read from the temporary store until the API is connected.
  const MODULES = {
    dashboard: { title: 'Dashboard Overview', render: renderOverview },
    bookings: { title: 'Bookings', table: 'bookings', columns: ['Ref', 'Pickup', 'Destination', 'Status'] },
    dispatch: { title: 'Dispatch', table: 'dispatch', columns: ['Booking', 'Driver', 'Status'] },
    gps: { title: 'GPS & Live Tracking', render: renderGps },
    trips: { title: 'Trips', table: 'trips', columns: ['Trip', 'Driver', 'Fare', 'Status'] },
    drivers: { title: 'Drivers', table: 'drivers', columns: ['Name', 'Phone', 'Status'] },
    vehicles: { title: 'Vehicles', table: 'vehicles', columns: ['Plate', 'Model', 'Category'] },
    customers: { title: 'Customers', table: 'customers', columns: ['Name', 'Phone', 'Rating'] },
    payments: { title: 'Payments', table: 'payments', columns: ['Ref', 'Amount', 'Method', 'Status'] },
    reports: { title: 'Reports & Analytics', render: renderReports },
    tenants: { title: 'Tenant Management', table: 'tenants', columns: ['Company', 'Plan', 'Status'] },
    settings: { title: 'Settings', render: renderSettings }
  };

  // ---------- Public site ----------
  function showPublicPage(hash) {
    const id = (hash || '#home').replace('#', '');
    const pages = $$('.page');
    const target = $('#page-' + id) || $('#page-home');
    pages.forEach(p => p.classList.remove('active'));
    target.classList.add('active');
    $$('.nav-link').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
    closeMobileNav();
  }

  function initPublicNav() {
    const toggle = $('#nav-toggle');
    const links = $('#nav-links');
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
    });
    window.addEventListener('hashchange', route);
  }
  function closeMobileNav() {
    const links = $('#nav-links');
    if (links) links.classList.remove('open');
    const t = $('#nav-toggle');
    if (t) t.setAttribute('aria-expanded', 'false');
  }

  function initContactForm() {
    const form = $('#contact-form');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      // Temporary: store locally. Replace with POST /api/contact/ once connected.
      const fd = new FormData(form);
      const s = loadStore();
      s.contacts = s.contacts || [];
      s.contacts.push({ name: fd.get('name'), email: fd.get('email'), message: fd.get('message'), at: new Date().toISOString() });
      saveStore(s);
      form.reset();
      toast('Thanks! We will get back to you soon.', 'success');
    });
  }

  function initLoginForm() {
    const form = $('#login-form');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = $('#login-error');
      const session = login($('#login-username').value.trim(), $('#login-password').value);
      if (!session) {
        err.textContent = 'Invalid username or password.';
        err.hidden = false;
        return;
      }
      err.hidden = true;
      form.reset();
      showDashboard();
    });
  }

  function initSignupForm() {
    const form = $('#signup-form');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      // Temporary: real signup must POST to the Django API.
      toast('Account request received. Login with your credentials.', 'info');
      window.location.hash = '#login';
    });
  }

  // ---------- Dashboard shell ----------
  let activeRoute = 'dashboard';

  function showDashboard() {
    const session = currentSession();
    if (!session) return route();
    $('#public-app').hidden = true;
    $('#dashboard-app').hidden = false;
    $('#user-name').textContent = session.name;
    $('#user-role').textContent = session.role;
    $('#user-avatar').textContent = (session.name || 'U').charAt(0).toUpperCase();
    buildSidebar(session.role);
    navigateTo('dashboard');
  }

  function showPublic() {
    $('#dashboard-app').hidden = true;
    $('#public-app').hidden = false;
    closeSidebar();
    showPublicPage(window.location.hash || '#home');
  }

  // Build the sidebar, showing only items the role is allowed to see.
  function buildSidebar(role) {
    const nav = $('#sidebar-nav');
    let html = '';
    MENU.forEach(group => {
      const items = group.items.filter(i => i.roles.includes(role));
      if (!items.length) return;
      html += `<div class="nav-group"><p class="nav-group-title">${esc(group.group)}</p>`;
      items.forEach(i => {
        html += `<button class="sidebar-link" data-route="${esc(i.id)}" title="${esc(i.label)}">
                   <span class="ico">${i.icon}</span><span class="label">${esc(i.label)}</span>
                 </button>`;
      });
      html += `</div>`;
    });
    nav.innerHTML = html;
    nav.querySelectorAll('.sidebar-link').forEach(btn => {
      btn.addEventListener('click', () => {
        navigateTo(btn.dataset.route);
        closeSidebar();
      });
    });
  }

  // Show ONLY the selected module.
  function navigateTo(routeId) {
    const session = currentSession();
    const allowed = MENU.some(g => g.items.some(i => i.id === routeId && i.roles.includes(session && session.role)));
    if (!session || !allowed) routeId = 'dashboard';
    activeRoute = routeId;

    $$('#sidebar-nav .sidebar-link').forEach(b => b.classList.toggle('active', b.dataset.route === routeId));
    $('#page-title').textContent = SECTION_TITLES[routeId] || 'Dashboard';
    document.title = (SECTION_TITLES[routeId] || 'Dashboard') + ' | AM.OnlineTaxiBooking';

    renderModule(routeId);
  }

  function renderModule(routeId) {
    const body = $('#section-body');
    const mod = MODULES[routeId];
    body.classList.remove('fade-in');
    void body.offsetWidth; // restart animation
    body.classList.add('fade-in');

    if (!mod) { body.innerHTML = emptyState('Module not found.'); return; }
    if (mod.render) { mod.render(body, routeId); return; }
    renderTableModule(body, routeId, mod);
  }

  function renderTableModule(body, routeId, mod) {
    const s = loadStore();
    const rows = s[mod.table] || [];
    const addBtn = `<button class="btn btn-primary btn-small" data-add="${esc(mod.table)}">+ Add new</button>`;
    body.innerHTML = `
      <div class="module-head">
        <div class="search-wrap"><input type="search" id="search-${esc(routeId)}" placeholder="Search ${esc(mod.title)}..." /></div>
        ${addBtn}
      </div>
      ${rows.length ? tableHtml(mod.columns, rows) : emptyState('No records yet. Use "Add new" to create one.')}
    `;
    const add = body.querySelector('[data-add]');
    if (add) add.addEventListener('click', () => addRow(mod.table, mod.columns));
    const search = body.querySelector('#search-' + routeId);
    if (search) search.addEventListener('input', () => filterRows(body, search.value));
  }

  function tableHtml(columns, rows) {
    const head = columns.map(c => `<th>${esc(c)}</th>`).join('');
    const body = rows.map(r => `<tr>${columns.map(c => `<td>${esc(r[c.toLowerCase()] || r[c] || '')}</td>`).join('')}</tr>`).join('');
    return `<div class="table-wrap"><table class="data-table">
      <thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  function filterRows(root, q) {
    const term = q.trim().toLowerCase();
    root.querySelectorAll('tbody tr').forEach(tr => {
      tr.hidden = term && !tr.textContent.toLowerCase().includes(term);
    });
  }

  function addRow(table, columns) {
    const value = window.prompt('Enter a value for ' + columns[0] + ':');
    if (!value) return;
    const s = loadStore();
    s[table] = s[table] || [];
    const row = {};
    columns.forEach((c, i) => { row[c.toLowerCase()] = i === 0 ? value : '-'; });
    s[table].push(row);
    saveStore(s);
    toast('Record added (temporary local store).', 'success');
    navigateTo(activeRoute);
  }

  function emptyState(msg) {
    return `<div class="empty-state glass-card"><p>${esc(msg)}</p></div>`;
  }

  // ---------- Module renderers ----------
  function stat(label, value, hint) {
    return `<div class="stat-card glass-card">
      <p class="stat-label">${esc(label)}</p>
      <p class="stat-value">${esc(value)}</p>
      <p class="stat-hint">${esc(hint || '')}</p>
    </div>`;
  }

  function renderOverview(body) {
    const s = loadStore();
    body.innerHTML = `
      <div class="stats">
        ${stat('Active trips', (s.trips || []).length, 'Live now')}
        ${stat('Bookings', (s.bookings || []).length, 'Total')}
        ${stat('Drivers', (s.drivers || []).length, 'Registered')}
        ${stat('Vehicles', (s.vehicles || []).length, 'In fleet')}
      </div>
      <div class="card-grid">
        <div class="glass-card"><h3>Recent activity</h3><p class="muted">Activity feed appears once the backend is connected.</p></div>
        <div class="glass-card"><h3>Maintenance alerts</h3><p class="muted">No alerts.</p></div>
      </div>`;
  }

  function renderGps(body) {
    body.innerHTML = `
      <div class="glass-card map-card">
        <div class="map-placeholder">
          <p>Live map</p>
          <p class="muted">Leaflet/OpenStreetMap is loaded here once driver GPS data is connected to the backend.</p>
        </div>
      </div>`;
  }

  function renderReports(body) {
    body.innerHTML = `
      <div class="stats">
        ${stat('Revenue', 'PKR 0', 'This month')}
        ${stat('Driver earnings', 'PKR 0', 'This month')}
        ${stat('Completed trips', '0', 'This month')}
      </div>
      <div class="glass-card"><p class="muted">Charts and printable PDF reports are generated from the backend.</p></div>`;
  }

  function renderSettings(body) {
    const session = currentSession() || {};
    body.innerHTML = `
      <div class="glass-card form-card">
        <h3>Account</h3>
        <p><strong>Name:</strong> ${esc(session.name)}</p>
        <p><strong>Role:</strong> ${esc(session.role)}</p>
        <p class="muted">Company and notification settings are saved to the backend once connected.</p>
      </div>`;
  }

  // ---------- Sidebar behaviour ----------
  function isMobile() { return window.matchMedia('(max-width: 900px)').matches; }

  function openSidebar() {
    $('#sidebar').classList.add('open');
    $('#sidebar-backdrop').hidden = false;
    $('#hamburger').setAttribute('aria-expanded', 'true');
  }
  function closeSidebar() {
    $('#sidebar').classList.remove('open');
    $('#sidebar-backdrop').hidden = true;
    $('#hamburger').setAttribute('aria-expanded', 'false');
  }

  function initSidebar() {
    $('#sidebar-collapse').addEventListener('click', () => {
      if (isMobile()) { closeSidebar(); return; }
      const collapsed = document.body.classList.toggle('sidebar-collapsed');
      $('#sidebar-collapse').setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
      localStorage.setItem('amtaxi_sidebar_collapsed', collapsed ? '1' : '0');
    });
    if (localStorage.getItem('amtaxi_sidebar_collapsed') === '1' && !isMobile()) {
      document.body.classList.add('sidebar-collapsed');
    }
    $('#hamburger').addEventListener('click', () => {
      $('#sidebar').classList.contains('open') ? closeSidebar() : openSidebar();
    });
    $('#sidebar-backdrop').addEventListener('click', closeSidebar);
    $('#notif-btn').addEventListener('click', () => toast('No new notifications.', 'info'));
    $('#logout-btn').addEventListener('click', doLogout);
    $('#sidebar-logout').addEventListener('click', doLogout);
  }

  function doLogout() {
    logout();
    window.location.hash = '#home';
    showPublic();
    toast('Logged out.', 'info');
  }

  // ---------- Router ----------
  function route() {
    const hash = window.location.hash || '#home';
    const session = currentSession();
    const dashboardHashes = ['#dashboard'];
    if (session && (dashboardHashes.includes(hash) || hash === '#login' || hash === '#signup' || hash === '#home')) {
      if (!$('#dashboard-app').hidden) return;
      return showDashboard();
    }
    if (!session && dashboardHashes.includes(hash)) {
      window.location.hash = '#login';
      return;
    }
    showPublic();
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', () => {
    initPublicNav();
    initContactForm();
    initLoginForm();
    initSignupForm();
    initSidebar();
    window.addEventListener('resize', () => { if (!isMobile()) closeSidebar(); });
    route();
  });
})();