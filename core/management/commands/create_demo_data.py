from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Creates demo tenants, users and sample taxi data for local testing."

    def handle(self, *args, **options):
        # Imports are inside handle() so Django is fully loaded first.
        from core.models import Tenant, User, Role

        tenant, _ = Tenant.objects.get_or_create(name="Demo Taxi Co", defaults={"slug": "demo-taxi"})
        demo_users = [
            ("owner", Role.OWNER),
            ("dispatcher", Role.DISPATCHER),
            ("driver", Role.DRIVER),
            ("customer", Role.CUSTOMER),
        ]
        for username, role in demo_users:
            user, created = User.objects.get_or_create(
                username=username,
                defaults={"tenant": tenant, "role": role, "email": f"{username}@demo.test"},
            )
            if created:
                user.set_password("demo12345")
                user.save()
        self.stdout.write(self.style.SUCCESS("Demo tenant and users are ready (password: demo12345)."))