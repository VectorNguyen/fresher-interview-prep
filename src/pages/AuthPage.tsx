import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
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
  // Chỉ hiện nút Google khi Supabase đã bật provider này (tránh trang lỗi "provider is not enabled").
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
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased">
      <main className="w-full min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="flex flex-col w-full items-center justify-center py-6 md:py-12 px-4 selection:bg-primary-fixed selection:text-primary">
          <div className="relative w-full max-w-[1140px] flex flex-col items-center">
            <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none -z-10"></div>
            <div className="absolute top-48 -right-16 w-80 h-80 bg-secondary-container/20 rounded-full blur-3xl pointer-events-none -z-10"></div>

            <header className="flex flex-col items-center text-center mb-8 max-w-xl mx-auto">
              <div className="flex items-center justify-center gap-3.5 mb-3">
                <span className="font-display text-headline-lg md:text-display text-on-surface tracking-tight font-bold">
                  Dev<span className="text-primary-container">Mock</span>
                </span>
              </div>
              <p className="font-body-lg text-body-lg text-on-surface-variant font-normal leading-relaxed text-balance">
                Luyện phỏng vấn kỹ thuật bằng văn bản cho vị trí Intern/Fresher Frontend, Backend, Fullstack — có
                báo cáo chấm điểm theo rubric.
              </p>
            </header>

            <div className="w-full max-w-[460px] bg-surface-container-lowest rounded-xl shadow-md p-6 sm:p-8 relative">
              <div className="grid grid-cols-2 p-1 bg-surface-container-low rounded-lg mb-6 shadow-inner" role="tablist">
                <button
                  aria-selected={mode === 'login'}
                  className={`py-2.5 px-4 rounded-md font-headline-sm text-body-md transition-all duration-200 flex items-center justify-center gap-1.5 ${
                    mode === 'login'
                      ? 'font-semibold bg-surface-container-lowest text-primary shadow-sm'
                      : 'font-medium text-on-surface-variant hover:text-on-surface'
                  }`}
                  onClick={() => switchMode('login')}
                  role="tab"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">login</span>
                  Đăng nhập
                </button>
                <button
                  aria-selected={mode === 'register'}
                  className={`py-2.5 px-4 rounded-md font-headline-sm text-body-md transition-all duration-200 flex items-center justify-center gap-1.5 ${
                    mode === 'register'
                      ? 'font-semibold bg-surface-container-lowest text-primary shadow-sm'
                      : 'font-medium text-on-surface-variant hover:text-on-surface'
                  }`}
                  onClick={() => switchMode('register')}
                  role="tab"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                  Đăng ký
                </button>
              </div>

              {!configured && (
                <div className="mb-4 p-3 rounded-lg bg-error-container text-on-error-container font-body-sm text-body-sm" role="alert">
                  Ứng dụng chưa được cấu hình Supabase (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).
                </div>
              )}
              {error && (
                <div className="mb-4 p-3 rounded-lg bg-error-container text-on-error-container font-body-sm text-body-sm" role="alert">
                  {error}
                </div>
              )}
              {notice && (
                <div className="mb-4 p-3 rounded-lg bg-secondary-container text-on-secondary-container font-body-sm text-body-sm" role="status">
                  {notice}
                </div>
              )}

              {googleEnabled && (
              <>
              <button
                className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-lg bg-surface-container-lowest hover:bg-surface-container-low active:scale-[0.99] transition-all duration-150 shadow-sm text-on-surface font-body-md font-medium group disabled:opacity-60 disabled:cursor-not-allowed"
                disabled={disabled}
                onClick={handleGoogleLogin}
                type="button"
              >
                <svg className="w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-105" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  ></path>
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  ></path>
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    fill="#FBBC05"
                  ></path>
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    fill="#EA4335"
                  ></path>
                </svg>
                <span className="font-body-md font-semibold text-on-surface">Tiếp tục với Google</span>
              </button>

              <div className="relative flex items-center justify-center my-6">
                <div className="w-full h-px bg-surface-container-high"></div>
                <span className="absolute px-3 bg-surface-container-lowest font-body-sm text-body-sm text-on-surface-variant">
                  Hoặc tiếp tục bằng Email
                </span>
              </div>
              </>
              )}

              <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                <div className="flex flex-col gap-1.5">
                  <label className="font-body-sm text-body-sm font-semibold text-on-surface" htmlFor="emailInput">
                    Email
                  </label>
                  <div className="relative flex items-center rounded-lg bg-surface-container-lowest shadow-sm focus-within:shadow-md transition-shadow">
                    <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px] pointer-events-none">
                      mail
                    </span>
                    <input
                      autoComplete="email"
                      className="w-full py-2.5 pl-10 pr-3 rounded-lg font-body-md text-body-md text-on-surface bg-surface-container-lowest placeholder:text-outline-variant focus:outline-none"
                      id="emailInput"
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ban@example.com"
                      required
                      type="email"
                      value={email}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-body-sm text-body-sm font-semibold text-on-surface" htmlFor="passwordInput">
                    Mật khẩu
                  </label>
                  <div className="relative flex items-center rounded-lg bg-surface-container-lowest shadow-sm focus-within:shadow-md transition-shadow">
                    <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px] pointer-events-none">
                      lock
                    </span>
                    <input
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      className="w-full py-2.5 pl-10 pr-10 rounded-lg font-body-md text-body-md text-on-surface bg-surface-container-lowest placeholder:text-outline-variant focus:outline-none"
                      id="passwordInput"
                      minLength={6}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                    />
                    <button
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                      className="absolute right-2.5 p-1 rounded-md text-on-surface-variant hover:text-on-surface focus:outline-none"
                      onClick={() => setShowPassword((prev) => !prev)}
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[19px]">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  className="mt-2 w-full py-3 px-4 rounded-lg bg-primary-container text-on-primary font-headline-sm text-body-md font-semibold hover:bg-primary active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-2 group disabled:opacity-60 disabled:cursor-not-allowed"
                  disabled={disabled}
                  type="submit"
                >
                  <span>
                    {submitting ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
                  </span>
                  <span className="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-0.5">
                    arrow_forward
                  </span>
                </button>
              </form>

              <div className="mt-6 pt-5 bg-surface-container-lowest flex flex-col items-center text-center">
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {mode === 'login' ? (
                    <>
                      Chưa có tài khoản?
                      <button
                        className="font-semibold text-primary hover:underline ml-1"
                        onClick={() => switchMode('register')}
                        type="button"
                      >
                        Đăng ký
                      </button>
                    </>
                  ) : (
                    <>
                      Đã có tài khoản?
                      <button
                        className="font-semibold text-primary hover:underline ml-1"
                        onClick={() => switchMode('login')}
                        type="button"
                      >
                        Đăng nhập ngay
                      </button>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default AuthPage;
