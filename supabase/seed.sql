-- SPEC-13 Walking Skeleton Seed (10 Backend Intern questions + server-only key_points)
-- Idempotent via ON CONFLICT (slug) DO UPDATE

WITH seed_data (slug, role, level, topic, prompt_text, key_points) AS (
  VALUES
    (
      'be-intern-01',
      'backend',
      'intern',
      'HTTP/REST API & Authentication/Authorization',
      'Hãy giải thích sự khác nhau giữa HTTP methods GET, POST, PUT và PATCH trong thiết kế REST API, đồng thời nêu ví dụ thực tế cho từng phương thức.',
      ARRAY[
        'GET dùng để đọc dữ liệu, an toàn (safe) và idempotent, không mang ý nghĩa thay đổi trạng thái server.',
        'POST dùng để tạo tài nguyên mới hoặc kích hoạt xử lý, thường không idempotent.',
        'PUT thay thế toàn bộ tài nguyên tại URI xác định và có tính idempotent.',
        'PATCH cập nhật một phần trường của tài nguyên hiện có.',
        'Cần nêu ví dụ endpoint cụ thể (như /users hoặc /orders/:id) và status code phù hợp (200/201/204).'
      ]
    ),
    (
      'be-intern-02',
      'backend',
      'intern',
      'HTTP/REST API & Authentication/Authorization',
      'Phân biệt Authentication và Authorization trong hệ thống web backend. JWT thường được sử dụng như thế nào trong luồng đăng nhập và gọi API?',
      ARRAY[
        'Authentication là xác minh danh tính người dùng (bạn là ai), còn Authorization là kiểm tra quyền truy cập tài nguyên (bạn được làm gì).',
        'JWT gồm 3 phần Header, Payload và Signature; server ký bằng secret/private key và xác thực chữ ký ở mỗi request.',
        'Client gửi JWT qua header Authorization: Bearer <token> hoặc HttpOnly cookie.',
        'Không lưu thông tin nhạy cảm chưa mã hóa trong payload JWT vì payload chỉ mã hóa Base64URL.',
        'Nêu được rủi ro token bị đánh cắp và vai trò của thời hạn ngắn (exp) hoặc refresh token.'
      ]
    ),
    (
      'be-intern-03',
      'backend',
      'intern',
      'HTTP/REST API & Authentication/Authorization',
      'Khi thiết kế REST API, bạn sử dụng các nhóm mã trạng thái HTTP 2xx, 4xx và 5xx như thế nào? Hãy phân biệt cụ thể 400, 401, 403, 404 và 409.',
      ARRAY[
        '2xx biểu thị thành công (200 OK, 201 Created, 204 No Content); 4xx lỗi phía client; 5xx lỗi phía server.',
        '400 Bad Request dùng cho payload/tham số sai định dạng hoặc validation thất bại.',
        '401 Unauthorized dùng khi chưa xác thực hoặc token hết hạn/không hợp lệ.',
        '403 Forbidden dùng khi đã xác thực nhưng không đủ quyền thực hiện hành động.',
        '404 Not Found cho tài nguyên không tồn tại và 409 Conflict cho xung đột trạng thái/trùng dữ liệu.'
      ]
    ),
    (
      'be-intern-04',
      'backend',
      'intern',
      'Cơ sở dữ liệu (SQL, Indexing, Transaction)',
      'Index trong cơ sở dữ liệu quan hệ hoạt động ở mức khái niệm như thế nào? Khi nào nên tạo Index và nhược điểm khi lạm dụng quá nhiều Index là gì?',
      ARRAY[
        'Index (thường dùng B-Tree) tạo cấu trúc dữ liệu phụ có thứ tự giúp tìm kiếm O(log n) thay vì quét toàn bảng (Full Table Scan).',
        'Nên tạo Index cho các cột hay xuất hiện trong WHERE, JOIN, ORDER BY có độ chọn lọc (cardinality) cao.',
        'Nhược điểm: tốn thêm dung lượng lưu trữ và làm chậm các thao tác ghi (INSERT, UPDATE, DELETE) do phải cập nhật cả Index.',
        'Không nên đánh Index tùy tiện lên bảng quá nhỏ hoặc cột có quá ít giá trị phân biệt (trừ partial index chuyên biệt).'
      ]
    ),
    (
      'be-intern-05',
      'backend',
      'intern',
      'Cơ sở dữ liệu (SQL, Indexing, Transaction)',
      'Transaction trong SQL là gì và 4 tính chất ACID có ý nghĩa như thế nào? Hãy lấy một ví dụ thực tế cần dùng Transaction.',
      ARRAY[
        'Transaction gom nhiều thao tác đọc/ghi thành một đơn vị công việc nguyên tử: hoặc thành công toàn bộ (COMMIT) hoặc hoàn tác toàn bộ (ROLLBACK).',
        'Atomicity (tính nguyên tử), Consistency (nhất quán ràng buộc dữ liệu), Isolation (cô lập giữa các transaction đồng thời), Durability (bền vững sau khi commit).',
        'Ví dụ điển hình như chuyển tiền giữa 2 tài khoản hoặc tạo đơn hàng đồng thời trừ tồn kho.'
      ]
    ),
    (
      'be-intern-06',
      'backend',
      'intern',
      'Cơ sở dữ liệu (SQL, Indexing, Transaction)',
      'Phân biệt INNER JOIN, LEFT JOIN và FULL OUTER JOIN trong SQL. Cho ví dụ tình huống trong đồ án mà bạn chọn LEFT JOIN thay vì INNER JOIN.',
      ARRAY[
        'INNER JOIN chỉ trả về các bản ghi có khóa khớp ở cả hai bảng.',
        'LEFT JOIN giữ toàn bộ bản ghi ở bảng bên trái và điền NULL cho cột của bảng bên phải nếu không khớp.',
        'FULL OUTER JOIN giữ tất cả bản ghi từ cả hai bảng, điền NULL ở phía không có dữ liệu khớp.',
        'Ví dụ chọn LEFT JOIN: liệt kê toàn bộ người dùng/sản phẩm kèm số đơn hàng kể cả những đối tượng chưa có đơn nào.'
      ]
    ),
    (
      'be-intern-07',
      'backend',
      'intern',
      'Kiến trúc & Bất đồng bộ cơ bản',
      'Giải thích sự khác nhau giữa xử lý đồng bộ (Synchronous) và bất đồng bộ (Asynchronous) ở backend. Khi nào nên đẩy tác vụ sang hàng đợi nền (background queue)?',
      ARRAY[
        'Đồng bộ thực thi tuần tự và chặn luồng chờ tác vụ hoàn tất trước khi chuyển bước kế tiếp.',
        'Bất đồng bộ cho phép không chặn luồng chính trong lúc chờ I/O (như DB, HTTP call, đọc file) giúp tăng throughput.',
        'Nên dùng background queue cho tác vụ nặng/chậm không cần trả kết quả ngay cho HTTP request như gửi email, xuất báo cáo lớn, xử lý ảnh/video.',
        'Cần quan tâm cơ chế retry và theo dõi trạng thái job khi chạy nền.'
      ]
    ),
    (
      'be-intern-08',
      'backend',
      'intern',
      'Kiến trúc & Bất đồng bộ cơ bản',
      'Caching ở phía backend giải quyết vấn đề gì? Hãy giải thích chiến lược Cache-Aside và một rủi ro phổ biến khi dùng cache.',
      ARRAY[
        'Caching lưu bản sao dữ liệu hay đọc vào bộ nhớ nhanh (như Redis/in-memory) để giảm độ trễ và giảm tải cho database.',
        'Cache-Aside: đọc cache trước (cache hit trả ngay); nếu miss thì đọc DB, ghi ngược lại cache kèm TTL rồi trả kết quả.',
        'Rủi ro phổ biến: dữ liệu cũ không đồng bộ (stale data / cache invalidation), hoặc cache stampede khi nhiều request miss cùng lúc.'
      ]
    ),
    (
      'be-intern-09',
      'backend',
      'intern',
      'Xử lý lỗi & Bảo mật API',
      'SQL Injection là gì và tại sao nó nguy hiểm? Làm thế nào để phòng chống SQL Injection đúng chuẩn trong code backend?',
      ARRAY[
        'SQL Injection xảy ra khi dữ liệu đầu vào của người dùng được nối trực tiếp vào chuỗi câu lệnh SQL, cho phép kẻ tấn công thay đổi cấu trúc truy vấn.',
        'Hậu quả: đọc trộm dữ liệu trái phép, vượt qua đăng nhập, sửa hoặc xóa dữ liệu trong DB.',
        'Cách phòng chống chính: dùng Parameterized Queries / Prepared Statements hoặc ORM bind tham số an toàn.',
        'Kết hợp kiểm tra kiểu/định dạng đầu vào (input validation) và nguyên tắc quyền tối thiểu (least privilege) cho tài khoản DB.'
      ]
    ),
    (
      'be-intern-10',
      'backend',
      'intern',
      'Xử lý lỗi & Bảo mật API',
      'Tại sao không nên trả trực tiếp stack trace hay thông báo lỗi thô của database về cho client? Bạn sẽ thiết kế chuẩn hóa phản hồi lỗi và logging ở backend như thế nào?',
      ARRAY[
        'Stack trace và lỗi DB thô có thể làm lộ cấu trúc bảng, tên cột, phiên bản thư viện hoặc đường dẫn máy chủ cho kẻ tấn công.',
        'Phản hồi cho client nên dùng định dạng lỗi thống nhất gồm mã lỗi (code), thông điệp thân thiện và HTTP status code phù hợp.',
        'Ghi log chi tiết lỗi (kèm requestId/correlationId, ngữ cảnh, stack trace) ở phía server để debug nhưng tuyệt đối không log mật khẩu, token hay API key.'
      ]
    )
),
upserted_questions AS (
  INSERT INTO public.questions (slug, role, level, topic, prompt_text, is_active)
  SELECT slug, role, level, topic, prompt_text, true
  FROM seed_data
  ON CONFLICT (slug) DO UPDATE SET
    role = EXCLUDED.role,
    level = EXCLUDED.level,
    topic = EXCLUDED.topic,
    prompt_text = EXCLUDED.prompt_text,
    is_active = true
  RETURNING id, slug
)
INSERT INTO public.question_key_points (question_id, key_points, updated_at)
SELECT uq.id, sd.key_points, now()
FROM upserted_questions uq
JOIN seed_data sd ON sd.slug = uq.slug
ON CONFLICT (question_id) DO UPDATE SET
  key_points = EXCLUDED.key_points,
  updated_at = now();
