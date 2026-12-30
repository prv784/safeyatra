const { Server } = require('socket.io');
const config = require('./config');
const { userFromToken } = require('./middleware/auth');
const notifier = require('./services/notificationService');

// Each user joins a private room; admins also join the shared "admins" room.
function initSocket(httpServer) {
  const io = new Server(httpServer, { cors: { origin: config.clientUrls, credentials: true } });

  io.use(async (socket, next) => {
    try {
      socket.data.user = await userFromToken(socket.handshake.auth?.token);
      next();
    } catch (err) {
      next(new Error(err.message));
    }
  });

  io.on('connection', (socket) => {
    const { user } = socket.data;
    socket.join(`user:${user._id}`);
    if (user.role === 'admin') socket.join('admins');
  });

  notifier.setIO(io);
  return io;
}

module.exports = { initSocket };
