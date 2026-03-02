import http from "http";
import { Server as SocketIO } from "socket.io";
import app from "./app.js";
import { connectDB } from "./config/database.js";
import config from "./config/config.js";
import logger from "./utils/logger.js";
import net from "net";
import { initSocket } from "./socket/io.js";
// import admin from "./utils/firebase.js";

const server = http.createServer(app);

// Initialize Socket.IO (clean)
initSocket(server);

// Firebase
// admin
//   .auth()
//   .listUsers(1)
//   .then(() => {
//     console.log("✓ Firebase Admin Working");
//     console.log(
//       "Admin Project ID:",
//       admin.app().options?.credential?.projectId
//     );
//   })
//   .catch((err) => console.log("Firebase Admin Error:", err));

// // Socket.IO setup for real-time notifications
// const io = new SocketIO(server, {
//   cors: {
//     origin: (origin, callback) => {
//       // allow non-browser clients (no Origin header - Postman/curl)
//       if (!origin) return callback(null, true);
//       // allow in development
//       if (config.app.isDev) return callback(null, true);
//       // allow localhost/127.0.0.1 origins
//       if (/localhost|127\.0\.0\.1/.test(origin)) return callback(null, true);
//       // allow configured origins (array or single)
//       const allowed = Array.isArray(config.security.allowedOrigins)
//         ? config.security.allowedOrigins
//         : [config.security.allowedOrigins];
//       if (allowed.includes(origin)) return callback(null, true);
//       // otherwise deny (no CORS headers); log for debugging
//       logger?.warn?.(`Socket.IO CORS denied origin: ${origin}`);
//       return callback(null, false);
//     },
//     credentials: true,
//   },
// });

// // Store connected users
// const connectedUsers = new Map();

// io.on("connection", (socket) => {
//   logger.info(`User connected: ${socket.id}`);

//   socket.on("join", (userId) => {
//     connectedUsers.set(userId, socket.id);
//     logger.info(`User ${userId} joined with socket ${socket.id}`);
//   });

//   socket.on("disconnect", () => {
//     connectedUsers.forEach((value, key) => {
//       if (value === socket.id) {
//         connectedUsers.delete(key);
//         logger.info(`User ${key} disconnected`);
//       }
//     });
//   });
// });

// // Attach io to app for controller access
// app.locals.io = io;
// app.locals.connectedUsers = connectedUsers;

// Add helper to find an available port starting from desiredPort
const findAvailablePort = async (desiredPort, maxTries = 5) => {
  for (let offset = 0; offset < maxTries; offset++) {
    const portToTest = desiredPort + offset;
    // eslint-disable-next-line no-await-in-loop
    const isFree = await new Promise((resolve) => {
      const tester = net
        .createServer()
        .once("error", () => {
          tester.close?.();
          resolve(false);
        })
        .once("listening", () => {
          tester.close(() => resolve(true));
        })
        .listen(portToTest);
    });
    if (isFree) return portToTest;
  }
  throw new Error(`No available ports found starting at ${desiredPort}`);
};

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    const desiredPort = Number(process.env.PORT) || 5000;
    // find an available port and start the top-level server that Socket.IO is attached to
    const portToUse = await findAvailablePort(desiredPort, 5);
    server.listen(portToUse, () => {
      logger.success(
        `🚀 Server running on http://localhost:${portToUse} in ${config.app.nodeEnv} mode`
      );
    });

    // Graceful shutdown helpers
    const shutdown = async (signal) => {
      logger.info(`Received ${signal}. Shutting down...`);
      server.close(() => {
        logger.info("HTTP server closed.");
        process.exit(0);
      });
      // force exit if shutdown hangs
      setTimeout(() => {
        logger.error("Graceful shutdown timed out. Forcing exit.");
        process.exit(1);
      }, 20000).unref();
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    logger.error("Server Error:", error.message);
    process.exit(1);
  }
};

// global error handlers
process.on("uncaughtException", (err) => {
  logger.error("Uncaught Exception:", err && err.stack ? err.stack : err);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled Rejection:", reason);
  process.exit(1);
});

startServer();

export { server };
