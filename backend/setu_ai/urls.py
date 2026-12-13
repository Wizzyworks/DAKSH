from django.urls import path
from .views import (
    SetuThreadListView,
    SetuThreadDetailView,
    SetuChatView,
    SetuMessageActionView,
)

app_name = 'setu_ai'

urlpatterns = [
    path('threads/', SetuThreadListView.as_view(), name='threads_list'),
    path('threads/<uuid:pk>/', SetuThreadDetailView.as_view(), name='thread_detail'),
    path('chat/', SetuChatView.as_view(), name='chat'),
    path('messages/<uuid:pk>/', SetuMessageActionView.as_view(), name='message_action'),
]
