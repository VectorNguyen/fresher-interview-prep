-- SPEC-13 Question Bank Seed: 60 câu (frontend/backend/fullstack × intern/fresher × 10 câu/bộ)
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
