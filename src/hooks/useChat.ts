
import { useState, useEffect, useRef } from 'react';
import type { Message, Conversation } from '../types/chat';
import { streamChat } from '../services/chatService';

const STORAGE_KEY = 'ahmmy-ai-conversations';



export function useChat() {

  // Persist conversations to localStorage whenever they change
  const [conversations, setConversations] = useState<Conversation[]>(() => {
  try {
    const savedConversations = localStorage.getItem(STORAGE_KEY);

    return savedConversations
      ? (JSON.parse(savedConversations) as Conversation[])
      : [];
  } catch (error) {
    console.error('Failed to load conversations:', error);
    return [];
  }
});

  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const abortControllerRef = useRef<AbortController | null>(null); // aborting response while assistant is responding

  const isRequestActiveRef = useRef(false); // to track if not double clicked to send requests

  useEffect(() => {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(conversations)
  );
}, [conversations]);

const generateConversationTitle = (message: string): string => {
  const cleanedMessage = message
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanedMessage.length <= 10) {
    return cleanedMessage;
  }

  return `${cleanedMessage.slice(0, 10).trim()}...`;
}

  // Get the currently selected conversation
  const activeConversation = conversations.find(
    conversation => conversation.id === activeConversationId
  );

  // Get messages belonging to the active conversation
  const messages = activeConversation?.messages ?? [];

  // Create a new conversation
  function createNewChat() {
    const newConversation: Conversation = {
      id: crypto.randomUUID(),
      title: 'New chat',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    setConversations(previous => [
      newConversation,
      ...previous,
    ]);

    setActiveConversationId(newConversation.id);
    setError('');
  }

  // Switch to an existing conversation
  function switchConversation(id: string) {
    setActiveConversationId(id);
    setError('');
  }

  // aborting continous response
  function stopGenerating() {
  abortControllerRef.current?.abort();
}

  // Send a message in the active conversation
  async function sendMessage(question: string) {
    const currentQuestion = question.trim();

    if (!currentQuestion || isRequestActiveRef.current) return;

    isRequestActiveRef.current = true;


    // Use the active conversation, or create an ID for the first chat
    const conversationId =
      activeConversationId ?? crypto.randomUUID();

    const existingConversation = conversations.find(
      conversation => conversation.id === conversationId
    );

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: currentQuestion,
    };

    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
    };

    // Prepare the conversation history for Gemini
    const conversationMessages: Message[] = [
      ...(existingConversation?.messages ?? []),
      userMessage,
    ];

    const now = Date.now();

    // Add the messages to the correct conversation
    setConversations(previous => {
      const conversationExists = previous.some(
        conversation => conversation.id === conversationId
      );

      if (conversationExists) {
        const updatedConversations = previous.map(conversation =>
         conversation.id === conversationId
           ? {
             ...conversation,

             title:
              conversation.messages.length === 0
              ? generateConversationTitle(currentQuestion)
              : conversation.title,

               messages: [
                 ...conversation.messages,
                 userMessage,
                assistantMessage,
              ],

             updatedAt: now,
           }
      : conversation
  );

      // Move the updated conversation to the top
      return updatedConversations.sort(
       (a, b) => b.updatedAt - a.updatedAt
       );
     }

      // Create a conversation automatically if none is active
      return [
        {
          id: conversationId,
          title: generateConversationTitle(currentQuestion),
          messages: [userMessage, assistantMessage],
          createdAt: now,
          updatedAt: now,
        },
        ...previous,
      ];
    });

    setActiveConversationId(conversationId);
    setError('');
    setIsLoading(true);

   try {
  const controller = new AbortController();

  abortControllerRef.current = controller;

  await streamChat(
    conversationMessages,
    chunk => {
      setConversations(previous =>
        previous.map(conversation =>
          conversation.id === conversationId
            ? {
                ...conversation,
                messages: conversation.messages.map(message =>
                  message.id === assistantMessage.id
                    ? {
                        ...message,
                        content: message.content + chunk,
                      }
                    : message
                ),
                updatedAt: Date.now(),
              }
            : conversation
        )
      );
    },
    controller.signal
  );

} catch (error) {
  if (error instanceof Error && error.name === 'AbortError') {
    console.log('Response generation stopped.');
  } else {
    console.error('Chat streaming failed:', error);

    setError(
      error instanceof Error
        ? error.message
        : 'Something went wrong.'
    );
  }

  // Remove the empty assistant placeholder.
  // Preserve any content that was already streamed.
  setConversations(previous =>
    previous.map(conversation =>
      conversation.id === conversationId
        ? {
            ...conversation,
            messages: conversation.messages.filter(
              message =>
                message.id !== assistantMessage.id ||
                message.content !== ''
            ),
          }
        : conversation
    )
  );
} finally {
  abortControllerRef.current = null;
  isRequestActiveRef.current = false;
  setIsLoading(false);
}
  }

  // Rename an existing conversation
function renameConversation(id: string, newTitle: string) {
  const title = newTitle.trim();

  if (!title) return;

  setConversations(previous =>
    previous.map(conversation =>
      conversation.id === id
        ? { ...conversation, title, updatedAt: Date.now() }
        : conversation
    )
  );
}

// Delete a conversation
function deleteConversation(id: string) {
  setConversations(previous =>
    previous.filter(conversation => conversation.id !== id)
  );

  if (activeConversationId === id) {
    setActiveConversationId(null);
  }

  setError('');
}

  return {
    conversations,
    activeConversationId,
    messages,
    isLoading,
    error,
    createNewChat,
    switchConversation,
    sendMessage,
    renameConversation,
    deleteConversation,
    stopGenerating,
  };
}
