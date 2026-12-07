import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Mic, MicOff, Phone, PhoneOff, Send } from "lucide-react";
import {
  EDUCATIONS,
  EXPERIENCES,
  SOFTWARE_SKILLS,
  UI_COPY,
  type Language,
} from "./data/florianProfile";
import { useLiveVoice } from "./hooks/useLiveVoice";
import { VoiceVisualizer } from "./components/VoiceVisualizer";
import { CvModal } from "./components/CvModal";

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function App() {
  const [language, setLanguage] = useState<Language>("fr");
  const [textInput, setTextInput] = useState("");
  const [cvOpen, setCvOpen] = useState(false);

  const voice = useLiveVoice(language, "Charon");
  const copy = UI_COPY[language];
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [voice.transcript]);

  const handleLanguageSwitch = (nextLang: Language) => {
    setLanguage(nextLang);
    voice.notifyLanguageChange(nextLang);
  };

  const handlePromptClick = (promptText: string) => {
    const voiceSection = document.getElementById("voice");
    voiceSection?.scrollIntoView({ behavior: "smooth", block: "start" });
    voice.sendTextPrompt(promptText);
  };

  const handleTextSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const message = textInput;
    setTextInput("");
    voice.sendTextPrompt(message);
  };

  const liveStatusLabel =
    voice.status === "connecting"
      ? copy.connecting
      : voice.status === "connected"
        ? voice.isSpeaking
          ? copy.speaking
          : copy.listening
        : copy.standby;

  return (
    <div className="min-h-screen text-[#FAF5F0]">
      {/* Top Bar Contract: 1 row, 3 zones, gap-8 */}
      <header className="sticky top-0 z-30 border-b vice-hairline bg-[#12091E]/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#voice"
            className="gta-display text-2xl tracking-wider text-[#FAF5F0] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FBC06B]"
          >
            FLORIAN DANG
          </a>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-sm font-medium text-[#EBD8CE]/80 md:flex"
          >
            <a
              href="#voice"
              className="transition-colors hover:text-[#FAF5F0] whitespace-nowrap shrink-0"
            >
              {copy.navVoice}
            </a>
            <a
              href="#experience"
              className="transition-colors hover:text-[#FAF5F0] whitespace-nowrap shrink-0"
            >
              {copy.navExperience}
            </a>
            <a
              href="#education"
              className="transition-colors hover:text-[#FAF5F0] whitespace-nowrap shrink-0"
            >
              {copy.navEducation}
            </a>
            <a
              href="#profile"
              className="transition-colors hover:text-[#FAF5F0] whitespace-nowrap shrink-0"
            >
              {copy.navProfile}
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setCvOpen(true)}
              className="rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-[#FAF5F0] transition-colors hover:border-[#FBC06B]/60 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FBC06B] whitespace-nowrap shrink-0"
            >
              {copy.viewCv}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        {/* Hero Split — Neymar Voice Assistant as primary focal anchor */}
        <section id="voice" className="py-14 md:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: GTA Display Hierarchy & Language Controls */}
            <div className="flex flex-col justify-between gap-10 lg:col-span-6">
              <div className="space-y-6">
                <p className="text-xs font-medium tracking-wide text-[#FBC06B]">
                  {copy.kicker}
                </p>

                <h1 className="gta-display gta-gradient-text text-[clamp(3.25rem,6vw,5.4rem)]">
                  {copy.headline}
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-[#F2E5DE]/85">
                  {copy.lead}
                </p>

                {/* Functional Language Selector (Segmented Control) */}
                <div className="pt-2">
                  <div
                    role="group"
                    aria-label="Language"
                    className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-[#0E0818]/65 p-1"
                  >
                    {(
                      [
                        { code: "fr", label: "Français" },
                        { code: "en", label: "English" },
                        { code: "es", label: "Español" },
                      ] as const
                    ).map((item) => {
                      const active = language === item.code;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => handleLanguageSwitch(item.code)}
                          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FBC06B] ${
                            active
                              ? "bg-[#FAF5F0] text-[#12091E]"
                              : "text-[#EBD8CE]/75 hover:text-[#FAF5F0]"
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Quick Voice Topics */}
              <div className="space-y-3 border-t vice-hairline pt-6">
                <p className="text-xs font-medium text-[#EBD8CE]/65">
                  {copy.suggestedHeading}
                </p>
                <div className="flex flex-col divide-y divide-white/10">
                  {copy.prompts.map((prompt) => (
                    <button
                      key={prompt.label}
                      type="button"
                      onClick={() => handlePromptClick(prompt.text)}
                      className="group flex items-center justify-between gap-4 py-3 text-left text-sm text-[#FAF5F0]/90 transition-colors hover:text-[#FBC06B] focus-visible:outline-2 focus-visible:outline-[#FBC06B]"
                    >
                      <span className="truncate">{prompt.label}</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[#EBD8CE]/50 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FBC06B]" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Minimalistic Neymar Live Voice Console */}
            <div className="lg:col-span-6">
              <div className="vice-surface flex h-full flex-col justify-between rounded-2xl p-6 md:p-8">
                {/* Console Header */}
                <div className="flex items-start justify-between gap-4 border-b vice-hairline pb-5">
                  <div>
                    <h2 className="gta-display text-3xl text-[#FAF5F0]">NEYMAR</h2>
                    <p className="mt-1 text-xs text-[#EBD8CE]/70">
                      {copy.voiceLabel}: Charon · FR / EN / ES
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-right">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#F2E5DE]/85">
                      {voice.status === "connected" && (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full bg-[#5CE1E6]"
                        />
                      )}
                      <span className="whitespace-nowrap">{liveStatusLabel}</span>
                    </div>
                    {voice.status === "connected" && (
                      <span className="font-mono text-xs text-[#FBC06B] tabular-nums">
                        {formatDuration(voice.callSeconds)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Acoustic Visualizer */}
                <div className="py-6">
                  <VoiceVisualizer
                    status={voice.status}
                    isSpeaking={voice.isSpeaking}
                    isMuted={voice.isMuted}
                    inputAnalyserRef={voice.inputAnalyserRef}
                    outputAnalyserRef={voice.outputAnalyserRef}
                  />
                </div>

                {/* Live Transcript */}
                <div className="vice-scroll mb-6 flex-1 min-h-40 max-h-56 overflow-y-auto border-y vice-hairline py-4">
                  {voice.transcript.length === 0 ? (
                    <p className="text-sm leading-relaxed text-[#EBD8CE]/60">
                      {copy.transcriptEmpty}
                    </p>
                  ) : (
                    <div className="space-y-3.5 pr-1">
                      {voice.transcript.map((entry) => (
                        <div key={entry.id} className="space-y-0.5">
                          <span
                            className={`text-xs font-semibold ${
                              entry.speaker === "neymar"
                                ? "text-[#FBC06B]"
                                : "text-[#5CE1E6]"
                            }`}
                          >
                            {entry.speaker === "neymar"
                              ? copy.neymarLabel
                              : copy.youLabel}
                          </span>
                          <p className="text-sm leading-relaxed text-[#FAF5F0]/90">
                            {entry.text}
                          </p>
                        </div>
                      ))}
                      <div ref={transcriptEndRef} />
                    </div>
                  )}
                </div>

                {/* Error / Microphone Notices */}
                {voice.error && (
                  <p
                    role="alert"
                    className="mb-4 text-xs font-medium text-[#FF8BA7]"
                  >
                    {voice.error}
                  </p>
                )}

                {voice.micWarning && !voice.error && (
                  <p
                    role="status"
                    className="mb-4 text-xs leading-relaxed text-[#FBC06B]"
                  >
                    {voice.micWarning}
                  </p>
                )}

                {/* Primary Voice Actions + Text Fallback */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    {voice.status === "idle" ? (
                      <button
                        type="button"
                        onClick={() => voice.startCall()}
                        className="inline-flex min-h-11 flex-1 items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#FF6B8B] via-[#FF8E72] to-[#FBC06B] px-6 py-3 text-sm font-bold text-[#12091E] transition-transform duration-150 hover:brightness-105 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBC06B] whitespace-nowrap"
                      >
                        <Phone className="h-4 w-4" />
                        <span>{copy.startCall}</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={voice.endCall}
                          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2.5 rounded-xl bg-[#FAF5F0] px-6 py-3 text-sm font-bold text-[#12091E] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-[#FBC06B] whitespace-nowrap"
                        >
                          <PhoneOff className="h-4 w-4" />
                          <span>
                            {voice.status === "connecting"
                              ? copy.connecting
                              : copy.endCall}
                          </span>
                        </button>

                        {voice.micAvailable && (
                          <button
                            type="button"
                            onClick={voice.toggleMute}
                            aria-pressed={voice.isMuted}
                            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FBC06B] ${
                              voice.isMuted
                                ? "border-[#FF6B8B]/60 bg-[#FF6B8B]/15 text-[#FAF5F0]"
                                : "border-white/15 bg-white/5 text-[#FAF5F0] hover:bg-white/10"
                            }`}
                          >
                            {voice.isMuted ? (
                              <MicOff className="h-4 w-4" />
                            ) : (
                              <Mic className="h-4 w-4" />
                            )}
                            <span>{voice.isMuted ? copy.unmute : copy.mute}</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  <form onSubmit={handleTextSubmit} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder={copy.inputPlaceholder}
                      className="min-h-11 flex-1 rounded-xl border border-white/12 bg-[#0B0614]/70 px-4 py-2.5 text-sm text-[#FAF5F0] placeholder:text-[#EBD8CE]/45 focus:border-[#FBC06B]/60 focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label={copy.send}
                      disabled={!textInput.trim()}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#FAF5F0] transition-colors hover:bg-white/15 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#FBC06B] shrink-0"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Full-Width Highlights Strip Below Hero Split */}
        <section className="border-y vice-hairline py-8">
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {copy.metrics.map((metric) => (
              <div key={metric.label} className="space-y-1">
                <p className="gta-display text-3xl text-[#FAF5F0] tabular-nums">
                  {metric.value}
                </p>
                <p className="text-xs leading-relaxed text-[#EBD8CE]/75">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Experience Section */}
        <section id="experience" className="py-16 md:py-20">
          <div className="mb-10 flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <h2 className="gta-display text-4xl text-[#FAF5F0] md:text-5xl">
              {copy.experienceHeading}
            </h2>
            <p className="text-sm text-[#EBD8CE]/75">{copy.experienceSub}</p>
          </div>

          <div className="divide-y divide-white/12 border-t vice-hairline">
            {EXPERIENCES.map((exp) => (
              <article
                key={exp.id}
                className="grid grid-cols-1 gap-6 py-8 md:grid-cols-12"
              >
                <div className="space-y-1 md:col-span-4">
                  <p className="font-mono text-xs text-[#FBC06B] tabular-nums">
                    {exp.period[language]}
                  </p>
                  <p className="text-sm font-medium text-[#EBD8CE]/80">
                    {exp.company} · {exp.location}
                  </p>
                  <p className="text-xs text-[#EBD8CE]/55">
                    {exp.contract[language]}
                  </p>
                </div>

                <div className="space-y-4 md:col-span-8">
                  <div className="flex flex-wrap items-baseline justify-between gap-4">
                    <h3 className="text-xl font-semibold text-[#FAF5F0]">
                      {exp.role[language]}
                    </h3>
                    <button
                      type="button"
                      onClick={() => handlePromptClick(exp.voicePrompt[language])}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5CE1E6] transition-colors hover:text-[#FBC06B] focus-visible:outline-2 focus-visible:outline-[#FBC06B] whitespace-nowrap shrink-0"
                    >
                      <span>{copy.askNeymar}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <ul className="space-y-2 text-sm leading-relaxed text-[#F2E5DE]/82">
                    {exp.highlights[language].map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Education Section */}
        <section id="education" className="border-t vice-hairline py-16 md:py-20">
          <div className="mb-10 flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <h2 className="gta-display text-4xl text-[#FAF5F0] md:text-5xl">
              {copy.educationHeading}
            </h2>
            <p className="text-sm text-[#EBD8CE]/75">{copy.educationSub}</p>
          </div>

          <div className="divide-y divide-white/12 border-t vice-hairline">
            {EDUCATIONS.map((edu) => (
              <div
                key={edu.id}
                className="grid grid-cols-1 items-baseline gap-3 py-6 md:grid-cols-12"
              >
                <p className="font-mono text-xs text-[#FBC06B] tabular-nums md:col-span-3">
                  {edu.period}
                </p>
                <div className="md:col-span-6">
                  <h3 className="text-base font-semibold text-[#FAF5F0]">
                    {edu.degree[language]}
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#EBD8CE]/75 md:col-span-3 md:justify-end">
                  <span>{edu.school}</span>
                  {edu.status && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#5CE1E6]">{edu.status[language]}</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Profile & Contact Section */}
        <section id="profile" className="border-t vice-hairline py-16 md:py-20">
          <div className="mb-10 flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <h2 className="gta-display text-4xl text-[#FAF5F0] md:text-5xl">
              {copy.profileHeading}
            </h2>
            <p className="text-sm text-[#EBD8CE]/75">{copy.profileSub}</p>
          </div>

          <div className="vice-surface grid grid-cols-1 gap-10 rounded-2xl p-8 md:grid-cols-3">
            {/* Contact & Mobility */}
            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#FBC06B]">
                  {copy.contactLabel}
                </h3>
                <div className="space-y-1.5 text-sm text-[#FAF5F0]/90">
                  <p>91300 Massy, France</p>
                  <p>
                    <a
                      href="tel:+33783255108"
                      className="font-mono tabular-nums transition-colors hover:text-[#FBC06B]"
                    >
                      07.83.25.51.08
                    </a>
                  </p>
                  <p>
                    <a
                      href="mailto:floriandang01@gmail.com"
                      className="transition-colors hover:text-[#FBC06B]"
                    >
                      floriandang01@gmail.com
                    </a>
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 border-t vice-hairline pt-5">
                <h3 className="text-xs font-semibold text-[#FBC06B]">
                  {copy.mobilityLabel}
                </h3>
                <p className="text-sm text-[#FAF5F0]/90">{copy.mobilityValue}</p>
              </div>
            </div>

            {/* Strengths & Languages */}
            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#FBC06B]">
                  {copy.qualitiesLabel}
                </h3>
                <p className="text-sm leading-relaxed text-[#FAF5F0]/90">
                  {copy.qualities.join(" · ")}
                </p>
              </div>

              <div className="space-y-2 border-t vice-hairline pt-5">
                <h3 className="text-xs font-semibold text-[#FBC06B]">
                  {copy.languagesLabel}
                </h3>
                <div className="space-y-1.5 text-sm">
                  {copy.languages.map((langItem) => (
                    <div
                      key={langItem.name}
                      className="flex items-center justify-between gap-4"
                    >
                      <span className="text-[#FAF5F0]/90">{langItem.name}</span>
                      <span className="font-mono text-xs text-[#EBD8CE]/70">
                        {langItem.level}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Software & Interests */}
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-[#FBC06B]">
                  {copy.softwareLabel}
                </h3>
                <div className="space-y-3">
                  {SOFTWARE_SKILLS.map((tool) => (
                    <div key={tool.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm text-[#FAF5F0]/90">
                        <span>{tool.name}</span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/12">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#FF6B8B] to-[#FBC06B]"
                          style={{ width: `${tool.level}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 border-t vice-hairline pt-5">
                <h3 className="text-xs font-semibold text-[#FBC06B]">
                  {copy.interestsLabel}
                </h3>
                <p className="text-sm leading-relaxed text-[#FAF5F0]/90">
                  {copy.sports}
                </p>
                <p className="text-xs leading-relaxed text-[#EBD8CE]/70">
                  {copy.travel}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Minimalist Footer */}
      <footer className="border-t vice-hairline">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-xs text-[#EBD8CE]/65 sm:flex-row">
          <p>{copy.footerNote}</p>
          <div className="flex items-center gap-5">
            <a
              href="mailto:floriandang01@gmail.com"
              className="transition-colors hover:text-[#FAF5F0]"
            >
              floriandang01@gmail.com
            </a>
            <button
              type="button"
              onClick={() => setCvOpen(true)}
              className="transition-colors hover:text-[#FAF5F0]"
            >
              {copy.viewCv}
            </button>
          </div>
        </div>
      </footer>

      <CvModal
        open={cvOpen}
        onClose={() => setCvOpen(false)}
        downloadLabel={copy.downloadCv}
        closeLabel={copy.closeModal}
      />
    </div>
  );
}
