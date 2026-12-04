import React, { useState } from 'react';
import {
  Camera,
  ExternalLink,
  Loader2,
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

const QUICK_PROMPTS = [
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
    const q = question.trim() || QUICK_PROMPTS[1];
    onSubmitQuestion(q);
  };

  return (
    <section
      aria-label="Ask about this route"
      className="rounded-2xl border border-white/10 bg-[#101624] p-5 space-y-4"
    >
      <div>
        <h2 className="text-base font-bold text-white">{copy.askTitle}</h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Grounded with Google Search, Maps, and Pune heritage records.
        </p>
      </div>

      {/* Attached Camera Frame Preview */}
      {attachedFrame && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#090D16] p-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={attachedFrame}
              alt="Captured train window snapshot"
              className="h-12 w-16 shrink-0 rounded-lg object-cover"
            />
            <div className="min-w-0 text-xs">
              <p className="flex items-center gap-1.5 font-medium text-white truncate">
                <Camera className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                <span>Window photo attached</span>
              </p>
              <p className="text-slate-400">Included with your question</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClearFrame}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
            aria-label="Remove attached photo"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Quick Prompt Buttons */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => {
              setQuestion(chip);
              onSubmitQuestion(chip);
            }}
            className="min-h-[38px] rounded-xl border border-white/10 bg-[#090D16] px-3 text-xs text-slate-300 transition hover:border-white/25 hover:text-white cursor-pointer whitespace-nowrap"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) e.stopPropagation();
          }}
          placeholder={copy.askPlaceholder}
          className="min-h-[44px] flex-1 rounded-xl border border-white/10 bg-[#090D16] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-white/30 focus:outline-none"
        />
        <button
          type="submit"
          disabled={askLoading}
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          style={{ backgroundColor: line.color }}
        >
          {askLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
          <span>{copy.askButton}</span>
        </button>
      </form>

      {/* Subtle Grounding Comparison Checkbox */}
      <label className="flex items-center gap-2.5 text-xs text-slate-400 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={receiptsMode}
          onChange={onToggleReceipts}
          className="h-4 w-4 rounded border-white/20 bg-[#090D16] accent-sky-500 cursor-pointer"
        />
        <span>{copy.receiptsToggle}</span>
      </label>

      {askError && (
        <p className="rounded-xl border border-amber-400/25 bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-200">
          {askError}
        </p>
      )}

      {/* Grounded Answer / Comparison */}
      {askResult && (
        <div className="space-y-4 border-t border-white/[0.08] pt-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-emerald-300">{copy.groundedTitle}</p>
              <button
                type="button"
                onClick={() => onSpeakGrounded(askResult.grounded.answer)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900 px-2.5 text-xs text-slate-200 transition hover:bg-slate-800 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Listen</span>
              </button>
            </div>
            <p className="text-sm leading-relaxed text-slate-100">
              {askResult.grounded.answer}
            </p>
            {askResult.grounded.sources.length > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1">
                {askResult.grounded.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-sky-300 hover:underline"
                  >
                    <span>{src.title}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {askResult.receiptsMode && askResult.ungrounded && (
            <div className="border-t border-white/[0.08] pt-3.5 space-y-1.5">
              <p className="text-xs font-semibold text-slate-400">
                {copy.ungroundedTitle} · No web citations
              </p>
              <p className="text-sm leading-relaxed text-slate-300">
                {askResult.ungrounded.answer}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
