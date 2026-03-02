// src/socket/services/emitMessage.js
import { getIO } from "../io.js";

export const emitMessage = (receiverId, message) => {
  const socketId = getSocketId(receiverId);
  if (socketId) {
    getIO().to(socketId).emit("chat:message", message);
  }
};
