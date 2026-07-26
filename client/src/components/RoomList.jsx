import React from 'react';
import { Hash, MessageSquare, Plus, Lock } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

const RoomList = ({ rooms, currentRoom, onSelectRoom }) => {
  const { user } = useAuth();
  const { onlineUserIds } = useSocket();

  const publicRooms = rooms.filter((r) => !r.isPrivate);
  const privateRooms = rooms.filter((r) => r.isPrivate);

  const getPrivateRoomTitle = (room) => {
    if (!room.members || room.members.length === 0) return 'Direct Message';
    const otherMember = room.members.find((m) => m._id !== user?._id);
    return otherMember ? otherMember.username : 'Direct Message';
  };

  const isOtherUserOnline = (room) => {
    const otherMember = room.members?.find((m) => m._id !== user?._id);
    return otherMember ? onlineUserIds.includes(otherMember._id) : false;
  };

  return (
    <div className="flex flex-col space-y-6">
      {/* Public Rooms Section */}
      <div>
        <div className="flex items-center justify-between px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <span>Public Channels</span>
        </div>
        <div className="space-y-1">
          {publicRooms.map((room) => {
            const isActive = currentRoom?._id === room._id;
            return (
              <button
                key={room._id}
                onClick={() => onSelectRoom(room)}
                className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl transition-all text-sm font-medium ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/20'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${isActive ? 'bg-white/20' : 'bg-slate-800 text-indigo-400'}`}>
                  <Hash className="w-4 h-4" />
                </div>
                <span className="truncate">{room.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Private Messages Section */}
      {privateRooms.length > 0 && (
        <div>
          <div className="flex items-center justify-between px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Direct Messages</span>
          </div>
          <div className="space-y-1">
            {privateRooms.map((room) => {
              const isActive = currentRoom?._id === room._id;
              const title = getPrivateRoomTitle(room);
              const isOnline = isOtherUserOnline(room);

              return (
                <button
                  key={room._id}
                  onClick={() => onSelectRoom(room)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all text-sm font-medium ${
                    isActive
                      ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-purple-500/20'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-3 truncate">
                    <div className="relative flex-shrink-0">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs uppercase ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-purple-400'
                      }`}>
                        {title.charAt(0)}
                      </div>
                      <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${
                        isOnline ? 'bg-emerald-500' : 'bg-slate-600'
                      }`} />
                    </div>
                    <span className="truncate">{title}</span>
                  </div>
                  <Lock className={`w-3.5 h-3.5 opacity-50 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomList;
