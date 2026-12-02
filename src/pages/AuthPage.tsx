import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
// TODO: thay bằng dữ liệu thật
import { PLACEHOLDER_AUTH, PLACEHOLDER_USER } from '../data/placeholder';

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>(
    // TODO: thay bằng dữ liệu thật
    PLACEHOLDER_AUTH.registerRoleOptions[0]
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // TODO: thay bằng dữ liệu thật — tích hợp Supabase Auth
    navigate('/setup');
  };

  const handleGoogleLogin = () => {
    // TODO: thay bằng dữ liệu thật — tích hợp Supabase Auth Google OAuth
    navigate('/setup');
  };

  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased">
      <main className="w-full min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="flex flex-col w-full items-center justify-center py-6 md:py-12 px-4 selection:bg-primary-fixed selection:text-primary">
          {/* Ambient background glow elements (contained, no borders) */}
          <div className="relative w-full max-w-[1140px] flex flex-col items-center">
            <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none -z-10"></div>
            <div className="absolute top-48 -right-16 w-80 h-80 bg-secondary-container/20 rounded-full blur-3xl pointer-events-none -z-10"></div>

            {/* Brand Header Showcase */}
            <header className="flex flex-col items-center text-center mb-8 max-w-xl mx-auto">
              <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-surface-container-low shadow-sm mb-4">
                <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
                {/* TODO: thay bằng dữ liệu thật */}
                <span className="font-label-badge text-body-sm text-secondary font-semibold uppercase tracking-wider">
                  {PLACEHOLDER_AUTH.badgeText}
                </span>
              </div>
              <div className="flex items-center justify-center gap-3.5 mb-3">
                {/* TODO: thay bằng dữ liệu thật */}
                <img
                  alt="DevMock Technical Interview Logo"
                  className="w-12 h-12 md:w-14 md:h-14 rounded-xl shadow-md object-contain bg-surface-container-lowest p-1"
                  src={PLACEHOLDER_USER.logoUrl}
                />
                <span className="font-display text-headline-lg md:text-display text-on-surface tracking-tight font-bold">
                  Dev<span className="text-primary-container">Mock</span>
                </span>
              </div>
              {/* TODO: thay bằng dữ liệu thật */}
              <p className="font-body-lg text-body-lg text-on-surface-variant font-normal leading-relaxed text-balance">
                {PLACEHOLDER_AUTH.subtitle}
              </p>
            </header>

            {/* Main Auth Card */}
            <div className="w-full max-w-[460px] bg-surface-container-lowest rounded-xl shadow-md p-6 sm:p-8 relative">
              {/* Top Toggle Switcher: Đăng nhập / Đăng ký */}
              <div
                className="grid grid-cols-2 p-1 bg-surface-container-low rounded-lg mb-6 shadow-inner"
                id="authTabs"
                role="tablist"
              >
                <button
                  aria-selected={mode === 'login'}
                  className={`py-2.5 px-4 rounded-md font-headline-sm text-body-md transition-all duration-200 flex items-center justify-center gap-1.5 ${
                    mode === 'login'
                      ? 'font-semibold bg-surface-container-lowest text-primary shadow-sm'
                      : 'font-medium text-on-surface-variant hover:text-on-surface'
                  }`}
                  id="tabLoginBtn"
                  onClick={() => setMode('login')}
                  role="tab"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    login
                  </span>
                  Đăng nhập
                </button>
                <button
                  aria-selected={mode === 'register'}
                  className={`py-2.5 px-4 rounded-md font-headline-sm text-body-md transition-all duration-200 flex items-center justify-center gap-1.5 ${
                    mode === 'register'
                      ? 'font-semibold bg-surface-container-lowest text-primary shadow-sm'
                      : 'font-medium text-on-surface-variant hover:text-on-surface'
                  }`}
                  id="tabRegisterBtn"
                  onClick={() => setMode('register')}
                  role="tab"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    person_add
                  </span>
                  Đăng ký
                </button>
              </div>

              {/* Quick SSO Action: Google Login */}
              <button
                className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-lg bg-surface-container-lowest hover:bg-surface-container-low active:scale-[0.99] transition-all duration-150 shadow-sm text-on-surface font-body-md font-medium group"
                onClick={handleGoogleLogin}
                type="button"
              >
                <svg
                  className="w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-105"
                  viewBox="0 0 24 24"
                >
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
                <span className="font-body-md font-semibold text-on-surface">
                  Tiếp tục với Google
                </span>
              </button>

              {/* Clean Divider */}
              <div className="relative flex items-center justify-center my-6">
                <div className="w-full h-px bg-surface-container-high"></div>
                <span className="absolute px-3 bg-surface-container-lowest font-body-sm text-body-sm text-on-surface-variant">
                  Hoặc tiếp tục bằng Email
                </span>
              </div>

              {/* Auth Form Container */}
              <form
                className="flex flex-col gap-4"
                id="authForm"
                onSubmit={handleSubmit}
              >
                {/* Field for Register only: Họ tên */}
                <div
                  className={`${
                    mode === 'register' ? 'flex' : 'hidden'
                  } flex-col gap-1.5 transition-all`}
                  id="fullNameGroup"
                >
                  <label
                    className="font-body-sm text-body-sm font-semibold text-on-surface flex items-center justify-between"
                    htmlFor="fullNameInput"
                  >
                    <span>Họ và tên</span>
                    <span className="text-on-surface-variant font-normal text-[11px]">
                      Bắt buộc
                    </span>
                  </label>
                  <div className="relative flex items-center rounded-lg bg-surface-container-lowest shadow-sm focus-within:shadow-md transition-shadow">
                    <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px] pointer-events-none">
                      badge
                    </span>
                    {/* TODO: thay bằng dữ liệu thật */}
                    <input
                      className="w-full py-2.5 pl-10 pr-3 rounded-lg font-body-md text-body-md text-on-surface bg-surface-container-lowest placeholder:text-outline-variant focus:outline-none focus:bg-surface-container-lowest"
                      id="fullNameInput"
                      placeholder={PLACEHOLDER_AUTH.fullNamePlaceholder}
                      type="text"
                    />
                  </div>
                </div>

                {/* Field: Email */}
                <div className="flex flex-col gap-1.5">
                  <label
                    className="font-body-sm text-body-sm font-semibold text-on-surface flex items-center justify-between"
                    htmlFor="emailInput"
                  >
                    <span>Email sinh viên / cá nhân</span>
                    <span className="text-secondary font-medium font-label-code text-[11px] hidden sm:inline">
                      Ưu tiên .edu.vn
                    </span>
                  </label>
                  <div className="relative flex items-center rounded-lg bg-surface-container-lowest shadow-sm focus-within:shadow-md transition-shadow">
                    <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px] pointer-events-none">
                      mail
                    </span>
                    {/* TODO: thay bằng dữ liệu thật */}
                    <input
                      className="w-full py-2.5 pl-10 pr-3 rounded-lg font-body-md text-body-md text-on-surface bg-surface-container-lowest placeholder:text-outline-variant focus:outline-none"
                      id="emailInput"
                      placeholder={PLACEHOLDER_AUTH.emailPlaceholder}
                      required
                      type="email"
                    />
                  </div>
                </div>

                {/* Field: Mật khẩu */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      className="font-body-sm text-body-sm font-semibold text-on-surface"
                      htmlFor="passwordInput"
                    >
                      Mật khẩu
                    </label>
                    {mode === 'login' && (
                      <button
                        className="font-body-sm text-body-sm font-medium text-primary hover:text-primary-container transition-colors"
                        id="forgotPwdLink"
                        type="button"
                      >
                        Quên mật khẩu?
                      </button>
                    )}
                  </div>
                  <div className="relative flex items-center rounded-lg bg-surface-container-lowest shadow-sm focus-within:shadow-md transition-shadow">
                    <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px] pointer-events-none">
                      lock
                    </span>
                    <input
                      className="w-full py-2.5 pl-10 pr-10 rounded-lg font-body-md text-body-md text-on-surface bg-surface-container-lowest placeholder:text-outline-variant focus:outline-none"
                      id="passwordInput"
                      placeholder="••••••••"
                      required
                      type={showPassword ? 'text' : 'password'}
                    />
                    <button
                      aria-label="Hiển thị mật khẩu"
                      className="absolute right-2.5 p-1 rounded-md text-on-surface-variant hover:text-on-surface focus:outline-none"
                      id="togglePasswordBtn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      type="button"
                    >
                      <span
                        className="material-symbols-outlined text-[19px]"
                        id="eyeIcon"
                      >
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Remember Me Checkbox (For Login) */}
                <div
                  className={`${
                    mode === 'login' ? 'flex' : 'hidden'
                  } items-center justify-between pt-1`}
                  id="rememberGroup"
                >
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      className="w-4 h-4 rounded text-primary-container focus:ring-0 focus:ring-offset-0 bg-surface-container-low cursor-pointer accent-primary"
                      defaultChecked
                      id="rememberCheck"
                      type="checkbox"
                    />
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      Ghi nhớ phiên đăng nhập trên thiết bị này
                    </span>
                  </label>
                </div>

                {/* Role tag selector for register */}
                <div
                  className={`${
                    mode === 'register' ? 'flex' : 'hidden'
                  } flex-col gap-1.5 pt-1`}
                  id="targetRoleGroup"
                >
                  <span className="font-body-sm text-body-sm font-semibold text-on-surface">
                    Mục tiêu ứng tuyển
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {/* TODO: thay bằng dữ liệu thật */}
                    {PLACEHOLDER_AUTH.registerRoleOptions.map((role) => (
                      <button
                        className={`role-pill py-1.5 px-2 rounded-lg font-body-sm text-[12px] text-center transition-colors ${
                          selectedRole === role
                            ? 'bg-primary text-on-primary font-semibold'
                            : 'bg-surface-container-low text-on-surface font-medium hover:bg-primary hover:text-on-primary'
                        }`}
                        key={role}
                        onClick={() => setSelectedRole(role)}
                        type="button"
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  className="mt-2 w-full py-3 px-4 rounded-lg bg-primary-container text-on-primary font-headline-sm text-body-md font-semibold hover:bg-primary active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-2 group"
                  id="submitAuthBtn"
                  type="submit"
                >
                  <span id="submitBtnText">
                    {mode === 'login'
                      ? 'Đăng nhập vào hệ thống'
                      : 'Tạo tài khoản sinh viên miễn phí'}
                  </span>
                  <span className="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-0.5">
                    arrow_forward
                  </span>
                </button>
              </form>

              {/* Footer Card Prompt */}
              <div className="mt-6 pt-5 bg-surface-container-lowest flex flex-col items-center text-center">
                <p
                  className="font-body-sm text-body-sm text-on-surface-variant"
                  id="switchNoticeText"
                >
                  {mode === 'login' ? (
                    <>
                      Chưa có tài khoản?
                      <button
                        className="font-semibold text-primary hover:underline ml-1"
                        onClick={() => setMode('register')}
                        type="button"
                      >
                        Đăng ký miễn phí trải nghiệm 3 lượt/ngày
                      </button>
                    </>
                  ) : (
                    <>
                      Đã có tài khoản?
                      <button
                        className="font-semibold text-primary hover:underline ml-1"
                        onClick={() => setMode('login')}
                        type="button"
                      >
                        Đăng nhập ngay
                      </button>
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Trust Indicator Cards & Rubric Checklist */}
            <div className="w-full max-w-[620px] mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Feature Pill 1 */}
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-container-low/70 shadow-sm backdrop-blur-sm">
                <div className="w-8 h-8 rounded-lg bg-surface-container-lowest text-primary flex items-center justify-center flex-shrink-0 shadow-sm">
                  <span className="material-symbols-outlined text-[20px]">
                    psychology
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-headline-sm text-body-sm font-semibold text-on-surface">
                    Mô phỏng sát thực tế
                  </span>
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-snug mt-0.5">
                    Hỏi sâu các bài toán thuật toán, cấu trúc dữ liệu và tình
                    huống kiến trúc Backend/Frontend.
                  </p>
                </div>
              </div>

              {/* Feature Pill 2 */}
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-container-low/70 shadow-sm backdrop-blur-sm">
                <div className="w-8 h-8 rounded-lg bg-surface-container-lowest text-secondary flex items-center justify-center flex-shrink-0 shadow-sm">
                  <span className="material-symbols-outlined text-[20px]">
                    fact_check
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-headline-sm text-body-sm font-semibold text-on-surface">
                    Đánh giá 3 chiều chuẩn
                  </span>
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-snug mt-0.5">
                    Chấm điểm chi tiết: Độ chính xác kỹ thuật, Khả năng tư duy
                    logic và Liên hệ dự án thực tế.
                  </p>
                </div>
              </div>
            </div>

            {/* Legal & Compliance Footnote */}
            <footer className="mt-8 text-center max-w-md px-4">
              <p className="font-body-sm text-body-sm text-outline leading-relaxed">
                Bằng việc tiếp tục, bạn đồng ý với{' '}
                <a
                  className="text-on-surface-variant underline hover:text-primary transition-colors"
                  href="#terms"
                  onClick={(e) => e.preventDefault()}
                >
                  Điều khoản dịch vụ
                </a>{' '}
                và{' '}
                <a
                  className="text-on-surface-variant underline hover:text-primary transition-colors"
                  href="#privacy"
                  onClick={(e) => e.preventDefault()}
                >
                  Chính sách bảo mật
                </a>{' '}
                của DevMock.
              </p>
            </footer>
          </div>
        </div>
      </main>
    </div>
  );
}

export default AuthPage;
