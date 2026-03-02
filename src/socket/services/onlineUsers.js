// src/socket/services/onlineUsers.js
export const connectedUsers = new Map();

export const getSocketId = (userId) => connectedUsers.get(userId);
