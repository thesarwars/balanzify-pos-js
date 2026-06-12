/**
 * Balanzify Insights — AI-powered merchant advisor
 *
 * A conversational interface where merchants ask questions about their
 * business in any language and get answers grounded in their real data.
 *
 * Design principles:
 *   - Feels like messaging, not a report
 *   - Shows urgency clearly — urgent items float to top in red
 *   - Suggested questions reduce the blank-page problem
 *   - Works without AI key (shows data summary fallback)
 *   - Mobile-first — works on any device
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { insights as insightsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { fmt } from '../components/UI';

// ── Styles ────────────────────────────────────────────────────────
const S = {
  page: {
    display: 'flex', flexDirection: 'column', height: '100vh',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    background: '#F8FAFC',
  },
  header: {
    background: '#1B3A6B', color: '#fff', padding: '14px 20px',
    display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0,
  },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 16, fontWeight: 800, margin: 0 },
  headerSub: { fontSize: 11, opacity: 0.75, marginTop: 2 },
  periodBtn: {
    background: 'rgba(255,255,255,0.15)', border: 'none',
    color: '#fff', borderRadius: 6, padding: '4px 10px',
    fontSize: 11, cursor: 'pointer', fontWeight: 600,
  },
  main: { flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' },
  suggestionsBar: {
    padding: '10px 16px', background: '#fff',
    borderBottom: '1px solid #E8ECF0', flexShrink: 0,
    overflowX: 'auto', display: 'flex', gap: 8, alignItems: 'center',
  },
  suggestLabel: { fontSize: 11, color: '#9CA3AF', whiteSpace: 'nowrap', marginRight: 4 },
  chip: {
    display: 'inline-block', padding: '5px 12px', borderRadius: 20,
    fontSize: 11, fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
    border: '1.5px solid #E5E7EB', background: '#fff', color: '#374151',
    transition: 'all 0.15s',
  },
  chipUrgent: { borderColor: '#FCA5A5', background: '#FEF2F2', color: '#991B1B' },
  messages: { flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 12 },
  messageBubble: (role) => ({
    maxWidth: '80%',
    alignSelf: role === 'user' ? 'flex-end' : 'flex-start',
    background: role === 'user' ? '#1B3A6B' : '#fff',
    color: role === 'user' ? '#fff' : '#111827',
    borderRadius: role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
    padding: '12px 16px',
    fontSize: 13,
    lineHeight: 1.6,
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
    border: role === 'user' ? 'none' : '1px solid #E8ECF0',
  }),
  systemMessage: {
    alignSelf: 'center', background: '#F0F9FF', border: '1px solid #BAE6FD',
    borderRadius: 12, padding: '10px 16px', fontSize: 12,
    color: '#0369A1', maxWidth: '90%', textAlign: 'center',
  },
  thinking: {
    alignSelf: 'flex-start', background: '#fff', border: '1px solid #E8ECF0',
    borderRadius: '18px 18px 18px 4px', padding: '12px 16px',
    display: 'flex', gap: 6, alignItems: 'center',
  },
  dot: (delay) => ({
    width: 7, height: 7, borderRadius: '50%', background: '#9CA3AF',
    animation: `bounce 1.2s ${delay}s infinite`,
  }),
  inputArea: {
    padding: '12px 16px', background: '#fff',
    borderTop: '1px solid #E8ECF0', flexShrink: 0,
    display: 'flex', gap: 8, alignItems: 'flex-end',
  },
  textarea: {
    flex: 1, border: '1.5px solid #E5E7EB', borderRadius: 12,
    padding: '10px 14px', fontSize: 13, lineHeight: 1.5,
    resize: 'none', outline: 'none', fontFamily: 'inherit',
    maxHeight: 100, background: '#F9FAFB',
  },
  sendBtn: (active) => ({
    padding: '10px 18px', borderRadius: 12, border: 'none',
    background: active ? '#1B3A6B' : '#E5E7EB',
    color: active ? '#fff' : '#9CA3AF',
    fontSize: 13, fontWeight: 700, cursor: active ? 'pointer' : 'default',
    transition: 'all 0.15s', whiteSpace: 'nowrap',
  }),
  briefingCard: {
    background: '#fff', border: '1px solid #E8ECF0',
    borderRadius: 12, padding: 16, margin: '0 0 4px',
  },
  urgentItem: {
    background: '#FEF2F2', border: '1px solid #FECACA',
    borderRadius: 8, padding: '8px 12px', marginBottom: 6,
    fontSize: 12, color: '#991B1B', display: 'flex', gap: 8,
  },
  statRow: {
    display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 12,
  },
  stat: {
    background: '#F8FAFC', borderRadius: 8, padding: '10px 12px', textAlign: 'center',
  },
  statValue: { fontSize: 16, fontWeight: 800, color: '#1B3A6B' },
  statLabel: { fontSize: 10, color: '#6B7280', marginTop: 2 },
};

// ── Markdown-lite renderer ────────────────────────────────────────
// Claude's responses use bold, bullets, and emoji — render them properly
function renderAnswer(text) {
  if (!text) return null;
  const lines = text.split('\n');
  return lines.map((line, i) => {
    // Bold text
    const parts = line.split(/\*\*([^*]+)\*\*/g);
    const rendered = parts.map((p, j) =>
      j % 2 === 1 ? <strong key={j}>{p}</strong> : p
    );
    if (line.startsWith('•') || line.startsWith('-')) {
      return <div key={i} style={{ paddingLeft: 12, marginBottom: 2 }}>• {rendered.slice(1)}</div>;
    }
    if (line.trim() === '') return <div key={i} style={{ height: 6 }} />;
    return <div key={i} style={{ marginBottom: 2 }}>{rendered}</div>;
  });
}

// ── Main Component ────────────────────────────────────────────────
export default function Insights() {
  const { user, business } = useAuth();
  const [messages,     setMessages]     = useState([]);
  const [input,        setInput]        = useState('');
  const [loading,      setLoading]      = useState(false);
  const [suggestions,  setSuggestions]  = useState([]);
  const [briefing,     setBriefing]     = useState(null);
  const [context,      setContext]      = useState(null);
  const [days,         setDays]         = useState(30);
  const [history,      setHistory]      = useState([]);
  const [initialized,  setInitialized]  = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef    = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Load suggestions and briefing on mount
  useEffect(() => {
    const load = async () => {
      try {
        const [sugRes, briefRes, ctxRes] = await Promise.all([
          insightsAPI.suggestions(),
          insightsAPI.briefing(),
          insightsAPI.context({ days }),
        ]);

        setSuggestions(sugRes.data.suggestions || []);
        setBriefing(briefRes.data);
        setContext(ctxRes.data);

        // Add briefing as first message
        if (briefRes.data.briefing) {
          setMessages([{
            id:   'briefing',
            role: 'assistant',
            content: briefRes.data.briefing,
            urgent: briefRes.data.urgent || [],
          }]);
        } else {
          setMessages([{
            id:   'welcome',
            role: 'system',
            content: `Good ${getGreeting()}, ${user?.name?.split(' ')[0] || 'there'}! Ask me anything about ${business?.name || 'your business'}. I can analyse your sales, inventory, staff, customers, and more.`,
          }]);
        }
      } catch (err) {
        setMessages([{
          id:   'welcome',
          role: 'system',
          content: 'Ask me anything about your business performance.',
        }]);
      }
      setInitialized(true);
    };
    load();
  }, [days]);

  useEffect(() => { scrollToBottom(); }, [messages]);

  const getGreeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  };

  const send = useCallback(async (text) => {
    const question = (text || input).trim();
    if (!question || loading) return;

    setInput('');
    setLoading(true);

    // Add user message
    const userMsg = { id: Date.now(), role: 'user', content: question };
    setMessages(prev => [...prev, userMsg]);

    try {
      const res = await insightsAPI.conversation({
        message: question,
        history,
        days,
      });

      const { answer, suggested_questions, history: newHistory } = res.data;

      setHistory(newHistory || []);
      setMessages(prev => [...prev, {
        id:      Date.now() + 1,
        role:    'assistant',
        content: answer,
        suggestions: suggested_questions || [],
      }]);

      // Update suggestions bar with new context-relevant ones
      if (suggested_questions?.length) {
        setSuggestions(prev => {
          const newOnes = suggested_questions.map(q => ({ question: q, category: 'followup' }));
          return [...newOnes, ...prev.filter(s => s.category !== 'followup')].slice(0, 8);
        });
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        id:   Date.now() + 1,
        role: 'system',
        content: err.response?.data?.error || 'Something went wrong. Please try again.',
      }]);
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  }, [input, loading, history, days]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const changePeriod = () => {
    const options = [7, 30, 90];
    const next = options[(options.indexOf(days) + 1) % options.length];
    setDays(next);
    setHistory([]); // Reset conversation when period changes
  };

  if (!initialized) {
    return (
      <div style={{ ...S.page, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#6B7280', fontSize: 14 }}>Loading your business insights...</div>
      </div>
    );
  }

  return (
    <div style={S.page}>
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); opacity: 0.3; }
          40% { transform: scale(1); opacity: 1; }
        }
        textarea:focus { border-color: #1B3A6B !important; background: #fff !important; }
      `}</style>

      {/* Header */}
      <div style={S.header}>
        <div style={{ fontSize: 28 }}>🧠</div>
        <div style={S.headerText}>
          <div style={S.headerTitle}>Balanzify Insights</div>
          <div style={S.headerSub}>
            AI advisor — {business?.name} — analysing last {days} days
          </div>
        </div>
        <button style={S.periodBtn} onClick={changePeriod}>
          {days}d ↻
        </button>
      </div>

      <div style={S.main}>
        {/* Quick stats bar */}
        {context && (
          <div style={{ padding: '10px 16px', background: '#fff', borderBottom: '1px solid #E8ECF0', flexShrink: 0 }}>
            <div style={S.statRow}>
              <div style={S.stat}>
                <div style={S.statValue}>{fmt(context.revenue?.total || 0)}</div>
                <div style={S.statLabel}>Revenue ({days}d)</div>
              </div>
              <div style={S.stat}>
                <div style={{ ...S.statValue, color: (context.revenue?.change_pct || 0) >= 0 ? '#059669' : '#DC2626' }}>
                  {context.revenue?.change_pct !== null
                    ? `${context.revenue.change_pct >= 0 ? '+' : ''}${context.revenue.change_pct}%`
                    : '—'}
                </div>
                <div style={S.statLabel}>vs previous {days}d</div>
              </div>
              <div style={S.stat}>
                <div style={{ ...S.statValue, color: (context.inventory?.low_stock_count || 0) > 0 ? '#DC2626' : '#059669' }}>
                  {context.inventory?.low_stock_count || 0}
                </div>
                <div style={S.statLabel}>Low stock items</div>
              </div>
            </div>
          </div>
        )}

        {/* Suggestions bar */}
        {suggestions.length > 0 && (
          <div style={S.suggestionsBar}>
            <span style={S.suggestLabel}>Ask:</span>
            {suggestions.map((s, i) => (
              <button
                key={i}
                style={{ ...S.chip, ...(s.urgent ? S.chipUrgent : {}) }}
                onClick={() => send(s.question)}
              >
                {s.urgent && '⚠ '}{s.question.length > 45 ? s.question.slice(0, 45) + '…' : s.question}
              </button>
            ))}
          </div>
        )}

        {/* Messages */}
        <div style={S.messages}>
          {messages.map(msg => {
            if (msg.role === 'system') {
              return (
                <div key={msg.id} style={S.systemMessage}>
                  {msg.content}
                </div>
              );
            }

            return (
              <div key={msg.id}>
                <div style={S.messageBubble(msg.role)}>
                  {/* Urgent items for briefing */}
                  {msg.urgent?.length > 0 && (
                    <div style={{ marginBottom: 10 }}>
                      {msg.urgent.map((u, i) => (
                        <div key={i} style={S.urgentItem}>
                          <span>⚠️</span>
                          <span>{u}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {renderAnswer(msg.content)}
                </div>

                {/* Follow-up suggestions inside message */}
                {msg.role === 'assistant' && msg.suggestions?.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap', paddingLeft: 4 }}>
                    {msg.suggestions.map((q, i) => (
                      <button key={i} style={S.chip} onClick={() => send(q)}>
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Thinking indicator */}
          {loading && (
            <div style={S.thinking}>
              <div style={S.dot(0)} />
              <div style={S.dot(0.15)} />
              <div style={S.dot(0.3)} />
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div style={S.inputArea}>
          <textarea
            ref={textareaRef}
            style={S.textarea}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your sales, stock, staff, customers... (any language)"
            rows={1}
          />
          <button
            style={S.sendBtn(input.trim().length > 0 && !loading)}
            onClick={() => send()}
            disabled={!input.trim() || loading}
          >
            {loading ? '...' : 'Ask →'}
          </button>
        </div>
      </div>
    </div>
  );
}
