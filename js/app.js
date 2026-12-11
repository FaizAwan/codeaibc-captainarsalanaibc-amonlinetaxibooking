/* =====================================================================
   AM.OnlineTaxiBooking - frontend controller
   - Public website: nav, contact, login, signup, hash routing
   - Dashboard: sidebar navigation, one module visible at a time,
     role-based menu filtering, responsive mobile drawer
   NOTE: data is a DEMO store in localStorage until the Django REST API
   is connected via js/api.js. Role checks here are UI only; the real
   permission enforcement lives in the Django API.
   ===================================================================== */

/* ---------- Helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

function toast(message) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 2600);
}

/* ---------- Demo data store (replace with API later) ---------- */
const STORE_KEY = "amtaxi_demo_store_v2";

const DEMO_USERS = [
  { username: "owner", password: "owner123", name: "Fleet Owner", role: "owner" },
  { username: "dispatch", password: "dispatch123", name: "Dispatcher", role: "dispatcher" },
  { username: "driver", password: "driver123", name: "Driver One", role: "driver" },
  { username: "customer", password: "customer123", name: "Customer", role: "customer" },
  { username: "admin", password: "admin123", name: "Platform Admin", role: "admin" },
];

function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.warn("Store read failed", err);
  }
  return {
    bookings: [
      { id: "BK-1001", customer: "Ali Khan", pickup: "Gulberg", dropoff: "Airport", status: "Confirmed", fare: 1800 },
      { id: "BK-1002", customer: "Sara Ahmed", pickup: "DHA", dropoff: "Mall Road", status: "Pending", fare: 950 },
    ],
    drivers: [
      { id: "DR-01", name: "Usman Tariq", phone: "0300-1111111", status: "Available" },
      { id: "DR-02", name: "Bilal Raza", phone: "0321-2222222", status: "On trip" },
    ],
    vehicles: [
      { id: "VH-01", plate: "ABC-123", model: "Toyota Corolla", status: "Active" },
      { id: "VH-02", plate: "XYZ-789", model: "Honda Civic", status: "Maintenance" },
    ],
    customers: [
      { id: "CU-01", name: "Ali Khan", phone: "0333-3333333", city: "Lahore" },
    ],
    dispatch: [
      { id: "DS-01", booking: "BK-1002", driver: "Usman Tariq", status: "Assigned" },
    ],
    trips: [
      { id: "TR-01", booking: "BK-1001", distance: "18 km", duration: "32 min", status: "Completed" },
    ],
    payments: [
      { id: "PY-01", booking: "BK-1001", amount: 1800, method: "Cash", status: "Paid" },
      { id: "PY-02", booking: "BK-1002", amount: 950, method: "Card", status: "Pending" },
    ],
    messages: [],
  };
}

function saveStore(store) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch (err) {
    console.warn("Store write failed", err);
  }
}

/* ---------- Session ---------- */
const SESSION_KEY = "amtaxi_session_v2";

function currentSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  } catch (err) {
    return null;
  }
}

function login(username, password) {
  const user = DEMO_USERS.find(
    (u) => u.username === username.trim() && u.password === password
  );
  if (!user) return null;
  const session = { username: user.username, name: user.name, role: user.role };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
}

/* ---------- Public website ---------- */
const PUBLIC_PAGES = ["home", "about", "features", "services", "contact", "login", "signup"];

function showPublicPage(name) {
  const target = PUBLIC_PAGES.includes(name) ? name : "home";
  $$(".public-page").forEach((page) => {
    page.hidden = page.dataset.page !== target;
  });
  $$("#nav-links a").forEach((link) => {
    link.classList.toggle("active", link.dataset.route === target);
  });
  closeMobileNav();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function initPublicNav() {
  const toggle = $("#nav-toggle");
  const links = $("#nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }
  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-route]");
    if (!link) return;
    event.preventDefault();
    const route = link.dataset.route;
    if (location.hash === `#${route}`) {
      route === "home" ? showPublicPage(route) : route_(route);
    } else {
      location.hash = `#${route}`;
    }
  });
}

function route_(name) {
  route();
}

function closeMobileNav() {
  $("#nav-links")?.classList.remove("open");
  $("#nav-toggle")?.setAttribute("aria-expanded", "false");
}

function initContactForm() {
  const form = $("#contact-form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("#contact-name").value.trim();
    const email = $("#contact-email").value.trim();
    const message = $("#contact-message").value.trim();
    if (!name || !email || !message) {
      toast("Please fill in all fields.");
      return;
    }
    const store = loadStore();
    store.messages.push({ name, email, message, at: new Date().toISOString() });
    saveStore(store);
    form.reset();
    toast("Thanks! Your message was sent.");
  });
}

function initLoginForm() {
  const form = $("#login-form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const username = $("#login-username").value;
    const password = $("#login-password").value;
    const errorBox = $("#login-error");
    const session = login(username, password);
    if (!session) {
      errorBox.textContent = "Invalid username or password.";
      errorBox.hidden = false;
      return;
    }
    errorBox.hidden = true;
    form.reset();
    toast(`Welcome, ${session.name}!`);
    location.hash = "#dashboard";
  });
}

function initSignupForm() {
  const form = $("#signup-form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    toast("Sign up is connected to the backend. Please log in with a demo account.");
    location.hash = "#login";
  });
}

/* ---------- Dashboard: navigation definition ---------- */
const ALL_ROLES = ["owner", "dispatcher", "driver", "customer", "admin"];

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { key: "dashboard", label: "Dashboard", icon: "&#x25A6;", roles: ALL_ROLES },
    ],
  },
  {
    label: "Operations",
    items: [
      { key: "bookings", label: "Bookings", icon: "&#x1F4C5;", roles: ["owner", "dispatcher", "customer", "admin"] },
      { key: "dispatch", label: "Dispatch", icon: "&#x1F4E1;", roles: ["owner", "dispatcher", "admin"] },
      { key: "trips", label: "Trips", icon: "&#x1F6E3;", roles: ["owner", "dispatcher", "driver", "admin"] },
      { key: "gps", label: "GPS & Live Tracking", icon: "&#x1F4CD;", roles: ["owner", "dispatcher", "driver", "admin"] },
    ],
  },
  {
    label: "Fleet",
    items: [
      { key: "drivers", label: "Drivers", icon: "&#x1F9D1;", roles: ["owner", "dispatcher", "admin"] },
      { key: "vehicles", label: "Vehicles", icon: "&#x1F698;", roles: ["owner", "dispatcher", "admin"] },
    ],
  },
  {
    label: "People & Money",
    items: [
      { key: "customers", label: "Customers", icon: "&#x1F465;", roles: ["owner", "dispatcher", "admin"] },
      { key: "payments", label: "Payments", icon: "&#x1F4B3;", roles: ["owner", "customer", "admin"] },
      { key: "reports", label: "Reports", icon: "&#x1F4CA;", roles: ["owner", "admin"] },
    ],
  },
  {
    label: "Account",
    items: [
      { key: "settings", label: "Settings", icon: "&#x2699;", roles: ALL_ROLES },
    ],
  },
];

const MODULE_TITLES = Object.fromEntries(
  NAV_GROUPS.flatMap((g) => g.items.map((i) => [i.key, i.label]))
);

const TABLE_MODULES = {
  bookings: {
    title: "Bookings",
    columns: ["id", "customer", "pickup", "dropoff", "status", "fare"],
    headers: ["ID", "Customer", "Pickup", "Drop-off", "Status", "Fare (PKR)"],
    fields: [["customer", "Customer"], ["pickup", "Pickup"], ["dropoff", "Drop-off"], ["fare", "Fare"]],
  },
  drivers: {
    title: "Drivers",
    columns: ["id", "name", "phone", "status"],
    headers: ["ID", "Name", "Phone", "Status"],
    fields: [["name", "Name"], ["phone", "Phone"]],
  },
  vehicles: {
    title: "Vehicles",
    columns: ["id", "plate", "model", "status"],
    headers: ["ID", "Plate", "Model", "Status"],
    fields: [["plate", "Plate"], ["model", "Model"]],
  },
  customers: {
    title: "Customers",
    columns: ["id", "name", "phone", "city"],
    headers: ["ID", "Name", "Phone", "City"],
    fields: [["name", "Name"], ["phone", "Phone"], ["city", "City"]],
  },
  dispatch: {
    title: "Dispatch",
    columns: ["id", "booking", "driver", "status"],
    headers: ["ID", "Booking", "Driver", "Status"],
    fields: [["booking", "Booking"], ["driver", "Driver"]],
  },
  trips: {
    title: "Trips",
    columns: ["id", "booking", "distance", "duration", "status"],
    headers: ["ID", "Booking", "Distance", "Duration", "Status"],
    fields: [["booking", "Booking"], ["distance", "Distance"], ["duration", "Duration"]],
  },
  payments: {
    title: "Payments",
    columns: ["id", "booking", "amount", "method", "status"],
    headers: ["ID", "Booking", "Amount (PKR)", "Method", "Status"],
    fields: [["booking", "Booking"], ["amount", "Amount"], ["method", "Method"]],
  },
};

/* ---------- Dashboard: shell ---------- */
function showDashboard(session) {
  $("#public-app").hidden = true;
  $("#dashboard-app").hidden = false;
  document.body.classList.add("in-dashboard");

  $("#user-name").textContent = session.name;
  $("#user-role").textContent = session.role.charAt(0).toUpperCase() + session.role.slice(1);
  $("#user-avatar").textContent = session.name.charAt(0).toUpperCase();

  buildSidebar(session);
  navigateTo("dashboard");
}

function showPublic() {
  $("#dashboard-app").hidden = true;
  $("#public-app").hidden = false;
  document.body.classList.remove("in-dashboard");
  closeSidebar();
}

function buildSidebar(session) {
  const nav = $("#sidebar-nav");
  nav.innerHTML = NAV_GROUPS.map((group) => {
    const visible = group.items.filter((item) => item.roles.includes(session.role));
    if (!visible.length) return "";
    return `
      <div class="nav-group">
        <div class="nav-label">${esc(group.label)}</div>
        ${visible.map((item) => `
          <button class="nav-item" type="button" data-module="${esc(item.key)}" title="${esc(item.label)}">
            <span class="nav-icon">${item.icon}</span>
            <span class="nav-text">${esc(item.label)}</span>
          </button>
        `).join("")}
      </div>`;
  }).join("");

  nav.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      location.hash = `#dashboard/${btn.dataset.module}`;
      closeSidebar();
    });
  });
}

/* Show ONLY the selected module. Enforces role on the frontend too. */
function navigateTo(moduleKey) {
  const session = currentSession();
  if (!session) {
    showPublic();
    return;
  }
  const allowed = NAV_GROUPS.flatMap((g) => g.items)
    .find((i) => i.key === moduleKey && i.roles.includes(session.role));
  const key = allowed ? moduleKey : "dashboard";

  $$("#sidebar-nav .nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.module === key);
  });
  $("#page-title").textContent = MODULE_TITLES[key] || "Dashboard";
  renderModule(key, session);
  document.title = `${MODULE_TITLES[key] || "Dashboard"} · AM.OnlineTaxiBooking`;
}

function renderModule(key, session) {
  const body = $("#section-body");
  body.classList.remove("fade-in");
  void body.offsetWidth; // restart animation
  body.classList.add("fade-in");

  if (key === "dashboard") return renderOverview(session);
  if (key === "gps") return renderGps();
  if (key === "reports") return renderReports();
  if (key === "settings") return renderSettings(session);
  if (TABLE_MODULES[key]) return renderTableModule(key, session);
  body.innerHTML = emptyState("This module is not available.");
}

/* ---------- Generic table module ---------- */
function renderTableModule(key, session) {
  const config = TABLE_MODULES[key];
  const store = loadStore();
  const rows = store[key] || [];
  const canAdd = ["owner", "dispatcher", "admin"].includes(session.role) ||
    (key === "bookings" && session.role === "customer") ||
    (key === "payments" && session.role === "customer");
  const body = $("#section-body");

  body.innerHTML = `
    <div class="module-toolbar glass-card">
      <input id="module-search" class="input search" type="search" placeholder="Search ${esc(config.title.toLowerCase())}..." />
      ${canAdd ? `<button id="module-add" class="btn btn-primary" type="button">+ New</button>` : ""}
    </div>
    <div class="table-wrap glass-card">
      ${rows.length ? tableHtml(config, rows) : emptyState(`No ${config.title.toLowerCase()} yet.`)}
    </div>
  `;

  $("#module-search").addEventListener("input", (e) => filterRows(e.target.value));
  $("#module-add")?.addEventListener("click", () => addRow(key, config));
}

function tableHtml(config, rows) {
  const head = config.headers.map((h) => `<th>${esc(h)}</th>`).join("");
  const body = rows.map((row) => `
    <tr>${config.columns.map((c) => `<td>${esc(row[c])}</td>`).join("")}</tr>
  `).join("");
  return `<table class="data-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function filterRows(query) {
  const q = query.trim().toLowerCase();
  $$("#section-body .data-table tbody tr").forEach((tr) => {
    tr.hidden = q && !tr.textContent.toLowerCase().includes(q);
  });
}

function addRow(key, config) {
  const values = {};
  for (const [field, label] of config.fields) {
    const value = prompt(`${label}:`);
    if (value === null) return; // cancelled
    values[field] = value.trim();
  }
  const store = loadStore();
  const list = store[key] || [];
  const prefix = key.slice(0, 2).toUpperCase();
  const id = `${prefix}-${String(list.length + 1).padStart(3, "0")}`;
  list.push({ id, status: "New", ...values });
  store[key] = list;
  saveStore(store);
  toast(`${config.title} saved (demo store).`);
  navigateTo(key);
}

function emptyState(message) {
  return `<div class="empty-state glass-card"><p>${esc(message)}</p></div>`;
}

function stat(label, value) {
  return `
    <div class="glass-card stat">
      <span class="stat-label">${esc(label)}</span>
      <span class="stat-value">${esc(value)}</span>
    </div>`;
}

/* ---------- Dashboard overview ---------- */
function renderOverview(session) {
  const store = loadStore();
  const count = (k) => (store[k] || []).length;
  const revenue = (store.payments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
  $("#section-body").innerHTML = `
    <div class="welcome glass-card">
      <h2>Welcome back, ${esc(session.name)}</h2>
      <p class="muted">Here is a snapshot of your operations today.</p>
    </div>
    <div class="stats">
      ${stat("Bookings", count("bookings"))}
      ${stat("Active drivers", count("drivers"))}
      ${stat("Vehicles", count("vehicles"))}
      ${stat("Revenue (PKR)", revenue)}
    </div>
  `;
}

/* ---------- GPS & Live Tracking (static placeholder until API) ---------- */
function renderGps() {
  $("#section-body").innerHTML = `
    <div class="glass-card">
      <h2>GPS & Live Tracking</h2>
      <p class="muted">Live vehicle positions appear here once the backend tracking API is connected.</p>
      <div class="map-placeholder">Map area</div>
    </div>
  `;
}

/* ---------- Reports ---------- */
function renderReports() {
  const store = loadStore();
  const paid = (store.payments || []).filter((p) => p.status === "Paid")
    .reduce((s, p) => s + Number(p.amount || 0), 0);
  const pending = (store.payments || []).filter((p) => p.status !== "Paid")
    .reduce((s, p) => s + Number(p.amount || 0), 0);
  $("#section-body").innerHTML = `
    <div class="stats">
      ${stat("Paid (PKR)", paid)}
      ${stat("Pending (PKR)", pending)}
      ${stat("Completed trips", (store.trips || []).filter((t) => t.status === "Completed").length)}
    </div>
  `;
}

/* ---------- Settings ---------- */
function renderSettings(session) {
  $("#section-body").innerHTML = `
    <div class="glass-card form-card">
      <h2>Account settings</h2>
      <div class="field"><label>Name</label><input class="input" value="${esc(session.name)}" disabled /></div>
      <div class="field"><label>Username</label><input class="input" value="${esc(session.username)}" disabled /></div>
      <div class="field"><label>Role</label><input class="input" value="${esc(session.role)}" disabled /></div>
      <p class="muted">Profile editing is available once the backend API is connected.</p>
    </div>
  `;
}

/* ---------- Responsive sidebar ---------- */
function isMobile() {
  return window.matchMedia("(max-width: 900px)").matches;
}

function openSidebar() {
  $("#sidebar").classList.add("open");
  $("#sidebar-backdrop").classList.add("show");
  $("#hamburger").setAttribute("aria-expanded", "true");
}

function closeSidebar() {
  $("#sidebar")?.classList.remove("open");
  $("#sidebar-backdrop")?.classList.remove("show");
  $("#hamburger")?.setAttribute("aria-expanded", "false");
}

function initSidebar() {
  $("#hamburger").addEventListener("click", () => {
    $("#sidebar").classList.contains("open") ? closeSidebar() : openSidebar();
  });
  $("#sidebar-backdrop").addEventListener("click", closeSidebar);
  $("#sidebar-collapse").addEventListener("click", () => {
    const collapsed = document.body.classList.toggle("sidebar-collapsed");
    $("#sidebar-collapse").innerHTML = collapsed ? "&#10095;" : "&#10094;";
    $("#sidebar-collapse").setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
  });
  $("#notif-btn").addEventListener("click", () => toast("No new notifications."));
  $("#logout-btn").addEventListener("click", doLogout);
  $("#sidebar-logout").addEventListener("click", doLogout);
  window.addEventListener("resize", () => {
    if (!isMobile()) closeSidebar();
  });
}

function doLogout() {
  logout();
  closeSidebar();
  toast("You have been logged out.");
  location.hash = "#home";
  showPublic();
}

/* ---------- Hash router ---------- */
function route() {
  const hash = location.hash.replace(/^#/, "") || "home";
  const session = currentSession();

  if (hash.startsWith("dashboard")) {
    if (!session) {
      toast("Please log in to open the dashboard.");
      location.hash = "#login";
      return;
    }
    const moduleKey = hash.split("/")[1] || "dashboard";
    if ($("#dashboard-app").hidden) showDashboard(session);
    navigateTo(moduleKey);
    return;
  }

  if (session && (hash === "login" || hash === "signup")) {
    location.hash = "#dashboard";
    return;
  }
  showPublic();
  showPublicPage(hash);
}

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  initPublicNav();
  initContactForm();
  initLoginForm();
  initSignupForm();
  initSidebar();

  window.addEventListener("hashchange", route);
  route();
});