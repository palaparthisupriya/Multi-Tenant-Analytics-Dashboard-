from rest_framework.permissions import BasePermission
from .models import WorkspaceMembership

class IsWorkspaceMember(BasePermission):
    """
    Permission class checking if the current user is a registered member 
    of the workspace specified in the URL params by slug.
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
            
        workspace_slug = view.kwargs.get('workspace_slug')
        if not workspace_slug:
            return False
        
        return WorkspaceMembership.objects.filter(
            user=request.user,
            workspace__slug=workspace_slug
        ).exists()
