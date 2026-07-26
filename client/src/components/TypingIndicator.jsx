import React from 'react';

const TypingIndicator = ({ typingUsers }) => {
  const userNames = Object.values(typingUsers);

  if (userNames.length === 0) return null;

  let text = '';
  if (userNames.length === 1) {
    text = `${userNames[0]} is typing...`;
  } else if (userNames.length === 2) {
    text = `${userNames[0]} and ${userNames[1]} are typing...`;
  } else {
    text = `${userNames[0]} and ${userNames.length - 1} others are typing...`;
  }

  return (
    <div className="flex items-center space-x-2 px-4 py-2 text-xs text-indigo-300 italic bg-slate-900/60 backdrop-blur-sm border-t border-slate-800/60 animate-fade-in">
      <div className="flex space-x-1 items-center">
        <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full dot-1"></span>
        <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full dot-2"></span>
        <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full dot-3"></span>
      </div>
      <span>{text}</span>
    </div>
  );
};

export default TypingIndicator;
