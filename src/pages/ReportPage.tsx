import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { RubricCard } from '../components/RubricCard';
import { AI_DISCLAIMER_TEXT } from '../constants/setup';
import { formatDateTimeVN, formatScore, LEVEL_LABELS, ROLE_LABELS, STATUS_LABELS } from '../lib/formatters';
import { loadReport, type ReportLoadResult } from '../lib/sessionData';
import type { ReportEvidence, ReportQuestion } from '../lib/viewModels';
import type { Criterion } from '../../shared/types';

const CRITERION_LABELS: Record<Criterion, string> = {
  accuracy: 'Độ đúng kỹ thuật',
  structure: 'Cấu trúc trình bày',
  examples: 'Ví dụ cụ thể',
};

export function ReportPage() {
  const { id = '' } = useParams();
  const [result, setResult] = useState<ReportLoadResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadReport(id)
      .then((r) => active && setResult(r))
      .catch((e: unknown) => active && setError(e instanceof Error ? e.message : 'Không tải được báo cáo.'));
    return () => {
      active = false;
    };
  }, [id]);

  if (result?.kind === 'in_progress') return <Navigate to={`/sessions/${result.sessionId}`} replace />;

  return (
    <AppLayout>
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <p className="flex items-start gap-2 p-3 rounded-lg bg-surface-container-low font-body-sm text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-[18px] text-tertiary">info</span>
          {AI_DISCLAIMER_TEXT}
        </p>

        {error && (
          <div className="p-4 rounded-xl bg-error-container text-on-error-container" role="alert">
            {error}
          </div>
        )}

        {!error && result === null && (
          <p className="text-on-surface-variant" role="status">
            Đang tải báo cáo...
          </p>
        )}

        {result?.kind === 'not_found' && (
          <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm space-y-3">
            <p className="text-on-surface">Không tìm thấy báo cáo hoặc buổi này không thuộc tài khoản của bạn.</p>
            <Link className="text-primary font-semibold hover:underline" to="/history">
              Về Lịch sử
            </Link>
          </div>
        )}

        {result?.kind === 'ok' && <ReportBody report={result.report} />}
      </div>
    </AppLayout>
  );
}

function ReportBody({ report }: { report: Extract<ReportLoadResult, { kind: 'ok' }>['report'] }) {
  if (report.status === 'grading_failed') {
    return (
      <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm space-y-2">
        <h1 className="font-headline-md text-headline-md text-on-surface">Báo cáo đang chờ chấm</h1>
        <p className="text-on-surface-variant">
          Toàn bộ bài làm của bạn đã được lưu. Hệ thống chưa chấm xong buổi này — báo cáo sẽ hiển thị sau khi chấm
          lại thành công.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            {ROLE_LABELS[report.role]} · {LEVEL_LABELS[report.level]} · {STATUS_LABELS[report.status]}
            {report.completedAt ? ` · ${formatDateTimeVN(report.completedAt)}` : ''}
          </p>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Báo cáo buổi phỏng vấn</h1>
        </div>
        <div className="bg-surface-container-lowest px-5 py-4 rounded-xl shadow-sm text-right">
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
        <RubricCard icon="verified" score={report.avgAccuracy} title="Độ đúng kỹ thuật" weightLabel="Trọng số 50%" />
        <RubricCard icon="format_list_numbered" score={report.avgStructure} title="Cấu trúc trình bày" weightLabel="Trọng số 25%" />
        <RubricCard icon="lightbulb" score={report.avgExamples} title="Ví dụ cụ thể" weightLabel="Trọng số 25%" />
      </div>

      <section className="space-y-4">
        <h2 className="font-headline-md text-headline-md text-on-surface">Chi tiết từng câu</h2>
        {report.questions.map((q) => (
          <QuestionCard key={q.id} question={q} />
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link className="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary" to="/setup">
          Luyện buổi mới
        </Link>
        <Link className="px-4 py-2 rounded-lg bg-surface-container text-on-surface font-semibold hover:bg-surface-container-high" to="/history">
          Xem Lịch sử
        </Link>
      </div>
    </>
  );
}

function QuestionCard({ question: q }: { question: ReportQuestion }) {
  return (
    <article className="bg-surface-container-lowest p-5 rounded-xl shadow-sm space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="font-body-sm text-body-sm text-on-surface-variant">Câu {q.orderIndex}</p>
          <h3 className="font-headline-sm text-headline-sm text-on-surface">{q.promptText}</h3>
        </div>
        <span className="font-headline-sm text-headline-sm text-primary shrink-0">{formatScore(q.score)} / 5.0</span>
      </div>
      <p className="font-body-sm text-body-sm text-on-surface-variant">
        Kỹ thuật {q.accuracy}/5 · Cấu trúc {q.structure}/5 · Ví dụ {q.examples}/5
      </p>
      {q.status === 'skipped' ? (
        <p className="p-3 rounded-lg bg-surface-container-low text-on-surface-variant">
          Câu hỏi bị bỏ qua — không có nội dung trả lời
        </p>
      ) : (
        <ul className="space-y-2">
          {q.evidence.map((e) => (
            <EvidenceItem evidence={e} key={e.criterion} />
          ))}
        </ul>
      )}
    </article>
  );
}

function EvidenceItem({ evidence: e }: { evidence: ReportEvidence }) {
  return (
    <li className="p-3 rounded-lg bg-surface-container-low space-y-1.5">
      <p className="font-body-sm text-body-sm font-semibold text-on-surface">{CRITERION_LABELS[e.criterion]}</p>
      <p className="font-body-md text-body-md text-on-surface">{e.feedbackText}</p>
      {e.citationStatus === 'verified' && e.originalQuote && (
        <blockquote className="pl-3 border-l-4 border-primary-container italic text-on-surface-variant">
          “{e.originalQuote}”
        </blockquote>
      )}
      {e.citationStatus === 'missing_content' && (
        <p className="font-body-sm text-body-sm text-on-surface-variant">Không có nội dung tương ứng trong câu trả lời</p>
      )}
      {e.citationStatus === 'unverified' && (
        <p className="font-body-sm text-body-sm text-error">
          Chưa có trích dẫn nguyên văn hợp lệ — hãy đối chiếu lại câu trả lời gốc
        </p>
      )}
    </li>
  );
}

export default ReportPage;
