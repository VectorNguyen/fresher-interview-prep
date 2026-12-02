import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { RubricCard } from '../components/RubricCard';
import { AI_DISCLAIMER_TEXT } from '../constants/setup';
import { apiFetch } from '../lib/api';
import {
  CRITERION_LABELS,
  formatDateTimeVN,
  formatScore,
  LEVEL_LABELS,
  ROLE_LABELS,
  STATUS_LABELS,
} from '../lib/formatters';
import {
  LOW_CONFIDENCE_QUESTION_TEXT,
  SKIPPED_QUESTION_TEXT,
  citationBanner,
  describeEvidence,
  isQuestionLowConfidence,
  questionScoreText,
  turnsByQuestion,
} from '../lib/reportLogic';
import { loadReport, type ReportLoadResult } from '../lib/sessionData';
import type { ReportEvidence, ReportQuestion, ReportView, SessionView, TurnView } from '../lib/viewModels';

type RegradeReason = 'low_citation_manual' | 'recover_failed';

const PRIMARY_BTN =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
const SECONDARY_BTN =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-surface-container text-on-surface font-semibold hover:bg-surface-container-high transition-colors';

function errorMessage(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

export function ReportPage() {
  const { id = '' } = useParams();
  const [result, setResult] = useState<ReportLoadResult | null>(null);
  const [view, setView] = useState<SessionView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [regrading, setRegrading] = useState<RegradeReason | null>(null);
  const [regradeError, setRegradeError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await loadReport(id);
    // Lượt hỏi-đáp gốc (không chứa điểm) lấy qua API đã kiểm tra quyền sở hữu.
    const v = r.kind === 'ok' ? await apiFetch<SessionView>(`/api/sessions/${id}`) : null;
    return { r, v };
  }, [id]);

  useEffect(() => {
    let active = true;
    load().then(
      ({ r, v }) => {
        if (!active) return;
        setResult(r);
        setView(v);
      },
      (e: unknown) => active && setError(errorMessage(e, 'Không tải được báo cáo.'))
    );
    return () => {
      active = false;
    };
  }, [load]);

  const retry = () => {
    setError(null);
    setResult(null);
    load().then(
      ({ r, v }) => {
        setResult(r);
        setView(v);
      },
      (e: unknown) => setError(errorMessage(e, 'Không tải được báo cáo.'))
    );
  };

  const regrade = async (reason: RegradeReason) => {
    if (regrading) return;
    setRegrading(reason);
    setRegradeError(null);
    try {
      await apiFetch(`/api/sessions/${id}/regrade`, { body: { reason } });
      const { r, v } = await load();
      setResult(r);
      setView(v);
    } catch (e) {
      setRegradeError(errorMessage(e, 'Không chấm lại được báo cáo. Vui lòng thử lại.'));
    } finally {
      setRegrading(null);
    }
  };

  if (result?.kind === 'in_progress') return <Navigate to={`/sessions/${result.sessionId}`} replace />;

  return (
    <AppLayout>
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <p className="flex items-start gap-2 p-3 rounded-lg bg-surface-container-low font-body-sm text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-[18px] text-tertiary">info</span>
          {AI_DISCLAIMER_TEXT}
        </p>

        {error && (
          <div
            className="p-4 rounded-xl bg-error-container text-on-error-container flex flex-wrap items-center justify-between gap-3"
            role="alert"
          >
            <span>Không tải được báo cáo: {error}</span>
            <button className={PRIMARY_BTN} onClick={retry} type="button">
              Thử lại
            </button>
          </div>
        )}

        {!error && (result === null || regrading !== null) && <ReportSkeleton regrading={regrading !== null} />}

        {!error && regrading === null && result?.kind === 'not_found' && (
          <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm space-y-3">
            <h1 className="font-headline-md text-headline-md text-on-surface">Không tìm thấy báo cáo</h1>
            <p className="text-on-surface-variant">
              Buổi phỏng vấn không tồn tại, đã bị hủy hoặc không thuộc tài khoản của bạn.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link className={PRIMARY_BTN} to="/history">
                Về Lịch sử
              </Link>
              <Link className={SECONDARY_BTN} to="/setup">
                Luyện buổi mới
              </Link>
            </div>
          </div>
        )}

        {!error && regrading === null && result?.kind === 'ok' && (
          <>
            {regradeError && (
              <div className="p-3 rounded-lg bg-error-container text-on-error-container" role="alert">
                {regradeError}
              </div>
            )}
            {result.report.status === 'grading_failed' ? (
              <GradingFailedBody onRecover={() => void regrade('recover_failed')} report={result.report} view={view} />
            ) : (
              <ReportBody onRegrade={() => void regrade('low_citation_manual')} report={result.report} view={view} />
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}

function ReportSkeleton({ regrading }: { regrading: boolean }) {
  return (
    <div aria-busy="true" className="space-y-4" role="status">
      <p className="font-body-md text-body-md text-on-surface-variant flex items-center gap-2">
        <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
        {regrading ? 'Đang chấm lại báo cáo — có thể mất tới 45 giây, vui lòng chờ...' : 'Đang tải báo cáo...'}
      </p>
      <div aria-hidden="true" className="h-24 rounded-xl bg-surface-container animate-pulse"></div>
      <div aria-hidden="true" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-20 rounded-xl bg-surface-container animate-pulse"></div>
        <div className="h-20 rounded-xl bg-surface-container animate-pulse"></div>
        <div className="h-20 rounded-xl bg-surface-container animate-pulse"></div>
      </div>
      <div aria-hidden="true" className="h-40 rounded-xl bg-surface-container animate-pulse"></div>
    </div>
  );
}

function ReportFooterLinks() {
  return (
    <div className="flex flex-wrap gap-3">
      <Link className={PRIMARY_BTN} to="/setup">
        Luyện buổi mới
      </Link>
      <Link className={SECONDARY_BTN} to="/history">
        Xem Lịch sử
      </Link>
    </div>
  );
}

function ReportHeader({ report, title }: { report: ReportView; title: string }) {
  return (
    <div className="space-y-1">
      <p className="font-body-sm text-body-sm text-on-surface-variant">
        {ROLE_LABELS[report.role]} · {LEVEL_LABELS[report.level]} · {STATUS_LABELS[report.status]}
        {report.completedAt ? ` · ${formatDateTimeVN(report.completedAt)}` : ''}
      </p>
      <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">{title}</h1>
    </div>
  );
}

function GradingFailedBody({
  report,
  view,
  onRecover,
}: {
  report: ReportView;
  view: SessionView | null;
  onRecover: () => void;
}) {
  const questions = [...(view?.questions ?? [])].sort((a, b) => a.orderIndex - b.orderIndex);
  return (
    <>
      <ReportHeader report={report} title="Báo cáo đang chờ chấm" />
      <div
        className="p-4 rounded-xl bg-error-container text-on-error-container flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        role="alert"
      >
        <p>
          Hệ thống chưa chấm xong buổi này nên chưa tạo được báo cáo. Toàn bộ câu trả lời của bạn đã được lưu bên dưới —
          bấm “Tạo lại báo cáo” để chấm lại.
        </p>
        <button className={`${PRIMARY_BTN} shrink-0`} onClick={onRecover} type="button">
          <span className="material-symbols-outlined text-[18px]">refresh</span>
          Tạo lại báo cáo
        </button>
      </div>

      <section className="space-y-4">
        <h2 className="font-headline-md text-headline-md text-on-surface">Bài làm đã lưu</h2>
        {questions.length === 0 && (
          <p className="text-on-surface-variant">Không tải được danh sách câu trả lời đã lưu.</p>
        )}
        {questions.map((q) => (
          <article className="bg-surface-container-lowest p-5 rounded-xl shadow-sm space-y-3" key={q.id}>
            <p className="font-body-sm text-body-sm text-on-surface-variant">Câu {q.orderIndex}</p>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">{q.promptText ?? '—'}</h3>
            {q.status === 'skipped' ? (
              <p className="p-3 rounded-lg bg-surface-container-low text-on-surface-variant">{SKIPPED_QUESTION_TEXT}</p>
            ) : q.turns.length === 0 ? (
              <p className="text-on-surface-variant">Chưa có câu trả lời.</p>
            ) : (
              <TurnList turns={[...q.turns].sort((a, b) => a.turnIndex - b.turnIndex)} />
            )}
          </article>
        ))}
      </section>
      <ReportFooterLinks />
    </>
  );
}

function ReportBody({
  report,
  view,
  onRegrade,
}: {
  report: ReportView;
  view: SessionView | null;
  onRegrade: () => void;
}) {
  const banner = citationBanner(report);
  const turns = turnsByQuestion(view);
  return (
    <>
      {banner.show && (
        <div
          className="p-4 rounded-xl bg-tertiary-fixed text-on-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          role="status"
        >
          <p className="flex items-start gap-2">
            <span className="material-symbols-outlined text-[20px] text-tertiary">warning</span>
            <span>
              Độ tin cậy dẫn chứng của báo cáo thấp: chỉ {Math.round((report.validCitationRatio ?? 0) * 100)}% nhận xét
              có trích dẫn nguyên văn hợp lệ (cần từ 70%).
              {banner.canRegrade
                ? ' Bạn có thể chấm lại báo cáo 1 lần.'
                : ' Báo cáo đã được chấm lại — hãy đối chiếu với câu trả lời gốc.'}
            </span>
          </p>
          {banner.canRegrade && (
            <button className={`${PRIMARY_BTN} shrink-0`} onClick={onRegrade} type="button">
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              Chấm lại báo cáo
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <ReportHeader report={report} title="Báo cáo buổi phỏng vấn" />
        <div className="bg-surface-container-lowest px-5 py-4 rounded-xl shadow-sm md:text-right">
          <p className="font-body-sm text-body-sm text-on-surface-variant">Điểm tổng</p>
          <p>
            <span className="font-display text-display text-primary font-bold">{formatScore(report.totalScore)}</span>
            <span className="text-on-surface-variant"> / 5.0</span>
          </p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Hoàn thành {report.answeredCount}/{report.targetQuestionCount} câu
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <RubricCard icon="verified" score={report.avgAccuracy} title={CRITERION_LABELS.accuracy} weightLabel="Trọng số 50%" />
        <RubricCard
          icon="format_list_numbered"
          score={report.avgStructure}
          title={CRITERION_LABELS.structure}
          weightLabel="Trọng số 25%"
        />
        <RubricCard icon="lightbulb" score={report.avgExamples} title={CRITERION_LABELS.examples} weightLabel="Trọng số 25%" />
      </div>

      <section className="space-y-4">
        <h2 className="font-headline-md text-headline-md text-on-surface">Chi tiết từng câu</h2>
        {report.questions.map((q) => (
          <QuestionCard key={q.id} question={q} turns={turns[q.id] ?? []} />
        ))}
      </section>

      <ReportFooterLinks />
    </>
  );
}

function QuestionCard({ question: q, turns }: { question: ReportQuestion; turns: TurnView[] }) {
  const skipped = q.status === 'skipped';
  const scores: Array<[keyof typeof CRITERION_LABELS, number]> = [
    ['accuracy', q.accuracy],
    ['structure', q.structure],
    ['examples', q.examples],
  ];
  return (
    <article className="bg-surface-container-lowest p-5 rounded-xl shadow-sm space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="font-body-sm text-body-sm text-on-surface-variant">Câu {q.orderIndex}</p>
          <h3 className="font-headline-sm text-headline-sm text-on-surface">{q.promptText}</h3>
        </div>
        <span className="font-headline-sm text-headline-sm text-primary shrink-0">{questionScoreText(q)}</span>
      </div>

      {skipped ? (
        <p className="p-3 rounded-lg bg-surface-container-low text-on-surface-variant">{SKIPPED_QUESTION_TEXT}</p>
      ) : (
        <>
          <ul className="flex flex-wrap gap-2 font-body-sm text-body-sm">
            {scores.map(([criterion, score]) => (
              <li className="px-2.5 py-1 rounded-full bg-surface-container text-on-surface" key={criterion}>
                {CRITERION_LABELS[criterion]}: <strong>{score}/5</strong>
              </li>
            ))}
          </ul>
          {isQuestionLowConfidence(q) && (
            <p className="flex items-start gap-2 p-3 rounded-lg bg-tertiary-fixed text-on-surface font-body-sm text-body-sm">
              <span className="material-symbols-outlined text-[18px] text-tertiary">warning</span>
              {LOW_CONFIDENCE_QUESTION_TEXT}
            </p>
          )}
          <ul className="space-y-2">
            {q.evidence.map((e) => (
              <EvidenceItem evidence={e} key={e.criterion} score={scores.find(([c]) => c === e.criterion)?.[1] ?? 0} />
            ))}
          </ul>
        </>
      )}

      {turns.length > 0 && (
        <details className="group rounded-lg bg-surface-container-low">
          <summary className="cursor-pointer select-none px-3 py-2 font-body-sm text-body-sm font-semibold text-primary">
            Xem toàn bộ lượt hỏi-đáp gốc ({turns.length} lượt)
          </summary>
          <div className="px-3 pb-3">
            <TurnList turns={turns} />
          </div>
        </details>
      )}
    </article>
  );
}

function TurnList({ turns }: { turns: TurnView[] }) {
  return (
    <ol className="space-y-3">
      {turns.map((t, i) => (
        <li className="space-y-1" key={t.id}>
          <p className="font-body-sm text-body-sm font-semibold text-on-surface-variant">
            {t.promptType === 'main' ? 'Câu hỏi chính' : `Follow-up ${i}`}: <span className="font-normal">{t.promptText}</span>
          </p>
          <p className="p-3 rounded-lg bg-surface-container-lowest text-on-surface whitespace-pre-wrap break-words">
            {t.userAnswer}
          </p>
        </li>
      ))}
    </ol>
  );
}

function EvidenceItem({ evidence: e, score }: { evidence: ReportEvidence; score: number }) {
  const display = describeEvidence(e);
  return (
    <li className="p-3 rounded-lg bg-surface-container-low space-y-1.5">
      <p className="flex flex-wrap justify-between gap-2 font-body-sm text-body-sm font-semibold text-on-surface">
        <span>{CRITERION_LABELS[e.criterion]}</span>
        <span className="text-primary">{formatScore(score)} / 5.0</span>
      </p>
      <p className="font-body-md text-body-md text-on-surface">{e.feedbackText}</p>
      {display.quote && (
        <blockquote className="pl-3 border-l-4 border-primary-container bg-primary-fixed/40 rounded-r italic text-on-surface">
          “{display.quote}”
        </blockquote>
      )}
      {display.note && (
        <p
          className={`font-body-sm text-body-sm ${display.tone === 'warning' ? 'text-error' : 'text-on-surface-variant'}`}
        >
          {display.note}
        </p>
      )}
    </li>
  );
}

export default ReportPage;
