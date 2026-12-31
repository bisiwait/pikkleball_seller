"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { DiagnosisResultList } from "@/components/diagnosis/diagnosis-result-list";
import { SharePanel } from "@/components/shared/share-panel";
import { computeDiagnosisOutcome } from "@/app/pickleball/diagnosis/actions";
import {
  trackDiagnosisComplete,
  trackDiagnosisStart,
} from "@/lib/analytics/events";
import {
  DIAGNOSIS_QUESTIONS,
  isCompleteAnswers,
  TYPE_COPY,
  type DiagnosisQuestionId,
} from "@/lib/diagnosis/questions";
import type { DiagnosisOutcome } from "@/lib/diagnosis/types";
import type { ShareContent } from "@/lib/share/gear-share";
import { TAP } from "@/lib/ui/touch-classes";

interface PaddleDiagnosisClientProps {
  sharePageUrl: string;
}

export function PaddleDiagnosisClient({
  sharePageUrl,
}: PaddleDiagnosisClientProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<
    Partial<Record<DiagnosisQuestionId, string>>
  >({});
  const [outcome, setOutcome] = useState<DiagnosisOutcome | null>(null);
  const [pending, setPending] = useState(false);
  const startedRef = useRef(false);

  const question = DIAGNOSIS_QUESTIONS[step];
  const progress = outcome
    ? 100
    : Math.round(((step + 1) / DIAGNOSIS_QUESTIONS.length) * 100);

  const shareContent: ShareContent | null = useMemo(() => {
    if (!outcome) return null;
    const label = TYPE_COPY[outcome.type].shareLabel;
    const headline = `パドル診断の結果は「${label}タイプ」でした`;
    return {
      headline,
      body: `${headline}。あなたも診断してみて！ ${sharePageUrl}`,
      url: sharePageUrl,
    };
  }, [outcome, sharePageUrl]);

  useEffect(() => {
    if (!outcome) return;
    trackDiagnosisComplete({ diagnosisType: outcome.type });
  }, [outcome]);

  async function selectOption(value: string) {
    if (!startedRef.current) {
      startedRef.current = true;
      trackDiagnosisStart();
    }

    const id = question.id as DiagnosisQuestionId;
    const nextAnswers = { ...answers, [id]: value };
    setAnswers(nextAnswers);

    if (step < DIAGNOSIS_QUESTIONS.length - 1) {
      setStep((s) => s + 1);
      return;
    }

    if (!isCompleteAnswers(nextAnswers)) return;
    setPending(true);
    try {
      const result = await computeDiagnosisOutcome(
        nextAnswers as Record<DiagnosisQuestionId, string>,
      );
      setOutcome(result);
    } finally {
      setPending(false);
    }
  }

  function goBack() {
    if (outcome) {
      setOutcome(null);
      setStep(DIAGNOSIS_QUESTIONS.length - 1);
      return;
    }
    if (step > 0) setStep((s) => s - 1);
  }

  function restart() {
    setStep(0);
    setAnswers({});
    setOutcome(null);
    startedRef.current = false;
  }

  if (outcome) {
    return (
      <div className="flex min-h-[min(100dvh,720px)] flex-col">
        <DiagnosisHeader progress={100} onBack={goBack} showBack />

        <DiagnosisBody>
          <h2 className="text-xl font-semibold text-zinc-900">
            {outcome.typeTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            {outcome.typeDescription}
          </p>

          <DiagnosisResultList picks={outcome.picks} />

          {shareContent ? (
            <div className="mt-6">
              <SharePanel
                content={shareContent}
                siteMarket="jp"
                pageType="diagnosis"
                variant="compact"
              />
            </div>
          ) : null}

          <p className="mt-4 text-[11px] leading-relaxed text-zinc-500">
            購入リンクはアフィリエイト（紹介）プログラムを利用している場合があります。診断結果はスペックと価格データに基づく目安であり、上達や健康状態を保証するものではありません。
          </p>

          <button
            type="button"
            onClick={restart}
            className={`${TAP} mt-4 w-full rounded-lg border border-zinc-200 bg-white py-3 text-sm font-semibold text-zinc-800 hover:bg-zinc-50`}
          >
            もう一度診断する
          </button>
        </DiagnosisBody>
      </div>
    );
  }

  const currentValue = answers[question.id as DiagnosisQuestionId];

  return (
    <div className="flex min-h-[min(100dvh,640px)] flex-col">
      <DiagnosisHeader
        progress={progress}
        onBack={goBack}
        showBack={step > 0}
      />

      <DiagnosisBody>
        <p className="text-xs font-medium text-teal-700">
          質問 {step + 1} / {DIAGNOSIS_QUESTIONS.length}
        </p>
        <h2 className="mt-1 text-lg font-semibold leading-snug text-zinc-900">
          {question.prompt}
        </h2>

        <ul className="mt-4 space-y-2">
          {question.options.map((option) => {
            const selected = currentValue === option.value;
            return (
              <li key={option.value}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void selectOption(option.value)}
                  className={`${TAP} w-full rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-colors disabled:opacity-60 ${
                    selected
                      ? "border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-200"
                      : "border-zinc-200 bg-white text-zinc-800 hover:border-teal-300 hover:bg-teal-50/50"
                  }`}
                >
                  {option.label}
                </button>
              </li>
            );
          })}
        </ul>
      </DiagnosisBody>
    </div>
  );
}

function DiagnosisHeader({
  progress,
  onBack,
  showBack,
}: {
  progress: number;
  onBack: () => void;
  showBack: boolean;
}) {
  return (
    <div className="sticky top-0 z-10 -mx-4 bg-zinc-50/95 px-4 pb-2 pt-1 backdrop-blur sm:mx-0 sm:px-0">
      <div className="flex items-center gap-2">
        {showBack ? (
          <button
            type="button"
            onClick={onBack}
            className={`${TAP} inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700`}
            aria-label="前の質問へ"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        ) : (
          <span className="h-10 w-10 shrink-0" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <div className="h-2 overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function DiagnosisBody({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col pt-2">{children}</div>
  );
}