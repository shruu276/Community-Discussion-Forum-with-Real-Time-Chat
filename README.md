# CommuNet: Community Discussion Forum with Real-Time Chat

CommuNet is a modern, full-stack, hybrid community communication platform that combines structured, long-form discussion boards (like Reddit or StackOverflow) with instant, low-latency messaging channels (like Discord or Slack). Built on the **MERN (MongoDB, Express, React, Node.js) Stack** and powered by **Socket.IO**, this platform serves as an excellent portfolio piece showing complete integration of asynchronous content systems with synchronous event-driven interactions.

---

## 📖 Table of Contents
1. [Problem Statement](#-problem-statement)
2. [Key Features](#-key-features)
3. [Tech Stack](#-tech-stack)
4. [Architecture & Flow](#-architecture--flow)
5. [Folder Structure](#-folder-structure)
6. [API Endpoints](#-api-endpoints)
7. [WebSocket SocketIO Events](#-websocket-socketio-events)
8. [Installation & Getting Started](#-installation--getting-started)
9. [Virtual Simulation Guide](#-virtual-simulation-guide)
10. [Learning Outcomes](#-learning-outcomes)

---

## ⚡ Problem Statement
Online groups, developers, and class cohorts typically use multiple disconnected tools to manage their communication:
*   **Forums (e.g. Reddit, Discourse)**: Great for persistent, structured, and searchable knowledge-sharing, but lack immediate interaction.
*   **Chat apps (e.g. Discord, Slack)**: Excellent for instant feedback and casual bonding, but suffer from high information fragmentation where important answers get buried in a rapid flow of messages.

**CommuNet** solves this by providing a unified environment:
1.  **Asynchronous Forum Boards**: Organized by category and tag, with upvote/downvote scores and threaded nested comment replies for persistent knowledge base creation.
2.  **Synchronous Chat Channels**: Immediate messaging sidebar with active online presence badges and typing indicators for high-frequency chat.

---

## ✨ Key Features
*   **Stateless JWT Authentication**: Secure user registration, password hashing via Bcrypt, and token validation for REST endpoints and WebSocket connections.
*   **Structured Discussion Feed**: Sorted by score and creation date, filterable by Category and tags, with full-text search parameters.
*   **Threaded Comment System**: Nested reply trees (2-level deep rendering) tracking replies to specific users, complete with automated notifications.
*   **Real-Time Chat Rooms**: ephemerally separated rooms (general, programming, random) with auto-scrolling log.
*   **Online Presence Badges**: Real-time listing showing active users in the sidebar with green status indicators.
*   **Live Typing Indicators**: Visual feedback when user in the current room is typing.
*   **Content Moderation Queue**: Flag system for users to report spam/abuse. Admin/Moderator dashboard to approve, resolve, or remove reported content.

---

## 🛠️ Tech Stack
*   **Frontend**: React.js (Vite compiler), React Router, Context API, Axios, Lucide Icons, Tailwind CSS v4.
*   **Backend**: Node.js, Express.js HTTP Server, Mongoose ORM, JWT, BcryptJS, Socket.IO.
*   **Database**: MongoDB.

---

## 🏗️ Architecture & Flow

```
                      +---------------------------------------+
                      |            Frontend Client            |
                      |  React.js (Tailwind CSS v4 Styling)   |
                      +-------------------+-------------------+
                                          |
                +-------------------------+-------------------------+
                | (REST APIs: HTTPS)                                | (WebSockets: WSS)
                v                                                   v
   +------------+------------+                         +------------+------------+
   |    Express HTTP Server  |                         |    Socket.IO Gateway    |
   |      (PORT 5000)        |                         |       (PORT 5000)       |
   +------------+------------+                         +------------+------------+
                |                                                   |
                +-------------------------+-------------------------+
                                          |
                                          v
                              +-----------+-----------+
                              |        MongoDB        |
                              |   Primary Database    |
                              +-----------------------+
```

---

## 📂 Folder Structure
```
Community-Discussion-Forum-RealTime-Chat/
│
├── client/                     # React Frontend App
│   ├── public/                 # Favicons and assets
│   ├── src/
│   │   ├── components/         # Reusable layouts (Navbar)
│   │   ├── context/            # Global context (AuthContext, SocketContext)
│   │   ├── pages/              # Views (Dashboard, Login, Register, ChatRoom, PostDetail)
│   │   ├── index.css           # Tailwind v4 globals & custom styles
│   │   ├── App.jsx             # Main Router & Providers
│   │   └── main.jsx            # React root compiler
│   └── package.json
│
└── server/                     # Node/Express Backend App
    ├── config/                 # Mongoose Database connection helper
    ├── controllers/            # REST API endpoints handlers
    ├── middleware/             # Route guards (protect, authorize)
    ├── models/                 # Mongoose Schemas (User, Post, Comment, Message)
    ├── routes/                 # Express Routers mappings
    ├── sockets/                # Socket.IO handshake and events listeners
    ├── seed.js                 # Local DB seeding script
    └── server.js               # Entry script
```

---

## 🔗 API Endpoints

### Authentication
*   `POST /api/auth/register` - Create user account. Returns profile JSON + JWT.
*   `POST /api/auth/login` - Validate credentials. Returns profile JSON + JWT.
*   `GET /api/auth/me` - Profile info check using bearer token.

### Discussions (Posts)
*   `GET /api/posts` - Paginated lists. Filter parameters: `?category=slug`, `?tag=name`, `?q=search`.
*   `POST /api/posts` - Publish new post. (Auth required).
*   `GET /api/posts/:id` - Details for single thread. Checks if active user has voted.
*   `DELETE /api/posts/:id` - Delete post. (Auth required; Author or Mod only).
*   `POST /api/posts/:id/vote` - Upvote or downvote post. (Auth required; prevents double-voting).

### Comments
*   `GET /api/comments/:postId` - Flat list of comments matching post.
*   `POST /api/comments` - Post comment/reply. Parameter `parentId` structures threading.
*   `DELETE /api/comments/:id` - Remove reply. (Auth required; Author or Mod only).

### Live Chat & Metadata
*   `GET /api/categories` - Fetch all categories list.
*   `GET /api/chat/messages/:room` - Message log history. (Auth required).
*   `GET /api/notifications` - User notifications feed. (Auth required).
*   `PUT /api/notifications/read` - Mark notifications as seen. (Auth required).

### Moderation Queue
*   `POST /api/moderation/flag` - Report post or comment. (Auth required).
*   `GET /api/moderation/queue` - Retrieve pending flags. (Auth required; Mod/Admin only).
*   `POST /api/moderation/resolve/:id` - Action flag (`DELETE_CONTENT` or `DISMISS`). (Auth required; Mod/Admin only).

---

## 📡 WebSocket Socket.IO Events
WebSocket handshake requires passing JWT token in `socket.handshake.auth.token` parameter.

### Outgoing (Client to Server)
*   `room:join` - Join channel (parameter: `roomName`).
*   `room:leave` - Leave channel (parameter: `roomName`).
*   `message:send` - Send live chat (parameters: `{ room, text }`).
*   `typing` - Emit typing status (parameters: `{ room, isTyping }`).

### Incoming (Server to Client)
*   `users:list` - Active users array sent on connect.
*   `user:online` - Triggers green presence bubble.
*   `user:offline` - Clears presence indicator.
*   `message:new` - Adds live chat to active room state.
*   `typing:status` - Triggers "User is typing..." indicators.

---

## 🚀 Installation & Getting Started

### Prerequisites
*   [Node.js](https://nodejs.org/) (v18+)
*   [MongoDB](https://www.mongodb.com/) (Running on localhost default port 27017 or Atlas URI)

### Backend Setup
1.  Navigate to server folder:
    ```bash
    cd server
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Configure `.env` file:
    ```env
    PORT=5000
    MONGO_URI=mongodb://127.0.0.1:27017/forum_chat
    JWT_SECRET=supersecretkey123
    CLIENT_URL=http://localhost:5173
    ```
4.  Seed Database with sample records (creates categories, users, posts, comments):
    ```bash
    npm run seed
    ```
5.  Start backend server:
    ```bash
    npm run dev
    ```

### Frontend Setup
1.  Navigate to client folder:
    ```bash
    cd client
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Configure `.env` file:
    ```env
    VITE_API_URL=http://localhost:5000/api
    VITE_WS_URL=http://localhost:5000
    ```
4.  Start client development server:
    ```bash
    npm run dev
    ```

Open your browser at `http://localhost:5173` to explore.

---

## 🧪 Virtual Simulation Guide
To demo the platform's real-time features on a single local system:
1.  Open **Window A** (e.g. Chrome) and log in with user credentials `alice@example.com` / `password123`.
2.  Open **Window B** (e.g. Chrome Incognito or Firefox) and log in with user credentials `bob@example.com` / `password123`.
3.  Navigate both accounts to the **Live Chat** tab and choose room `#general`.
4.  Observe:
    *   The green presence indicators showing Alice and Bob are online.
    *   Start typing in Window A; observe the live typing feedback in Window B.
    *   Send a message in Window A; observe instant rendering in Window B.
5.  Navigate to **Discussions**, click a post, add a comment in Window A, and observe the live notification indicator on Alice's navbar in Window B.

---

## 🎓 Learning Outcomes
By building this project, you will master:
1.  **State Management**: Coordinating authentication and live connections via React Context.
2.  **Stateless Security**: Securing both HTTP routes and WebSocket gateways using JWTs.
3.  **Real-Time Syncing**: Cleaning up socket listeners during react component unmounts to prevent memory leaks.
4.  **Database Relational Mapping**: Implementing indexing, self-referencing reply schemas, and pre-save hooks in MongoDB.
5.  **Clean CSS layouts**: Making premium dark mode glassmorphism views with responsive Tailwind utilities.
