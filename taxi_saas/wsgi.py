"""WSGI entry point for the taxi_saas project."""
import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "taxi_saas.settings")

application = get_wsgi_application()