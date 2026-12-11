"""Tenant isolation: every request is bound to the logged-in user's tenant.

The tenant is NEVER read from request data sent by the browser.
"""
from django.http import HttpResponseForbidden
from django.shortcuts import redirect
from django.utils import timezone
from django.db import models


class TenantScopedQuerySet(models.QuerySet):
    def for_tenant(self, tenant):
        if tenant is None:
            return self.none()
        return self.filter(tenant=tenant)


class TenantScopedManager(models.Manager):
    def get_queryset(self):
        return TenantScopedQuerySet(self.model, using=self._db)

    def for_tenant(self, tenant):
        return self.get_queryset().for_tenant(tenant)


class TenantMiddleware:
    """Attaches request.tenant from the authenticated user, never from input."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        user = getattr(request, "user", None)
        request.tenant = None
        if user is not None and user.is_authenticated:
            request.tenant = getattr(user, "tenant", None)
        return self.get_response(request)


class SubscriptionGuardMiddleware:
    """Blocks tenants whose subscription expired or whose account is suspended."""

    EXEMPT_PREFIXES = ("/admin/", "/static/", "/login/", "/logout/", "/subscription-expired/",
                       "/", "/about/", "/features/", "/services/", "/contact/", "/signup/", "/api/contact/")

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = request.path
        user = getattr(request, "user", None)
        tenant = getattr(request, "tenant", None)
        if (
            user is not None
            and user.is_authenticated
            and not user.is_super_admin
            and tenant is not None
            and path.startswith(("/dashboard/", "/api/"))
        ):
            if not tenant.is_access_allowed():
                if path.startswith("/api/"):
                    return HttpResponseForbidden("Subscription inactive.")
                return redirect("subscription_expired")
        return self.get_response(request)