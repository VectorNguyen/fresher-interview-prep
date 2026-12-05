import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { V2Alert, V2Badge, V2EmptyState } from '../components/v2/primitives';
import { useAuth } from '../contexts/AuthContext';
import { isGoogleProviderEnabled } from '../lib/authProviders';

interface LocationState {
  from?: string;
}

export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, configured, signIn, signUp, signInWithGoogle } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!url || !anonKey) return;
    let active = true;
    void isGoogleProviderEnabled(url, anonKey).then((enabled) => {
      if (active) setGoogleEnabled(enabled);
    });
    return () => {
      active = false;
    };
  }, []);

  const from = (location.state as LocationState | null)?.from ?? '/setup';

  if (!loading && user) {
    return <Navigate to={from} replace />;
  }

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password);
        navigate(from, { replace: true });
      } else {
        const { needsConfirmation } = await signUp(email.trim(), password);
        if (needsConfirmation) {
          setNotice('Đăng ký thành công. Vui lòng kiểm tra email để xác nhận tài khoản rồi đăng nhập.');
          setMode('login');
        } else {
          navigate(from, { replace: true });
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể xác thực lúc này. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể đăng nhập với Google lúc này.');
      setSubmitting(false);
    }
  };

  const disabled = submitting || !configured;

  return (
    <main className="min-h-screen bg-canvas text-ink py-10 px-4 sm:px-6 flex items-center justify-center antialiased">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left editorial column */}
        <section className="lg:col-span-6 space-y-6">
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
              Chọn đúng kỹ năng mục tiêu, luyện theo chế độ Ôn tập có gợi ý &amp; đáp án chuẩn hoặc Thi thật có hỏi
              tiếp nối, chấm thang 100 kèm trích dẫn nguyên văn từ bài làm.
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-3 pt-4 border-t border-hairline">
            <div>
              <dt className="text-xs text-ink-secondary">Kỹ năng chuẩn</dt>
              <dd className="font-mono text-base sm:text-lg font-semibold text-ink">12 chủ đề</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-secondary">Ngôn ngữ</dt>
              <dd className="font-mono text-base sm:text-lg font-semibold text-ink">VI / EN</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-secondary">Thang điểm</dt>
              <dd className="font-mono text-base sm:text-lg font-semibold text-ink">0 – 100</dd>
            </div>
          </dl>
        </section>

        {/* Right auth card */}
        <section className="lg:col-span-6">
          {loading ? (
            <div className="dm-card p-6 sm:p-8 space-y-5" aria-busy="true" aria-label="Đang kiểm tra phiên đăng nhập">
              <div className="dm-skeleton h-6 w-40" />
              <div className="dm-skeleton h-11 w-full" />
              <div className="dm-skeleton h-11 w-full" />
              <div className="dm-skeleton h-11 w-full" />
              <div className="dm-skeleton h-4 w-56 mx-auto" />
            </div>
          ) : !configured ? (
            <V2EmptyState
              title="Chưa cấu hình phương thức đăng nhập"
              description="Kiểm tra biến môi trường Supabase Auth (VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY) để mở cổng đăng nhập."
            />
          ) : (
            <div className="dm-card p-6 sm:p-8 space-y-5">
              <div className="grid grid-cols-2 p-1 bg-surface-subtle rounded-md border border-hairline" role="tablist">
                <button
                  aria-selected={mode === 'login'}
                  className={`min-h-[40px] rounded text-sm font-medium transition-colors ${
                    mode === 'login'
                      ? 'bg-card text-ink shadow-xs font-semibold'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                  onClick={() => switchMode('login')}
                  role="tab"
                  type="button"
                >
                  Đăng nhập
                </button>
                <button
                  aria-selected={mode === 'register'}
                  className={`min-h-[40px] rounded text-sm font-medium transition-colors ${
                    mode === 'register'
                      ? 'bg-card text-ink shadow-xs font-semibold'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                  onClick={() => switchMode('register')}
                  role="tab"
                  type="button"
                >
                  Đăng ký
                </button>
              </div>

              <div>
                <h2 className="text-headline-md text-ink">
                  {mode === 'login' ? 'Đăng nhập tài khoản' : 'Tạo tài khoản mới'}
                </h2>
                <p className="text-sm text-ink-secondary mt-0.5">
                  Đồng bộ lịch sử phỏng vấn và biểu đồ tiến bộ trên tài khoản của bạn.
                </p>
              </div>

              {error ? <V2Alert tone="danger" title="Không thể xác thực" message={error} /> : null}
              {notice ? <V2Alert tone="accent" title="Thông báo" message={notice} /> : null}

              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="space-y-1.5">
                  <label htmlFor="emailInput" className="block text-sm font-medium text-ink">
                    Email
                  </label>
                  <input
                    id="emailInput"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ban@example.com"
                    aria-invalid={Boolean(error)}
                    className={`dm-input ${error ? 'border-danger' : ''}`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="passwordInput" className="block text-sm font-medium text-ink">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <input
                      id="passwordInput"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      minLength={6}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      aria-invalid={Boolean(error)}
                      className={`dm-input pr-11 ${error ? 'border-danger' : ''}`}
                    />
                    <button
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded text-ink-secondary hover:text-ink"
                      onClick={() => setShowPassword((prev) => !prev)}
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <button className="dm-btn-primary w-full" disabled={disabled} type="submit">
                  {submitting ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
                </button>
              </form>

              {googleEnabled ? (
                <>
                  <div className="relative py-1">
                    <div className="absolute inset-0 flex items-center" aria-hidden="true">
                      <div className="w-full border-t border-hairline" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="bg-card px-3 text-xs text-ink-subtle">hoặc tiếp tục với</span>
                    </div>
                  </div>

                  <button
                    className="dm-btn-outline w-full"
                    disabled={disabled}
                    onClick={handleGoogleLogin}
                    type="button"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#34A853"
                        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                      />
                    </svg>
                    <span>Tiếp tục với Google</span>
                  </button>
                </>
              ) : null}

              <p className="text-center text-sm text-ink-secondary">
                {mode === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}{' '}
                <button
                  className="font-semibold text-accent hover:underline"
                  onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                  type="button"
                >
                  {mode === 'login' ? 'Đăng ký ngay' : 'Đăng nhập'}
                </button>
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default AuthPage;
