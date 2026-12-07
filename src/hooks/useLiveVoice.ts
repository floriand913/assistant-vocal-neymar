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
  const binary = atob(base64);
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

export function useLiveVoice(
  language: Language,
  voice: VoiceOption = "Charon"
): LiveVoiceState {
  const [status, setStatus] = useState<"idle" | "connecting" | "connected">("idle");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [micAvailable, setMicAvailable] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);

  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMutedRef = useRef<boolean>(false);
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

  // Call duration timer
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
    stopOutputPlayback();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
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
    isMutedRef.current = false;
    pendingPromptRef.current = null;
  }, [cleanupResources]);

  const schedulePcmPlayback = useCallback((base64Audio: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const floats = base64Pcm16ToFloat32(base64Audio);
    if (floats.length === 0) return;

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
    const startAt = Math.max(now + 0.01, nextStartTimeRef.current);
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

  const startCall = useCallback(
    async (initialPrompt?: string) => {
      if (statusRef.current !== "idle") return;

      setError(null);
      setStatus("connecting");
      setIsMuted(false);
      isMutedRef.current = false;
      pendingPromptRef.current = initialPrompt ?? null;

      try {
        // Create 24kHz playback AudioContext synchronously within user gesture
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        await outputCtx.resume();
        const outAnalyser = outputCtx.createAnalyser();
        outAnalyser.fftSize = 256;
        outAnalyser.smoothingTimeConstant = 0.8;
        outAnalyser.connect(outputCtx.destination);
        outputCtxRef.current = outputCtx;
        outputAnalyserRef.current = outAnalyser;

        // Capture microphone (16kHz target, graceful fallback if unavailable)
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
              channelCount: 1,
            },
          });
          mediaStreamRef.current = stream;
          setMicAvailable(true);

          const inputCtx = new AudioContext({ sampleRate: 16000 });
          await inputCtx.resume();
          inputCtxRef.current = inputCtx;

          const source = inputCtx.createMediaStreamSource(stream);
          sourceNodeRef.current = source;

          const inAnalyser = inputCtx.createAnalyser();
          inAnalyser.fftSize = 256;
          inAnalyser.smoothingTimeConstant = 0.8;
          inputAnalyserRef.current = inAnalyser;

          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;

          // Silent sink node so ScriptProcessor runs without feeding mic back to speakers
          const silentGain = inputCtx.createGain();
          silentGain.gain.value = 0;

          source.connect(inAnalyser);
          inAnalyser.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(inputCtx.destination);

          processor.onaudioprocess = (event) => {
            if (isMutedRef.current) return;
            const ws = wsRef.current;
            if (!ws || ws.readyState !== WebSocket.OPEN) return;

            const raw = event.inputBuffer.getChannelData(0);
            const pcm16k = downsampleBuffer(raw, inputCtx.sampleRate, 16000);
            const base64 = float32ToPcm16Base64(pcm16k);
            ws.send(JSON.stringify({ type: "audio", data: base64 }));
          };
        } catch {
          setMicAvailable(false);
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
          setError("Connection to voice server failed.");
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
        setError(err instanceof Error ? err.message : "Unable to start voice session.");
        cleanupResources();
        setStatus("idle");
      }
    },
    [appendTranscript, cleanupResources, schedulePcmPlayback, stopOutputPlayback]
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

      if (statusRef.current === "connected" && wsRef.current?.readyState === WebSocket.OPEN) {
        stopOutputPlayback();
        appendTranscript("user", trimmed);
        wsRef.current.send(JSON.stringify({ type: "text", text: trimmed }));
      } else if (statusRef.current === "idle") {
        await startCall(trimmed);
      }
    },
    [appendTranscript, startCall, stopOutputPlayback]
  );

  const notifyLanguageChange = useCallback((lang: Language) => {
    languageRef.current = lang;
    if (statusRef.current === "connected" && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "switchLang", lang }));
    }
  }, []);

  // Cleanup on unmount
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
