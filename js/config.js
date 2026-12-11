/*
 * Runtime configuration for AM.OnlineTaxiBooking.
 *
 * The static frontend is published without the Django backend, so the API base
 * URL is read from here at runtime. For a separately hosted backend, change
 * API_BASE_URL to the full origin of the API, for example:
 *   window.AM_CONFIG.API_BASE_URL = "https://api.example.com";
 * Leave it as an empty string to use same-origin relative URLs (/api/...).
 */
window.AM_CONFIG = Object.assign(
  {
    APP_NAME: "AM.OnlineTaxiBooking",
    API_BASE_URL: "",
    API_PREFIX: "/api",
    WS_PATH: "/ws/",
    REQUEST_TIMEOUT_MS: 15000,
    GPS_UPDATE_INTERVAL_MS: 5000,
    MAP_TILE_URL: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    ROUTING_URL: "https://router.project-osrm.org",
    GEOCODING_URL: "https://nominatim.openstreetmap.org",
    BACKEND_AVAILABLE: null
  },
  window.AM_CONFIG || {}
);