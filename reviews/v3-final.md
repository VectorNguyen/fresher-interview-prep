# Báo cáo rà soát phát hành SPEC-13 V3 (`#82`)

- **Ngày rà soát:** 2026-12-06
- **Phạm vi:** Toàn bộ nâng cấp V3 (Issues `#74`–`#82`, PR `#83`–`#90` + PR `#82`)
- **Trạng thái:** **SẴN SÀNG PHÁT HÀNH PRODUCTION**

---

## 1. Rà soát bảo mật (Security Checklist)

| Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|
| **RLS & Grants (`0006_v3_timed_interview_schema.sql`)** | **PASS** | `npm run test:rls` **11/11 PASS** trên Supabase Cloud thật. Trigger `enforce_no_scores_while_active()` (`SET search_path = ''`) chặn ghi điểm & `covered_key_points`/`missing_key_points` khi phiên `exam` đang mở; `question_key_points` & `turn_gradings` tiếp tục `REVOKE ALL` khỏi `anon`/`authenticated`. |
| **JWT Auth & Ownership** | **PASS** | Mọi endpoint qua `requireAuth(request)` + `loadOwnedSession(repo, userId, sessionId)` (trả `404` với người khác). |
| **Giới hạn Audio & Quyền riêng tư** | **PASS** | `MAX_AUDIO_BYTES = 3 MB` → `413 AUDIO_TOO_LARGE`; allowlist MIME (`webm/ogg/mp4/mpeg/wav/x-m4a`); xử lý trực tiếp trên RAM qua Gemini `inlineData`, **0 file audio lưu xuống disk/storage**. |
| **Chặn rò rỉ điểm/lời giải Thi thật** | **PASS** | `GET /solution` kiểm 3 lớp (owner `404`, exam `403`, chưa nộp `409`, 0 Gemini calls); E2E kiểm response mạng `GET /sessions/:id`, `POST /answer-audio`, `POST /skip` trong Thi thật có `0` trường điểm/đáp án. |
| **Chặn gian lận đồng hồ Thi thật** | **PASS** | Đã vá cả 2 vector phát hiện trong review: từ chối nộp `/answer-audio` khi chưa gọi `/start-question` (`409 QUESTION_NOT_STARTED`), từ chối nộp quá hạn `> limit + 10s` (`409 ANSWER_SUBMISSION_LATE`), và chặn phiên Thi thật V3 đi vòng qua `POST /answer` cũ (`409 USE_TIMED_ANSWER_ENDPOINT`). |
| **Không lộ Secret ở Frontend** | **PASS** | Quét toàn bộ `src/`: 0 tham chiếu tới `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`; chỉ có biến `VITE_*` công khai. |
| **Giới hạn Vercel Hobby Functions** | **PASS** | **4 / 12** Serverless Functions (`api/health.ts`, `api/sessions/index.ts`, `api/sessions/[id]/index.ts`, `api/sessions/[id]/[action].ts`). |

---

## 2. Kết quả Code Review độc lập & Các lỗi đã khắc phục

Subagent **V3 Final Code Reviewer** (đọc độc lập toàn bộ diff V3) phát hiện **5 lỗi Must Fix** và **4 điểm Should Fix** — **toàn bộ đã được sửa và kiểm chứng lại**:

1. **[Must Fix — Đã sửa]** `useTimedRecorder` phát `setVolumeLevel` 60fps tạo object mới mỗi render khiến `setInterval(250ms)` đếm ngược và `Esc` giữ 1s bị reset liên tục khi đang ghi âm → đã throttle meter `~100ms`, `useMemo` kết quả hook và destructure callback ổn định + `micStateRef` trong `InterviewRoomPage.tsx`.
2. **[Must Fix — Đã sửa]** `sceneReducer` khởi tạo cứng `totalQuestions = 5` làm phiên 7 câu kết thúc sớm ở câu 5 → đã thêm action `SET_TOTAL_QUESTIONS` đồng bộ `targetQuestionCount` (`3/5/7`) + unit test trong `tests/unit/sceneMachine.test.ts`.
3. **[Must Fix — Đã sửa]** Lỗi nộp trễ `409 ANSWER_SUBMISSION_LATE` bị kẹt vào `pendingUpload` (*Thử gửi lại* mãi không qua) → đã rẽ nhánh theo `err.code === 'ANSWER_SUBMISSION_LATE'` để xóa `pendingUpload`, tải lại phiên và tự chuyển câu tiếp / outro.
4. **[Must Fix — Đã sửa]** 2 vector bypass đồng hồ Thi thật trên server → đã chặn `!sq.questionStartedAt` (`409 QUESTION_NOT_STARTED`) trong `timedAnswerService.ts` và chặn `flowVersion === 'v3' && mode === 'exam'` trên `POST /answer` cũ (`409 USE_TIMED_ANSWER_ENDPOINT`) + API test trong `tests/api/v3TimedAudio.test.ts`.
5. **[Must Fix — Đã sửa]** Phiên bỏ qua toàn bộ (0 câu trả lời) vào outro gọi `POST /finish` → `409 CANNOT_FINISH_EMPTY` → đã gọi `POST /cancel` và điều hướng sạch về `/setup`.
6. **[Should Fix — Đã sửa]** Chống rò rỉ `MediaStream`/`AudioContext` khi unmount giữa lúc chờ `getUserMedia`, hiệu chỉnh lệch đồng hồ client/server (`clockOffsetMsRef`), bấm `Enter` khi có `pendingUpload` sẽ thử gửi lại audio đã giữ thay vì gửi chuỗi rỗng, và dọn CSS variable `--avatar-stage-*` dư trong `src/styles/tokens.css`.

---

## 3. So sánh Bundle & Code chết

| Tài nguyên `dist/` | Mốc V2 (`#42`) | V3 cuối (`#82`) | Đánh giá (`AC-V3-14`) |
|---|---:|---:|---|
| `index-*.js` (gzip) | `173.35 kB` | **`182.98 kB`** | `+9.63 kB` ≤ `+15 kB` trần ngân sách ✅ |
| `index-*.css` (gzip) | `7.12 kB` | **`8.06 kB`** | `+0.94 kB` ✅ |
| Stack Avatar 3D + WASM/ONNX | `> 4.3 MB` gzip | **`0 kB`** | Đã gỡ sạch 100% ✅ |

---

## 4. Checklist clip video thật còn thiếu trong `public/scene/`

Hiện ứng dụng chạy ổn định bằng **placeholder SVG + phụ đề lời thoại** (`AC-V3-15`). Khi người dùng sẵn sàng quay/tạo video thật, chỉ cần đặt các file sau vào `public/scene/` (nén bằng `scripts/compress-scene-video.ps1`, chi tiết kịch bản ở `public/scene/README.md`) và cập nhật đường dẫn trong `public/scene/manifest.json`:

- [ ] `public/scene/intro-vi.mp4` (và/hoặc `.webm`) — Clip chào Tiếng Việt (10–20s, 720p H.264, ≤ 1.8 MB)
- [ ] `public/scene/intro-en.mp4` (và/hoặc `.webm`) — Clip chào Tiếng Anh (10–20s, 720p H.264, ≤ 1.8 MB)
- [ ] `public/scene/outro-vi.mp4` (và/hoặc `.webm`) — Clip cảm ơn Tiếng Việt (4–8s, 720p H.264, ≤ 1.8 MB)
- [ ] `public/scene/outro-en.mp4` (và/hoặc `.webm`) — Clip cảm ơn Tiếng Anh (4–8s, 720p H.264, ≤ 1.8 MB)
- [ ] `public/scene/office-tv-backdrop.jpg` (hoặc `.webp`) — Ảnh nền văn phòng có khung TV lấy từ khung cuối clip chào
