# AM.OnlineTaxiBooking

Multi-tenant taxi booking and ride-hailing SaaS (Django REST backend, PostgreSQL, Redis, Channels, Leaflet/OpenStreetMap frontend).

## Architecture

- **Frontend (static):** `index.html`, `css/style.css`, `js/config.js`, `js/api.js`, `js/app.js`. Can be published on any static host, including the CodeAIBC publishing platform.
- **Backend (Django):** `taxi_saas/` and `core/`. Must be hosted on a server or container platform that runs Python. It is **not** run by the static publishing platform.
- **Database:** PostgreSQL. No production data is stored in the browser.
- **Real-time:** Django Channels over Redis (planned, Stage F).

## What works where

| Feature | Static preview (no backend) | Needs backend hosted |
|---|---|---|
| Public pages (Home, About, Features, Services, Pricing, Contact layout) | Yes | No |
| Visual design, navigation, responsive layout | Yes | No |
| Sign up, login, logout | No, shows "backend not connected" | Yes |
| Role dashboards (Super Admin, Owner, Dispatcher, Driver, Customer) | No | Yes |
| Taxi CRUD modules (fleet, drivers, bookings, etc.) | No | Yes |
| GPS tracking, nearby drivers, live maps with driver data | No | Yes |
| Ride matching, fare negotiation, WebSocket updates | No | Yes (plus Redis) |

The static site never fabricates data. When the API is unreachable it shows a clear message.

## Local development

Requirements: Python 3.12, PostgreSQL 14+, optionally Redis 7 for WebSockets.

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # then edit values
# Load .env into your shell or use python-dotenv in settings.
python manage.py migrate
python manage.py create_demo_data  # optional sample data
python manage.py test core
python manage.py runserver
```

Serve the frontend by opening `index.html` through any static server, for example `python -m http.server 5500`, and set `window.AM_CONFIG.API_BASE_URL` in `js/config.js` to `http://localhost:8000` if the API is on another origin.

## Production deployment

### 1. Backend (Docker, on a VPS or container host)

```bash
cp .env.example .env               # set real secrets, hosts, DB password
docker compose -f deploy/docker-compose.yml --env-file .env up --build -d
docker compose -f deploy/docker-compose.yml exec backend python manage.py createsuperuser
```

Put the backend behind HTTPS (Nginx, Caddy or your host's TLS). Set `DJANGO_ALLOWED_HOSTS` and `CSRF_TRUSTED_ORIGINS` to your API domain, and `CORS_ALLOWED_ORIGINS` to the exact frontend origin.

To use the production settings overlay, set `DJANGO_SETTINGS_MODULE=taxi_saas.settings_production` or import `deploy/settings_production.py` from `taxi_saas/settings.py`. The overlay requires `DJANGO_SECRET_KEY` and all `POSTGRES_*` variables and refuses to start without them.

### 2. Frontend (static publishing)

1. Edit `js/config.js` and set `API_BASE_URL` to your backend origin (for example `https://api.example.com`), or leave it empty if the frontend and backend share one origin behind a reverse proxy.
2. Publish the project folder through CodeAIBC Studio or any static host.
3. Confirm the frontend origin is listed in `CORS_ALLOWED_ORIGINS` on the backend.

### 3. Security checklist

- `DJANGO_DEBUG=0` in production.
- Unique, long `DJANGO_SECRET_KEY`; never commit `.env`.
- HTTPS everywhere; HSTS is enabled by the overlay.
- Session and CSRF cookies are `Secure`; `SameSite=None` is required for cross-origin frontends.
- Tenant identity comes only from the authenticated session on the server, never from request bodies.

## Status

- Frontend API client and runtime configuration: added (`js/config.js`, `js/api.js`).
- Production settings overlay, Dockerfile and Compose file: added (`deploy/`).
- Not yet done: `js/app.js` still uses localStorage and must be switched to `AMApi` in the next stage; `taxi_saas/settings.py`, `taxi_saas/urls.py`, `taxi_saas/asgi.py`, `core/*` have not been inspected or modified in this change; the Docker image has not been built or run; no tests were executed in this change.