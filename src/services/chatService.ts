
import type { Message } from '../types/chat';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

export async function streamChat(
  messages: Message[],
  onChunk: (chunk: string) => void,
  signal: AbortSignal
): Promise<void> {


  const response = await fetch(
    `${API_BASE_URL}/api/chat/stream`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messages }),
      signal,
    }
  );

  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`);
  }

  if (!response.body) {
    throw new Error('Streaming is not supported.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      const chunk = decoder.decode(value, {
        stream: true,
      });

      if (chunk) {
        onChunk(chunk);
      }
    }

    // Process any remaining decoded text
    const remainingText = decoder.decode();

    if (remainingText) {
      onChunk(remainingText);
    }

  } finally {
    reader.releaseLock();
  }
}
