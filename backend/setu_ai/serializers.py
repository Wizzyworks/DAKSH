from django.utils import timezone
from rest_framework import serializers
from .models import ChatThread, ChatMessage


class ChatMessageSerializer(serializers.ModelSerializer):
    contextNote = serializers.CharField(source='context_note', read_only=True)
    file = serializers.CharField(source='attachment_name', read_only=True)

    class Meta:
        model = ChatMessage
        fields = [
            'id',
            'role',
            'content',
            'contextNote',
            'file',
            'checkpoint',
            'feedback',
            'is_saved',
            'created_at',
        ]


class ChatThreadSerializer(serializers.ModelSerializer):
    messages = ChatMessageSerializer(many=True, read_only=True)
    group = serializers.SerializerMethodField()

    class Meta:
        model = ChatThread
        fields = ['id', 'title', 'mode', 'group', 'messages', 'created_at', 'updated_at']

    def get_group(self, obj):
        today = timezone.localdate()
        if obj.updated_at and timezone.localtime(obj.updated_at).date() == today:
            return 'Today'
        return 'Previous 7 Days'


class SetuChatRequestSerializer(serializers.Serializer):
    thread_id = serializers.UUIDField(required=False, allow_null=True)
    message = serializers.CharField(required=True, allow_blank=False)
    mode = serializers.ChoiceField(
        choices=['socratic', 'direct', 'placement'],
        default='socratic',
    )
    context_sources = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        default=list,
    )
    attachment_name = serializers.CharField(required=False, allow_blank=True, default='')
    regenerate_message_id = serializers.UUIDField(required=False, allow_null=True)
