import { useState, useEffect } from 'react';
import { BarChart3, Loader2, Sparkles, AlertTriangle, RefreshCw, BookOpen } from 'lucide-react';
import { runEvaluation } from '../services/api';

function CircleGauge({ value, label, color }) {
    const radius = 52;
    const circ = 2 * Math.PI * radius;
    const filled = (value / 100) * circ;

    return (
        <div style={{ textAlign: 'center', padding: '24px' }}>
            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="130" height="130" viewBox="0 0 130 130">
                    <circle cx="65" cy="65" r={radius}
                        fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="10" />
                    <circle cx="65" cy="65" r={radius}
                        fill="none" stroke={color} strokeWidth="10"
                        strokeDasharray={`${filled} ${circ}`}
                        strokeLinecap="round"
                        style={{ transform: 'rotate(-90deg)', transformOrigin: '65px 65px', transition: 'stroke-dasharray 1s cubic-bezier(0.4,0,0.2,1)' }}
                    />
                </svg>
                <div style={{ position: 'absolute', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: color, lineHeight: 1 }}>
                        {value.toFixed(1)}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>
                        %
                    </div>
                </div>
            </div>
            <div style={{ marginTop: '12px', fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                {label}
            </div>
        </div>
    );
}

export default function EvaluationPanel() {
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [numExamples, setNumExamples] = useState(100);

    const handleEvaluate = async () => {
        setLoading(true);
        setError(null);
        setResult(null);
        try {
            const res = await runEvaluation(numExamples);
            setResult(res.data);
        } catch (err) {
            setError(err.response?.data?.detail || err.message || 'Evaluation failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ padding: '28px', maxWidth: '700px', margin: '0 auto' }}>
            <div style={{ marginBottom: '28px' }}>
                <h2 className="gradient-text" style={{ margin: '0 0 6px', fontSize: '1.5rem', fontWeight: 800 }}>
                    Model Evaluation
                </h2>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    Evaluate QA model performance on the SQuAD benchmark dataset
                </p>
            </div>

            {/* Info Card */}
            <div className="card" style={{ padding: '18px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <BookOpen size={16} color="var(--accent-cyan)" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                        <p style={{ margin: '0 0 6px', fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                            About SQuAD Evaluation
                        </p>
                        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                            The Stanford Question Answering Dataset (SQuAD) is a standard benchmark for QA models.
                            We compute <strong style={{ color: 'var(--text-secondary)' }}>Exact Match (EM)</strong> and{' '}
                            <strong style={{ color: 'var(--text-secondary)' }}>F1 Score</strong> on the validation set.
                            This downloads the dataset on first run (~30 MB).
                        </p>
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="card" style={{ padding: '20px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: '180px' }}>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                            Number of Examples
                        </label>
                        <select
                            value={numExamples}
                            onChange={e => setNumExamples(Number(e.target.value))}
                            style={{
                                background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                                borderRadius: '8px', color: 'var(--text-primary)', padding: '8px 12px',
                                fontSize: '0.875rem', width: '100%', outline: 'none',
                            }}
                        >
                            <option value={50}>50 examples (Fast)</option>
                            <option value={100}>100 examples (Recommended)</option>
                            <option value={200}>200 examples (Accurate)</option>
                        </select>
                    </div>
                    <button
                        onClick={handleEvaluate}
                        disabled={loading}
                        className="btn-gradient"
                        style={{
                            padding: '10px 24px', borderRadius: '10px', border: 'none',
                            cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1,
                            fontWeight: 700, fontSize: '0.9rem', color: 'white',
                            display: 'flex', alignItems: 'center', gap: '8px', alignSelf: 'flex-end',
                        }}
                    >
                        {loading
                            ? <><Loader2 size={16} style={{ animation: 'spin 0.8s linear infinite' }} /> Evaluating...</>
                            : <><Sparkles size={16} /> Run Evaluation</>
                        }
                    </button>
                </div>
            </div>

            {/* Loading */}
            {loading && (
                <div className="card fade-in-up" style={{ padding: '32px', textAlign: 'center' }}>
                    <Loader2 size={32} color="var(--accent-cyan)" style={{ animation: 'spin 0.8s linear infinite', margin: '0 auto 14px', display: 'block' }} />
                    <p style={{ margin: '0 0 4px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        Running evaluation on SQuAD...
                    </p>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        This may take several minutes. Inference is running on {numExamples} examples.
                    </p>
                </div>
            )}

            {/* Error */}
            {error && (
                <div className="fade-in-up" style={{
                    padding: '14px 16px', borderRadius: '10px',
                    background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.25)',
                    display: 'flex', gap: '10px', marginBottom: '16px',
                }}>
                    <AlertTriangle size={16} color="var(--accent-rose)" />
                    <span style={{ fontSize: '0.875rem', color: 'var(--accent-rose)' }}>{error}</span>
                </div>
            )}

            {/* Results */}
            {result && (
                <div className="card fade-in-up" style={{ padding: '0', overflow: 'hidden' }}>
                    <div style={{
                        padding: '14px 20px', borderBottom: '1px solid var(--border)',
                        background: 'linear-gradient(90deg, rgba(34,211,238,0.06), rgba(167,139,250,0.06))',
                        display: 'flex', alignItems: 'center', gap: '8px',
                    }}>
                        <BarChart3 size={15} color="var(--accent-cyan)" />
                        <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                            Evaluation Results
                        </span>
                        {result.cached && <span className="badge badge-amber">Cached</span>}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <CircleGauge value={result.exact_match || 0} label="Exact Match" color="var(--accent-cyan)" />
                        <div style={{ width: '1px', background: 'var(--border)', margin: '20px 0' }} />
                        <CircleGauge value={result.f1_score || 0} label="F1 Score" color="var(--accent-violet)" />
                    </div>
                    <div style={{
                        padding: '14px 20px', borderTop: '1px solid var(--border)',
                        background: 'rgba(0,0,0,0.2)',
                        display: 'flex', gap: '16px', flexWrap: 'wrap',
                    }}>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            Model: <span style={{ color: 'var(--text-secondary)', fontFamily: 'monospace' }}>{result.model_name}</span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            Examples evaluated: <span style={{ color: 'var(--text-secondary)' }}>{result.total_examples}</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
