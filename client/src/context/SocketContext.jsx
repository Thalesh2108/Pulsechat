import React, { createContext, useState, useEffect, useContext, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { SOCKET_URL } from '../config';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { token, user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState({}); // { [userId]: username }
  const typingTimeoutRef = useRef(null);

  // Initialize socket connection when token is available
  useEffect(() => {
    if (!token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    console.log('⚡ Initializing socket connection to:', SOCKET_URL);

    // Stage 2: Pass token in handshake auth payload
    const newSocket = io(SOCKET_URL, {
      auth: { token },
      autoConnect: true,
    });

    newSocket.on('connect', () => {
      console.log('✅ Socket connected successfully, socket id:', newSocket.id);
      setIsConnected(true);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason);
      setIsConnected(false);
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      setIsConnected(false);
    });

    // Stage 4: Online/offline tracking listeners
    newSocket.on('online-users-list', (userArray) => {
      setOnlineUserIds(userArray);
    });

    newSocket.on('user-online', ({ userId }) => {
      setOnlineUserIds((prev) => Array.from(new Set([...prev, userId])));
    });

    newSocket.on('user-offline', ({ userId }) => {
      setOnlineUserIds((prev) => prev.filter((id) => id !== userId));
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [token]);

  // Handle room message events
  useEffect(() => {
    if (!socket) return;

    // Received last 50 loaded messages when joining a room
    const handleRoomMessages = ({ roomId, messages: loadedMessages }) => {
      if (currentRoom && currentRoom._id === roomId) {
        setMessages(loadedMessages);
      }
    };

    // Received real-time new message
    const handleNewMessage = (msg) => {
      if (currentRoom && msg.room === currentRoom._id) {
        setMessages((prev) => {
          // Avoid duplicate messages if already present
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      }
    };

    // Stage 6: Typing indicators
    const handleUserTyping = ({ roomId, userId, username }) => {
      if (currentRoom && roomId === currentRoom._id && userId !== user?._id) {
        setTypingUsers((prev) => ({ ...prev, [userId]: username }));
      }
    };

    const handleUserStopTyping = ({ roomId, userId }) => {
      if (currentRoom && roomId === currentRoom._id) {
        setTypingUsers((prev) => {
          const updated = { ...prev };
          delete updated[userId];
          return updated;
        });
      }
    };

    socket.on('room-messages', handleRoomMessages);
    socket.on('new-message', handleNewMessage);
    socket.on('user-typing', handleUserTyping);
    socket.on('user-stop-typing', handleUserStopTyping);

    return () => {
      socket.off('room-messages', handleRoomMessages);
      socket.off('new-message', handleNewMessage);
      socket.off('user-typing', handleUserTyping);
      socket.off('user-stop-typing', handleUserStopTyping);
    };
  }, [socket, currentRoom, user?._id]);

  // Helper to join a specific room
  const joinRoom = useCallback(
    (room) => {
      if (!socket || !room) return;
      setCurrentRoom(room);
      setMessages([]);
      setTypingUsers({});
      socket.emit('join-room', room._id);
    },
    [socket]
  );

  // Helper to send message in current room
  const sendMessage = useCallback(
    (text) => {
      if (!socket || !currentRoom || !text.trim()) return;
      socket.emit('send-message', {
        roomId: currentRoom._id,
        text: text.trim(),
      });
      // Clear typing status on send
      sendStopTyping();
    },
    [socket, currentRoom]
  );

  // Helper to send private 1-on-1 message
  const sendPrivateMessage = useCallback(
    (recipientId, text) => {
      if (!socket || !recipientId || !text.trim()) return;
      socket.emit('private-message', { recipientId, text: text.trim() });
      sendStopTyping();
    },
    [socket]
  );

  // Helper to emit typing event
  const sendTyping = useCallback(() => {
    if (!socket || !currentRoom) return;
    socket.emit('typing', { roomId: currentRoom._id });

    // Auto clear typing trigger after ~2 seconds of inactivity
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendStopTyping();
    }, 2000);
  }, [socket, currentRoom]);

  // Helper to emit stop-typing event
  const sendStopTyping = useCallback(() => {
    if (!socket || !currentRoom) return;
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    socket.emit('stop-typing', { roomId: currentRoom._id });
  }, [socket, currentRoom]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        onlineUserIds,
        currentRoom,
        setCurrentRoom,
        messages,
        setMessages,
        typingUsers,
        joinRoom,
        sendMessage,
        sendPrivateMessage,
        sendTyping,
        sendStopTyping,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
