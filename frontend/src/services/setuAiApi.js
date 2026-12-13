import { API_ENDPOINTS, fetchApi } from './apiConfig'

export const setuAiApi = {
  /**
   * Fetch all SETU AI conversations for the active user.
   */
  async getThreads() {
    return await fetchApi(API_ENDPOINTS.setuAi.threads, {
      method: 'GET',
    })
  },

  /**
   * Delete a conversation thread by UUID.
   */
  async deleteThread(threadId) {
    return await fetchApi(API_ENDPOINTS.setuAi.threadDetail(threadId), {
      method: 'DELETE',
    })
  },

  /**
   * Send a chat prompt (or regenerate a response) via Django + Google Gemini backend.
   */
  async sendMessage({
    threadId = null,
    message,
    mode = 'socratic',
    contextSources = [],
    attachmentName = '',
    regenerateMessageId = null,
  }) {
    const payload = {
      message,
      mode,
      context_sources: contextSources,
      attachment_name: attachmentName || '',
    }
    if (threadId) payload.thread_id = threadId
    if (regenerateMessageId) payload.regenerate_message_id = regenerateMessageId

    return await fetchApi(API_ENDPOINTS.setuAi.chat, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  /**
   * Update bookmark (is_saved) or feedback ('up' | 'down' | null) on a message.
   */
  async updateMessage(messageId, updates) {
    return await fetchApi(API_ENDPOINTS.setuAi.messageAction(messageId), {
      method: 'PATCH',
      body: JSON.stringify(updates),
    })
  },
}
