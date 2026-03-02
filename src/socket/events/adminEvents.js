export default function adminEvents(socket, io) {
  socket.on("admin:get-stats", () => {
    io.to(socket.id).emit("admin:stats:update", {
      onlineUsers: connectedUsers.size,
    });
  });
}
