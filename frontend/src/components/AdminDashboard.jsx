import { useState, useEffect } from 'react';
import {
    BarChart3, MessageSquare, FileText, Zap, RefreshCw,
    Trash2, TrendingUp, Database, Clock, AlertCircle
} from 'lucide-react';
import { getAnalytics, getHistory, clearDocuments, deleteSession } from '../services/api';

function StatCard({ icon: Icon, label, value, sub, color }) {
    return (
        <div className="card" style={{
            padding: '20px',
            background: `linear-gradient(135deg, ${color}0a, var(--bg-card))`,
            borderColor: `${color}22`,
            flex: '1', minWidth: '180px',
        }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
                <div style={{
                    width: '38px', height: '38px', borderRadius: '10px',
                    background: `${color}18`, border: `1px solid ${color}30`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                    <Icon size={17} color={color} />
                </div>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
                {value}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-primary)', fontWeight: 600, marginTop: '4px' }}>
                {label}
            </div>
            {sub && (
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>{sub}</div>
            )}
        </div>
    );
}

export default function AdminDashboard() {
    const [analytics, setAnalytics] = useState(null);
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(false);

    const loadData = async () => {
        setLoading(true);
        try {
            const [a, h] = await Promise.all([getAnalytics(), getHistory()]);
            setAnalytics(a.data);
            setSessions(h.data.sessions || []);
        } catch {
            setAnalytics(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);

    const handleClearAll = async () => {
        if (!window.confirm('Delete ALL sessions and documents?')) return;
        await clearDocuments();
        for (const s of sessions) await deleteSession(s.session_id);
        loadData();
    };

    const avgConf = analytics?.avg_confidence
        ? `${(analytics.avg_confidence * 100).toFixed(1)}%`
        : '—';

    return (
        <div style={{ padding: '28px', maxWidth: '900px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
                <div>
                    <h2 className="gradient-text" style={{ margin: '0 0 4px', fontSize: '1.5rem', fontWeight: 800 }}>
                        Admin Dashboard
                    </h2>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                        System analytics, session logs, and performance monitoring
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={loadData} disabled={loading}
                        style={{
                            background: 'var(--bg-card)', border: '1px solid var(--border)',
                            borderRadius: '9px', padding: '8px 14px', cursor: 'pointer',
                            color: 'var(--text-secondary)', fontSize: '0.82rem', fontWeight: 500,
                            display: 'flex', alignItems: 'center', gap: '6px',
                        }}>
                        <RefreshCw size={13} style={loading ? { animation: 'spin 0.8s linear infinite' } : {}} />
                        Refresh
                    </button>
                    <button onClick={handleClearAll}
                        style={{
                            background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.2)',
                            borderRadius: '9px', padding: '8px 14px', cursor: 'pointer',
                            color: 'var(--accent-rose)', fontSize: '0.82rem', fontWeight: 500,
                            display: 'flex', alignItems: 'center', gap: '6px',
                        }}>
                        <Trash2 size={13} /> Clear All
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '28px' }}>
                <StatCard
                    icon={MessageSquare} label="Total Queries" value={analytics?.total_queries ?? 0}
                    sub="Since system start" color="var(--accent-cyan)"
                />
                <StatCard
                    icon={TrendingUp} label="Avg Confidence" value={avgConf}
                    sub="Across all answers" color="var(--accent-violet)"
                />
                <StatCard
                    icon={FileText} label="Documents" value={analytics?.documents_uploaded ?? 0}
                    sub="Files indexed" color="var(--accent-emerald)"
                />
                <StatCard
                    icon={Database} label="Passages" value={(analytics?.total_passages ?? 0).toLocaleString()}
                    sub="Indexed in FAISS" color="var(--accent-amber)"
                />
            </div>

            {/* Session Logs */}
            <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
                <div style={{
                    padding: '14px 20px', borderBottom: '1px solid var(--border)',
                    display: 'flex', alignItems: 'center', gap: '8px',
                }}>
                    <Zap size={15} color="var(--accent-cyan)" />
                    <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                        Query Logs ({sessions.length} sessions)
                    </span>
                </div>
                {sessions.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                        No sessions logged yet
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                            <thead>
                                <tr style={{ background: 'rgba(0,0,0,0.2)' }}>
                                    {['Session ID', 'Messages', 'Last Active', 'Actions'].map(h => (
                                        <th key={h} style={{
                                            padding: '10px 16px', textAlign: 'left',
                                            color: 'var(--text-muted)', fontWeight: 600,
                                            fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em'
                                        }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {sessions.map((s, i) => (
                                    <tr key={s.session_id} style={{
                                        borderTop: '1px solid var(--border)',
                                        background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)'
                                    }}>
                                        <td style={{ padding: '10px 16px' }}>
                                            <code className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-violet)' }}>
                                                {s.session_id.substring(0, 16)}...
                                            </code>
                                        </td>
                                        <td style={{ padding: '10px 16px', color: 'var(--text-primary)', fontWeight: 600 }}>
                                            {s.messages?.length || 0}
                                        </td>
                                        <td style={{ padding: '10px 16px', color: 'var(--text-muted)' }}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Clock size={11} />
                                                {new Date(s.updated_at || s.created_at).toLocaleString()}
                                            </span>
                                        </td>
                                        <td style={{ padding: '10px 16px' }}>
                                            <button
                                                onClick={async () => {
                                                    await deleteSession(s.session_id);
                                                    setSessions(prev => prev.filter(x => x.session_id !== s.session_id));
                                                }}
                                                style={{
                                                    background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.2)',
                                                    borderRadius: '6px', padding: '4px 8px', cursor: 'pointer',
                                                    color: 'var(--accent-rose)', fontSize: '0.72rem', fontWeight: 600,
                                                    display: 'inline-flex', alignItems: 'center', gap: '4px',
                                                }}
                                            >
                                                <Trash2 size={11} /> Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
