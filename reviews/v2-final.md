# Báo cáo Rà soát Toàn diện & Phát hành V2 (`reviews/v2-final.md`)

- **Phiên bản:** SPEC-13 / DevMock V2
- **Ngày rà soát:** 2026-12-06
- **Skill áp dụng:** `requesting-code-review`, `ponytail-review`, `verification-before-completion`
- **Phương pháp:** Subagent đọc-chỉ (`V2 Final Code Reviewer`) rà soát độc lập toàn bộ mã nguồn V2 (`supabase/`, `shared/`, `api/`, `src/`, `tests/`), sau đó khắc phục toàn bộ lỗi **Must Fix** và **Should Fix** rồi chạy lại cổng kiểm chứng đầy đủ.

---

## 1. Kết quả rà soát & Các điểm đã khắc phục trước phát hành

### Must Fix (đã sửa 2/2)
1. **Lệch chuẩn hóa tên kỹ năng tự gõ chứa `<`, `>`, `` ` `` (`shared/skills.ts`):**
   - *Vấn đề:* `validateSelectedSkills` giữ nguyên ký tự `<`, `>`, `` ` `` trong khi `aiQuestionGenerator` loại bỏ chúng khi sinh câu, dẫn tới lệch khóa tra cứu trong `sessionService` (có thể gây lỗi `500` và để lại buổi `in_progress` mồ côi với input như `C++ <STL>`, hoặc cho phép `<<<>>>` vượt qua validate).
   - *Khắc phục:* Strip `[\r\n\t<>`]` trực tiếp trong `normalizeCustomSkillName()` trước khi kiểm tra độ dài/trùng lặp, bảo đảm 1 chuỗi chuẩn duy nhất xuyên suốt validate → prompt → DB → tra cứu. Bổ sung unit test hồi quy trong `tests/unit/skills.test.ts`.
2. **AvatarPanel đọc lại câu cũ sau khi chuyển câu & nút 🔊 không dừng khi đang nói (`InterviewPage.tsx`, `AvatarPanel.tsx`, `avatarConfig.ts`):**
   - *Vấn đề:* `avatarSpeakText` không được reset khi `promptKey` thay đổi, và bấm nút 🔊 lúc `avatarSpeaking = true` lại tăng `speakTrigger` (phát lại từ đầu thay vì dừng).
   - *Khắc phục:* Reset `avatarSpeakText` + tăng `avatarStopTrigger` khi đổi `promptKey`, và nối `stopTrigger` vào `AvatarPanel` để bấm 🔊 lúc đang nói sẽ gọi `stopAudio()`.

### Should Fix (đã sửa 2/2)
1. **Hiệu năng re-render 30fps khi Avatar nhép môi (`AvatarPanel.tsx`):** Đổi bộ đếm `visemeCount` từ `useState` sang `useRef` + cập nhật trực tiếp `wrapRef.current.dataset.visemeCount` → **0 React re-render** trong suốt quá trình nhép môi.
2. **Dọn mã nguồn chết V1 (~110 dòng):** Xóa `src/components/RubricCard.tsx` (thang `/ 5.0` cũ không còn tham chiếu), gỡ `loadReport` / `ReportLoadResult` dư trong `src/lib/sessionData.ts` và `listSessionsStartedBetween` dư trong `api/_lib/sessionRepo.ts` + `tests/api/helpers/memoryRepo.ts`.

---

## 2. Kiểm tra 4 hạng mục bắt buộc trước phát hành

### (1) Code hygiene & Bundle Lazy-load
- Không còn file spike thừa trong `public/` hay `scripts/`.
- Tuyến `/__design-v2` được cô lập chỉ chạy khi `import.meta.env.DEV` (`src/App.tsx`).
- `AvatarPanel` là chunk lazy riêng (`React.lazy`), được bảo vệ bởi static import guard (`tests/unit/avatarLazyLoad.test.ts`):
  - Main chunk: `dist/assets/index-*.js` = **`173.35 kB` gzip** (`+0.17 kB` so với trước khi tích hợp Avatar 3D).
  - Lazy Avatar chunk: `dist/assets/AvatarPanel-*.js` = **`240.00 kB` gzip** (0 request khi công tắc Avatar TẮT).

### (2) Bảo mật & Chống lạm dụng API
- **RLS 100% (9/9 bảng):** `skills` & `question_skills` chỉ cho `authenticated` đọc (`REVOKE` ghi), `question_key_points` & `turn_gradings` vẫn `REVOKE ALL` khỏi `anon`/`authenticated`, câu `ai_generated` cô lập theo `created_by = auth.uid()`.
- **Trigger DB:** `enforce_no_scores_while_active()` chỉ cho ghi `final_*` khi `mode = 'practice' AND NEW.status = 'answered'`; buổi `exam` bị khóa tuyệt đối cho tới khi kết thúc.
- **Secrets:** `src/` chỉ dùng `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`; tuyệt đối không gọi Gemini từ frontend.
- **Validate & AI cap:** `shared/schemas.ts` + `shared/skills.ts` xác thực chặt `role` (5), `level` (2), `mode` (2), `language` (2), `targetQuestionCount` (`3|5|7`), `1 ≤ K ≤ min(4, N)`, kỹ năng tự gõ `1..40` ký tự đã làm sạch; sinh câu AI gom gọn trong **1 batch call/buổi** với trần tối đa `N ≤ 7` câu.

### (3) Giấy phép mã nguồn mở
- Đã ghi đầy đủ vào mục **Giấy phép & Ghi nhận mã nguồn mở** trong `README.md`:
  - `@met4citizen/talkinghead` (`1.8.2`, MIT), `@met4citizen/headaudio` (`1.1.0`, MIT), `three` (`^0.186`, MIT), `@mintplex-labs/piper-tts-web` (`1.0.5`, MIT), `onnxruntime-web` (`1.31.1`, MIT), `@diffusionstudio/piper-wasm` / eSpeak-NG (GPL-3.0 nạp runtime qua CDN), mô hình giọng `vi_VN-vais1000-medium` & `en_US-hfc_female-medium` (CC-BY-4.0 / Rhasspy), và mô hình 3D mẫu `brunette.glb` (CC BY-NC 4.0 Ready Player Me / TalkingHead — phi thương mại/học thuật).

### (4) Đối chiếu 24 `AC-V2` & Tài liệu
- Toàn bộ 24/24 tiêu chí `AC-V2-01`…`AC-V2-24` và hồi quy V1 `AC-01`…`AC-33` đều **PASS** (chi tiết tại `docs/plans/v2-e2e-verification.md`).
- Đã cập nhật `README.md` và `docs/demo-guide.md` cho toàn bộ tính năng V2.

---

## 3. Bằng chứng chạy lệnh kiểm chứng cuối (sau khi sửa lỗi)
- `npm run lint`: **PASS**
- `npm test`: **28/28 files, 190/190 tests PASS**
- `npm run test:rls`: **10/10 PASS** trên Supabase Cloud thật
- `npm run typecheck:api`: **PASS**
- `npm run build`: **PASS** (`dist/assets/index-*.js` = `173.35 kB` gzip; `dist/assets/AvatarPanel-*.js` = `240.00 kB` gzip)
- `npm run test:e2e`: **12/12 PASS** (6 file Playwright thật, 0 console error, 0 overflow tại `1440px` & `375px`), cộng thêm xác nhận lại **4/4 PASS** (`v2-avatar-3d.spec.ts` + `v2-flows.spec.ts`) sau khi sửa lỗi Phase 7.

---

## 4. Checklist cấu hình Supabase & Vercel (đã sẵn sàng cho Production)
- **Supabase Cloud (`ndckfoivyjancapomjig`):**
  - Migrations `0001`–`0005`: **Đã áp & đồng bộ** trên Supabase thật.
  - Seed dữ liệu: **Đã nạp** `12` kỹ năng + `240` câu song ngữ V2 + giữ nguyên `120` câu V1 (`360` câu).
  - Auth Redirect URLs: bảo đảm giữ `https://fresher-interview-prep.vercel.app/**` và `https://*.vercel.app/**`.
- **Vercel Production (`https://fresher-interview-prep.vercel.app`):**
  - Không cần thêm biến môi trường mới (giữ nguyên 4 biến bắt buộc: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`; không đưa `SUPABASE_DB_URL` lên Vercel).
  - Fluid Compute (`fluid: true`, `maxDuration: 120`) đã cấu hình sẵn trong `vercel.json`.

---

## 5. Kết luận
**Verdict: Ship.** Toàn bộ mã nguồn, bảo mật, giấy phép, tài liệu và kiểm thử tự động V2 đều xanh — sẵn sàng để người dùng nghiệm thu link Production <https://fresher-interview-prep.vercel.app>.
