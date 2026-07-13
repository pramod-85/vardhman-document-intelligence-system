import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Send, Plus, Trash2, Search, MessageSquare, AlertTriangle, Loader2, ExternalLink, Bot, User, CornerDownLeft, Calendar, Clock } from 'lucide-react';

interface SessionsProps {
  role: string;
  token: string;
}

interface Session {
  id: number;
  title: string;
  description: string;
  created_at: string;
  last_message_at: string;
}

interface Message {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
  citations?: { document_id: number; title: string }[];
}

function renderMarkdownToHtml(text: string): React.ReactNode {
  if (!text) return null;
  const paragraphs = text.split("\n\n");
  
  return paragraphs.map((para, pIdx) => {
    let trimmed = para.trim();
    if (!trimmed) return null;

    // Check for Headings
    if (trimmed.startsWith("### ")) {
      return <h5 key={pIdx} className="text-xs font-bold text-text-dark mt-3 mb-1.5 font-display">{trimmed.slice(4)}</h5>;
    }
    if (trimmed.startsWith("## ")) {
      return <h4 key={pIdx} className="text-sm font-bold text-text-dark mt-4 mb-2 font-display">{trimmed.slice(3)}</h4>;
    }
    if (trimmed.startsWith("# ")) {
      return <h3 key={pIdx} className="text-base font-bold text-text-dark mt-4 mb-2 font-display">{trimmed.slice(2)}</h3>;
    }

    // Check for bullet lists
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const items = trimmed.split(/\n[-*] /);
      return (
        <ul key={pIdx} className="list-disc list-inside space-y-1 my-2 text-xs font-sans pl-2">
          {items.map((item, iIdx) => {
            let itemText = item;
            if (iIdx === 0) {
              itemText = item.slice(2);
            }
            return <li key={iIdx} className="text-text-gray select-text">{renderInlineFormatting(itemText)}</li>;
          })}
        </ul>
      );
    }

    return <p key={pIdx} className="mb-2 last:mb-0 select-text leading-relaxed">{renderInlineFormatting(trimmed)}</p>;
  });
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  if (!text) return [];
  const regex = /(\*\*.*?\*\*|\*.*?\*|`.*?`|<sup\b[^>]*>.*?<\/sup>|<sub\b[^>]*>.*?<\/sub>|<strong\b[^>]*>.*?<\/strong>|<b\b[^>]*>.*?<\/b>|<i\b[^>]*>.*?<\/i>)/gi;
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    if (!part) return null;

    // Markdown Bold
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={idx} className="font-extrabold text-text-dark">{renderInlineFormatting(part.slice(2, -2))}</strong>;
    }
    // Markdown Italic
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={idx} className="italic text-text-dark">{renderInlineFormatting(part.slice(1, -1))}</em>;
    }
    // Markdown Code
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={idx} className="bg-input-solid px-1.5 py-0.5 rounded text-[10px] text-danger font-mono">{part.slice(1, -1)}</code>;
    }
    // HTML Sup
    if (/^<sup\b/i.test(part) && /<\/sup>$/i.test(part)) {
      const inner = part.replace(/^<sup\b[^>]*>|<\/sup>$/gi, "");
      return <sup key={idx} className="text-[10px]">{renderInlineFormatting(inner)}</sup>;
    }
    // HTML Sub
    if (/^<sub\b/i.test(part) && /<\/sub>$/i.test(part)) {
      const inner = part.replace(/^<sub\b[^>]*>|<\/sub>$/gi, "");
      return <sub key={idx}>{renderInlineFormatting(inner)}</sub>;
    }
    // HTML Strong
    if (/^<strong\b/i.test(part) && /<\/strong>$/i.test(part)) {
      const inner = part.replace(/^<strong\b[^>]*>|<\/strong>$/gi, "");
      return <strong key={idx} className="font-extrabold text-text-dark">{renderInlineFormatting(inner)}</strong>;
    }
    // HTML Bold (b)
    if (/^<b\b/i.test(part) && /<\/b>$/i.test(part)) {
      const inner = part.replace(/^<b\b[^>]*>|<\/b>$/gi, "");
      return <strong key={idx} className="font-bold text-text-dark">{renderInlineFormatting(inner)}</strong>;
    }
    // HTML Italic (i)
    if (/^<i\b/i.test(part) && /<\/i>$/i.test(part)) {
      const inner = part.replace(/^<i\b[^>]*>|<\/i>$/gi, "");
      return <em key={idx} className="italic text-text-dark">{renderInlineFormatting(inner)}</em>;
    }

    // Sanitize any raw unmatched or broken HTML tags (like <sup> or </strong>) to keep the text clean
    let cleanText = part;
    cleanText = cleanText.replace(/<\/?[a-zA-Z0-9]+[^>]*>/g, "");

    return cleanText;
  });
}

const formatSessionDate = (dateStr: string) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

export function Sessions({ role, token }: SessionsProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [inputMessage, setInputMessage] = useState('');
  
  // Loading & Error states
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streaming]);

  // Fetch chat sessions list
  const fetchSessions = async (search: string = '') => {
    setSessionsLoading(true);
    try {
      const url = search 
        ? `http://127.0.0.1:8000/api/chat/sessions?query=${encodeURIComponent(search)}`
        : 'http://127.0.0.1:8000/api/chat/sessions';
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
      }
    } catch (err) {
      console.error('Failed to load chat sessions:', err);
    } finally {
      setSessionsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchSessions();
    }
  }, [token]);

  // Handle search query change
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (token) {
        fetchSessions(searchQuery);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // Fetch messages for active session
  const loadSessionMessages = async (sessionId: number) => {
    setMessagesLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/chat/sessions/${sessionId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
        setActiveSessionId(sessionId);
      } else {
        const err = await res.json();
        setErrorMsg(err.detail || 'Failed to load conversation history.');
      }
    } catch (err) {
      setErrorMsg('Network error occurred.');
    } finally {
      setMessagesLoading(false);
    }
  };

  // Delete chat session
  const handleDeleteSession = async (e: React.MouseEvent, sessionId: number) => {
    e.stopPropagation(); // prevent loading deleted session
    if (!window.confirm('Are you sure you want to delete this chat session?')) return;

    try {
      const res = await fetch(`http://127.0.0.1:8000/api/chat/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
        if (activeSessionId === sessionId) {
          setActiveSessionId(null);
          setMessages([]);
        }
      }
    } catch (err) {
      console.error('Failed to delete chat session:', err);
    }
  };

  // Start new conversation
  const handleStartNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setErrorMsg(null);
  };

  // Handle SSE streaming chat message send
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputMessage.trim() || streaming) return;

    const userPrompt = inputMessage.trim();
    setInputMessage('');
    setErrorMsg(null);

    // 1. Append user message to display list
    const updatedMessages: Message[] = [...messages, { role: 'user', content: userPrompt }];
    setMessages(updatedMessages);
    setStreaming(true);

    // Append placeholder for assistant response stream
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

    try {
      const response = await fetch('http://127.0.0.1:8000/api/chat/message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          session_id: activeSessionId,
          prompt: userPrompt
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Safety Scan Warning or connection failure.');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('Streaming response reader unavailable.');

      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let streamCitations: { document_id: number; title: string }[] = [];

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // keep remaining incomplete line in buffer

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          if (trimmed.startsWith('event: ')) {
            // event type line, skip
          } else if (trimmed.startsWith('data: ')) {
            const dataStr = trimmed.slice(5).trim();
            try {
              const payload = JSON.parse(dataStr);
              
              // Handle Header (contains session_id and citations)
              if (payload.session_id !== undefined) {
                if (!activeSessionId) {
                  setActiveSessionId(payload.session_id);
                  // Refresh sessions list in background to show new session
                  fetchSessions();
                }
                if (payload.citations) {
                  streamCitations = payload.citations;
                }
              }
              // Handle text chunks
              if (payload.text !== undefined) {
                setMessages((prev) => {
                  const items = [...prev];
                  const lastIndex = items.length - 1;
                  if (items[lastIndex] && items[lastIndex].role === 'assistant') {
                    items[lastIndex] = {
                      ...items[lastIndex],
                      content: items[lastIndex].content + payload.text,
                      citations: streamCitations
                    };
                  }
                  return items;
                });
              }
              // Handle Error
              if (payload.detail !== undefined) {
                setErrorMsg(payload.detail);
              }
            } catch (jsonErr) {
              console.error('Failed to parse SSE payload:', jsonErr);
            }
          }
        }
      }

      // Refresh sessions to sync titles/summaries generated in background
      setTimeout(() => fetchSessions(), 2000);

    } catch (err: any) {
      setErrorMsg(err.message || 'Streaming failed. Connection refused.');
      // Remove the empty assistant placeholder if failed
      setMessages((prev) => {
        const items = [...prev];
        if (items.length > 0 && items[items.length - 1].role === 'assistant' && items[items.length - 1].content === '') {
          items.pop();
        }
        return items;
      });
    } finally {
      setStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex h-[calc(100vh-140px)] gap-6 animate-in fade-in duration-200">
      {/* Left Column: Chat Sessions History */}
      <div className="w-80 bg-card-bg border border-border rounded-xl flex flex-col overflow-hidden shrink-0">
        <div className="p-4 border-b border-border space-y-3">
          <button
            onClick={handleStartNewChat}
            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-text-dark text-xs font-bold py-2.5 rounded-lg transition-all cursor-pointer font-sans"
          >
            <Plus className="w-4 h-4" />
            New Conversation
          </button>
          
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-text-muted" />
            <input
              type="text"
              placeholder="Search chat history..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-input-solid border border-border rounded-lg pl-9 pr-4 py-2 text-xs font-sans text-text-dark placeholder:text-text-muted focus:border-gray-400 focus:ring-0 outline-none transition-all"
            />
          </div>
        </div>

        {/* Sessions list */}
        <div className="flex-1 overflow-y-auto divide-y divide-border p-2 space-y-1">
          {sessionsLoading ? (
            <div className="p-4 text-center text-xs text-text-muted font-sans">
              Loading chat sessions...
            </div>
          ) : sessions.length === 0 ? (
            <div className="p-4 text-center text-xs text-text-muted font-sans">
              No conversations found.
            </div>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                onClick={() => loadSessionMessages(s.id)}
                className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${
                  activeSessionId === s.id 
                    ? 'bg-primary-light text-primary border border-primary/20' 
                    : 'hover:bg-input-solid text-text-gray hover:text-text-dark border border-transparent'
                }`}
              >
                <div className="flex flex-col min-w-0 flex-1">
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="w-4 h-4 shrink-0 opacity-80" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate">{s.title || 'New Conversation'}</div>
                      <div className="text-[10px] text-text-muted truncate mt-0.5 font-sans">
                        {s.description || 'RAG document assistant chat'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-1 mt-2.5 pt-1.5 border-t border-border/40 text-[9px] text-text-muted font-sans">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-2.5 h-2.5 text-text-muted/60 shrink-0" />
                      <span>Started: {formatSessionDate(s.created_at)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5 text-text-muted/60 shrink-0" />
                      <span>Last message: {formatSessionDate(s.last_message_at)}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={(e) => handleDeleteSession(e, s.id)}
                  className="opacity-0 group-hover:opacity-100 hover:text-danger p-1 rounded transition-all cursor-pointer"
                  title="Delete Conversation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Column: Chat Feed area */}
      <div className="flex-1 bg-card-bg border border-border rounded-xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="p-4 border-b border-border flex justify-between items-center bg-input-solid/20">
          <div>
            <h3 className="text-sm font-bold text-text-dark font-display">
              {activeSessionId 
                ? (sessions.find((s) => s.id === activeSessionId)?.title || 'Compliance RAG Assistant') 
                : 'New Chat Session'}
            </h3>
            <p className="text-[10px] text-text-muted font-sans mt-0.5">
              Secure, offline AI consultation. Scopes and safety guidelines are active.
            </p>
          </div>
          {streaming && (
            <div className="flex items-center gap-1.5 text-xs text-primary font-semibold font-sans">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Thinking...
            </div>
          )}
        </div>

        {/* Message Scroll View */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="bg-danger-light border border-danger/20 text-danger p-4 rounded-xl text-xs font-sans flex items-center gap-2 max-w-2xl mx-auto">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {messagesLoading ? (
            <div className="h-full flex items-center justify-center text-xs text-text-muted font-sans">
              Loading message history...
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 max-w-md mx-auto">
              <div className="w-12 h-12 rounded-full bg-primary-light flex items-center justify-center text-primary">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-text-dark">Ask Vardhman AI Assistant</h4>
                <p className="text-xs text-text-muted mt-1 leading-relaxed font-sans">
                  Query safety regulations, heuristic rules, compliance structures, or file scopes. 
                  Answers will cite matches from your indexed document scope.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6 max-w-3xl mx-auto">
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  {/* Icon Avatar */}
                  <div
                    className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold select-none transition-all duration-300 ${
                      msg.role === 'user'
                        ? 'bg-success-light text-success border border-success/20'
                        : 'bg-primary-light text-primary border border-primary/20'
                    } ${msg.role === 'assistant' && streaming && index === messages.length - 1 ? 'animate-pulse ring-2 ring-primary ring-offset-2' : ''}`}
                  >
                    {msg.role === 'user' ? (
                      <User className="w-4 h-4" />
                    ) : (
                      <Bot className={`w-4 h-4 ${msg.role === 'assistant' && streaming && index === messages.length - 1 ? 'animate-spin' : ''}`} />
                    )}
                  </div>

                  {/* Bubble content */}
                  <div className="space-y-1.5 max-w-[80%]">
                    <div
                      className={`p-3.5 rounded-xl text-xs leading-relaxed font-sans ${
                        msg.role === 'user'
                          ? 'bg-slate-800 text-slate-100 border border-slate-700'
                          : 'bg-input-solid/40 text-text-gray border border-border'
                      }`}
                    >
                      {msg.role === 'assistant' ? (
                        <div className="space-y-2 select-text">{renderMarkdownToHtml(msg.content)}</div>
                      ) : (
                        <p className="whitespace-pre-wrap select-text">{msg.content}</p>
                      )}
                    </div>

                    {/* Citations / References */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <span className="text-[10px] text-text-muted font-sans mr-1 flex items-center">Sources:</span>
                        {msg.citations.map((cite, cIdx) => (
                          <span
                            key={cIdx}
                            className="inline-flex items-center bg-input-solid border border-border text-[10px] text-text-gray font-semibold px-2 py-0.5 rounded font-sans select-text"
                            title={cite.title}
                          >
                            {cite.title}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Message Area */}
        <div className="p-4 border-t border-border bg-input-solid/10">
          <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto relative flex gap-3 items-end">
            <div className="flex-1 relative bg-card-bg border border-border rounded-xl focus-within:border-gray-400 transition-all flex items-end">
              <textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask compliance assistant..."
                rows={2}
                disabled={streaming}
                className="flex-1 bg-transparent border-0 ring-0 focus:ring-0 outline-none text-xs font-sans text-text-dark placeholder:text-text-muted p-3 resize-none max-h-32 min-h-[48px]"
              />
              
              <div className="p-2 shrink-0 flex items-center gap-1 text-[10px] text-text-muted font-sans select-none">
                <span>Enter to Send</span>
                <CornerDownLeft className="w-3 h-3 opacity-60" />
              </div>
            </div>
            
            <button
              type="submit"
              disabled={!inputMessage.trim() || streaming}
              className="bg-primary hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed text-text-dark p-3.5 rounded-xl cursor-pointer transition-all shadow-sm shrink-0"
              title="Send Message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
