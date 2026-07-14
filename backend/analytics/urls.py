from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    GoogleAuthView, GitHubAuthView, CurrentUserView, LogoutView,
    WorkspaceViewSet, EventIngestionView, DashboardSummaryView, DashboardTimeSeriesView
)

router = DefaultRouter()
router.register(r'workspaces', WorkspaceViewSet, basename='workspace')

urlpatterns = [
    # Auth Endpoints
    path('auth/google/', GoogleAuthView.as_view(), name='auth_google'),
    path('auth/github/', GitHubAuthView.as_view(), name='auth_github'),
    path('auth/me/', CurrentUserView.as_view(), name='auth_me'),
    path('auth/logout/', LogoutView.as_view(), name='auth_logout'),
    
    # Workspace Endpoints
    path('', include(router.urls)),
    
    # Analytics / Multi-Tenant Endpoints
    path('w/<slug:workspace_slug>/events/', EventIngestionView.as_view(), name='event_ingest'),
    path('w/<slug:workspace_slug>/dashboard/summary/', DashboardSummaryView.as_view(), name='dashboard_summary'),
    path('w/<slug:workspace_slug>/dashboard/timeseries/', DashboardTimeSeriesView.as_view(), name='dashboard_timeseries'),
]
