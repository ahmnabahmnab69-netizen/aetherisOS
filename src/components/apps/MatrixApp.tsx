import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Sparkles, 
  Bot, 
  User, 
  RotateCcw, 
  Copy, 
  Check, 
  FileText, 
  Table, 
  Presentation, 
  Kanban, 
  Zap,
  AlertCircle,
  Square,
  RefreshCw
} from 'lucide-react';
import { sound } from '../../utils/sound';
import { MatrixGlassIcon } from '../desktop/LiquidIcons';
import { AppId } from '../../types/os';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  isError?: boolean;
  failedPrompt?: string;
}

interface MatrixAppProps {
  onLaunchApp?: (appId: AppId) => void;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-1',
  role: 'model',
  content: `Greetings. I am **Matrix AI**, the operating system co-pilot inside **Aetheris Liquid OS**.

Ask me anything—from drafting memos and building Excel formulas to explaining code or brainstorming slide decks.`,
  timestamp: 'Ready',
};

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-white/10 border border-white/10 font-mono text-[11px] text-sky-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length >= 2) {
      return (
        <em key={idx} className="italic text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

const MarkdownMessage: React.FC<{ content: string }> = ({ content }) => {
  const [copiedBlock, setCopiedBlock] = useState<number | null>(null);

  // Split out fenced code blocks first
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2.5 text-xs leading-relaxed text-slate-100 select-text">
      {segments.map((segment, segIdx) => {
        if (!segment) return null;

        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const lang = firstNewline !== -1 ? inner.slice(0, firstNewline).trim() : '';
          const code = firstNewline !== -1 ? inner.slice(firstNewline + 1).replace(/\n$/, '') : inner;

          return (
            <div key={segIdx} className="rounded-xl bg-black/60 border border-white/10 overflow-hidden my-2">
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/10 bg-white/[0.03] text-[10px] font-mono text-slate-400">
                <span>{lang || 'code'}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(code);
                    sound.playClick();
                    setCopiedBlock(segIdx);
                    setTimeout(() => setCopiedBlock(null), 1800);
                  }}
                  className="flex items-center gap-1 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  {copiedBlock === segIdx ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 font-mono text-[11px] overflow-x-auto text-sky-200 whitespace-pre">
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        // Render normal markdown blocks (headings, lists, paragraphs)
        const lines = segment.split('\n');
        const elements: React.ReactNode[] = [];
        let listItems: string[] = [];
        let listType: 'ul' | 'ol' | null = null;

        const flushList = (keyPrefix: string) => {
          if (listItems.length === 0) return;
          if (listType === 'ol') {
            elements.push(
              <ol key={`${keyPrefix}-ol`} className="list-decimal list-inside space-y-1 pl-1 text-slate-200">
                {listItems.map((item, i) => (
                  <li key={i}>{renderInlineMarkdown(item)}</li>
                ))}
              </ol>
            );
          } else {
            elements.push(
              <ul key={`${keyPrefix}-ul`} className="list-disc list-inside space-y-1 pl-1 text-slate-200">
                {listItems.map((item, i) => (
                  <li key={i}>{renderInlineMarkdown(item)}</li>
                ))}
              </ul>
            );
          }
          listItems = [];
          listType = null;
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trimEnd();
          const trimmed = line.trim();

          if (!trimmed) {
            flushList(`${segIdx}-${lineIdx}`);
            return;
          }

          if (trimmed.startsWith('### ')) {
            flushList(`${segIdx}-${lineIdx}`);
            elements.push(
              <h4 key={`${segIdx}-${lineIdx}`} className="text-xs font-semibold text-white pt-1">
                {renderInlineMarkdown(trimmed.slice(4))}
              </h4>
            );
          } else if (trimmed.startsWith('## ')) {
            flushList(`${segIdx}-${lineIdx}`);
            elements.push(
              <h3 key={`${segIdx}-${lineIdx}`} className="text-sm font-bold text-white pt-1">
                {renderInlineMarkdown(trimmed.slice(3))}
              </h3>
            );
          } else if (trimmed.startsWith('# ')) {
            flushList(`${segIdx}-${lineIdx}`);
            elements.push(
              <h2 key={`${segIdx}-${lineIdx}`} className="text-base font-bold text-white pt-1">
                {renderInlineMarkdown(trimmed.slice(2))}
              </h2>
            );
          } else if (/^[-*]\s+/.test(trimmed)) {
            if (listType && listType !== 'ul') flushList(`${segIdx}-${lineIdx}`);
            listType = 'ul';
            listItems.push(trimmed.replace(/^[-*]\s+/, ''));
          } else if (/^\d+\.\s+/.test(trimmed)) {
            if (listType && listType !== 'ol') flushList(`${segIdx}-${lineIdx}`);
            listType = 'ol';
            listItems.push(trimmed.replace(/^\d+\.\s+/, ''));
          } else if (trimmed === '---') {
            flushList(`${segIdx}-${lineIdx}`);
            elements.push(<hr key={`${segIdx}-${lineIdx}`} className="border-white/10 my-2" />);
          } else {
            flushList(`${segIdx}-${lineIdx}`);
            elements.push(
              <p key={`${segIdx}-${lineIdx}`} className="text-slate-100">
                {renderInlineMarkdown(trimmed)}
              </p>
            );
          }
        });

        flushList(`${segIdx}-end`);
        return <React.Fragment key={segIdx}>{elements}</React.Fragment>;
      })}
    </div>
  );
};

export const MatrixApp: React.FC<MatrixAppProps> = ({ onLaunchApp }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [serviceReady, setServiceReady] = useState<boolean | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    let active = true;
    fetch('/api/matrix/status')
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setServiceReady(Boolean(data?.configured));
          if (data && data.configured === false) {
            setErrorBanner(
              'Gemini API key is not configured yet. Open Settings > Secrets in AI Studio to attach GEMINI_API_KEY.'
            );
          }
        }
      })
      .catch(() => {
        if (active) setServiceReady(null);
      });
    return () => {
      active = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleStop = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsLoading(false);
    sound.playClick();
  };

  const handleSend = async (customPrompt?: string) => {
    const textToSend = (customPrompt ?? input).trim();
    if (!textToSend || isLoading) return;

    sound.playClick();
    setErrorBanner(null);

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp,
    };

    const assistantId = `model-${Date.now() + 1}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantId,
      role: 'model',
      content: '',
      timestamp,
    };

    const conversationHistory = [
      ...messages.filter((m) => m.id !== 'welcome-1' && !m.isError && m.content.trim().length > 0),
      userMessage,
    ];

    setMessages((prev) => [...prev, userMessage, placeholderAssistant]);
    if (!customPrompt) setInput('');
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/matrix/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: conversationHistory.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok || !contentType.includes('text/event-stream')) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Server responded with status ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Streaming response unavailable.');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const event of events) {
          const line = event
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;

          const payloadStr = line.slice(6).trim();
          if (!payloadStr) continue;

          let payload: any;
          try {
            payload = JSON.parse(payloadStr);
          } catch {
            continue;
          }

          if (payload.error) {
            throw new Error(payload.error);
          }

          if (payload.text) {
            accumulated += payload.text;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: accumulated } : m))
            );
          }
        }
      }

      if (!accumulated.trim()) {
        throw new Error('No output received from Matrix AI.');
      }

      setServiceReady(true);
      sound.playNotification();
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId && !m.content.trim()
              ? { ...m, content: 'Generation stopped.' }
              : m
          )
        );
        return;
      }

      const messageText = err?.message || 'Unable to reach Matrix AI. Please try again.';
      setErrorBanner(messageText);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                isError: true,
                failedPrompt: textToSend,
                content: messageText,
              }
            : m
        )
      );
    } finally {
      abortControllerRef.current = null;
      setIsLoading(false);
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  };

  const handleRetry = (msg: ChatMessage) => {
    if (!msg.failedPrompt || isLoading) return;
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    handleSend(msg.failedPrompt);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopy = (text: string, id: string) => {
    sound.playClick();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleClear = () => {
    abortControllerRef.current?.abort();
    sound.playClick();
    setErrorBanner(null);
    setIsLoading(false);
    setMessages([
      {
        id: 'welcome-1',
        role: 'model',
        content: 'Conversation cleared. Ready for your next prompt.',
        timestamp: 'Ready',
      },
    ]);
  };

  const quickPrompts = [
    {
      label: 'Excel Formula',
      prompt: 'Write an Excel formula to calculate 15% compound quarterly growth with weighted variance.',
      icon: <Table className="w-3.5 h-3.5 text-emerald-400" />,
    },
    {
      label: 'Executive Memo',
      prompt: 'Draft a concise executive strategy memo for a modern liquid glass design system.',
      icon: <FileText className="w-3.5 h-3.5 text-sky-400" />,
    },
    {
      label: 'Slide Deck Plan',
      prompt: 'Outline a 6-slide presentation deck pitching Aetheris Virtual Operating System to investors.',
      icon: <Presentation className="w-3.5 h-3.5 text-amber-400" />,
    },
    {
      label: 'Fluid Shader',
      prompt: 'Explain the mathematics of fluid advection and diffusion used in interactive canvas wallpapers.',
      icon: <Zap className="w-3.5 h-3.5 text-violet-400" />,
    },
  ];

  return (
    <div className="flex flex-col h-full w-full bg-slate-950/80 backdrop-blur-2xl text-slate-100 select-none overflow-hidden">
      {/* Top Status Bar */}
      <div className="h-12 border-b border-white/10 px-4 flex items-center justify-between shrink-0 bg-white/[0.02]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-7 h-7 flex items-center justify-center drop-shadow-md shrink-0">
            <MatrixGlassIcon size={28} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-white tracking-wide whitespace-nowrap">Matrix AI</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-slate-400 truncate">Gemini 4 Hydrogen</span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              Operating System Co-Pilot
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onLaunchApp && (
            <div className="hidden sm:flex items-center gap-1 border-r border-white/10 pr-2">
              <button
                onClick={() => onLaunchApp('word')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Open Word"
              >
                <FileText className="w-3.5 h-3.5 text-sky-400" />
              </button>
              <button
                onClick={() => onLaunchApp('excel')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Open Excel"
              >
                <Table className="w-3.5 h-3.5 text-emerald-400" />
              </button>
              <button
                onClick={() => onLaunchApp('powerpoint')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Open PowerPoint"
              >
                <Presentation className="w-3.5 h-3.5 text-amber-400" />
              </button>
              <button
                onClick={() => onLaunchApp('notion')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Open Notion"
              >
                <Kanban className="w-3.5 h-3.5 text-zinc-300" />
              </button>
            </div>
          )}

          <button
            onClick={handleClear}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Reset Conversation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Optional Error Notice */}
      {errorBanner && (
        <div className="px-4 py-2 bg-rose-500/15 border-b border-rose-400/25 flex items-center gap-2 text-xs text-rose-200 shrink-0">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="flex-1 truncate" title={errorBanner}>{errorBanner}</span>
        </div>
      )}

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isPendingEmpty = !isUser && !msg.content && isLoading;

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
            >
              <div
                className={`w-7 h-7 rounded-xl shrink-0 flex items-center justify-center border shadow-md ${
                  isUser
                    ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                    : msg.isError
                      ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                      : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                }`}
              >
                {isUser ? (
                  <User className="w-3.5 h-3.5" />
                ) : msg.isError ? (
                  <AlertCircle className="w-3.5 h-3.5" />
                ) : (
                  <Bot className="w-3.5 h-3.5" />
                )}
              </div>

              <div
                className={`relative group max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed border shadow-xl ${
                  isUser
                    ? 'bg-sky-600/25 border-sky-400/35 text-white backdrop-blur-xl rounded-tr-xs'
                    : msg.isError
                      ? 'bg-rose-950/50 border-rose-400/30 text-rose-100 backdrop-blur-2xl rounded-tl-xs'
                      : 'bg-slate-900/85 border-white/15 text-slate-100 backdrop-blur-2xl rounded-tl-xs'
                }`}
              >
                {msg.content && !msg.isError && (
                  <button
                    onClick={() => handleCopy(msg.content, msg.id)}
                    className="absolute top-2 right-2 p-1 rounded-md bg-white/10 text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Copy message"
                  >
                    {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                )}

                {isPendingEmpty ? (
                  <div className="flex items-center gap-2 text-slate-300 py-0.5">
                    <span className="font-mono text-emerald-300 text-[11px]">Thinking...</span>
                  </div>
                ) : isUser ? (
                  <p className="whitespace-pre-wrap select-text">{msg.content}</p>
                ) : msg.isError ? (
                  <div className="space-y-2 select-text">
                    <p className="text-rose-200">{msg.content}</p>
                    {msg.failedPrompt && (
                      <button
                        onClick={() => handleRetry(msg)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <MarkdownMessage content={msg.content} />
                )}

                <div className="flex items-center justify-end gap-2 mt-2 pt-1 border-t border-white/5 text-[10px] text-slate-500 font-mono">
                  <span>{msg.timestamp}</span>
                </div>
              </div>
            </div>
          );
        })}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Bar */}
      <div className="px-4 py-2 flex items-center gap-2 overflow-x-auto border-t border-white/10 bg-white/[0.02]">
        <span className="text-[11px] text-slate-400 font-medium shrink-0 flex items-center gap-1 whitespace-nowrap">
          <Sparkles className="w-3 h-3 text-sky-400" />
          Quick Prompts
        </span>
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(qp.prompt)}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-slate-300 hover:text-white whitespace-nowrap transition-colors shrink-0 disabled:opacity-40 cursor-pointer"
          >
            {qp.icon}
            <span>{qp.label}</span>
          </button>
        ))}
      </div>

      {/* Input Box */}
      <div className="p-3 border-t border-white/10 bg-slate-950/90">
        <div className="relative flex items-center rounded-2xl bg-white/5 border border-white/15 focus-within:border-sky-400/80 focus-within:ring-2 focus-within:ring-sky-400/20 transition-all p-1.5 shadow-inner">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Matrix AI anything, request code, formulas, or draft office docs..."
            className="flex-1 bg-transparent border-0 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none resize-none max-h-32 min-h-[36px]"
          />

          {isLoading ? (
            <button
              onClick={handleStop}
              className="w-9 h-9 rounded-xl flex items-center justify-center bg-rose-500/80 hover:bg-rose-500 text-white shadow-lg transition-all cursor-pointer"
              title="Stop generating"
            >
              <Square className="w-3.5 h-3.5 fill-white" />
            </button>
          ) : (
            <button
              onClick={() => handleSend()}
              disabled={!input.trim()}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                input.trim()
                  ? 'bg-sky-500 hover:bg-sky-400 text-white shadow-lg cursor-pointer scale-100'
                  : 'bg-white/5 text-slate-500 cursor-not-allowed opacity-50'
              }`}
              title="Send Message (Enter)"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between px-2 pt-1.5 text-[10px] text-slate-500">
          <span>Enter to send · Shift+Enter for new line</span>
          <span>
            {serviceReady === false ? 'Key required in Settings > Secrets' : 'Gemini 4 Hydrogen'}
          </span>
        </div>
      </div>
    </div>
  );
};
