from django.urls import path
from .views import AdminUserListView, ApproveUserView, DeleteUserView

urlpatterns = [
    path('users/', AdminUserListView.as_view(), name='admin_user_list'),
    path('users/approve/', ApproveUserView.as_view(), name='admin_approve_user'),
    path('users/delete/', DeleteUserView.as_view(), name='admin_delete_user'),
]
