import { V2Alert, V2Badge, V2EmptyState, V2IconCheck, V2IconHint, V2IconSpark, V2ScorePill } from './primitives';
import type { UiScreenState } from './types';

export interface PracticeFeedbackCardProps {
  uiState?: UiScreenState;
  usedHint?: boolean;
  isAiGenerated?: boolean;
}

export function PracticeFeedbackCard({
  uiState = 'default',
  usedHint = true,
  isAiGenerated = false,
}: PracticeFeedbackCardProps) {
  const isFocus = uiState === 'focus';

  if (uiState === 'loading') {
    return (
      <section aria-label="Thẻ chấm điểm ôn tập (đang tải)" className="max-w-4xl mx-auto px-4 sm:px-6 py-6" aria-busy="true">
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
      <section aria-label="Thẻ chấm điểm ôn tập (chưa nộp)" className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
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

  return (
    <section aria-label="Thẻ đáp án và nhận xét chế độ Ôn tập V2" className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-4">
      {uiState === 'error' ? (
        <V2Alert
          tone="danger"
          title="Không thể chấm câu trả lời ngay lúc này"
          message="Bài làm của bạn đã được lưu an toàn. Hãy thử chấm lại câu này — hệ thống không tạo bản ghi trùng."
          action={
            <button type="button" className="dm-btn-primary text-xs px-3 min-h-[38px]">
              Chấm lại câu này
            </button>
          }
        />
      ) : null}

      <div className="dm-card overflow-hidden">
        {/* Header strip */}
        <div className="px-5 py-4 bg-surface-subtle border-b border-hairline flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <V2Badge tone="practice">Ôn tập · Đã chấm câu 1/5</V2Badge>
            {usedHint ? <V2Badge tone="warning">Đã dùng gợi ý</V2Badge> : null}
            {isAiGenerated ? (
              <V2Badge tone="ai">
                <V2IconSpark className="h-3 w-3" />
                <span>Câu do AI tạo</span>
              </V2Badge>
            ) : (
              <V2Badge tone="neutral">React · Fresher</V2Badge>
            )}
          </div>
          <V2ScorePill score={80} size="lg" />
        </div>

        <div className="p-5 space-y-5">
          {/* 3 Rubric Criteria on 0-100 scale */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { name: 'Độ đúng kỹ thuật (50%)', score: 80, quote: 'useEffect chạy sau khi DOM commit và cleanup chạy trước lần effect kế tiếp' },
              { name: 'Cấu trúc trình bày (25%)', score: 80, quote: 'Tách rõ 2 giai đoạn: mount/update và cleanup khi unmount' },
              { name: 'Ví dụ cụ thể (25%)', score: 80, quote: 'clearInterval hoặc AbortController trong hàm return của useEffect' },
            ].map((c) => (
              <div key={c.name} className="rounded-lg border border-hairline p-3.5 space-y-2 bg-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink-secondary">{c.name}</span>
                  <span className="font-mono text-sm font-bold text-ink">{c.score}/100</span>
                </div>
                <blockquote className="text-xs text-ink-secondary border-l-2 border-accent pl-2.5 italic">
                  &ldquo;{c.quote}&rdquo;
                </blockquote>
              </div>
            ))}
          </div>

          {/* Feedback summary */}
          <div className="rounded-lg border border-hairline bg-surface-subtle p-4 space-y-1.5">
            <h3 className="text-sm font-semibold text-ink">Nhận xét từ AI</h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Bạn giải thích đúng thời điểm chạy của <code className="font-mono text-[13px]">useEffect</code> và đưa ra ví dụ cleanup thực tế với <code className="font-mono text-[13px]">AbortController</code>. Để đạt 100/100, hãy bổ sung rủi ro stale closure khi thiếu dependency trong mảng phụ thuộc.
            </p>
          </div>

          {/* Reference Answer (server-released only after submit in Practice mode) */}
          <div className="rounded-lg border border-practice-border bg-practice-subtle/60 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-practice">Đáp án chuẩn &amp; các ý chính cần đạt</h3>
              <V2Badge tone="practice">Đã mở sau khi nộp</V2Badge>
            </div>
            <ul className="space-y-2 text-sm text-ink">
              {[
                'useEffect chạy bất đồng bộ sau khi trình duyệt paint xong, tránh chặn hiển thị UI.',
                'Hàm cleanup (return) chạy trước khi effect thực thi lại ở lần render mới và khi component unmount.',
                'Mảng dependency quyết định chu kỳ chạy: [] chỉ chạy 1 lần lúc mount, [a, b] chạy khi a hoặc b đổi.',
                'Nêu ví dụ cụ thể tránh memory leak / race condition (AbortController, removeEventListener, clearInterval).',
              ].map((kp) => (
                <li key={kp} className="flex items-start gap-2">
                  <V2IconCheck className="h-4 w-4 text-practice shrink-0 mt-0.5" />
                  <span>{kp}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-hairline">
            <span className="text-xs text-ink-subtle">Câu đã khóa (1 lần nộp/câu ở chế độ Ôn tập)</span>
            <button
              type="button"
              className={`dm-btn-accent ${isFocus ? 'ring-2 ring-ring ring-offset-2' : ''}`}
            >
              Câu tiếp theo →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
