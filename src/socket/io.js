/**
 * Handles user-specific socket events
 * @param {Socket} socket
 * @param {Server} io
 */

import { Server } from "socket.io";
import { socketAuth } from "./middleware.js";
import userEvents from "./events/userEvents.js";
import chatEvents from "./events/chatEvents.js";
import notificationEvents from "./events/notificationEvents.js";
import adminEvents from "./events/adminEvents.js";
import { connectedUsers } from "./services/onlineUsers.js";
import User from "../models/User.js";

let io = null;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: "*",
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  io.use(socketAuth);

  io.on("connection", async (socket) => {
    const userId = socket.userId;

    // store multiple sockets
    if (!connectedUsers.has(userId)) {
      connectedUsers.set(userId, new Set());
    }

    connectedUsers.get(userId).add(socket.id);

    console.log(`⚡ User connected: ${userId} (${socket.id})`);
    console.log("Online users:", connectedUsers);

    // 🔥 broadcast online status
    await User.findByIdAndUpdate(userId, {
      lastSeen: null,
    });

    io.emit("user:online", { userId, lastSeen: null });

    // register all event modules
    userEvents(socket, io);
    chatEvents(socket, io);
    notificationEvents(socket, io);
    adminEvents(socket, io);

    // -------------------------
    // HANDLE DISCONNECT
    // -------------------------
    socket.on("disconnect", async () => {
      const sockets = connectedUsers.get(userId);
      if (!sockets) return;

      sockets.delete(socket.id);

      // user still has other sessions
      if (sockets.size > 0) return;

      // completely offline now
      connectedUsers.delete(userId);

      // save last seen
      await User.findByIdAndUpdate(userId, {
        lastSeen: new Date(),
      });

      console.log(`❌ Disconnected: ${userId}`);
      io.emit("user:offline", {
        userId,
        lastSeen: new Date(),
      });
    });
  });

  return io;
};

export const getIO = () => io;