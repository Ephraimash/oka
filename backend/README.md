# Video call signaling server

This Node.js server uses Socket.IO to exchange WebRTC signaling messages. Audio and video are sent directly between browsers by WebRTC; they do not pass through this server.

## Run

```sh
npm install
npm start
```

The server listens on port `3001` by default. Set `PORT` to use another port. `GET /health` returns the server status.

HTTP and Socket.IO CORS are configured with `origin: '*'` as requested. This allows requests from any origin; do not enable credentialed cross-origin requests with this wildcard setting.

The frontend connects to `http://localhost:3001` by default. For a different server address, set `VITE_SIGNALING_SERVER_URL` in the frontend environment, for example:

```sh
VITE_SIGNALING_SERVER_URL=http://localhost:3001
```

Start the backend and frontend in separate terminals. For calls across restrictive networks, configure a TURN server in the frontend's `RTCPeerConnection` ICE server list; STUN alone cannot relay media when direct connectivity is blocked.

## Socket.IO events

- Client emits `join-room` with `{ roomId, displayName }`.
- Server emits `room-users` to the joining client with existing `{ socketId, displayName }` entries.
- Server emits `user-joined` to the other room members and `user-left` when a member leaves or disconnects.
- Clients exchange `offer`, `answer`, and `ice-candidate` messages using `{ target, description }` or `{ target, candidate }`; the server relays each message to the target in the same room.
- Server emits `signal-error` when a room or signaling message is invalid.
- Client emits `leave-room` to leave explicitly.
