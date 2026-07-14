from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from .models import User, Workspace, WorkspaceMembership, Event

class InsightFlowTests(APITestCase):

    def setUp(self):
        # Create users
        self.user_a = User.objects.create_user(
            email='user_a@example.com',
            name='User A',
            provider='local'
        )
        self.user_b = User.objects.create_user(
            email='user_b@example.com',
            name='User B',
            provider='local'
        )
        
        # Create workspaces owned by user_a
        self.workspace_a = Workspace.objects.create(
            name='Workspace Alpha',
            slug='workspace-alpha',
            owner=self.user_a
        )
        WorkspaceMembership.objects.create(
            user=self.user_a,
            workspace=self.workspace_a,
            role='admin'
        )

        # Create workspaces owned by user_b
        self.workspace_b = Workspace.objects.create(
            name='Workspace Beta',
            slug='workspace-beta',
            owner=self.user_b
        )
        WorkspaceMembership.objects.create(
            user=self.user_b,
            workspace=self.workspace_b,
            role='admin'
        )

    def test_current_user_anonymous(self):
        url = reverse('auth_me')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_current_user_authenticated(self):
        self.client.force_authenticate(user=self.user_a)
        url = reverse('auth_me')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['email'], self.user_a.email)

    def test_mock_google_oauth(self):
        url = reverse('auth_google')
        data = {'code': 'mock-google-code-testuser'}
        response = self.client.post(url, data)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['email'], 'google-testuser@example.com')
        self.assertEqual(response.data['provider'], 'google')

    def test_mock_github_oauth(self):
        url = reverse('auth_github')
        data = {'code': 'mock-github-code-testuser'}
        response = self.client.post(url, data)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['email'], 'github-testuser@example.com')
        self.assertEqual(response.data['provider'], 'github')

    def test_workspace_membership_list(self):
        self.client.force_authenticate(user=self.user_a)
        url = reverse('workspace-list')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Should only return Workspace Alpha
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['slug'], 'workspace-alpha')

    def test_workspace_creation(self):
        self.client.force_authenticate(user=self.user_a)
        url = reverse('workspace-list')
        data = {'name': 'New Workspace'}
        response = self.client.post(url, data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['slug'], 'new-workspace')
        
        # Verify creator joined as admin
        membership = WorkspaceMembership.objects.get(
            user=self.user_a,
            workspace__slug='new-workspace'
        )
        self.assertEqual(membership.role, 'admin')

    def test_multi_tenant_data_isolation(self):
        # User A tries to view Workspace B summary
        self.client.force_authenticate(user=self.user_a)
        url = reverse('dashboard_summary', kwargs={'workspace_slug': self.workspace_b.slug})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        # User A tries to ingest event to Workspace B
        url_event = reverse('event_ingest', kwargs={'workspace_slug': self.workspace_b.slug})
        response_event = self.client.post(url_event, {'event': 'page_view', 'payload': {}})
        self.assertEqual(response_event.status_code, status.HTTP_403_FORBIDDEN)

    def test_event_ingestion_and_summary(self):
        self.client.force_authenticate(user=self.user_a)
        
        # Ingest events to Workspace Alpha
        url_event = reverse('event_ingest', kwargs={'workspace_slug': self.workspace_a.slug})
        
        # 1 page view
        res = self.client.post(url_event, {'event': 'page_view', 'payload': {'page': '/home', 'visitor_id': 'v1'}}, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        
        # Another page view
        self.client.post(url_event, {'event': 'page_view', 'payload': {'page': '/pricing', 'visitor_id': 'v2'}}, format='json')
        # Custom event
        self.client.post(url_event, {'event': 'click_cta', 'payload': {'button': 'signup', 'visitor_id': 'v1'}}, format='json')
        
        # Check summary
        url_summary = reverse('dashboard_summary', kwargs={'workspace_slug': self.workspace_a.slug})
        response = self.client.get(url_summary)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['total_events'], 3)
        self.assertEqual(response.data['unique_visitors'], 2)
        
        # Check top pages views
        top_pages = response.data['top_pages']
        self.assertEqual(len(top_pages), 2)
        
        # Timeseries
        url_ts = reverse('dashboard_timeseries', kwargs={'workspace_slug': self.workspace_a.slug})
        res_ts = self.client.get(url_ts)
        self.assertEqual(res_ts.status_code, status.HTTP_200_OK)
        # Should have data points
