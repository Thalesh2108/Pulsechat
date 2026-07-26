import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { API_URL } from '../config';

import RoomList from '../components/RoomList';
import OnlineUsers from '../components/OnlineUsers';
import ChatRoom from '../components/ChatRoom';
import PrivateChatModal from '../components/PrivateChat';

import { LogOut, MessageSquarePlus, X, Shield, Sparkles } from 'lucide-react';

const Chat = () => {
  const { user, token, logout } = useAuth();
  const { currentRoom, joinRoom, messages } = useSocket();

  const [rooms, setRooms] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [isPrivateModalOpen, setIsPrivateModalOpen] = useState(false);

  // Mobile navigation visibility states
  const [showSidebar, setShowSidebar] = useState(false);
  const [showUsersPanel, setShowUsersPanel] = useState(false);

  // Fetch rooms list and users list
  const fetchRoomsAndUsers = async () => {
    try {
      setLoadingRooms(true);
      const [roomsRes, usersRes] = await Promise.all([
        fetch(`${API_URL}/api/rooms`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/rooms/users`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (roomsRes.ok) {
        const roomsData = await roomsRes.json();
        setRooms(roomsData);

        // Auto join default "General" room if no current room is selected
        if (!currentRoom && roomsData.length > 0) {
          const defaultGeneral = roomsData.find((r) => r.name === 'General') || roomsData[0];
          joinRoom(defaultGeneral);
        }
      }

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setAllUsers(usersData);
      }
    } catch (error) {
      console.error('Failed to load initial chat data:', error);
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchRoomsAndUsers();
    }
  }, [token]);

  // Handler for starting a 1-on-1 private chat with a target user ID
  const handleStartPrivateChat = async (targetUserId) => {
    try {
      const res = await fetch(`${API_URL}/api/rooms/private`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ targetUserId }),
      });

      if (!res.ok) {
        throw new Error('Failed to create/get private room');
      }

      const privateRoom = await res.json();

      // Add to local rooms state if not present
      setRooms((prev) => {
        if (prev.some((r) => r._id === privateRoom._id)) return prev;
        return [...prev, privateRoom];
      });

      // Join room via socket and select active room
      joinRoom(privateRoom);
      setShowSidebar(false);
      setShowUsersPanel(false);
    } catch (error) {
      console.error('Error starting private chat:', error);
    }
  };

  return (
    <div className="h-screen w-screen flex bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* LEFT SIDEBAR - ROOMS & NAVIGATION */}
      <div
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-slate-900 border-r border-slate-800/80 flex flex-col transition-transform duration-300 md:static md:translate-x-0 ${
          showSidebar ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* App Title & Header */}
        <div className="h-16 px-5 border-b border-slate-800/80 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-white tracking-wide">PulseChat</span>
          </div>

          <button
            onClick={() => setIsPrivateModalOpen(true)}
            className="p-2 rounded-xl bg-indigo-600/10 text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all"
            title="New Private Chat"
          >
            <MessageSquarePlus className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation & Room Lists */}
        <div className="flex-1 overflow-y-auto p-4">
          {loadingRooms ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-500">Loading rooms...</p>
            </div>
          ) : (
            <RoomList
              rooms={rooms}
              currentRoom={currentRoom}
              onSelectRoom={(room) => {
                joinRoom(room);
                setShowSidebar(false);
              }}
            />
          )}
        </div>

        {/* Current Logged In User Profile Bar */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-900/90 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-3 truncate">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-sm text-white shadow-inner">
                {user?.username?.charAt(0).toUpperCase()}
              </div>
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-900" />
            </div>
            <div className="flex flex-col truncate">
              <span className="text-sm font-semibold text-white truncate">
                {user?.username}
              </span>
              <span className="text-[10px] text-emerald-400 font-medium">Online</span>
            </div>
          </div>

          <button
            onClick={logout}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
            title="Sign Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* CENTER - CHAT ROOM WINDOW */}
      <ChatRoom
        room={currentRoom}
        messages={messages}
        onToggleSidebar={() => setShowSidebar(!showSidebar)}
        onToggleUsers={() => setShowUsersPanel(!showUsersPanel)}
      />

      {/* RIGHT PANEL - ONLINE USERS */}
      <div
        className={`fixed inset-y-0 right-0 z-40 w-64 bg-slate-900 border-l border-slate-800/80 flex flex-col transition-transform duration-300 lg:static lg:translate-x-0 ${
          showUsersPanel ? 'translate-x-0 shadow-2xl' : 'translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-800/80 flex items-center justify-between flex-shrink-0 lg:hidden">
          <span className="text-sm font-bold text-white">Users Panel</span>
          <button
            onClick={() => setShowUsersPanel(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <OnlineUsers
            allUsers={allUsers}
            onStartPrivateChat={handleStartPrivateChat}
          />
        </div>
      </div>

      {/* Backdrop overlay for mobile sidebar drawers */}
      {(showSidebar || showUsersPanel) && (
        <div
          onClick={() => {
            setShowSidebar(false);
            setShowUsersPanel(false);
          }}
          className="fixed inset-0 z-30 bg-slate-950/70 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Private Chat Picker Modal */}
      <PrivateChatModal
        isOpen={isPrivateModalOpen}
        onClose={() => setIsPrivateModalOpen(false)}
        users={allUsers}
        onSelectUser={handleStartPrivateChat}
      />
    </div>
  );
};

export default Chat;
