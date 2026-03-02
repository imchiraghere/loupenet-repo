// src/socket/middleware.js
import { verifyAccessToken } from "../utils/tokenUtils.js";

export const socketAuth = (socket, next) => {
  const token = socket.handshake.auth?.token;

  if (!token) return next(new Error("Unauthorized"));

  try {
    const decoded = verifyAccessToken(token);
    // console.log("DECOEDDD ::", decoded);
    socket.userId = decoded.userId;
    next();
  } catch (err) {
    next(new Error("Invalid token"));
  }
};
