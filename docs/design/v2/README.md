# Thiết kế UI/UX & Hệ thống Design Tokens — DevMock V2 (Phase 2b)

- **Issue:** `#37` — Phase 2b: Thiết kế UI/UX chuyên nghiệp tối giản + khung React
- **Ngày thực hiện:** 2026-12-04
- **Skills áp dụng:** `ui-ux-pro-max`, `design-system`, `ui-styling`
- **Phong cách chốt:** **Phương án 1 — Swiss Editorial Slate** (`[Agent tự quyết]`)

---

## 1. Hai phương án phong cách từ `ui-ux-pro-max` & Quyết định `[Agent tự quyết]`

Tra cứu cơ sở dữ liệu `ui-ux-pro-max` (`Minimalism & Swiss Style`, `Knowledge Base / Documentation` vs `Developer Tool / IDE`, `Developer Mono` typography):

| Tiêu chí | Phương án 1 — **Swiss Editorial Slate** *(CHỌN)* | Phương án 2 — **Obsidian IDE** |
| --- | --- | --- |
| **Hướng sắc độ** | Light-first: nền `#F8FAFC`, thẻ `#FFFFFF`, chữ `#0F172A`, đường viền mảnh `#E2E8F0` | Dark-first: nền `#0F172A`, thẻ `#1B2336`, chữ `#F8FAFC`, viền `#475569` |
| **Màu nhấn (không tím/hồng)** | Deep Slate `#0F172A` + Technical Cobalt `#1D4ED8` + Emerald `#047857` (Ôn tập) + Sky `#0369A1` (`Câu do AI tạo`) + Amber `#B45309` (Gợi ý) | Slate `#1E293B` + Terminal Run Green `#22C55E` + Crimson `#EF4444` |
| **Cặp font** | `IBM Plex Sans` (UI, chuẩn dấu tiếng Việt) + `JetBrains Mono` (điểm `/100`, code, tiến độ) | `IBM Plex Sans` + `JetBrains Mono` |
| **Phù hợp với SPEC-13** | Tối ưu đọc dài (câu hỏi kỹ thuật, bài làm dài, báo cáo trích dẫn nguyên văn, đáp án mẫu); nâng cấp trực tiếp bộ token V1 mà không làm vỡ bất kỳ trang V1 đang chạy nào. | Dễ gây mỏi mắt (halation) khi đọc báo cáo tiếng Việt dài trên laptop thường; đòi hỏi viết lại ngay toàn bộ class sáng ở V1 trước Phase 5. |

**Quyết định `[Agent tự quyết]`:** Chọn **Phương án 1 — Swiss Editorial Slate** (tránh hoàn toàn gradient tím/hồng mặc định của AI, tương phản cao, đường viền mảnh kiểu Swiss editorial, ưu tiên tính đọc và độ tin cậy học thuật).

---

## 2. Kiến trúc Design Tokens 3 lớp (`src/styles/tokens.css` & `tailwind.config.js`)

| Lớp token | Vị trí định nghĩa | Vai trò & ví dụ |
| --- | --- | --- |
| **Lớp 1 — Primitive** | `src/styles/tokens.css` (`--primitive-*`) | Bảng màu HSL chuẩn (`--primitive-slate-50..900`, `--primitive-cobalt-50..800`, `--primitive-emerald-*`, `--primitive-sky-*`, `--primitive-amber-*`, `--primitive-crimson-*`), thang khoảng cách 4px (`--space-1..10`), font (`--font-sans`, `--font-mono`), bo góc (`--radius-*`), motion (`--duration-fast/normal`, hỗ trợ `prefers-reduced-motion`). |
| **Lớp 2 — Semantic** | `src/styles/tokens.css` (`--color-*`) + ánh xạ Tailwind trong `tailwind.config.js` | `--color-canvas`, `--color-surface`, `--color-ink`, `--color-accent`, `--color-practice`, `--color-exam`, `--color-ai`, `--color-warning`, `--color-danger`, `--color-ring`; đồng thời ánh xạ tương thích toàn bộ alias V1 (`surface`, `primary`, `on-surface`, `secondary`, `error`...) để trang V1 hiện tại kế thừa ngay bảng màu mới mà không phá vỡ logic. |
| **Lớp 3 — Component** | `src/styles/tokens.css` (`--btn-*`, `--card-*`, `--input-*`, `--avatar-stage-*`) + `@layer components` trong `src/index.css` | `.dm-card`, `.dm-btn-primary`, `.dm-btn-accent`, `.dm-btn-outline`, `.dm-btn-ghost`, `.dm-input`, `.dm-skeleton` (đảm bảo touch target tối thiểu `44px` và `focus-visible` ring 2px). |

### Kiểm tra tương phản WCAG AA

| Cặp màu (Chữ / Nền) | Mã màu | Tỷ lệ tương phản | Kết quả |
| --- | --- | ---: | --- |
| Ink trên Surface | `#0F172A` / `#FFFFFF` | **17.4 : 1** | Đạt AAA |
| Ink Secondary trên Canvas | `#475569` / `#F8FAFC` | **7.25 : 1** | Đạt AAA |
| White trên Accent CTA | `#FFFFFF` / `#1D4ED8` | **6.70 : 1** | Đạt AA/AAA |
| Practice Badge | `#047857` / `#ECFDF5` | **5.15 : 1** | Đạt AA |
| AI Badge (`Câu do AI tạo`) | `#0369A1` / `#F0F9FF` | **5.59 : 1** | Đạt AA |
| Warning / Hint | `#B45309` / `#FFFBEB` | **4.81 : 1** | Đạt AA |
| Danger / Error | `#B91C1C` / `#FEF2F2` | **5.98 : 1** | Đạt AA |

---

## 3. Khung UI React/Tailwind V2 & Kiểm chứng tự động Playwright

Tất cả khung giao diện thuần trình bày (prop-driven, sẵn sàng nối API/Supabase ở Phase 5 mà không động vào logic V1 đang chạy) đặt tại `src/components/v2/`:

1. `src/components/v2/AuthFrame.tsx` — Màn Đăng nhập / Đăng ký tối giản.
2. `src/components/v2/SetupFrame.tsx` — Thiết lập mới: 5 vị trí gợi ý không khóa → 12 kỹ năng chuẩn + ô tự gõ kỹ năng AI (`1..min(4, N)`), mức `Intern/Fresher`, số câu `3/5/7`, chế độ `Ôn tập/Thi thật`, ngôn ngữ `VI/EN`, công tắc Avatar 3D, AI Disclaimer nguyên văn, không có giới hạn lượt ngày.
3. `src/components/v2/InterviewFrame.tsx` — Phòng phỏng vấn: khung Avatar 3D 4 trạng thái (`idle / speaking / listening / thinking`) + tiến trình tải lần đầu + chế độ tắt Avatar gọn nhẹ (🔊/🎤), luồng hội thoại có nhãn **"Câu do AI tạo"**, gợi ý Ôn tập và hộp nhập trả lời.
4. `src/components/v2/PracticeFeedbackCard.tsx` — Thẻ nhận xét & đáp án chuẩn chế độ Ôn tập: điểm `/100`, 3 tiêu chí `/100` kèm trích dẫn nguyên văn, nhãn **"Đã dùng gợi ý"**, danh sách `key_points` đáp án chuẩn và nút **"Câu tiếp theo"**.
5. `src/components/v2/ReportFrame.tsx` — Báo cáo thang 100: AI Disclaimer nguyên văn, tổng điểm & 3 tiêu chí `/100`, chi tiết từng câu kèm nhãn **"Câu do AI tạo"**, trích dẫn nguyên văn, đáp án chuẩn và banner `< 70%` + nút chấm lại.
6. `src/components/v2/HistoryFrame.tsx` — Lịch sử có bộ lọc chế độ (`Tất cả / Thi thật / Ôn tập`), biểu đồ tiến bộ thang 100 chỉ tính Thi thật (ẩn biểu đồ + hiện ghi chú khi lọc `Ôn tập`), delta so với buổi Thi thật trước cùng Role–Level.

**Kết quả kiểm tra tự động Playwright (6 màn × 5 trạng thái `default/loading/empty/error/focus` × 2 viewport `375px` & `1440px`):**
- **60 / 60** tổ hợp đạt (0 lỗi tràn ngang `scrollWidth <= innerWidth`).
- **0** console errors, **0** page errors.
- **18** ảnh chụp bằng chứng lưu trong thư mục này (`docs/design/v2/`).

---

## 4. Thư viện ảnh chụp 6 màn hình (1440px & 375px) & Các trạng thái

### 1. Auth
- Desktop: [`01-auth-1440.png`](./01-auth-1440.png) · Mobile: [`01-auth-375.png`](./01-auth-375.png)

### 2. Setup V2
- Desktop: [`02-setup-1440.png`](./02-setup-1440.png) · Mobile: [`02-setup-375.png`](./02-setup-375.png)

### 3. Phòng phỏng vấn (Avatar 4 trạng thái & chế độ Ôn tập có gợi ý)
- Exam + Avatar ON (1440px): [`03-interview-exam-avatar-1440.png`](./03-interview-exam-avatar-1440.png) · Mobile (375px): [`03-interview-exam-avatar-375.png`](./03-interview-exam-avatar-375.png)
- Practice + Avatar OFF + Gợi ý: [`03b-interview-practice-hint-1440.png`](./03b-interview-practice-hint-1440.png)

### 4. Thẻ đáp án & nhận xét chế độ Ôn tập
- Desktop: [`04-practice-card-1440.png`](./04-practice-card-1440.png) · Mobile: [`04-practice-card-375.png`](./04-practice-card-375.png)

### 5. Báo cáo thang 100 (có nhãn "Câu do AI tạo" & đáp án chuẩn)
- Desktop: [`05-report-100-1440.png`](./05-report-100-1440.png) · Mobile: [`05-report-100-375.png`](./05-report-100-375.png)

### 6. Lịch sử có bộ lọc chế độ
- Tất cả + Biểu đồ Thi thật (1440px): [`06-history-filter-1440.png`](./06-history-filter-1440.png) · Mobile (375px): [`06-history-filter-375.png`](./06-history-filter-375.png)
- Lọc Ôn tập (ẩn biểu đồ + ghi chú): [`06b-history-practice-notice-1440.png`](./06b-history-practice-notice-1440.png)

### Các trạng thái (Loading, Empty, Error, Focus)
- Loading Skeleton: [`state-loading-setup-1440.png`](./state-loading-setup-1440.png)
- Empty State: [`state-empty-history-1440.png`](./state-empty-history-1440.png)
- Error State: [`state-error-interview-1440.png`](./state-error-interview-1440.png)
- Focus / Hover Ring: [`state-focus-setup-1440.png`](./state-focus-setup-1440.png)
