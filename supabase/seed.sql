-- SPEC-13 Question Bank Seed: 120 câu (frontend/backend/fullstack × intern/fresher × 20 câu/bộ)
-- kèm key_points server-only (bảng question_key_points, không cấp quyền cho anon/authenticated).
-- Idempotent via ON CONFLICT (slug) DO UPDATE — chạy lại nhiều lần không tạo trùng.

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
    ),

    -- ===================== BACKEND · FRESHER =====================
    (
      'be-fresher-01', 'backend', 'fresher', 'HTTP/REST API & Authentication/Authorization',
      'Idempotency trong REST API là gì? Bạn thiết kế endpoint thanh toán như thế nào để client retry khi mạng chập chờn mà không bị trừ tiền hai lần?',
      ARRAY[
        'Idempotent nghĩa là gọi lặp lại cùng một request nhiều lần cho cùng kết quả trạng thái như gọi một lần (GET, PUT, DELETE theo ngữ nghĩa HTTP).',
        'POST thanh toán vốn không idempotent nên cần Idempotency-Key do client sinh và gửi kèm mỗi request.',
        'Server lưu key cùng kết quả xử lý (bảng/unique constraint hoặc cache có TTL); request trùng key trả lại kết quả cũ thay vì xử lý lại.',
        'Cần xử lý trường hợp hai request trùng key đến đồng thời bằng khóa (lock) hoặc ràng buộc unique trong DB.'
      ]
    ),
    (
      'be-fresher-02', 'backend', 'fresher', 'HTTP/REST API & Authentication/Authorization',
      'So sánh xác thực bằng session-cookie phía server và JWT stateless. Khi dùng JWT, bạn xử lý thu hồi token (logout, đổi mật khẩu) và refresh token ra sao?',
      ARRAY[
        'Session lưu trạng thái ở server (memory/Redis/DB), cookie chỉ chứa session id nên thu hồi dễ bằng cách xóa session.',
        'JWT stateless tự chứa claim và chữ ký nên server không cần tra cứu, dễ scale nhưng khó thu hồi trước hạn exp.',
        'Giải pháp: access token sống ngắn + refresh token sống dài lưu HttpOnly cookie, có rotation và lưu/blacklist ở server để thu hồi.',
        'Đổi mật khẩu hoặc logout toàn bộ thiết bị có thể dùng token version/jti hoặc thời điểm cấp tối thiểu để vô hiệu token cũ.'
      ]
    ),
    (
      'be-fresher-03', 'backend', 'fresher', 'HTTP/REST API & Authentication/Authorization',
      'Bạn thiết kế phân trang cho API danh sách hàng triệu bản ghi như thế nào? So sánh offset pagination và cursor (keyset) pagination.',
      ARRAY[
        'Offset/limit đơn giản, cho phép nhảy trang nhưng chậm dần với offset lớn vì DB vẫn phải quét bỏ qua các dòng phía trước.',
        'Offset dễ bị trùng hoặc sót bản ghi khi dữ liệu được thêm/xóa giữa các lần gọi.',
        'Cursor/keyset dùng điều kiện WHERE theo cột có thứ tự và index (vd created_at, id) cho hiệu năng ổn định và kết quả nhất quán.',
        'Cursor nên mã hóa (opaque) trả về trong response kèm giới hạn page size tối đa; nhược điểm là khó nhảy tới trang bất kỳ.'
      ]
    ),
    (
      'be-fresher-04', 'backend', 'fresher', 'Cơ sở dữ liệu (SQL, Indexing, Transaction)',
      'Hãy giải thích các mức cô lập transaction (Read Committed, Repeatable Read, Serializable) và các hiện tượng dirty read, non-repeatable read, phantom read.',
      ARRAY[
        'Dirty read là đọc dữ liệu chưa commit của transaction khác; non-repeatable read là đọc cùng dòng hai lần ra giá trị khác; phantom read là truy vấn lặp lại xuất hiện thêm/bớt dòng.',
        'Read Committed (mặc định PostgreSQL) chặn dirty read nhưng vẫn có non-repeatable read và phantom.',
        'Repeatable Read giữ snapshot cố định trong transaction; Serializable đảm bảo kết quả như chạy tuần tự nhưng có thể phát sinh lỗi serialization phải retry.',
        'Mức cô lập càng cao càng an toàn dữ liệu nhưng giảm khả năng đồng thời; cần chọn theo nghiệp vụ.'
      ]
    ),
    (
      'be-fresher-05', 'backend', 'fresher', 'Cơ sở dữ liệu (SQL, Indexing, Transaction)',
      'N+1 query problem là gì? Làm thế nào để phát hiện và khắc phục nó khi dùng ORM trong dự án thực tế?',
      ARRAY[
        'N+1 xảy ra khi truy vấn 1 lần lấy danh sách rồi lặp N lần truy vấn riêng cho dữ liệu liên quan của từng phần tử.',
        'Hậu quả là số round-trip tới DB tăng tuyến tính, gây chậm và tải cao khi dữ liệu lớn.',
        'Phát hiện qua log SQL, công cụ APM/profiler hoặc đếm số query trong test.',
        'Khắc phục bằng eager loading/JOIN, truy vấn gom IN (batch loading, DataLoader) hoặc chọn đúng cột cần thiết.'
      ]
    ),
    (
      'be-fresher-06', 'backend', 'fresher', 'Cơ sở dữ liệu (SQL, Indexing, Transaction)',
      'Composite index (index nhiều cột) hoạt động thế nào? Thứ tự cột ảnh hưởng ra sao và làm sao biết truy vấn có dùng index hay không?',
      ARRAY[
        'Composite index sắp xếp theo cột thứ nhất rồi đến cột tiếp theo, nên tuân theo quy tắc leftmost prefix.',
        'Nên đặt cột lọc bằng (=) có độ chọn lọc cao trước, cột range hoặc ORDER BY phía sau.',
        'Truy vấn chỉ lọc theo cột thứ hai thường không tận dụng được index đó.',
        'Dùng EXPLAIN / EXPLAIN ANALYZE để xem Index Scan hay Seq Scan và chi phí thực tế.'
      ]
    ),
    (
      'be-fresher-07', 'backend', 'fresher', 'Kiến trúc & Bất đồng bộ cơ bản',
      'Khi dùng message queue để xử lý nền, bạn đảm bảo không mất job và không xử lý trùng như thế nào? Giải thích at-least-once delivery và dead-letter queue.',
      ARRAY[
        'Hầu hết hệ thống queue đảm bảo at-least-once: message có thể được giao lại nếu consumer chưa ack.',
        'Consumer cần idempotent (kiểm tra job đã xử lý bằng id/khóa unique) để xử lý trùng không gây sai dữ liệu.',
        'Chỉ ack sau khi xử lý thành công; lỗi tạm thời thì retry có backoff.',
        'Message lỗi quá số lần retry được chuyển sang dead-letter queue để điều tra thay vì chặn hàng đợi.'
      ]
    ),
    (
      'be-fresher-08', 'backend', 'fresher', 'Kiến trúc & Bất đồng bộ cơ bản',
      'Rate limiting cho API dùng để làm gì? Hãy mô tả một thuật toán (token bucket hoặc sliding window) và cách triển khai khi backend chạy nhiều instance.',
      ARRAY[
        'Rate limiting bảo vệ hệ thống khỏi lạm dụng, brute force và quá tải, đảm bảo công bằng giữa người dùng.',
        'Token bucket: bucket nạp token theo tốc độ cố định, mỗi request tiêu 1 token, hết token thì từ chối; cho phép burst ngắn.',
        'Sliding window đếm request trong cửa sổ thời gian trượt để tránh dồn request ở biên cửa sổ cố định.',
        'Nhiều instance cần bộ đếm chung (vd Redis với thao tác atomic) và trả 429 kèm header Retry-After.'
      ]
    ),
    (
      'be-fresher-09', 'backend', 'fresher', 'Xử lý lỗi & Bảo mật API',
      'Khi backend gọi một dịch vụ bên ngoài chậm hoặc hay lỗi, bạn thiết kế timeout, retry và circuit breaker như thế nào để tránh lỗi dây chuyền?',
      ARRAY[
        'Luôn đặt timeout cho mọi lời gọi ra ngoài để không giữ tài nguyên vô hạn.',
        'Chỉ retry lỗi tạm thời (timeout, 429, 503) với exponential backoff và jitter, giới hạn số lần.',
        'Circuit breaker chuyển sang trạng thái mở khi tỷ lệ lỗi cao để fail fast, sau đó half-open thử lại dần.',
        'Có fallback hoặc thông báo lỗi thân thiện và giám sát/log để phát hiện sự cố.'
      ]
    ),
    (
      'be-fresher-10', 'backend', 'fresher', 'Xử lý lỗi & Bảo mật API',
      'IDOR (Insecure Direct Object Reference) là gì? Hãy nêu ví dụ trong một API CRUD và cách phòng tránh ở tầng backend lẫn database.',
      ARRAY[
        'IDOR là lỗi kiểm soát truy cập khi API cho phép truy cập tài nguyên chỉ bằng id mà không kiểm tra quyền sở hữu.',
        'Ví dụ GET /orders/123 trả đơn của người khác khi đổi id trên URL.',
        'Phòng tránh: luôn kiểm tra authorization theo user hiện tại ở server (lọc theo owner_id), không tin dữ liệu từ client.',
        'Có thể bổ sung Row Level Security ở DB, dùng id khó đoán (UUID) như lớp phụ và trả 404 thay vì 403 để không lộ sự tồn tại.'
      ]
    ),

    -- ===================== FRONTEND · INTERN =====================
    (
      'fe-intern-01', 'frontend', 'intern', 'HTML/CSS & Responsive',
      'Semantic HTML là gì? Vì sao nên dùng các thẻ như header, nav, main, article, button thay vì chỉ dùng div và span?',
      ARRAY[
        'Semantic HTML dùng thẻ mang ý nghĩa nội dung thay vì chỉ trình bày.',
        'Giúp trình đọc màn hình và công nghệ hỗ trợ hiểu cấu trúc trang (accessibility).',
        'Tốt cho SEO vì công cụ tìm kiếm hiểu được vai trò của từng phần nội dung.',
        'Thẻ như button có sẵn hành vi bàn phím/focus, dùng div thay thế phải tự bổ sung role và xử lý sự kiện.'
      ]
    ),
    (
      'fe-intern-02', 'frontend', 'intern', 'HTML/CSS & Responsive',
      'Hãy giải thích CSS Box Model và sự khác nhau giữa box-sizing: content-box và border-box.',
      ARRAY[
        'Box model gồm content, padding, border và margin từ trong ra ngoài.',
        'content-box (mặc định): width/height chỉ tính phần content, padding và border cộng thêm vào kích thước thực.',
        'border-box: width/height đã bao gồm padding và border nên dễ tính bố cục hơn.',
        'Margin nằm ngoài kích thước phần tử và có thể xảy ra margin collapse theo chiều dọc.'
      ]
    ),
    (
      'fe-intern-03', 'frontend', 'intern', 'HTML/CSS & Responsive',
      'Bạn làm một trang web responsive như thế nào? Giải thích media query, mobile-first và khi nào dùng Flexbox, khi nào dùng Grid.',
      ARRAY[
        'Responsive là giao diện tự thích ứng với nhiều kích thước màn hình; cần thẻ meta viewport.',
        'Media query áp dụng style theo điều kiện như min-width/max-width; mobile-first viết style cho màn nhỏ trước rồi mở rộng bằng min-width.',
        'Flexbox phù hợp bố cục một chiều (hàng hoặc cột), Grid phù hợp bố cục hai chiều hàng và cột.',
        'Dùng đơn vị tương đối (%, rem, vw) và ảnh co giãn (max-width: 100%).'
      ]
    ),
    (
      'fe-intern-04', 'frontend', 'intern', 'JavaScript/TypeScript cốt lõi',
      'Phân biệt var, let và const trong JavaScript. Hoisting và temporal dead zone là gì?',
      ARRAY[
        'var có phạm vi function và có thể khai báo lại; let/const có phạm vi block.',
        'const không cho gán lại biến nhưng object/array bên trong vẫn có thể thay đổi nội dung.',
        'Hoisting: khai báo được đưa lên đầu phạm vi; var được khởi tạo undefined nên dùng trước khai báo không lỗi.',
        'let/const cũng hoisting nhưng nằm trong temporal dead zone đến dòng khai báo, truy cập sớm sẽ ném ReferenceError.'
      ]
    ),
    (
      'fe-intern-05', 'frontend', 'intern', 'JavaScript/TypeScript cốt lõi',
      'Event loop trong JavaScript hoạt động như thế nào? Giải thích call stack, macrotask (setTimeout) và microtask (Promise).',
      ARRAY[
        'JavaScript chạy đơn luồng với call stack thực thi đồng bộ từng hàm.',
        'Tác vụ bất đồng bộ do môi trường (trình duyệt/Node) xử lý, khi xong đưa callback vào hàng đợi.',
        'Sau khi call stack rỗng, toàn bộ microtask (Promise.then, queueMicrotask) được chạy trước macrotask kế tiếp (setTimeout, sự kiện).',
        'Ví dụ setTimeout 0 vẫn chạy sau Promise.then đã resolve.'
      ]
    ),
    (
      'fe-intern-06', 'frontend', 'intern', 'JavaScript/TypeScript cốt lõi',
      'So sánh == và === trong JavaScript. TypeScript giúp gì cho việc phát hiện lỗi so với JavaScript thuần?',
      ARRAY[
        '== so sánh sau khi ép kiểu ngầm (type coercion) nên dễ cho kết quả bất ngờ như 0 == chuỗi rỗng là true.',
        '=== so sánh cả kiểu và giá trị, nên dùng mặc định.',
        'TypeScript thêm kiểm tra kiểu tĩnh lúc biên dịch, phát hiện sai kiểu, thiếu thuộc tính, gọi sai tham số trước khi chạy.',
        'TypeScript hỗ trợ interface/type, gợi ý code và refactor an toàn, nhưng kiểu bị xóa khi chạy nên vẫn cần validate dữ liệu ngoài.'
      ]
    ),
    (
      'fe-intern-07', 'frontend', 'intern', 'React (State, Lifecycle, Hooks)',
      'Phân biệt props và state trong React. Tại sao không nên sửa trực tiếp state mà phải dùng hàm setState?',
      ARRAY[
        'Props là dữ liệu truyền từ component cha xuống, component con chỉ đọc.',
        'State là dữ liệu nội bộ component tự quản lý và có thể thay đổi theo thời gian.',
        'Sửa trực tiếp state không kích hoạt re-render và phá vỡ so sánh tham chiếu.',
        'Phải dùng setState/hàm set của useState với giá trị mới (immutable) để React lên lịch render lại.'
      ]
    ),
    (
      'fe-intern-08', 'frontend', 'intern', 'React (State, Lifecycle, Hooks)',
      'useEffect dùng để làm gì? Giải thích vai trò của dependency array và hàm cleanup, kèm ví dụ gọi API khi component được mount.',
      ARRAY[
        'useEffect chạy side effect sau khi render như gọi API, đăng ký sự kiện, timer.',
        'Dependency array quyết định khi nào effect chạy lại: mảng rỗng chỉ chạy sau lần mount đầu, có giá trị thì chạy khi giá trị đổi.',
        'Hàm cleanup chạy trước lần effect kế tiếp và khi unmount để hủy đăng ký, clear timer, tránh memory leak.',
        'Khi gọi API cần xử lý loading/error và tránh setState sau khi unmount (cờ hủy hoặc AbortController).'
      ]
    ),
    (
      'fe-intern-09', 'frontend', 'intern', 'React (State, Lifecycle, Hooks)',
      'Vì sao khi render danh sách trong React cần thuộc tính key? Dùng index của mảng làm key có vấn đề gì?',
      ARRAY[
        'key giúp React nhận diện phần tử nào thêm, xóa hay đổi vị trí khi so sánh (reconciliation).',
        'key cần ổn định và duy nhất giữa các phần tử anh em, thường là id từ dữ liệu.',
        'Dùng index khi danh sách bị sắp xếp lại, thêm hoặc xóa có thể làm sai state của item và render thừa.',
        'Index chỉ chấp nhận được khi danh sách tĩnh, không đổi thứ tự.'
      ]
    ),
    (
      'fe-intern-10', 'frontend', 'intern', 'Hiệu năng & Bảo mật web cơ bản',
      'XSS (Cross-Site Scripting) là gì? Lập trình viên frontend cần làm gì để giảm nguy cơ XSS?',
      ARRAY[
        'XSS là khi kẻ tấn công chèn script độc vào trang và script chạy trên trình duyệt nạn nhân.',
        'Hậu quả: đánh cắp cookie/token, thực hiện hành động thay người dùng.',
        'Không chèn HTML chưa làm sạch (innerHTML, dangerouslySetInnerHTML); React mặc định escape nội dung text.',
        'Sanitize HTML bắt buộc hiển thị, dùng Content Security Policy và lưu token nhạy cảm trong HttpOnly cookie.'
      ]
    ),

    -- ===================== FRONTEND · FRESHER =====================
    (
      'fe-fresher-01', 'frontend', 'fresher', 'HTML/CSS & Responsive',
      'Trình duyệt render một trang web như thế nào (critical rendering path)? Reflow và repaint khác nhau ra sao và làm sao giảm chúng?',
      ARRAY[
        'Trình duyệt parse HTML thành DOM, CSS thành CSSOM, kết hợp thành render tree rồi layout và paint.',
        'Reflow (layout) tính lại kích thước, vị trí khi hình học thay đổi; repaint vẽ lại khi chỉ đổi màu sắc/hiển thị.',
        'Reflow tốn kém hơn và có thể lan ra nhiều phần tử.',
        'Giảm bằng cách gom thay đổi DOM, tránh đọc/ghi layout xen kẽ (layout thrashing), dùng transform/opacity cho animation.'
      ]
    ),
    (
      'fe-fresher-02', 'frontend', 'fresher', 'HTML/CSS & Responsive',
      'Bạn đảm bảo accessibility (a11y) cho một form đăng ký như thế nào? Nêu các điểm cần kiểm tra cụ thể.',
      ARRAY[
        'Mỗi input có label liên kết (for/id) và thông báo lỗi gắn với input qua aria-describedby.',
        'Điều hướng được hoàn toàn bằng bàn phím, thứ tự focus hợp lý và focus hiển thị rõ.',
        'Độ tương phản màu đủ chuẩn WCAG, không chỉ dùng màu để truyền tải trạng thái lỗi.',
        'Dùng thẻ ngữ nghĩa, aria-live cho thông báo động và kiểm thử bằng screen reader hoặc công cụ như Lighthouse/axe.'
      ]
    ),
    (
      'fe-fresher-03', 'frontend', 'fresher', 'JavaScript/TypeScript cốt lõi',
      'Closure trong JavaScript là gì? Hãy nêu một ứng dụng thực tế và một lỗi có thể gặp do closure (ví dụ stale closure trong React).',
      ARRAY[
        'Closure là hàm ghi nhớ và truy cập được biến trong phạm vi nơi nó được tạo, kể cả khi phạm vi đó đã kết thúc.',
        'Ứng dụng: đóng gói dữ liệu private, function factory, debounce/throttle, memoize.',
        'Stale closure: callback hoặc effect giữ giá trị state cũ do được tạo ở lần render trước.',
        'Khắc phục bằng dependency array đúng, functional update setState(prev => ...) hoặc useRef.'
      ]
    ),
    (
      'fe-fresher-04', 'frontend', 'fresher', 'JavaScript/TypeScript cốt lõi',
      'Khi gọi nhiều API song song ở frontend, bạn xử lý lỗi và hủy request như thế nào? So sánh Promise.all, Promise.allSettled và dùng AbortController.',
      ARRAY[
        'Promise.all reject ngay khi một promise lỗi, phù hợp khi cần tất cả kết quả.',
        'Promise.allSettled chờ tất cả và trả trạng thái từng promise, phù hợp hiển thị kết quả một phần.',
        'AbortController hủy fetch khi người dùng rời trang hoặc gửi request mới, tránh race condition và setState thừa.',
        'Cần xử lý try/catch với async/await, hiển thị lỗi thân thiện và có thể retry.'
      ]
    ),
    (
      'fe-fresher-05', 'frontend', 'fresher', 'JavaScript/TypeScript cốt lõi',
      'Trong TypeScript, generics và union type giúp gì? Hãy cho ví dụ type an toàn cho kết quả gọi API có thể thành công hoặc lỗi.',
      ARRAY[
        'Generics cho phép viết hàm/kiểu tái sử dụng với nhiều kiểu dữ liệu mà vẫn giữ thông tin kiểu.',
        'Union type mô tả giá trị thuộc một trong nhiều kiểu.',
        'Discriminated union dùng trường chung (vd status) để TypeScript thu hẹp kiểu (narrowing) trong từng nhánh.',
        'Ví dụ ApiResult<T> là { ok: true; data: T } hoặc { ok: false; error: string }, buộc xử lý cả hai trường hợp.'
      ]
    ),
    (
      'fe-fresher-06', 'frontend', 'fresher', 'React (State, Lifecycle, Hooks)',
      'Khi nào component React bị re-render? Hãy giải thích cách dùng React.memo, useMemo và useCallback và khi nào việc dùng chúng là thừa.',
      ARRAY[
        'Component re-render khi state của nó đổi, khi cha re-render hoặc context nó dùng thay đổi.',
        'React.memo bỏ qua render khi props không đổi theo so sánh nông.',
        'useMemo ghi nhớ giá trị tính toán nặng, useCallback ghi nhớ tham chiếu hàm truyền xuống con đã memo.',
        'Dùng tràn lan là thừa vì tốn chi phí so sánh và làm code khó đọc; nên đo bằng React Profiler trước khi tối ưu.'
      ]
    ),
    (
      'fe-fresher-07', 'frontend', 'fresher', 'React (State, Lifecycle, Hooks)',
      'Bạn quản lý state toàn cục trong ứng dụng React như thế nào? So sánh Context API với một thư viện quản lý state hoặc thư viện cache dữ liệu server.',
      ARRAY[
        'Phân biệt UI state cục bộ, state toàn cục của client và server state (dữ liệu lấy từ API).',
        'Context phù hợp dữ liệu ít thay đổi (theme, user đăng nhập); giá trị đổi làm mọi consumer re-render.',
        'Thư viện như Redux/Zustand cho phép subscribe theo selector, có devtools và cấu trúc rõ ràng khi app lớn.',
        'Server state nên dùng thư viện cache (React Query/SWR) để xử lý cache, refetch, loading/error thay vì tự lưu.'
      ]
    ),
    (
      'fe-fresher-08', 'frontend', 'fresher', 'React (State, Lifecycle, Hooks)',
      'Phân biệt controlled component và uncontrolled component khi làm form trong React. Bạn xử lý validate form phức tạp ra sao?',
      ARRAY[
        'Controlled: giá trị input do state React quản lý qua value và onChange.',
        'Uncontrolled: DOM tự giữ giá trị, đọc qua ref khi cần (vd submit).',
        'Controlled dễ validate tức thời nhưng có thể re-render nhiều với form lớn.',
        'Form phức tạp có thể dùng thư viện (React Hook Form) kết hợp schema validation (zod/yup) và luôn validate lại ở server.'
      ]
    ),
    (
      'fe-fresher-09', 'frontend', 'fresher', 'Hiệu năng & Bảo mật web cơ bản',
      'Trang web tải chậm, bạn sẽ đo đạc và tối ưu như thế nào? Hãy nêu các chỉ số Core Web Vitals và kỹ thuật tối ưu tương ứng.',
      ARRAY[
        'Đo bằng Lighthouse, DevTools Performance/Network và dữ liệu thực tế người dùng.',
        'Core Web Vitals: LCP (tải nội dung chính), INP (độ phản hồi tương tác), CLS (độ ổn định bố cục).',
        'Kỹ thuật: code splitting/lazy load, nén và tối ưu ảnh (định dạng hiện đại, kích thước đúng), cache tài nguyên tĩnh, CDN.',
        'Giảm CLS bằng khai báo kích thước ảnh/khung trước; giảm INP bằng chia nhỏ tác vụ JavaScript dài.'
      ]
    ),
    (
      'fe-fresher-10', 'frontend', 'fresher', 'Hiệu năng & Bảo mật web cơ bản',
      'CORS là gì và tại sao trình duyệt chặn request? So sánh lưu token đăng nhập trong localStorage và HttpOnly cookie về bảo mật (XSS, CSRF).',
      ARRAY[
        'CORS là cơ chế trình duyệt kiểm soát request khác origin dựa trên header server trả về (Access-Control-Allow-Origin, preflight OPTIONS).',
        'Chặn xảy ra ở trình duyệt để bảo vệ người dùng; cấu hình phải làm ở server, không tắt ở client.',
        'localStorage dễ dùng nhưng JavaScript đọc được nên bị lộ khi có XSS.',
        'HttpOnly cookie không đọc được bằng JS nhưng tự gửi kèm nên cần chống CSRF (SameSite, CSRF token).'
      ]
    ),

    -- ===================== FULLSTACK · INTERN =====================
    (
      'fs-intern-01', 'fullstack', 'intern', 'Luồng dữ liệu FE–BE & REST/Auth',
      'Hãy mô tả điều gì xảy ra từ lúc người dùng bấm nút Đăng nhập trên giao diện cho đến khi nhận được trang dashboard.',
      ARRAY[
        'Frontend validate form rồi gửi request (thường POST qua HTTPS) chứa thông tin đăng nhập tới API.',
        'Backend kiểm tra dữ liệu, so khớp mật khẩu đã băm (bcrypt/argon2) trong DB.',
        'Thành công thì tạo session hoặc token (JWT) trả về; frontend lưu an toàn và chuyển hướng.',
        'Các request sau gửi kèm token/cookie để backend xác thực và trả dữ liệu dashboard; thất bại trả 401 và thông báo.'
      ]
    ),
    (
      'fs-intern-02', 'fullstack', 'intern', 'Luồng dữ liệu FE–BE & REST/Auth',
      'JSON là gì và vì sao thường dùng để trao đổi dữ liệu giữa frontend và backend? Header Content-Type có vai trò gì?',
      ARRAY[
        'JSON là định dạng dữ liệu văn bản dạng cặp key-value, mảng, gọn và dễ đọc.',
        'Được JavaScript hỗ trợ sẵn (JSON.parse/stringify) và hầu hết ngôn ngữ backend đều có thư viện.',
        'Content-Type: application/json cho server/client biết cách phân tích body.',
        'Cần validate dữ liệu JSON nhận được ở server vì client có thể gửi dữ liệu sai.'
      ]
    ),
    (
      'fs-intern-03', 'fullstack', 'intern', 'Luồng dữ liệu FE–BE & REST/Auth',
      'Vì sao phải validate dữ liệu ở cả frontend và backend? Nếu chỉ validate ở một phía thì có rủi ro gì?',
      ARRAY[
        'Validate ở frontend giúp phản hồi nhanh và trải nghiệm tốt hơn cho người dùng.',
        'Frontend có thể bị bỏ qua (gọi API trực tiếp, sửa request) nên không đáng tin về bảo mật.',
        'Backend bắt buộc validate để bảo vệ dữ liệu, chặn tấn công và giữ toàn vẹn.',
        'Có thể chia sẻ schema validation dùng chung để hai phía nhất quán.'
      ]
    ),
    (
      'fs-intern-04', 'fullstack', 'intern', 'Cơ sở dữ liệu & tích hợp API',
      'Bạn thiết kế bảng cơ sở dữ liệu cho chức năng blog có người dùng, bài viết và bình luận như thế nào? Giải thích khóa chính và khóa ngoại.',
      ARRAY[
        'Bảng users, posts, comments; mỗi bảng có khóa chính (id) định danh duy nhất từng dòng.',
        'posts.user_id tham chiếu users.id, comments.post_id tham chiếu posts.id và comments.user_id tham chiếu users.id.',
        'Khóa ngoại đảm bảo toàn vẹn tham chiếu, có thể định nghĩa ON DELETE CASCADE hoặc RESTRICT.',
        'Đây là quan hệ một-nhiều; nên đặt index cho cột khóa ngoại hay truy vấn.'
      ]
    ),
    (
      'fs-intern-05', 'fullstack', 'intern', 'Cơ sở dữ liệu & tích hợp API',
      'Khi frontend cần hiển thị danh sách sản phẩm lấy từ API, bạn xử lý các trạng thái loading, rỗng và lỗi như thế nào ở cả hai phía?',
      ARRAY[
        'Backend trả dữ liệu có cấu trúc rõ ràng, mã trạng thái đúng (200 với mảng rỗng khi không có dữ liệu, 5xx khi lỗi).',
        'Frontend hiển thị skeleton/spinner khi đang tải.',
        'Danh sách rỗng hiển thị empty state hướng dẫn thay vì màn hình trắng.',
        'Khi lỗi hiển thị thông báo thân thiện kèm nút thử lại, không lộ thông tin lỗi kỹ thuật.'
      ]
    ),
    (
      'fs-intern-06', 'fullstack', 'intern', 'Cơ sở dữ liệu & tích hợp API',
      'ORM là gì? Nêu ưu điểm và nhược điểm khi dùng ORM so với viết SQL trực tiếp.',
      ARRAY[
        'ORM ánh xạ bảng trong DB thành đối tượng/lớp trong code.',
        'Ưu điểm: viết nhanh, an toàn hơn trước SQL injection nhờ bind tham số, hỗ trợ migration, đổi DB dễ hơn.',
        'Nhược điểm: truy vấn phức tạp khó tối ưu, dễ sinh N+1 query, che giấu SQL thực thi.',
        'Thực tế có thể kết hợp ORM cho CRUD và SQL thô cho truy vấn báo cáo phức tạp.'
      ]
    ),
    (
      'fs-intern-07', 'fullstack', 'intern', 'State & Caching cơ bản',
      'Phân biệt cookie, localStorage và sessionStorage trên trình duyệt. Nên lưu những loại dữ liệu nào ở mỗi nơi?',
      ARRAY[
        'Cookie nhỏ (khoảng 4KB), tự gửi kèm request tới server, có thể đặt HttpOnly, Secure, SameSite và thời hạn.',
        'localStorage lưu lâu dài theo origin, khoảng vài MB, chỉ JavaScript truy cập.',
        'sessionStorage tương tự nhưng mất khi đóng tab.',
        'Không lưu dữ liệu nhạy cảm ở localStorage/sessionStorage; dữ liệu nghiệp vụ quan trọng phải lưu ở database.'
      ]
    ),
    (
      'fs-intern-08', 'fullstack', 'intern', 'State & Caching cơ bản',
      'HTTP caching hoạt động như thế nào? Giải thích header Cache-Control và ETag.',
      ARRAY[
        'Cache giúp trình duyệt/CDN dùng lại phản hồi cũ để giảm thời gian tải và tải server.',
        'Cache-Control điều khiển chính sách như max-age, no-cache, no-store, public/private.',
        'ETag là định danh phiên bản tài nguyên; client gửi If-None-Match và server trả 304 Not Modified nếu chưa đổi.',
        'Tài nguyên tĩnh có hash trong tên file có thể cache rất lâu; dữ liệu cá nhân nên private hoặc no-store.'
      ]
    ),
    (
      'fs-intern-09', 'fullstack', 'intern', 'Debug & Deploy thực tế',
      'Khi chức năng gửi form báo lỗi trên giao diện, bạn debug theo các bước nào để xác định lỗi nằm ở frontend hay backend?',
      ARRAY[
        'Tái hiện lỗi và đọc thông báo/console trên DevTools.',
        'Kiểm tra tab Network: request có được gửi không, URL, payload, status code và response body.',
        'Nếu request sai hoặc không gửi thì lỗi frontend; nếu server trả 4xx/5xx thì kiểm tra log backend và DB.',
        'Thu hẹp phạm vi bằng cách gọi API trực tiếp (Postman/curl) và viết test tái hiện lỗi.'
      ]
    ),
    (
      'fs-intern-10', 'fullstack', 'intern', 'Debug & Deploy thực tế',
      'Biến môi trường (environment variables) là gì? Vì sao không được commit API key vào Git và quản lý cấu hình cho môi trường dev và production thế nào?',
      ARRAY[
        'Biến môi trường là cấu hình bên ngoài mã nguồn, đọc lúc chạy (process.env).',
        'Commit API key lên Git có thể bị lộ công khai và vẫn còn trong lịch sử commit dù xóa sau đó.',
        'Dùng file .env trong .gitignore, chỉ commit .env.example chứa tên biến.',
        'Mỗi môi trường (dev/staging/production) cấu hình biến riêng trên nền tảng deploy; biến public ở frontend không được chứa secret.'
      ]
    ),

    -- ===================== FULLSTACK · FRESHER =====================
    (
      'fs-fresher-01', 'fullstack', 'fresher', 'Luồng dữ liệu FE–BE & REST/Auth',
      'Bạn triển khai đăng nhập bằng Google (OAuth 2.0 / OpenID Connect) cho ứng dụng web như thế nào? Giải thích luồng Authorization Code và vai trò của PKCE, state.',
      ARRAY[
        'Người dùng được chuyển hướng tới Google để đăng nhập và đồng ý cấp quyền, Google trả authorization code về redirect URI đã đăng ký.',
        'Code được đổi lấy access token / ID token ở bước back-channel; ID token chứa thông tin danh tính cần xác minh chữ ký.',
        'PKCE (code_verifier/code_challenge) chống đánh cắp code với client công khai như SPA.',
        'Tham số state chống CSRF; redirect URI phải khớp chính xác và không lộ client secret ở frontend.'
      ]
    ),
    (
      'fs-fresher-02', 'fullstack', 'fresher', 'Luồng dữ liệu FE–BE & REST/Auth',
      'Bạn quản lý thay đổi hợp đồng API (thêm, sửa, xóa trường) giữa frontend và backend như thế nào để không làm hỏng client đang chạy?',
      ARRAY[
        'Ưu tiên thay đổi tương thích ngược: thêm trường tùy chọn thay vì đổi tên/xóa trường.',
        'Khi phá vỡ tương thích thì versioning API (/v2 hoặc header) và có lộ trình deprecate.',
        'Định nghĩa hợp đồng chung (OpenAPI, shared types/schema) để hai phía đồng bộ.',
        'Có contract test hoặc integration test và deploy backend trước khi frontend dùng trường mới.'
      ]
    ),
    (
      'fs-fresher-03', 'fullstack', 'fresher', 'Cơ sở dữ liệu & tích hợp API',
      'Migration cơ sở dữ liệu là gì? Bạn thực hiện thay đổi schema (ví dụ đổi tên cột) trên production mà không gây downtime như thế nào?',
      ARRAY[
        'Migration là file mô tả thay đổi schema có phiên bản, chạy tuần tự và được quản lý trong Git.',
        'Không sửa migration đã chạy; mọi thay đổi tạo migration mới và kiểm thử trên staging.',
        'Đổi tên cột không downtime theo kiểu expand-contract: thêm cột mới, ghi song song, backfill dữ liệu, chuyển code đọc cột mới, rồi mới xóa cột cũ.',
        'Cẩn thận với thao tác khóa bảng lâu trên bảng lớn và cần kế hoạch rollback/backup.'
      ]
    ),
    (
      'fs-fresher-04', 'fullstack', 'fresher', 'Cơ sở dữ liệu & tích hợp API',
      'Row Level Security (RLS) trong PostgreSQL/Supabase là gì? Khi frontend truy vấn trực tiếp database qua client SDK, bạn bảo vệ dữ liệu người dùng ra sao?',
      ARRAY[
        'RLS là chính sách ở tầng database lọc dòng được đọc/ghi theo người dùng hiện tại.',
        'Với Supabase, policy dùng auth.uid() để chỉ cho người dùng truy cập dòng của chính họ.',
        'Phải bật RLS cho mọi bảng public; bảng chỉ server được dùng thì không cấp quyền cho anon/authenticated.',
        'Khóa anon chỉ dùng ở frontend; khóa service_role vượt RLS nên chỉ dùng ở server và không bao giờ lộ ra client.'
      ]
    ),
    (
      'fs-fresher-05', 'fullstack', 'fresher', 'Cơ sở dữ liệu & tích hợp API',
      'Bạn tích hợp một API bên thứ ba có giới hạn tốc độ và đôi khi chậm vào hệ thống như thế nào để trải nghiệm người dùng vẫn ổn định?',
      ARRAY[
        'Gọi API bên thứ ba từ backend để giữ bí mật key và kiểm soát lỗi.',
        'Đặt timeout, retry có backoff cho lỗi tạm thời (429/503) và tôn trọng giới hạn tốc độ.',
        'Lưu cache kết quả hoặc đưa tác vụ chậm vào hàng đợi nền nếu không cần kết quả ngay.',
        'Lưu dữ liệu người dùng trước khi gọi để không mất dữ liệu, hiển thị trạng thái xử lý và cách thử lại ở UI.'
      ]
    ),
    (
      'fs-fresher-06', 'fullstack', 'fresher', 'State & Caching cơ bản',
      'Optimistic update là gì? Hãy mô tả cách triển khai khi người dùng bấm Thích một bài viết và cách xử lý khi server trả lỗi.',
      ARRAY[
        'Optimistic update cập nhật UI ngay như thể request đã thành công trước khi server phản hồi.',
        'Lưu trạng thái trước đó để có thể rollback.',
        'Khi server lỗi thì hoàn tác UI về trạng thái cũ và thông báo cho người dùng.',
        'Sau khi thành công đồng bộ lại với dữ liệu server; cần thiết kế API idempotent để tránh đếm trùng khi bấm nhiều lần.'
      ]
    ),
    (
      'fs-fresher-07', 'fullstack', 'fresher', 'State & Caching cơ bản',
      'Khi dùng Redis cache cho dữ liệu đọc nhiều, bạn xử lý cache invalidation khi dữ liệu thay đổi như thế nào để người dùng không thấy dữ liệu cũ quá lâu?',
      ARRAY[
        'Đặt TTL hợp lý làm lưới an toàn để dữ liệu cũ tự hết hạn.',
        'Xóa hoặc cập nhật key cache ngay sau khi ghi DB thành công (write-through hoặc invalidate-on-write).',
        'Thiết kế key cache rõ ràng theo thực thể/tham số để invalidate chính xác.',
        'Phòng cache stampede bằng lock hoặc stale-while-revalidate và chấp nhận mức độ nhất quán phù hợp nghiệp vụ.'
      ]
    ),
    (
      'fs-fresher-08', 'fullstack', 'fresher', 'Debug & Deploy thực tế',
      'Ứng dụng chạy tốt ở máy local nhưng lỗi sau khi deploy lên production. Bạn điều tra theo quy trình nào?',
      ARRAY[
        'Kiểm tra log build và log runtime của nền tảng deploy để xác định lỗi cụ thể.',
        'So sánh khác biệt môi trường: biến môi trường thiếu/sai, phiên bản Node/runtime, đường dẫn, CORS, URL callback.',
        'Tái hiện bằng bản build production ở local và kiểm tra Network/console trên bản deploy.',
        'Có thể rollback về bản ổn định trước, sau đó sửa và bổ sung test/kiểm tra để tránh lặp lại.'
      ]
    ),
    (
      'fs-fresher-09', 'fullstack', 'fresher', 'Debug & Deploy thực tế',
      'CI/CD là gì? Hãy mô tả một pipeline hợp lý cho dự án web gồm frontend và serverless API từ lúc mở Pull Request đến khi lên production.',
      ARRAY[
        'CI tự động build, lint, typecheck và chạy test mỗi khi push hoặc mở Pull Request.',
        'Mỗi Pull Request có môi trường preview để review trước khi merge.',
        'CD tự động deploy production khi merge vào nhánh chính, kèm migration DB có kiểm soát.',
        'Bí mật cấu hình trong secret của nền tảng, có giám sát sau deploy và khả năng rollback nhanh.'
      ]
    ),
    (
      'fs-fresher-10', 'fullstack', 'fresher', 'Debug & Deploy thực tế',
      'Serverless function (như Vercel Functions) khác gì server truyền thống chạy liên tục? Cold start và giới hạn thời gian chạy ảnh hưởng thế nào đến thiết kế API?',
      ARRAY[
        'Serverless chạy theo request, tự scale và tính phí theo sử dụng, không cần quản lý server.',
        'Cold start là độ trễ khi khởi tạo instance mới; giảm bằng bundle nhỏ, ít phụ thuộc nặng.',
        'Có giới hạn thời gian chạy (maxDuration) nên tác vụ dài phải đặt deadline, chia nhỏ hoặc chuyển sang xử lý nền.',
        'Function không giữ trạng thái giữa các request nên trạng thái phải lưu ở DB/cache; cần quản lý số kết nối DB.'
      ]
    ),
    -- Mở rộng ngân hàng (issue #28): +10 câu mỗi Vị trí–Mức độ, chủ đề fresher/intern thường gặp
    (
      'be-intern-11', 'backend', 'intern', 'Kiến trúc & Bất đồng bộ cơ bản',
      'Lập trình hướng đối tượng (OOP) có 4 tính chất nào? Hãy giải thích từng tính chất và cho ví dụ áp dụng trong code backend của bạn.',
      ARRAY[
        'Đóng gói (encapsulation): gom dữ liệu và hành vi vào một lớp, che giấu trạng thái nội bộ qua private/getter/setter.',
        'Kế thừa (inheritance): lớp con tái sử dụng và mở rộng thuộc tính, phương thức của lớp cha.',
        'Đa hình (polymorphism): cùng một interface/phương thức nhưng mỗi lớp cài đặt hành vi khác nhau (override, overload).',
        'Trừu tượng (abstraction): chỉ lộ ra những gì cần dùng qua abstract class/interface, ẩn chi tiết cài đặt.',
        'Nêu được ví dụ backend cụ thể như interface PaymentService có nhiều cài đặt (Momo, VNPay) hoặc lớp User che giấu mật khẩu đã băm.'
      ]
    ),
    (
      'be-intern-12', 'backend', 'intern', 'Xử lý lỗi & Bảo mật API',
      'Bạn xử lý exception (ngoại lệ) trong một API backend như thế nào? Khi nào nên bắt lỗi tại chỗ và khi nào nên để lỗi đi lên tầng trên?',
      ARRAY[
        'Dùng try/catch (hoặc cơ chế tương đương) để bắt lỗi có thể dự đoán, không nuốt lỗi im lặng.',
        'Chỉ bắt tại chỗ khi xử lý được (thử lại, giá trị mặc định, chuyển thành lỗi nghiệp vụ); còn lại để lỗi đi lên middleware xử lý lỗi tập trung.',
        'Phân biệt lỗi nghiệp vụ/validation (4xx) với lỗi hệ thống (5xx) và trả mã trạng thái tương ứng.',
        'Ghi log lỗi kèm ngữ cảnh (request id, stack trace) ở server nhưng không lộ chi tiết nội bộ cho client.'
      ]
    ),
    (
      'be-intern-13', 'backend', 'intern', 'Cơ sở dữ liệu (SQL, Indexing, Transaction)',
      'Chuẩn hóa cơ sở dữ liệu (normalization) là gì? Hãy giải thích ngắn 1NF, 2NF, 3NF và khi nào người ta chấp nhận phi chuẩn hóa.',
      ARRAY[
        'Chuẩn hóa là tổ chức bảng để giảm dư thừa dữ liệu và tránh dị thường khi thêm, sửa, xóa.',
        '1NF: mỗi cột chứa giá trị nguyên tố, không có nhóm lặp; 2NF: đạt 1NF và mọi cột không khóa phụ thuộc đầy đủ vào toàn bộ khóa chính.',
        '3NF: đạt 2NF và không có phụ thuộc bắc cầu giữa các cột không khóa.',
        'Phi chuẩn hóa (denormalization) được chấp nhận khi cần tối ưu đọc, giảm JOIN (báo cáo, cache số đếm) và đánh đổi bằng việc đồng bộ dữ liệu trùng.'
      ]
    ),
    (
      'be-intern-14', 'backend', 'intern', 'Cơ sở dữ liệu (SQL, Indexing, Transaction)',
      'Khóa chính (primary key) và khóa ngoại (foreign key) là gì? Ràng buộc ON DELETE CASCADE và ON DELETE RESTRICT khác nhau thế nào?',
      ARRAY[
        'Khóa chính định danh duy nhất mỗi dòng, không được NULL và không trùng.',
        'Khóa ngoại tham chiếu tới khóa chính của bảng khác để đảm bảo toàn vẹn tham chiếu.',
        'ON DELETE CASCADE: xóa dòng cha thì tự xóa các dòng con tham chiếu tới nó.',
        'ON DELETE RESTRICT: chặn xóa dòng cha khi còn dòng con tham chiếu, buộc xử lý dữ liệu con trước.',
        'Nêu ví dụ cụ thể như bảng orders tham chiếu users và lý do chọn CASCADE hay RESTRICT.'
      ]
    ),
    (
      'be-intern-15', 'backend', 'intern', 'Kiến trúc & Bất đồng bộ cơ bản',
      'Trong Node.js, callback, Promise và async/await khác nhau thế nào? Vì sao không nên chạy tác vụ tính toán nặng trên luồng chính của Node.js?',
      ARRAY[
        'Callback truyền hàm xử lý kết quả, dễ dẫn tới callback hell và xử lý lỗi rời rạc.',
        'Promise biểu diễn kết quả tương lai với then/catch, cho phép nối chuỗi và gom lỗi.',
        'async/await là cú pháp trên Promise giúp code bất đồng bộ đọc như tuần tự, bắt lỗi bằng try/catch.',
        'Node.js chạy JavaScript trên một luồng với event loop; tác vụ CPU nặng sẽ chặn event loop làm mọi request khác bị treo.',
        'Giải pháp cho tác vụ nặng: worker threads, tách sang job queue/service riêng hoặc chia nhỏ công việc.'
      ]
    ),
    (
      'be-intern-16', 'backend', 'intern', 'Kiến trúc & Bất đồng bộ cơ bản',
      'Mô hình MVC là gì? Trong một ứng dụng backend, bạn tổ chức code theo các tầng controller, service và repository như thế nào?',
      ARRAY[
        'MVC tách Model (dữ liệu, nghiệp vụ), View (hiển thị) và Controller (nhận request, điều phối).',
        'Controller chỉ nhận/validate input và trả response, không chứa logic nghiệp vụ phức tạp.',
        'Service chứa logic nghiệp vụ, có thể tái sử dụng và dễ unit test.',
        'Repository/DAO đóng gói truy cập database, giúp đổi nguồn dữ liệu hoặc mock khi test.',
        'Nêu được lợi ích: dễ bảo trì, dễ test, phân chia trách nhiệm rõ ràng.'
      ]
    ),
    (
      'be-intern-17', 'backend', 'intern', 'Xử lý lỗi & Bảo mật API',
      'Vì sao không được lưu mật khẩu người dùng dạng plain text? Băm mật khẩu (hashing) bằng bcrypt khác gì mã hóa (encryption)?',
      ARRAY[
        'Lưu plain text khiến toàn bộ mật khẩu bị lộ khi database rò rỉ, ảnh hưởng cả tài khoản ở dịch vụ khác do người dùng dùng lại mật khẩu.',
        'Hashing là hàm một chiều, không giải ngược được; encryption là hai chiều, giải mã được bằng khóa.',
        'bcrypt/argon2 có salt ngẫu nhiên cho mỗi mật khẩu để chống rainbow table và có cost factor làm chậm brute force.',
        'Không dùng MD5/SHA1 thuần cho mật khẩu vì quá nhanh, dễ bị dò.',
        'Khi đăng nhập, server băm mật khẩu nhập vào rồi so sánh với hash đã lưu (dùng hàm compare của thư viện).'
      ]
    ),
    (
      'be-intern-18', 'backend', 'intern', 'HTTP/REST API & Authentication/Authorization',
      'Path parameter, query parameter và request body khác nhau thế nào? Khi thiết kế API tìm kiếm sản phẩm có lọc và phân trang, bạn đặt dữ liệu ở đâu?',
      ARRAY[
        'Path parameter định danh tài nguyên cụ thể, ví dụ /products/:id.',
        'Query parameter dùng cho lọc, sắp xếp, phân trang, ví dụ /products?category=phone&page=2&limit=20.',
        'Request body chứa dữ liệu tạo/cập nhật (POST/PUT/PATCH), thường dạng JSON.',
        'API tìm kiếm dùng GET với query parameter để có thể cache và chia sẻ URL; validate và giới hạn giá trị limit ở server.'
      ]
    ),
    (
      'be-intern-19', 'backend', 'intern', 'Cơ sở dữ liệu (SQL, Indexing, Transaction)',
      'Bạn thường dùng Redis để làm gì trong backend? Vì sao Redis nhanh và cần lưu ý gì khi dùng Redis làm cache?',
      ARRAY[
        'Redis là kho key-value lưu trên RAM, dùng cho cache, session, rate limit, hàng đợi đơn giản, bảng xếp hạng.',
        'Nhanh vì dữ liệu nằm trong bộ nhớ và cấu trúc dữ liệu được tối ưu, truy cập độ trễ rất thấp.',
        'Cần đặt TTL hợp lý và chiến lược xóa/cập nhật cache khi dữ liệu gốc thay đổi để tránh dữ liệu cũ.',
        'Dữ liệu trong RAM có thể mất khi restart nếu không cấu hình persistence (RDB/AOF), nên không coi cache là nguồn dữ liệu chính.'
      ]
    ),
    (
      'be-intern-20', 'backend', 'intern', 'HTTP/REST API & Authentication/Authorization',
      'WebSocket khác gì HTTP request-response thông thường? Nếu làm chức năng chat thời gian thực, bạn chọn polling, long polling hay WebSocket và vì sao?',
      ARRAY[
        'HTTP truyền thống là client gửi request rồi server trả response, server không tự đẩy dữ liệu xuống.',
        'WebSocket mở kết nối hai chiều, lâu dài sau bước handshake nâng cấp từ HTTP, server có thể đẩy tin bất kỳ lúc nào.',
        'Polling gửi request định kỳ tốn tài nguyên; long polling giữ request tới khi có dữ liệu, giảm độ trễ nhưng vẫn tốn kết nối.',
        'Chat thời gian thực nên dùng WebSocket (hoặc thư viện như Socket.IO), cần xử lý xác thực khi kết nối và tự kết nối lại khi rớt mạng.'
      ]
    ),
    (
      'be-fresher-11', 'backend', 'fresher', 'Kiến trúc & Bất đồng bộ cơ bản',
      'Nguyên tắc SOLID là gì? Hãy chọn 2 nguyên tắc bạn áp dụng nhiều nhất và cho ví dụ code backend minh họa.',
      ARRAY[
        'S - Single Responsibility: mỗi lớp/mô-đun chỉ có một lý do để thay đổi.',
        'O - Open/Closed: mở để mở rộng, đóng để sửa đổi; thêm hành vi mới bằng cách thêm lớp thay vì sửa code cũ.',
        'L - Liskov Substitution: lớp con thay thế được lớp cha mà không làm sai hành vi.',
        'I - Interface Segregation và D - Dependency Inversion: interface nhỏ chuyên biệt; phụ thuộc vào abstraction và tiêm phụ thuộc (dependency injection).',
        'Ví dụ cụ thể như tách NotificationService theo interface để thêm kênh SMS/Email mà không sửa code gọi.'
      ]
    ),
    (
      'be-fresher-12', 'backend', 'fresher', 'Kiến trúc & Bất đồng bộ cơ bản',
      'Event loop của Node.js gồm những giai đoạn (phase) chính nào? process.nextTick, Promise và setImmediate được thực thi theo thứ tự ra sao?',
      ARRAY[
        'Event loop của Node.js (libuv) có các phase chính: timers, pending callbacks, poll, check, close callbacks.',
        'setTimeout/setInterval chạy ở phase timers; setImmediate chạy ở phase check, sau phase poll.',
        'process.nextTick queue và microtask của Promise được xử lý ngay sau khi tác vụ hiện tại kết thúc, trước khi sang phase tiếp theo; nextTick chạy trước Promise.',
        'Lạm dụng process.nextTick đệ quy có thể làm đói (starve) event loop.',
        'Tác vụ I/O được libuv/thread pool xử lý, callback trả về được đưa vào hàng đợi tương ứng.'
      ]
    ),
    (
      'be-fresher-13', 'backend', 'fresher', 'Cơ sở dữ liệu (SQL, Indexing, Transaction)',
      'Deadlock trong cơ sở dữ liệu xảy ra khi nào? Bạn phòng tránh và xử lý deadlock trong ứng dụng thực tế như thế nào?',
      ARRAY[
        'Deadlock xảy ra khi hai (hoặc nhiều) transaction giữ khóa mà transaction kia cần và chờ nhau vô hạn.',
        'Database phát hiện deadlock và hủy một transaction (victim), ứng dụng nhận lỗi và cần retry.',
        'Phòng tránh bằng cách khóa tài nguyên theo cùng một thứ tự, giữ transaction ngắn, tránh tương tác người dùng trong transaction.',
        'Dùng index phù hợp để giảm phạm vi khóa và cân nhắc SELECT ... FOR UPDATE đúng chỗ hoặc khóa lạc quan (version).'
      ]
    ),
    (
      'be-fresher-14', 'backend', 'fresher', 'Cơ sở dữ liệu (SQL, Indexing, Transaction)',
      'Khi nào bạn chọn cơ sở dữ liệu NoSQL (như MongoDB) thay vì SQL? Hãy so sánh về mô hình dữ liệu, tính nhất quán và khả năng mở rộng.',
      ARRAY[
        'SQL dùng schema cố định, quan hệ, JOIN mạnh và transaction ACID, phù hợp dữ liệu có quan hệ chặt như đơn hàng, thanh toán.',
        'NoSQL (document, key-value, column, graph) có schema linh hoạt, phù hợp dữ liệu bán cấu trúc, thay đổi nhanh.',
        'NoSQL thường dễ scale ngang (sharding) nhưng nhiều hệ chọn nhất quán cuối cùng (eventual consistency).',
        'Lựa chọn dựa trên mẫu truy vấn, yêu cầu nhất quán và quy mô; nhiều hệ thống dùng kết hợp cả hai.'
      ]
    ),
    (
      'be-fresher-15', 'backend', 'fresher', 'Kiến trúc & Bất đồng bộ cơ bản',
      'Định lý CAP nói gì? Khi thiết kế hệ thống phân tán, bạn hiểu đánh đổi giữa tính nhất quán và tính sẵn sàng như thế nào?',
      ARRAY[
        'CAP: hệ phân tán chỉ đảm bảo tối đa 2 trong 3 tính chất Consistency, Availability, Partition tolerance.',
        'Vì phân vùng mạng luôn có thể xảy ra, thực tế phải chọn giữa CP (nhất quán, có thể từ chối phục vụ) và AP (luôn phản hồi, dữ liệu có thể cũ).',
        'Ví dụ: hệ thanh toán ưu tiên nhất quán; mạng xã hội/đếm lượt thích có thể chấp nhận nhất quán cuối cùng.',
        'Nêu được khái niệm eventual consistency và cách bù trừ như retry, đối soát (reconciliation).'
      ]
    ),
    (
      'be-fresher-16', 'backend', 'fresher', 'Kiến trúc & Bất đồng bộ cơ bản',
      'Docker giải quyết vấn đề gì trong phát triển và triển khai backend? Image, container và Dockerfile khác nhau thế nào?',
      ARRAY[
        'Docker đóng gói ứng dụng cùng môi trường chạy giúp chạy giống nhau ở máy dev, CI và production.',
        'Image là bản đóng gói chỉ đọc gồm các layer; container là thực thể đang chạy tạo từ image.',
        'Dockerfile mô tả các bước build image (base image, copy code, cài dependency, lệnh chạy).',
        'Tối ưu image bằng multi-stage build, tận dụng cache layer, không đưa secret vào image.',
        'docker compose dùng để chạy nhiều service cùng lúc như API, database, Redis ở môi trường local.'
      ]
    ),
    (
      'be-fresher-17', 'backend', 'fresher', 'Kiến trúc & Bất đồng bộ cơ bản',
      'Kiến trúc monolith và microservices khác nhau thế nào? Với một startup mới có team nhỏ, bạn chọn kiến trúc nào và vì sao?',
      ARRAY[
        'Monolith triển khai toàn bộ ứng dụng như một khối, đơn giản để phát triển, test, deploy ban đầu.',
        'Microservices tách thành các dịch vụ nhỏ độc lập, scale và deploy riêng, mỗi service có dữ liệu riêng.',
        'Microservices tăng độ phức tạp vận hành: giao tiếp mạng, theo dõi phân tán, nhất quán dữ liệu, cần DevOps tốt.',
        'Team nhỏ thường nên bắt đầu với monolith có mô-đun rõ ràng (modular monolith) rồi tách dần khi có nhu cầu thật.'
      ]
    ),
    (
      'be-fresher-18', 'backend', 'fresher', 'Xử lý lỗi & Bảo mật API',
      'Bạn làm logging và monitoring cho backend production như thế nào để phát hiện và điều tra sự cố nhanh?',
      ARRAY[
        'Ghi log có cấu trúc (JSON) với mức độ (info, warn, error) và ngữ cảnh như request id, user id.',
        'Dùng correlation/request id xuyên suốt các service để lần theo một request.',
        'Theo dõi metric chính: tỉ lệ lỗi, độ trễ (p95/p99), throughput, tài nguyên; đặt cảnh báo (alert) theo ngưỡng.',
        'Không ghi dữ liệu nhạy cảm (mật khẩu, token, thông tin cá nhân) vào log.',
        'Tập trung log/metric vào công cụ như ELK, Grafana/Prometheus, Sentry để tìm kiếm và trực quan hóa.'
      ]
    ),
    (
      'be-fresher-19', 'backend', 'fresher', 'HTTP/REST API & Authentication/Authorization',
      'Bạn thiết kế chức năng upload file (ví dụ ảnh đại diện) cho API như thế nào để an toàn và không làm quá tải server?',
      ARRAY[
        'Giới hạn kích thước file và kiểm tra loại file bằng nội dung (magic bytes) chứ không chỉ dựa vào phần mở rộng.',
        'Lưu file ở object storage (S3, Cloud Storage) thay vì ổ đĩa server, đặt tên file ngẫu nhiên để tránh ghi đè và path traversal.',
        'Dùng presigned URL để client upload thẳng lên storage, giảm tải băng thông cho API.',
        'Xử lý nặng như resize, quét virus chạy bất đồng bộ qua job queue.',
        'Kiểm tra quyền truy cập file khi đọc và phục vụ qua CDN.'
      ]
    ),
    (
      'be-fresher-20', 'backend', 'fresher', 'Xử lý lỗi & Bảo mật API',
      'CSRF là gì và khác XSS thế nào? Backend cần làm gì để chống CSRF khi xác thực bằng cookie?',
      ARRAY[
        'CSRF lừa trình duyệt của người dùng đã đăng nhập gửi request ngoài ý muốn tới site đích, lợi dụng cookie tự động gửi kèm.',
        'XSS là chèn script độc vào trang để chạy trong trình duyệt nạn nhân; CSRF không cần chạy script trên site đích.',
        'Chống CSRF bằng cookie SameSite (Lax/Strict), CSRF token đồng bộ, kiểm tra header Origin/Referer.',
        'Không dùng GET cho thao tác thay đổi dữ liệu; API dùng token trong header Authorization ít bị CSRF hơn cookie.'
      ]
    ),
    (
      'fe-intern-11', 'frontend', 'intern', 'HTML/CSS & Responsive',
      'So sánh display: none, visibility: hidden và opacity: 0 trong CSS. Mỗi cách ảnh hưởng thế nào tới layout và tương tác của người dùng?',
      ARRAY[
        'display: none loại phần tử khỏi layout, không chiếm chỗ và không nhận sự kiện.',
        'visibility: hidden ẩn phần tử nhưng vẫn giữ chỗ trong layout, không nhận click.',
        'opacity: 0 làm trong suốt nhưng phần tử vẫn chiếm chỗ và vẫn nhận click/focus.',
        'Ảnh hưởng tới trình đọc màn hình: display none và visibility hidden bị bỏ qua, opacity 0 vẫn được đọc.'
      ]
    ),
    (
      'fe-intern-12', 'frontend', 'intern', 'HTML/CSS & Responsive',
      'Giải thích các giá trị position trong CSS: static, relative, absolute, fixed và sticky. Cho ví dụ khi nào dùng từng loại.',
      ARRAY[
        'static là mặc định, phần tử theo luồng bình thường và bỏ qua top/left.',
        'relative dịch chuyển so với vị trí gốc nhưng vẫn giữ chỗ, thường làm mốc cho con absolute.',
        'absolute bị đưa ra khỏi luồng, định vị theo tổ tiên gần nhất có position khác static.',
        'fixed định vị theo viewport, giữ nguyên khi cuộn (ví dụ nút chat, header cố định); sticky chuyển từ relative sang fixed khi cuộn tới ngưỡng.',
        'Nhắc tới z-index và stacking context khi các phần tử chồng nhau.'
      ]
    ),
    (
      'fe-intern-13', 'frontend', 'intern', 'HTML/CSS & Responsive',
      'CSS specificity (độ ưu tiên) được tính như thế nào? Khi hai rule cùng áp vào một phần tử, trình duyệt chọn rule nào và vì sao nên hạn chế !important?',
      ARRAY[
        'Độ ưu tiên xếp theo: inline style > ID > class/attribute/pseudo-class > element/pseudo-element.',
        'Cùng độ ưu tiên thì rule khai báo sau thắng (cascade).',
        '!important ghi đè thứ tự thông thường, lạm dụng làm CSS khó bảo trì và khó ghi đè về sau.',
        'Nên dùng quy ước đặt tên như BEM hoặc CSS Modules để giữ độ ưu tiên thấp và dễ đoán.'
      ]
    ),
    (
      'fe-intern-14', 'frontend', 'intern', 'JavaScript/TypeScript cốt lõi',
      'Từ khóa this trong JavaScript được xác định như thế nào? Arrow function xử lý this khác function thường ra sao?',
      ARRAY[
        'Với function thường, this phụ thuộc cách gọi: gọi như method thì this là object đó, gọi độc lập thì undefined (strict mode) hoặc global.',
        'call, apply, bind cho phép chỉ định this tường minh.',
        'Arrow function không có this riêng mà lấy this của phạm vi bao quanh (lexical this).',
        'Lỗi thường gặp: truyền method làm callback bị mất this; cách sửa là bind hoặc dùng arrow function.'
      ]
    ),
    (
      'fe-intern-15', 'frontend', 'intern', 'JavaScript/TypeScript cốt lõi',
      'Kiểu dữ liệu nguyên thủy (primitive) và kiểu tham chiếu (object, array) trong JavaScript khác nhau thế nào khi gán và so sánh? Làm sao sao chép một object?',
      ARRAY[
        'Primitive (string, number, boolean, null, undefined, symbol, bigint) được sao chép theo giá trị.',
        'Object/array được gán theo tham chiếu: hai biến cùng trỏ một vùng nhớ, sửa qua biến này thì biến kia thấy thay đổi.',
        'So sánh object bằng === là so sánh tham chiếu, không so sánh nội dung.',
        'Shallow copy bằng spread hoặc Object.assign chỉ sao chép cấp đầu; deep copy dùng structuredClone (hoặc JSON.parse(JSON.stringify()) với hạn chế mất Date, function, undefined).'
      ]
    ),
    (
      'fe-intern-16', 'frontend', 'intern', 'JavaScript/TypeScript cốt lõi',
      'Hãy giải thích các phương thức mảng map, filter, reduce và forEach. Khi nào dùng phương thức nào?',
      ARRAY[
        'map tạo mảng mới cùng độ dài bằng cách biến đổi từng phần tử.',
        'filter tạo mảng mới gồm các phần tử thỏa điều kiện.',
        'reduce gộp mảng thành một giá trị (tổng, object nhóm) với giá trị khởi tạo.',
        'forEach chỉ lặp để tạo hiệu ứng phụ, không trả về mảng mới và không dừng giữa chừng được.',
        'Các phương thức này không làm thay đổi mảng gốc (trừ khi callback tự sửa), phù hợp với cập nhật state bất biến trong React.'
      ]
    ),
    (
      'fe-intern-17', 'frontend', 'intern', 'React (State, Lifecycle, Hooks)',
      'Virtual DOM là gì và vì sao React dùng nó? Quá trình reconciliation diễn ra như thế nào ở mức khái niệm?',
      ARRAY[
        'Virtual DOM là cây object JavaScript mô tả giao diện, nhẹ hơn thao tác DOM thật.',
        'Khi state/props đổi, React tạo cây mới và so sánh (diffing) với cây cũ.',
        'React chỉ áp dụng những thay đổi cần thiết lên DOM thật, gom thay đổi để giảm reflow.',
        'Thuật toán dựa trên giả định: khác loại phần tử thì thay cả cây con; dùng key để nhận diện phần tử trong danh sách.'
      ]
    ),
    (
      'fe-intern-18', 'frontend', 'intern', 'React (State, Lifecycle, Hooks)',
      'React Router dùng để làm gì trong ứng dụng single-page (SPA)? Hãy giải thích route động (ví dụ /products/:id) và cách bảo vệ trang cần đăng nhập.',
      ARRAY[
        'SPA chỉ tải một trang HTML, React Router đổi component hiển thị theo URL mà không tải lại trang.',
        'Route động dùng tham số trên URL, đọc bằng hook useParams để lấy id và tải dữ liệu tương ứng.',
        'Dùng Link/NavLink hoặc useNavigate để điều hướng thay cho thẻ a gây tải lại trang.',
        'Bảo vệ route bằng component bao (protected route) kiểm tra trạng thái đăng nhập và chuyển hướng về trang đăng nhập.',
        'Server/hosting cần cấu hình rewrite mọi đường dẫn về index.html để F5 không bị 404.'
      ]
    ),
    (
      'fe-intern-19', 'frontend', 'intern', 'React (State, Lifecycle, Hooks)',
      'Bạn gọi API trong React như thế nào? Hãy mô tả cách xử lý trạng thái loading, lỗi và tránh cập nhật state khi component đã unmount.',
      ARRAY[
        'Gọi API trong useEffect (hoặc thư viện như React Query/SWR), không gọi trực tiếp trong thân render.',
        'Quản lý 3 trạng thái: loading, data, error và hiển thị giao diện tương ứng.',
        'Dùng AbortController hoặc cờ hủy trong hàm cleanup của useEffect để bỏ kết quả khi component unmount hoặc dependency đổi.',
        'Kiểm tra response.ok khi dùng fetch vì fetch không reject với lỗi HTTP 4xx/5xx.'
      ]
    ),
    (
      'fe-intern-20', 'frontend', 'intern', 'Hiệu năng & Bảo mật web cơ bản',
      'Git là gì và bạn làm việc nhóm với Git như thế nào? Giải thích branch, commit, merge, pull request và cách xử lý conflict.',
      ARRAY[
        'Git là hệ thống quản lý phiên bản phân tán, lưu lịch sử thay đổi của mã nguồn.',
        'Mỗi tính năng làm trên branch riêng, commit nhỏ với message rõ ràng.',
        'Pull request để đồng đội review code trước khi merge vào nhánh chính.',
        'Conflict xảy ra khi hai nhánh sửa cùng đoạn code; xử lý bằng cách đọc cả hai thay đổi, chọn/gộp đúng, chạy lại test rồi commit.',
        'Phân biệt merge và rebase ở mức cơ bản và không force push lên nhánh dùng chung.'
      ]
    ),
    (
      'fe-fresher-11', 'frontend', 'fresher', 'JavaScript/TypeScript cốt lõi',
      'Prototype và prototype chain trong JavaScript hoạt động thế nào? Class trong ES6 liên quan gì tới prototype?',
      ARRAY[
        'Mỗi object có liên kết tới một prototype; khi truy cập thuộc tính không có, JavaScript tìm dần lên prototype chain tới null.',
        'Hàm khởi tạo có thuộc tính prototype; object tạo bằng new có liên kết prototype nội bộ (__proto__) trỏ tới đó.',
        'class trong ES6 là cú pháp đường (syntactic sugar) trên cơ chế prototype, extends thiết lập chuỗi prototype.',
        'Method khai báo trên prototype được chia sẻ giữa các instance, tiết kiệm bộ nhớ.'
      ]
    ),
    (
      'fe-fresher-12', 'frontend', 'fresher', 'JavaScript/TypeScript cốt lõi',
      'Debounce và throttle khác nhau thế nào? Hãy cho ví dụ áp dụng cho ô tìm kiếm và sự kiện cuộn trang.',
      ARRAY[
        'Debounce trì hoãn thực thi tới khi sự kiện ngừng xảy ra trong một khoảng thời gian; lần gọi mới reset bộ đếm.',
        'Throttle giới hạn hàm chạy tối đa một lần mỗi khoảng thời gian dù sự kiện xảy ra liên tục.',
        'Ô tìm kiếm gợi ý dùng debounce (ví dụ 300ms) để giảm số request gọi API.',
        'Sự kiện scroll/resize dùng throttle (hoặc requestAnimationFrame) để cập nhật đều đặn mà không quá tải.',
        'Nêu cách cài đặt cơ bản bằng setTimeout/clearTimeout và closure.'
      ]
    ),
    (
      'fe-fresher-13', 'frontend', 'fresher', 'JavaScript/TypeScript cốt lõi',
      'Event delegation là gì? Giải thích event bubbling, capturing và lợi ích của delegation khi danh sách có hàng nghìn phần tử.',
      ARRAY[
        'Sự kiện DOM đi qua 3 pha: capturing từ ngoài vào, target, bubbling từ phần tử lên tổ tiên.',
        'Event delegation gắn một listener ở phần tử cha và dùng event.target để xác định phần tử con được thao tác.',
        'Giảm số listener, tiết kiệm bộ nhớ và tự hoạt động với phần tử thêm động sau này.',
        'stopPropagation dừng lan truyền, preventDefault chặn hành vi mặc định; không lạm dụng stopPropagation.'
      ]
    ),
    (
      'fe-fresher-14', 'frontend', 'fresher', 'React (State, Lifecycle, Hooks)',
      'useRef dùng để làm gì và khác useState thế nào? Hãy cho ví dụ dùng useRef để thao tác DOM và để lưu giá trị qua các lần render.',
      ARRAY[
        'useRef trả về object có thuộc tính current tồn tại suốt vòng đời component.',
        'Thay đổi ref.current không gây re-render, còn cập nhật state thì có.',
        'Dùng ref để truy cập DOM như focus input, đo kích thước, cuộn tới phần tử.',
        'Dùng ref lưu giá trị không cần hiển thị như id timer, giá trị trước đó, cờ đã mount.',
        'Không nên đọc/ghi ref trong lúc render để quyết định giao diện vì dễ gây hiển thị sai.'
      ]
    ),
    (
      'fe-fresher-15', 'frontend', 'fresher', 'React (State, Lifecycle, Hooks)',
      'Custom hook là gì? Hãy thiết kế một custom hook (ví dụ useFetch hoặc useDebounce) và nêu các quy tắc của hooks cần tuân thủ.',
      ARRAY[
        'Custom hook là hàm bắt đầu bằng use, đóng gói logic có state/effect để tái sử dụng giữa các component.',
        'Mỗi component gọi hook có state riêng, hook không chia sẻ state trực tiếp.',
        'Quy tắc hooks: chỉ gọi ở cấp cao nhất, không gọi trong điều kiện/vòng lặp, chỉ gọi trong component hoặc hook khác.',
        'Ví dụ cụ thể trả về data/loading/error hoặc giá trị đã debounce, có cleanup đúng cách.'
      ]
    ),
    (
      'fe-fresher-16', 'frontend', 'fresher', 'Hiệu năng & Bảo mật web cơ bản',
      'Server-Side Rendering (SSR), Static Site Generation (SSG) và Client-Side Rendering (CSR) khác nhau thế nào? Khi nào chọn cách nào?',
      ARRAY[
        'CSR: trình duyệt tải JS rồi mới dựng giao diện, phù hợp ứng dụng sau đăng nhập, nhưng tải đầu chậm và kém SEO hơn.',
        'SSR: server dựng HTML cho mỗi request, tốt cho SEO và nội dung động, tốn tài nguyên server.',
        'SSG: dựng HTML lúc build, phục vụ qua CDN rất nhanh, phù hợp nội dung ít thay đổi như blog, landing page.',
        'Hydration gắn sự kiện React vào HTML đã render; các framework như Next.js hỗ trợ kết hợp nhiều cách (ISR).'
      ]
    ),
    (
      'fe-fresher-17', 'frontend', 'fresher', 'Hiệu năng & Bảo mật web cơ bản',
      'Code splitting và lazy loading giúp gì cho hiệu năng? Bạn áp dụng chúng trong ứng dụng React như thế nào?',
      ARRAY[
        'Code splitting chia bundle thành nhiều phần nhỏ, chỉ tải code cần cho trang hiện tại.',
        'React.lazy kết hợp Suspense và dynamic import() để tải component theo route hoặc khi cần.',
        'Lazy loading ảnh bằng thuộc tính loading="lazy" hoặc IntersectionObserver.',
        'Đo hiệu quả bằng phân tích bundle (bundle analyzer) và chỉ số như LCP, thời gian tải.'
      ]
    ),
    (
      'fe-fresher-18', 'frontend', 'fresher', 'Hiệu năng & Bảo mật web cơ bản',
      'Bạn viết test cho frontend như thế nào? Phân biệt unit test, integration test và end-to-end test, kèm công cụ tương ứng.',
      ARRAY[
        'Unit test kiểm tra hàm hoặc component nhỏ độc lập (Jest/Vitest).',
        'Integration/component test render component và tương tác như người dùng (React Testing Library), mock API khi cần.',
        'E2E test chạy trên trình duyệt thật qua toàn bộ luồng (Playwright, Cypress).',
        'Ưu tiên test hành vi người dùng thấy thay vì chi tiết cài đặt; tổ chức theo kim tự tháp test.'
      ]
    ),
    (
      'fe-fresher-19', 'frontend', 'fresher', 'JavaScript/TypeScript cốt lõi',
      'Memory leak trong ứng dụng frontend xảy ra do đâu? Bạn phát hiện và khắc phục bằng công cụ gì?',
      ARRAY[
        'Nguyên nhân phổ biến: không gỡ event listener, setInterval/timer không clear, subscription/WebSocket không đóng khi unmount.',
        'Closure hoặc biến toàn cục giữ tham chiếu tới DOM đã bị xóa (detached DOM).',
        'Phát hiện bằng Chrome DevTools: tab Memory (heap snapshot, so sánh), Performance monitor theo dõi heap tăng dần.',
        'Khắc phục bằng hàm cleanup trong useEffect, AbortController, hủy đăng ký và giải phóng tham chiếu.'
      ]
    ),
    (
      'fe-fresher-20', 'frontend', 'fresher', 'HTML/CSS & Responsive',
      'Bạn tổ chức CSS cho dự án lớn như thế nào? So sánh BEM, CSS Modules, CSS-in-JS và utility-first như Tailwind.',
      ARRAY[
        'BEM là quy ước đặt tên block__element--modifier giúp tránh xung đột và dễ đọc.',
        'CSS Modules tự tạo tên class cục bộ theo file, tránh xung đột toàn cục.',
        'CSS-in-JS (styled-components, Emotion) viết style trong JS, dễ dùng theo props nhưng tốn chi phí runtime.',
        'Utility-first (Tailwind) dùng class tiện ích nhỏ, nhanh và đồng bộ design token, đổi lại class dài trong markup.',
        'Lựa chọn dựa vào quy mô team, design system và yêu cầu hiệu năng.'
      ]
    ),
    (
      'fs-intern-11', 'fullstack', 'intern', 'Luồng dữ liệu FE–BE & REST/Auth',
      'Điều gì xảy ra khi bạn gõ một địa chỉ web vào trình duyệt và nhấn Enter, cho tới khi trang hiển thị?',
      ARRAY[
        'Trình duyệt phân giải tên miền qua DNS (cache trình duyệt, hệ điều hành, DNS resolver) để lấy địa chỉ IP.',
        'Thiết lập kết nối TCP và bắt tay TLS với HTTPS.',
        'Gửi HTTP request, server (có thể qua load balancer/CDN) xử lý và trả HTML.',
        'Trình duyệt parse HTML, tải CSS/JS/ảnh, dựng DOM và CSSOM, layout và paint để hiển thị.'
      ]
    ),
    (
      'fs-intern-12', 'fullstack', 'intern', 'Luồng dữ liệu FE–BE & REST/Auth',
      'HTTP và HTTPS khác nhau thế nào? Vì sao ứng dụng có đăng nhập bắt buộc phải dùng HTTPS?',
      ARRAY[
        'HTTPS là HTTP chạy trên TLS, mã hóa dữ liệu truyền giữa client và server.',
        'TLS đảm bảo bảo mật (mã hóa), toàn vẹn (không bị sửa) và xác thực server bằng chứng chỉ do CA cấp.',
        'Không có HTTPS, mật khẩu, token, cookie có thể bị nghe lén hoặc giả mạo trên mạng công cộng (man-in-the-middle).',
        'Cookie nên đặt cờ Secure để chỉ gửi qua HTTPS; trình duyệt hiện đại hạn chế nhiều API trên HTTP.'
      ]
    ),
    (
      'fs-intern-13', 'fullstack', 'intern', 'Luồng dữ liệu FE–BE & REST/Auth',
      'Client-side rendering và server-side rendering khác nhau thế nào khi trang lấy dữ liệu từ API? Ảnh hưởng gì tới SEO và tốc độ hiển thị?',
      ARRAY[
        'CSR: server trả HTML gần rỗng, JS tải xong mới gọi API và dựng giao diện.',
        'SSR: server gọi dữ liệu và trả HTML đã có nội dung, người dùng thấy nội dung sớm hơn.',
        'SSR có lợi cho SEO vì bot đọc được nội dung ngay trong HTML.',
        'CSR đơn giản hạ tầng, phù hợp trang sau đăng nhập; SSR tốn tài nguyên server và phức tạp hơn.'
      ]
    ),
    (
      'fs-intern-14', 'fullstack', 'intern', 'Cơ sở dữ liệu & tích hợp API',
      'Khi lưu dữ liệu từ form đăng ký vào database, bạn xử lý các bước nào từ frontend tới backend để đảm bảo dữ liệu đúng và an toàn?',
      ARRAY[
        'Frontend validate cơ bản (bắt buộc, định dạng email, độ dài mật khẩu) để phản hồi nhanh cho người dùng.',
        'Backend validate lại toàn bộ bằng schema vì không tin dữ liệu client.',
        'Kiểm tra trùng email bằng ràng buộc unique trong database và trả lỗi 409 thân thiện.',
        'Băm mật khẩu trước khi lưu, dùng truy vấn tham số hóa/ORM để chống SQL injection.',
        'Trả response không chứa dữ liệu nhạy cảm và hiển thị thông báo lỗi rõ ràng ở giao diện.'
      ]
    ),
    (
      'fs-intern-15', 'fullstack', 'intern', 'Cơ sở dữ liệu & tích hợp API',
      'Postman (hoặc công cụ tương tự) giúp gì khi phát triển API? Bạn kiểm thử một API tạo đơn hàng như thế nào trước khi frontend tích hợp?',
      ARRAY[
        'Postman cho phép gửi request với method, header, body tùy ý và xem response, status code.',
        'Kiểm thử các trường hợp thành công, thiếu trường, sai kiểu dữ liệu, chưa đăng nhập, không đủ quyền.',
        'Dùng biến môi trường (base URL, token) và collection để chia sẻ với team.',
        'Có thể viết test script trong Postman hoặc tài liệu hóa bằng Swagger/OpenAPI để frontend tích hợp đúng hợp đồng.'
      ]
    ),
    (
      'fs-intern-16', 'fullstack', 'intern', 'State & Caching cơ bản',
      'Session và token (JWT) lưu trạng thái đăng nhập khác nhau thế nào từ góc nhìn frontend? Khi token hết hạn, giao diện nên xử lý ra sao?',
      ARRAY[
        'Với session, server lưu trạng thái và trình duyệt chỉ giữ session id trong cookie tự động gửi kèm.',
        'Với JWT, client giữ token và gửi kèm header Authorization ở mỗi request.',
        'Khi API trả 401 do token hết hạn, frontend thử refresh token (nếu có) rồi gọi lại request.',
        'Nếu refresh thất bại, xóa trạng thái đăng nhập và chuyển về trang đăng nhập kèm thông báo rõ ràng.'
      ]
    ),
    (
      'fs-intern-17', 'fullstack', 'intern', 'Debug & Deploy thực tế',
      'Bạn dùng Chrome DevTools như thế nào để debug một trang web? Hãy kể các tab bạn hay dùng và mục đích của từng tab.',
      ARRAY[
        'Tab Elements để xem và sửa thử DOM, CSS, kiểm tra box model.',
        'Tab Console để xem lỗi JavaScript, log và chạy thử lệnh.',
        'Tab Network để xem request/response API, status code, header, thời gian tải.',
        'Tab Sources để đặt breakpoint, chạy từng bước; Application để xem cookie, localStorage.',
        'Tab Performance/Lighthouse để đo hiệu năng tải trang.'
      ]
    ),
    (
      'fs-intern-18', 'fullstack', 'intern', 'Debug & Deploy thực tế',
      'Kể về một lỗi khó bạn từng gặp trong đồ án (frontend hoặc backend). Bạn đã khoanh vùng nguyên nhân và sửa nó như thế nào?',
      ARRAY[
        'Mô tả rõ bối cảnh và triệu chứng lỗi (khi nào xảy ra, ảnh hưởng gì).',
        'Trình bày cách tái hiện lỗi ổn định và khoanh vùng (log, breakpoint, kiểm tra request trong Network).',
        'Xác định nguyên nhân gốc chứ không chỉ sửa triệu chứng.',
        'Nêu cách sửa, cách kiểm chứng (test) và bài học hoặc biện pháp phòng tránh lặp lại.'
      ]
    ),
    (
      'fs-intern-19', 'fullstack', 'intern', 'Cơ sở dữ liệu & tích hợp API',
      'Bạn làm chức năng tìm kiếm và lọc danh sách sản phẩm như thế nào để vừa đúng vừa nhanh, từ giao diện tới truy vấn database?',
      ARRAY[
        'Giao diện gửi từ khóa và bộ lọc qua query parameter, có debounce khi gõ để giảm request.',
        'Backend validate tham số và dùng truy vấn tham số hóa với WHERE, ORDER BY và phân trang (LIMIT/OFFSET hoặc cursor).',
        'Tạo index cho cột hay lọc/sắp xếp; tìm kiếm văn bản dùng full-text search thay vì LIKE %từ khóa% trên bảng lớn.',
        'Trả kèm tổng số kết quả hoặc thông tin trang để giao diện hiển thị phân trang và trạng thái rỗng.'
      ]
    ),
    (
      'fs-intern-20', 'fullstack', 'intern', 'Debug & Deploy thực tế',
      'Bạn deploy một ứng dụng web gồm frontend và API lên internet lần đầu như thế nào? Cần chú ý những gì?',
      ARRAY[
        'Chọn nền tảng phù hợp (Vercel/Netlify cho frontend, Render/Railway/VPS/serverless cho API, dịch vụ database có sẵn).',
        'Cấu hình biến môi trường trên nền tảng, không commit secret vào Git.',
        'Cấu hình domain, HTTPS và CORS cho phép đúng origin của frontend.',
        'Chạy build và migration database, kiểm tra log sau deploy và thử lại các luồng chính.'
      ]
    ),
    (
      'fs-fresher-11', 'fullstack', 'fresher', 'Luồng dữ liệu FE–BE & REST/Auth',
      'Bạn thiết kế chức năng thông báo thời gian thực (ví dụ có bình luận mới) cho ứng dụng web như thế nào? So sánh WebSocket, Server-Sent Events và polling.',
      ARRAY[
        'Polling đơn giản nhưng tốn request và có độ trễ; phù hợp khi dữ liệu ít thay đổi.',
        'Server-Sent Events là kết nối một chiều server đẩy xuống client qua HTTP, tự kết nối lại, phù hợp thông báo.',
        'WebSocket là kết nối hai chiều, phù hợp chat hoặc tương tác qua lại nhiều.',
        'Cần xác thực kết nối, xử lý mất kết nối, và khi scale nhiều instance phải dùng pub/sub (Redis) để phát tin tới đúng client.'
      ]
    ),
    (
      'fs-fresher-12', 'fullstack', 'fresher', 'Luồng dữ liệu FE–BE & REST/Auth',
      'Bạn thiết kế phân quyền theo vai trò (RBAC) cho một ứng dụng có admin, biên tập viên và người dùng thường như thế nào ở cả frontend và backend?',
      ARRAY[
        'RBAC gán quyền cho vai trò và gán vai trò cho người dùng thay vì gán quyền trực tiếp từng người.',
        'Backend là nơi bắt buộc kiểm tra quyền ở mỗi API (middleware), kể cả quyền sở hữu tài nguyên.',
        'Frontend chỉ ẩn/hiện menu, nút theo vai trò để cải thiện trải nghiệm, không coi là lớp bảo mật.',
        'Lưu vai trò trong database và đưa vào token/session; trả 403 khi không đủ quyền.',
        'Có thể bổ sung kiểm soát ở tầng dữ liệu như Row Level Security.'
      ]
    ),
    (
      'fs-fresher-13', 'fullstack', 'fresher', 'Cơ sở dữ liệu & tích hợp API',
      'GraphQL khác REST thế nào? Khi nào GraphQL là lựa chọn tốt và nhược điểm của nó là gì?',
      ARRAY[
        'REST có nhiều endpoint theo tài nguyên; GraphQL thường có một endpoint và client tự chọn trường dữ liệu cần lấy.',
        'GraphQL giảm over-fetching/under-fetching và số lần gọi khi màn hình cần dữ liệu từ nhiều nguồn.',
        'Có schema định kiểu rõ ràng, hỗ trợ introspection và sinh type cho frontend.',
        'Nhược điểm: khó cache HTTP, dễ gặp N+1 nếu không dùng DataLoader, cần giới hạn độ sâu/độ phức tạp truy vấn để tránh lạm dụng.'
      ]
    ),
    (
      'fs-fresher-14', 'fullstack', 'fresher', 'Cơ sở dữ liệu & tích hợp API',
      'Bạn đảm bảo dữ liệu nhất quán như thế nào khi một thao tác cần cập nhật nhiều bảng hoặc gọi nhiều dịch vụ (ví dụ đặt hàng trừ kho và tạo thanh toán)?',
      ARRAY[
        'Trong cùng một database dùng transaction để mọi thay đổi cùng thành công hoặc cùng rollback.',
        'Khi qua nhiều dịch vụ không dùng được transaction chung, áp dụng mẫu Saga với các bước bù trừ (compensation).',
        'Dùng outbox pattern để ghi sự kiện cùng transaction rồi phát đi, tránh mất sự kiện.',
        'Thiết kế thao tác idempotent để retry an toàn và có cơ chế đối soát.'
      ]
    ),
    (
      'fs-fresher-15', 'fullstack', 'fresher', 'State & Caching cơ bản',
      'Server state và client state khác nhau thế nào? Vì sao các thư viện như React Query/SWR hữu ích hơn tự quản lý dữ liệu API bằng useState?',
      ARRAY[
        'Server state là dữ liệu từ backend, có thể cũ, chia sẻ giữa nhiều màn hình; client state là trạng thái giao diện cục bộ.',
        'React Query/SWR cung cấp cache theo key, tự refetch, dedupe request, trạng thái loading/error sẵn có.',
        'Hỗ trợ invalidate cache sau mutation và optimistic update.',
        'Giảm code lặp và lỗi như race condition khi tự viết bằng useEffect và useState.'
      ]
    ),
    (
      'fs-fresher-16', 'fullstack', 'fresher', 'State & Caching cơ bản',
      'CDN là gì và giúp gì cho ứng dụng web? Bạn xử lý việc người dùng vẫn thấy phiên bản cũ sau khi deploy như thế nào?',
      ARRAY[
        'CDN là mạng máy chủ phân tán lưu bản sao nội dung tĩnh gần người dùng, giảm độ trễ và tải cho server gốc.',
        'Phù hợp cho JS, CSS, ảnh, font và cả trang tĩnh.',
        'Đặt tên file theo hash nội dung (cache busting) để cache dài hạn mà vẫn lấy bản mới khi nội dung đổi.',
        'File HTML đặt cache ngắn hoặc no-cache; khi cần có thể purge cache trên CDN sau deploy.'
      ]
    ),
    (
      'fs-fresher-17', 'fullstack', 'fresher', 'Debug & Deploy thực tế',
      'Website tải chậm, bạn điều tra từ đầu tới cuối (frontend, mạng, backend, database) theo quy trình nào để tìm điểm nghẽn?',
      ARRAY[
        'Đo trước khi tối ưu: Lighthouse/Core Web Vitals cho frontend, tab Network để xem request nào chậm.',
        'Phân biệt chậm do tải tài nguyên (bundle lớn, ảnh nặng) hay do API phản hồi chậm (TTFB cao).',
        'Ở backend xem log, APM/tracing để tìm đoạn xử lý tốn thời gian; ở database dùng EXPLAIN, slow query log.',
        'Áp dụng giải pháp tương ứng: nén/chia nhỏ bundle, tối ưu ảnh, CDN, cache, index, sửa N+1; đo lại để xác nhận.'
      ]
    ),
    (
      'fs-fresher-18', 'fullstack', 'fresher', 'Debug & Deploy thực tế',
      'Bạn quản lý cấu hình và môi trường (development, staging, production) cho một dự án fullstack như thế nào?',
      ARRAY[
        'Tách cấu hình khỏi code theo nguyên tắc 12-factor, dùng biến môi trường cho từng môi trường.',
        'Mỗi môi trường có database và secret riêng, không dùng dữ liệu production để thử nghiệm.',
        'Secret quản lý qua secret manager hoặc cài đặt của nền tảng, chỉ commit file mẫu không chứa giá trị.',
        'Staging gần giống production để kiểm thử trước khi phát hành; dùng feature flag khi cần bật tắt tính năng.'
      ]
    ),
    (
      'fs-fresher-19', 'fullstack', 'fresher', 'Cơ sở dữ liệu & tích hợp API',
      'Bạn thiết kế API và database cho chức năng giỏ hàng và đặt hàng như thế nào để xử lý tranh chấp khi nhiều người mua sản phẩm cuối cùng trong kho?',
      ARRAY[
        'Thiết kế bảng sản phẩm, giỏ hàng, đơn hàng và chi tiết đơn hàng; lưu giá tại thời điểm đặt.',
        'Trừ kho trong transaction với điều kiện số lượng còn đủ (UPDATE ... WHERE stock >= qty) hoặc khóa dòng.',
        'Nếu không đủ hàng trả lỗi rõ ràng để frontend thông báo; tránh kiểm tra rồi mới trừ ở hai bước tách rời.',
        'Đơn hàng chờ thanh toán có thể giữ hàng trong thời gian giới hạn rồi hoàn kho; dùng Idempotency-Key khi tạo đơn.'
      ]
    ),
    (
      'fs-fresher-20', 'fullstack', 'fresher', 'Debug & Deploy thực tế',
      'Bạn đảm bảo chất lượng code khi làm việc nhóm như thế nào? Hãy nói về code review, linting, test tự động và quy ước commit.',
      ARRAY[
        'Dùng linter và formatter (ESLint, Prettier) chạy tự động trước commit hoặc trong CI.',
        'Mọi thay đổi qua pull request có code review, tập trung vào đúng đắn, bảo mật, dễ đọc.',
        'Có test tự động (unit, integration, e2e) chạy trong CI và chặn merge khi đỏ.',
        'Quy ước commit (Conventional Commits) và đặt tên nhánh giúp lịch sử rõ ràng, sinh changelog.',
        'Chia PR nhỏ, mô tả rõ cách kiểm tra để review hiệu quả.'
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
