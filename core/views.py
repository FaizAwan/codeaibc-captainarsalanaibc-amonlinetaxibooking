"""Page views: public website, auth, and role-based dashboards."""
from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.shortcuts import redirect, render
from django.views.decorators.http import require_http_methods

from core.forms import ContactForm, SignupForm
from core.models import Role, Booking, Car, Driver, Tenant
from core.permissions import role_required


def home(request):
    return render(request, "public/home.html")


def about(request):
    return render(request, "public/about.html")


def features(request):
    return render(request, "public/features.html")


def services(request):
    return render(request, "public/services.html")


@require_http_methods(["GET", "POST"])
def contact(request):
    form = ContactForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        form.save()
        messages.success(request, "Thanks! We will contact you soon.")
        return redirect("contact")
    return render(request, "public/contact.html", {"form": form})


@require_http_methods(["GET", "POST"])
def signup(request):
    form = SignupForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        user = form.save()
        login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        return redirect("dashboard")
    return render(request, "public/signup.html", {"form": form})


@require_http_methods(["GET", "POST"])
def login_view(request):
    error = None
    if request.method == "POST":
        user = authenticate(
            request,
            username=request.POST.get("email", "").lower(),
            password=request.POST.get("password", ""),
        )
        if user is not None and user.is_active:
            login(request, user)
            return redirect("dashboard")
        error = "Invalid email or password."
    return render(request, "auth/login.html", {"error": error})


@require_http_methods(["POST"])
def logout_view(request):
    logout(request)
    return redirect("home")


@role_required(Role.OWNER, Role.DISPATCHER, Role.DRIVER, Role.CUSTOMER, Role.SUPER_ADMIN)
def dashboard_router(request):
    """Send each role to its own dashboard."""
    routes = {
        Role.SUPER_ADMIN: "admin_dashboard",
        Role.OWNER: "owner_dashboard",
        Role.DISPATCHER: "dispatcher_dashboard",
        Role.DRIVER: "driver_dashboard",
        Role.CUSTOMER: "customer_dashboard",
    }
    return redirect(routes.get(request.user.role, "customer_dashboard"))


@role_required(Role.OWNER)
def owner_dashboard(request):
    tenant = request.tenant
    context = {
        "total_bookings": Booking.objects.for_tenant(tenant).count(),
        "available_cars": Car.objects.for_tenant(tenant).filter(is_available=True).count(),
        "active_drivers": Driver.objects.for_tenant(tenant).filter(is_available=True).count(),
    }
    return render(request, "dashboard/owner.html", context)


@role_required(Role.DISPATCHER)
def dispatcher_dashboard(request):
    bookings = Booking.objects.for_tenant(request.tenant).order_by("-pickup_at")[:20]
    return render(request, "dashboard/dispatcher.html", {"bookings": bookings})


@role_required(Role.DRIVER)
def driver_dashboard(request):
    return render(request, "dashboard/driver.html")


@role_required(Role.CUSTOMER)
def customer_dashboard(request):
    bookings = Booking.objects.for_tenant(request.tenant).filter(customer=request.user)
    return render(request, "dashboard/customer.html", {"bookings": bookings})


@role_required(Role.SUPER_ADMIN)
def admin_dashboard(request):
    context = {
        "tenant_count": Tenant.objects.count(),
        "active_tenants": sum(1 for t in Tenant.objects.all() if t.is_access_allowed()),
    }
    return render(request, "dashboard/admin.html", context)


def subscription_expired(request):
    return render(request, "auth/subscription_expired.html", status=402)