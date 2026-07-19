# verify_backend.py - Integration and unit tests for backend APIs and Database

import os
import shutil
import unittest
import database as db
from werkzeug.security import generate_password_hash, check_password_hash

class TestSCEFresherHubBackend(unittest.TestCase):
    
    @classmethod
    def setUpClass(cls):
        # Override DB path for tests to not overwrite dev data
        cls.orig_db_path = db.DB_PATH
        db.DB_PATH = os.path.join(os.path.dirname(__file__), "test_sce_mentorship.db")
        if os.path.exists(db.DB_PATH):
            os.remove(db.DB_PATH)
        db.init_db()

    @classmethod
    def tearDownClass(cls):
        # Clean up test DB
        if os.path.exists(db.DB_PATH):
            os.remove(db.DB_PATH)
        # Restore path
        db.DB_PATH = cls.orig_db_path

    def setUp(self):
        # Clean tables before each test
        conn = db.get_db_connection()
        conn.execute("DELETE FROM messages")
        conn.execute("DELETE FROM questions")
        conn.execute("DELETE FROM notifications")
        conn.execute("DELETE FROM users")
        conn.commit()
        conn.close()

    def test_user_creation_and_auth(self):
        # Test creating a verified junior
        email = "junior@saranathan.ac.in"
        pw_hash = generate_password_hash("password123")
        uid = db.create_user(email, pw_hash, "Junior Student", "junior", "CSE", verified=1)
        self.assertIsNotNone(uid)
        
        # Test duplicate signup failure
        dup_uid = db.create_user(email, pw_hash, "Another Name", "junior", "ECE", verified=1)
        self.assertIsNone(dup_uid)
        
        # Test user lookup
        user = db.get_user_by_email(email)
        self.assertIsNotNone(user)
        self.assertEqual(user["name"], "Junior Student")
        self.assertEqual(user["role"], "junior")
        self.assertEqual(user["verified"], 1)
        
        # Verify password check
        self.assertTrue(check_password_hash(user["password_hash"], "password123"))
        self.assertFalse(check_password_hash(user["password_hash"], "wrongpassword"))

        # Test unverified user registration (ends with gmail.com)
        unverified_email = "test@gmail.com"
        uid_unverified = db.create_user(unverified_email, pw_hash, "Guest User", "junior", "IT", verified=0)
        self.assertIsNotNone(uid_unverified)
        user_unverified = db.get_user_by_id(uid_unverified)
        self.assertEqual(user_unverified["verified"], 0)

    def test_anonymous_qa_flow(self):
        pw_hash = generate_password_hash("pass")
        
        # Create Junior & Senior
        jid = db.create_user("j@saranathan.ac.in", pw_hash, "Junior", "junior", "CSE", verified=1)
        sid = db.create_user("s@saranathan.ac.in", pw_hash, "Senior Mentor", "senior", "ECE", "Placements", verified=1)
        
        # Junior asks anonymous question
        question_text = "How do we prepare for TCS placements in CSG?"
        qid = db.create_question(jid, sid, question_text)
        self.assertIsNotNone(qid)
        
        # Verify senior dashboard shows question BUT hides junior identity
        dashboard = db.get_senior_dashboard(sid)
        self.assertEqual(len(dashboard), 1)
        self.assertEqual(dashboard[0]["text"], question_text)
        self.assertNotIn("junior_id", dashboard[0]) # check junior ID is omitted for anonymity
        
        # Senior replies to question
        reply_text = "Start coding on LeetCode and practice DBMS."
        success = db.reply_to_question(qid, reply_text)
        self.assertTrue(success)
        
        # Junior checks inbox and sees reply and senior details
        inbox = db.get_junior_inbox(jid)
        self.assertEqual(len(inbox), 1)
        self.assertEqual(inbox[0]["text"], question_text)
        self.assertEqual(inbox[0]["reply"], reply_text)
        self.assertEqual(inbox[0]["senior_name"], "Senior Mentor")
        self.assertEqual(inbox[0]["senior_dept"], "ECE")

    def test_real_time_chat_anonymity(self):
        pw_hash = generate_password_hash("pass")
        jid = db.create_user("j@saranathan.ac.in", pw_hash, "Junior", "junior", "CSE", verified=1)
        sid = db.create_user("s@saranathan.ac.in", pw_hash, "Senior Mentor", "senior", "ECE", "Hostel", verified=1)
        
        qid = db.create_question(jid, sid, "How is mess food?")
        
        # Add messages inside this chat room
        db.create_message(qid, jid, "Is it really bad?")
        db.create_message(qid, sid, "No, it is average.")
        db.create_message(qid, jid, "Okay, cool.")
        
        # Junior fetches history - sees own messages and senior's messages
        messages_for_junior = db.get_chat_messages(qid, "junior")
        self.assertEqual(len(messages_for_junior), 3)
        # Juniors see their messages, but we check role mapping
        self.assertEqual(messages_for_junior[0]["sender_name"], "Anonymous Junior")
        self.assertEqual(messages_for_junior[1]["sender_name"], "Senior Mentor")
        
        # Senior fetches history - sees "Anonymous Junior" instead of the Junior's real name!
        messages_for_senior = db.get_chat_messages(qid, "senior")
        self.assertEqual(len(messages_for_senior), 3)
        self.assertEqual(messages_for_senior[0]["sender_name"], "Anonymous Junior")
        self.assertEqual(messages_for_senior[1]["sender_name"], "Senior Mentor")
        self.assertEqual(messages_for_senior[2]["sender_name"], "Anonymous Junior")

    def test_notifications(self):
        pw_hash = generate_password_hash("pass")
        jid = db.create_user("j@saranathan.ac.in", pw_hash, "Junior", "junior", "CSE", verified=1)
        
        # Create notifications
        db.create_notification(jid, "Notification 1")
        db.create_notification(jid, "Notification 2")
        
        notifs = db.get_unread_notifications(jid)
        self.assertEqual(len(notifs), 2)
        self.assertEqual(notifs[0]["text"], "Notification 2") # newest first
        
        # Mark read
        db.mark_notifications_as_read(jid)
        notifs_after = db.get_unread_notifications(jid)
        self.assertEqual(len(notifs_after), 0)

if __name__ == "__main__":
    unittest.main()
