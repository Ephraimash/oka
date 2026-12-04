import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import cors from "cors";
import express from "express";
import { Server } from "socket.io";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

app.use(cors({ origin: "*" }));

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
  console.log(response.json({ status: "ok" }));
});

const getRoomId = (value) =>
  typeof value === "string" ? value.trim().slice(0, 128) : "";

const getDisplayName = (value) =>
  typeof value === "string" ? value.trim().slice(0, 80) || "Guest" : "Guest";

const sendSignalError = (socket, message) => {
  socket.emit("signal-error", { message });
};

io.on("connection", (socket) => {
  socket.on("join-room", async (payload = {}) => {
    const roomId = getRoomId(payload?.roomId);
    if (!roomId) {
      sendSignalError(socket, "A meeting code is required.");
      return;
    }

    try {
      const previousRoom = socket.data.roomId;
      if (previousRoom && previousRoom !== roomId) {
        await socket.leave(previousRoom);
        socket.to(previousRoom).emit("user-left", { socketId: socket.id });
      }

      socket.data.roomId = roomId;
      socket.data.displayName = getDisplayName(payload?.displayName);
      await socket.join(roomId);

      const peers = (await io.in(roomId).fetchSockets())
        .filter((peer) => peer.id !== socket.id)
        .map((peer) => ({
          socketId: peer.id,
          displayName: peer.data.displayName ?? "Guest",
        }));

      socket.emit("room-users", peers);
      socket.to(roomId).emit("user-joined", {
        socketId: socket.id,
        displayName: socket.data.displayName,
      });
    } catch (error) {
      console.error(`Failed to join meeting room ${roomId}:`, error);
      sendSignalError(socket, "Could not join the meeting room.");
    }
  });

  for (const eventName of ["offer", "answer", "ice-candidate"]) {
    socket.on(eventName, (payload = {}) => {
      const roomId = socket.data.roomId;
      const target = typeof payload?.target === "string" ? payload.target : "";
      const targetSocket = io.sockets.sockets.get(target);

      if (!roomId || !targetSocket || targetSocket.data.roomId !== roomId) {
        sendSignalError(
          socket,
          "The other participant is no longer in this meeting.",
        );
        return;
      }

      if (eventName === "ice-candidate") {
        if (
          !payload?.candidate ||
          typeof payload.candidate.candidate !== "string"
        ) {
          sendSignalError(socket, "Invalid ICE candidate.");
          return;
        }
        targetSocket.emit(eventName, {
          sender: socket.id,
          candidate: payload.candidate,
        });
        return;
      }

      const expectedType = eventName;
      if (
        !payload?.description ||
        payload.description.type !== expectedType ||
        typeof payload.description.sdp !== "string"
      ) {
        sendSignalError(socket, `Invalid ${eventName} description.`);
        return;
      }

      targetSocket.emit(eventName, {
        sender: socket.id,
        description: payload.description,
      });
    });
  }

  socket.on("leave-room", async () => {
    const roomId = socket.data.roomId;
    if (!roomId) return;

    socket.data.roomId = undefined;
    await socket.leave(roomId);
    socket.to(roomId).emit("user-left", { socketId: socket.id });
  });

  socket.on("disconnecting", () => {
    const roomId = socket.data.roomId;
    if (roomId) {
      socket.to(roomId).emit("user-left", { socketId: socket.id });
    }
  });
});

export function startServer(
  port = Number.parseInt(process.env.PORT ?? "3001", 10),
) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error("PORT must be an integer between 0 and 65535.");
  }

  return httpServer.listen(port, "0.0.0.0", () => {
    const address = httpServer.address();
    const listeningPort =
      typeof address === "object" && address ? address.port : port;
    console.log(
      `Video call signaling server listening on port ${listeningPort}`,
    );
  });
}

export { app, httpServer, io };

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  startServer();
}
