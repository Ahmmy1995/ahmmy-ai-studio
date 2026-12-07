
import type { Message } from '../types/chat';

export async function streamChat(
  messages: Message[],
  onChunk: (chunk: string) => void,
  signal: AbortSignal
): Promise<void> {

  const response = await fetch(
    'http://localhost:3001/api/chat/stream',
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
