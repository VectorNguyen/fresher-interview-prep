import type { PracticeFeedbackView } from '../../lib/viewModels';
import { V2Alert, V2Badge, V2EmptyState, V2IconCheck, V2IconHint, V2IconSpark, V2ScorePill } from './primitives';
import type { UiScreenState } from './types';

export interface PracticeFeedbackCardProps {
  uiState?: UiScreenState;
  usedHint?: boolean;
  isAiGenerated?: boolean;
  /** Dữ liệu thật từ API (khi có sẽ hiển thị 100% dữ liệu thật, không dùng mẫu tĩnh). */
  feedback?: PracticeFeedbackView;
  questionNumber?: number;
  totalQuestions?: number;
  skillLabel?: string | null;
  levelLabel?: string;
  onNext?: () => void;
  nextLabel?: string;
  busy?: boolean;
  compact?: boolean;
}

const CRITERION_META: ReadonlyArray<{
  key: 'accuracy' | 'structure' | 'examples';
  label: string;
}> = [
  { key: 'accuracy', label: 'Độ đúng kỹ thuật (50%)' },
  { key: 'structure', label: 'Cấu trúc trình bày (25%)' },
  { key: 'examples', label: 'Ví dụ cụ thể (25%)' },
];

export function PracticeFeedbackCard({
  uiState = 'default',
  usedHint = true,
  isAiGenerated = false,
  feedback,
  questionNumber = 1,
  totalQuestions = 5,
  skillLabel,
  levelLabel,
  onNext,
  nextLabel = 'Câu tiếp theo →',
  busy = false,
  compact = false,
}: PracticeFeedbackCardProps) {
  const isFocus = uiState === 'focus';

  if (uiState === 'loading') {
    return (
      <section aria-label="Thẻ chấm điểm ôn tập (đang tải)" className={compact ? 'space-y-4' : 'max-w-4xl mx-auto px-4 sm:px-6 py-6'} aria-busy="true">
        <div className="dm-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="dm-skeleton h-6 w-52" />
            <div className="dm-skeleton h-9 w-24" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="dm-skeleton h-16" />
            <div className="dm-skeleton h-16" />
            <div className="dm-skeleton h-16" />
          </div>
          <div className="dm-skeleton h-28 w-full" />
          <div className="dm-skeleton h-28 w-full" />
        </div>
      </section>
    );
  }

  if (uiState === 'empty') {
    return (
      <section aria-label="Thẻ chấm điểm ôn tập (chưa nộp)" className={compact ? '' : 'max-w-4xl mx-auto px-4 sm:px-6 py-6'}>
        <V2EmptyState
          title="Đáp án chuẩn chỉ mở sau khi bạn nộp câu trả lời"
          description="Ở chế độ Ôn tập, bạn có thể bấm Xem gợi ý trước khi trả lời. Ngay sau khi nộp bài hợp lệ (≥ 10 ký tự), điểm /100, nhận xét và đáp án chuẩn sẽ hiển thị tại đây."
          action={
            <button type="button" className="dm-btn-outline">
              <V2IconHint className="h-4 w-4 text-warning" />
              <span>Xem gợi ý ngắn</span>
            </button>
          }
        />
      </section>
    );
  }

  // Real data mode vs DEV preview fallback
  const effectiveUsedHint = feedback ? feedback.hintUsed : usedHint;
  const totalScore100 = feedback ? feedback.score100 : 80;
  const evidenceByCriterion = new Map(feedback?.evidence.map((e) => [e.criterion, e]) ?? []);

  const criteriaCards = feedback
    ? CRITERION_META.map((meta) => {
        const ev = evidenceByCriterion.get(meta.key);
        return {
          key: meta.key,
          name: meta.label,
          score: feedback.criteria100[meta.key],
          feedbackText: ev?.feedbackText ?? '',
          quote: ev?.originalQuote ?? null,
          citationStatus: ev?.citationStatus ?? 'unverified',
        };
      })
    : [
        {
          key: 'accuracy' as const,
          name: 'Độ đúng kỹ thuật (50%)',
          score: 80,
          feedbackText: 'Giải thích đúng thời điểm chạy của useEffect và hàm cleanup.',
          quote: 'useEffect chạy sau khi DOM commit và cleanup chạy trước lần effect kế tiếp',
          citationStatus: 'verified' as const,
        },
        {
          key: 'structure' as const,
          name: 'Cấu trúc trình bày (25%)',
          score: 80,
          feedbackText: 'Tách rõ 2 giai đoạn trình bày mạch lạc.',
          quote: 'Tách rõ 2 giai đoạn: mount/update và cleanup khi unmount',
          citationStatus: 'verified' as const,
        },
        {
          key: 'examples' as const,
          name: 'Ví dụ cụ thể (25%)',
          score: 80,
          feedbackText: 'Có ví dụ cleanup thực tế với AbortController.',
          quote: 'clearInterval hoặc AbortController trong hàm return của useEffect',
          citationStatus: 'verified' as const,
        },
      ];

  const keyPoints = feedback
    ? feedback.referenceAnswer.keyPoints
    : [
        'useEffect chạy bất đồng bộ sau khi trình duyệt paint xong, tránh chặn hiển thị UI.',
        'Hàm cleanup (return) chạy trước khi effect thực thi lại ở lần render mới và khi component unmount.',
        'Mảng dependency quyết định chu kỳ chạy: [] chỉ chạy 1 lần lúc mount, [a, b] chạy khi a hoặc b đổi.',
        'Nêu ví dụ cụ thể tránh memory leak / race condition (AbortController, removeEventListener, clearInterval).',
      ];
  const sampleAnswer = feedback ? feedback.referenceAnswer.sampleAnswer : null;

  return (
    <section
      aria-label={`Thẻ đáp án và nhận xét câu ${questionNumber}`}
      className={compact ? 'space-y-4' : 'max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-4'}
    >
      {uiState === 'error' ? (
        <V2Alert
          tone="danger"
          title="Không thể chấm câu trả lời ngay lúc này"
          message="Bài làm của bạn đã được lưu an toàn. Hãy thử chấm lại câu này — hệ thống không tạo bản ghi trùng."
        />
      ) : null}

      <div className="dm-card overflow-hidden">
        {/* Header strip */}
        <div className="px-5 py-4 bg-surface-subtle border-b border-hairline flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <V2Badge tone="practice">
              Ôn tập · Đã chấm câu {questionNumber}/{totalQuestions}
            </V2Badge>
            {effectiveUsedHint ? <V2Badge tone="warning">Đã dùng gợi ý</V2Badge> : null}
            {isAiGenerated ? (
              <V2Badge tone="ai">
                <V2IconSpark className="h-3 w-3" />
                <span>Câu do AI tạo</span>
              </V2Badge>
            ) : skillLabel ? (
              <V2Badge tone="neutral">
                {skillLabel}
                {levelLabel ? ` · ${levelLabel}` : ''}
              </V2Badge>
            ) : null}
          </div>
          <V2ScorePill score={totalScore100} size="lg" />
        </div>

        <div className="p-5 space-y-5">
          {feedback?.lowCitationConfidence ? (
            <V2Alert
              tone="warning"
              title="Độ tin cậy trích dẫn thấp"
              message="Một số nhận xét chưa khớp nguyên văn với bài làm gốc — bạn có thể xem chi tiết ở báo cáo cuối buổi."
            />
          ) : null}

          {/* 3 Rubric Criteria on 0-100 scale */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {criteriaCards.map((c) => (
              <div key={c.key} className="rounded-lg border border-hairline p-3.5 space-y-2 bg-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink-secondary">{c.name}</span>
                  <span className="font-mono text-sm font-bold text-ink">{c.score}/100</span>
                </div>
                {c.feedbackText ? (
                  <p className="text-xs text-ink leading-relaxed">{c.feedbackText}</p>
                ) : null}
                {c.quote ? (
                  <blockquote className="text-xs text-ink-secondary border-l-2 border-accent pl-2.5 italic">
                    &ldquo;{c.quote}&rdquo;
                  </blockquote>
                ) : c.citationStatus === 'missing_content' ? (
                  <p className="text-[11px] text-ink-subtle italic">Chưa có nội dung tương ứng trong bài làm.</p>
                ) : (
                  <p className="text-[11px] text-warning italic">Không trích dẫn được nguyên văn.</p>
                )}
              </div>
            ))}
          </div>

          {/* Reference Answer (server-released only after submit in Practice mode) */}
          <div className="rounded-lg border border-practice-border bg-practice-subtle/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-practice">Đáp án chuẩn &amp; các ý chính cần đạt</h3>
              <V2Badge tone="practice">Đã mở sau khi nộp</V2Badge>
            </div>
            {sampleAnswer ? (
              <p className="text-sm text-ink leading-relaxed bg-card/80 border border-practice-border/60 rounded-md p-3">
                {sampleAnswer}
              </p>
            ) : null}
            {keyPoints.length > 0 ? (
              <ul className="space-y-2 text-sm text-ink">
                {keyPoints.map((kp) => (
                  <li key={kp} className="flex items-start gap-2">
                    <V2IconCheck className="h-4 w-4 text-practice shrink-0 mt-0.5" />
                    <span>{kp}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline">
            <span className="text-xs text-ink-subtle">Câu đã khóa (1 lần nộp/câu ở chế độ Ôn tập)</span>
            {onNext ? (
              <button
                type="button"
                disabled={busy}
                onClick={onNext}
                className={`dm-btn-accent ${isFocus ? 'ring-2 ring-ring ring-offset-2' : ''}`}
              >
                {busy ? 'Đang chuyển...' : nextLabel}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
