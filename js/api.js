/*
 * Thin API client for the Django REST backend.
 *
 * Rules enforced here:
 *  - No tenant_id is ever sent from the browser; the server derives it from the session.
 *  - Session cookies and the CSRF token are sent with every unsafe request.
 *  - No data is persisted in localStorage. Storage happens only in PostgreSQL via the API.
 */
(function () {
  "use strict";

  var cfg = window.AM_CONFIG;

  function url(path) {
    return cfg.API_BASE_URL + cfg.API_PREFIX + path;
  }

  function getCookie(name) {
    var match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return match ? decodeURIComponent(match[1]) : "";
  }

  function request(method, path, body) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, cfg.REQUEST_TIMEOUT_MS);
    var headers = { "Accept": "application/json" };
    var opts = {
      method: method,
      credentials: "include",
      headers: headers,
      signal: controller.signal
    };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    if (method !== "GET" && method !== "HEAD") {
      headers["X-CSRFToken"] = getCookie("csrftoken");
    }
    return fetch(url(path), opts)
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          cfg.BACKEND_AVAILABLE = true;
          if (!res.ok) {
            var err = new Error(data.error || ("Request failed (" + res.status + ")"));
            err.status = res.status;
            err.data = data;
            throw err;
          }
          return data;
        });
      }, function () {
        cfg.BACKEND_AVAILABLE = false;
        var err = new Error("Backend not connected. Start the Django API or set API_BASE_URL in js/config.js.");
        err.status = 0;
        throw err;
      })
      .finally(function () { clearTimeout(timer); });
  }

  window.AMApi = {
    get: function (path) { return request("GET", path); },
    post: function (path, body) { return request("POST", path, body || {}); },
    put: function (path, body) { return request("PUT", path, body || {}); },
    del: function (path) { return request("DELETE", path); },
    isBackendAvailable: function () { return cfg.BACKEND_AVAILABLE; },
    url: url
  };
})();