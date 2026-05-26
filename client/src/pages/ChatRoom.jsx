import React, { useEffect, useState, useContext, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { SocketContext } from '../context/SocketContext';
import { AuthContext } from '../context/AuthContext';
import { Hash, Send, Users, Circle, Sparkles } from 'lucide-react';

const ChatRoom = () => {
  const { socket, onlineUsers } = useContext(SocketContext);
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();

  // Get active room query param or default to general
  const queryParams = new URLSearchParams(location.search);
  const activeRoom = queryParams.get('room') || 'general';

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [typingUsers, setTypingUsers] = useState({}); // userId -> username
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const rooms = ['general', 'programming', 'random'];

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
  }, [user, navigate]);

  useEffect(() => {
    if (!socket) return;

    // Join new room
    socket.emit('room:join', activeRoom);

    // Fetch room history
    fetchMessageHistory();

    // Setup socket message listeners
    socket.on('message:new', (msg) => {
      if (msg.room === activeRoom) {
        setMessages((prev) => [...prev, msg]);
      }
    });

    // Setup typing indicator listener
    socket.on('typing:status', ({ userId, username, isTyping: userIsTyping }) => {
      setTypingUsers((prev) => {
        const copy = { ...prev };
        if (userIsTyping) {
          copy[userId] = username;
        } else {
          delete copy[userId];
        }
        return copy;
      });
    });

    // Cleanup when activeRoom or socket changes
    return () => {
      socket.emit('room:leave', activeRoom);
      socket.off('message:new');
      socket.off('typing:status');
      setMessages([]);
      setTypingUsers({});
    };
  }, [activeRoom, socket]);

  // Scroll to bottom on new messages
  useEffect(() => {
    scrollToBottom();
  }, [messages, typingUsers]);

  const fetchMessageHistory = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/chat/messages/${activeRoom}`);
      if (res.data.success) {
        setMessages(res.data.messages);
      }
    } catch (err) {
      console.error('Error fetching chat history:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputText.trim() || !socket) return;

    // Stop typing immediately on submit
    stopTyping();

    socket.emit('message:send', {
      room: activeRoom,
      text: inputText.trim()
    });

    setInputText('');
  };

  const handleInputChange = (e) => {
    setInputText(e.target.value);
    if (!socket) return;

    // Handle typing start
    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typing', { room: activeRoom, isTyping: true });
    }

    // Reset stop-typing timeout
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 2000);
  };

  const stopTyping = () => {
    if (isTyping && socket) {
      setIsTyping(false);
      socket.emit('typing', { room: activeRoom, isTyping: false });
    }
  };

  const switchRoom = (roomName) => {
    stopTyping();
    navigate(`/chat?room=${roomName}`);
  };

  const activeTypingList = Object.values(typingUsers);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 h-[80vh] flex gap-6">
      {/* Sidebar: Channels list */}
      <div className="w-60 shrink-0 hidden md:flex flex-col glass rounded-2xl p-4 shadow-lg border border-slate-800">
        <h3 className="text-sm font-semibold text-slate-400 px-2 mb-4 uppercase tracking-wider flex items-center gap-1.5">
          <Hash className="h-4 w-4 text-indigo-500" />
          Rooms
        </h3>
        <div className="space-y-1.5 flex-1 overflow-y-auto">
          {rooms.map((rm) => (
            <button
              key={rm}
              onClick={() => switchRoom(rm)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all flex items-center gap-1.5 ${
                activeRoom === rm
                  ? 'bg-indigo-600/10 border-l-2 border-indigo-500 text-indigo-400 font-medium'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <span>#</span>
              <span>{rm}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main chat layout */}
      <div className="flex-1 flex flex-col glass rounded-2xl shadow-xl border border-slate-800 overflow-hidden">
        {/* Chat header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/45">
          <div className="flex items-center space-x-2">
            <span className="text-indigo-400 font-semibold text-base">#</span>
            <span className="font-semibold text-slate-100 uppercase text-sm tracking-wide">{activeRoom}</span>
          </div>
          <div className="flex items-center space-x-1.5 md:hidden">
            <select
              value={activeRoom}
              onChange={(e) => switchRoom(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs px-2 py-1 outline-none focus:border-indigo-500"
            >
              {rooms.map(rm => (
                <option key={rm} value={rm}>#{rm}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Message Log */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full space-y-2">
              <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-indigo-500"></div>
              <p className="text-xs text-slate-500">Retrieving chat history...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 text-xs gap-1.5">
              <Sparkles className="h-5 w-5 text-indigo-500/60 animate-bounce" />
              <span>This is the beginning of the #{activeRoom} room. Send a message to get started!</span>
            </div>
          ) : (
            messages.map((msg) => {
              const isOwnMessage = msg.author?._id === user?._id;
              return (
                <div
                  key={msg._id}
                  className={`flex gap-3 max-w-lg ${isOwnMessage ? 'ml-auto flex-row-reverse' : ''}`}
                >
                  <img
                    src={msg.author?.avatarUrl}
                    alt="Avatar"
                    className="h-8 w-8 rounded-full border border-slate-800 shrink-0"
                  />
                  <div className="space-y-1">
                    <div className={`flex items-center gap-2 text-[10px] ${isOwnMessage ? 'justify-end' : ''}`}>
                      <span className="font-semibold text-slate-300">{msg.author?.username}</span>
                      <span className="text-slate-500">
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div
                      className={`p-3 rounded-2xl text-sm leading-relaxed ${
                        isOwnMessage
                          ? 'bg-indigo-600 text-white rounded-tr-none'
                          : 'bg-slate-950/40 text-slate-200 border border-slate-800/80 rounded-tl-none'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Live typing status indicators */}
        <div className="px-5 text-xs text-indigo-400 font-light italic h-5">
          {activeTypingList.length > 0 && (
            <span>
              {activeTypingList.join(', ')} {activeTypingList.length === 1 ? 'is' : 'are'} typing...
            </span>
          )}
        </div>

        {/* Input submission bar */}
        <form onSubmit={handleSend} className="p-4 border-t border-slate-800 flex gap-3 bg-slate-950/20">
          <input
            type="text"
            placeholder={`Message #${activeRoom}...`}
            value={inputText}
            onChange={handleInputChange}
            className="flex-1 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
          />
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl p-2.5 hover:scale-105 active:scale-95 transition-all shadow-md shadow-indigo-600/15"
          >
            <Send className="h-4.5 w-4.5" />
          </button>
        </form>
      </div>

      {/* Sidebar: Online list */}
      <div className="w-56 shrink-0 hidden lg:flex flex-col glass rounded-2xl p-4 shadow-lg border border-slate-800">
        <h3 className="text-sm font-semibold text-slate-400 px-2 mb-4 uppercase tracking-wider flex items-center gap-1.5">
          <Users className="h-4 w-4 text-emerald-500" />
          Online Users ({onlineUsers.length})
        </h3>
        <div className="space-y-3 flex-1 overflow-y-auto px-1">
          {onlineUsers.length === 0 ? (
            <div className="text-center py-6 text-slate-600 text-xs">No users online</div>
          ) : (
            onlineUsers.map((u) => (
              <div key={u.id} className="flex items-center space-x-2">
                <div className="relative">
                  <img src={u.avatarUrl} alt="Avatar" className="h-7 w-7 rounded-full border border-slate-800" />
                  <span className="absolute -bottom-0.5 -right-0.5 bg-emerald-500 border border-slate-900 h-2.5 w-2.5 rounded-full"></span>
                </div>
                <span className="text-xs text-slate-300 font-medium truncate">{u.username}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatRoom;
