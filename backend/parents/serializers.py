from rest_framework import serializers
from .models import ParentProfile, ChildTask, ProgressReport, ParentFeedback
from django.contrib.auth import get_user_model

User = get_user_model()

class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'full_name')
        read_only_fields = ('id', 'username', 'email')

class ParentProfileUpdateSerializer(serializers.ModelSerializer):
    user = UserProfileSerializer(read_only=True)
    full_name = serializers.CharField(source='user.full_name', required=False)

    class Meta:
        model = ParentProfile
        fields = (
            'user', 'full_name', 'parent_id', 'child_name', 
            'autism_stage', 'supervising_doctor', 'hospital', 
            'city', 'phone_number', 'address', 'age', 
            'profession', 'profile_picture', 'date_of_birth', 'is_approved'
        )
        read_only_fields = ('parent_id', 'is_approved')

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        full_name = user_data.get('full_name')
        if full_name:
            instance.user.full_name = full_name
            instance.user.save()
        return super().update(instance, validated_data)


class ChildTaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChildTask
        fields = ['id', 'text', 'created_at']
        read_only_fields = ['id', 'created_at']


class ProgressReportSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)

    class Meta:
        model = ProgressReport
        fields = ['id', 'category', 'category_display', 'data', 'feedback', 'created_at']
        read_only_fields = ['id', 'created_at', 'category_display']


class ParentFeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = ParentFeedback
        fields = ['id', 'overall_rating', 'module_ratings', 'feature_satisfaction', 'comments', 'suggestions', 'created_at']
        read_only_fields = ['id', 'created_at']
