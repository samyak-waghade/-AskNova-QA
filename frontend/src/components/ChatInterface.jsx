import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Bot, User, Sparkles, AlertCircle, Info } from 'lucide-react';
import { askQuestion, askMultipleQuestions } from '../services/api';
import ConfidenceBar from './ConfidenceBar';

const PLACEHOLDER = `Ask a question about your uploaded document...

Tip: Type multiple questions on separate lines to ask them all at once!`;

function MessageBubble({ msg }) {
    if (msg.role === 'user') {
        return (
            <div className="fade-in-up" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
                <div style={{ maxWidth: '80%' }}>
                    <div className="message-user" style={{ padding: '12px 16px' }}>
                        <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                            {msg.text}
                        </p>
                    </div>
                    <div style={{ textAlign: 'right', marginTop: '4px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {msg.time}
                    </div>
                </div>
                <div style={{
                    width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '10px', flexShrink: 0, alignSelf: 'flex-end'
                }}>
                    <User size={14} color="white" />
                </div>
            </div>
        );
    }

    return (
        <div className="fade-in-up" style={{ display: 'flex', marginBottom: '24px', gap: '10px' }}>
            <div style={{
                width: '32px', height: '32px', borderRadius: '50%',
                background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, alignSelf: 'flex-start'
            }}>
                <Bot size={15} color="white" />
            </div>
            <div style={{ flex: 1, maxWidth: '85%' }}>
                {msg.answers ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {msg.answers.map((ans, i) => (
                            <AnswerCard key={i} answer={ans} index={i} total={msg.answers.length} />
                        ))}
                    </div>
                ) : (
                    <AnswerCard answer={msg} />
                )}
                <div style={{ marginTop: '6px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {msg.time}
                </div>
            </div>
        </div>
    );
}

function AnswerCard({ answer, index, total }) {
    const [showContext, setShowContext] = useState(false);
    return (
        <div className="message-ai" style={{ padding: '14px 16px' }}>
            {total > 1 && (
                <div style={{ marginBottom: '8px' }}>
                    <span className="badge badge-violet" style={{ fontSize: '0.68rem' }}>
                        Q{index + 1} of {total}
                    </span>
                </div>
            )}
            {index !== undefined && total > 1 && (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 8px', fontStyle: 'italic' }}>
                    {answer.question}
                </p>
            )}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '12px' }}>
                <Sparkles size={14} color="var(--accent-cyan)" style={{ flexShrink: 0, marginTop: '3px' }} />
                <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-primary)', lineHeight: 1.65 }}>
                    {answer.answer || answer.text}
                </p>
            </div>
            {answer.question_type && (
                <div style={{ marginBottom: '10px' }}>
                    <span className="badge badge-cyan">{answer.question_type}</span>
                </div>
            )}
            {answer.confidence !== undefined && (
                <div style={{ marginBottom: '10px' }}>
                    <ConfidenceBar value={answer.confidence} size="sm" />
                </div>
            )}
            {answer.context_used && (
                <div>
                    <button
                        onClick={() => setShowContext(!showContext)}
                        style={{
                            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                            display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)',
                            fontSize: '0.73rem', fontWeight: 500
                        }}
                    >
                        <Info size={11} />
                        {showContext ? 'Hide' : 'Show'} source context
                    </button>
                    {showContext && (
                        <div style={{
                            marginTop: '8px', padding: '10px 12px',
                            background: 'rgba(0,0,0,0.3)', borderRadius: '8px',
                            border: '1px solid var(--border)',
                            fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.6,
                            fontFamily: "'JetBrains Mono', monospace"
                        }}>
                            {answer.context_used}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function TypingIndicator() {
    return (
        <div className="fade-in-up" style={{ display: 'flex', marginBottom: '16px', gap: '10px' }}>
            <div style={{
                width: '32px', height: '32px', borderRadius: '50%',
                background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
                <Bot size={15} color="white" />
            </div>
            <div className="message-ai" style={{ padding: '14px 16px', display: 'flex', gap: '5px', alignItems: 'center' }}>
                {[0, 1, 2].map(i => (
                    <div key={i} style={{
                        width: '7px', height: '7px', borderRadius: '50%',
                        background: 'var(--accent-cyan)',
                        animation: `pulsate 1.4s ease-in-out ${i * 0.2}s infinite`,
                    }} />
                ))}
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '6px' }}>Thinking...</span>
            </div>
        </div>
    );
}

export default function ChatInterface({ sessionId, setSessionId, passageCount }) {
    const [messages, setMessages] = useState([]);
    const [question, setQuestion] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const bottomRef = useRef(null);
    const textareaRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, loading]);

    const handleSend = async () => {
        const trimmed = question.trim();
        if (!trimmed || loading) return;

        const lines = trimmed.split('\n').map(l => l.trim()).filter(Boolean);
        const isMulti = lines.length > 1;

        setQuestion('');
        setError(null);

        const userMsg = {
            id: Date.now(),
            role: 'user',
            text: trimmed,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages(prev => [...prev, userMsg]);
        setLoading(true);

        try {
            let aiMsg;
            const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            if (isMulti) {
                const res = await askMultipleQuestions(lines, sessionId);
                if (!sessionId) setSessionId(res.data.session_id);
                aiMsg = {
                    id: Date.now() + 1, role: 'ai', answers: res.data.results, time: now,
                };
            } else {
                const res = await askQuestion(trimmed, sessionId);
                if (!sessionId) setSessionId(res.data.session_id);
                aiMsg = {
                    id: Date.now() + 1, role: 'ai',
                    answer: res.data.answer,
                    confidence: res.data.confidence,
                    question_type: res.data.question_type,
                    context_used: res.data.context_used,
                    time: now,
                };
            }
            setMessages(prev => [...prev, aiMsg]);
        } catch (err) {
            const msg = err.response?.data?.detail || err.message || 'Failed to get answer.';
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '0' }}>
            {/* Header */}
            <div style={{
                padding: '20px 28px 16px',
                borderBottom: '1px solid var(--border)',
                background: 'linear-gradient(180deg, rgba(13,20,37,0.9) 0%, transparent 100%)',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        padding: '8px 14px',
                        background: 'rgba(34,211,238,0.08)',
                        border: '1px solid rgba(34,211,238,0.2)',
                        borderRadius: '10px',
                    }}>
                        <span style={{ fontSize: '0.82rem', color: 'var(--accent-cyan)', fontWeight: 600 }}>
                            💬 Chat Interface
                        </span>
                    </div>
                    {passageCount > 0 ? (
                        <span className="badge badge-emerald">{passageCount} passages loaded</span>
                    ) : (
                        <span className="badge badge-amber">⚠ No document indexed</span>
                    )}
                </div>
                {sessionId && (
                    <div style={{ marginTop: '6px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        Session: <code className="mono">{sessionId}</code>
                    </div>
                )}
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
                {messages.length === 0 && (
                    <div style={{ textAlign: 'center', marginTop: '60px' }}>
                        <div style={{
                            width: '64px', height: '64px',
                            background: 'linear-gradient(135deg, rgba(6,182,212,0.15), rgba(139,92,246,0.15))',
                            border: '1px solid rgba(34,211,238,0.2)',
                            borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            margin: '0 auto 16px'
                        }}>
                            <Bot size={28} color="var(--accent-cyan)" />
                        </div>
                        <h3 style={{ margin: '0 0 8px', color: 'var(--text-primary)', fontWeight: 700, fontSize: '1.1rem' }}>
                            Ask AskNova Anything
                        </h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: '360px', margin: '0 auto' }}>
                            Upload a document first, then ask questions. I'll find answers using semantic search + AI.
                        </p>
                    </div>
                )}
                {messages.map(msg => (
                    <MessageBubble key={msg.id} msg={msg} />
                ))}
                {loading && <TypingIndicator />}
                {error && (
                    <div className="fade-in-up" style={{
                        display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 14px',
                        background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)',
                        borderRadius: '10px', marginBottom: '16px',
                    }}>
                        <AlertCircle size={15} color="var(--accent-rose)" />
                        <span style={{ fontSize: '0.85rem', color: 'var(--accent-rose)' }}>{error}</span>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div style={{
                padding: '16px 28px 20px',
                borderTop: '1px solid var(--border)',
                background: 'rgba(10,15,30,0.8)',
            }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
                    <textarea
                        ref={textareaRef}
                        className="input-field"
                        placeholder={PLACEHOLDER}
                        value={question}
                        onChange={e => setQuestion(e.target.value)}
                        onKeyDown={handleKeyDown}
                        rows={3}
                        style={{ flex: 1, minHeight: '72px', maxHeight: '180px' }}
                        disabled={loading}
                    />
                    <button
                        onClick={handleSend}
                        disabled={loading || !question.trim()}
                        className="btn-gradient"
                        style={{
                            width: '48px', height: '48px', borderRadius: '12px',
                            border: 'none', cursor: loading || !question.trim() ? 'not-allowed' : 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            opacity: loading || !question.trim() ? 0.6 : 1,
                            flexShrink: 0,
                        }}
                    >
                        {loading ? <Loader2 size={18} color="white" style={{ animation: 'spin 0.8s linear infinite' }} /> : <Send size={18} color="white" />}
                    </button>
                </div>
                <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    Press <kbd style={{ background: 'var(--bg-elevated)', padding: '1px 5px', borderRadius: '4px', fontSize: '0.68rem' }}>Enter</kbd> to send, <kbd style={{ background: 'var(--bg-elevated)', padding: '1px 5px', borderRadius: '4px', fontSize: '0.68rem' }}>Shift+Enter</kbd> for new line
                </p>
            </div>
        </div>
    );
}
