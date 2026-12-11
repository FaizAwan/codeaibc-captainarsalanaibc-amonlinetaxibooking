from django.urls import path

from . import api, views

urlpatterns = [
    path("", views.home, name="home"),
    path("about/", views.about, name="about"),
    path("features/", views.features, name="features"),
    path("services/", views.services, name="services"),
    path("contact/", views.contact, name="contact"),
    path("signup/", views.signup, name="signup"),
    path("login/", views.login_view, name="login"),
    path("logout/", views.logout_view, name="logout"),
    path("dashboard/", views.dashboard_router, name="dashboard"),
    path("dashboard/owner/", views.owner_dashboard, name="owner_dashboard"),
    path("dashboard/dispatcher/", views.dispatcher_dashboard, name="dispatcher_dashboard"),
    path("dashboard/driver/", views.driver_dashboard, name="driver_dashboard"),
    path("dashboard/customer/", views.customer_dashboard, name="customer_dashboard"),
    path("dashboard/admin/", views.admin_dashboard, name="admin_dashboard"),
    path("subscription-expired/", views.subscription_expired, name="subscription_expired"),
    path("api/dashboard/stats/", api.dashboard_stats, name="api_dashboard_stats"),
    path("api/me/", api.me, name="api_me"),
    path("api/contact/", api.contact_submit, name="api_contact"),
    path("api/<str:resource>/", api.collection, name="api_collection"),
    path("api/<str:resource>/<int:pk>/", api.item, name="api_item"),
]