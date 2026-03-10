import { useState, useEffect } from 'react';
import { MessageSquare, ChevronDown, ChevronRight, Clock, Trash2, RefreshCw } from 'lucide-react';
import { getHistory, deleteSession } from '../services/api';
import ConfidenceBar from './ConfidenceBar';

export default function ChatHistory() {
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [expanded, setExpanded] = useState({});

    const load = async () => {
        setLoading(true);
        try {
            const res = await getHistory();
            setSessions(res.data.sessions || []);
        } catch {
            setSessions([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const toggleExpand = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

    const handleDelete = async (sessionId) => {
        if (!window.confirm('Delete this session?')) return;
        await deleteSession(sessionId);
        setSessions(prev => prev.filter(s => s.session_id !== sessionId));
    };

    return (
        <div style={{ padding: '28px', maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <div>
                    <h2 className="gradient-text" style={{ margin: '0 0 4px', fontSize: '1.5rem', fontWeight: 800 }}>
                        Chat History
                    </h2>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                        {sessions.length} conversation session{sessions.length !== 1 ? 's' : ''}
                    </p>
                </div>
                <button
                    onClick={load}
                    disabled={loading}
                    style={{
                        background: 'var(--bg-card)', border: '1px solid var(--border)',
                        borderRadius: '9px', padding: '8px 14px', cursor: 'pointer',
                        color: 'var(--text-secondary)', fontSize: '0.82rem', fontWeight: 500,
                        display: 'flex', alignItems: 'center', gap: '6px',
                    }}
                >
                    <RefreshCw size={13} style={loading ? { animation: 'spin 0.8s linear infinite' } : {}} />
                    Refresh
                </button>
            </div>

            {loading && (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    Loading sessions...
                </div>
            )}

            {!loading && sessions.length === 0 && (
                <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                    <MessageSquare size={32} color="var(--text-muted)" style={{ margin: '0 auto 12px', display: 'block' }} />
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>No chat sessions yet</p>
                    <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>Start asking questions and your history will appear here</p>
                </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {sessions.map(session => (
                    <div key={session.session_id} className="card">
                        {/* Session Header */}
                        <div
                            onClick={() => toggleExpand(session.session_id)}
                            style={{
                                padding: '14px 16px', cursor: 'pointer',
                                display: 'flex', alignItems: 'center', gap: '12px',
                            }}
                        >
                            <div style={{
                                width: '34px', height: '34px', borderRadius: '50%',
                                background: 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(139,92,246,0.2))',
                                border: '1px solid rgba(34,211,238,0.2)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                            }}>
                                <MessageSquare size={15} color="var(--accent-cyan)" />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)', marginBottom: '2px' }}>
                                    Session <code className="mono" style={{ fontSize: '0.78rem', color: 'var(--accent-violet)' }}>
                                        {session.session_id.substring(0, 12)}...
                                    </code>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Clock size={11} color="var(--text-muted)" />
                                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                        {new Date(session.updated_at || session.created_at).toLocaleString()}
                                    </span>
                                    <span className="badge badge-cyan">{session.messages?.length || 0} messages</span>
                                </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <button
                                    onClick={e => { e.stopPropagation(); handleDelete(session.session_id); }}
                                    style={{
                                        background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.2)',
                                        borderRadius: '7px', padding: '5px 8px', cursor: 'pointer',
                                        color: 'var(--accent-rose)', display: 'flex', alignItems: 'center',
                                    }}
                                >
                                    <Trash2 size={12} />
                                </button>
                                {expanded[session.session_id]
                                    ? <ChevronDown size={16} color="var(--text-muted)" />
                                    : <ChevronRight size={16} color="var(--text-muted)" />
                                }
                            </div>
                        </div>

                        {/* Expanded Messages */}
                        {expanded[session.session_id] && (
                            <div style={{ borderTop: '1px solid var(--border)', padding: '16px' }}>
                                {(session.messages || []).map((msg, i) => (
                                    <div key={i} style={{
                                        padding: '12px', marginBottom: '10px',
                                        background: 'var(--bg-secondary)', borderRadius: '8px',
                                        border: '1px solid var(--border)',
                                    }}>
                                        <p style={{ margin: '0 0 6px', fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                                            Q: <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>{msg.question}</span>
                                        </p>
                                        <p style={{ margin: '0 0 10px', fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                                            A: {msg.answer}
                                        </p>
                                        {msg.confidence !== undefined && (
                                            <ConfidenceBar value={msg.confidence} size="sm" />
                                        )}
                                        <div style={{ marginTop: '6px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                            {msg.question_type} · {new Date(msg.timestamp).toLocaleTimeString()}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
