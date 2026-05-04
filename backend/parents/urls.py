from django.urls import path
from . import views # Changed from specific imports to import the views module

urlpatterns = [
    path('profile/', views.ParentProfileView.as_view(), name='parent-profile'), # Added views. prefix for consistency
    path('tasks/', views.ChildTaskView.as_view(), name='child-tasks'), # Added views. prefix for consistency
    path('tasks/<int:pk>/', views.ChildTaskDeleteView.as_view(), name='delete-child-task'), # Modified name and added views. prefix
    path('reports/', views.ProgressReportListView.as_view(), name='progress-reports'),
    path('seed-reports/', views.SeedProgressReportsView.as_view(), name='seed-reports'),
    path('feedback/', views.ParentFeedbackView.as_view(), name='parent-feedback'),
]
