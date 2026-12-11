from django.http import JsonResponse

from .models import Booking, Car, ContactMessage, Driver
from .permissions import role_required


def _json_body(request):
    import json

    try:
        return json.loads(request.body or b"{}")
    except ValueError:
        return {}


def _serialize(obj):
    data = {}
    for field in obj._meta.fields:
        value = getattr(obj, field.attname)
        data[field.name] = value.isoformat() if hasattr(value, "isoformat") else value
    return data


RESOURCES = {
    "cars": (Car, ["plate", "model", "status"]),
    "drivers": (Driver, ["name", "phone", "status"]),
    "bookings": (Booking, ["customer", "pickup", "dropoff", "status"]),
}


def _clean_payload(data, allowed):
    return {k: data[k] for k in allowed if k in data}


def _validate(payload, allowed):
    missing = [k for k in allowed[:1] if not payload.get(k)]
    return missing


@role_required("owner", "dispatcher")
def collection(request, resource):
    if resource not in RESOURCES:
        return JsonResponse({"error": "Unknown resource"}, status=404)
    model, allowed = RESOURCES[resource]
    if request.method == "GET":
        items = [_serialize(o) for o in model.objects.all()]
        return JsonResponse({"items": items})
    if request.method == "POST":
        payload = _clean_payload(_json_body(request), allowed)
        missing = _validate(payload, allowed)
        if missing:
            return JsonResponse({"error": f"Missing: {', '.join(missing)}"}, status=400)
        obj = model.objects.create(**payload)
        return JsonResponse(_serialize(obj), status=201)
    return JsonResponse({"error": "Method not allowed"}, status=405)


@role_required("owner", "dispatcher")
def item(request, resource, pk):
    if resource not in RESOURCES:
        return JsonResponse({"error": "Unknown resource"}, status=404)
    model, allowed = RESOURCES[resource]
    try:
        obj = model.objects.get(pk=pk)
    except model.DoesNotExist:
        return JsonResponse({"error": "Not found"}, status=404)
    if request.method == "GET":
        return JsonResponse(_serialize(obj))
    if request.method in ("PUT", "PATCH"):
        for key, value in _clean_payload(_json_body(request), allowed).items():
            setattr(obj, key, value)
        obj.save()
        return JsonResponse(_serialize(obj))
    if request.method == "DELETE":
        obj.delete()
        return JsonResponse({"ok": True})
    return JsonResponse({"error": "Method not allowed"}, status=405)


@role_required("owner", "dispatcher", "driver", "customer", "admin")
def dashboard_stats(request):
    tenant = getattr(request, "tenant", None)
    return JsonResponse({
        "cars": Car.objects.count(),
        "drivers": Driver.objects.count(),
        "bookings": Booking.objects.count(),
        "tenant": getattr(tenant, "name", None),
    })


@role_required("owner", "dispatcher", "driver", "customer", "admin")
def me(request):
    user = request.user
    return JsonResponse({
        "username": user.username,
        "role": user.role,
        "tenant": getattr(user.tenant, "name", None),
    })


def contact_submit(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    data = _json_body(request)
    if not data.get("name") or not data.get("email") or not data.get("message"):
        return JsonResponse({"error": "name, email and message are required"}, status=400)
    ContactMessage.objects.create(
        name=data["name"], email=data["email"], message=data["message"]
    )
    return JsonResponse({"ok": True}, status=201)