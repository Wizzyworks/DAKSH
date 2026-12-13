from django.contrib import admin
from .models import ChatThread, ChatMessage


@admin.register(ChatThread)
class ChatThreadAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'mode', 'updated_at')
    search_fields = ('title', 'user__email')


@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
    list_display = ('thread', 'role', 'is_saved', 'feedback', 'created_at')
    list_filter = ('role', 'is_saved')
