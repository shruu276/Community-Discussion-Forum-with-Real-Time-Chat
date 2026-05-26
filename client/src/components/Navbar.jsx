import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Bell, LogOut, MessageSquare, PlusCircle, LayoutDashboard, Shield } from 'lucide-react';
import axios from 'axios';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const res = await axios.get(`${API_URL}/notifications`);
      if (res.data.success) {
        setNotifications(res.data.notifications);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err.message);
    }
  };

  const markAsRead = async () => {
    try {
      await axios.put(`${API_URL}/notifications/read`);
      setNotifications(prev => prev.map(n => ({ ...n, seen: true })));
    } catch (err) {
      console.error('Error marking notifications read:', err.message);
    }
  };

  const handleNotificationClick = () => {
    setShowNotifications(!showNotifications);
    if (!showNotifications && notifications.some(n => !n.seen)) {
      markAsRead();
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const unreadCount = notifications.filter(n => !n.seen).length;

  return (
    <nav className="glass sticky top-0 z-50 w-full px-6 py-4 flex items-center justify-between shadow-lg">
      <div className="flex items-center space-x-2">
        <MessageSquare className="h-7 w-7 text-indigo-500" />
        <Link to="/" className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-400 to-purple-500 bg-clip-text text-transparent">
          CommuNet
        </Link>
      </div>

      {user ? (
        <div className="flex items-center space-x-6">
          <Link
            to="/"
            className="flex items-center space-x-1 text-slate-300 hover:text-indigo-400 transition-colors"
          >
            <LayoutDashboard className="h-4 w-4" />
            <span className="text-sm font-medium hidden sm:inline">Discussions</span>
          </Link>

          <Link
            to="/chat"
            className="flex items-center space-x-1 text-slate-300 hover:text-indigo-400 transition-colors"
          >
            <MessageSquare className="h-4 w-4" />
            <span className="text-sm font-medium hidden sm:inline">Live Chat</span>
          </Link>

          <Link
            to="/create-post"
            className="flex items-center space-x-1 bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-all shadow-md shadow-indigo-600/20"
          >
            <PlusCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Ask Question</span>
          </Link>

          {/* Notifications Trigger */}
          <div className="relative">
            <button
              onClick={handleNotificationClick}
              className="relative p-2 text-slate-400 hover:text-indigo-400 hover:bg-slate-800/50 rounded-lg transition-all"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-rose-500 text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-3 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-2 z-50 text-slate-200">
                <div className="px-3 py-2 border-b border-slate-800 flex justify-between items-center">
                  <span className="font-semibold text-sm">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="text-xs text-indigo-400">{unreadCount} new</span>
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto mt-1 space-y-1">
                  {notifications.length === 0 ? (
                    <div className="text-center py-6 text-slate-500 text-xs">
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map(notif => (
                      <div
                        key={notif._id}
                        className={`p-2.5 rounded-lg text-xs flex flex-col gap-1 transition-all ${
                          notif.seen ? 'bg-transparent hover:bg-slate-800/40' : 'bg-slate-800/30 border-l-2 border-indigo-500'
                        }`}
                      >
                        <div className="flex items-center space-x-1.5">
                          <img
                            src={notif.sender?.avatarUrl}
                            alt="Avatar"
                            className="h-5 w-5 rounded-full"
                          />
                          <span className="font-semibold">{notif.sender?.username}</span>
                          <span className="text-slate-400">
                            {notif.kind === 'reply' ? 'replied to your post' : 'interacted with you'}
                          </span>
                        </div>
                        {notif.post && (
                          <Link
                            to={`/post/${notif.post._id}`}
                            onClick={() => setShowNotifications(false)}
                            className="text-indigo-400 hover:underline line-clamp-1 pl-6"
                          >
                            "{notif.post.title}"
                          </Link>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Card */}
          <div className="flex items-center space-x-3 border-l border-slate-800 pl-4">
            <img
              src={user.avatarUrl}
              alt={user.username}
              className="h-8 w-8 rounded-full border border-indigo-500/30"
            />
            <div className="hidden md:flex flex-col">
              <span className="text-sm font-semibold">{user.username}</span>
              <span className="text-[10px] text-slate-500 flex items-center gap-0.5">
                {user.role === 'ADMIN' && <Shield className="h-3 w-3 text-rose-500" />}
                {user.role === 'MOD' && <Shield className="h-3 w-3 text-amber-500" />}
                {user.role}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800/50 rounded-lg transition-all"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center space-x-4">
          <Link to="/login" className="text-sm font-medium text-slate-300 hover:text-indigo-400 transition-colors">
            Login
          </Link>
          <Link to="/register" className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-md shadow-indigo-600/20">
            Register
          </Link>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
