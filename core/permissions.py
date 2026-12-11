"""Role-based access control decorator."""
from functools import wraps

from django.http import JsonResponse
from django.shortcuts import redirect


def role_required(*allowed_roles):
    """Allow only the listed roles. Works for both page views and JSON APIs."""

    def view(func):
        @wraps(func)
        def decorator(request, *args, **kwargs):
            user = request.user
            if not user.is_authenticated:
                if request.path.startswith("/api/"):
                    return JsonResponse({"error": "Login required."}, status=401)
                return redirect("login")
            if user.role not in allowed_roles and not user.is_super_admin:
                if request.path.startswith("/api/"):
                    return JsonResponse({"error": "Forbidden."}, status=403)
                return redirect("dashboard")
            return func(request, *args, **kwargs)

        return decorator

    return view