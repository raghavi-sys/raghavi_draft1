# database.py - SQLite Database helpers for SCE Fresher Hub Mentorship System

import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "sce_mentorship.db")

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 1. Users Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('junior', 'senior')),
        dept TEXT NOT NULL,
        domain TEXT,
        verified INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    
    # 2. Questions Table (Anonymous Junior-to-Senior Q&A)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        junior_id INTEGER NOT NULL,
        senior_id INTEGER NOT NULL,
        text TEXT NOT NULL,
        reply TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        replied_at TIMESTAMP,
        FOREIGN KEY (junior_id) REFERENCES users (id),
        FOREIGN KEY (senior_id) REFERENCES users (id)
    )
    """)
    
    # 3. Messages Table (Real-time Follow-up Chat Room)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question_id INTEGER NOT NULL,
        sender_id INTEGER NOT NULL,
        text TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (question_id) REFERENCES questions (id),
        FOREIGN KEY (sender_id) REFERENCES users (id)
    )
    """)
    
    # 4. Notifications Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        text TEXT NOT NULL,
        is_read INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )
    """)
    
    conn.commit()
    conn.close()
    print("Database initialized successfully.")

# --- User Management ---

def create_user(email, password_hash, name, role, dept, domain=None, verified=0):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO users (email, password_hash, name, role, dept, domain, verified) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (email.lower().strip(), password_hash, name.strip(), role, dept, domain, verified)
        )
        conn.commit()
        user_id = cursor.lastrowid
        return user_id
    except sqlite3.IntegrityError:
        return None
    finally:
        conn.close()

def get_user_by_email(email):
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM users WHERE email = ?", (email.lower().strip(),)).fetchone()
    conn.close()
    return dict(row) if row else None

def get_user_by_id(user_id):
    conn = get_db_connection()
    row = conn.execute("SELECT id, email, name, role, dept, domain, verified, created_at FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.close()
    return dict(row) if row else None

def get_seniors():
    conn = get_db_connection()
    rows = conn.execute("SELECT id, name, dept, domain, verified FROM users WHERE role = 'senior'").fetchall()
    conn.close()
    return [dict(r) for r in rows]

# --- Q&A Board ---

def create_question(junior_id, senior_id, text):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO questions (junior_id, senior_id, text) VALUES (?, ?, ?)",
        (junior_id, senior_id, text)
    )
    conn.commit()
    qid = cursor.lastrowid
    conn.close()
    return qid

def get_junior_inbox(junior_id):
    conn = get_db_connection()
    # Pull questions, include senior's details
    rows = conn.execute("""
        SELECT q.id, q.text, q.reply, q.created_at, q.replied_at, q.senior_id, u.name as senior_name, u.dept as senior_dept
        FROM questions q
        JOIN users u ON q.senior_id = u.id
        WHERE q.junior_id = ?
        ORDER BY q.created_at DESC
    """, (junior_id,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_senior_dashboard(senior_id):
    conn = get_db_connection()
    # Pull questions. NOTE: We do NOT pull junior_id or junior details to preserve anonymity!
    rows = conn.execute("""
        SELECT id, text, reply, created_at, replied_at
        FROM questions
        WHERE senior_id = ?
        ORDER BY created_at DESC
    """, (senior_id,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def reply_to_question(question_id, reply_text):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "UPDATE questions SET reply = ?, replied_at = CURRENT_TIMESTAMP WHERE id = ?",
        (reply_text, question_id)
    )
    conn.commit()
    success = cursor.rowcount > 0
    conn.close()
    return success

def get_question(question_id):
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM questions WHERE id = ?", (question_id,)).fetchone()
    conn.close()
    return dict(row) if row else None

# --- Real-time Chat ---

def create_message(question_id, sender_id, text):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO messages (question_id, sender_id, text) VALUES (?, ?, ?)",
        (question_id, sender_id, text)
    )
    conn.commit()
    mid = cursor.lastrowid
    conn.close()
    return mid

def get_chat_messages(question_id, user_role, junior_id=None):
    """
    Get messages for a question chat room.
    If role is senior, we map sender names so junior's real identity is hidden.
    """
    conn = get_db_connection()
    rows = conn.execute("""
        SELECT m.id, m.question_id, m.sender_id, m.text, m.created_at, u.name as sender_name, u.role as sender_role
        FROM messages m
        JOIN users u ON m.sender_id = u.id
        WHERE m.question_id = ?
        ORDER BY m.created_at ASC
    """, (question_id,)).fetchall()
    conn.close()
    
    result = []
    for r in rows:
        d = dict(r)
        # Protect Junior Anonymity in chat window
        if d['sender_role'] == 'junior':
            d['sender_name'] = "Anonymous Junior"
            
        result.append(d)
    return result

# --- Notifications ---

def create_notification(user_id, text):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO notifications (user_id, text) VALUES (?, ?)",
        (user_id, text)
    )
    conn.commit()
    nid = cursor.lastrowid
    conn.close()
    return nid

def get_unread_notifications(user_id):
    conn = get_db_connection()
    rows = conn.execute(
        "SELECT id, text, is_read, created_at FROM notifications WHERE user_id = ? AND is_read = 0 ORDER BY id DESC",
        (user_id,)
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def mark_notifications_as_read(user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ?", (user_id,))
    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_db()
