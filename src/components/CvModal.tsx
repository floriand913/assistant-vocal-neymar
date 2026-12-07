import { useEffect } from "react";
import { Download, X } from "lucide-react";
import { CV_PDF_PATH } from "../data/florianProfile";

interface CvModalProps {
  open: boolean;
  onClose: () => void;
  downloadLabel: string;
  closeLabel: string;
}

export function CvModal({ open, onClose, downloadLabel, closeLabel }: CvModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Florian Dang CV"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md md:p-8"
      onClick={onClose}
    >
      <div
        className="vice-surface flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b vice-hairline px-6 py-4">
          <div className="flex items-baseline gap-3 min-w-0">
            <span className="gta-display text-xl text-[#FAF5F0] whitespace-nowrap">
              FLORIAN DANG
            </span>
            <span className="text-xs text-[#E8D5CB]/70 truncate">CV 2025 · PDF</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href={CV_PDF_PATH}
              download="CV_Florian_Dang_2025.pdf"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-[#FAF5F0] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FBC06B] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloadLabel}</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-[#FAF5F0] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FBC06B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-[#140B22]">
          <iframe
            src={CV_PDF_PATH}
            title="Florian Dang CV"
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
}
