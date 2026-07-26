import React, { useState } from 'react';
import { User, MessageSquare, X } from 'lucide-react';
import { useSocket } from '../context/SocketContext';

const PrivateChatModal = ({ isOpen, onClose, users, onSelectUser }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const { onlineUserIds } = useSocket();

  if (!isOpen) return null;

  const filteredUsers = users.filter((u) =>
    u.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-semibold text-white">Start 1-on-1 Private Chat</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-slate-800/60">
          <input
            type="text"
            placeholder="Search user by username..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
          />
        </div>

        {/* User list */}
        <div className="max-h-72 overflow-y-auto p-2 space-y-1">
          {filteredUsers.length === 0 ? (
            <p className="text-center py-6 text-sm text-slate-500">No users found</p>
          ) : (
            filteredUsers.map((u) => {
              const isOnline = onlineUserIds.includes(u._id);
              return (
                <button
                  key={u._id}
                  onClick={() => {
                    onSelectUser(u._id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-800/70 transition-all text-left group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs text-indigo-400 border border-slate-700">
                        {u.username.charAt(0).toUpperCase()}
                      </div>
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${
                          isOnline ? 'bg-emerald-500' : 'bg-slate-600'
                        }`}
                      />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-slate-200 group-hover:text-white">
                        {u.username}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {isOnline ? 'Online now' : 'Offline'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-indigo-400 group-hover:underline">
                    Chat
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default PrivateChatModal;
