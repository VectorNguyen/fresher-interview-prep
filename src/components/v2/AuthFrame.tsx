import { V2Alert, V2Badge, V2EmptyState } from './primitives';
import type { UiScreenState } from './types';

export interface AuthFrameProps {
  uiState?: UiScreenState;
  mode?: 'login' | 'signup';
  email?: string;
  errorMessage?: string;
}

export function AuthFrame({
  uiState = 'default',
  mode = 'login',
  email = 'ungvien@fresher.dev',
  errorMessage = 'Email hoặc mật khẩu chưa chính xác. Vui lòng kiểm tra lại.',
}: AuthFrameProps) {
  const isFocus = uiState === 'focus';

  return (
    <section aria-label="Màn hình đăng nhập DevMock V2" className="min-h-[620px] bg-canvas py-10 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left editorial column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-md bg-ink text-white font-mono text-sm font-bold flex items-center justify-center">
              DM
            </span>
            <span className="text-lg font-bold tracking-tight text-ink">DevMock</span>
            <V2Badge tone="neutral">V2 · Intern &amp; Fresher</V2Badge>
          </div>

          <div className="space-y-3">
            <h1 className="text-display-mobile sm:text-display text-ink font-bold tracking-tight">
              Luyện phỏng vấn kỹ thuật rõ ràng, có dẫn chứng.
            </h1>
            <p className="text-base text-ink-secondary leading-relaxed max-w-lg">
              Chọn đúng kỹ năng mục tiêu, luyện theo chế độ Ôn tập có gợi ý &amp; đáp án chuẩn hoặc Thi thật có hỏi tiếp nối, chấm thang 100 kèm trích dẫn nguyên văn từ bài làm.
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-3 pt-2 border-t border-hairline">
            <div>
              <dt className="text-xs text-ink-secondary">Kỹ năng chuẩn</dt>
              <dd className="font-mono text-lg font-semibold text-ink">12 chủ đề</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-secondary">Ngôn ngữ</dt>
              <dd className="font-mono text-lg font-semibold text-ink">VI / EN</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-secondary">Thang điểm</dt>
              <dd className="font-mono text-lg font-semibold text-ink">0 – 100</dd>
            </div>
          </dl>
        </div>

        {/* Right auth card */}
        <div className="lg:col-span-6">
          {uiState === 'loading' ? (
            <div className="dm-card p-6 sm:p-8 space-y-5" aria-busy="true" aria-label="Đang kiểm tra phiên đăng nhập">
              <div className="dm-skeleton h-6 w-40" />
              <div className="dm-skeleton h-11 w-full" />
              <div className="dm-skeleton h-11 w-full" />
              <div className="dm-skeleton h-11 w-full" />
              <div className="dm-skeleton h-4 w-56 mx-auto" />
            </div>
          ) : uiState === 'empty' ? (
            <V2EmptyState
              title="Chưa cấu hình phương thức đăng nhập"
              description="Kiểm tra biến môi trường Supabase Auth (Email/Password hoặc Google OAuth) để mở cổng đăng nhập."
              action={
                <button type="button" className="dm-btn-outline">
                  Tải lại cấu hình
                </button>
              }
            />
          ) : (
            <div className="dm-card p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between border-b border-hairline pb-4">
                <div>
                  <h2 className="text-headline-md text-ink">
                    {mode === 'login' ? 'Đăng nhập tài khoản' : 'Tạo tài khoản mới'}
                  </h2>
                  <p className="text-sm text-ink-secondary mt-0.5">
                    Đồng bộ lịch sử phỏng vấn và biểu đồ tiến bộ trên tài khoản của bạn.
                  </p>
                </div>
              </div>

              {uiState === 'error' ? (
                <V2Alert tone="danger" title="Không thể đăng nhập" message={errorMessage} />
              ) : null}

              <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                <div className="space-y-1.5">
                  <label htmlFor="v2-auth-email" className="block text-sm font-medium text-ink">
                    Email
                  </label>
                  <input
                    id="v2-auth-email"
                    type="email"
                    defaultValue={email}
                    placeholder="ten@example.com"
                    aria-invalid={uiState === 'error'}
                    className={`dm-input ${
                      isFocus ? 'border-accent ring-2 ring-ring/30' : ''
                    } ${uiState === 'error' ? 'border-danger' : ''}`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="v2-auth-password" className="block text-sm font-medium text-ink">
                    Mật khẩu
                  </label>
                  <input
                    id="v2-auth-password"
                    type="password"
                    defaultValue="••••••••••"
                    placeholder="Tối thiểu 8 ký tự"
                    aria-invalid={uiState === 'error'}
                    className={`dm-input ${uiState === 'error' ? 'border-danger' : ''}`}
                  />
                </div>

                <button
                  type="submit"
                  className={`dm-btn-primary w-full ${isFocus ? 'ring-2 ring-ring ring-offset-2' : ''}`}
                >
                  {mode === 'login' ? 'Đăng nhập' : 'Đăng ký'}
                </button>
              </form>

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-hairline" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-card px-3 text-xs text-ink-subtle">hoặc tiếp tục với</span>
                </div>
              </div>

              <button type="button" className="dm-btn-outline w-full">
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                  <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                  <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z" />
                  <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                </svg>
                <span>Đăng nhập bằng Google</span>
              </button>

              <p className="text-center text-sm text-ink-secondary">
                {mode === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}{' '}
                <button type="button" className="font-semibold text-accent hover:underline">
                  {mode === 'login' ? 'Đăng ký ngay' : 'Đăng nhập'}
                </button>
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
