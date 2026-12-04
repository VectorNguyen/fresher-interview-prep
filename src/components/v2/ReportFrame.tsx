import { AI_DISCLAIMER_TEXT } from '../../constants/setup';
import { V2Alert, V2Badge, V2EmptyState, V2IconCheck, V2IconSpark, V2ScorePill } from './primitives';
import type { UiScreenState, V2Mode } from './types';

export interface ReportFrameProps {
  uiState?: UiScreenState;
  mode?: V2Mode;
  showLowCitationBanner?: boolean;
}

export function ReportFrame({
  uiState = 'default',
  mode = 'exam',
  showLowCitationBanner = false,
}: ReportFrameProps) {
  const isFocus = uiState === 'focus';

  if (uiState === 'loading') {
    return (
      <section aria-label="Báo cáo phỏng vấn (đang tải)" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6" aria-busy="true">
        <div className="dm-skeleton h-12 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="dm-card p-5 space-y-2">
              <div className="dm-skeleton h-4 w-24" />
              <div className="dm-skeleton h-8 w-20" />
            </div>
          ))}
        </div>
        <div className="dm-card p-6 space-y-4">
          <div className="dm-skeleton h-6 w-64" />
          <div className="dm-skeleton h-24 w-full" />
          <div className="dm-skeleton h-24 w-full" />
        </div>
      </section>
    );
  }

  if (uiState === 'empty') {
    return (
      <section aria-label="Báo cáo phỏng vấn (trống)" className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <V2EmptyState
          title="Chưa có dữ liệu báo cáo cho buổi này"
          description="Buổi phỏng vấn đang ở trạng thái Chờ chấm hoặc không tồn tại. Bạn có thể quay lại lịch sử để kiểm tra."
          action={
            <button type="button" className="dm-btn-primary">
              Mở Lịch sử buổi phỏng vấn
            </button>
          }
        />
      </section>
    );
  }

  return (
    <section aria-label="Báo cáo kết quả phỏng vấn thang 100" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Verbatim AI Disclaimer */}
      <div className="rounded-lg border border-hairline bg-surface-subtle px-4 py-3 text-xs text-ink-secondary">
        {AI_DISCLAIMER_TEXT}
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <V2Badge tone={mode === 'practice' ? 'practice' : 'exam'}>
              {mode === 'practice' ? 'Ôn tập' : 'Thi thật'}
            </V2Badge>
            <V2Badge tone="neutral">Fullstack · Fresher · VI</V2Badge>
            <V2Badge tone="neutral">Hoàn thành 5/5 câu</V2Badge>
          </div>
          <h1 className="text-headline-lg-mobile sm:text-headline-lg text-ink">
            Báo cáo đánh giá buổi phỏng vấn
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`dm-btn-outline ${isFocus ? 'ring-2 ring-ring ring-offset-2' : ''}`}>
            Xem Lịch sử
          </button>
          <button type="button" className="dm-btn-accent">
            Luyện buổi mới
          </button>
        </div>
      </div>

      {uiState === 'error' ? (
        <V2Alert
          tone="danger"
          title="Buổi phỏng vấn đang ở trạng thái Chờ chấm"
          message="Một số câu trả lời chưa được AI chấm xong do lỗi mạng. Dữ liệu bài làm của bạn vẫn nguyên vẹn."
          action={
            <button type="button" className="dm-btn-primary text-xs px-3 min-h-[38px]">
              Tạo lại báo cáo
            </button>
          }
        />
      ) : null}

      {showLowCitationBanner ? (
        <V2Alert
          tone="warning"
          title="Độ tin cậy trích dẫn dưới 70% (62%)"
          message="Một số nhận xét chưa khớp nguyên văn câu trả lời của bạn. Bạn có thể yêu cầu AI chấm lại báo cáo (tối đa 1 lần thủ công)."
          action={
            <button type="button" className="dm-btn-outline text-xs px-3 min-h-[38px]">
              Chấm lại báo cáo
            </button>
          }
        />
      ) : null}

      {/* Top KPI cards (0-100 scale) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="dm-card p-5 space-y-1.5 border-l-4 border-l-accent">
          <span className="text-xs font-medium text-ink-secondary">Điểm tổng buổi</span>
          <div className="flex items-baseline gap-1 font-mono">
            <span className="text-3xl font-bold text-ink">78</span>
            <span className="text-sm text-ink-subtle">/100</span>
          </div>
          <span className="inline-block font-mono text-xs font-semibold text-practice">+8 điểm so với buổi trước</span>
        </div>

        {[
          { label: 'Độ đúng kỹ thuật (50%)', score: 80 },
          { label: 'Cấu trúc trình bày (25%)', score: 76 },
          { label: 'Ví dụ cụ thể (25%)', score: 74 },
        ].map((item) => (
          <div key={item.label} className="dm-card p-5 space-y-2">
            <span className="text-xs font-medium text-ink-secondary">{item.label}</span>
            <div className="flex items-baseline gap-1 font-mono">
              <span className="text-2xl font-bold text-ink">{item.score}</span>
              <span className="text-xs text-ink-subtle">/100</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-surface-strong overflow-hidden">
              <div className="h-full bg-ink rounded-full" style={{ width: `${item.score}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Per-question detailed cards */}
      <div className="space-y-4">
        <h2 className="text-headline-md text-ink">Chi tiết từng câu &amp; Đáp án chuẩn</h2>

        {[
          {
            idx: 1,
            skill: 'React',
            isAi: false,
            usedHint: mode === 'practice',
            score: 84,
            question: 'Giải thích cơ chế cleanup trong useEffect và tình huống dễ gây race condition khi gọi API.',
            quote: 'dùng AbortController để hủy request cũ khi dependency thay đổi trước khi response trả về',
            feedback: 'Nêu đúng nguyên lý cleanup và đưa ra giải pháp AbortController thực tế.',
            keyPoints: [
              'Cleanup chạy trước lần effect kế tiếp và khi component unmount.',
              'Race condition xảy ra khi request cũ phản hồi chậm hơn request mới và ghi đè state.',
            ],
          },
          {
            idx: 2,
            skill: 'Flutter',
            isAi: true,
            usedHint: false,
            score: 72,
            question: 'Phân biệt StatelessWidget và StatefulWidget; cách tránh rebuild toàn bộ cây widget.',
            quote: 'tách phần UI thay đổi xuống widget con và gắn const cho các nhánh tĩnh',
            feedback: 'Đúng hướng tối ưu rebuild; cần giải thích thêm vai trò của Element và RenderObject.',
            keyPoints: [
              'StatelessWidget bất biến; StatefulWidget giữ đối tượng State gắn với Element qua nhiều lần rebuild.',
              'Dùng const constructor, ValueListenableBuilder hoặc tách widget con để thu hẹp phạm vi markNeedsBuild.',
            ],
          },
        ].map((q) => (
          <article key={q.idx} className="dm-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-ink-secondary">Câu {q.idx}</span>
                  <V2Badge tone="neutral">{q.skill}</V2Badge>
                  {q.isAi ? (
                    <V2Badge tone="ai">
                      <V2IconSpark className="h-3 w-3" />
                      <span>Câu do AI tạo</span>
                    </V2Badge>
                  ) : null}
                  {q.usedHint ? <V2Badge tone="warning">Đã dùng gợi ý</V2Badge> : null}
                </div>
                <h3 className="text-base font-semibold text-ink">{q.question}</h3>
              </div>
              <V2ScorePill score={q.score} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-hairline bg-surface-subtle p-4 space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  Nhận xét &amp; Dẫn chứng nguyên văn
                </span>
                <p className="text-sm text-ink leading-relaxed">{q.feedback}</p>
                <blockquote className="text-xs text-ink-secondary border-l-2 border-accent pl-2.5 italic">
                  &ldquo;{q.quote}&rdquo;
                </blockquote>
              </div>

              <div className="rounded-lg border border-practice-border bg-practice-subtle/50 p-4 space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-practice">
                  Đáp án chuẩn (Key points)
                </span>
                <ul className="space-y-1.5 text-sm text-ink">
                  {q.keyPoints.map((kp) => (
                    <li key={kp} className="flex items-start gap-2">
                      <V2IconCheck className="h-4 w-4 text-practice shrink-0 mt-0.5" />
                      <span>{kp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
