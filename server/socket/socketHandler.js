import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Room from '../models/Room.js';
import Message from '../models/Message.js';

/**
 * In-memory map to keep track of active online users.
 * Key: userId string -> Value: socketId string
 */
const onlineUsersMap = new Map();

/**
 * Initializes Socket.io middleware and event handlers.
 * @param {import('socket.io').Server} io - Socket.io server instance
 */
export const setupSocket = (io) => {

  // ==========================================
  // STAGE 2: SOCKET HANDSHAKE JWT AUTH
  // ==========================================
  // Intercept every incoming connection request and verify the JWT token
  io.use(async (socket, next) => {
    try {
      // Token can be passed in socket.handshake.auth.token or headers
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];

      if (!token) {
        return next(new Error('Authentication error: Token missing'));
      }

      // Verify token signature and expiration
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');

      // Fetch user from database to ensure user account exists
      const user = await User.findById(decoded.id).select('-password');
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      // Attach user document details to socket session
      socket.user = user;
      next();
    } catch (err) {
      console.error('Socket Auth Error:', err.message);
      return next(new Error('Authentication error: Invalid or expired token'));
    }
  });

  // ==========================================
  // SOCKET CONNECTION & EVENT HANDLERS
  // ==========================================
  io.on('connection', async (socket) => {
    const userId = socket.user._id.toString();
    const username = socket.user.username;

    console.log(`🔌 User connected: ${username} (Socket ID: ${socket.id})`);

    // STAGE 4: ONLINE TRACKING & DB UPDATE
    // Store user connection in our in-memory online map
    onlineUsersMap.set(userId, socket.id);

    // Update user's online status in MongoDB
    try {
      await User.findByIdAndUpdate(userId, {
        isOnline: true,
        lastSeen: new Date(),
      });
    } catch (err) {
      console.error(`Failed to update online status for user ${userId}:`, err);
    }

    // Broadcast `user-online` event to all connected clients
    io.emit('user-online', {
      userId,
      username,
      isOnline: true,
    });

    // Send current list of online user IDs to the newly connected socket
    socket.emit('online-users-list', Array.from(onlineUsersMap.keys()));

    // Automatically join default "General" room on connect
    try {
      let defaultRoom = await Room.findOne({ name: 'General', isPrivate: false });
      if (defaultRoom) {
        socket.join(defaultRoom._id.toString());
      }
    } catch (err) {
      console.error('Error joining default room:', err);
    }

    // ==========================================
    // STAGE 3 & 5: ROOM & MESSAGING EVENTS
    // ==========================================

    /**
     * Handler: `join-room`
     * Allows a socket to subscribe to a room's socket channel and fetches last 50 messages
     */
    socket.on('join-room', async (roomId) => {
      try {
        if (!roomId) return;
        
        // Leave any previously joined room channels (except socket's personal id room)
        socket.rooms.forEach((room) => {
          if (room !== socket.id && room !== roomId) {
            socket.leave(room);
          }
        });

        // Join target room socket channel
        socket.join(roomId);
        console.log(`📡 User ${username} joined room: ${roomId}`);

        // Fetch last 50 messages from MongoDB for this room
        const messages = await Message.find({ room: roomId })
          .sort({ createdAt: -1 })
          .limit(50)
          .populate('sender', 'username isOnline lastSeen');

        // Send loaded messages back to the socket
        socket.emit('room-messages', {
          roomId,
          messages: messages.reverse(),
        });
      } catch (err) {
        console.error('Error in join-room handler:', err);
        socket.emit('error-message', 'Failed to join room');
      }
    });

    /**
     * Handler: `send-message`
     * Handles sending public/room messages, persists to DB, and broadcasts to room
     */
    socket.on('send-message', async ({ roomId, text }) => {
      try {
        if (!roomId || !text || !text.trim()) return;

        // Verify room exists
        const room = await Room.findById(roomId);
        if (!room) {
          return socket.emit('error-message', 'Room does not exist');
        }

        // Save message to MongoDB
        const newMsg = await Message.create({
          room: roomId,
          sender: socket.user._id,
          text: text.trim(),
        });

        // Populate sender info for frontend display
        const populatedMessage = await Message.findById(newMsg._id)
          .populate('sender', 'username isOnline lastSeen');

        // Broadcast to all sockets subscribed to this room channel
        io.to(roomId).emit('new-message', populatedMessage);
      } catch (err) {
        console.error('Error sending message:', err);
        socket.emit('error-message', 'Failed to send message');
      }
    });

    /**
     * Handler: `private-message`
     * Handles 1-on-1 direct messaging, creates or resolves private room, and targets recipient
     */
    socket.on('private-message', async ({ recipientId, text }) => {
      try {
        if (!recipientId || !text || !text.trim()) return;

        const currentUserId = socket.user._id;

        // Find or create private room between current user and recipient
        let room = await Room.findOne({
          isPrivate: true,
          members: { $all: [currentUserId, recipientId], $size: 2 }
        });

        if (!room) {
          const recipientUser = await User.findById(recipientId);
          if (!recipientUser) {
            return socket.emit('error-message', 'Recipient user not found');
          }

          room = await Room.create({
            isPrivate: true,
            name: `DM_${[currentUserId.toString(), recipientId.toString()].sort().join('_')}`,
            members: [currentUserId, recipientId]
          });
        }

        const roomIdStr = room._id.toString();

        // Ensure current socket is joined to room channel
        socket.join(roomIdStr);

        // If recipient is online, make recipient socket join room channel as well
        const recipientSocketId = onlineUsersMap.get(recipientId.toString());
        if (recipientSocketId) {
          const recipientSocket = io.sockets.sockets.get(recipientSocketId);
          if (recipientSocket) {
            recipientSocket.join(roomIdStr);
          }
        }

        // Save private message in MongoDB
        const newMsg = await Message.create({
          room: room._id,
          sender: currentUserId,
          text: text.trim(),
        });

        const populatedMessage = await Message.findById(newMsg._id)
          .populate('sender', 'username isOnline lastSeen');

        // Broadcast message to room channel (includes sender & recipient if joined)
        io.to(roomIdStr).emit('new-message', populatedMessage);

        // Also emit notification directly to recipient if online
        if (recipientSocketId) {
          io.to(recipientSocketId).emit('private-notification', {
            roomId: roomIdStr,
            sender: socket.user,
            text: text.trim(),
          });
        }
      } catch (err) {
        console.error('Error sending private message:', err);
        socket.emit('error-message', 'Failed to send private message');
      }
    });

    // ==========================================
    // STAGE 6: TYPING INDICATORS
    // ==========================================

    /**
     * Handler: `typing`
     * Notifies other room members that this user is typing
     */
    socket.on('typing', ({ roomId }) => {
      if (!roomId) return;
      socket.to(roomId).emit('user-typing', {
        roomId,
        userId,
        username,
      });
    });

    /**
     * Handler: `stop-typing`
     * Notifies other room members that user stopped typing
     */
    socket.on('stop-typing', ({ roomId }) => {
      if (!roomId) return;
      socket.to(roomId).emit('user-stop-typing', {
        roomId,
        userId,
        username,
      });
    });

    // ==========================================
    // DISCONNECTION HANDLER
    // ==========================================
    socket.on('disconnect', async (reason) => {
      console.log(`❌ User disconnected: ${username} (${reason})`);

      // Remove user from online in-memory map
      onlineUsersMap.delete(userId);

      const disconnectTime = new Date();

      // Update isOnline and lastSeen status in MongoDB
      try {
        await User.findByIdAndUpdate(userId, {
          isOnline: false,
          lastSeen: disconnectTime,
        });
      } catch (err) {
        console.error(`Failed to update offline status for user ${userId}:`, err);
      }

      // Broadcast user-offline event to remaining connected sockets
      io.emit('user-offline', {
        userId,
        username,
        isOnline: false,
        lastSeen: disconnectTime,
      });
    });

  });
};
