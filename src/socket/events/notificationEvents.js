export default function notificationEvents(socket) {
  socket.on("notification:read", (data) => {
    console.log(`User ${socket.userId} read notifications`, data);
  });
}
