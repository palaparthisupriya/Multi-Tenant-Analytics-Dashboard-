from rest_framework import serializers
from django.utils.text import slugify
from .models import User, Workspace, WorkspaceMembership, Event, OAuthConnection

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'name', 'avatar_url', 'provider', 'created_at']
        read_only_fields = ['id', 'created_at']

class WorkspaceSerializer(serializers.ModelSerializer):
    owner = UserSerializer(read_only=True)
    role = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Workspace
        fields = ['id', 'name', 'slug', 'owner', 'role', 'created_at']
        read_only_fields = ['id', 'slug', 'owner', 'created_at']

    def get_role(self, obj):
        request = self.context.get('request')
        if request and request.user and request.user.is_authenticated:
            try:
                membership = WorkspaceMembership.objects.get(user=request.user, workspace=obj)
                return membership.role
            except WorkspaceMembership.DoesNotExist:
                return None
        return None

    def create(self, validated_data):
        request = self.context.get('request')
        name = validated_data['name']
        base_slug = slugify(name) or 'workspace'
        slug = base_slug
        counter = 1
        while Workspace.objects.filter(slug=slug).exists():
            slug = f"{base_slug}-{counter}"
            counter += 1
        
        validated_data['slug'] = slug
        validated_data['owner'] = request.user
        workspace = Workspace.objects.create(**validated_data)
        
        # Creator becomes Admin
        WorkspaceMembership.objects.create(
            user=request.user,
            workspace=workspace,
            role='admin'
        )
        return workspace

class WorkspaceMembershipSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    user_email = serializers.EmailField(write_only=True)

    class Meta:
        model = WorkspaceMembership
        fields = ['id', 'user', 'user_email', 'role', 'joined_at']
        read_only_fields = ['id', 'joined_at']

    def create(self, validated_data):
        workspace = self.context['workspace']
        email = validated_data.pop('user_email')
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            raise serializers.ValidationError({"user_email": "User with this email does not exist."})
        
        if WorkspaceMembership.objects.filter(user=user, workspace=workspace).exists():
            raise serializers.ValidationError({"user_email": "User is already a member of this workspace."})

        return WorkspaceMembership.objects.create(
            user=user,
            workspace=workspace,
            **validated_data
        )

class EventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = ['id', 'event_name', 'payload', 'created_at']
        read_only_fields = ['id', 'created_at']

    def create(self, validated_data):
        workspace = self.context['workspace']
        return Event.objects.create(workspace=workspace, **validated_data)
