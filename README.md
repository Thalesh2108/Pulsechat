# ⚡ PulseChat — Real-Time MERN Chat Application

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-4.8-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

PulseChat is a modern, high-performance, real-time messaging application built on the **MERN** stack (MongoDB, Express.js, React 19, Node.js) and **Socket.io**. It provides instant group communication through public channels, private 1-on-1 direct messaging, live online/offline presence tracking, and animated typing indicators.

---

## ✨ Features

- 🔐 **JWT & Bcrypt Security**: Password hashing with salt rounds and token-based REST & WebSocket handshake authentication.
- 💬 **Public Channels**: Default `#General` public room created automatically on server initialization.
- 🔒 **Direct Messaging (1-on-1 DMs)**: Private end-to-end user-to-user channels with auto-provisioned room identifiers.
- 🟢 **Live Online/Offline Presence**: Instant broadcast updates when users connect or disconnect.
- ✍️ **Typing Indicators**: Real-time typing indicators with auto-clearing timeouts.
- 📜 **Message History**: Automatic persistent storage of messages in MongoDB with chronological retrieval.
- 💾 **Dual Database Engine**: Connects to local MongoDB with an automatic fallback to an in-memory database (`mongodb-memory-server`) if local MongoDB is offline.
- 🎨 **Modern Dark UI**: Designed with Tailwind CSS 4, smooth gradients, glassmorphism, responsive drawer panels, and Lucide Icons.

---

## 🛠️ Tech Stack

### **Frontend**
- **React 19** & **Vite 6**
- **React Router DOM 7**
- **Socket.io-client 4.8**
- **Tailwind CSS 4**
- **Lucide React Icons**

### **Backend**
- **Node.js** & **Express.js**
- **Socket.io 4.8**
- **MongoDB & Mongoose 8**
- **MongoDB Memory Server** (Fallback)
- **JSON Web Tokens (`jsonwebtoken`)** & **Bcrypt.js**

---

## 📂 Project Structure

```
├── client/                 # React 19 + Vite Frontend
│   ├── src/
│   │   ├── components/     # ChatRoom, RoomList, OnlineUsers, PrivateChat, TypingIndicator
│   │   ├── context/        # AuthContext, SocketContext
│   │   ├── pages/          # Login, Signup, Chat
│   │   ├── App.jsx         # App routing & protected route wrappers
│   │   └── config.js       # Base API & Socket URL configurations
│
└── server/                 # Node.js + Express + Socket.io Backend
    ├── middleware/         # Express JWT verification middleware
    ├── models/             # User, Room, Message Mongoose schemas
    ├── routes/             # Authentication & Room REST endpoints
    ├── socket/             # Socket.io event handling & JWT handshake
    └── server.js           # Express app & MongoDB connection setup
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** (v18 or higher recommended)
- **MongoDB** (Optional: local instance running on `mongodb://127.0.0.1:27017/chatapp`, fallback in-memory database will launch if not found)

### 2. Clone the Repository
```bash
git clone https://github.com/Thalesh2108/Pulsechat.git
cd Pulsechat
```

### 3. Server Setup & Start
```bash
cd server
npm install
npm run dev
```
*The backend server will run on `http://localhost:5000`.*

### 4. Client Setup & Start
```bash
# Open a new terminal tab/window
cd client
npm install
npm run dev
```
*The frontend application will run on `http://localhost:5173`.*

---

## 🔌 API & Socket Events Overview

### **REST API Endpoints**
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Register a new user | ❌ |
| `POST` | `/api/auth/login` | Authenticate user & receive JWT | ❌ |
| `GET` | `/api/auth/me` | Fetch current logged-in user details | 🔑 Yes |
| `GET` | `/api/rooms` | Get list of public and user's private channels | 🔑 Yes |
| `POST` | `/api/rooms/private` | Get or create a 1-on-1 private room | 🔑 Yes |
| `GET` | `/api/rooms/:roomId/messages` | Load recent 50 messages for a room | 🔑 Yes |
| `GET` | `/api/rooms/users` | Fetch list of registered users | 🔑 Yes |

### **Socket.io Events**
- **Client Emits**: `join-room`, `send-message`, `private-message`, `typing`, `stop-typing`
- **Server Emits**: `room-messages`, `new-message`, `user-online`, `user-offline`, `online-users-list`, `user-typing`, `user-stop-typing`

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.
