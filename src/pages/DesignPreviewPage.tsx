import { useSearchParams } from 'react-router-dom';
import { AuthFrame } from '../components/v2/AuthFrame';
import { SetupFrame } from '../components/v2/SetupFrame';
import { InterviewFrame } from '../components/v2/InterviewFrame';
import { PracticeFeedbackCard } from '../components/v2/PracticeFeedbackCard';
import { ReportFrame } from '../components/v2/ReportFrame';
import { HistoryFrame, type HistoryModeFilter } from '../components/v2/HistoryFrame';
import type { AvatarStageState, UiScreenState, V2Mode } from '../components/v2/types';

type ScreenKey = 'auth' | 'setup' | 'interview' | 'practice-card' | 'report' | 'history';

const SCREENS: { id: ScreenKey; label: string }[] = [
  { id: 'auth', label: '1. Auth' },
  { id: 'setup', label: '2. Setup V2' },
  { id: 'interview', label: '3. Phòng phỏng vấn' },
  { id: 'practice-card', label: '4. Thẻ Ôn tập' },
  { id: 'report', label: '5. Báo cáo /100' },
  { id: 'history', label: '6. Lịch sử' },
];

const STATES: UiScreenState[] = ['default', 'loading', 'empty', 'error', 'focus'];

/**
 * DEV-only visual gallery for Phase 2b UI/UX review & Playwright screenshot capture.
 * Never mounted in production builds and never replaces Supabase persistence.
 */
export function DesignPreviewPage() {
  const [params, setParams] = useSearchParams();
  const screen = (params.get('screen') as ScreenKey) || 'setup';
  const uiState = (params.get('state') as UiScreenState) || 'default';
  const mode = (params.get('mode') as V2Mode) || 'practice';
  const avatarEnabled = params.get('avatar') !== 'off';
  const avatarState = (params.get('avatarState') as AvatarStageState) || 'speaking';
  const filter = (params.get('filter') as HistoryModeFilter) || 'all';
  const hideChrome = params.get('chrome') === '0';

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) next.set(k, v);
    setParams(next);
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {!hideChrome ? (
        <div className="sticky top-0 z-50 bg-card border-b border-hairline px-4 py-2.5">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {SCREENS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => update({ screen: s.id })}
                  className={`px-2.5 py-1 rounded text-xs font-semibold ${
                    screen === s.id
                      ? 'bg-ink text-white'
                      : 'bg-surface-subtle text-ink-secondary hover:text-ink'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {STATES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => update({ state: st })}
                  className={`px-2 py-1 rounded font-mono text-[11px] ${
                    uiState === st
                      ? 'bg-accent text-white'
                      : 'bg-surface-subtle text-ink-secondary hover:text-ink'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <main>
        {screen === 'auth' ? <AuthFrame uiState={uiState} /> : null}
        {screen === 'setup' ? (
          <SetupFrame
            uiState={uiState}
            mode={mode}
            avatarEnabled={avatarEnabled}
            hasInProgressSession={params.get('inProgress') === '1'}
          />
        ) : null}
        {screen === 'interview' ? (
          <InterviewFrame
            uiState={uiState}
            mode={mode}
            avatarEnabled={avatarEnabled}
            avatarState={avatarState}
            avatarDownloadProgress={params.get('dl') ? Number(params.get('dl')) : null}
            showHintBox={params.get('hint') === '1'}
          />
        ) : null}
        {screen === 'practice-card' ? <PracticeFeedbackCard uiState={uiState} /> : null}
        {screen === 'report' ? (
          <ReportFrame
            uiState={uiState}
            mode={mode}
            showLowCitationBanner={params.get('lowCit') === '1'}
          />
        ) : null}
        {screen === 'history' ? <HistoryFrame uiState={uiState} modeFilter={filter} /> : null}
      </main>
    </div>
  );
}

export default DesignPreviewPage;
