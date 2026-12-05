# Verification Evidence — Issue #54 (`[V2-08]` Frontend Auth & Setup V2 — Swiss Editorial Slate + API thật)

- **Branch:** `feat/54-v2-auth-setup-ui`
- **Skills applied:** `executing-plans`, `ponytail`, `test-driven-development`, `verification-before-completion`, `ui-ux-pro-max`, `design-system`, `ui-styling`
- **ACs & Review Focus covered:** `AC-01`, `AC-02`, `AC-V2-01`, `AC-V2-02`, `AC-V2-03`, `AC-V2-05`, `AC-V2-16`, `AC-V2-24` (Review Focus #3)

## 1. Thay đổi chính

- **Nâng cấp `src/components/AppHeader.tsx` & `src/components/AppLayout.tsx`:** Áp dụng hệ token Swiss Editorial Slate (`bg-canvas`, `bg-card`, `border-hairline`, huy hiệu `DM` + `V2 · Intern & Fresher`).
- **Nâng cấp `src/pages/AuthPage.tsx`:** Bố cục 2 cột biên tập Swiss Editorial Slate, 5 trạng thái (Default, Loading skeleton, Empty/chưa cấu hình Supabase, Error/Notice bằng `V2Alert`, Focus), giữ nguyên luồng Supabase Email/Password + Google OAuth khi provider bật.
- **Nâng cấp `src/pages/SetupPage.tsx`, `src/lib/setupLogic.ts`, `src/lib/sessionData.ts`, `src/constants/setup.ts`, `src/lib/apiClient.ts`:**
  - Đọc trực tiếp 12 kỹ năng chuẩn từ Supabase `public.skills` (`listCuratedSkills`).
  - 5 vị trí ứng tuyển (`Frontend`, `Backend`, `Fullstack`, `Mobile`, `DevOps`) chỉ gợi ý sẵn kỹ năng, không khóa lựa chọn.
  - Chọn `1..min(4, N)` kỹ năng + ô tự gõ kỹ năng AI (`1..40` ký tự, gắn nhãn `Câu do AI tạo`), cảnh báo `V2Alert` tại chỗ khi chuyển sang `3 câu` lúc đang chọn 4 kỹ năng (RF #3), trạng thái rỗng kèm nút áp dụng nhanh gợi ý.
  - Chọn Chế độ (`Ôn tập`/`Thi thật`), Ngôn ngữ (`Tiếng Việt`/`English`), Mức độ (`Intern`/`Fresher`), Số câu (`3`/`5`/`7`), Công tắc Avatar 3D (mặc định BẬT, truyền qua query `?avatar=1|0`, không dùng `localStorage`).
  - Gỡ bỏ hoàn toàn UI quota ngày, hiển thị badge `"Không giới hạn số buổi/ngày"`, giữ nguyên banner buổi `in_progress` và AI Disclaimer nguyên văn Spec 4.3.
  - Thêm factory `createSessionApi(apiFetch)` trong `src/lib/apiClient.ts` cho `createSession`, `requestHint`, `getSessionReport`.

## 2. Kết quả kiểm thử (TDD RED → GREEN + Playwright E2E thật)

- **Unit & API tests:** `npm test` → **27/27 file, 181/181 test PASS** (gồm `tests/unit/setupLogic.test.ts` 7/7, `tests/unit/apiClient.test.ts` 9/9).
- **Static checks:** `npm run lint` → **PASS**, `npm run typecheck:api` → **PASS**, `npm run build` → **PASS**.
- **Playwright E2E trên ứng dụng thực + Supabase Cloud (`tests/e2e/v2-auth-setup.spec.ts`):** **1/1 PASS (17.3s)**
  - Xác nhận Auth Guard `/setup` → `/auth`, đăng nhập Email/Password thật, đọc đủ 12 kỹ năng thật từ Supabase `public.skills`, 0 chữ quota, AI Disclaimer nguyên văn, cảnh báo RF #3 khi chọn 4 kỹ năng với `3 câu`, gọi `POST /api/sessions` thật điều hướng sang `/sessions/<uuid>?avatar=1`.
  - Xác nhận **0 tràn ngang** (`scrollWidth <= innerWidth`) trên cả `375px` & `1440px`, **0 console error**.
  - Ảnh chụp bằng chứng:
    - `reviews/v2-issue-54/auth-1440.png`
    - `reviews/v2-issue-54/auth-375.png`
    - `reviews/v2-issue-54/setup-1440.png`
    - `reviews/v2-issue-54/setup-375.png`
