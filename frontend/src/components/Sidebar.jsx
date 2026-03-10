import { NavLink } from 'react-router-dom';
import {
    MessageSquare, FileText, BarChart3, Settings,
    Zap, BookOpen, ChevronRight
} from 'lucide-react';

const NAV_ITEMS = [
    { to: '/', icon: MessageSquare, label: 'Chat', exact: true },
    { to: '/documents', icon: FileText, label: 'Documents' },
    { to: '/evaluation', icon: BarChart3, label: 'Evaluation' },
    { to: '/admin', icon: Settings, label: 'Admin' },
];

export default function Sidebar({ passageCount = 0 }) {
    return (
        <aside style={{
            width: '240px',
            minHeight: '100vh',
            background: 'linear-gradient(180deg, #0d1425 0%, #0a0f1e 100%)',
            borderRight: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            padding: '0',
            flexShrink: 0,
        }}>
            {/* Brand */}
            <div style={{
                padding: '24px 20px 20px',
                borderBottom: '1px solid var(--border)',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                        width: '36px', height: '36px',
                        background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
                        borderRadius: '10px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <Zap size={18} color="white" strokeWidth={2.5} />
                    </div>
                    <div>
                        <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)', lineHeight: 1.2 }}>
                            AskNova
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                            QA Platform
                        </div>
                    </div>
                </div>

                {/* Status indicator */}
                <div style={{
                    marginTop: '14px',
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '8px 12px',
                    background: 'rgba(16, 185, 129, 0.08)',
                    border: '1px solid rgba(16, 185, 129, 0.2)',
                    borderRadius: '8px',
                }}>
                    <div className="pulse-dot" />
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-emerald)', fontWeight: 500 }}>
                        AI Engine Online
                    </span>
                </div>
            </div>

            {/* Navigation */}
            <nav style={{ padding: '16px 12px', flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.12em', textTransform: 'uppercase', padding: '0 6px 8px' }}>
                    Navigation
                </div>
                {NAV_ITEMS.map(({ to, icon: Icon, label, exact }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={exact}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    >
                        <Icon size={16} strokeWidth={2} />
                        <span style={{ flex: 1 }}>{label}</span>
                        <ChevronRight size={12} style={{ opacity: 0.4 }} />
                    </NavLink>
                ))}
            </nav>

            {/* Index Stats */}
            <div style={{
                margin: '0 12px 16px',
                padding: '14px',
                background: 'rgba(34, 211, 238, 0.05)',
                border: '1px solid rgba(34, 211, 238, 0.12)',
                borderRadius: '10px',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                    <BookOpen size={13} color="var(--accent-cyan)" />
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent-cyan)' }}>Knowledge Base</span>
                </div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
                    {passageCount.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>passages indexed</div>
            </div>

            {/* Footer */}
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    AskNova QA v1.0 · Powered by{' '}
                    <span style={{ color: 'var(--accent-violet)' }}>HuggingFace</span>
                </div>
            </div>
        </aside>
    );
}
