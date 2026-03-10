import { useState, useRef, useCallback } from 'react';
import { Upload, FileText, Loader2, CheckCircle, XCircle, Trash2, BookOpen, AlertCircle } from 'lucide-react';
import { uploadDocument, getDocuments, clearDocuments } from '../services/api';

export default function DocumentUpload({ onUploadSuccess }) {
    const [dragging, setDragging] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [uploadResult, setUploadResult] = useState(null);
    const [error, setError] = useState(null);
    const [documents, setDocuments] = useState([]);
    const [loadingDocs, setLoadingDocs] = useState(false);
    const fileInputRef = useRef(null);

    const fetchDocuments = useCallback(async () => {
        setLoadingDocs(true);
        try {
            const res = await getDocuments();
            setDocuments(res.data.documents || []);
        } catch {
            setDocuments([]);
        } finally {
            setLoadingDocs(false);
        }
    }, []);

    useState(() => { fetchDocuments(); }, []);

    const handleFile = async (file) => {
        if (!file) return;
        const allowed = ['.pdf', '.txt', '.md'];
        const ext = '.' + file.name.split('.').pop().toLowerCase();
        if (!allowed.includes(ext)) {
            setError(`Unsupported file type: ${ext}. Please upload PDF or TXT.`);
            return;
        }

        setUploading(true);
        setError(null);
        setUploadResult(null);
        setProgress(0);

        try {
            const res = await uploadDocument(file, setProgress);
            setUploadResult(res.data);
            if (onUploadSuccess) onUploadSuccess(res.data.total_passages);
            fetchDocuments();
        } catch (err) {
            setError(err.response?.data?.detail || err.message || 'Upload failed');
        } finally {
            setUploading(false);
            setProgress(0);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        handleFile(file);
    };

    const handleClear = async () => {
        if (!window.confirm('Clear all documents and the FAISS index?')) return;
        await clearDocuments();
        setDocuments([]);
        setUploadResult(null);
        if (onUploadSuccess) onUploadSuccess(0);
    };

    return (
        <div style={{ padding: '28px', maxWidth: '700px', margin: '0 auto' }}>
            <div style={{ marginBottom: '28px' }}>
                <h2 className="gradient-text" style={{ margin: '0 0 6px', fontSize: '1.5rem', fontWeight: 800 }}>
                    Document Upload
                </h2>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    Upload PDF or TXT files to build your knowledge base for QA
                </p>
            </div>

            {/* Drop Zone */}
            <div
                className={`drop-zone ${dragging ? 'dragging' : ''}`}
                style={{ padding: '48px 24px', textAlign: 'center', marginBottom: '24px' }}
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md"
                    style={{ display: 'none' }}
                    onChange={e => handleFile(e.target.files[0])}
                />
                <div style={{
                    width: '56px', height: '56px',
                    background: dragging
                        ? 'rgba(34,211,238,0.15)'
                        : 'rgba(255,255,255,0.04)',
                    borderRadius: '50%', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', margin: '0 auto 16px',
                    transition: 'background 0.2s',
                }}>
                    <Upload size={22} color={dragging ? 'var(--accent-cyan)' : 'var(--text-muted)'} />
                </div>
                <p style={{ margin: '0 0 6px', fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                    {dragging ? 'Drop to upload!' : 'Drop your file here, or click to browse'}
                </p>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Supported: PDF, TXT, Markdown
                </p>
            </div>

            {/* Upload Progress */}
            {uploading && (
                <div className="card fade-in-up" style={{ padding: '16px', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                        <Loader2 size={16} color="var(--accent-cyan)" style={{ animation: 'spin 0.8s linear infinite' }} />
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Processing document...</span>
                        <span style={{ marginLeft: 'auto', fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>{progress}%</span>
                    </div>
                    <div style={{ height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '99px', overflow: 'hidden' }}>
                        <div style={{
                            height: '100%', borderRadius: '99px',
                            background: 'linear-gradient(90deg, #06b6d4, #8b5cf6)',
                            width: `${progress || 30}%`,
                            transition: 'width 0.3s ease',
                        }} />
                    </div>
                </div>
            )}

            {/* Success */}
            {uploadResult && !uploading && (
                <div className="fade-in-up" style={{
                    padding: '14px 16px', borderRadius: '10px',
                    background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)',
                    display: 'flex', gap: '10px', marginBottom: '16px',
                }}>
                    <CheckCircle size={18} color="var(--accent-emerald)" style={{ flexShrink: 0, marginTop: '1px' }} />
                    <div>
                        <p style={{ margin: '0 0 2px', fontWeight: 600, fontSize: '0.875rem', color: 'var(--accent-emerald)' }}>
                            Document indexed successfully!
                        </p>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            <strong style={{ color: 'var(--text-secondary)' }}>{uploadResult.filename}</strong> — {uploadResult.passages_indexed} passages indexed · {uploadResult.total_passages} total
                        </p>
                    </div>
                </div>
            )}

            {/* Error */}
            {error && (
                <div className="fade-in-up" style={{
                    padding: '12px 14px', borderRadius: '10px',
                    background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.25)',
                    display: 'flex', gap: '10px', marginBottom: '16px',
                }}>
                    <AlertCircle size={16} color="var(--accent-rose)" style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: '0.85rem', color: 'var(--accent-rose)' }}>{error}</span>
                </div>
            )}

            {/* Documents List */}
            <div className="card" style={{ padding: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <BookOpen size={15} color="var(--accent-cyan)" />
                        <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                            Indexed Documents ({documents.length})
                        </span>
                    </div>
                    {documents.length > 0 && (
                        <button
                            onClick={handleClear}
                            style={{
                                background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.2)',
                                borderRadius: '7px', padding: '5px 10px', cursor: 'pointer', color: 'var(--accent-rose)',
                                fontSize: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px'
                            }}
                        >
                            <Trash2 size={12} /> Clear All
                        </button>
                    )}
                </div>
                {loadingDocs ? (
                    <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        Loading...
                    </div>
                ) : documents.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '28px 20px' }}>
                        <FileText size={24} color="var(--text-muted)" style={{ margin: '0 auto 8px', display: 'block' }} />
                        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>No documents uploaded yet</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {documents.map((doc, i) => (
                            <div key={i} style={{
                                display: 'flex', alignItems: 'center', gap: '12px',
                                padding: '10px 12px', background: 'var(--bg-secondary)',
                                borderRadius: '8px', border: '1px solid var(--border)',
                            }}>
                                <FileText size={14} color="var(--accent-cyan)" />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {doc.filename}
                                    </div>
                                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                        {doc.passage_count} passages · {new Date(doc.upload_time).toLocaleString()}
                                    </div>
                                </div>
                                <span className="badge badge-emerald">{doc.passage_count}p</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
