# Node.js Auth, Security & Env Guide (`dotenv`, `helmet`, `cors`, `jwt`)

This guide covers the essential packages and patterns for securing a Node.js (Express) API:
*   **`dotenv`**: Loads environment variables from a `.env` file into `process.env` so secrets aren't hardcoded.
*   **`helmet`**: Secures Express apps by setting various HTTP security headers automatically.
*   **`cors`**: Controls which external domains (origins) are allowed to access your API.
*   **`jsonwebtoken` (JWT)**: Creates and verifies signed tokens for stateless user sessions.
*   **Authentication**: Verifying **who** the user is (e.g., logging in with credentials or verifying a JWT).
*   **Authorization**: Verifying **what** the user is allowed to do (e.g., checking if their role is `admin`).

## Important Functions & Concepts Quick Reference

| Package / Concept | Function / Middleware | Description |
| :--- | :--- | :--- |
| **`dotenv`** | `dotenv.config()` | Reads the `.env` file and attaches key-value pairs to `process.env`. Call this at the very top of your entry file. |
| **`helmet`** | `app.use(helmet())` | Express middleware that sets secure HTTP headers (protects against XSS, clickjacking, sniffing, etc.). |
| **`cors`** | `app.use(cors(options))` | Express middleware that enables Cross-Origin Resource Sharing and restricts allowed origins/methods. |
| **`jsonwebtoken`** | `jwt.sign(payload, secret, options)` | Generates a signed JWT string (e.g., with `{ expiresIn: '1h' }`). |
| **`jsonwebtoken`** | `jwt.verify(token, secret)` | Verifies a token's signature and expiration, returning the decoded payload (or throwing an error). |
| **Authentication** | `authenticateToken(req, res, next)` | Custom middleware that reads the `Authorization: Bearer <token>` header and validates the user's identity. |
| **Authorization** | `authorizeRoles(...roles)` | Custom middleware that checks if the authenticated user's role has permission to access a route. |

## Setup

1. Install the required packages:
```bash
npm install express dotenv helmet cors jsonwebtoken
```

2. Create a `.env` file in your project root:
```env
PORT=3000
JWT_SECRET=super_secret_key_change_in_production
ALLOWED_ORIGIN=http://localhost:5173
```

## Complete Single-File Example

Save this as `auth-server.js` and run it with `node auth-server.js`.

```javascript
// auth-server.js
// Run with: node auth-server.js

// 1. DOTENV: Load environment variables FIRST before any other code uses them
require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_dev_secret';

// 2. HELMET: Add security-related HTTP headers to every response
app.use(helmet());

// 3. CORS: Restrict which frontend domains can call this API
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173', // Allowed frontend URL
  methods: ['GET', 'POST', 'PUT', 'DELETE'],                     // Allowed HTTP methods
  allowedHeaders: ['Content-Type', 'Authorization'],             // Allowed headers
  credentials: true                                              // Allow cookies/auth headers
}));

// Built-in Express middleware to parse incoming JSON request bodies
app.use(express.json());

// Mock user database (In production, ALWAYS hash passwords with bcrypt or argon2!)
const users = [
  { id: 1, username: 'alice', password: 'password123', role: 'user' },
  { id: 2, username: 'bob', password: 'adminpassword', role: 'admin' }
];

// ==========================================
// MIDDLEWARE: AUTHENTICATION (Who are you?)
// ==========================================
function authenticateToken(req, res, next) {
  // Expected header format: "Authorization: Bearer <token>"
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  // 401 Unauthorized: No token provided
  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    // Verify token signature and expiration using the secret key
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // Attach decoded user info (id, username, role) to the request
    next();             // Proceed to the next middleware or route handler
  } catch (err) {
    // 403 Forbidden: Token is invalid or expired
    return res.status(403).json({ error: 'Invalid or expired token.' });
  }
}

// ==========================================
// MIDDLEWARE: AUTHORIZATION (What can you do?)
// ==========================================
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    // Ensure req.user exists (authenticateToken must run before this)
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden. You do not have permission to access this resource.'
      });
    }
    next(); // User has the required role; proceed
  };
}

// ==========================================
// ROUTES
// ==========================================

// Public Route (No authentication required)
app.get('/public', (req, res) => {
  res.json({ message: 'This is a public endpoint anyone can access.' });
});

// Login Route (Authentication: Verify credentials & issue a JWT)
app.post('/login', (req, res) => {
  const { username, password } = req.body;

  // Find user and validate credentials
  const user = users.find((u) => u.username === username && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  // Create the JWT payload (never include sensitive data like passwords here)
  const payload = {
    id: user.id,
    username: user.username,
    role: user.role
  };

  // Sign the token with an expiration time
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });

  res.json({
    message: 'Login successful',
    token
  });
});

// Protected Route (Requires Authentication ONLY - any logged-in user)
app.get('/profile', authenticateToken, (req, res) => {
  res.json({
    message: 'Welcome to your profile!',
    user: req.user
  });
});

// Admin-Only Route (Requires Authentication AND Authorization)
app.get('/admin', authenticateToken, authorizeRoles('admin'), (req, res) => {
  res.json({
    message: 'Welcome to the Admin Dashboard!',
    user: req.user
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Secure server running on http://localhost:${PORT}`);
});
```