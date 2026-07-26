import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';

import authRoutes from './routes/auth.js';
import roomRoutes from './routes/rooms.js';
import { setupSocket } from './socket/socketHandler.js';
import Room from './models/Room.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Setup Socket.io with CORS configuration
const io = new Server(server, {
  cors: {
    origin: '*', // Allows connections from dev frontend
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date() });
});

// Setup Socket.io Event Handling
setupSocket(io);

// Connect to MongoDB & Start Server
const startServer = async () => {
  try {
    let mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chatapp';

    try {
      console.log(`Connecting to MongoDB at: ${mongoUri}...`);
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2000 });
      console.log('✅ Connected to MongoDB local instance.');
    } catch (err) {
      console.warn('⚠️ Could not connect to local MongoDB. Launching in-memory MongoDB server fallback...');
      const mongoServer = await MongoMemoryServer.create();
      mongoUri = mongoServer.getUri();
      await mongoose.connect(mongoUri);
      console.log('✅ Connected to MongoMemoryServer successfully!');
    }

    // Ensure default public room "General" exists
    let defaultRoom = await Room.findOne({ name: 'General', isPrivate: false });
    if (!defaultRoom) {
      await Room.create({
        name: 'General',
        isPrivate: false,
        members: [],
      });
      console.log('📢 Default public room "General" created.');
    }

    server.listen(PORT, () => {
      console.log(`🚀 Chat Server running on port ${PORT}`);
      console.log(`📡 Socket.io server ready for connections`);
    });
  } catch (error) {
    console.error('❌ Server startup error:', error);
    process.exit(1);
  }
};

startServer();
