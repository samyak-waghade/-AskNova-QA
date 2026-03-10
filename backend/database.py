"""
Database — Chat history storage (MongoDB primary, SQLite fallback)
"""
import os
import json
import sqlite3
import uuid
from datetime import datetime
from typing import List, Dict, Optional

# Try MongoDB
_mongo_client = None
_mongo_db = None
_use_sqlite = False
SQLITE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dataset", "chat_history.db")


def _get_mongo():
    global _mongo_client, _mongo_db, _use_sqlite
    if _use_sqlite:
        return None
    if _mongo_db is None:
        try:
            from motor.motor_asyncio import AsyncIOMotorClient
            mongo_url = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
            _mongo_client = AsyncIOMotorClient(mongo_url, serverSelectionTimeoutMS=2000)
            db_name = os.getenv("DB_NAME", "asknova_qa")
            _mongo_db = _mongo_client[db_name]
        except Exception as e:
            print(f"[database] MongoDB unavailable: {e} — falling back to SQLite")
            _use_sqlite = True
            _init_sqlite()
    return _mongo_db


def _init_sqlite():
    os.makedirs(os.path.dirname(SQLITE_PATH), exist_ok=True)
    conn = sqlite3.connect(SQLITE_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            session_id TEXT PRIMARY KEY,
            data TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS analytics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            total_queries INTEGER DEFAULT 0,
            total_confidence REAL DEFAULT 0.0,
            docs_uploaded INTEGER DEFAULT 0
        )
    """)
    conn.execute("INSERT OR IGNORE INTO analytics (id, total_queries, total_confidence, docs_uploaded) VALUES (1, 0, 0.0, 0)")
    conn.commit()
    conn.close()
    print("[database] SQLite initialized.")


def _sqlite_conn():
    return sqlite3.connect(SQLITE_PATH)


# --- Session Management ---

async def save_message(session_id: str, question: str, answer: str, confidence: float, question_type: str):
    """Append a message to an existing or new session."""
    now = datetime.utcnow().isoformat()
    message = {
        "question": question,
        "answer": answer,
        "confidence": confidence,
        "question_type": question_type,
        "timestamp": now
    }

    db = _get_mongo()
    if db is not None:
        try:
            col = db["sessions"]
            existing = await col.find_one({"session_id": session_id})
            if existing:
                await col.update_one(
                    {"session_id": session_id},
                    {"$push": {"messages": message}, "$set": {"updated_at": now}}
                )
            else:
                await col.insert_one({
                    "session_id": session_id,
                    "messages": [message],
                    "created_at": now,
                    "updated_at": now
                })
            await _mongo_increment_analytics(confidence)
            return
        except Exception as e:
            print(f"[database] MongoDB write failed: {e}, switching to SQLite")
            _use_sqlite = True
            _init_sqlite()

    # SQLite fallback
    conn = _sqlite_conn()
    existing = conn.execute("SELECT data FROM sessions WHERE session_id=?", (session_id,)).fetchone()
    if existing:
        data = json.loads(existing[0])
        data["messages"].append(message)
        data["updated_at"] = now
        conn.execute("UPDATE sessions SET data=?, updated_at=? WHERE session_id=?",
                     (json.dumps(data), now, session_id))
    else:
        data = {"session_id": session_id, "messages": [message], "created_at": now, "updated_at": now}
        conn.execute("INSERT INTO sessions VALUES (?,?,?,?)",
                     (session_id, json.dumps(data), now, now))
    conn.execute("UPDATE analytics SET total_queries=total_queries+1, total_confidence=total_confidence+? WHERE id=1",
                 (confidence,))
    conn.commit()
    conn.close()


async def _mongo_increment_analytics(confidence: float):
    db = _get_mongo()
    if db:
        try:
            await db["analytics"].update_one(
                {"_id": "main"},
                {"$inc": {"total_queries": 1, "total_confidence": confidence}},
                upsert=True
            )
        except Exception:
            pass


async def get_all_sessions() -> List[Dict]:
    """Retrieve all chat sessions."""
    db = _get_mongo()
    if db is not None and not _use_sqlite:
        try:
            cursor = db["sessions"].find({}, {"_id": 0})
            return await cursor.to_list(length=1000)
        except Exception:
            pass

    conn = _sqlite_conn()
    rows = conn.execute("SELECT data FROM sessions ORDER BY updated_at DESC").fetchall()
    conn.close()
    return [json.loads(r[0]) for r in rows]


async def get_session(session_id: str) -> Optional[Dict]:
    """Get a single session by ID."""
    db = _get_mongo()
    if db is not None and not _use_sqlite:
        try:
            return await db["sessions"].find_one({"session_id": session_id}, {"_id": 0})
        except Exception:
            pass

    conn = _sqlite_conn()
    row = conn.execute("SELECT data FROM sessions WHERE session_id=?", (session_id,)).fetchone()
    conn.close()
    return json.loads(row[0]) if row else None


async def delete_session(session_id: str) -> bool:
    """Delete a session by ID."""
    db = _get_mongo()
    if db is not None and not _use_sqlite:
        try:
            result = await db["sessions"].delete_one({"session_id": session_id})
            return result.deleted_count > 0
        except Exception:
            pass

    conn = _sqlite_conn()
    conn.execute("DELETE FROM sessions WHERE session_id=?", (session_id,))
    conn.commit()
    conn.close()
    return True


async def get_analytics() -> Dict:
    """Get aggregate analytics data."""
    db = _get_mongo()
    if db is not None and not _use_sqlite:
        try:
            stats = await db["analytics"].find_one({"_id": "main"}) or {}
            total_queries = stats.get("total_queries", 0)
            total_conf = stats.get("total_confidence", 0.0)
            avg_conf = round(total_conf / total_queries, 4) if total_queries > 0 else 0.0
            return {"total_queries": total_queries, "avg_confidence": avg_conf}
        except Exception:
            pass

    conn = _sqlite_conn()
    row = conn.execute("SELECT total_queries, total_confidence FROM analytics WHERE id=1").fetchone()
    conn.close()
    if row:
        total_q, total_c = row
        avg_c = round(total_c / total_q, 4) if total_q > 0 else 0.0
        return {"total_queries": total_q, "avg_confidence": avg_c}
    return {"total_queries": 0, "avg_confidence": 0.0}


async def increment_doc_count():
    """Track document uploads."""
    db = _get_mongo()
    if db is not None and not _use_sqlite:
        try:
            await db["analytics"].update_one({"_id": "main"}, {"$inc": {"docs_uploaded": 1}}, upsert=True)
            return
        except Exception:
            pass

    conn = _sqlite_conn()
    conn.execute("UPDATE analytics SET docs_uploaded=docs_uploaded+1 WHERE id=1")
    conn.commit()
    conn.close()


# Initialize on import
_init_sqlite()
