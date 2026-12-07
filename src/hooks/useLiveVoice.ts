import { useCallback, useEffect, useRef, useState } from "react";
import type { Language } from "../data/florianProfile";

export type VoiceOption = "Charon" | "Fenrir" | "Orus";

export interface TranscriptEntry {
  id: string;
  speaker: "user" | "neymar";
  text: string;
}

export interface LiveVoiceState {
  status: "idle" | "connecting" | "connected";
  isSpeaking: boolean;
  isMuted: boolean;
  micAvailable: boolean;
  micWarning: string | null;
  error: string | null;
  callSeconds: number;
  transcript: TranscriptEntry[];
  inputAnalyserRef: React.RefObject<AnalyserNode | null>;
  outputAnalyserRef: React.RefObject<AnalyserNode | null>;
  startCall: (initialPrompt?: string) => Promise<void>;
  endCall: () => void;
  toggleMute: () => void;
  sendTextPrompt: (text: string) => Promise<void>;
  notifyLanguageChange: (lang: Language) => void;
}

const WORKLET_CODE = `
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._buffer = [];
    this._chunkSize = 2048;
  }
  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const channel = input[0];
    for (let i = 0; i < channel.length; i++) {
      this._buffer.push(channel[i]);
    }
    while (this._buffer.length >= this._chunkSize) {
      const chunk = new Float32Array(this._buffer.splice(0, this._chunkSize));
      this.port.postMessage(chunk, [chunk.buffer]);
    }
    return true;
  }
}
registerProcessor("pcm-capture-processor", PcmCaptureProcessor);
`;

function createSafeAudioContext(preferredRate?: number): AudioContext {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (preferredRate) {
    try {
      return new AudioCtx({ sampleRate: preferredRate });
    } catch {
      return new AudioCtx();
    }
  }
  return new AudioCtx();
}

function downsampleBuffer(
  input: Float32Array,
  inputRate: number,
  targetRate: number
): Float32Array {
  if (inputRate === targetRate) return input;
  const ratio = inputRate / targetRate;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const origin = i * ratio;
    const low = Math.floor(origin);
    const high = Math.min(low + 1, input.length - 1);
    const frac = origin - low;
    result[i] = input[low] * (1 - frac) + input[high] * frac;
  }
  return result;
}

function float32ToPcm16Base64(samples: Float32Array): string {
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const normalized = base64.replace(/-/g, "+").replace(/_/g, "/").replace(/\s+/g, "");
  const binary = atob(normalized);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(byteLength / 2);
  const floats = new Float32Array(new ArrayBuffer(sampleCount * 4));
  for (let i = 0; i < sampleCount; i++) {
    floats[i] = view.getInt16(i * 2, true) / 32768;
  }
  return floats;
}

function getLocalizedMicWarning(lang: Language, err: unknown): string {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    if (lang === "fr") {
      return "Accès au micro refusé. Autorisez le microphone dans votre navigateur ou utilisez le champ texte ci-dessous (Neymar vous répondra à voix haute).";
    }
    if (lang === "es") {
      return "Acceso al micrófono denegado. Permite el micrófono en tu navegador o escribe abajo (Neymar te responderá con voz).";
    }
    return "Microphone access was denied. Allow mic access in your browser or type below — Neymar will still reply aloud.";
  }
  if (lang === "fr") {
    return "Aucun microphone détecté. Vous pouvez poser vos questions par écrit ci-dessous et écouter les réponses vocales de Neymar.";
  }
  if (lang === "es") {
    return "No se detectó ningún micrófono. Puedes escribir tus preguntas abajo y escuchar las respuestas de Neymar.";
  }
  return "No microphone detected. You can type your questions below and still hear Neymar's spoken responses.";
}

function getLocalizedConnectionError(lang: Language): string {
  if (lang === "fr") {
    return "Impossible de joindre le serveur vocal. Cliquez à nouveau sur « Démarrer l'appel » pour réessayer.";
  }
  if (lang === "es") {
    return "No se pudo conectar con el servidor de voz. Pulsa « Iniciar llamada » para volver a intentarlo.";
  }
  return "Could not connect to the voice server. Click Start Voice Call to try again.";
}

export function useLiveVoice(
  language: Language,
  voice: VoiceOption = "Charon"
): LiveVoiceState {
  const [status, setStatus] = useState<"idle" | "connecting" | "connected">("idle");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [micAvailable, setMicAvailable] = useState(true);
  const [micWarning, setMicWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const workletRef = useRef<AudioWorkletNode | null>(null);
  const workletUrlRef = useRef<string | null>(null);
  const silentGainRef = useRef<GainNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);

  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMutedRef = useRef<boolean>(false);
  const sessionReadyRef = useRef<boolean>(false);
  const languageRef = useRef<Language>(language);
  const voiceRef = useRef<VoiceOption>(voice);
  const pendingPromptRef = useRef<string | null>(null);
  const statusRef = useRef<"idle" | "connecting" | "connected">("idle");

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    voiceRef.current = voice;
  }, [voice]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    if (status !== "connected") {
      setCallSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const stopOutputPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // already ended
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setIsSpeaking(false);
  }, []);

  const appendTranscript = useCallback((speaker: "user" | "neymar", chunk: string) => {
    if (!chunk) return;
    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker) {
        const needsSpace =
          last.text.length > 0 &&
          !last.text.endsWith(" ") &&
          !chunk.startsWith(" ") &&
          !/^[.,!?;:'’)]/.test(chunk);
        const updated = {
          ...last,
          text: `${last.text}${needsSpace ? " " : ""}${chunk}`,
        };
        return [...prev.slice(0, -1), updated];
      }
      return [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          speaker,
          text: chunk.trimStart(),
        },
      ];
    });
  }, []);

  const cleanupResources = useCallback(() => {
    sessionReadyRef.current = false;
    stopOutputPlayback();

    if (workletRef.current) {
      workletRef.current.port.onmessage = null;
      try {
        workletRef.current.disconnect();
      } catch {
        // ignore
      }
      workletRef.current = null;
    }

    if (workletUrlRef.current) {
      URL.revokeObjectURL(workletUrlRef.current);
      workletUrlRef.current = null;
    }

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }

    if (silentGainRef.current) {
      try {
        silentGainRef.current.disconnect();
      } catch {
        // ignore
      }
      silentGainRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }

    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    inputAnalyserRef.current = null;

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    outputAnalyserRef.current = null;

    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      if (
        wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING
      ) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }
  }, [stopOutputPlayback]);

  const endCall = useCallback(() => {
    cleanupResources();
    setStatus("idle");
    setIsMuted(false);
    setMicWarning(null);
    isMutedRef.current = false;
    pendingPromptRef.current = null;
  }, [cleanupResources]);

  const schedulePcmPlayback = useCallback((base64Audio: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    let floats: Float32Array<ArrayBuffer>;
    try {
      floats = base64Pcm16ToFloat32(base64Audio);
    } catch {
      return;
    }
    if (floats.length === 0) return;

    // 24kHz AudioBuffer is natively resampled by Web Audio regardless of ctx.sampleRate
    const buffer = ctx.createBuffer(1, floats.length, 24000);
    buffer.copyToChannel(floats, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    if (outputAnalyserRef.current) {
      source.connect(outputAnalyserRef.current);
    } else {
      source.connect(ctx.destination);
    }

    const now = ctx.currentTime;
    const startAt =
      nextStartTimeRef.current > now ? nextStartTimeRef.current : now + 0.02;
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    setIsSpeaking(true);

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setIsSpeaking(false);
      }
    };

    source.start(startAt);
  }, []);

  const sendMicFrame = useCallback((rawSamples: Float32Array, sourceRate: number) => {
    if (isMutedRef.current || !sessionReadyRef.current) return;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;

    const pcm16k = downsampleBuffer(rawSamples, sourceRate, 16000);
    if (pcm16k.length === 0) return;
    const base64 = float32ToPcm16Base64(pcm16k);
    ws.send(JSON.stringify({ type: "audio", data: base64 }));
  }, []);

  const startCall = useCallback(
    async (initialPrompt?: string) => {
      if (statusRef.current !== "idle") return;

      setError(null);
      setMicWarning(null);
      setStatus("connecting");
      setIsMuted(false);
      isMutedRef.current = false;
      sessionReadyRef.current = false;
      pendingPromptRef.current = initialPrompt ?? null;

      try {
        // Create BOTH AudioContexts synchronously inside the user click gesture
        const outputCtx = createSafeAudioContext(24000);
        const outAnalyser = outputCtx.createAnalyser();
        outAnalyser.fftSize = 256;
        outAnalyser.smoothingTimeConstant = 0.8;
        outAnalyser.connect(outputCtx.destination);
        outputCtxRef.current = outputCtx;
        outputAnalyserRef.current = outAnalyser;

        // Native-rate input AudioContext prevents sample-rate mismatch crashes (Firefox/Safari/Bluetooth)
        const inputCtx = createSafeAudioContext();
        inputCtxRef.current = inputCtx;

        await Promise.all([
          outputCtx.state === "suspended" ? outputCtx.resume() : Promise.resolve(),
          inputCtx.state === "suspended" ? inputCtx.resume() : Promise.resolve(),
        ]);

        // Acquire microphone with graceful constraint fallback
        try {
          if (!navigator.mediaDevices?.getUserMedia) {
            throw new DOMException("getUserMedia unavailable", "NotFoundError");
          }

          let stream: MediaStream;
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              },
            });
          } catch {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          }

          mediaStreamRef.current = stream;
          setMicAvailable(true);
          setMicWarning(null);

          const source = inputCtx.createMediaStreamSource(stream);
          sourceNodeRef.current = source;

          const inAnalyser = inputCtx.createAnalyser();
          inAnalyser.fftSize = 256;
          inAnalyser.smoothingTimeConstant = 0.8;
          inputAnalyserRef.current = inAnalyser;

          const silentGain = inputCtx.createGain();
          silentGain.gain.value = 0;
          silentGainRef.current = silentGain;

          source.connect(inAnalyser);

          // Prefer AudioWorkletNode (off-main-thread, reliable), fallback to ScriptProcessorNode
          let workletAttached = false;
          if (typeof AudioWorkletNode !== "undefined" && inputCtx.audioWorklet) {
            try {
              const blob = new Blob([WORKLET_CODE], { type: "application/javascript" });
              const workletUrl = URL.createObjectURL(blob);
              workletUrlRef.current = workletUrl;
              await inputCtx.audioWorklet.addModule(workletUrl);

              const workletNode = new AudioWorkletNode(inputCtx, "pcm-capture-processor");
              workletRef.current = workletNode;
              workletNode.port.onmessage = (event: MessageEvent<Float32Array>) => {
                sendMicFrame(event.data, inputCtx.sampleRate);
              };

              inAnalyser.connect(workletNode);
              workletNode.connect(silentGain);
              silentGain.connect(inputCtx.destination);
              workletAttached = true;
            } catch {
              workletAttached = false;
            }
          }

          if (!workletAttached) {
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;
            processor.onaudioprocess = (event) => {
              const raw = event.inputBuffer.getChannelData(0);
              sendMicFrame(raw, inputCtx.sampleRate);
            };
            inAnalyser.connect(processor);
            processor.connect(silentGain);
            silentGain.connect(inputCtx.destination);
          }
        } catch (micErr) {
          setMicAvailable(false);
          setMicWarning(getLocalizedMicWarning(languageRef.current, micErr));
        }

        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${protocol}//${window.location.host}/api/live?lang=${encodeURIComponent(
          languageRef.current
        )}&voice=${encodeURIComponent(voiceRef.current)}`;

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onmessage = (event) => {
          let msg: {
            type?: string;
            data?: string;
            text?: string;
            message?: string;
          };
          try {
            msg = JSON.parse(event.data);
          } catch {
            return;
          }

          if (msg.type === "ready") {
            sessionReadyRef.current = true;
            setStatus("connected");
            if (pendingPromptRef.current) {
              const prompt = pendingPromptRef.current;
              pendingPromptRef.current = null;
              appendTranscript("user", prompt);
              ws.send(JSON.stringify({ type: "text", text: prompt }));
            } else {
              ws.send(JSON.stringify({ type: "greet", lang: languageRef.current }));
            }
          } else if (msg.type === "audio" && msg.data) {
            schedulePcmPlayback(msg.data);
          } else if (msg.type === "inputTranscript" && msg.text) {
            appendTranscript("user", msg.text);
          } else if (msg.type === "outputTranscript" && msg.text) {
            appendTranscript("neymar", msg.text);
          } else if (msg.type === "interrupted") {
            stopOutputPlayback();
          } else if (msg.type === "error" && msg.message) {
            setError(msg.message);
          } else if (msg.type === "closed") {
            cleanupResources();
            setStatus("idle");
          }
        };

        ws.onerror = () => {
          setError(getLocalizedConnectionError(languageRef.current));
          cleanupResources();
          setStatus("idle");
        };

        ws.onclose = () => {
          if (statusRef.current !== "idle") {
            cleanupResources();
            setStatus("idle");
          }
        };
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : getLocalizedConnectionError(languageRef.current)
        );
        cleanupResources();
        setStatus("idle");
      }
    },
    [appendTranscript, cleanupResources, schedulePcmPlayback, sendMicFrame, stopOutputPlayback]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      return next;
    });
  }, []);

  const sendTextPrompt = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      if (outputCtxRef.current?.state === "suspended") {
        outputCtxRef.current.resume().catch(() => {});
      }

      if (
        statusRef.current === "connected" &&
        sessionReadyRef.current &&
        wsRef.current?.readyState === WebSocket.OPEN
      ) {
        stopOutputPlayback();
        appendTranscript("user", trimmed);
        wsRef.current.send(JSON.stringify({ type: "text", text: trimmed }));
      } else if (statusRef.current === "connecting") {
        pendingPromptRef.current = trimmed;
      } else if (statusRef.current === "idle") {
        await startCall(trimmed);
      }
    },
    [appendTranscript, startCall, stopOutputPlayback]
  );

  const notifyLanguageChange = useCallback((lang: Language) => {
    languageRef.current = lang;
    if (
      statusRef.current === "connected" &&
      sessionReadyRef.current &&
      wsRef.current?.readyState === WebSocket.OPEN
    ) {
      wsRef.current.send(JSON.stringify({ type: "switchLang", lang }));
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  return {
    status,
    isSpeaking,
    isMuted,
    micAvailable,
    micWarning,
    error,
    callSeconds,
    transcript,
    inputAnalyserRef,
    outputAnalyserRef,
    startCall,
    endCall,
    toggleMute,
    sendTextPrompt,
    notifyLanguageChange,
  };
}
