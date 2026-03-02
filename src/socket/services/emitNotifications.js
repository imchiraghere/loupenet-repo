// src/socket/services/emitNotification.js
import { getIO } from "../io.js";
import { getSocketId } from "./onlineUsers.js";

export const emitNotification = (userId, data) => {
  const socketId = getSocketId(userId);
  if (!socketId) return;

  getIO().to(socketId).emit("notification:new", data);
};
