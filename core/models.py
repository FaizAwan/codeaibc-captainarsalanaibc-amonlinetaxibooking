"""Core data models. Every business record carries a tenant foreign key."""
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone

from core.tenancy import TenantScopedManager


class Role(models.TextChoices):
    SUPER_ADMIN = "super_admin", "Super Admin"
    OWNER = "owner", "Business Owner"
    DISPATCHER = "dispatcher", "Dispatcher"
    DRIVER = "driver", "Driver"
    CUSTOMER = "customer", "Customer"


class Plan(models.Model):
    name = models.CharField(max_length=80, unique=True)
    price_pkr = models.PositiveIntegerField(default=6000)
    duration_days = models.PositiveIntegerField(default=30)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["price_pkr"]

    def __str__(self):
        return f"{self.name} (PKR {self.price_pkr})"


class Tenant(models.Model):
    """One taxi business account."""
    name = models.CharField(max_length=150, unique=True)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=30, blank=True)
    address = models.CharField(max_length=255, blank=True)
    is_suspended = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=["is_suspended"])]

    def __str__(self):
        return self.name

    @property
    def active_subscription(self):
        return self.subscriptions.filter(
            status=Subscription.Status.ACTIVE,
            expires_on__gte=timezone.localdate(),
        ).order_by("-expires_on").first()

    def is_access_allowed(self):
        return not self.is_suspended and self.active_subscription is not None


class User(AbstractUser):
    """Custom user with a role and an optional tenant (Super Admin has none)."""
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.CUSTOMER)
    tenant = models.ForeignKey(
        Tenant, null=True, blank=True, on_delete=models.CASCADE, related_name="users"
    )
    phone = models.CharField(max_length=30, blank=True)

    class Meta:
        indexes = [models.Index(fields=["tenant", "role"])]

    @property
    def is_super_admin(self):
        return self.role == Role.SUPER_ADMIN or self.is_superuser


class Subscription(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending verification"
        ACTIVE = "active", "Active"
        EXPIRED = "expired", "Expired"

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="subscriptions")
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT)
    starts_on = models.DateField()
    expires_on = models.DateField()
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    objects = TenantScopedManager()

    class Meta:
        indexes = [models.Index(fields=["tenant", "status", "expires_on"])]

    def is_expiring_soon(self, days=5):
        return self.status == self.Status.ACTIVE and (self.expires_on - timezone.localdate()).days <= days


class Payment(models.Model):
    class Method(models.TextChoices):
        JAZZCASH = "jazzcash", "JazzCash"
        EASYPAISA = "easypaisa", "Easypaisa"
        CARD = "card", "Debit/Credit Card"
        BANK = "bank", "Bank Transfer"

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="payments")
    subscription = models.ForeignKey(Subscription, null=True, blank=True, on_delete=models.SET_NULL)
    amount_pkr = models.PositiveIntegerField()
    method = models.CharField(max_length=12, choices=Method.choices)
    reference = models.CharField(max_length=80, unique=True)
    is_approved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    objects = TenantScopedManager()

    class Meta:
        indexes = [models.Index(fields=["tenant", "created_at"])]


class Car(models.Model):
    class Type(models.TextChoices):
        ECONOMY = "economy", "Economy"
        SEDAN = "sedan", "Sedan"
        SUV = "suv", "SUV"
        VAN = "van", "Van"

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="cars")
    registration_no = models.CharField(max_length=30)
    make_model = models.CharField(max_length=80)
    vehicle_type = models.CharField(max_length=12, choices=Type.choices, default=Type.ECONOMY)
    capacity = models.PositiveSmallIntegerField(default=4)
    is_available = models.BooleanField(default=True)
    maintenance_due = models.DateField(null=True, blank=True)
    objects = TenantScopedManager()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["tenant", "registration_no"], name="uniq_car_reg_per_tenant")
        ]
        indexes = [models.Index(fields=["tenant", "is_available"])]

    def __str__(self):
        return self.registration_no


class Driver(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="drivers")
    user = models.OneToOneField(User, null=True, blank=True, on_delete=models.SET_NULL)
    full_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=30)
    licence_no = models.CharField(max_length=60)
    licence_expiry = models.DateField(null=True, blank=True)
    car = models.ForeignKey(Car, null=True, blank=True, on_delete=models.SET_NULL, related_name="drivers")
    is_available = models.BooleanField(default=True)
    commission_percent = models.DecimalField(max_digits=5, decimal_places=2, default=20)
    objects = TenantScopedManager()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["tenant", "licence_no"], name="uniq_licence_per_tenant")
        ]
        indexes = [models.Index(fields=["tenant", "is_available"])]

    def __str__(self):
        return self.full_name


class Booking(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        CANCELLED = "cancelled", "Cancelled"
        COMPLETED = "completed", "Completed"

    class Channel(models.TextChoices):
        ONLINE = "online", "Online"
        PHONE = "phone", "Phone (dispatcher)"

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="bookings")
    customer = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="bookings")
    customer_name = models.CharField(max_length=120)
    customer_phone = models.CharField(max_length=30)
    pickup = models.CharField(max_length=255)
    dropoff = models.CharField(max_length=255)
    pickup_at = models.DateTimeField()
    vehicle_type = models.CharField(max_length=12, choices=Car.Type.choices, default=Car.Type.ECONOMY)
    distance_km = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    fare_pkr = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    channel = models.CharField(max_length=8, choices=Channel.choices, default=Channel.ONLINE)
    created_at = models.DateTimeField(auto_now_add=True)
    objects = TenantScopedManager()

    class Meta:
        ordering = ["-pickup_at"]
        indexes = [
            models.Index(fields=["tenant", "status"]),
            models.Index(fields=["tenant", "pickup_at"]),
        ]


class Trip(models.Model):
    class Status(models.TextChoices):
        ASSIGNED = "assigned", "Assigned"
        ONGOING = "ongoing", "Ongoing"
        DONE = "done", "Completed"

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="trips")
    booking = models.OneToOneField(Booking, on_delete=models.CASCADE, related_name="trip")
    driver = models.ForeignKey(Driver, null=True, blank=True, on_delete=models.SET_NULL, related_name="trips")
    car = models.ForeignKey(Car, null=True, blank=True, on_delete=models.SET_NULL, related_name="trips")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.ASSIGNED)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    objects = TenantScopedManager()

    class Meta:
        indexes = [models.Index(fields=["tenant", "status"])]


class Fuel(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="fuel_records")
    car = models.ForeignKey(Car, on_delete=models.CASCADE, related_name="fuel_records")
    litres = models.DecimalField(max_digits=7, decimal_places=2)
    cost_pkr = models.PositiveIntegerField()
    filled_on = models.DateField()
    objects = TenantScopedManager()

    class Meta:
        indexes = [models.Index(fields=["tenant", "filled_on"])]


class Maintenance(models.Model):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="maintenance_records")
    car = models.ForeignKey(Car, on_delete=models.CASCADE, related_name="maintenance_records")
    description = models.CharField(max_length=255)
    cost_pkr = models.PositiveIntegerField(default=0)
    service_date = models.DateField()
    next_due = models.DateField(null=True, blank=True)
    objects = TenantScopedManager()

    class Meta:
        indexes = [models.Index(fields=["tenant", "next_due"])]

    def is_due_soon(self, days=7):
        return bool(self.next_due) and (self.next_due - timezone.localdate()).days <= days


class ContactMessage(models.Model):
    name = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=30, blank=True)
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} <{self.email}>"