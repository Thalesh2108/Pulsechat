import React from 'react';
import { MessageCircle, Circle } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

const OnlineUsers = ({ allUsers, onStartPrivateChat }) => {
  const { user: currentUser } = useAuth();
  const { onlineUserIds } = useSocket();

  const formatLastSeen = (dateString) => {
    if (!dateString) return 'Offline';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex flex-col space-y-3">
      <div className="flex items-center justify-between px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
        <span>Users</span>
        <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full text-[10px] font-bold">
          {onlineUserIds.length} Online
        </span>
      </div>

      <div className="space-y-1">
        {allUsers.length === 0 ? (
          <p className="px-3 py-2 text-xs text-slate-500 italic">No other users found</p>
        ) : (
          allUsers.map((u) => {
            const isOnline = onlineUserIds.includes(u._id);

            return (
              <div
                key={u._id}
                className="group flex items-center justify-between px-3 py-2 rounded-xl transition-all hover:bg-slate-800/50"
              >
                <div className="flex items-center space-x-3 truncate">
                  <div className="relative flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-800 to-slate-700 border border-slate-700/80 flex items-center justify-center font-bold text-xs text-indigo-300">
                      {u.username.charAt(0).toUpperCase()}
                    </div>
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${
                        isOnline ? 'bg-emerald-500 ring-2 ring-emerald-500/20' : 'bg-slate-600'
                      }`}
                    />
                  </div>
                  <div className="flex flex-col truncate">
                    <span className="text-xs font-semibold text-slate-200 truncate group-hover:text-white">
                      {u.username}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {isOnline ? 'Active now' : formatLastSeen(u.lastSeen)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onStartPrivateChat(u._id)}
                  title={`Start private chat with ${u.username}`}
                  className="p-1.5 rounded-lg bg-indigo-600/10 text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all opacity-80 group-hover:opacity-100"
                >
                  <MessageCircle className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default OnlineUsers;
