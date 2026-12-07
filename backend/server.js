import express from "express";
import { rateLimit } from "express-rate-limit";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

// Load environment variables from backend/.env
dotenv.config();

const app = express();

// decalaration for rate limiting for chat
// Limit repeated chat requests
const chatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 10, // Maximum 10 requests per IP
  standardHeaders: true,
  legacyHeaders: false,

  handler: (req, res) => {
    res.status(429).json({
      error: "Too many requests. Please try again in a minute.",
    });
  },
});

const PORT = 3001;

// Select the Gemini model
const MODEL_NAME = "gemini-3.5-flash-lite";

// Request validation limits
const MAX_MESSAGES = 100;
const MAX_MESSAGE_LENGTH = 10_000;
const MAX_TOTAL_CONTENT_LENGTH = 100_000;

// Abort controller for handling client disconnects
const GENERATION_TIMEOUT_MS = 60 * 1000;

// Make sure the API key exists
if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing from the .env file");
}

// Create the Gemini client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Middleware
app.use(cors());
// app.use(express.json());
app.use(express.json({ limit: "1mb" })); // using express with a size limit for JSON payloads

// Test endpoint
app.get("/", (req, res) => {
  res.json({
    message: "Ahmmy AI Studio backend is running!",
  });
});

// Chat endpoint whole response
app.post("/api/chat", async (req, res) => {
  const { message } = req.body;

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "A valid message is required",
    });
  }

  try {
    // Send the user's message to Gemini
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: message,
    });

    // Extract Gemini's generated text
    const reply = response.text;

    if (!reply) {
      throw new Error("Gemini returned an empty response");
    }

    // Send the AI response back to React
    res.json({ reply });
  } catch (error) {
    console.error("Gemini API error:", error);

    res.status(500).json({
      error: "Unable to generate an AI response. Please try again.",
    });
  }
});

// chat stream endpoint with streaming response
app.post("/api/chat/stream", chatLimiter, async (req, res) => {
  // const { messages } = req.body;
  const messages = req.body?.messages;

  // Validate conversation history
  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    messages.length > MAX_MESSAGES ||
    messages.some(
      (message) =>
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        !message.content.trim() ||
        message.content.length > MAX_MESSAGE_LENGTH,
    )
  ) {
    return res.status(400).json({
      error: "Invalid conversation. Please check your messages and try again.",
    });
  }

  // Validate total conversation content length
  const totalContentLength = messages.reduce(
    (total, message) => total + message.content.length,
    0,
  );

  if (totalContentLength > MAX_TOTAL_CONTENT_LENGTH) {
    return res.status(413).json({
      error: "Conversation is too long. Please start a new chat.",
    });
  }
  // to be comfirmed tomorrow at 26/11/2026

  // adding disconnect controling so i can abort gemini response on backend so it stops consuming my tokens
  const controller = new AbortController();

  let generationTimedOut = false;

  const timeoutId = setTimeout(() => {
    generationTimedOut = true;
    controller.abort();
  }, GENERATION_TIMEOUT_MS);

  function handleClientDisconnect() {
    if (!res.writableEnded && !controller.signal.aborted) {
      console.log("Client disconnected. Cancelling Gemini request...");
      controller.abort();
    }
  }

  res.on("close", handleClientDisconnect);

  try {
    // Convert our message format into Gemini's format
    const conversation = messages.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    }));

    // Generate a response using the full conversation
    const stream = await ai.models.generateContentStream({
      model: MODEL_NAME,
      contents: conversation,
      config: {
        abortSignal: controller.signal,
      },
    });

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Transfer-Encoding", "chunked");

    // aborting check if client is disconnected
    for await (const chunk of stream) {
      if (controller.signal.aborted) {
        break;
      }
      // writing response piece by piece
      if (chunk.text) {
        res.write(chunk.text);
      }
    }

    // for timeout handling of requests
    if (generationTimedOut) {
      if (!res.headersSent && !res.destroyed) {
        return res.status(504).json({
          error: "AI response timed out. Please try again.",
        });
      }

      if (!res.destroyed) res.end();
      return;
    }

    //prevents unnecessary attempts to finish a disconnected response.
    if (!controller.signal.aborted && !res.destroyed) {
      res.end();
    }
  } catch (error) {
    if (generationTimedOut) {
      console.log("Gemini generation timed out.");

      if (!res.headersSent && !res.destroyed) {
        return res.status(504).json({
          error: "AI response timed out. Please try again.",
        });
      }

      if (!res.destroyed) res.end();
      return;
    }

    if (controller.signal.aborted || error.name === "AbortError") {
      console.log("Gemini generation cancelled.");
      return;
    }

    console.error("Gemini streaming error:", error);

    if (!res.headersSent && !res.destroyed) {
      res.status(500).json({
        error: "Failed to generate response.",
      });
    } else if (!res.destroyed) {
      res.end();
    }
  } finally {
    clearTimeout(timeoutId);
    res.off("close", handleClientDisconnect);
  }
});

// throwing errors before sending response to client to check if any json is not properly formatted or any issue like that
// Handle JSON parsing and request size errors
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Invalid JSON request body.",
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      error: "Request body is too large.",
    });
  }

  console.error("Backend error:", err);

  return res.status(500).json({
    error: "An unexpected server error occurred.",
  });
});

// Start the backend server
app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
  console.log(`Using Gemini model: ${MODEL_NAME}`);
});
