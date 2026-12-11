// CodeAIBC Taxi Booking - static demo front end.
// Data lives in localStorage so the app runs without a server.

const STORE_KEY = 'taxi_demo_store_v1';
const SESSION_KEY = 'taxi_demo_session_v1';

const DEMO_USERS = {
  owner:      { password: 'owner123',    role: 'Owner',      name: 'Owner' },
  dispatcher: { password: 'dispatch123', role: 'Dispatcher', name: 'Dispatcher' },
  driver:     { password: 'driver123',   role: 'Driver',     name: 'Driver' },
  customer:   { password: 'customer123', role: 'Customer',   name: 'Customer' }
};

const SECTIONS = {
  overview: { title: 'Overview' },
  cars:     { title: 'Cars',        columns: ['Plate', 'Model', 'Status'] },
  drivers:  { title: 'Drivers',     columns: ['Name', 'Phone', 'Status'] },
  bookings: { title: 'Bookings',    columns: ['Customer', 'Pickup', 'Dropoff', 'Status'] },
  fuel:     { title: 'Fuel',        columns: ['Car', 'Liters', 'Cost'] },
  maintenance: { title: 'Maintenance', columns: ['Car', 'Service', 'Due'] }
};

const DEFAULT_STORE = {
  cars: [
    { plate: 'ABC-123', model: 'Toyota Corolla', status: 'Available' },
    { plate: 'XYZ-789', model: 'Honda Civic', status: 'On trip' }
  ],
  drivers: [
    { name: 'Ali Khan', phone: '0300-1111111', status: 'Online' },
    { name: 'Sara Ahmed', phone: '0321-2222222', status: 'Offline' }
  ],
  bookings: [
    { customer: 'Hassan', pickup: 'Airport', dropoff: 'City Center', status: 'Pending' }
  ],
  fuel: [
    { car: 'ABC-123', liters: 30, cost: 9000 }
  ],
  maintenance: [
    { car: 'XYZ-789', service: 'Oil change', due: '2025-12-01' }
  ],
  messages: []
};

// ---------- storage helpers ----------
function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore corrupt data */ }
  const fresh = JSON.parse(JSON.stringify(DEFAULT_STORE));
  saveStore(fresh);
  return fresh;
}

function saveStore(store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

// ---------- small DOM helpers ----------
function $(selector, root) {
  return (root || document).querySelector(selector);
}

function $$(selector, root) {
  return Array.from((root || document).querySelectorAll(selector));
}

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toast(message) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => el.classList.remove('show'), 2500);
}

// ---------- auth ----------
function login(username, password) {
  const user = DEMO_USERS[username];
  if (!user || user.password !== password) return null;
  const session = { username, role: user.role, name: user.name };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
}

function currentSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch (e) {
    return null;
  }
}

// ---------- navigation ----------
function initNav() {
  const toggle = $('#nav-toggle');
  const links = $('#nav-links');
  if (!toggle || !links) return;
  toggle.addEventListener('click', () => links.classList.toggle('open'));
  $$('a', links).forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
}

// ---------- contact form ----------
function initContactForm() {
  const form = $('#contact-form');
  if (!form) return;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const store = loadStore();
    const data = new FormData(form);
    store.messages.push({
      name: data.get('name'),
      email: data.get('email'),
      message: data.get('message'),
      sent: new Date().toISOString()
    });
    saveStore(store);
    form.reset();
    toast('Thanks! Your message was received.');
  });
}

// ---------- login form ----------
function initLoginForm() {
  const form = $('#login-form');
  if (!form) return;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const username = $('#login-username').value.trim().toLowerCase();
    const password = $('#login-password').value;
    const error = $('#login-error');
    const session = login(username, password);
    if (!session) {
      error.textContent = 'Invalid username or password.';
      return;
    }
    error.textContent = '';
    initDashboard();
  });
}

// ---------- dashboard ----------
function initDashboard() {
  const session = currentSession();
  const app = $('#dashboard-app');
  if (!app) return;

  if (!session) {
    app.hidden = true;
    return;
  }

  app.hidden = false;
  $('#user-name').textContent = session.name;
  $('#user-role').textContent = session.role;

  const logoutBtn = $('#logout-btn');
  logoutBtn.onclick = () => {
    logout();
    app.hidden = true;
    toast('Logged out.');
  };

  $$('.side-link').forEach(link => {
    link.onclick = (event) => {
      event.preventDefault();
      showSection(link.dataset.section);
    };
  });

  showSection('overview');
}

function showSection(key) {
  const section = SECTIONS[key] || SECTIONS.overview;
  $$('.side-link').forEach(link => {
    link.classList.toggle('active', link.dataset.section === key);
  });

  const body = $('#section-body');
  const store = loadStore();

  if (key === 'overview') {
    body.innerHTML = `
      <h2>${esc(section.title)}</h2>
      <div class="stats">
        ${stat('Cars', store.cars.length)}
        ${stat('Drivers', store.drivers.length)}
        ${stat('Open bookings', store.bookings.length)}
        ${stat('Messages', store.messages.length)}
      </div>`;
    return;
  }

  body.innerHTML = `<h2>${esc(section.title)}</h2>
    <div class="table-wrap">${renderTable(key, store)}</div>`;
}

function stat(label, value) {
  return `<div class="stat-card"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`;
}

function renderTable(key, store) {
  const section = SECTIONS[key];
  const rows = store[key] || [];
  const head = section.columns.map(c => `<th>${esc(c)}</th>`).join('');
  const body = rows.map(row => {
    const cells = Object.values(row).map(v => `<td>${esc(v)}</td>`).join('');
    return `<tr>${cells}</tr>`;
  }).join('');
  return `
    <table>
      <thead class="table-head"><tr>${head}</tr></thead>
      <tbody>${body || '<tr><td colspan="' + section.columns.length + '">No records yet.</td></tr>'}</tbody>
    </table>
    <button id="add-row" class="btn btn-primary btn-small" data-section="${esc(key)}">Add record</button>`;
}

function addRow(key) {
  const section = SECTIONS[key];
  if (!section || !section.columns) return;
  const store = loadStore();
  const row = {};
  section.columns.forEach(col => {
    row[col.toLowerCase()] = prompt(col + ':') || '';
  });
  store[key] = store[key] || [];
  store[key].push(row);
  saveStore(store);
  toast('Record added.');
  showSection(key);
}

// ---------- boot ----------
document.addEventListener('click', (event) => {
  const add = event.target.closest('#add-row');
  if (add) addRow(add.dataset.section);
});

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initContactForm();
  initLoginForm();
  initDashboard();
});