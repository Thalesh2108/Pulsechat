import React, { useState, useEffect, useRef } from 'react';
import { Send, Hash, Lock, Menu, Users, MessageSquare } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import TypingIndicator from './TypingIndicator';

const ChatRoom = ({ room, messages, onToggleSidebar, onToggleUsers }) => {
  const { user } = useAuth();
  const { sendMessage, typingUsers, sendTyping, sendStopTyping, onlineUserIds } = useSocket();
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom whenever messages change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, typingUsers]);

  const handleInputChange = (e) => {
    setInputText(e.target.value);
    if (e.target.value.trim().length > 0) {
      sendTyping();
    } else {
      sendStopTyping();
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    sendMessage(inputText);
    setInputText('');
  };

  // Resolve title for header
  const getRoomTitle = () => {
    if (!room) return 'Select a Chat';
    if (!room.isPrivate) return room.name;
    const otherMember = room.members?.find((m) => m._id !== user?._id);
    return otherMember ? otherMember.username : room.name || 'Direct Message';
  };

  const isOtherMemberOnline = () => {
    if (!room || !room.isPrivate) return false;
    const otherMember = room.members?.find((m) => m._id !== user?._id);
    return otherMember ? onlineUserIds.includes(otherMember._id) : false;
  };

  const formatTimestamp = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!room) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-950">
        <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center mb-4 text-indigo-400">
          <MessageSquare className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">Welcome to PulseChat</h3>
        <p className="text-sm text-slate-400 max-w-sm">
          Select a public channel or a direct message conversation from the sidebar to start messaging.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 overflow-hidden">
      {/* Room Header */}
      <div className="h-16 px-4 md:px-6 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md flex items-center justify-between flex-shrink-0">
        <div className="flex items-center space-x-3">
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700/80 flex items-center justify-center text-indigo-400 font-bold">
              {room.isPrivate ? <Lock className="w-5 h-5" /> : <Hash className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-white capitalize">{getRoomTitle()}</h2>
                {room.isPrivate && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isOtherMemberOnline() ? 'bg-emerald-500' : 'bg-slate-600'
                    }`}
                  />
                )}
              </div>
              <p className="text-xs text-slate-400">
                {room.isPrivate
                  ? isOtherMemberOnline()
                    ? 'Active Direct Message'
                    : 'Offline Direct Message'
                  : 'Public Channel • Anyone can join'}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={onToggleUsers}
          className="lg:hidden p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
          title="Toggle Users"
        >
          <Users className="w-5 h-5" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-12">
            <MessageSquare className="w-12 h-12 opacity-30 mb-3" />
            <p className="text-sm font-medium text-slate-400">No messages in this chat yet</p>
            <p className="text-xs text-slate-600 mt-1">Be the first to send a message!</p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.sender?._id === user?._id || msg.sender === user?._id;
            const senderName = msg.sender?.username || 'Unknown';

            return (
              <div
                key={msg._id || idx}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group`}
              >
                <div className="flex items-baseline space-x-2 mb-1 px-1">
                  {!isMe && (
                    <span className="text-xs font-semibold text-indigo-400">
                      {senderName}
                    </span>
                  )}
                  <span className="text-[10px] text-slate-500">
                    {formatTimestamp(msg.createdAt)}
                  </span>
                </div>

                <div
                  className={`max-w-[85%] md:max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words shadow-sm ${
                    isMe
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-br-none shadow-indigo-500/10'
                      : 'bg-slate-800/90 text-slate-100 border border-slate-700/60 rounded-bl-none'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Stage 6: Typing Indicator */}
      <TypingIndicator typingUsers={typingUsers} />

      {/* Message Input Bar */}
      <div className="p-3 md:p-4 bg-slate-900/80 border-t border-slate-800/80 backdrop-blur-md flex-shrink-0">
        <form onSubmit={handleSend} className="flex items-center space-x-2">
          <input
            type="text"
            placeholder={`Message ${room.isPrivate ? '@' + getRoomTitle() : '#' + getRoomTitle()}...`}
            value={inputText}
            onChange={handleInputChange}
            className="flex-1 px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="px-4 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-medium hover:from-indigo-500 hover:to-violet-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md shadow-indigo-500/20 flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatRoom;
