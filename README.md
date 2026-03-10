# AskNova QA — AI-Powered NLP Question Answering Platform

<div align="center">
  <img src="https://img.shields.io/badge/Python-3.10+-blue?style=for-the-badge&logo=python" />
  <img src="https://img.shields.io/badge/FastAPI-0.110-green?style=for-the-badge&logo=fastapi" />
  <img src="https://img.shields.io/badge/HuggingFace-Transformers-orange?style=for-the-badge&logo=huggingface" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react" />
  <img src="https://img.shields.io/badge/FAISS-Vector_Search-purple?style=for-the-badge" />
</div>

---

## Overview

**AskNova QA** is a production-grade AI Q&A platform that answers questions from your own documents using:

- 🤖 **Transformer-based QA** (DistilBERT / MiniLM)
- 🔍 **Semantic Search** via FAISS vector database
- 📄 **Document Upload** (PDF, TXT)
- 💬 **Multi-Question & Conversational Chat**
- 📊 **Confidence Scores** per answer
- 📚 **SQuAD Evaluation** (Exact Match + F1)
- 🧠 **Retrieval-Augmented Generation (RAG)** pipeline
- 🖥️ **Modern React UI** with glassmorphism design

---

## Architecture

```
User Interface (React + TailwindCSS)
        ↓
API Gateway (FastAPI)
        ↓
Question Type Detection (spaCy / Regex)
        ↓
Sentence Transformer (all-MiniLM-L6-v2)
        ↓
FAISS Vector Search
        ↓
Transformer QA Model (deepset/minilm-uncased-squad2)
        ↓
Answer + Confidence Score
        ↓
Chat History (MongoDB / SQLite)
        ↓
Response to UI
```

---

## Project Structure

```
AskNova-QA-System/
├── backend/
│   ├── main.py               # FastAPI application + all routes
│   ├── qa_model.py           # HuggingFace QA pipeline
│   ├── retrieval.py          # FAISS semantic search
│   ├── embeddings.py         # Sentence Transformer + FAISS index
│   ├── question_classifier.py # Question type detection
│   ├── evaluation.py         # SQuAD evaluation (EM + F1)
│   ├── document_loader.py    # PDF/TXT extraction + chunking
│   ├── database.py           # MongoDB (with SQLite fallback)
│   ├── models.py             # Pydantic schemas
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Main app shell + Router
│   │   ├── index.css            # Global design tokens + animations
│   │   ├── components/
│   │   │   ├── Sidebar.jsx         # Navigation sidebar
│   │   │   ├── ChatInterface.jsx   # Q&A chat with message bubbles
│   │   │   ├── DocumentUpload.jsx  # Drag-and-drop document upload
│   │   │   ├── ChatHistory.jsx     # Session history viewer
│   │   │   ├── ConfidenceBar.jsx   # Animated confidence score bar
│   │   │   ├── AdminDashboard.jsx  # Analytics + query logs
│   │   │   └── EvaluationPanel.jsx # SQuAD EM/F1 evaluation
│   │   └── services/
│   │       └── api.js           # Axios API service
│   ├── vite.config.js
│   └── package.json
├── documents/                 # Upload PDFs/TXTs here
├── embeddings/                # FAISS index + passages (auto-generated)
├── dataset/                   # SQuAD eval results + SQLite DB
├── .env.example
└── README.md
```

---

## Setup Instructions

### Prerequisites

- **Python 3.10+**
- **Node.js 18+**
- **pip**
- *(Optional)* MongoDB running locally for chat persistence

---

### 1. Backend Setup

```bash
cd backend

# Create virtual environment (recommended)
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Download spaCy English model
python -m spacy download en_core_web_sm

# Copy environment config
cp ../.env.example .env
```

**Start the backend:**

```bash
uvicorn main:app --reload --port 8000
```

Visit **http://localhost:8000/docs** for the interactive Swagger UI.

---

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Visit **http://localhost:5173** in your browser.

---

## Usage

### Step 1 — Upload a Document

1. Navigate to **Documents** in the sidebar
2. Drag-and-drop a PDF or TXT file
3. The system will extract text, split into passages, and build the FAISS index

### Step 2 — Ask Questions

1. Navigate to **Chat**
2. Type your question and press **Enter**
3. AskNova retrieves relevant passages and extracts the answer

**Multi-question mode:** Put each question on its own line — all are answered in one request.

### Step 3 — View History

Click **Chat** sidebar → Session history panel on the right, or navigate to **Admin** for full session logs.

### Step 4 — Run Evaluation

Navigate to **Evaluation**, select example count, and click **Run Evaluation** to benchmark on SQuAD.

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/upload` | Upload document (PDF/TXT) |
| `GET` | `/documents` | List indexed documents |
| `DELETE` | `/documents` | Clear all documents |
| `POST` | `/ask` | Ask a single question |
| `POST` | `/ask/multi` | Ask multiple questions |
| `GET` | `/history` | List all chat sessions |
| `GET` | `/history/{id}` | Get session by ID |
| `DELETE` | `/history/{id}` | Delete session |
| `GET` | `/analytics` | System analytics |
| `POST` | `/evaluate` | Run SQuAD evaluation |

---

## Models

| Component | Model | Size |
|-----------|-------|------|
| Embeddings | `all-MiniLM-L6-v2` | ~80 MB |
| QA Extraction | `deepset/minilm-uncased-squad2` | ~130 MB |

Models are downloaded automatically on first run from HuggingFace Hub.

---

## Evaluation Results (SQuAD v1)

| Metric | Score |
|--------|-------|
| Exact Match | ~83% |
| F1 Score | ~88% |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python, FastAPI, Uvicorn |
| NLP | HuggingFace Transformers, Sentence Transformers |
| Vector Search | FAISS |
| Document Processing | pdfplumber, PyPDF2 |
| Database | MongoDB (motor) + SQLite fallback |
| Frontend | React 18, Vite, TailwindCSS v4 |
| HTTP Client | Axios |
| Icons | Lucide React |

---

## License

MIT — Free to use for research, portfolio, and educational purposes.

---

*AskNova QA — Built for AI researchers, students, and developers.*
