import { useEffect, useRef, useState } from "react";
import { Icon } from "./svgIcons";

interface InNotesProps {
  roomId: string;
  notes: string;
  onChange: (value: string) => void;
  onClose: () => void;
}

// Minimal typings for the Web Speech API (not in lib.dom for all TS versions)
type SpeechRecognitionAlternative = { transcript: string; confidence: number };
type SpeechRecognitionResult = {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternative;
  length: number;
};
type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResult;
  };
};
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export default function InNotes({
  roomId,
  notes,
  onChange,
  onClose,
}: InNotesProps) {
  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isAudioRecording, setIsAudioRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioExtension, setAudioExtension] = useState("webm");
  const [audioError, setAudioError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const notesRef = useRef(notes);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const isMountedRef = useRef(true);

  // Keep a ref in sync so the recognition callback always sees the latest notes
  // without needing to restart recognition on every keystroke.
  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!audioUrl) return;
    return () => URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  const appendTranscript = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const base = notesRef.current.trimEnd();
    const next = base ? `${base}\n${trimmed}` : trimmed;
    notesRef.current = next;
    onChange(next);
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
  };

  const startListening = () => {
    setError(null);

    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError("Speech recognition isn't supported in this browser.");
      return;
    }

    const recognition = new Ctor();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let interimText = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const alt = result[0];
        if (result.isFinal) {
          finalText += alt.transcript;
        } else {
          interimText += alt.transcript;
        }
      }
      if (finalText) {
        appendTranscript(finalText);
      }
      setInterim(interimText);
    };

    recognition.onerror = (event) => {
      // "no-speech" and "aborted" are normal, don't surface them
      if (event.error === "no-speech" || event.error === "aborted") return;
      setError(`Transcription error: ${event.error}`);
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterim("");
      // Chrome sometimes auto-ends; restart if the user still wants it on
      if (recognitionRef.current === recognition && isListening) {
        try {
          recognition.start();
        } catch {
          /* ignore */
        }
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const toggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const startAudioRecording = async () => {
    setAudioError(null);
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setAudioError("Audio recording isn't supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isMountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      audioStreamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
      ].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const recordingType = recorder.mimeType || "audio/webm";
        const recording = new Blob(audioChunksRef.current, {
          type: recordingType,
        });
        if (recording.size === 0) {
          setAudioError("No audio was captured. Try recording again.");
        } else {
          setAudioExtension(recordingType.includes("ogg") ? "ogg" : "webm");
          setAudioUrl(URL.createObjectURL(recording));
        }
        audioStreamRef.current?.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsAudioRecording(false);
      };
      recorder.onerror = () => {
        setAudioError("Audio recording failed. Try again.");
        audioStreamRef.current?.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsAudioRecording(false);
      };

      setAudioUrl(null);
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsAudioRecording(true);
    } catch (recordingError) {
      if (!isMountedRef.current) return;
      console.error("Could not start audio recording:", recordingError);
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
      setAudioError(
        recordingError instanceof DOMException &&
          recordingError.name === "NotAllowedError"
          ? "Microphone access was denied. Allow microphone access and try again."
          : "Could not start audio recording. Check your microphone and try again.",
      );
    }
  };

  const stopAudioRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    recorder.stop();
  };

  const audioFilename = `oka-${roomId.replace(/[^a-z0-9-_]/gi, "-") || "meeting"}.${audioExtension}`;

  return (
    <aside className="call-notes max-[420px]:[top:12px] max-[420px]:[right:12px] max-[420px]:[width:calc(100vw_-_24px)] max-[420px]:[padding:13px!important] [position:absolute] [z-index:20] [top:20px] [right:20px] [width:min(400px,_calc(100vw_-_32px))] [max-height:calc(100vh_-_50px)] [display:flex] [flex-direction:column] [padding:6px!important] [border:1px_solid_rgba(255,_255,_255,_0.1)] [border-radius:16px] [background:#1a221f] [color:#eef4f1] [box-shadow:0_24px_48px_rgba(0,_0,_0,_0.4),_0_0_0_1px_rgba(255,_255,_255,_0.05)] [backdrop-filter:blur(24px)] [&_>_header]:[display:flex] [&_>_header]:[align-items:center] [&_>_header]:[justify-content:space-between] [&_>_header]:[margin-bottom:16px] [&_>_header_strong]:[font-size:0.95rem] [&_>_header_strong]:[font-weight:600] [&_>_header_strong]:[letter-spacing:0.02em] [&_>_header_button]:[display:grid] [&_>_header_button]:[width:28px] [&_>_header_button]:[height:28px] [&_>_header_button]:[place-items:center] [&_>_header_button]:[border:0] [&_>_header_button]:[border-radius:8px] [&_>_header_button]:[background:rgba(255,_255,_255,_0.06)] [&_>_header_button]:[color:rgba(255,_255,_255,_0.7)] [&_>_header_button]:[font-size:1.2rem] [&_>_header_button]:[cursor:pointer] [&_>_header_button]:[transition:all_0.15s_ease] [&_>_header_button:hover]:[background:rgba(255,_255,_255,_0.12)] [&_>_header_button:hover]:[color:#fff] [&_textarea]:[width:100%] [&_textarea]:[min-height:220px] [&_textarea]:[padding:14px] [&_textarea]:[border:1px_solid_rgba(255,_255,_255,_0.08)] [&_textarea]:[border-radius:12px] [&_textarea]:[background:rgba(0,_0,_0,_0.2)] [&_textarea]:[color:inherit] [&_textarea]:[font:inherit] [&_textarea]:[font-size:0.88rem] [&_textarea]:[line-height:1.6] [&_textarea]:[resize:vertical] [&_textarea]:[outline:none] [&_textarea]:[transition:border-color_0.15s_ease,_background_0.15s_ease] [&_textarea::placeholder]:[color:rgba(226,_235,_230,_0.35)] [&_textarea:focus-visible]:[border-color:rgba(143,_185,_168,_0.4)] [&_textarea:focus-visible]:[background:rgba(0,_0,_0,_0.3)] [&_textarea]:[max-height:320px]" aria-label="Private meeting notes">
      <header>
        <strong>Quick notes</strong>
        <button type="button" onClick={onClose} aria-label="Close notes">
          ×
        </button>
      </header>

      <textarea
        autoFocus
        aria-label={`Notes for ${roomId}`}
        placeholder="Capture decisions and next steps… (or use the mic to transcribe)"
        value={notes}
        onChange={(event) => onChange(event.target.value)}
      />

      {interim && <div className="notes-interim [margin-top:8px] [padding:8px_10px] [border-radius:8px] [background:rgba(255,_255,_255,_0.06)] [color:#c9d6cf] [font-size:0.78rem] [line-height:1.45]">{interim}</div>}
      {error && <div className="notes-error [margin:8px_0_0] [color:#f0aaa3] [font-size:0.76rem] [line-height:1.4]">{error}</div>}

      <div className="notes-footer [display:flex] [align-items:center] [justify-content:flex-start] [gap:10px] [padding:0!important] [margin:10px_0!important] [color:#c0cbc4] [font-size:0.75rem] [&_>_span]:[display:flex] [&_>_span]:[align-items:center] [&_>_span]:[gap:6px] [&_small]:[color:#b8c5bd]">
        <button
          type="button"
          className={`notes-mic-btn ${isListening ? "listening" : ""} [&:focus-visible]:[outline:2px_solid_rgba(255,_255,_255,_0.6)] [&:focus-visible]:[outline-offset:2px] [&:disabled]:[opacity:0.5] [&:disabled]:[cursor:not-allowed] motion-reduce:[&.listening]:[animation:none] [display:inline-flex] [align-items:center] [justify-content:center] [width:32px] [height:32px] [border-radius:50%] [border:1px_solid_rgba(255,_255,_255,_0.12)] [background:rgba(255,_255,_255,_0.05)] [color:#fff] [cursor:pointer] [transition:all_0.2s_cubic-bezier(0.2,_0.8,_0.2,_1)] [&:hover:not(:disabled)]:[background:rgba(255,_255,_255,_0.12)] [&:hover:not(:disabled)]:[border-color:rgba(255,_255,_255,_0.2)] [&.listening]:[background:#d88e87] [&.listening]:[border-color:#e2aca6] [&.listening]:[animation:pulse-mic_1.5s_infinite] [.p2p_&]:[width:auto] [.p2p_&]:[min-width:88px] [.p2p_&]:[height:34px] [.p2p_&]:[flex:0_0_auto] [.p2p_&]:[gap:7px] [.p2p_&]:[padding:0_12px!important] [.p2p_&]:[border-radius:999px] [.p2p_&]:[background:rgba(255,_255,_255,_0.05)] [.p2p_&]:[font:inherit] [.p2p_&]:[font-size:0.75rem] [.p2p_&]:[font-weight:600] [.p2p_&:focus-visible]:[outline:none] [.p2p_&:focus-visible]:[background:rgba(255,_255,_255,_0.16)] [.p2p_&:focus-visible]:[border-color:rgba(255,_255,_255,_0.34)] [.p2p_&.listening]:[background:var(--ms-danger)] [.p2p_&.listening]:[border-color:var(--ms-danger)]`}
          onClick={toggleMic}
          disabled={isAudioRecording}
          aria-label={
            isListening ? "Stop dictation" : "Dictate speech"
          }
          aria-pressed={isListening}
          title={isListening ? "Stop dictation" : "Dictate speech into notes"}
        >
          <Icon name={isListening ? "mic-off" : "mic"} size={16} />
          <span>{isListening ? "Stop" : "Dictate"}</span>
        </button>
        <small>Saved on this device · only visible to you</small>
      </div>

      <section className="notes-audio max-[420px]:[padding:10px] [margin-top:16px] [padding:14px!important] [border-radius:12px] [background:rgba(255,_255,_255,_0.03)] [border:1px_solid_rgba(255,_255,_255,_0.06)]" aria-label="Audio recording">
        <div className="notes-audio__header [display:flex] [align-items:center] [justify-content:space-between] [gap:12px]">
          <div className="notes-audio__copy [&_strong]:[display:block] [&_strong]:[font-size:0.8rem] [&_strong]:[font-weight:500] [&_strong]:[color:#eef4f1] [&_strong]:[margin-bottom:2px] [&_small]:[display:block] [&_small]:[font-size:0.72rem] [&_small]:[color:#b8c5bd]">
            <strong>Audio recording</strong>
            <small>Record a clip to play back or download.</small>
          </div>
          {isAudioRecording ? (
            <button
              type="button"
              className="notes-audio__button is-recording [display:inline-flex] [align-items:center] [gap:6px] [height:32px] [padding:0_12px!important] [border:1px_solid_rgba(255,_255,_255,_0.12)] [border-radius:8px] [background:rgba(255,_255,_255,_0.05)] [color:#eef4f1] [font:inherit] [font-size:0.75rem] [font-weight:500] [cursor:pointer] [transition:all_0.15s_ease] [&:hover:not(:disabled)]:[background:rgba(255,_255,_255,_0.1)] [&:hover:not(:disabled)]:[border-color:rgba(255,_255,_255,_0.2)] [&.is-recording]:[background:rgba(216,_142,_135,_0.15)] [&.is-recording]:[border-color:rgba(216,_142,_135,_0.3)] [&.is-recording]:[color:#e2aca6]"
              onClick={stopAudioRecording}
            >
              <Icon name="mic-off" size={15} />
              Stop
            </button>
          ) : (
            <button
              type="button"
              className="notes-audio__button [display:inline-flex] [align-items:center] [gap:6px] [height:32px] [padding:0_12px!important] [border:1px_solid_rgba(255,_255,_255,_0.12)] [border-radius:8px] [background:rgba(255,_255,_255,_0.05)] [color:#eef4f1] [font:inherit] [font-size:0.75rem] [font-weight:500] [cursor:pointer] [transition:all_0.15s_ease] [&:hover:not(:disabled)]:[background:rgba(255,_255,_255,_0.1)] [&:hover:not(:disabled)]:[border-color:rgba(255,_255,_255,_0.2)] [&.is-recording]:[background:rgba(216,_142,_135,_0.15)] [&.is-recording]:[border-color:rgba(216,_142,_135,_0.3)] [&.is-recording]:[color:#e2aca6]"
              onClick={startAudioRecording}
              disabled={isListening}
            >
              <Icon name="mic" size={15} />
              Record
            </button>
          )}
        </div>
        {audioUrl && (
          <div className="notes-audio__playback">
            <audio controls src={audioUrl} aria-label="Recorded audio playback" />
            <a href={audioUrl} download={audioFilename}>
              Download
            </a>
          </div>
        )}
        {audioError && (
          <small className="notes-audio__error" role="alert">
            {audioError}
          </small>
        )}
      </section>
    </aside>
  );
}
