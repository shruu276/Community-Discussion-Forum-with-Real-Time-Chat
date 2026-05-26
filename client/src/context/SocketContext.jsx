import React, { createContext, useState, useEffect, useContext } from 'react';
import { io } from 'socket.io-client';
import { AuthContext } from './AuthContext';

export const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { token, user } = useContext(AuthContext);
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);

  const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';

  useEffect(() => {
    if (!token || !user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      setOnlineUsers([]);
      return;
    }

    // Connect to WebSocket Server with JWT Authentication handshake
    const socketInstance = io(WS_URL, {
      auth: { token }
    });

    socketInstance.on('connect', () => {
      console.log('Connected to socket gateway with ID:', socketInstance.id);
    });

    // Receive the active users list from server
    socketInstance.on('users:list', (users) => {
      setOnlineUsers(users);
    });

    // Handle new user going online
    socketInstance.on('user:online', (newUser) => {
      setOnlineUsers((prev) => {
        // Prevent duplicate items
        if (prev.some((u) => u.id === newUser.id)) return prev;
        return [...prev, newUser];
      });
    });

    // Handle user going offline
    socketInstance.on('user:offline', (offlineUserId) => {
      setOnlineUsers((prev) => prev.filter((u) => u.id !== offlineUserId));
    });

    setSocket(socketInstance);

    // Clean up connections on unmount
    return () => {
      socketInstance.off('users:list');
      socketInstance.off('user:online');
      socketInstance.off('user:offline');
      socketInstance.disconnect();
    };
  }, [token, user]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
};
