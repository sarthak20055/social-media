# SocialSphere — Social Media Platform

A full-stack social media web application built for the **CodeAlpha Internship**. Users can register, build a profile, post photos/thoughts, like and comment on posts, and follow other users — all wrapped in an Instagram-inspired UI with full dark mode support.

> Built with the stack requested: **HTML5, CSS3, Vanilla JavaScript** (frontend) + **Node.js, Express.js, MongoDB** (backend), secured with **JWT** and **bcrypt**.

---

## 1. Overview

SocialSphere follows a classic **MVC (Model–View–Controller)** architecture on the backend, and a lightweight **multi-page vanilla JS** frontend (no frameworks, no build step — just open it in a browser via the server). The app is a complete, working clone of core Instagram-style features: authentication, profiles, a home feed, posts with images, comments, likes, and a follow system.

Everything is REST-based: the frontend talks to the backend purely through JSON APIs (and `multipart/form-data` for image uploads), authenticated with a JWT bearer token stored in `localStorage`.

---

## 2. Features

### 🔐 User Authentication
- Register with username, email, password (hashed with **bcrypt**)
- Login with username **or** email + password
- **JWT**-based sessions (7-day expiry by default)
- Logout (clears token client-side)

### 👤 User Profile
- Profile photo upload (via Multer)
- Editable bio and full name
- Followers / following counters
- Public profile page for any user, with a Follow / Unfollow button

### 🏠 Home Feed
- Shows the latest posts from all users, newest first
- Paginated API with **infinite scroll** on the frontend
- Responsive, Instagram-style post cards

### 📝 Posts
- Create a post (caption + optional image)
- Edit your own post (caption and/or image)
- Delete your own post
- Image upload handled by Multer, stored under `/server/uploads/posts`

### 💬 Comments
- Add a comment to any post
- View all comments on a post
- Delete your **own** comments only

### ❤️ Like System
- Like / unlike any post (single toggle endpoint)
- Live like counter

### ➕ Follow System
- Follow / unfollow any other user
- View a user's followers list
- View a user's following list
- Follower/following counts kept in sync automatically

### 📊 User Dashboard
- Embedded in the profile page (when viewing your own profile)
- My Posts grid
- Profile summary
- Statistics: total posts, followers, following, total likes received, total comments received

### 🎨 UI
- Instagram-inspired gradient identity (gold → pink → violet)
- Fully responsive (mobile, tablet, desktop)
- Smooth hover effects & micro-interactions
- Card-based feed and profile grid
- **Dark mode** toggle (persisted in `localStorage`)

---

## 3. Tech Stack

| Layer          | Technology                          |
|-----------------|--------------------------------------|
| Frontend        | HTML5, CSS3, Vanilla JavaScript (ES6+) |
| Backend         | Node.js, Express.js                  |
| Database        | MongoDB + Mongoose                   |
| Authentication  | JSON Web Tokens (JWT)                |
| Password Hashing| bcrypt                                |
| File Uploads    | Multer                               |

**No unnecessary packages** — the backend uses exactly 6 runtime dependencies: `express`, `mongoose`, `bcrypt`, `jsonwebtoken`, `multer`, `cors`, plus `dotenv` for config, and `nodemon` as a dev-only convenience.

---

## 4. Folder Structure

```
SocialMedia/
│
├── client/
│   └── public/
│       ├── index.html            # Home feed
│       ├── login.html            # Login page
│       ├── register.html         # Register page
│       ├── profile.html          # Profile + dashboard page
│       ├── css/
│       │   └── style.css         # Full design system (light + dark themes)
│       └── js/
│           ├── api.js            # fetch() wrapper + Auth token helpers
│           ├── utils.js          # Shared helpers, navbar, toasts, dark mode
│           ├── auth.js           # Login/Register form logic
│           ├── main.js           # Home feed logic (feed, create/edit/delete post, likes, comments)
│           └── profile.js        # Profile page logic (edit profile, follow, dashboard, posts grid)
│
├── server/
│   ├── config/
│   │   └── db.js                 # MongoDB connection (Mongoose)
│   ├── models/                   # Mongoose schemas (M in MVC)
│   │   ├── User.js
│   │   ├── Post.js
│   │   ├── Comment.js
│   │   └── Follow.js
│   ├── controllers/              # Business logic (C in MVC)
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── postController.js
│   │   ├── commentController.js
│   │   └── followController.js
│   ├── routes/                   # Express routers (map URLs -> controllers)
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── postRoutes.js
│   │   ├── commentRoutes.js
│   │   └── followRoutes.js
│   ├── middleware/
│   │   ├── auth.js               # protect() - requires valid JWT
│   │   ├── optionalAuth.js       # attaches req.user if token present, else continues
│   │   └── upload.js             # Multer config for image uploads
│   ├── uploads/
│   │   ├── posts/                # Uploaded post images
│   │   └── profiles/             # Uploaded profile photos
│   ├── seed/
│   │   └── seed.js               # Creates dummy users/posts/comments/follows
│   ├── server.js                 # App entry point
│   ├── package.json
│   └── .env.example              # Copy to .env and fill in your values
│
├── .gitignore
└── README.md
```

> Note: the views (V in MVC) are the static HTML/CSS/JS pages under `client/public`, served directly by Express (`express.static`) — there is no templating engine, per the "Vanilla JavaScript" requirement.

---

## 5. Installation

### Prerequisites
- [Node.js](https://nodejs.org/) v18+ and npm
- [MongoDB](https://www.mongodb.com/) running locally, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### Steps

```bash
# 1. Clone / unzip the project, then move into the server folder
cd SocialMedia/server

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# then edit .env and set MONGO_URI, JWT_SECRET, etc.

# 4. (Optional but recommended) seed the database with dummy data
npm run seed

# 5. Start the server
npm run dev      # with nodemon (auto-restart on changes)
# or
npm start         # plain node

# 6. Open the app
# The Express server also serves the frontend, so just visit:
#   http://localhost:5000
```

There is no separate frontend build step — `client/public` is served as static files directly by Express, so you only ever run **one** server.

---

## 6. MongoDB Setup

### Option A — Local MongoDB
1. Install MongoDB Community Edition for your OS.
2. Start the MongoDB service (e.g. `mongod` or via your OS's service manager).
3. In `server/.env`, set:
   ```
   MONGO_URI=mongodb://127.0.0.1:27017/socialmedia
   ```

### Option B — MongoDB Atlas (cloud, free tier)
1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create a database user and whitelist your IP (or `0.0.0.0/0` for testing).
3. Copy the connection string and put it in `server/.env`:
   ```
   MONGO_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/socialmedia
   ```

### Seeding dummy data
```bash
cd server
npm run seed
```
This creates 5 dummy users (**alice, bob, carol, dave, emma** — all with password `password123`), a handful of posts per user, comments, likes, and follow relationships, so you can test the app immediately without manually creating accounts.

**Collections created:** `users`, `posts`, `comments`, `follows`.

---

## 7. API Endpoints

Base URL: `http://localhost:5000/api`

### Auth
| Method | Endpoint             | Access  | Description                    |
|--------|----------------------|---------|--------------------------------|
| POST   | `/auth/register`     | Public  | Register a new user            |
| POST   | `/auth/login`        | Public  | Login with email/username + password |
| POST   | `/auth/logout`       | Private | Logout (client discards token) |
| GET    | `/auth/me`           | Private | Get the current logged-in user |

### Users
| Method | Endpoint                 | Access  | Description                          |
|--------|---------------------------|---------|--------------------------------------|
| GET    | `/users/:id`               | Public  | Get a user's public profile          |
| PUT    | `/users/me`                | Private | Edit your profile (bio, name, avatar)|
| GET    | `/users/me/dashboard`      | Private | Get your posts + statistics          |
| GET    | `/users/search/:query`     | Public  | Search users by username             |

### Posts
| Method | Endpoint             | Access  | Description                       |
|--------|----------------------|---------|------------------------------------|
| GET    | `/posts?page=&limit=`  | Public  | Get paginated home feed (latest first) |
| GET    | `/posts/:id`           | Public  | Get a single post                  |
| GET    | `/posts/user/:id`      | Public  | Get all posts by a specific user   |
| POST   | `/posts`               | Private | Create a post (multipart: `caption`, `image`) |
| PUT    | `/posts/:id`           | Private | Edit your own post                 |
| DELETE | `/posts/:id`           | Private | Delete your own post               |
| POST   | `/posts/:id/like`      | Private | Toggle like/unlike on a post       |

### Comments
| Method | Endpoint                     | Access  | Description                  |
|--------|-------------------------------|---------|-------------------------------|
| GET    | `/posts/:id/comments`          | Public  | Get all comments on a post   |
| POST   | `/posts/:id/comments`          | Private | Add a comment to a post      |
| DELETE | `/comments/:id`                | Private | Delete your own comment      |

### Follow
| Method | Endpoint                     | Access  | Description                    |
|--------|-------------------------------|---------|----------------------------------|
| POST   | `/follow/:id`                  | Private | Follow a user                  |
| DELETE | `/follow/:id`                  | Private | Unfollow a user                |
| GET    | `/follow/:id/followers`        | Public  | List a user's followers        |
| GET    | `/follow/:id/following`        | Public  | List who a user is following   |

All `Private` routes require a header: `Authorization: Bearer <token>`.

---

## 8. Dummy Test Accounts

After running `npm run seed`:

| Username | Email               | Password      |
|----------|----------------------|----------------|
| alice    | alice@example.com    | password123    |
| bob      | bob@example.com      | password123    |
| carol    | carol@example.com    | password123    |
| dave     | dave@example.com     | password123    |
| emma     | emma@example.com     | password123    |

---

## 9. Future Improvements

- Real-time notifications (likes/comments/follows) via WebSockets or Socket.IO
- Direct messaging between users
- Post image optimization/resizing (e.g. Sharp) and cloud storage (S3/Cloudinary) instead of local disk
- Stories feature (24-hour ephemeral posts)
- Hashtags and a dedicated search/explore feed
- Refresh tokens + token blacklist for true server-side logout
- Rate limiting and stronger input validation/sanitization (e.g. `express-validator`)
- Unit/integration tests (Jest + Supertest)
- Pagination for comments and followers/following lists on very active accounts
- Email verification and password-reset flow

---

## 10. Author

Built as part of the **CodeAlpha Web Development Internship**.
