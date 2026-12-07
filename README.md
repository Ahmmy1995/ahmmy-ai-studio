# Ahmmy AI Studio

A personal AI chat application built with React, TypeScript, Express, and Google's Gemini API. This project is part of my journey into AI-powered frontend development.

## Features

- AI-powered conversations using Google Gemini
- Streaming AI responses
- Multiple conversations
- Conversation history saved in browser local storage
- Create, switch, rename, and delete conversations
- Stop AI response generation
- Markdown response rendering
- Syntax-highlighted code blocks
- Responsive interface for desktop and mobile
- Loading indicators and error handling
- Backend request validation and rate limiting

## Tech Stack

**Frontend**

- React
- TypeScript
- Vite
- Ant Design
- React Markdown
- Remark GFM
- React Syntax Highlighter

**Backend**

- Node.js
- Express
- Google GenAI SDK
- Gemini API
- Express Rate Limit

## Project Structure

```text
ahmmy-ai-studio/
├── backend/
│   ├── server.js
│   ├── package.json
│   └── .gitignore
├── public/
├── src/
│   ├── components/
│   ├── hooks/
│   ├── services/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   └── main.tsx
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- A Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/Ahmmy1995/ahmmy-ai-studio.git
cd ahmmy-ai-studio
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd backend
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `backend` directory:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Keep your API key private. Never expose it in frontend code or commit your `.env` file to GitHub.

### 5. Start the backend

From the `backend` directory:

```bash
npm start
```

The backend runs at:

`http://localhost:3001`

### 6. Start the frontend

Open another terminal in the project root and run:

```bash
npm run dev
```

Vite will provide the local development URL, usually:

`http://localhost:5173`

## Environment Variables

| Variable         | Description                               |
| ---------------- | ----------------------------------------- |
| `GEMINI_API_KEY` | Google Gemini API key used by the backend |

## Learning Goals

This project was built to explore how AI capabilities can be integrated into a React application, including API communication, streaming responses, conversation state management, and backend integration.

## Author

Created as a personal learning project while exploring AI-powered frontend development.
