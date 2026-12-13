import uuid
from django.conf import settings
from django.db import models


class ChatThread(models.Model):
    MODE_CHOICES = [
        ('socratic', 'Socratic Mentor'),
        ('direct', 'Technical Direct'),
        ('placement', 'Placement Strategist'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='setu_threads',
    )
    title = models.CharField(max_length=120, default='New Conversation')
    mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='socratic')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'setu_chat_threads'
        ordering = ['-updated_at']

    def __str__(self):
        return f"{self.title} ({self.mode})"


class ChatMessage(models.Model):
    ROLE_CHOICES = [
        ('user', 'User'),
        ('ai', 'Assistant'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    thread = models.ForeignKey(
        ChatThread,
        on_delete=models.CASCADE,
        related_name='messages',
    )
    role = models.CharField(max_length=10, choices=ROLE_CHOICES)
    content = models.TextField()
    context_note = models.CharField(max_length=255, blank=True, default='')
    attachment_name = models.CharField(max_length=255, blank=True, default='')
    checkpoint = models.JSONField(null=True, blank=True)
    feedback = models.CharField(max_length=10, null=True, blank=True)
    is_saved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'setu_chat_messages'
        ordering = ['created_at']

    def __str__(self):
        return f"[{self.role}] {self.content[:40]}"
