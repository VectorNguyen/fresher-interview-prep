import { Link, useLocation } from 'react-router-dom';
// TODO: thay bằng dữ liệu thật
import { PLACEHOLDER_USER } from '../data/placeholder';

export function AppHeader() {
  const { pathname } = useLocation();
  const isPracticeActive =
    pathname.startsWith('/setup') || pathname.startsWith('/sessions');
  const isHistoryActive = pathname.startsWith('/history');

  return (
    <header className="fixed top-0 left-0 right-0 w-full z-50 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div className="h-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <Link to="/setup" className="flex items-center gap-3 shrink-0">
          {/* TODO: thay bằng dữ liệu thật */}
          <img
            alt="DevMock Technical Interview Logo"
            className="h-8 w-auto object-contain"
            src={PLACEHOLDER_USER.logoUrl}
          />
          <span className="font-headline-md text-headline-md text-primary tracking-tight">
            DevMock
          </span>
          <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full font-label-badge text-label-badge bg-surface-container text-on-surface-variant">
            Phỏng vấn kỹ thuật Intern &amp; Fresher
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            className={
              isPracticeActive
                ? 'px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-headline-sm transition-colors'
                : 'px-3 py-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors'
            }
            to="/setup"
          >
            Luyện tập
          </Link>
          <Link
            className={
              isHistoryActive
                ? 'px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-headline-sm transition-colors'
                : 'px-3 py-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors'
            }
            to="/history"
          >
            Lịch sử
          </Link>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            {/* TODO: thay bằng dữ liệu thật */}
            <img
              alt="Profile"
              className="w-8 h-8 rounded-full object-cover"
              src={PLACEHOLDER_USER.avatarUrl}
            />
            {/* TODO: thay bằng dữ liệu thật */}
            <span className="hidden md:inline font-headline-sm text-headline-sm text-on-surface">
              {PLACEHOLDER_USER.displayName}
            </span>
          </div>
          <Link
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container transition-colors font-body-sm text-body-sm"
            to="/auth"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span className="hidden sm:inline">Đăng xuất</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
