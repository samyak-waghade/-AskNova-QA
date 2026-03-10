import { useEffect, useRef } from 'react';

const getColor = (value) => {
    if (value >= 0.8) return { bar: 'var(--accent-emerald)', glow: 'rgba(16,185,129,0.4)', label: 'High' };
    if (value >= 0.5) return { bar: 'var(--accent-amber)', glow: 'rgba(245,158,11,0.4)', label: 'Medium' };
    return { bar: 'var(--accent-rose)', glow: 'rgba(244,63,94,0.4)', label: 'Low' };
};

export default function ConfidenceBar({ value = 0, size = 'md' }) {
    const barRef = useRef(null);
    const pct = Math.min(Math.max(value * 100, 0), 100);
    const { bar, glow, label } = getColor(value);

    const height = size === 'sm' ? '5px' : '8px';

    useEffect(() => {
        if (barRef.current) {
            barRef.current.style.width = '0%';
            setTimeout(() => {
                if (barRef.current) barRef.current.style.width = `${pct}%`;
            }, 50);
        }
    }, [value, pct]);

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Confidence
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span className="badge" style={{
                        background: `${bar}1a`,
                        color: bar,
                        border: `1px solid ${bar}30`,
                        fontSize: '0.68rem', padding: '2px 7px'
                    }}>
                        {label}
                    </span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: bar }}>
                        {(pct).toFixed(1)}%
                    </span>
                </div>
            </div>
            <div style={{
                width: '100%', height, background: 'rgba(255,255,255,0.05)',
                borderRadius: '99px', overflow: 'hidden',
            }}>
                <div
                    ref={barRef}
                    style={{
                        height: '100%',
                        background: `linear-gradient(90deg, ${bar}, ${bar}cc)`,
                        borderRadius: '99px',
                        boxShadow: `0 0 8px ${glow}`,
                        transition: 'width 0.7s cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                />
            </div>
        </div>
    );
}
