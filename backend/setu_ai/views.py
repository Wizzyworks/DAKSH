from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status, views
from rest_framework.response import Response

from .models import ChatMessage, ChatThread
from .serializers import (
    ChatMessageSerializer,
    ChatThreadSerializer,
    SetuChatRequestSerializer,
)
from .services.gemini_client import generate_setu_reply

User = get_user_model()


def _resolve_user(request):
    if request.user and request.user.is_authenticated:
        return request.user
    user, _ = User.objects.get_or_create(
        email='candidate_demo@daksh.io',
        defaults={'role': 'candidate'},
    )
    return user


class SetuThreadListView(views.APIView):
    """
    GET /api/setu-ai/threads/
    Lists all SETU AI conversations for the active user.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        user = _resolve_user(request)
        threads = ChatThread.objects.filter(user=user).prefetch_related('messages')
        serializer = ChatThreadSerializer(threads, many=True)
        return Response({'threads': serializer.data}, status=status.HTTP_200_OK)


class SetuThreadDetailView(views.APIView):
    """
    GET / DELETE /api/setu-ai/threads/<uuid:pk>/
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request, pk):
        user = _resolve_user(request)
        thread = get_object_or_404(ChatThread, id=pk, user=user)
        return Response(ChatThreadSerializer(thread).data, status=status.HTTP_200_OK)

    def delete(self, request, pk):
        user = _resolve_user(request)
        thread = get_object_or_404(ChatThread, id=pk, user=user)
        thread.delete()
        return Response({'deleted': True}, status=status.HTTP_200_OK)


class SetuChatView(views.APIView):
    """
    POST /api/setu-ai/chat/
    Sends a user prompt to Google Gemini (or fallback) and persists the conversation.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = SetuChatRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        user = _resolve_user(request)
        data = serializer.validated_data
        prompt = data['message'].strip()
        mode = data.get('mode', 'socratic')
        context_sources = data.get('context_sources', [])
        attachment_name = data.get('attachment_name', '')
        thread_id = data.get('thread_id')
        regenerate_id = data.get('regenerate_message_id')

        if thread_id:
            thread = get_object_or_404(ChatThread, id=thread_id, user=user)
            if thread.mode != mode:
                thread.mode = mode
                thread.save(update_fields=['mode', 'updated_at'])
        else:
            title = prompt[:36] + ('...' if len(prompt) > 36 else '')
            thread = ChatThread.objects.create(user=user, title=title, mode=mode)

        history = [
            {'role': m.role, 'content': m.content}
            for m in thread.messages.all()
        ]

        user_msg_obj = None
        if not regenerate_id:
            user_msg_obj = ChatMessage.objects.create(
                thread=thread,
                role='user',
                content=prompt,
                attachment_name=attachment_name,
            )

        reply = generate_setu_reply(
            prompt=prompt,
            mode=mode,
            context_sources=context_sources,
            history=history,
            attachment_name=attachment_name,
        )

        if regenerate_id:
            ai_msg_obj = get_object_or_404(ChatMessage, id=regenerate_id, thread=thread, role='ai')
            ai_msg_obj.content = reply['content']
            ai_msg_obj.context_note = reply.get('context_note', '')
            ai_msg_obj.checkpoint = reply.get('checkpoint')
            ai_msg_obj.save(update_fields=['content', 'context_note', 'checkpoint'])
        else:
            ai_msg_obj = ChatMessage.objects.create(
                thread=thread,
                role='ai',
                content=reply['content'],
                context_note=reply.get('context_note', ''),
                checkpoint=reply.get('checkpoint'),
            )

        # Touch thread updated_at
        thread.save(update_fields=['updated_at'])

        return Response(
            {
                'thread_id': str(thread.id),
                'thread_title': thread.title,
                'user_message': ChatMessageSerializer(user_msg_obj).data if user_msg_obj else None,
                'ai_message': ChatMessageSerializer(ai_msg_obj).data,
                'used_gemini': reply.get('used_gemini', False),
            },
            status=status.HTTP_200_OK,
        )


class SetuMessageActionView(views.APIView):
    """
    PATCH /api/setu-ai/messages/<uuid:pk>/
    Updates bookmark (is_saved) or feedback (up/down).
    """
    permission_classes = [permissions.AllowAny]

    def patch(self, request, pk):
        user = _resolve_user(request)
        msg = get_object_or_404(ChatMessage, id=pk, thread__user=user)

        updated_fields = []
        if 'is_saved' in request.data:
            msg.is_saved = bool(request.data.get('is_saved'))
            updated_fields.append('is_saved')
        if 'feedback' in request.data:
            fb = request.data.get('feedback')
            if fb in ('up', 'down', None, ''):
                msg.feedback = fb or None
                updated_fields.append('feedback')

        if updated_fields:
            msg.save(update_fields=updated_fields)

        return Response(ChatMessageSerializer(msg).data, status=status.HTTP_200_OK)
