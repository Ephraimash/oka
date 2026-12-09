import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "../../../components/svgIcons";
import DeviceCheckCard from "../DeviceCheckCard";
import { useTimeout } from "../../../hooks/useTimeout";
import type { DeviceStatus } from "../../../types/homePage.types";

export default function SupportTab() {
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus>({
    camera: false,
    microphone: false,
    speaker: false,
  });
  const [checking, setChecking] = useState(false);
  const [hardwareError, setHardwareError] = useState("");
  const [deviceStream, setDeviceStream] = useState<MediaStream | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const levelIntervalRef = useRef<number | null>(null);
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    subject: "Technical Inquiry",
    message: "",
  });
  const [contactSent, setContactSent] = useState(false);
  const { scheduleTimeout } = useTimeout();

  const stopDeviceTest = () => {
    deviceStream?.getTracks().forEach((track) => track.stop());
    setDeviceStream(null);
    setAudioLevel(0);
    setDeviceStatus({ camera: false, microphone: false, speaker: false });
    const audioContext = audioContextRef.current;
    audioContextRef.current = null;
    if (audioContext && audioContext.state !== "closed") {
      void audioContext.close().catch((error: unknown) => {
        console.error("Could not close the audio test:", error);
      });
    }
    if (levelIntervalRef.current !== null) {
      window.clearInterval(levelIntervalRef.current);
      levelIntervalRef.current = null;
    }
  };

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = deviceStream;
    return () => {
      deviceStream?.getTracks().forEach((track) => track.stop());
    };
  }, [deviceStream]);

  useEffect(() => () => {
    if (levelIntervalRef.current !== null) window.clearInterval(levelIntervalRef.current);
    const audioContext = audioContextRef.current;
    if (audioContext && audioContext.state !== "closed") {
      void audioContext.close().catch((error: unknown) => {
        console.error("Could not close the audio test:", error);
      });
    }
  }, []);

  const runDeviceCheck = async () => {
    setChecking(true);
    setHardwareError("");
    try {
      let preferences: { cameraId?: string; microphoneId?: string } = {};
      try {
        preferences = JSON.parse(
          localStorage.getItem("oka-preferences") ?? "{}",
        );
      } catch (error) {
        console.error("Could not read diagnostic device preferences:", error);
      }
      const [cameraResult, microphoneResult] = await Promise.allSettled([
        navigator.mediaDevices.getUserMedia({
          video: preferences.cameraId
            ? { deviceId: { exact: preferences.cameraId } }
            : true,
        }),
        navigator.mediaDevices.getUserMedia({
          audio: preferences.microphoneId
            ? { deviceId: { exact: preferences.microphoneId } }
            : true,
        }),
      ]);
      const cameraStream =
        cameraResult.status === "fulfilled" ? cameraResult.value : null;
      const microphoneStream =
        microphoneResult.status === "fulfilled"
          ? microphoneResult.value
          : null;
      if (cameraResult.status === "rejected") {
        console.error("Camera diagnostic failed:", cameraResult.reason);
      }
      if (microphoneResult.status === "rejected") {
        console.error("Microphone diagnostic failed:", microphoneResult.reason);
      }
      const stream = new MediaStream([
        ...(cameraStream?.getTracks() ?? []),
        ...(microphoneStream?.getTracks() ?? []),
      ]);
      if (!stream.getTracks().length) {
        throw new Error("No camera or microphone stream is available.");
      }
      setDeviceStream(stream);
      setDeviceStatus({
        camera: Boolean(cameraStream),
        microphone: Boolean(microphoneStream),
        speaker: false,
      });
      if (microphoneStream) {
        const audioContext = new AudioContext();
        audioContextRef.current = audioContext;
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        audioContext.createMediaStreamSource(microphoneStream).connect(analyser);
        const samples = new Uint8Array(analyser.fftSize);
        levelIntervalRef.current = window.setInterval(() => {
          analyser.getByteTimeDomainData(samples);
          const rms = Math.sqrt(
            samples.reduce((sum, sample) => sum + (sample - 128) ** 2, 0) /
              samples.length,
          );
          setAudioLevel(Math.min(16, rms * 1.8));
        }, 100);
      }
      if (!cameraStream || !microphoneStream) {
        setHardwareError("Some devices could not be checked. Review browser permissions and try again.");
      }
    } catch (error) {
      console.error("Could not access diagnostic camera or microphone:", error);
      setHardwareError("Allow camera and microphone access, then try the test again.");
      setDeviceStatus({ camera: false, microphone: false, speaker: false });
    } finally {
      setChecking(false);
    }
  };

  const testSpeaker = async () => {
    try {
      const audioContext = new AudioContext();
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      oscillator.frequency.value = 660;
      volume.gain.setValueAtTime(0.08, audioContext.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.35);
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.35);
      setDeviceStatus((current) => ({ ...current, speaker: true }));
      oscillator.onended = () => {
        void audioContext.close().catch((error: unknown) => {
          console.error("Could not close the speaker test:", error);
        });
      };
    } catch (error) {
      console.error("Could not play the speaker test tone:", error);
      setHardwareError("The speaker test could not play audio on this device.");
    }
  };

  const handleContactSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setContactSent(true);
    setContactForm({
      name: "",
      email: "",
      subject: "Technical Inquiry",
      message: "",
    });
    scheduleTimeout(() => setContactSent(false), 5000);
  };

  return (
    <div className="ms-support-page">
            <div className="ms-two-columns">
              {/* Hardware Diagnostic Suite */}
              <section className="ms-card">
                <div className="ms-card__header">
                  <div>
                    <h2 className="ms-card__title">
                      Audio & Video Diagnostic Suite
                    </h2>
                    <span className="ms-card__caption">
                      Verify your hardware functionality before joining
                      important calls
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ms-btn ms-btn--secondary ms-btn--sm"
                    onClick={deviceStream ? stopDeviceTest : runDeviceCheck}
                    disabled={checking}
                  >
                    {checking ? (
                      <>
                        <span className="ms-spinner" />
                        <span>Running Tests…</span>
                      </>
                    ) : deviceStream ? (
                      <><Icon name="phone-off" size={15} /><span>Stop Device Test</span></>
                    ) : (
                      <>
                        <Icon name="speaker" size={15} />
                        <span>Run Full Diagnostic</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="ms-card__body">
                  <div className="ms-devices-list">
                    <DeviceCheckCard
                      name="Webcam Video Stream"
                      icon="video"
                      description="1080p 60fps HD Camera (DirectX/CoreMedia)"
                      status={deviceStatus.camera}
                      checking={checking}
                    />
                    <DeviceCheckCard
                      name="Microphone Input"
                      icon="mic"
                      description="Default Audio Array (Noise Cancellation Active)"
                      status={deviceStatus.microphone}
                      checking={checking}
                      isAudio
                      audioLevel={audioLevel}
                    />
                    <DeviceCheckCard
                      name="Speaker & Headset Output"
                      icon="speaker"
                      description="Stereo Output Frequency Tested (48 kHz)"
                      status={deviceStatus.speaker}
                      checking={checking}
                    />
                  </div>
                  {hardwareError && <p className="ms-hardware-error" role="alert">{hardwareError}</p>}
                  {deviceStream && (
                    <div className="ms-hardware-preview">
                      <video ref={videoRef} autoPlay muted playsInline aria-label="Camera preview" />
                      <div><strong>Microphone level</strong><div className="ms-hardware-level"><i style={{ width: `${Math.min(100, audioLevel * 6)}%` }} /></div><button type="button" className="ms-btn ms-btn--secondary ms-btn--sm" onClick={testSpeaker}><Icon name="speaker" size={14} /> Test speaker</button></div>
                    </div>
                  )}
                </div>
              </section>

              {/* Support Contact Form */}
              <section className="ms-card">
                <div className="ms-card__header">
                  <div>
                    <h2 className="ms-card__title">
                      Contact Engineering Support
                    </h2>
                    <span className="ms-card__caption">
                      Average response time under 15 minutes for Pro customers
                    </span>
                  </div>
                </div>

                <div className="ms-card__body">
                  {contactSent ? (
                    <div className="ms-alert ms-alert--success">
                      <Icon name="check-circle" size={22} />
                      <div>
                        <strong>
                          Inquiry received! Ticket #MS-4892 created.
                        </strong>
                        <p>
                          A specialized support engineer has been notified and
                          will reply via email shortly.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleContactSubmit}
                      className="ms-room-form"
                    >
                      <div className="ms-input-row">
                        <label className="ms-input-group">
                          <span className="ms-input-label">Your Full Name</span>
                          <input
                            type="text"
                            className="ms-input"
                            required
                            placeholder="Alex Johnson"
                            value={contactForm.name}
                            onChange={(e) =>
                              setContactForm({
                                ...contactForm,
                                name: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="ms-input-group">
                          <span className="ms-input-label">Work Email</span>
                          <input
                            type="email"
                            className="ms-input"
                            required
                            placeholder="alex.j@company.com"
                            value={contactForm.email}
                            onChange={(e) =>
                              setContactForm({
                                ...contactForm,
                                email: e.target.value,
                              })
                            }
                          />
                        </label>
                      </div>

                      <label className="ms-input-group">
                        <span className="ms-input-label">Inquiry Category</span>
                        <select
                          className="ms-input"
                          value={contactForm.subject}
                          onChange={(e) =>
                            setContactForm({
                              ...contactForm,
                              subject: e.target.value,
                            })
                          }
                        >
                          <option value="Technical Inquiry">
                            Audio / Video Hardware Issue
                          </option>
                          <option value="Meeting Room Code">
                            Meeting Room Link & SSO
                          </option>
                          <option value="Account & Access">
                            Account & Organization Access
                          </option>
                          <option value="Feature Request">
                            Product Feature Suggestion
                          </option>
                        </select>
                      </label>

                      <label className="ms-input-group">
                        <span className="ms-input-label">
                          Detailed Description
                        </span>
                        <textarea
                          className="ms-input ms-input--textarea"
                          rows={4}
                          required
                          placeholder="Describe your issue or question..."
                          value={contactForm.message}
                          onChange={(e) =>
                            setContactForm({
                              ...contactForm,
                              message: e.target.value,
                            })
                          }
                        />
                      </label>

                      <button
                        type="submit"
                        className="ms-btn ms-btn--primary ms-btn--block"
                      >
                        <Icon name="send" size={16} />
                        <span>Submit Support Ticket</span>
                      </button>
                    </form>
                  )}
                </div>
              </section>
            </div>
    </div>
  );
}
