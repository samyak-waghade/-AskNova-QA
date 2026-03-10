import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import DocumentUpload from './components/DocumentUpload';
import ChatHistory from './components/ChatHistory';
import AdminDashboard from './components/AdminDashboard';
import EvaluationPanel from './components/EvaluationPanel';
import { checkHealth } from './services/api';

export default function App() {
  const [sessionId, setSessionId] = useState(null);
  const [passageCount, setPassageCount] = useState(0);
  const [backendOnline, setBackendOnline] = useState(null);

  // Check backend health on load
  useEffect(() => {
    checkHealth()
      .then(res => {
        setBackendOnline(true);
        setPassageCount(res.data.passage_count || 0);
      })
      .catch(() => setBackendOnline(false));
  }, []);

  const handleUploadSuccess = (totalPassages) => {
    setPassageCount(totalPassages);
  };

  return (
    <BrowserRouter>
      <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
        <Sidebar passageCount={passageCount} />

        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Backend offline banner */}
          {backendOnline === false && (
            <div style={{
              textAlign: 'center', padding: '10px',
              background: 'rgba(244,63,94,0.12)', border: 'none',
              borderBottom: '1px solid rgba(244,63,94,0.3)',
              fontSize: '0.82rem', color: 'var(--accent-rose)', fontWeight: 500,
            }}>
              ⚠ Backend is offline. Please start the FastAPI server: <code className="mono">cd backend && uvicorn main:app --reload</code>
            </div>
          )}

          <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
            <Routes>
              <Route path="/" element={
                <div style={{ display: 'flex', height: '100%', flex: 1 }}>
                  {/* Chat panel */}
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border)' }}>
                    <ChatInterface
                      sessionId={sessionId}
                      setSessionId={setSessionId}
                      passageCount={passageCount}
                    />
                  </div>
                  {/* History sidebar */}
                  <div style={{ width: '320px', overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ padding: '20px 20px 0', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                        Recent Sessions
                      </span>
                    </div>
                    <div style={{ flex: 1, overflow: 'auto' }}>
                      <ChatHistory compact />
                    </div>
                  </div>
                </div>
              } />
              <Route path="/documents" element={
                <DocumentUpload onUploadSuccess={handleUploadSuccess} />
              } />
              <Route path="/evaluation" element={<EvaluationPanel />} />
              <Route path="/admin" element={<AdminDashboard />} />
            </Routes>
          </div>
        </main>
      </div>
    </BrowserRouter>
  );
}
