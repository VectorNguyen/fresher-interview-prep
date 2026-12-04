import {
  V2Alert,
  V2Badge,
  V2EmptyState,
  V2IconHint,
  V2IconMic,
  V2IconSpark,
  V2IconSpeaker,
} from './primitives';
import type { AvatarStageState, UiScreenState, V2Lang, V2Mode } from './types';

export interface InterviewFrameProps {
  uiState?: UiScreenState;
  mode?: V2Mode;
  language?: V2Lang;
  avatarEnabled?: boolean;
  avatarState?: AvatarStageState;
  avatarDownloadProgress?: number | null;
  isAiGeneratedQuestion?: boolean;
  showHintBox?: boolean;
}

const AVATAR_STATE_META: Record<
  AvatarStageState,
  { label: string; dotClass: string; caption: string }
> = {
  idle: {
    label: 'Sẵn sàng (Idle)',
    dotClass: 'bg-slate-400',
    caption: 'Đang chờ bạn đọc câu hỏi và trả lời',
  },
  speaking: {
    label: 'Đang đọc câu hỏi (Speaking)',
    dotClass: 'bg-emerald-400 animate-pulse',
    caption: 'Piper TTS + HeadAudio đang đồng bộ khẩu hình',
  },
  listening: {
    label: 'Đang nghe bạn nói (Listening)',
    dotClass: 'bg-sky-400 animate-pulse',
    caption: 'Micro đang thu âm lời trả lời của bạn',
  },
  thinking: {
    label: 'AI đang xử lý (Thinking)',
    dotClass: 'bg-amber-400 animate-pulse',
    caption: 'Đang phân tích câu trả lời theo rubric chuẩn',
  },
};

export function InterviewFrame({
  uiState = 'default',
  mode = 'exam',
  language = 'vi',
  avatarEnabled = true,
  avatarState = 'speaking',
  avatarDownloadProgress = null,
  isAiGeneratedQuestion = true,
  showHintBox = false,
}: InterviewFrameProps) {
  const isFocus = uiState === 'focus';
  const meta = AVATAR_STATE_META[avatarState];

  if (uiState === 'loading') {
    return (
      <section aria-label="Phòng phỏng vấn (đang tải)" className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5" aria-busy="true">
        <div className="dm-skeleton h-14 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 dm-card p-5 space-y-4">
            <div className="dm-skeleton aspect-square w-full" />
            <div className="dm-skeleton h-4 w-48" />
            <div className="dm-skeleton h-10 w-full" />
          </div>
          <div className="lg:col-span-8 dm-card p-5 space-y-4">
            <div className="dm-skeleton h-24 w-full" />
            <div className="dm-skeleton h-16 w-4/5 ml-auto" />
            <div className="dm-skeleton h-32 w-full" />
          </div>
        </div>
      </section>
    );
  }

  if (uiState === 'empty') {
    return (
      <section aria-label="Phòng phỏng vấn (trống)" className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <V2EmptyState
          title="Không tìm thấy buổi phỏng vấn này"
          description="Buổi phỏng vấn có thể đã bị hủy hoặc không thuộc tài khoản hiện tại."
          action={
            <button type="button" className="dm-btn-primary">
              Quay lại thiết lập buổi mới
            </button>
          }
        />
      </section>
    );
  }

  return (
    <section aria-label="Phòng phỏng vấn V2" className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Top session status bar */}
      <header className="dm-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <V2Badge tone={mode === 'practice' ? 'practice' : 'exam'}>
            {mode === 'practice' ? 'Ôn tập' : 'Thi thật'}
          </V2Badge>
          <span className="font-mono text-sm font-semibold text-ink">Câu 2 / 5</span>
          <span className="text-ink-subtle" aria-hidden="true">·</span>
          <span className="text-sm text-ink-secondary">Flutter · Fresher · {language.toUpperCase()}</span>
          {mode === 'exam' ? (
            <V2Badge tone="neutral">Follow-up 1/2</V2Badge>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="dm-btn-outline text-xs px-3 min-h-[38px]">
            {avatarEnabled ? 'Tắt Avatar 3D' : 'Bật Avatar 3D'}
          </button>
          <button type="button" className="dm-btn-ghost text-xs text-danger hover:bg-danger-subtle min-h-[38px]">
            Kết thúc sớm
          </button>
        </div>
      </header>

      {uiState === 'error' ? (
        <V2Alert
          tone="danger"
          title="AI phản hồi chậm hoặc mất kết nối"
          message="Câu trả lời của bạn đã được lưu an toàn. Bạn có thể thử gửi lại (không tạo lượt trùng) hoặc bỏ qua lượt này để tiếp tục."
          action={
            <div className="flex flex-wrap gap-2">
              <button type="button" className="dm-btn-primary text-xs px-3 min-h-[38px]">
                Thử gửi lại
              </button>
              <button type="button" className="dm-btn-outline text-xs px-3 min-h-[38px]">
                Bỏ qua lượt này
              </button>
            </div>
          }
        />
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Avatar 3D stage (or lightweight audio strip when Avatar OFF) */}
        <aside className="lg:col-span-4 dm-card p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
              Người phỏng vấn AI
            </span>
            <V2Badge tone="neutral">{avatarEnabled ? 'Phương án B · Piper' : 'Web Speech'}</V2Badge>
          </div>

          {avatarEnabled ? (
            <>
              <div className="relative aspect-[4/3] sm:aspect-square w-full rounded-lg overflow-hidden bg-slate-900 border border-slate-700 flex flex-col items-center justify-center p-4 text-center">
                {/* Clean geometric stage silhouette (replaced by live TalkingHead WebGL canvas in Phase 5) */}
                <div className="h-24 w-24 rounded-full bg-slate-800 border-2 border-slate-600 flex items-center justify-center text-slate-200 font-mono text-lg font-semibold">
                  3D
                </div>
                <p className="mt-3 text-xs font-medium text-slate-200">{meta.caption}</p>
                <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/80 border border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-100">
                  <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} aria-hidden="true" />
                  <span>{meta.label}</span>
                </div>
              </div>

              {avatarDownloadProgress !== null ? (
                <div className="space-y-1.5" role="progressbar" aria-valuenow={avatarDownloadProgress} aria-valuemin={0} aria-valuemax={100}>
                  <div className="flex justify-between text-xs text-ink-secondary">
                    <span>Đang tải mô hình giọng lần đầu (~65 MB)</span>
                    <span className="font-mono font-semibold text-ink">{avatarDownloadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-surface-strong overflow-hidden">
                    <div className="h-full bg-accent rounded-full" style={{ width: `${avatarDownloadProgress}%` }} />
                  </div>
                </div>
              ) : null}

              {/* 4-state indicator strip */}
              <div className="grid grid-cols-4 gap-1 text-center">
                {(['idle', 'speaking', 'listening', 'thinking'] as AvatarStageState[]).map((st) => (
                  <span
                    key={st}
                    className={`rounded px-1.5 py-1 text-[11px] font-mono border ${
                      st === avatarState
                        ? 'bg-ink text-white border-ink font-semibold'
                        : 'bg-surface-subtle text-ink-secondary border-hairline'
                    }`}
                  >
                    {st}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-hairline bg-surface-subtle p-4 space-y-2">
              <p className="text-sm font-medium text-ink">Chế độ gọn nhẹ (Avatar đang tắt)</p>
              <p className="text-xs text-ink-secondary">
                Không tải mô hình 3D hay giọng Piper. Bạn vẫn có thể nghe câu hỏi và nhập giọng nói qua trình duyệt.
              </p>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button type="button" className="dm-btn-outline flex-1 text-xs">
              <V2IconSpeaker className="h-4 w-4" />
              <span>Đọc lại câu hỏi</span>
            </button>
            <button
              type="button"
              aria-label="Nhập câu trả lời bằng giọng nói"
              className="dm-btn-outline px-3 text-xs"
            >
              <V2IconMic className="h-4 w-4" />
              <span>Mic</span>
            </button>
          </div>
        </aside>

        {/* Right Q&A thread + composer */}
        <div className="lg:col-span-8 dm-card p-5 space-y-5">
          {/* Question bubble */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                Câu hỏi chính #2
              </span>
              {isAiGeneratedQuestion ? (
                <V2Badge tone="ai">
                  <V2IconSpark className="h-3 w-3" />
                  <span>Câu do AI tạo</span>
                </V2Badge>
              ) : (
                <V2Badge tone="neutral">Ngân hàng chuẩn</V2Badge>
              )}
            </div>

            <div className="rounded-lg border border-hairline bg-surface-subtle p-4 text-sm sm:text-base text-ink leading-relaxed">
              Giải thích sự khác nhau giữa <code className="font-mono text-[13px] bg-card px-1.5 py-0.5 rounded border border-hairline">StatelessWidget</code> và{' '}
              <code className="font-mono text-[13px] bg-card px-1.5 py-0.5 rounded border border-hairline">StatefulWidget</code> trong Flutter, và khi nào cần tránh gọi{' '}
              <code className="font-mono text-[13px] bg-card px-1.5 py-0.5 rounded border border-hairline">setState()</code> ở widget gốc?
            </div>

            {mode === 'exam' ? (
              <>
                <div className="ml-auto max-w-[90%] rounded-lg border border-accent-border bg-accent-subtle p-3.5 text-sm text-ink leading-relaxed">
                  StatelessWidget bất biến sau khi build nên phù hợp UI tĩnh, còn StatefulWidget giữ State qua các lần rebuild khi gọi setState().
                </div>
                <div className="rounded-lg border border-hairline bg-card p-3.5 space-y-1">
                  <span className="font-mono text-[11px] font-semibold uppercase text-ink-secondary">
                    Câu hỏi tiếp nối 1/2
                  </span>
                  <p className="text-sm text-ink leading-relaxed">
                    Nếu bạn gọi <code className="font-mono text-[13px]">setState()</code> trên widget gốc của một màn hình có danh sách 500 phần tử, điều gì xảy ra với Element tree và cách bạn cô lập phạm vi rebuild?
                  </p>
                </div>
              </>
            ) : null}

            {mode === 'practice' && showHintBox ? (
              <div className="rounded-lg border border-warning-border bg-warning-subtle p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning">
                    <V2IconHint className="h-4 w-4" />
                    <span>Gợi ý (không trừ điểm)</span>
                  </span>
                  <V2Badge tone="warning">Đã dùng gợi ý</V2Badge>
                </div>
                <p className="text-sm text-ink leading-relaxed">
                  Hãy nhắc tới vòng đời <code className="font-mono text-[13px]">State</code> gắn với Element, chi phí rebuild subtree và cách tách widget con hoặc dùng <code className="font-mono text-[13px]">const</code> / <code className="font-mono text-[13px]">ValueListenableBuilder</code>.
                </p>
              </div>
            ) : null}
          </div>

          {/* Answer composer */}
          <div className="space-y-3 pt-3 border-t border-hairline">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="v2-answer-box" className="text-sm font-semibold text-ink">
                Câu trả lời của bạn
              </label>
              <span className="font-mono text-xs text-ink-subtle">Tối thiểu 10 ký tự · 142 ký tự</span>
            </div>

            <textarea
              id="v2-answer-box"
              rows={4}
              defaultValue="Gọi setState() ở widget gốc sẽ đánh dấu toàn bộ subtree cần rebuild. Để tối ưu, tôi tách phần động thành widget con nhỏ hoặc dùng ValueListenableBuilder kết hợp const constructor."
              placeholder="Nhập câu trả lời bằng tiếng Việt, tiếng Anh hoặc kết hợp cả hai..."
              className={`dm-input min-h-[116px] resize-y leading-relaxed ${
                isFocus ? 'border-accent ring-2 ring-ring/30' : ''
              }`}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {mode === 'practice' ? (
                  <button type="button" className="dm-btn-outline text-xs">
                    <V2IconHint className="h-4 w-4 text-warning" />
                    <span>Xem gợi ý</span>
                  </button>
                ) : null}
                <button type="button" className="dm-btn-ghost text-xs">
                  Bỏ qua câu
                </button>
              </div>

              <button
                type="button"
                className={`dm-btn-accent ${isFocus ? 'ring-2 ring-ring ring-offset-2' : ''}`}
              >
                Gửi câu trả lời
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
