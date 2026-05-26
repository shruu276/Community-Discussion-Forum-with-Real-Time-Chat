const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');

// Keep track of active connections: userId -> { username, avatarUrl, sockets: Set }
const onlineUsers = new Map();

module.exports = (io) => {
  // Authentication middleware for Socket.IO
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers['x-auth-token'];

      if (!token) {
        return next(new Error('Authentication error: Token required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey123');
      const user = await User.findById(decoded.id);

      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      // Attach user details to socket instance
      socket.user = {
        id: user._id.toString(),
        username: user.username,
        avatarUrl: user.avatarUrl,
        role: user.role
      };
      next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    
    // Add user to online list
    if (!onlineUsers.has(user.id)) {
      onlineUsers.set(user.id, {
        username: user.username,
        avatarUrl: user.avatarUrl,
        sockets: new Set([socket.id])
      });
      // Broadcast user went online to all connected sockets
      io.emit('user:online', {
        id: user.id,
        username: user.username,
        avatarUrl: user.avatarUrl
      });
    } else {
      onlineUsers.get(user.id).sockets.add(socket.id);
    }

    // Send active users list to the newly connected user
    const activeList = Array.from(onlineUsers.entries()).map(([id, data]) => ({
      id,
      username: data.username,
      avatarUrl: data.avatarUrl
    }));
    socket.emit('users:list', activeList);

    // Join a chat room channel
    socket.on('room:join', (room) => {
      socket.join(room);
      console.log(`User ${user.username} joined room: ${room}`);
    });

    // Leave a chat room channel
    socket.on('room:leave', (room) => {
      socket.leave(room);
      console.log(`User ${user.username} left room: ${room}`);
    });

    // Handle incoming chat messages
    socket.on('message:send', async ({ room, text }) => {
      try {
        if (!text || !text.trim()) return;

        // Save message to database
        const msg = await Message.create({
          room,
          author: user.id,
          text: text.trim(),
          type: 'TEXT'
        });

        const populatedMsg = await Message.findById(msg._id).populate(
          'author',
          'username avatarUrl role'
        );

        // Broadcast message to everyone in the room
        io.to(room).emit('message:new', populatedMsg);
      } catch (err) {
        console.error('Socket message save error:', err.message);
      }
    });

    // Handle typing status updates
    socket.on('typing', ({ room, isTyping }) => {
      socket.to(room).emit('typing:status', {
        userId: user.id,
        username: user.username,
        isTyping
      });
    });

    // Handle client disconnect
    socket.on('disconnect', () => {
      if (onlineUsers.has(user.id)) {
        const userData = onlineUsers.get(user.id);
        userData.sockets.delete(socket.id);
        
        if (userData.sockets.size === 0) {
          onlineUsers.delete(user.id);
          // Broadcast user went offline
          io.emit('user:offline', user.id);
        }
      }
      console.log(`User ${user.username} disconnected`);
    });
  });
};
