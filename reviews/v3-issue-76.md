# Review — Issue #76 (`[V3-03]` API ghi âm: nộp audio → Gemini chép lời → lưu → chấm)

## 1. Phạm vi thay đổi
- `api/_lib/gemini.ts`: mở rộng `callGeminiJson` hỗ trợ multimodal `contents` (`inlineData`) tái sử dụng trọn vẹn cơ chế timeout, retry `429/503` và xác thực Zod.
- `api/_lib/audioTranscribe.ts`: kiểm tra MIME (`audio/webm|ogg|mp4|mpeg|wav|x-m4a`), chặn file > 3 MB (HTTP `413 AUDIO_TOO_LARGE`), không lưu file audio vào disk/Storage, gọi Gemini chép lời theo ngôn ngữ buổi (chấp nhận trộn VI/EN).
- `api/_lib/sessionRepo.ts` & `tests/api/helpers/memoryRepo.ts`: ánh xạ đầy đủ cột V3 (`answer_seconds`, `flow_version`, `question_started_at`, `covered_key_points`, `missing_key_points`, `answer_source`), hỗ trợ `markQuestionStarted()` idempotent và `insertTurn({ id })` cho idempotency theo `clientAttemptId`.
- `api/_lib/sessionService.ts`: `createSession` nhận `answerSeconds` (30/45/60) & đặt `flow_version='v3'`, `getSessionView` trả `answerSeconds`/`flowVersion`/`questionStartedAt`/`remainingSeconds`, `submitAnswer` khóa follow-up khi `flow_version='v3'` (giữ nguyên tương thích V2).
- `api/_lib/timedAnswerService.ts`, `api/sessions/[id]/start-question.ts`, `api/sessions/[id]/answer-audio.ts`:
  - `POST /api/sessions/:id/start-question`: ghi `question_started_at` một lần duy nhất, trả `remainingSeconds`.
  - `POST /api/sessions/:id/answer-audio`: hỗ trợ cả `multipart/form-data` lẫn `application/json` (base64 hoặc text), idempotent theo `clientAttemptId`, từ chối nộp trễ `> limit + 10s` ở chế độ Thi thật (`409 ANSWER_SUBMISSION_LATE` + đánh dấu `skipped`), bản chép lời `< 10` ký tự → `skipped` 0 điểm (0 lần gọi chấm), lưu `turns` TRƯỚC khi chấm, chấm 1 lượt không follow-up (lỗi chấm → `ungraded` để `finish` chấm bù), cô lập tuyệt đối chế độ Thi thật.
- `tests/api/v3TimedAudio.test.ts`: 6 kịch bản API TDD (nộp đúng hạn, idempotency, trễ hạn 409, bản chép lời ngắn `< 10` ký tự, lỗi chấm vẫn giữ transcript `ungraded`, sai chủ sở hữu 404, audio > 3 MB 413, Thi thật 0 lộ điểm/lời giải).

## 2. Bảng đối chiếu AC-V3
| Mã AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| **AC-V3-04** *(phía server)* | PASS | `tests/api/v3TimedAudio.test.ts` (lưu turn `answer_source='voice'` trước khi chấm, 0 follow-up, trả `nextQuestion` ngay). |
| **AC-V3-05** | PASS | `tests/api/v3TimedAudio.test.ts` (bản chép lời `< 10` ký tự → `skipped_short`, 0 lần gọi chấm). |
| **AC-V3-09** *(phía server)* | PASS | `tests/api/v3TimedAudio.test.ts` (`startQuestion` idempotent, nộp trễ `> limit + 10s` trả `409 ANSWER_SUBMISSION_LATE` + `skipped`). |
| **AC-V3-10** *(phía server)* | PASS | `tests/api/v3TimedAudio.test.ts` (`clientAttemptId` idempotent retry, lỗi chấm giữ transcript `ungraded`). |

## 3. Kết quả kiểm chứng
- `npm run lint`: **PASS**
- `npm test`: **31/31 files, 202/202 tests PASS**
- `npm run typecheck:api`: **PASS**
- `npm run build`: **PASS**
