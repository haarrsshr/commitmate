# CommitMate

**Never forget what matters.**

**Live App:** https://commitmate-lovat.vercel.app · **API Health:** https://commitmate-api.onrender.com/api/health

CommitMate is a universal, free-to-use personal commitment and reminder manager for everyone. Users can capture and organize **tasks**, **meetings**, **appointments**, and **events** through natural-language text or voice input—with automatic **English**, **Hindi**, and **Hinglish** understanding and Gmail reminders.

> **Demo Flow:** Type `"Kal shaam 6 baje bijli ka bill bharna hai"` (or record voice) → Gemini extracts title, category, language, and ISO datetime in your timezone → review & edit in **Confirmation Preview** → **Confirm & schedule** saves the commitment and queues an email reminder.

---

## Product Goals

- **Universal & Free-First:** Built with open-source tools and free-tier cloud services so anyone can use it without paywalls.
- **Multilingual Natural Input:** Understands English, Hindi, and Hinglish seamlessly across text and voice.
- **Zero-Friction Email Reminders:** CommitMate sends reminder emails from its own application-owned Gmail account to the user's registered email address—users never need to connect Gmail or share email passwords.
- **Calm, Dependable Experience:** Clean, distraction-free productivity interface across desktop and mobile.

---

## Technology Stack

### Frontend (`client/`)
- **React 19** + **Vite 6** (JavaScript ES Modules)
- **Tailwind CSS 4** (`@tailwindcss/vite`)
- **React Router DOM 7**
- **Axios** (`withCredentials: true` for HTTP-only cookie sessions)
- **Lucide React** icons

### Backend (`server/`)
- **Node.js** + **Express.js** (JavaScript ES Modules)
- **MongoDB Atlas** + **Mongoose**
- **bcryptjs** (password hashing, 12 salt rounds, 72-byte max enforcement)
- **jsonwebtoken** (JWT session tokens in HTTP-only cookies)
- **Zod** (request & environment validation)
- **Helmet**, **CORS**, **cookie-parser**, **express-rate-limit**, **dotenv**

---

## Repository Structure

```text
commitmate/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   └── dashboard/
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── hooks/
│   │   │   └── useAuth.js
│   │   ├── layouts/
│   │   │   ├── AuthLayout.jsx
│   │   │   └── DashboardLayout.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Login.jsx
│   │   │   └── Register.jsx
│   │   ├── routes/
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── PublicRoute.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js
│   │   │   └── env.js
│   │   ├── controllers/
│   │   │   └── auth.controller.js
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js
│   │   │   ├── error.middleware.js
│   │   │   └── validate.middleware.js
│   │   ├── models/
│   │   │   ├── Commitment.js
│   │   │   ├── Conversation.js
│   │   │   ├── Reminder.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   └── health.routes.js
│   │   ├── services/
│   │   │   ├── ai/
│   │   │   ├── audio/
│   │   │   ├── gmail/
│   │   │   └── reminders/
│   │   ├── utils/
│   │   │   ├── ApiError.js
│   │   │   └── jwt.js
│   │   ├── validators/
│   │   │   └── auth.validator.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── auth.test.js
│   ├── .env.example
│   └── package.json
│
├── .gitignore
├── package.json
└── README.md
```

---

## Prerequisites

- **Node.js** `>= 20.0.0` and **npm**
- **MongoDB Atlas** account (free M0 cluster) and connection URI
- Internet access for installing npm packages and connecting to MongoDB Atlas

---

## Installation

From the `commitmate` root directory:

```bash
npm install
```

This installs dependencies for both `client` and `server` using npm workspaces.

---

## Environment Configuration

1. Copy the example environment files:

   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

2. Configure `server/.env`:

   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_URL=http://localhost:5173

   MONGODB_URI=your_mongodb_atlas_connection_uri
   JWT_SECRET=a_long_random_secret_at_least_32_characters
   JWT_EXPIRES_IN=1d

   # Gemini AI & Gmail OAuth2
   GEMINI_API_KEY=
   GEMINI_MODEL=gemini-3.5-flash-lite
   GMAIL_CLIENT_ID=
   GMAIL_CLIENT_SECRET=
   GMAIL_REDIRECT_URI=https://developers.google.com/oauthplayground
   GMAIL_REFRESH_TOKEN=
   GMAIL_SENDER_EMAIL=
   ```

3. Configure `client/.env`:

   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

> **Note:** Never commit `.env` files. The backend validates required environment variables at startup and exits with a clear error message if `MONGODB_URI` or `JWT_SECRET` is missing or invalid.

---

## MongoDB Atlas Setup

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your current IP address (or `0.0.0.0/0` during local development).
4. Click **Connect > Drivers**, copy the connection string, and paste it into `server/.env` as `MONGODB_URI`.

---

## Running the Applications

### Using Root Workspace Scripts

From `commitmate/`:

- **Start backend (port 5000):**
  ```bash
  npm run dev:server
  ```
- **Start frontend (port 5173):**
  ```bash
  npm run dev:client
  ```

### Running Independently

- **Backend only:**
  ```bash
  cd server
  npm run dev
  ```
- **Frontend only:**
  ```bash
  cd client
  npm run dev
  ```

### Running Tests

```bash
npm run test:server
```

To run the live MongoDB integration tests as well, ensure `MONGODB_URI` is set in `server/.env` and run:

```bash
cd server
node --env-file=.env --test tests/*.test.js
```

Test suites (`server/tests/`):
- `auth.test.js` — env validation, Mongoose schemas/TTL index, auth validators, cookie/Origin guards, live DB registration/login/session
- `commitments.test.js` — commitment validators, auth guard, live DB CRUD & cross-user ownership isolation
- `ai.test.js` — Gemini text parsing, malformed JSON/schema guards, relative-date timezone prompt verification, live DB `Conversation` persistence
- `audio.test.js` — audio MIME/size validation, Gemini speech extraction, auth guard
- `reminders.test.js` — reminder auth guard, live DB scheduling, cancellation, and atomic Gmail worker delivery

---

## API Endpoint Documentation

Base URL: `http://localhost:5000/api`

### Health Check

- **`GET /api/health`**
  - **Response (`200`):**
    ```json
    {
      "status": "success",
      "message": "CommitMate API is running"
    }
    ```

### Authentication

- **`POST /api/auth/register`**
  - **Body:** `{ "name": "string (2-80)", "email": "string", "password": "string (8-72 bytes)" }`
  - **Behavior:** Validates input, normalizes email, checks for duplicates (`409` if exists), hashes password with `bcryptjs`, sets HTTP-only `commitmate_token` cookie, returns safe user profile (`201`).

- **`POST /api/auth/login`**
  - **Body:** `{ "email": "string", "password": "string" }`
  - **Behavior:** Validates input, looks up normalized email, rejects inactive users, verifies password hash, sets HTTP-only `commitmate_token` cookie, returns safe user profile (`200`), or generic `401 Invalid email or password`.

- **`POST /api/auth/logout`**
  - **Behavior:** Clears the `commitmate_token` cookie and returns `{ "status": "success", "message": "Logged out successfully" }`.

- **`GET /api/auth/me`** (Protected)
  - **Behavior:** Verifies the JWT from the HTTP-only cookie, loads the active user (excluding `passwordHash`), and returns safe user fields (`200`) or `401` if unauthenticated.

### Commitments (Protected)

- **`GET /api/commitments`**
  - **Query:** `status` (`all` | `pending` | `completed` | `cancelled`), `type` (`all` | `task` | `meeting` | `appointment` | `event`), `search`, `limit` (`1–100`, default `50`).
  - **Response (`200`):** `{ "status": "success", "data": { "commitments": [...] } }` (scoped strictly to `req.user._id`, sorted by `startAt` asc).

- **`GET /api/commitments/:id`**
  - **Response (`200` / `404`):** `{ "status": "success", "data": { "commitment": { ... } } }` (enforces user ownership).

- **`POST /api/commitments`**
  - **Body:** `{ "title": "string (1-200)", "description": "string", "type": "task|meeting|appointment|event", "startAt": "ISO-8601 | null", "endAt": "ISO-8601 | null", "source": "manual|text|voice", "originalLanguage": "english|hindi|hinglish|unknown", "reminderMinutes": "number | null" }`
  - **Response (`201`):** `{ "status": "success", "data": { "commitment": { ... }, "reminder": { ... } | null } }` — automatically schedules a MongoDB `Reminder` when `startAt` is set and `reminderMinutes` is not `null`.

- **`PATCH /api/commitments/:id`**
  - **Body:** Partial update of `title`, `description`, `type`, `status`, `startAt`, `endAt`, `timezone`, `reminderMinutes`.
  - **Response (`200` / `404`):** `{ "status": "success", "data": { "commitment": { ... } } }` — reschedules or cancels linked reminders when `startAt` or `status` changes.

- **`DELETE /api/commitments/:id`**
  - **Response (`200` / `404`):** `{ "status": "success", "message": "Commitment deleted successfully" }` — cancels any pending reminders.

### AI & Voice (Protected)

- **`POST /api/ai/parse`**
  - **Body:** `{ "text": "string (2-1000)", "conversationId": "ObjectId (optional)" }`
  - **Response (`200`):** `{ "status": "success", "data": { "conversationId": "string", "parsed": { "title", "description", "type", "startAt", "endAt", "originalLanguage", "reminderMinutes", "assistantReply", "needsClarification" } } }` — extracts structured data via Gemini (`503` if unconfigured, `502` on invalid model output) and persists `Conversation` with a 24h TTL.

- **`POST /api/audio/parse`**
  - **Body:** `{ "audioBase64": "string (max 8MB)", "mimeType": "audio/webm|audio/mp4|audio/ogg|audio/wav|audio/mpeg" }`
  - **Response (`200`):** Same `parsed` structure as `/api/ai/parse` plus `"transcript"`, extracted from multimodal audio via Gemini.

### Reminders (Protected)

- **`GET /api/reminders`**
  - **Response (`200`):** `{ "status": "success", "data": { "reminders": [...] } }` (populated with `commitmentId` summary, sorted by `scheduledAt` asc).

- **`DELETE /api/reminders/:id`**
  - **Response (`200` / `404`):** `{ "status": "success", "data": { "reminder": { "status": "cancelled", ... } } }`.

---

## Authentication Architecture & Security Decisions

- **HTTP-Only Cookie Sessions:** JWTs are stored exclusively in `httpOnly` cookies (`commitmate_token`), never in `localStorage` or `sessionStorage`, protecting against XSS token theft.
- **First-Party Cookie Proxy:** In production on Vercel, [client/vercel.json](file:///c:/Users/hvsr2/Desktop/Projects/commitmate/client/vercel.json) proxies `/api/*` to the Render backend so auth cookies are first-party (compatible with Safari / ITP).
- **Origin / CSRF Guard:** State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) are checked against `CLIENT_URL` via `Origin` / `Referer` validation.
- **Password Security:** `bcryptjs` with 12 salt rounds and explicit 72-byte UTF-8 length enforcement via Zod.
- **Generic Auth Errors:** Login failures return a uniform `"Invalid email or password"` message to prevent account enumeration.
- **Rate Limiting & Headers:** `express-rate-limit` on `/api/auth`, `/api/ai`, and `/api/audio` routes, plus `helmet` security headers.

---

## Architecture & Known Tradeoffs

### Reminder Worker (`server/src/services/reminders/scheduler.service.js`)
- **Atomic Claim-and-Lock (No Double-Sending):** Every 60 seconds, `processDueReminders` claims due reminders using `Reminder.findOneAndUpdate({ status: 'scheduled', scheduledAt: { $lte: now } }, { $set: { status: 'processing', lockedAt: now }, $inc: { attempts: 1 } }, { sort: { scheduledAt: 1 }, new: true })`. Because the status transition from `scheduled` → `processing` happens atomically in MongoDB, concurrent workers cannot pick up the same reminder.
- **Retries & Failure Handling:** Failed sends release `lockedAt`, record `lastError`, and reset `status` to `scheduled` for retry on the next tick—up to `MAX_ATTEMPTS = 3`, after which the reminder is marked `failed`.
- **Lifecycle Coupling:** Creating, rescheduling, completing, cancelling, or deleting a commitment automatically creates, updates, or cancels its linked `Reminder`.
- **Free-Tier Spin-Down Mitigation:** Render's free tier spins down after 15 minutes of inactivity, which pauses an in-process `setInterval` worker until the next request wakes it (any overdue reminders are sent immediately on wake-up). An external 10-minute [UptimeRobot](https://uptimerobot.com) monitor hitting `/api/health` keeps the service awake (~744 hours in a 31-day month). Note: Render's 750 free hours/month are shared per account, so a second always-on free Render service would exceed the quota.

### Gemini Output Guarding (`gemini.service.js` & `speech.service.js`)
- Requests use `responseMimeType: 'application/json'` and inject the user's `timezone` plus the server's current UTC timestamp so relative phrases (`"kal 5 baje"`, `"next Friday"`) resolve accurately.
- Every model response goes through `JSON.parse` and strict Zod validation (`aiParsedCommitmentSchema` / `audioParsedCommitmentSchema`); malformed JSON or out-of-schema responses return `502` cleanly, and the UI falls back to manual Confirmation Preview.

### Known Tradeoffs
- **Gmail Sender Daily Limit:** Using a single app-owned `@gmail.com` account via OAuth2 keeps the stack 100% free, but consumer Gmail caps outgoing mail at **500 emails/24h** and can rate-limit bursts. `gmail.service.js` is isolated so swapping to a transactional provider (Resend, Brevo, or SES) is a single-module change when scaling.
- **Production Hardening Note:** Refresh-token rotation can be layered on top of the current HTTP-only cookie JWT flow.

---

## Deployment (Free Tier)

### Backend on Render (`render.yaml`)
1. Connect your GitHub repository to [Render](https://render.com) using the included [render.yaml](file:///c:/Users/hvsr2/Desktop/Projects/commitmate/render.yaml).
2. Set environment variables (`MONGODB_URI`, `CLIENT_URL`, `GEMINI_API_KEY`, and `GMAIL_*` OAuth credentials).
3. Render builds `server/` and starts `npm start` with health checks on `/api/health`.
4. **Keep-Alive (Free Tier):** An external [UptimeRobot](https://uptimerobot.com) `HTTP(s)` monitor pings `https://commitmate-api.onrender.com/api/health` every **10 minutes** (below Render's 15-minute idle timeout), preventing cold starts and keeping the 60-second reminder worker running 24/7 (~744h/month out of Render's 750 free account hours).

### Frontend on Vercel (`client/vercel.json`)
1. Import the repo in [Vercel](https://vercel.com) with **Root Directory** set to `client`.
2. In production, `client/src/services/api.js` routes requests to `/api`, which [client/vercel.json](file:///c:/Users/hvsr2/Desktop/Projects/commitmate/client/vercel.json) rewrites to `https://commitmate-api.onrender.com/api/*` (keeping auth cookies first-party) and handles SPA fallback for `/login`, `/register`, and `/dashboard`.

---

## Core Features

- **Authentication & Security** — Express + MongoDB Atlas + Mongoose schemas + HTTP-only JWT cookies + React + Tailwind CSS 4.
- **Commitment Management** — Full CRUD with ownership isolation, Today/Upcoming/Calendar/All/Completed views, Overdue rescheduling, and Confirmation Preview.
- **Gemini Text Intelligence** — Natural-language English/Hindi/Hinglish parsing and `Conversation` persistence.
- **Gemini Speech Processing** — Browser `MediaRecorder` voice capture + Gemini multimodal audio transcription and extraction.
- **Reminder Scheduling & Gmail** — MongoDB-backed atomic reminder worker with retries + Gmail REST OAuth2 delivery.
- **Testing & Deployment** — Automated unit & live MongoDB integration tests (`node --test`), Vite production build, `render.yaml`, and `client/vercel.json`.
