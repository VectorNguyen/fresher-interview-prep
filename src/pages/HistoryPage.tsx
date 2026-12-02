import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { formatDateTimeVN, formatScore, LEVEL_LABELS, ROLE_LABELS, STATUS_LABELS } from '../lib/formatters';
import { listMySessions } from '../lib/sessionData';
import { toNumberOrNull, type SessionListRow } from '../lib/viewModels';

/** Bản tối giản cho M1: danh sách buổi thật từ Supabase RLS. Biểu đồ/analytics thuộc issue [10]. */
export function HistoryPage() {
  const [rows, setRows] = useState<SessionListRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listMySessions()
      .then((data) => active && setRows(data))
      .catch((e: unknown) => active && setError(e instanceof Error ? e.message : 'Không tải được lịch sử.'));
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppLayout>
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Lịch sử phỏng vấn</h1>

        {error && (
          <div className="p-4 rounded-xl bg-error-container text-on-error-container" role="alert">
            {error}
          </div>
        )}

        {!error && rows === null && (
          <p className="text-on-surface-variant" role="status">
            Đang tải lịch sử...
          </p>
        )}

        {rows !== null && rows.length === 0 && (
          <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm space-y-3 text-center">
            <p className="text-on-surface">Bạn chưa có buổi phỏng vấn nào.</p>
            <Link className="inline-block px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary" to="/setup">
              Bắt đầu buổi đầu tiên
            </Link>
          </div>
        )}

        {rows !== null && rows.length > 0 && (
          <div className="overflow-x-auto bg-surface-container-lowest rounded-xl shadow-sm">
            <table className="w-full text-left font-body-md text-body-md">
              <thead className="bg-surface-container-low text-on-surface-variant font-body-sm text-body-sm">
                <tr>
                  <th className="px-4 py-3">Ngày</th>
                  <th className="px-4 py-3">Vị trí &amp; mức độ</th>
                  <th className="px-4 py-3">Số câu M/N</th>
                  <th className="px-4 py-3">Điểm</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr className="border-t border-surface-container" key={r.id}>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDateTimeVN(r.started_at)}</td>
                    <td className="px-4 py-3">
                      {ROLE_LABELS[r.role]} · {LEVEL_LABELS[r.level]}
                    </td>
                    <td className="px-4 py-3">
                      {r.answered_count}/{r.target_question_count} câu
                    </td>
                    <td className="px-4 py-3">
                      {r.status === 'completed' || r.status === 'ended_early'
                        ? `${formatScore(toNumberOrNull(r.total_score))} / 5.0`
                        : '--'}
                    </td>
                    <td className="px-4 py-3">{STATUS_LABELS[r.status]}</td>
                    <td className="px-4 py-3">
                      {r.status === 'in_progress' ? (
                        <Link className="text-primary font-semibold hover:underline" to={`/sessions/${r.id}`}>
                          Làm tiếp
                        </Link>
                      ) : (
                        <Link className="text-primary font-semibold hover:underline" to={`/reports/${r.id}`}>
                          Xem báo cáo
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default HistoryPage;
