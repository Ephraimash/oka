import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { io, Socket } from "socket.io-client";
import "../styles/2p.css";
import Header from "../../components/header";
import { Icon } from "../../components/svgIcons";
import InNotes from "../../components/QuickNotes";

const SIGNALING_SERVER_URL =
  import.meta.env.VITE_SIGNALING_SERVER_URL || "http://localhost:3001";

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ],
};

function getCameraConstraints(deviceId: string | null): MediaTrackConstraints {
  return deviceId
    ? {
        deviceId: { exact: deviceId },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      }
    : { width: { ideal: 1280 }, height: { ideal: 720 } };
}

export default function MeetingRoom() {
  const [isSharing, setIsSharing] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [callDurationSeconds, setCallDurationSeconds] = useState(0);

  // Signaling & WebRTC States
  const [statusText, setStatusText] = useState("Connecting to server…");
  const [remotePeerName, setRemotePeerName] = useState("Guest User");
  const [hasRemoteStream, setHasRemoteStream] = useState(false);
  const [signalError, setSignalError] = useState<string | null>(null);
  const [callEnded, setCallEnded] = useState(false);
  const [copied, setCopied] = useState(false);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roomId =
    searchParams.get("room") || searchParams.get("roomId") || "oka-room-1";
  const displayName = searchParams.get("name") || "You";
  const callId = searchParams.get("callId");
  const cameraInitiallyEnabled = searchParams.get("camera") !== "off";
  const microphoneInitiallyEnabled = searchParams.get("mic") !== "off";
  const cameraDeviceId = searchParams.get("cameraDevice");
  const microphoneDeviceId = searchParams.get("microphoneDevice");
  const [isMuted, setIsMuted] = useState(!microphoneInitiallyEnabled);
  const [isCamOff, setIsCamOff] = useState(!cameraInitiallyEnabled);
  const [isCameraLoading, setIsCameraLoading] = useState(true);
  const cameraOffRef = useRef(!cameraInitiallyEnabled);
  const cameraTrackRef = useRef<MediaStreamTrack | null>(null);
  const cameraSenderRef = useRef<RTCRtpSender | null>(null);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [callNotes, setCallNotes] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("oka-meeting-notes") ?? "{}",
      );
      return typeof saved[roomId] === "string" ? saved[roomId] : "";
    } catch (error) {
      console.error("Could not read notes for this meeting:", error);
      return "";
    }
  });
  const callHours = Math.floor(callDurationSeconds / 3600);
  const callMinutes = Math.floor((callDurationSeconds % 3600) / 60);
  const callSeconds = callDurationSeconds % 60;
  const callDuration = [callHours, callMinutes, callSeconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");

  useEffect(() => {
    const title = `Oka - Live Call (${roomId})`;
    document.title = title;
    if (isTauri()) {
      getCurrentWindow()
        .setTitle(title)
        .catch(() => {});
    }
  }, [roomId]);

  // Video & Stream Refs
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!isCamOff && localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  }, [isCamOff]);

  // Connection Refs
  const socketRef = useRef<Socket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const targetPeerIdRef = useRef<string | null>(null);
  const queuedCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!hasRemoteStream) return;
    const id = window.setInterval(
      () => setCallDurationSeconds((seconds) => seconds + 1),
      1000,
    );
    return () => window.clearInterval(id);
  }, [hasRemoteStream]);

  useEffect(() => {
    const handleNotesShortcut = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === "n" &&
        event.shiftKey &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        setIsNotesOpen(true);
      } else if (event.key === "Escape") {
        setIsNotesOpen(false);
      }
    };
    window.addEventListener("keydown", handleNotesShortcut);
    return () => window.removeEventListener("keydown", handleNotesShortcut);
  }, []);

  useEffect(() => {
    try {
      const meetingName = localStorage.getItem("meetingName");
      const capitalized = meetingName
        ? meetingName.charAt(0).toUpperCase() + meetingName.slice(1)
        : "";
      const saved = JSON.parse(
        localStorage.getItem("oka-meeting-notes") ?? "{}",
      );
      localStorage.setItem(
        "oka-meeting-notes",
        JSON.stringify({
          ...saved,
          [/* roomId.slice(0, 6) + ":" + " " +  */ capitalized]: callNotes,
        }),
      );
    } catch (error) {
      console.error("Could not save notes for this meeting:", error);
    }
  }, [roomId, callNotes]);

  // Autohide controls on inactivity
  const handleMouseMove = () => {
    setShowControls(true);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setShowControls(false);
    }, 3500);
  };

  // Helper: Flush queued ICE candidates after setRemoteDescription
  const flushQueuedCandidates = async (pc: RTCPeerConnection) => {
    while (queuedCandidatesRef.current.length > 0) {
      const candidate = queuedCandidatesRef.current.shift();
      if (candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.warn("Failed to add queued ICE candidate:", err);
        }
      }
    }
  };

  // Helper: Create RTCPeerConnection and bind event handlers
  const createPeerConnection = useCallback((targetSocketId: string) => {
    // If a connection already exists, close it first
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    cameraSenderRef.current = null;

    const pc = new RTCPeerConnection(RTC_CONFIG);
    pcRef.current = pc;
    targetPeerIdRef.current = targetSocketId;

    // Add local media tracks to peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        const sender = pc.addTrack(track, localStreamRef.current!);
        if (track.kind === "video") cameraSenderRef.current = sender;
      });
    }
    if (!cameraSenderRef.current) {
      cameraSenderRef.current = pc.addTransceiver("video", {
        direction: "sendrecv",
      }).sender;
    }

    // ICE Candidate handler
    pc.onicecandidate = (event) => {
      if (event.candidate && targetPeerIdRef.current && socketRef.current) {
        socketRef.current.emit("ice-candidate", {
          target: targetPeerIdRef.current,
          candidate: {
            candidate: event.candidate.candidate,
            sdpMid: event.candidate.sdpMid,
            sdpMLineIndex: event.candidate.sdpMLineIndex,
            usernameFragment: event.candidate.usernameFragment,
          },
        });
      }
    };

    // Remote Track handler
    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
        setHasRemoteStream(true);
        setStatusText("Connected");
      }
    };

    // Connection state monitor
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setStatusText("Connected");
      } else if (
        pc.connectionState === "disconnected" ||
        pc.connectionState === "failed"
      ) {
        setHasRemoteStream(false);
        setStatusText("Reconnecting…");
      } else if (pc.connectionState === "closed") {
        setHasRemoteStream(false);
      }
    };

    return pc;
  }, []);

  // Main lifecycle: Initialize local camera/mic & connect to signaling server
  useEffect(() => {
    let isMounted = true;

    async function initCall() {
      // 1. Get user media
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: cameraOffRef.current
            ? false
            : getCameraConstraints(cameraDeviceId),
          audio: microphoneDeviceId
            ? {
                deviceId: { exact: microphoneDeviceId },
                echoCancellation: true,
                noiseSuppression: true,
              }
            : { echoCancellation: true, noiseSuppression: true },
        });

        if (!isMounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        localStreamRef.current = stream;
        const cameraTrack = stream.getVideoTracks()[0] ?? null;
        cameraTrackRef.current = cameraTrack;
        if (cameraTrack && cameraOffRef.current) cameraTrack.stop();
        stream.getAudioTracks().forEach((track) => {
          track.enabled = microphoneInitiallyEnabled;
        });
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        setIsCameraLoading(false);
      } catch (err) {
        console.error("Camera/Mic access error:", err);
        setSignalError("Could not access camera or microphone.");
        setIsCameraLoading(false);
      }

      // 2. Initialize Socket.IO client connected to backend server.js
      const socket = io(SIGNALING_SERVER_URL, {
        transports: ["websocket", "polling"],
      });
      socketRef.current = socket;

      socket.on("connect", () => {
        setStatusText("Waiting for participant");
        // Join room per server.js protocol
        socket.emit("join-room", {
          roomId,
          displayName,
        });
      });

      // Existing room peers received (caller side)
      socket.on(
        "room-users",
        async (peers: { socketId: string; displayName: string }[]) => {
          if (peers.length > 0) {
            const peer = peers[0];
            targetPeerIdRef.current = peer.socketId;
            setRemotePeerName(peer.displayName || "Guest User");
            setStatusText("Connecting to participant…");

            try {
              const pc = createPeerConnection(peer.socketId);
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);

              socket.emit("offer", {
                target: peer.socketId,
                description: {
                  type: offer.type,
                  sdp: offer.sdp,
                },
              });
            } catch (err) {
              console.error("Error creating WebRTC offer:", err);
            }
          }
        },
      );

      // Another user joined our room
      socket.on(
        "user-joined",
        (peer: { socketId: string; displayName: string }) => {
          targetPeerIdRef.current = peer.socketId;
          setRemotePeerName(peer.displayName || "Guest User");
          setStatusText("Connecting to participant…");
        },
      );

      // Received WebRTC Offer (callee side)
      socket.on(
        "offer",
        async (payload: {
          sender: string;
          description: RTCSessionDescriptionInit;
        }) => {
          try {
            targetPeerIdRef.current = payload.sender;
            const pc = createPeerConnection(payload.sender);

            await pc.setRemoteDescription(
              new RTCSessionDescription(payload.description),
            );
            await flushQueuedCandidates(pc);

            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);

            socket.emit("answer", {
              target: payload.sender,
              description: {
                type: answer.type,
                sdp: answer.sdp,
              },
            });
          } catch (err) {
            console.error("Error handling offer and creating answer:", err);
          }
        },
      );

      // Received WebRTC Answer
      socket.on(
        "answer",
        async (payload: {
          sender: string;
          description: RTCSessionDescriptionInit;
        }) => {
          try {
            const pc = pcRef.current;
            if (pc) {
              await pc.setRemoteDescription(
                new RTCSessionDescription(payload.description),
              );
              await flushQueuedCandidates(pc);
              setStatusText("Connected");
            }
          } catch (err) {
            console.error("Error applying answer description:", err);
          }
        },
      );

      // Received ICE Candidate
      socket.on(
        "ice-candidate",
        async (payload: { sender: string; candidate: RTCIceCandidateInit }) => {
          const pc = pcRef.current;
          if (pc && pc.remoteDescription) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
            } catch (err) {
              console.warn("Failed to add incoming ICE candidate:", err);
            }
          } else {
            queuedCandidatesRef.current.push(payload.candidate);
          }
        },
      );

      // Other user left the room
      socket.on("user-left", (payload: { socketId: string }) => {
        if (payload.socketId === targetPeerIdRef.current) {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = null;
          }
          if (pcRef.current) {
            pcRef.current.close();
            pcRef.current = null;
          }
          setHasRemoteStream(false);
          targetPeerIdRef.current = null;
          setStatusText("Waiting for participant");
        }
      });

      // Signaling error from server.js
      socket.on("signal-error", (payload: { message: string }) => {
        setSignalError(payload.message);
        setTimeout(() => setSignalError(null), 4500);
      });

      socket.on("disconnect", () => {
        setHasRemoteStream(false);
        setStatusText("Disconnected from server");
      });
    }

    initCall();

    return () => {
      isMounted = false;
      // Cleanup streams
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      // Cleanup peer connection
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      // Cleanup socket
      if (socketRef.current) {
        socketRef.current.emit("leave-room");
        socketRef.current.disconnect();
      }
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [
    roomId,
    displayName,
    cameraInitiallyEnabled,
    microphoneInitiallyEnabled,
    cameraDeviceId,
    microphoneDeviceId,
    createPeerConnection,
  ]);

  // Audio mute/unmute
  const toggleMute = () => {
    if (localStreamRef.current) {
      const nextMuted = !isMuted;
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
      setIsMuted(nextMuted);
    }
  };

  // Video on/off
  const toggleCamera = async () => {
    if (!cameraOffRef.current) {
      cameraOffRef.current = true;
      setIsCamOff(true);
      cameraTrackRef.current?.stop();
      if (!isSharing && cameraSenderRef.current) {
        try {
          await cameraSenderRef.current.replaceTrack(null);
        } catch (err) {
          console.error("Could not stop sending camera video:", err);
          setSignalError("Could not turn off the camera stream.");
        }
      }
      return;
    }

    setIsCameraLoading(true);
    let acquiredTrack: MediaStreamTrack | null = null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: getCameraConstraints(cameraDeviceId),
        audio: false,
      });
      const cameraTrack = stream.getVideoTracks()[0];
      if (!cameraTrack) {
        stream.getTracks().forEach((track) => track.stop());
        throw new Error("The camera did not provide a video track.");
      }
      acquiredTrack = cameraTrack;

      const localStream = localStreamRef.current ?? new MediaStream();
      const oldCameraTrack = cameraTrackRef.current;

      if (!isSharing && cameraSenderRef.current) {
        await cameraSenderRef.current.replaceTrack(cameraTrack);
      }

      if (oldCameraTrack && localStream.getTracks().includes(oldCameraTrack)) {
        localStream.removeTrack(oldCameraTrack);
      }
      if (!localStream.getTracks().includes(cameraTrack)) {
        localStream.addTrack(cameraTrack);
      }
      localStreamRef.current = localStream;
      cameraTrackRef.current = cameraTrack;
      cameraOffRef.current = false;
      setIsCamOff(false);
    } catch (err) {
      acquiredTrack?.stop();
      console.error("Could not turn on the camera:", err);
      setSignalError(
        "Could not turn on the camera. Check camera access and try again.",
      );
    } finally {
      setIsCameraLoading(false);
    }
  };

  // Screen share toggle
  const toggleScreenShare = async () => {
    if (!isSharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
        });
        screenStreamRef.current = screenStream;
        const screenTrack = screenStream.getVideoTracks()[0];

        // Replace video track in RTCPeerConnection sender
        if (cameraSenderRef.current) {
          await cameraSenderRef.current.replaceTrack(screenTrack);
        }

        setIsSharing(true);

        // When user stops screen sharing via browser native stop button
        screenTrack.onended = () => {
          stopScreenShare();
        };
      } catch (err) {
        console.warn("Screen share was cancelled or failed:", err);
      }
    } else {
      stopScreenShare();
    }
  };

  const stopScreenShare = async () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }

    const camTrack = cameraOffRef.current ? null : cameraTrackRef.current;
    if (cameraSenderRef.current) {
      await cameraSenderRef.current.replaceTrack(camTrack);
    }

    setIsSharing(false);
  };

  // Hangup call
  const handleHangup = () => {
    if (callId) {
      try {
        const recentCalls = JSON.parse(
          localStorage.getItem("oka-recent-calls") ?? "[]",
        );
        if (Array.isArray(recentCalls)) {
          localStorage.setItem(
            "oka-recent-calls",
            JSON.stringify(
              recentCalls.map((call) =>
                call?.id === callId
                  ? { ...call, duration: `${callDuration} · complete` }
                  : call,
              ),
            ),
          );
        }
      } catch (error) {
        console.error("Could not update recent call history:", error);
      }
    }
    if (socketRef.current) {
      socketRef.current.emit("leave-room");
      socketRef.current.disconnect();
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    setCallEnded(true);
  };

  // Copy room link
  const handleCopyInvite = () => {
    navigator.clipboard?.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  const inviteUrl = window.location.origin.includes("tauri")
    ? `https://oka.io/room/${encodeURIComponent(roomId)}`
    : `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomId)}`;

  return (
    <div className="p2p" onMouseMove={handleMouseMove}>
      <Header
        statusText={statusText}
        connectionState={
          hasRemoteStream || statusText === "Connected"
            ? "connected"
            : statusText === "Disconnected from server"
              ? "disconnected"
              : "connecting"
        }
        roomId={roomId}
        callDuration={callDuration}
        isMuted={isMuted}
        onToggleMute={toggleMute}
      />

      {/* Signaling Error Toast */}
      {signalError && (
        <div className="signal-error-toast" role="alert">
          <Icon name="life-ring" size={16} />
          <span>{signalError}</span>
        </div>
      )}

      {/* Call Ended Modal */}
      {callEnded && (
        <div className="call-ended-overlay">
          <h2 className="call-ended-title">Call Ended</h2>
          <p className="call-ended-desc">
            You have disconnected from meeting room {roomId}.
          </p>
          <div className="call-ended-actions">
            <button
              type="button"
              className="call-ended-btn"
              onClick={() => window.location.reload()}
            >
              <Icon name="video" size={16} />
              <span>Rejoin Call</span>
            </button>
            <button
              type="button"
              className="call-ended-btn call-ended-btn--secondary"
              onClick={() => navigate("/home")}
            >
              <Icon name="home" size={16} />
              <span>Dashboard</span>
            </button>
          </div>
        </div>
      )}

      <div className="callBody">
        {isNotesOpen && (
          <InNotes
            roomId={roomId}
            notes={callNotes}
            onChange={setCallNotes}
            onClose={() => setIsNotesOpen(false)}
          />
        )}
        {/* GUEST (Main View) */}
        <section className="guest">
          {/* Active Remote Video Stream */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="remote-video"
            style={{ display: hasRemoteStream ? "block" : "none" }}
          />

          {/* Fallback / Waiting state when remote user has not joined */}
          {!hasRemoteStream && (
            <div className="waiting-overlay">
              <div className="waiting-pulse">
                <Icon name="video" size={32} />
              </div>
              <h3 className="waiting-title">Waiting for Partner to Join</h3>
              <p className="waiting-desc">
                Share this invite link with another participant to start your
                encrypted peer-to-peer video call.
              </p>
              <div className="waiting-code-box">
                <span>{inviteUrl}</span>
              </div>
              <div>
                <button onClick={handleCopyInvite}>Copy invite</button>
              </div>
            </div>
          )}

          {/* Guest Name Tag */}
          {hasRemoteStream && (
            <div className="name-tag">
              <span>{remotePeerName}</span>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: "#2ecc71",
                  display: "inline-block",
                }}
              />
            </div>
          )}
        </section>

        {/* USER (Picture-in-Picture) */}
        <section className={`user ${showControls ? "" : "hide-ui"}`}>
          {isCamOff ? (
            <div className="avatar-fallback">YOU</div>
          ) : (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="local-video"
            />
          )}

          <div className="name-tag">
            <span>You ({displayName})</span>
            {isMuted && (
              <Icon name="mic-off" size={14} className="status-icon" />
            )}
            {isSharing && (
              <Icon name="desktop" size={14} className="status-icon" />
            )}
          </div>
        </section>

        {/* BOTTOM CONTROL BAR */}
        <footer
          className={`control-bar ${showControls ? "visible" : "hidden"}`}
        >
          <div className="control-group">
            <button
              className={`control-btn ${isMuted ? "active" : ""}`}
              onClick={toggleMute}
              aria-label={isMuted ? "Unmute Microphone" : "Mute Microphone"}
              aria-pressed={isMuted}
              title={isMuted ? "Unmute Mic" : "Mute Mic"}
            >
              <Icon name={isMuted ? "mic-off" : "mic"} size={20} />
            </button>

            <button
              className={`control-btn ${isCamOff ? "active" : ""}`}
              onClick={toggleCamera}
              aria-label={isCamOff ? "Turn Camera On" : "Turn Camera Off"}
              aria-pressed={isCamOff}
              title={isCamOff ? "Turn Camera On" : "Turn Camera Off"}
              disabled={isCameraLoading}
            >
              <Icon name={isCamOff ? "video-off" : "video"} size={20} />
            </button>
          </div>

          <div className="control-group center-group">
            <button
              className={`control-btn ${isSharing ? "active" : ""}`}
              onClick={toggleScreenShare}
              aria-label="Toggle Screen Share"
              aria-pressed={isSharing}
              title={isSharing ? "Stop Sharing Screen" : "Share Screen"}
            >
              <Icon name="desktop" size={20} />
            </button>

            <button
              type="button"
              className="control-btn"
              onClick={handleCopyInvite}
              aria-label={copied ? "Invite link copied" : "Copy invite link"}
              title={copied ? "Invite link copied" : "Copy invite link"}
            >
              <Icon name={copied ? "check" : "copy"} size={19} />
            </button>
            <button
              className={`control-btn ${isNotesOpen ? "active" : ""}`}
              onClick={() => setIsNotesOpen((open) => !open)}
              aria-label={
                isNotesOpen ? "Close quick notes" : "Open quick notes"
              }
              aria-pressed={isNotesOpen}
              title={isNotesOpen ? "Close quick notes" : "Open quick notes"}
            >
              <Icon name="file-text" size={19} />
            </button>
          </div>

          <div className="control-group right-group">
            <button
              className="control-btn hangup"
              onClick={handleHangup}
              aria-label="Hang Up"
              title="Leave Call"
            >
              <Icon name="phone-off" size={20} />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
