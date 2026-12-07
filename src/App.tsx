import { useState, useRef, useEffect } from "react";

import {
  Alert,
  Avatar,
  Button,
  Input,
  Layout,
  Typography,
  Modal,
  Popconfirm,
  Grid,
} from "antd";

import {
  PlusOutlined,
  SendOutlined,
  RobotOutlined,
  MessageOutlined,
  EditOutlined,
  DeleteOutlined,
  CopyOutlined,
  StopOutlined,
} from "@ant-design/icons";
import "antd/dist/reset.css";
const { Sider, Content } = Layout;
const { Title, Text } = Typography;
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./markdown.css";
import { useChat } from "./hooks/useChat";

import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

import TypingIndicator from "./components/TypingIndicator"; // loading indicator with animation styling

import { formatConversationDate } from "./utils/formatDate"; // handling date formatting for conversations
const { useBreakpoint } = Grid;

function App() {
  const [question, setQuestion] = useState("");

  const screens = useBreakpoint();

  // editing conversation title
  const [editingConversationId, setEditingConversationId] = useState<
    string | null
  >(null);

  const [newTitle, setNewTitle] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null); // to automatically scroll to the new messages

  const {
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
  } = useChat();

  // going to end of new messages when comes by useEffect
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "auto",
      block: "end",
    });
  }, [messages]);

  // handling sending of messages
  function handleSendMessage() {
    void sendMessage(question);
    setQuestion("");
  }

  // handling renaming of conversation titles
  function handleRename() {
    if (!editingConversationId || !newTitle.trim()) return;

    renameConversation(editingConversationId, newTitle);

    setEditingConversationId(null);
    setNewTitle("");
  }

  // copying response messages
  async function handleCopyMessage(content: string) {
    try {
      await navigator.clipboard.writeText(content);
    } catch (error) {
      console.error("Failed to copy message:", error);
    }
  }

  // indicator animation loading
  const lastMessage = messages[messages.length - 1];

  const isAssistantTyping =
    isLoading &&
    lastMessage?.role === "assistant" &&
    lastMessage.content === "";

  return (
    <Layout style={{ height: "100vh", overflow: "hidden" }}>
      {/* Sidebar */}
      <Sider
        width={260}
        theme="dark"
        breakpoint="md"
        collapsedWidth={0}
        style={{ padding: 20 }}
      >
        <Title level={4} style={{ color: "white" }}>
          Ahmmy AI Studio
        </Title>
        <Button
          block
          icon={<PlusOutlined />}
          style={{ marginTop: 24 }}
          onClick={createNewChat}
        >
          New chat
        </Button>

        {/* testing new conversation list here */}
        <Text
          style={{
            color: "#a6a6a6",
            display: "block",
            marginTop: 32,
            marginBottom: 12,
          }}
        >
          Recent conversations
        </Text>

        {/* conversation list */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {conversations.map((conversation) => (
            <div
              key={conversation.id}
              style={{ display: "flex", gap: 4, alignItems: "center" }}
            >
              <Button
                type={
                  conversation.id === activeConversationId ? "default" : "text"
                }
                block
                onClick={() => switchConversation(conversation.id)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  height: "auto",
                  minHeight: 54,
                  padding: "8px 10px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-start",
                  textAlign: "left",
                  overflow: "hidden",
                  whiteSpace: "normal",
                  lineHeight: "normal",
                  color: "white",
                  background:
                    conversation.id === activeConversationId
                      ? "#343447"
                      : "transparent",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    width: "100%",
                    minWidth: 0,
                    gap: 8,
                  }}
                >
                  <MessageOutlined style={{ flexShrink: 0 }} />

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      minWidth: 0,
                      flex: 1,
                      gap: 5,
                      overflow: "hidden",
                    }}
                  >
                    <span
                      style={{
                        width: "100%",
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                        fontSize: 13,
                      }}
                    >
                      {conversation.title}
                    </span>

                    <span
                      style={{
                        fontSize: 11,
                        color: "#a6a6a6",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatConversationDate(conversation.updatedAt)}
                    </span>
                  </div>
                </div>
              </Button>

              {/* editing and deleting conversation buttons in sidebar */}
              <Button
                type="text"
                icon={<EditOutlined />}
                title="Rename conversation"
                style={{ color: "white" }}
                onClick={() => {
                  setEditingConversationId(conversation.id);
                  setNewTitle(conversation.title);
                }}
              />

              <Popconfirm
                title="Delete conversation?"
                description="This conversation will be permanently deleted."
                onConfirm={() => deleteConversation(conversation.id)}
                okText="Delete"
                cancelText="Cancel"
              >
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  title="Delete conversation"
                />
              </Popconfirm>
            </div>
          ))}
        </div>
      </Sider>

      {/* Main chat area */}
      <Content
        style={{
          background: "#f5f6fa",
          padding: screens.xs ? 12 : screens.md ? 24 : 32,
          height: "100%",
          overflow: "hidden",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            maxWidth: 850,
            width: "100%",
            height: "100%",
            margin: "0 auto",
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            minWidth: 0,
          }}
        >
          <Title level={3}>AI Assistant</Title>

          <Text type="secondary">Your personal AI workspace</Text>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              marginTop: 24,
              paddingBottom: 12,
            }}
          >
            {messages.length === 0 ? (
              <div style={{ textAlign: "center", padding: 60 }}>
                <Avatar
                  size={64}
                  icon={<RobotOutlined />}
                  style={{ background: "#7254d6" }}
                />

                <Title level={3}>How can I help you today?</Title>

                <Text type="secondary">
                  Ask a question to start a conversation.
                </Text>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  style={{
                    background: "white",
                    padding: screens.xs ? 12 : screens.md ? 14 : 16,
                    borderRadius: 12,
                    marginBottom: 12,
                    width: "100%",
                    boxSizing: "border-box",
                    overflowWrap: "anywhere",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Text strong>
                      {message.role === "user" ? "You" : "Ahmmy AI Assistant"}
                    </Text>

                    {message.role === "assistant" && message.content && (
                      <Button
                        type="text"
                        size="small"
                        icon={<CopyOutlined />}
                        title="Copy response"
                        onClick={() => handleCopyMessage(message.content)}
                      >
                        Copy
                      </Button>
                    )}
                  </div>

                  {/* now adding the third time the div to paste the text that can do syntax formatting also for code blocks and formatting*/}
                  <div className="markdown-content">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        table({ children, ...props }) {
                          return (
                            <div
                              style={{
                                width: "100%",
                                overflowX: "auto",
                                marginBottom: 12,
                              }}
                            >
                              <table
                                {...props}
                                style={{
                                  minWidth: "100%",
                                  width: "max-content",
                                  borderCollapse: "collapse",
                                }}
                              >
                                {children}
                              </table>
                            </div>
                          );
                        },
                        code({ className, children, ...props }) {
                          const match = /language-(\w+)/.exec(className || "");

                          const codeString = String(children).replace(
                            /\n$/,
                            "",
                          );

                          const isBlock =
                            Boolean(match) || String(children).includes("\n");

                          if (isBlock) {
                            return (
                              <SyntaxHighlighter
                                language={match?.[1] ?? "text"}
                                style={oneDark}
                                PreTag="div"
                                customStyle={{
                                  margin: 0,
                                  maxWidth: "100%",
                                  overflowX: "auto",
                                  boxSizing: "border-box",
                                  fontSize: screens.xs ? "12px" : "14px",
                                }}
                              >
                                {codeString}
                              </SyntaxHighlighter>
                            );
                          }

                          return (
                            <code className={className} {...props}>
                              {children}
                            </code>
                          );
                        },
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                  </div>

                  {/* syntax formatter ends here */}
                </div>
              ))
            )}

            {/* loader while assistant is typing */}
            {isAssistantTyping && <TypingIndicator />}

            {error && (
              <Alert
                type="error"
                showIcon
                title="Unable to send message"
                description={error}
                style={{ marginTop: 16 }}
              />
            )}

            {/* to automatically scroll to the latest message */}
            <div ref={messagesEndRef} />
          </div>

          {/* Message input */}
          <Input
            size={screens.xs ? "middle" : "large"}
            placeholder="Ask me anything..."
            value={question}
            disabled={isLoading}
            onChange={(event) => setQuestion(event.target.value)}
            onPressEnter={handleSendMessage}
            suffix={
              <>
                {isLoading ? (
                  <Button
                    danger
                    icon={<StopOutlined />}
                    onClick={stopGenerating}
                  >
                    Stop generating
                  </Button>
                ) : (
                  <Button
                    type="primary"
                    icon={<SendOutlined />}
                    onClick={handleSendMessage}
                  >
                    Send
                  </Button>
                )}
              </>
            }
          />

          <Text
            type="secondary"
            style={{
              display: "block",
              textAlign: "center",
              marginTop: 12,
            }}
          >
            Connected to our Node.js backend
          </Text>
        </div>
      </Content>

      {/* adding modal for confirming conversation name and all */}
      <Modal
        title="Rename conversation"
        open={editingConversationId !== null}
        onOk={handleRename}
        onCancel={() => {
          setEditingConversationId(null);
          setNewTitle("");
        }}
        okText="Save"
        okButtonProps={{
          disabled: !newTitle.trim(),
        }}
      >
        <Input
          value={newTitle}
          onChange={(event) => setNewTitle(event.target.value)}
          onPressEnter={handleRename}
          placeholder="Enter conversation title"
          maxLength={60}
        />
      </Modal>
    </Layout>
  );
}

export default App;
