import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ExternalLink,
  Scale,
  Send,
  Volume2,
  X,
} from 'lucide-react';
import { AskResponse, Language, MetroLine } from '../types/peth';
import { UI_COPY } from '../utils/i18n';

interface ReceiptsAndAskProps {
  language: Language;
  line: MetroLine;
  attachedFrame: string | null;
  receiptsMode: boolean;
  askLoading: boolean;
  askResult: AskResponse | null;
  askError: string | null;
  onToggleReceipts: () => void;
  onClearFrame: () => void;
  onSubmitQuestion: (question: string) => void;
  onSpeakGrounded: (text: string) => void;
}

const QUICK_CHIPS = [
  'Then vs Now here',
  "What's outside right now?",
  'Best exit for landmarks',
];

export const ReceiptsAndAsk: React.FC<ReceiptsAndAskProps> = ({
  language,
  line,
  attachedFrame,
  receiptsMode,
  askLoading,
  askResult,
  askError,
  onToggleReceipts,
  onClearFrame,
  onSubmitQuestion,
  onSpeakGrounded,
}) => {
  const copy = UI_COPY[language];
  const [question, setQuestion] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim() || QUICK_CHIPS[1];
    onSubmitQuestion(q);
  };

  return (
    <section aria-label="Ask Gemini and Receipts comparison" className="space-y-3">
      <div className="rounded-2xl border border-white/10 bg-[#141B29] p-3.5 space-y-3">
        {/* Receipts Mode Toggle */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onToggleReceipts}
            className={`flex min-h-[42px] flex-1 items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${
              receiptsMode
                ? 'border-emerald-400/50 bg-emerald-950/30 text-emerald-200'
                : 'border-white/15 bg-slate-900 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-emerald-400" />
              <span>{copy.receiptsToggle}</span>
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                receiptsMode ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {receiptsMode ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        {/* Attached Camera Frame Preview */}
        {attachedFrame && (
          <div className="flex items-center justify-between rounded-xl border border-sky-400/30 bg-sky-950/20 p-2">
            <div className="flex items-center gap-2.5">
              <img
                src={attachedFrame}
                alt="Captured train window snapshot"
                className="h-12 w-16 rounded-lg object-cover"
              />
              <div className="text-xs">
                <p className="flex items-center gap-1 font-semibold text-sky-200">
                  <Camera className="h-3.5 w-3.5" />
                  <span>Window Frame Attached</span>
                </p>
                <p className="text-[11px] text-slate-400">Sent with GPS & Search/Maps</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClearFrame}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              aria-label="Remove attached camera frame"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Quick Chips */}
        <div className="flex flex-wrap gap-2">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setQuestion(chip);
                onSubmitQuestion(chip);
              }}
              className="min-h-[38px] rounded-full border border-white/15 bg-slate-900 px-3 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Question Form */}
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) e.stopPropagation();
            }}
            placeholder={copy.askPlaceholder}
            className="min-h-[44px] flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 text-xs text-white placeholder:text-slate-500 focus:border-white/40 focus:outline-none"
          />
          <button
            type="submit"
            disabled={askLoading}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: line.color }}
          >
            <Send className="h-3.5 w-3.5" />
            <span>{askLoading ? '...' : copy.askButton}</span>
          </button>
        </form>

        {askError && (
          <p className="rounded-xl border border-amber-400/30 bg-amber-950/30 p-2.5 text-xs text-amber-200">
            {askError}
          </p>
        )}
      </div>

      {/* Results: Side-by-Side Receipts Comparison OR Grounded Answer */}
      {askResult && (
        <div
          className={`animate__animated animate__fadeInUp animate__faster grid gap-3 ${
            askResult.receiptsMode && askResult.ungrounded ? 'md:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {askResult.receiptsMode && askResult.ungrounded && (
            <div className="rounded-2xl border border-rose-400/30 bg-[#18121E] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-300">
                  <AlertTriangle className="h-4 w-4" />
                  <span>{copy.ungroundedTitle}</span>
                </span>
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  {askResult.ungrounded.latencyMs}ms · 0 citations
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">
                {askResult.ungrounded.answer}
              </p>
              <p className="mt-2 text-[11px] text-rose-300/85">
                Pure model weights — no Search, Maps, or verified pack receipts.
              </p>
            </div>
          )}

          <div className="rounded-2xl border border-emerald-400/35 bg-[#101D24] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>{copy.groundedTitle}</span>
              </span>
              <button
                type="button"
                onClick={() => onSpeakGrounded(askResult.grounded.answer)}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-white/20 bg-slate-900 px-2.5 text-[11px] text-white hover:bg-slate-800 cursor-pointer"
              >
                <Volume2 className="h-3 w-3" />
                <span>Speak</span>
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-100">
              {askResult.grounded.answer}
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="font-mono-tabular text-[11px] text-slate-400">
                {askResult.grounded.latencyMs}ms · {askResult.modelUsed}
              </span>
              {askResult.grounded.sources.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-slate-900 px-2.5 py-1 text-[11px] text-sky-300 hover:bg-slate-800"
                >
                  <span>{src.title}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
