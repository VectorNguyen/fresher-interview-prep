import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { V2Badge } from './v2/primitives';

export function AppHeader() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const isPracticeActive = pathname.startsWith('/setup') || pathname.startsWith('/sessions');
  const isHistoryActive = pathname.startsWith('/history');

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth', { replace: true });
  };

  return (
    <header className="fixed top-0 left-0 right-0 w-full z-50 bg-card border-b border-hairline">
      <div className="h-16 max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
        <Link to="/setup" className="flex items-center gap-2.5 shrink-0">
          <span className="h-8 w-8 rounded-md bg-ink text-white font-mono text-sm font-bold flex items-center justify-center">
            DM
          </span>
          <span className="text-base sm:text-lg font-bold tracking-tight text-ink">DevMock</span>
          <V2Badge tone="neutral" className="hidden md:inline-flex">
            V2 · Intern &amp; Fresher
          </V2Badge>
        </Link>

        <nav aria-label="Điều hướng chính" className="flex items-center gap-1">
          <Link
            className={`min-h-[40px] inline-flex items-center px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              isPracticeActive
                ? 'bg-ink text-white'
                : 'text-ink-secondary hover:text-ink hover:bg-surface-subtle'
            }`}
            to="/setup"
          >
            Luyện tập
          </Link>
          <Link
            className={`min-h-[40px] inline-flex items-center px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              isHistoryActive
                ? 'bg-ink text-white'
                : 'text-ink-secondary hover:text-ink hover:bg-surface-subtle'
            }`}
            to="/history"
          >
            Lịch sử
          </Link>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {user?.email && (
            <span className="hidden lg:inline text-xs font-mono text-ink-secondary max-w-[200px] truncate">
              {user.email}
            </span>
          )}
          <button
            className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-hairline-strong text-xs sm:text-sm font-medium text-ink-secondary hover:text-danger hover:border-danger hover:bg-danger-subtle transition-colors"
            onClick={handleSignOut}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            <span className="hidden sm:inline">Đăng xuất</span>
          </button>
        </div>
      </div>
    </header>
  );
}
