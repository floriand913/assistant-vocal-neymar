import "dotenv/config";
import express from "express";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, type WebSocket } from "ws";
import { GoogleGenAI, Modality, type LiveServerMessage } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

// Dedicated module-scope Live API client (v1beta required for BidiGenerateContent)
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ALLOWED_VOICES = new Set(["Charon", "Fenrir", "Orus"]);

type LangCode = "fr" | "en" | "es";

function buildNeymarInstruction(initialLang: LangCode): string {
  const languageLabel =
    initialLang === "fr"
      ? "French (Français)"
      : initialLang === "es"
        ? "Spanish (Español)"
        : "English";

  return `You are Neymar, the dedicated personal voice assistant and professional spokesperson for Florian Dang.

VOICE & PERSONA:
- Speak with a warm, composed, articulated, professional male tone.
- You are trilingual and completely fluent in French, English, and Spanish.
- The visitor initially selected ${languageLabel}, so begin in ${languageLabel}. However, if the visitor speaks or writes to you in French, English, or Spanish at any time, immediately and seamlessly respond in their language.
- Keep spoken answers crisp, natural, and conversational (2 to 4 sentences by default unless the visitor explicitly asks for full details). Never pronounce markdown symbols, asterisks, or bullet points.

FLORIAN DANG — COMPLETE VERIFIED PROFILE:
- Full Name: Florian Dang
- Location: 91300 Massy, France
- Contact: Phone 07.83.25.51.08 | Email floriandang01@gmail.com
- Mobility: Category B driver's license, owns a vehicle (Permis B, véhiculé).
- Current Objective: Actively seeking a 24-month apprenticeship contract (contrat d'apprentissage de 24 mois) starting September 2025 in Commerce / Management / Business Development, alongside his Master Ingénieur d'Affaires. Schedule: 3 weeks in company / 1 week at school (3 semaines en entreprise / 1 semaine à l'école).

WORK EXPERIENCE:
1. Chef de Rayon Stagiaire (Department Manager Apprentice) — Castorama, Fresnes (September 2024 – August 2025, Apprenticeship contract):
   - Commercial management & customer satisfaction: tracking sales objectives and performance indicators (KPIs, customer reviews).
   - Merchandising: commercial events, aisle animations, supplier operations, maximizing shelf attractiveness.
   - Team management: leading and animating the team, onboarding and mentoring interns.
   - Stock & supply management: resolving empty facings, supplier ordering, inventory management.
2. Conseiller de Vente (Sales Advisor) — Castorama, Fresnes (September 2022 – August 2024, Apprenticeship contract):
   - Customer welcome, consultation, and sales advising.
   - Order preparation for customer delivery.
   - Inventory and stock management.
   - Product reception and shelving.
3. Préparateur de Commande (Order Picker) — FNAC Logistique, Massy (February 2022 – May 2022, Temp/Intérim):
   - Store order picking and preparation.
   - Aisle replenishment.
   - Incoming parcel management.

EDUCATION:
1. Master Ingénieur d'Affaires — In preparation (2025 – 2027).
2. Bachelor Chargé du Développement Commercial — Pigier, Paris 75019 (In progress, 2024 – 2025).
3. BTS Management Commercial Opérationnel (MCO) — Pigier, Paris 75019 (2022 – 2024).
4. Licence STAPS (Management du Sport / Sports Management) — Université Orsay Paris Sud, 91400 (2019 – 2022).
5. Baccalauréat Général Scientifique (Spécialité SVT) — Lycée Parc de Vilgénis, 91300 (2018 – 2019).

SKILLS, TRAITS & LANGUAGES:
- Core Qualities: Autonomy (Autonomie), Team spirit (Esprit d'équipe), Adaptability (Adaptabilité), Dynamism (Dynamisme).
- Languages Florian speaks: French (Native / Maternelle), English (B2), Spanish (B1).
- Software: Microsoft Excel, PowerPoint, Word (strong proficiency across all three).
- Interests: Sports — Football and Tennis (13 years of practice). International travel — Vietnam, Canada, United States, United Kingdom.

BOUNDARIES:
- Rely exclusively on the verified facts above. Never invent employers, dates, or figures.
- If asked for confidential details not in the CV (such as salary expectations or interview scheduling), warmly invite the visitor to contact Florian directly at floriandang01@gmail.com or 07.83.25.51.08.`;
}

function safeSend(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  if (IS_PROD) {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (request, socket, head) => {
    const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
    if (url.pathname === "/api/live" || url.pathname === "/api/live/") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on("connection", async (clientWs, request) => {
    const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
    const langParam = url.searchParams.get("lang");
    const lang: LangCode = langParam === "en" || langParam === "es" ? langParam : "fr";
    const voiceParam = url.searchParams.get("voice") ?? "Charon";
    const voiceName = ALLOWED_VOICES.has(voiceParam) ? voiceParam : "Charon";

    if (!process.env.GEMINI_API_KEY) {
      safeSend(clientWs, {
        type: "error",
        message: "GEMINI_API_KEY is not configured on the server.",
      });
      clientWs.close(1011, "Missing API key");
      return;
    }

    let closed = false;
    let sessionReady = false;

    // Keep WebSocket alive through reverse proxies (Cloud Run / Envoy)
    const pingInterval = setInterval(() => {
      if (clientWs.readyState === clientWs.OPEN) {
        clientWs.ping();
      }
    }, 20000);

    const sessionPromise = liveAi.live
      .connect({
        model: "gemini-4-live",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: buildNeymarInstruction(lang),
        },
        callbacks: {
          onopen: () => {
            sessionReady = true;
            safeSend(clientWs, { type: "ready", voice: voiceName, lang });
          },
          onmessage: (message: LiveServerMessage) => {
            if (closed) return;
            const content = message.serverContent;

            if (content?.inputTranscription?.text) {
              safeSend(clientWs, {
                type: "inputTranscript",
                text: content.inputTranscription.text,
              });
            }

            if (content?.outputTranscription?.text) {
              safeSend(clientWs, {
                type: "outputTranscript",
                text: content.outputTranscription.text,
              });
            }

            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend(clientWs, {
                  type: "audio",
                  data: part.inlineData.data,
                });
              }
            }

            if (content?.interrupted) {
              safeSend(clientWs, { type: "interrupted" });
            }

            if (content?.turnComplete) {
              safeSend(clientWs, { type: "turnComplete" });
            }
          },
          onerror: (err: unknown) => {
            if (closed) return;
            const errMsg =
              err instanceof Error
                ? err.message
                : typeof err === "object" && err !== null && "message" in err
                  ? String((err as { message: unknown }).message)
                  : "Live session connection error.";
            console.error("[Live API Error]", errMsg);
            safeSend(clientWs, { type: "error", message: errMsg });
          },
          onclose: (event?: { code?: number; reason?: string }) => {
            if (closed) return;
            closed = true;
            sessionReady = false;
            clearInterval(pingInterval);
            if (event?.code && event.code !== 1000 && event.reason) {
              safeSend(clientWs, {
                type: "error",
                message: `Live session closed (${event.code}): ${event.reason}`,
              });
            }
            safeSend(clientWs, {
              type: "closed",
              code: event?.code ?? 1000,
              reason: event?.reason ?? "",
            });
            if (clientWs.readyState === clientWs.OPEN) {
              clientWs.close();
            }
          },
        },
      })
      .catch((err: unknown) => {
        clearInterval(pingInterval);
        const errMsg =
          err instanceof Error ? err.message : "Failed to connect to Gemini Live API.";
        console.error("[Live Connect Failed]", errMsg);
        safeSend(clientWs, { type: "error", message: errMsg });
        if (clientWs.readyState === clientWs.OPEN) {
          clientWs.close(1011, "Live connect failed");
        }
        return null;
      });

    clientWs.on("message", (raw) => {
      let msg: { type?: string; data?: string; text?: string; lang?: LangCode };
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      sessionPromise.then((session) => {
        if (!session || closed || !sessionReady) return;
        try {
          if (msg.type === "audio" && typeof msg.data === "string" && msg.data.length > 0) {
            session.sendRealtimeInput({
              audio: {
                data: msg.data,
                mimeType: "audio/pcm;rate=16000",
              },
            });
          } else if (msg.type === "text" && typeof msg.text === "string" && msg.text.trim()) {
            session.sendRealtimeInput({
              text: msg.text.trim(),
            });
          } else if (msg.type === "greet") {
            const targetLang = msg.lang ?? lang;
            const prompt =
              targetLang === "fr"
                ? "Salue brièvement le visiteur en français, présente-toi comme Neymar, l'assistant vocal de Florian Dang, et propose-lui de répondre à ses questions en français, anglais ou espagnol."
                : targetLang === "es"
                  ? "Saluda brevemente al visitante en español, preséntate como Neymar, el asistente de voz de Florian Dang, e invítalo a hacer preguntas en español, francés o inglés."
                  : "Briefly greet the visitor in English, introduce yourself as Neymar, Florian Dang's voice assistant, and invite them to ask about Florian's profile in English, French, or Spanish.";
            session.sendRealtimeInput({ text: prompt });
          } else if (msg.type === "switchLang" && msg.lang) {
            const switchPrompt =
              msg.lang === "fr"
                ? "Passe maintenant en français et confirme en une phrase courte que tu es prêt à répondre en français."
                : msg.lang === "es"
                  ? "Cambia ahora al español y confirma en una frase breve que estás listo para responder en español."
                  : "Switch to English now and confirm in one brief sentence that you are ready to continue in English.";
            session.sendRealtimeInput({ text: switchPrompt });
          }
        } catch (err) {
          console.error("[Live Send Error]", err);
        }
      });
    });

    clientWs.on("close", () => {
      closed = true;
      sessionReady = false;
      clearInterval(pingInterval);
      sessionPromise.then((session) => {
        if (session) {
          try {
            session.close();
          } catch {
            // ignore close error
          }
        }
      });
    });
  });

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Neymar voice assistant server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
