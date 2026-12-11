# Backend image for AM.OnlineTaxiBooking (Django + Gunicorn/Daphne).
# Build from the project root:  docker build -f deploy/Dockerfile -t am-taxi-backend .
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
        build-essential libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN python manage.py collectstatic --noinput || true

EXPOSE 8000

# Migrate, then serve with Daphne so WebSockets (Channels) work alongside HTTP.
CMD ["sh", "-c", "python manage.py migrate --noinput && daphne -b 0.0.0.0 -p 8000 taxi_saas.asgi:application"]