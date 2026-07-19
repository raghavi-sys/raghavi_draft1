# SCE Fresher Hub 🎓
### Interactive 3D Cyberpunk Campus Navigator & Mentorship Platform
**Saranathan College of Engineering, Trichy**

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🕹️ **3D Campus Walk** | WebGL Three.js walker — explore Admin Block, Auditorium, Canteen, CSG Library |
| 🤖 **SAARS AI Chatbot** | Gemini-powered campus AI with real faculty, bus, and stationery data |
| 🙈 **NGL Anonymous Board** | Ask seniors anonymously, get real-time replies |
| 🚌 **Bus Routes** | All 59 boarding points and annual fares from the college database |
| 📝 **Stationery Shop** | Live prices from the campus stationery shop |
| 🍱 **Canteen & Mess Menu** | Daily mess scheduler and canteen prices |
| 🎓 **Mentorship Inbox** | Junior↔Senior Q&A with follow-up chat rooms |
| 🔔 **Notifications** | Real-time alerts for replies and messages |

---

## 🚀 Getting Started (Local Dev)

### Prerequisites
- Node.js ≥ 18.0.0
- npm ≥ 9.0.0

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.local.example .env.local
# Edit .env.local and add your GEMINI_API_KEY and JWT_SECRET
```

### 3. Start the development server
```bash
npm run dev
# → http://localhost:3000
```

The database (`sce_mentorship.db`) is **auto-created and seeded** on first run with:
- 128 faculty members (all departments)
- 746 student accounts
- 59 bus routes
- 14 stationery items

### 4. Student Login Credentials
Students log in with their **Batch Number** and **Date of Birth** as password:
```
Username:  282001          (Batch Number)
Password:  16-03-2008      (DOB in DD-MM-YYYY format)
```

### 5. Run integration tests
```bash
# With dev server running:
npm run test
```

---

## 📁 Project Structure

```
raghaviproject/
├── app/
│   ├── layout.js              # Next.js root layout
│   ├── page.js                # Main page (HUD, modals, SAARS widget)
│   ├── globals.css            # Imports index.css + canvas.css + components.css
│   └── api/
│       ├── auth/
│       │   ├── login/         # POST  – Student DOB login + senior email/password
│       │   ├── signup/        # POST  – Senior registration
│       │   └── me/            # GET   – Current user profile (JWT)
│       ├── college/
│       │   ├── bus/           # GET   – Bus routes (public)
│       │   ├── faculty/       # GET   – Faculty directory (auth)
│       │   └── stationery/    # GET   – Stationery shop (public)
│       ├── mentors/           # GET   – List of senior mentors
│       ├── qa/
│       │   ├── ask/           # POST  – Junior submits anonymous question
│       │   ├── reply/         # POST  – Senior replies to question
│       │   ├── inbox/         # GET   – Junior's Q&A inbox
│       │   └── dashboard/     # GET   – Senior's question dashboard
│       ├── chat/
│       │   ├── messages/[id]/ # GET+POST – Follow-up chat room
│       │   └── saars/         # POST  – SAARS AI chatbot (SSE streaming)
│       └── notifications/
│           ├── route.js       # GET   – Unread notifications
│           └── read/          # POST  – Mark notifications as read
├── lib/
│   ├── db.js                  # SQLite helper + schema + seed functions
│   ├── auth.js                # JWT sign/verify + requireAuth middleware
│   └── data/                  # JSON data files (faculty, students, bus, stationery)
│       ├── faculty.json
│       ├── students.json
│       ├── bus_routes.json
│       └── stationery.json
├── components/
│   ├── CampusCanvas.js        # Dynamic Three.js wrapper (SSR-safe)
│   ├── DepartmentTips.js      # Department insider tips component
│   └── SurvivalChecklist.js   # Survival checklist component
├── canvas.js                  # Three.js 3D campus engine (WebGL walker)
├── main.js                    # App controller (HUD, modals, keyboard nav)
├── mentorship.js              # Auth + SAARS + Q&A + chat (vanilla JS)
├── bus.js                     # Bus routes modal renderer
├── stationery.js              # Stationery shop modal renderer
├── canteen.js                 # Canteen & mess menu renderer
├── guide.js                   # Survival checklist renderer
├── dept.js                    # Department tips renderer
├── ngl.js                     # NGL board renderer
├── index.css                  # Core cyberpunk theme + variables
├── canvas.css                 # WebGL canvas + HUD styles
├── components.css             # Modal, sidebar, form, chat styles
├── middleware.js              # Edge JWT middleware (protects /api/qa, /api/chat)
└── next.config.js             # Next.js config + sqlite3 webpack externals
```

---

## 🌐 Deployment on Vercel

### Option A: SQLite (Hobby / Demo)
> ⚠️ SQLite does **not** work on Vercel's serverless functions (read-only filesystem).
> Use Option B for production Vercel deployment.

### Option B: Vercel + Neon Postgres (Recommended)

1. Create a free Neon database at [neon.tech](https://neon.tech)
2. Copy the connection string
3. In Vercel Project Settings → Environment Variables:
   ```
   DATABASE_URL=postgres://user:password@host/dbname
   JWT_SECRET=your-long-random-secret
   GEMINI_API_KEY=your-gemini-api-key
   ```
4. Push to GitHub and connect to Vercel

> **Note**: When `DATABASE_URL` is set, `lib/db.js` will automatically switch from SQLite to PostgreSQL.

### Option C: Railway / Render / Self-hosted VPS
Any Node.js 18+ hosting with a persistent filesystem works with SQLite.
```bash
npm run build
npm start
```

---

## 🔐 Security Notes

- Student passwords are DOB strings — not cryptographically secure for sensitive data
- The SAARS chatbot **never** exposes DOB, father names, or quota information
- JWT tokens expire after 7 days
- The middleware protects all `/api/qa` and `/api/chat` routes at the Edge level

---

## 📊 API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | — | Login (batch+DOB or email+password) |
| POST | `/api/auth/signup` | — | Register as senior mentor |
| GET | `/api/auth/me` | ✅ | Get current user profile |
| GET | `/api/college/bus` | — | All bus routes (public) |
| GET | `/api/college/faculty` | ✅ | Faculty directory |
| GET | `/api/college/stationery` | — | Stationery shop items (public) |
| GET | `/api/mentors` | ✅ | List of senior mentors |
| POST | `/api/qa/ask` | ✅ | Submit anonymous question |
| POST | `/api/qa/reply` | ✅ | Reply to question (seniors only) |
| GET | `/api/qa/inbox` | ✅ | Junior's Q&A inbox |
| GET | `/api/qa/dashboard` | ✅ | Senior's question dashboard |
| GET | `/api/chat/messages/[id]` | ✅ | Get chat room messages |
| POST | `/api/chat/messages/[id]` | ✅ | Send chat message |
| POST | `/api/chat/saars` | — | SAARS AI chatbot (SSE streaming) |
| GET | `/api/notifications` | ✅ | Unread notifications |
| POST | `/api/notifications/read` | ✅ | Mark all notifications as read |

---

*Built with ❤️ for the freshers of Saranathan College of Engineering*
