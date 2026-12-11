from django import forms
from django.contrib.auth import get_user_model

from core.models import ContactMessage, Tenant, User, Role

class ContactForm(forms.ModelForm):
    class Meta:
        model = ContactMessage
        fields = ["name", "email", "phone", "message"]


class SignupForm(forms.Form):
    business_name = forms.CharField(max_length=150)
    full_name = forms.CharField(max_length=120)
    email = forms.EmailField()
    phone = forms.CharField(max_length=30, required=False)
    password = forms.CharField(min_length=8, widget=forms.PasswordInput)
    confirm_password = forms.CharField(min_length=8, widget=forms.PasswordInput)

    def clean_email(self):
        email = self.cleaned_data["email"].lower()
        if User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError("An account with this email already exists.")
        return email

    def clean(self):
        cleaned = super().clean()
        if cleaned.get("password") != cleaned.get("confirm_password"):
            raise forms.ValidationError("Passwords do not match.")
        return cleaned

    def save(self):
        data = self.cleaned_data
        tenant = Tenant.objects.create(
            name=data["business_name"],
            email=data["email"],
            phone=data.get("phone", ""),
        )
        user = User.objects.create_user(
            username=data["email"],
            email=data["email"],
            password=data["password"],
            first_name=data["full_name"],
            role=Role.OWNER,
            tenant=tenant,
            phone=data.get("phone", ""),
        )
        return user