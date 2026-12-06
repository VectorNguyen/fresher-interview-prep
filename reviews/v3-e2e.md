# Báo cáo E2E toàn luồng V3 & Đối chiếu 15 AC-V3 (`#82`)

- **Ngày kiểm chứng:** 2026-12-06
- **Môi trường:** Supabase Cloud thật (`ndckfoivyjancapomjig`) + Gemini API thật + Chromium Playwright (`npm run test:e2e`)
- **Kết quả tổng:**
  - `npm run lint`: **PASS** (0 errors, 0 warnings)
  - `npm test`: **PASS** (`34/34` files, `215/215` tests)
  - `npm run typecheck:api`: **PASS** (0 errors)
  - `npm run build`: **PASS** (`index-BXvuABaR.js 637.73 kB │ gzip: 182.98 kB`)
  - `npm run test:rls`: **PASS** (`11/11` tests trên Supabase thật)
  - `npm run test:e2e`: **PASS** (`10/10` tests qua 7 file spec, `1.8m`, 0 console errors, 0 horizontal overflow ở `375px` & `1440px`)

## Bảng đối chiếu 15 tiêu chí AC-V3

| Mã AC | Yêu cầu tóm tắt | Trạng thái | Bằng chứng kiểm thử |
|---|---|---|---|
| **AC-V3-01** | Bấm *Bắt đầu* → vào toàn màn hình (hoặc cửa sổ nếu bị chặn), phát clip chào đúng ngôn ngữ (preload ở Setup) | **PASS** | `tests/e2e/v3-room-scene.spec.ts`, `tests/e2e/v3-full-release.spec.ts` (Exam VI + Practice EN), `src/pages/SetupPage.tsx` preload intro, `reviews/v3-issue-78/intro-1440.png` |
| **AC-V3-02** | Hết chào hoặc bấm *Bỏ qua lời chào* → chuyển cảnh vào TV & hiện câu 1 đúng ngôn ngữ | **PASS** | `tests/unit/sceneMachine.test.ts` (5/5), `tests/e2e/v3-room-scene.spec.ts`, `tests/e2e/v3-full-release.spec.ts` |
| **AC-V3-03** | Hết đếm chuẩn bị 3–2–1 → bật ghi âm, hiện đồng hồ đúng giới hạn (30/45/60s) & thanh mức micro | **PASS** | `tests/e2e/v3-timed-room.spec.ts` (fake mic + `mic-meter` + `answer-timer`), `tests/e2e/v3-full-release.spec.ts` (`45 giây`), `reviews/v3-issue-82/exam-vi-room-1440.png` |
| **AC-V3-04** | Hết giờ hoặc bấm *Trả lời xong* → gửi audio, lưu bản chép lời vào Supabase trước khi chấm, UI sang câu tiếp (0 follow-up) | **PASS** | `tests/api/v3TimedAudio.test.ts` (6/6), `tests/e2e/v3-timed-room.spec.ts`, `tests/e2e/v3-full-release.spec.ts` |
| **AC-V3-05** | Bản chép lời rỗng hoặc `< 10` ký tự → tính bỏ qua 0 điểm, 0 lần gọi chấm | **PASS** | `tests/api/v3TimedAudio.test.ts` (`skipped_short`, 0 grading calls), `tests/e2e/v3-full-release.spec.ts` (Q2 fake-mic silence) |
| **AC-V3-06** | Từ chối micro hoặc thiếu `MediaRecorder` → tự chuyển ô gõ câu trả lời với cùng đồng hồ | **PASS** | `tests/e2e/v3-timed-room.spec.ts` #2 (denied mic → `text-fallback-input`), `tests/unit/timedRecorder.test.ts` |
| **AC-V3-07** | Ôn tập: bấm *Hiện gợi ý* hiện gợi ý & đánh dấu "Đã dùng gợi ý"; Thi thật: ẩn nút & API trả `403` | **PASS** | `tests/e2e/v3-timed-room.spec.ts`, `tests/e2e/v3-full-release.spec.ts`, `tests/api/v2PracticeAndSecurity.test.ts`, `tests/api/rls.test.ts` |
| **AC-V3-08** | Ôn tập: hiện thẻ Lời giải sau mỗi câu, chỉ sang câu tiếp khi bấm *Câu tiếp*; Thi thật: tự sang câu tiếp, 0 rò rỉ điểm/lời giải | **PASS** | `tests/api/v3ReportAndSolution.test.ts` (3/3), `tests/e2e/v3-full-release.spec.ts` (`leakedExamResponses = []`, `practice-en-solution-1440.png`, `practice-en-solution-375.png`) |
| **AC-V3-09** | Thi thật F5 giữ đúng thời gian còn lại (≤ T, không cộng giờ); hết giờ tự bỏ qua; server từ chối nộp trễ `> limit + 10s` (`409`) và chặn bypass `/start-question` / `/answer` cũ | **PASS** | `tests/unit/timer.test.ts`, `tests/api/v3TimedAudio.test.ts` (`409 ANSWER_SUBMISSION_LATE`, `409 QUESTION_NOT_STARTED`, `409 USE_TIMED_ANSWER_ENDPOINT`), `tests/e2e/v3-timed-room.spec.ts` #2 (F5 timer restore) |
| **AC-V3-10** | Lỗi mạng khi gửi audio → tự thử lại 2 lần, vẫn lỗi hiện *Thử gửi lại*, không mất audio | **PASS** | `tests/unit/timedRecorder.test.ts`, `tests/e2e/v3-timed-room.spec.ts` #1 (3x 503 → `retry-upload-btn` → thành công ở lần thử lại) |
| **AC-V3-11** | Xong câu cuối → phát clip cảm ơn đúng ngôn ngữ rồi mở Bảng kết quả | **PASS** | `tests/e2e/v3-room-scene.spec.ts`, `tests/e2e/v3-full-release.spec.ts` (Exam VI + Practice EN) |
| **AC-V3-12** | Bảng kết quả: tổng điểm `/100`, từng câu có `/100`, ✔ Làm được, ✘ Chưa được, bản chép lời, Lời giải, nhãn gợi ý/AI, auto-poll trạng thái `grading` | **PASS** | `tests/unit/reportView.test.ts` (15/15), `tests/api/v3ReportAndSolution.test.ts`, `tests/e2e/v3-report-setup.spec.ts`, `tests/e2e/v3-full-release.spec.ts` (`exam-vi-report-1440.png`, `exam-vi-report-375.png`) |
| **AC-V3-13** | Phím tắt (`Enter`, `H`, `S`, `R`, `C`, `P`, giữ `Esc` 1s, `F`) đúng chức năng & đúng chế độ | **PASS** | `tests/unit/timedRecorder.test.ts`, `tests/e2e/v3-timed-room.spec.ts`, `tests/e2e/v3-full-release.spec.ts` |
| **AC-V3-14** | Gỡ sạch Avatar 3D (`three`, TalkingHead, HeadAudio, Piper, `.glb`, `.onnx`); chunk chính ≤ V2 + 15 KB gzip | **PASS** | `tests/unit/noAvatarDeps.test.ts` (4/4), `npm run build` (`182.98 kB` gzip = `+9.63 kB` so với V2 `173.35 kB` ≤ `+15 kB`), `forbidden3dRequests = []` trong E2E |
| **AC-V3-15** | Chưa có clip thật trong `public/scene/` → placeholder (ảnh tĩnh SVG + phụ đề lời thoại) chạy trọn luồng | **PASS** | `tests/unit/sceneAssets.test.ts` (3/3), `tests/e2e/v3-room-scene.spec.ts`, `tests/e2e/v3-full-release.spec.ts` |

## Ảnh kiểm chứng Issue #82 (`reviews/v3-issue-82/`)
- `exam-vi-room-1440.png` — Phòng phỏng vấn Thi thật VI (TV + micro + đồng hồ 45s, ẩn nút Gợi ý & Tạm dừng).
- `exam-vi-report-1440.png` & `exam-vi-report-375.png` — Báo cáo Thi thật VI `/100` (desktop & mobile, 0 overflow).
- `practice-en-solution-1440.png` & `practice-en-solution-375.png` — Thẻ Lời giải tức thì chế độ Ôn tập EN (desktop & mobile, 0 overflow).
