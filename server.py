# server.py - Flask & Socket.IO server for Anonymous Senior-Junior Mentorship System

import os
import jwt
import datetime
from functools import wraps
from flask import Flask, request, jsonify, Response, send_from_directory
from flask_cors import CORS
from flask_socketio import SocketIO, emit, join_room, leave_room
from werkzeug.security import generate_password_hash, check_password_hash

import database as db
import chat_ai

# Initialize Flask and Socket.IO
app = Flask(__name__, static_folder=".")
CORS(app)

# JWT Secret Key (Default for dev, env key for prod)
JWT_SECRET = os.environ.get("JWT_SECRET", "super-secret-neon-key-1337")
app.config['SECRET_KEY'] = JWT_SECRET

# Initialize Socket.IO with CORS support
socketio = SocketIO(app, cors_allowed_origins="*")

# In-memory mapping of user_id to socket session IDs for real-time notification routing
active_user_sockets = {}

# Make sure database is initialized on startup
db.init_db()

# --- JWT Auth Decorator ---

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        # Check Authorization header
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith("Bearer "):
                token = auth_header.split(" ")[1]
        
        if not token:
            return jsonify({"error": "Token is missing!"}), 401
        
        try:
            data = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
            current_user = db.get_user_by_id(data["user_id"])
            if not current_user:
                return jsonify({"error": "User not found!"}), 401
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token has expired!"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Token is invalid!"}), 401
            
        return f(current_user, *args, **kwargs)
    return decorated

# --- Static File Serving ---

@app.route("/")
def serve_index():
    return send_from_directory(".", "index.html")

@app.route("/<path:path>")
def serve_static(path):
    return send_from_directory(".", path)

# --- Authentication APIs ---

@app.route("/api/auth/signup", methods=["POST"])
def signup():
    data = request.get_json() or {}
    email = data.get("email", "").strip()
    password = data.get("password", "")
    name = data.get("name", "").strip()
    role = data.get("role", "") # 'junior' or 'senior'
    dept = data.get("dept", "").strip()
    domain = data.get("domain", "").strip() or None # Senior expertise area

    if not email or not password or not name or not role or not dept:
        return jsonify({"error": "Missing required fields"}), 400

    if role not in ["junior", "senior"]:
        return jsonify({"error": "Invalid role specified"}), 400

    # Verification status check
    # Easy config flag: change `REQUIRE_VERIFICATION_ONLY = True` to block non-college emails
    REQUIRE_VERIFICATION_ONLY = False 
    
    is_college_domain = email.lower().endswith("@saranathan.ac.in")
    
    if REQUIRE_VERIFICATION_ONLY and not is_college_domain:
        return jsonify({"error": "Only @saranathan.ac.in emails are allowed in production mode."}), 403
        
    verified = 1 if is_college_domain else 0
    password_hash = generate_password_hash(password)

    user_id = db.create_user(email, password_hash, name, role, dept, domain, verified)
    if not user_id:
        return jsonify({"error": "Email address already registered"}), 400

    token = jwt.encode({
        "user_id": user_id,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(days=7)
    }, JWT_SECRET, algorithm="HS256")

    user_data = db.get_user_by_id(user_id)
    return jsonify({
        "message": "User registered successfully",
        "token": token,
        "user": user_data
    }), 201

@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = data.get("email", "").strip()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"error": "Missing email or password"}), 400

    user = db.get_user_by_email(email)
    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid email or password"}), 401

    token = jwt.encode({
        "user_id": user["id"],
        "exp": datetime.datetime.utcnow() + datetime.timedelta(days=7)
    }, JWT_SECRET, algorithm="HS256")

    # Strip password hash before returning
    user_profile = {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
        "dept": user["dept"],
        "domain": user["domain"],
        "verified": user["verified"]
    }

    return jsonify({
        "message": "Login successful",
        "token": token,
        "user": user_profile
    }), 200

@app.route("/api/auth/me", methods=["GET"])
@token_required
def get_me(current_user):
    return jsonify({"user": current_user})

# --- Mentorship & Q&A APIs ---

@app.route("/api/mentors", methods=["GET"])
@token_required
def get_mentors(current_user):
    # Returns list of seniors
    seniors = db.get_seniors()
    return jsonify({"mentors": seniors})

@app.route("/api/qa/ask", methods=["POST"])
@token_required
def ask_question(current_user):
    if current_user["role"] != "junior":
        return jsonify({"error": "Only juniors can ask questions."}), 403

    data = request.get_json() or {}
    senior_id = data.get("senior_id")
    text = data.get("text", "").strip()

    if not senior_id or not text:
        return jsonify({"error": "Missing senior_id or question text."}), 400

    qid = db.create_question(current_user["id"], senior_id, text)
    
    # Notify senior
    notify_text = f"You received a new anonymous question: '{text[:40]}...'"
    db.create_notification(senior_id, notify_text)
    
    # Real-time WebSocket notification if senior is active
    if senior_id in active_user_sockets:
        socketio.emit("notification", {"text": notify_text}, to=active_user_sockets[senior_id])

    return jsonify({"message": "Question submitted anonymously", "question_id": qid}), 201

@app.route("/api/qa/reply", methods=["POST"])
@token_required
def reply_question(current_user):
    if current_user["role"] != "senior":
        return jsonify({"error": "Only seniors can reply to questions."}), 403

    data = request.get_json() or {}
    question_id = data.get("question_id")
    reply_text = data.get("reply", "").strip()

    if not question_id or not reply_text:
        return jsonify({"error": "Missing question_id or reply text."}), 400

    # Ensure the question is assigned to this senior
    q = db.get_question(question_id)
    if not q or q["senior_id"] != current_user["id"]:
        return jsonify({"error": "Question not found or unauthorized."}), 404

    success = db.reply_to_question(question_id, reply_text)
    if not success:
        return jsonify({"error": "Failed to update reply."}), 500

    # Notify junior
    junior_id = q["junior_id"]
    notify_text = f"Senior {current_user['name']} replied to your anonymous question!"
    db.create_notification(junior_id, notify_text)

    # Real-time WebSocket notification if junior is active
    if junior_id in active_user_sockets:
        socketio.emit("notification", {"text": notify_text}, to=active_user_sockets[junior_id])

    return jsonify({"message": "Reply submitted successfully."}), 200

@app.route("/api/qa/inbox", methods=["GET"])
@token_required
def get_inbox(current_user):
    if current_user["role"] != "junior":
        return jsonify({"error": "Inbox is only available for juniors."}), 403

    inbox = db.get_junior_inbox(current_user["id"])
    return jsonify({"inbox": inbox})

@app.route("/api/qa/dashboard", methods=["GET"])
@token_required
def get_dashboard(current_user):
    if current_user["role"] != "senior":
        return jsonify({"error": "Dashboard is only available for seniors."}), 403

    dashboard = db.get_senior_dashboard(current_user["id"])
    return jsonify({"dashboard": dashboard})

# --- Follow-up Chat APIs ---

@app.route("/api/chat/messages/<int:question_id>", methods=["GET"])
@token_required
def get_chat_history(current_user, question_id):
    # Verify participant access
    q = db.get_question(question_id)
    if not q:
        return jsonify({"error": "Chat room not found."}), 404
        
    if current_user["role"] == "junior" and q["junior_id"] != current_user["id"]:
        return jsonify({"error": "Unauthorized chat access."}), 403
    if current_user["role"] == "senior" and q["senior_id"] != current_user["id"]:
        return jsonify({"error": "Unauthorized chat access."}), 403

    messages = db.get_chat_messages(question_id, current_user["role"])
    return jsonify({"messages": messages, "question": {"id": q["id"], "text": q["text"], "reply": q["reply"]}})

# --- Notifications APIs ---

@app.route("/api/notifications", methods=["GET"])
@token_required
def get_notifications(current_user):
    notifs = db.get_unread_notifications(current_user["id"])
    return jsonify({"notifications": notifs})

@app.route("/api/notifications/read", methods=["POST"])
@token_required
def mark_read(current_user):
    db.mark_notifications_as_read(current_user["id"])
    return jsonify({"message": "Notifications marked as read."})

# --- SAARS Chatbot API (Streaming) ---

@app.route("/api/chat/saars", methods=["POST"])
def saars_chat():
    data = request.get_json() or {}
    history = data.get("history", []) # array of {role, text}

    if not history:
        return jsonify({"error": "History is empty"}), 400

    def generate():
        for chunk in chat_ai.generate_saars_stream(history):
            yield f"data: {chunk}\n\n"

    return Response(generate(), mimetype="text/event-stream")

# --- Socket.IO Event Handlers ---

@socketio.on("register_session")
def on_register_session(data):
    token = data.get("token")
    if not token:
        return
    try:
        decoded = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = decoded["user_id"]
        active_user_sockets[user_id] = request.sid
        print(f"User {user_id} connected with Socket session {request.sid}")
    except Exception as e:
        print("Socket token registration failed:", e)

@socketio.on("disconnect")
def on_disconnect():
    # Remove from active mappings
    disconnected_id = None
    for uid, sid in list(active_user_sockets.items()):
        if sid == request.sid:
            disconnected_id = uid
            del active_user_sockets[uid]
            break
    if disconnected_id:
        print(f"User {disconnected_id} disconnected from Socket session")

@socketio.on("join_chat_room")
def on_join_room(data):
    token = data.get("token")
    question_id = data.get("question_id")
    if not token or not question_id:
        return
    try:
        decoded = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = decoded["user_id"]
        
        # Verify access
        q = db.get_question(question_id)
        if not q or (q["junior_id"] != user_id and q["senior_id"] != user_id):
            return # Unauthorized

        room = f"chat_{question_id}"
        join_room(room)
        print(f"User {user_id} joined chat room {room}")
    except Exception as e:
        print("Socket join room failed:", e)

@socketio.on("leave_chat_room")
def on_leave_room(data):
    question_id = data.get("question_id")
    if question_id:
        room = f"chat_{question_id}"
        leave_room(room)
        print(f"Left chat room {room}")

@socketio.on("send_chat_message")
def on_send_message(data):
    token = data.get("token")
    question_id = data.get("question_id")
    text = data.get("text", "").strip()
    if not token or not question_id or not text:
        return
    try:
        decoded = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = decoded["user_id"]
        user = db.get_user_by_id(user_id)
        if not user:
            return

        # Verify access
        q = db.get_question(question_id)
        if not q or (q["junior_id"] != user_id and q["senior_id"] != user_id):
            return # Unauthorized

        # Save to DB
        mid = db.create_message(question_id, user_id, text)
        
        # Determine sender display name (junior is anonymous, senior is public)
        sender_name = "Anonymous Junior" if user["role"] == "junior" else user["name"]
        
        room = f"chat_{question_id}"
        msg_payload = {
            "id": mid,
            "question_id": question_id,
            "sender_id": user_id,
            "sender_name": sender_name,
            "sender_role": user["role"],
            "text": text,
            "created_at": datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
        }
        
        # Emit to the room
        emit("new_chat_message", msg_payload, to=room)

        # Notify the recipient (if not active in the room)
        recipient_id = q["senior_id"] if user["role"] == "junior" else q["junior_id"]
        recipient_role = "senior" if user["role"] == "junior" else "junior"
        
        notify_text = f"New message in chat: '{text[:30]}...'"
        db.create_notification(recipient_id, notify_text)
        
        if recipient_id in active_user_sockets:
            socketio.emit("notification", {"text": notify_text}, to=active_user_sockets[recipient_id])
            
    except Exception as e:
        print("Socket send message failed:", e)

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"Running server on port {port}...")
    socketio.run(app, host="0.0.0.0", port=port, debug=True)
