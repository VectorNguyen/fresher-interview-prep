import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import type {
  AnswerSeconds,
  AnswerSource,
  CitationStatus,
  Criterion,
  FinishMode,
  FlowVersion,
  InterviewLanguage,
  Level,
  QuestionSource,
  QuestionStatus,
  Role,
  SessionMode,
  SessionStatus,
  TargetQuestionCount,
  TurnGradingStatus,
  TurnPromptType,
} from '../../shared/types';
import { AppLayout } from '../components/AppLayout';
import {
  V2Alert,
  V2Badge,
  V2EmptyState,
  V2IconCheck,
  V2IconHint,
  V2IconSpark,
  V2ScorePill,
} from '../components/v2/primitives';
import { AI_DISCLAIMER_TEXT } from '../constants/setup';
import { apiFetch } from '../lib/api';
import { ApiClientError } from '../lib/apiClient';
import {
  CRITERION_LABELS,
  LEVEL_LABELS,
  MODE_LABELS,
  ROLE_LABELS,
  STATUS_LABELS,
  formatDateTimeVN,
} from '../lib/formatters';
import {
  LOW_CITATION_RATIO_THRESHOLD,
  LOW_CONFIDENCE_QUESTION_TEXT,
  SKIPPED_QUESTION_TEXT,
  describeEvidence,
  formatDurationVN,
  hasGradingQuestions,
  questionScore100Text,
} from '../lib/reportLogic';

type RegradeReason = 'low_citation_manual' | 'recover_failed';

interface ApiReportTurn {
  id: string;
  turnIndex: number;
  promptType: TurnPromptType;
  promptText: string;
  userAnswer: string;
  aiFollowUpQuestion: string | null;
  gradingStatus: TurnGradingStatus;
  createdAt: string;
}

interface ApiReportEvidence {
  criterion: Criterion;
  feedbackText: string;
  originalQuote: string | null;
  sourceTurnId: string | null;
  citationStatus: CitationStatus;
}

interface ApiReportQuestion {
  id: string;
  orderIndex: number;
  status: QuestionStatus;
  promptText: string;
  skillLabel: string | null;
  source: QuestionSource;
  hintUsed: boolean;
  lowCitationConfidence: boolean;
  finalScore: number | null;
  finalScore100: number | null;
  criteria: { accuracy: number; structure: number; examples: number } | null;
  criteria100: { accuracy: number; structure: number; examples: number } | null;
  coveredKeyPoints?: string[];
  missingKeyPoints?: string[];
  transcript?: string | null;
  answerSource?: AnswerSource | null;
  gradingState?: 'graded' | 'grading' | 'ungraded';
  evidence: ApiReportEvidence[];
  referenceAnswer: { keyPoints: string[]; sampleAnswer: string | null } | null;
  turns: ApiReportTurn[];
}

interface ApiReportPayload {
  session: {
    id: string;
    role: Role;
    level: Level;
    mode: SessionMode;
    language: InterviewLanguage;
    selectedSkills: string[];
    targetQuestionCount: TargetQuestionCount;
    answerSeconds?: AnswerSeconds | null;
    flowVersion?: FlowVersion;
    answeredCount: number;
    status: Extract<SessionStatus, 'completed' | 'ended_early' | 'grading_failed'>;
    finishMode: FinishMode | null;
    manualRegradeCount: 0 | 1;
    startedAt: string;
    completedAt: string | null;
    totalScore: number | null;
    avgAccuracy: number | null;
    avgStructure: number | null;
    avgExamples: number | null;
    validCitationRatio: number | null;
    totalScore100: number | null;
    avgAccuracy100: number | null;
    avgStructure100: number | null;
    avgExamples100: number | null;
  };
  questions: ApiReportQuestion[];
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'in_progress' }
  | { kind: 'not_found' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; data: ApiReportPayload };

const CRITERIA_ORDER: Criterion[] = ['accuracy', 'structure', 'examples'];

function errorMessage(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

export function ReportPage() {
  const { id = '' } = useParams();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [regrading, setRegrading] = useState<RegradeReason | null>(null);
  const [regradeError, setRegradeError] = useState<string | null>(null);

  const loadReport = useCallback(async (): Promise<LoadState> => {
    try {
      const data = await apiFetch<ApiReportPayload>(`/api/sessions/${id}/report`);
      return { kind: 'ok', data };
    } catch (e) {
      if (e instanceof ApiClientError) {
        if (e.code === 'SESSION_IN_PROGRESS') return { kind: 'in_progress' };
        if (e.status === 404 || e.code === 'SESSION_NOT_FOUND' || e.code === 'SESSION_CANCELLED') {
          return { kind: 'not_found' };
        }
      }
      return { kind: 'error', message: errorMessage(e, 'Không tải được báo cáo.') };
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    void loadReport().then((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
    };
  }, [loadReport]);

  // Bounded auto-poll (max 6 x 3s) if any question is still in `grading` state (AC-V3-12)
  const isGradingPending = state.kind === 'ok' && hasGradingQuestions(state.data.questions);
  useEffect(() => {
    if (!isGradingPending) return;
    let polls = 0;
    let active = true;
    const timer = window.setInterval(() => {
      polls += 1;
      if (polls > 6) {
        window.clearInterval(timer);
        return;
      }
      void loadReport().then((next) => {
        if (active) setState(next);
      });
    }, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isGradingPending, loadReport]);

  const retry = () => {
    setState({ kind: 'loading' });
    void loadReport().then(setState);
  };

  const regrade = async (reason: RegradeReason) => {
    if (regrading) return;
    setRegrading(reason);
    setRegradeError(null);
    try {
      await apiFetch(`/api/sessions/${id}/regrade`, { body: { reason } });
      const next = await loadReport();
      setState(next);
    } catch (e) {
      setRegradeError(errorMessage(e, 'Không chấm lại được báo cáo. Vui lòng thử lại.'));
    } finally {
      setRegrading(null);
    }
  };

  if (state.kind === 'in_progress') {
    return <Navigate to={`/sessions/${id}`} replace />;
  }

  return (
    <AppLayout>
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Verbatim Spec 4.3 AI Disclaimer */}
        <p className="text-xs text-ink-secondary leading-relaxed bg-card border border-hairline rounded-lg px-4 py-3">
          {AI_DISCLAIMER_TEXT}
        </p>

        {state.kind === 'loading' || regrading !== null ? (
          <div className="dm-card p-6 space-y-5" aria-busy="true" role="status">
            <span className="sr-only">
              {regrading ? 'Đang chấm lại báo cáo...' : 'Đang tải báo cáo...'}
            </span>
            <div className="dm-skeleton h-7 w-64" />
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="dm-skeleton h-20" />
              <div className="dm-skeleton h-20" />
              <div className="dm-skeleton h-20" />
              <div className="dm-skeleton h-20" />
            </div>
            <div className="dm-skeleton h-40 w-full" />
          </div>
        ) : state.kind === 'error' ? (
          <V2Alert
            tone="danger"
            title="Không tải được báo cáo"
            message={state.message}
            action={
              <button type="button" className="dm-btn-primary" onClick={retry}>
                Thử lại
              </button>
            }
          />
        ) : state.kind === 'not_found' ? (
          <V2EmptyState
            title="Không tìm thấy báo cáo"
            description="Báo cáo này không tồn tại, đã bị hủy hoặc không thuộc tài khoản của bạn."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Link className="dm-btn-primary" to="/setup">
                  Tạo buổi mới
                </Link>
                <Link className="dm-btn-outline" to="/history">
                  Xem Lịch sử
                </Link>
              </div>
            }
          />
        ) : (
          <ReportContent
            data={state.data}
            regradeError={regradeError}
            onRegrade={regrade}
          />
        )}
      </div>
    </AppLayout>
  );
}

function ReportContent({
  data,
  regradeError,
  onRegrade,
}: {
  data: ApiReportPayload;
  regradeError: string | null;
  onRegrade: (reason: RegradeReason) => Promise<void>;
}) {
  const { session, questions } = data;
  const isFailed = session.status === 'grading_failed';
  const isPractice = session.mode === 'practice';
  const showCitationBanner =
    !isFailed && session.validCitationRatio !== null && session.validCitationRatio < LOW_CITATION_RATIO_THRESHOLD;
  const canManualRegrade = showCitationBanner && session.manualRegradeCount === 0;

  return (
    <div className="space-y-6">
      {/* Header & Summary Card */}
      <section className="dm-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-hairline pb-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <V2Badge tone={isPractice ? 'practice' : 'exam'}>{MODE_LABELS[session.mode]}</V2Badge>
              <V2Badge tone="neutral">{session.language.toUpperCase()}</V2Badge>
              <V2Badge tone={isFailed ? 'danger' : 'neutral'}>{STATUS_LABELS[session.status]}</V2Badge>
              <span className="text-xs font-mono text-ink-subtle">
                {formatDateTimeVN(session.completedAt ?? session.startedAt)}
              </span>
            </div>
            <h1 className="text-headline-lg-mobile sm:text-headline-lg text-ink">
              Báo cáo phỏng vấn · {ROLE_LABELS[session.role]} ({LEVEL_LABELS[session.level]})
            </h1>
            {session.selectedSkills.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {session.selectedSkills.map((sk) => (
                  <V2Badge key={sk} tone="neutral">
                    {sk}
                  </V2Badge>
                ))}
              </div>
            ) : null}
          </div>

          {!isFailed && session.totalScore100 !== null ? (
            <div className="shrink-0">
              <V2ScorePill score={session.totalScore100} size="lg" />
            </div>
          ) : null}
        </div>

        {regradeError ? <V2Alert tone="danger" title="Không chấm lại được" message={regradeError} /> : null}

        {isFailed ? (
          <V2Alert
            tone="warning"
            title="Buổi đang chờ hoàn tất chấm điểm"
            message="Một số câu hỏi chưa chấm xong do AI phản hồi chậm. Toàn bộ câu trả lời gốc của bạn đã được lưu an toàn bên dưới."
            action={
              <button
                type="button"
                className="dm-btn-primary"
                onClick={() => void onRegrade('recover_failed')}
              >
                Tạo lại báo cáo
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <MetricTile
                label="Độ đúng kỹ thuật (50%)"
                value={session.avgAccuracy100 !== null ? `${session.avgAccuracy100}/100` : '--'}
              />
              <MetricTile
                label="Cấu trúc trình bày (25%)"
                value={session.avgStructure100 !== null ? `${session.avgStructure100}/100` : '--'}
              />
              <MetricTile
                label="Ví dụ cụ thể (25%)"
                value={session.avgExamples100 !== null ? `${session.avgExamples100}/100` : '--'}
              />
              <MetricTile
                label="Tỷ lệ hoàn thành"
                value={`${session.answeredCount}/${session.targetQuestionCount} câu`}
                sub={
                  [
                    formatDurationVN(session.startedAt, session.completedAt) !== '--'
                      ? `Thời gian: ${formatDurationVN(session.startedAt, session.completedAt)}`
                      : null,
                    session.validCitationRatio !== null
                      ? `Trích dẫn: ${Math.round(session.validCitationRatio * 100)}%`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || undefined
                }
              />
            </div>

            {showCitationBanner ? (
              <V2Alert
                tone="warning"
                title="Tỷ lệ trích dẫn nguyên văn dưới 70%"
                message={
                  canManualRegrade
                    ? 'Một số nhận xét chưa khớp nguyên văn câu trả lời gốc. Bạn có thể bấm "Chấm lại báo cáo" (tối đa 1 lần) để đối chiếu lại.'
                    : 'Báo cáo này đã sử dụng lượt chấm lại thủ công tối đa (1 lần). Hãy đối chiếu thêm câu trả lời gốc bên dưới.'
                }
                action={
                  canManualRegrade ? (
                    <button
                      type="button"
                      className="dm-btn-primary"
                      onClick={() => void onRegrade('low_citation_manual')}
                    >
                      Chấm lại báo cáo
                    </button>
                  ) : undefined
                }
              />
            ) : null}
          </>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-hairline">
          <Link className="dm-btn-accent" to="/setup">
            Luyện buổi mới
          </Link>
          <Link className="dm-btn-outline" to="/history">
            Xem Lịch sử &amp; Tiến bộ
          </Link>
        </div>
      </section>

      {/* Per-question detailed breakdown */}
      <section className="space-y-4" aria-label="Chi tiết từng câu hỏi">
        {questions.map((q) => {
          const isSkipped = q.status === 'skipped';
          const lowConfidence =
            !isSkipped &&
            (q.lowCitationConfidence || q.evidence.filter((e) => e.citationStatus === 'unverified').length >= 2);
          const evByCriterion = new Map(q.evidence.map((e) => [e.criterion, e]));

          return (
            <article key={q.id} className="dm-card overflow-hidden">
              <div className="px-5 py-4 bg-surface-subtle border-b border-hairline flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-ink">
                    Câu {q.orderIndex}/{session.targetQuestionCount}
                  </span>
                  {q.skillLabel ? <V2Badge tone="neutral">{q.skillLabel}</V2Badge> : null}
                  {q.source === 'ai_generated' ? (
                    <V2Badge tone="ai">
                      <V2IconSpark className="h-3 w-3" />
                      <span>Câu do AI tạo</span>
                    </V2Badge>
                  ) : null}
                  {q.hintUsed ? (
                    <V2Badge tone="warning">
                      <V2IconHint className="h-3 w-3" />
                      <span>Đã dùng gợi ý</span>
                    </V2Badge>
                  ) : null}
                  {q.answerSource === 'voice' ? <V2Badge tone="neutral">Trả lời bằng giọng</V2Badge> : null}
                  {q.gradingState === 'grading' ? <V2Badge tone="warning">Đang chấm điểm...</V2Badge> : null}
                </div>
                {!isFailed ? (
                  <span className="font-mono text-sm font-bold text-ink">
                    {questionScore100Text(q.finalScore100, q.status)}
                  </span>
                ) : null}
              </div>

              <div className="p-5 space-y-4">
                <p className="text-sm sm:text-base font-medium text-ink leading-relaxed">{q.promptText}</p>

                {isSkipped ? (
                  <p className="text-sm text-ink-secondary italic bg-surface-subtle border border-hairline rounded-md px-3.5 py-2.5">
                    {SKIPPED_QUESTION_TEXT}
                  </p>
                ) : !isFailed ? (
                  <>
                    {lowConfidence ? (
                      <V2Alert tone="warning" title="Độ tin cậy dẫn chứng thấp" message={LOW_CONFIDENCE_QUESTION_TEXT} />
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {CRITERIA_ORDER.map((c) => {
                        const ev = evByCriterion.get(c);
                        const disp = ev ? describeEvidence(ev) : null;
                        const cScore = q.criteria100 ? q.criteria100[c] : 0;
                        return (
                          <div key={c} className="rounded-lg border border-hairline p-3.5 space-y-2 bg-card">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-ink-secondary">{CRITERION_LABELS[c]}</span>
                              <span className="font-mono text-sm font-bold text-ink">{cScore}/100</span>
                            </div>
                            {ev?.feedbackText ? (
                              <p className="text-xs text-ink leading-relaxed">{ev.feedbackText}</p>
                            ) : null}
                            {disp?.quote ? (
                              <blockquote className="text-xs text-ink-secondary border-l-2 border-accent pl-2.5 italic">
                                &ldquo;{disp.quote}&rdquo;
                              </blockquote>
                            ) : disp?.note ? (
                              <p
                                className={`text-[11px] italic ${
                                  disp.tone === 'warning' ? 'text-warning' : 'text-ink-subtle'
                                }`}
                              >
                                {disp.note}
                              </p>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : null}

                {/* V3 Covered / Missing Key Points (✔ Làm được / ✘ Chưa được — AC-V3-12) */}
                {!isFailed &&
                ((q.coveredKeyPoints && q.coveredKeyPoints.length > 0) ||
                  (q.missingKeyPoints && q.missingKeyPoints.length > 0)) ? (
                  <div
                    data-testid="v3-keypoint-breakdown"
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    <div className="rounded-lg border border-practice-border bg-practice-subtle/40 p-3.5 space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-practice">
                        ✔ Làm được ({q.coveredKeyPoints?.length ?? 0})
                      </h3>
                      {q.coveredKeyPoints && q.coveredKeyPoints.length > 0 ? (
                        <ul className="space-y-1 text-xs sm:text-sm text-ink">
                          {q.coveredKeyPoints.map((pt) => (
                            <li key={pt} className="flex items-start gap-1.5">
                              <span className="text-practice font-bold shrink-0">✔</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-ink-subtle italic">Chưa nêu được ý chính nào.</p>
                      )}
                    </div>

                    <div className="rounded-lg border border-danger/25 bg-danger/5 p-3.5 space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-danger">
                        ✘ Chưa được ({q.missingKeyPoints?.length ?? 0})
                      </h3>
                      {q.missingKeyPoints && q.missingKeyPoints.length > 0 ? (
                        <ul className="space-y-1 text-xs sm:text-sm text-ink">
                          {q.missingKeyPoints.map((pt) => (
                            <li key={pt} className="flex items-start gap-1.5">
                              <span className="text-danger font-bold shrink-0">✘</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-ink-subtle italic">Đã bao phủ đủ các ý chính.</p>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* V3 Transcript block */}
                {q.transcript ? (
                  <div
                    data-testid="v3-transcript"
                    className="rounded-lg border border-hairline bg-surface-subtle p-3.5 space-y-1.5"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                      Bản chép lời câu trả lời {q.answerSource === 'voice' ? '(giọng nói)' : '(văn bản)'}
                    </p>
                    <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">{q.transcript}</p>
                  </div>
                ) : null}

                {/* Reference Answer (shown for BOTH answered and skipped questions when finished — AC-V2-12/13) */}
                {!isFailed && q.referenceAnswer ? (
                  <div className="rounded-lg border border-practice-border bg-practice-subtle/50 p-4 space-y-2.5">
                    <h3 className="text-sm font-semibold text-practice">Đáp án chuẩn &amp; các ý chính cần đạt</h3>
                    {q.referenceAnswer.sampleAnswer ? (
                      <p className="text-sm text-ink leading-relaxed bg-card/80 border border-practice-border/60 rounded-md p-3">
                        {q.referenceAnswer.sampleAnswer}
                      </p>
                    ) : null}
                    {q.referenceAnswer.keyPoints.length > 0 ? (
                      <ul className="space-y-1.5 text-sm text-ink">
                        {q.referenceAnswer.keyPoints.map((kp) => (
                          <li key={kp} className="flex items-start gap-2">
                            <V2IconCheck className="h-4 w-4 text-practice shrink-0 mt-0.5" />
                            <span>{kp}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}

                {/* Original Q&A turns */}
                {q.turns.length > 0 ? (
                  <details className="rounded-lg border border-hairline bg-surface-subtle/60 px-4 py-3">
                    <summary className="cursor-pointer text-xs font-semibold text-ink-secondary hover:text-ink">
                      Xem lại câu trả lời gốc ({q.turns.length} lượt)
                    </summary>
                    <div className="mt-3 space-y-3">
                      {q.turns.map((t) => (
                        <div key={t.id} className="space-y-1.5 border-t border-hairline pt-2.5 first:border-t-0 first:pt-0">
                          <p className="text-xs font-semibold text-ink-secondary">
                            {t.promptType === 'main' ? 'Câu hỏi chính' : `Follow-up #${t.turnIndex - 1}`}: {t.promptText}
                          </p>
                          <p className="text-sm text-ink whitespace-pre-wrap bg-card border border-hairline rounded-md p-3">
                            {t.userAnswer}
                          </p>
                        </div>
                      ))}
                    </div>
                  </details>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}

function MetricTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-hairline bg-surface-subtle p-3.5 space-y-1">
      <p className="text-xs text-ink-secondary">{label}</p>
      <p className="font-mono text-lg font-bold text-ink">{value}</p>
      {sub ? <p className="text-[11px] text-ink-subtle">{sub}</p> : null}
    </div>
  );
}

export default ReportPage;
