# Verification Evidence — Issue #55 (`[V2-09]` Frontend Phòng phỏng vấn V2: Ôn tập / Thi thật + Song ngữ + F5 Restore)

- **Branch:** `feat/55-v2-interview-room`
- **Skills applied:** `executing-plans`, `ponytail`, `test-driven-development`, `verification-before-completion`, `ui-ux-pro-max`, `design-system`, `ui-styling`
- **ACs covered:** `AC-09`, `AC-13`, `AC-15`–`AC-18`, `AC-29`–`AC-33`, `AC-V2-05`–`AC-V2-11`, `AC-V2-14`, `AC-V2-16`, `AC-V2-24`

## 1. Thay đổi chính

- **Web Speech API song ngữ (`src/lib/speech.ts`, `src/hooks/useSpeechSynthesis.ts`, `src/hooks/useSpeechRecognition.ts`):**
  - Thêm `resolveSpeechLang(language)` ánh xạ `'vi' -> 'vi-VN'`, `'en' -> 'en-US'` cho cả 🔊 đọc câu hỏi và 🎤 nhận diện giọng nói.
- **Nối dữ liệu thật cho `src/components/v2/PracticeFeedbackCard.tsx`:**
  - Hiển thị điểm `/100`, 3 tiêu chí `/100`, nhận xét + trích dẫn nguyên văn, đáp án chuẩn (`sampleAnswer` + `keyPoints`), badge `"Đã dùng gợi ý"`, `"Câu do AI tạo"`, và nút `"Câu tiếp theo →"` / `"Xem báo cáo cuối buổi →"`.
- **Nâng cấp `src/pages/InterviewPage.tsx`, `src/lib/viewModels.ts`, `src/lib/interviewState.ts`:**
  - Giao diện Swiss Editorial Slate với badge Chế độ (`Ôn tập`/`Thi thật`), Ngôn ngữ (`VI`/`EN`), Kỹ năng, `"Câu do AI tạo"`, công tắc bật/tắt Avatar (`?avatar=1|0`) và `AvatarSlot` (`data-testid="avatar-slot"`) sẵn sàng cho `#56`.
  - Chế độ **Ôn tập**: nút **"Xem gợi ý"** (`POST /api/sessions/:id/hint`), hộp gợi ý + badge **"Đã dùng gợi ý"**, thẻ `PracticeFeedbackCard` ngay sau khi nộp câu, danh sách câu đã hoàn thành khôi phục nguyên vẹn sau F5 (không dùng `localStorage`), và không tự động rời trang trước khi người dùng đọc xong thẻ đáp án câu cuối.
  - Chế độ **Thi thật**: không có nút Gợi ý, giữ tối đa 2 follow-up, ẩn tuyệt đối điểm/nhận xét/đáp án chuẩn, giữ đầy đủ khôi phục lỗi AI (`Thử lại` + `Bỏ qua follow-up`), Hủy/Kết thúc sớm và hộp thoại `AC-29`.

## 2. Kết quả kiểm thử (TDD RED → GREEN + Playwright E2E thật)

- **Unit & API tests:** `npm test` → **27/27 file, 184/184 test PASS** (gồm `tests/unit/useSpeechSynthesis.test.ts` 6/6, `tests/unit/useSpeechRecognition.test.ts` 11/11, `tests/unit/interviewState.test.ts` 9/9).
- **Static checks:** `npm run lint` → **PASS**, `npm run typecheck:api` → **PASS**, `npm run build` → **PASS** (`3.94s`).
- **Playwright E2E trên ứng dụng thực + Supabase Cloud + Gemini thật (`tests/e2e/v2-interview-room.spec.ts`):** **2/2 PASS (33.4s)**
  1. **Ôn tập (EN):** Xem gợi ý → F5 khôi phục gợi ý → Nộp bài (Gemini thật) → hiện `PracticeFeedbackCard` (`/100` + đáp án chuẩn) → F5 khôi phục thẻ đáp án; **0 tràn ngang** trên 375px & 1440px, **0 console error**.
  2. **Thi thật (VI):** Không có nút Gợi ý, có `AvatarSlot`, nộp bài thật; kiểm tra trực tiếp response mạng `/api/sessions/:id` & `/answer` xác nhận **0 rò rỉ** `practiceFeedback`/`referenceAnswer`/`keyPoints`/`hintText`/`score100`; **0 tràn ngang** trên 375px & 1440px, **0 console error**.
  - Ảnh chụp bằng chứng:
    - `reviews/v2-issue-55/practice-1440.png`
    - `reviews/v2-issue-55/practice-375.png`
    - `reviews/v2-issue-55/exam-1440.png`
    - `reviews/v2-issue-55/exam-375.png`
