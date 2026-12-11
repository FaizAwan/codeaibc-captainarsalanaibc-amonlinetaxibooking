# Online Taxi Booking (CodeAIBC Studio)

## What the preview shows
The preview runs the static front end: `index.html`, `css/style.css` and `js/app.js`.
It stores demo data in your browser (localStorage), so it works without a server.

## Running the full Django backend locally
The Django project is for local use with PostgreSQL. It is not run by the preview.

1. Copy `.env.example` to `.env` and set `DATABASE_URL` and `SECRET_KEY`.
2. Install and run:

```
pip install -r requirements.txt
python manage.py migrate
python manage.py create_demo_data
python manage.py runserver
```

Note: `manage.py` is needed only for the local Django run. When running locally, create it again with the standard Django template (`python -m django startproject`) or ask CodeAIBC to restore it.