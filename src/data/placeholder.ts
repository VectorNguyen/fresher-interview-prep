// TODO: thay bằng dữ liệu thật — toàn bộ dữ liệu hiển thị tạm (export từ Google Stitch) được gom tại đây để thay bằng dữ liệu Supabase & API ở bước triển khai.

export interface PlaceholderUser {
  displayName: string;
  roleLabel: string;
  avatarUrl: string;
  logoUrl: string;
}

export const PLACEHOLDER_USER: PlaceholderUser = {
  displayName: 'Nguyễn Hải Đăng (Intern)',
  roleLabel: 'Intern Backend',
  avatarUrl:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCy5X9ZJwBVRgMsrgOzgdgbThuLb6nfR3HiB3OZQ7TK8Aqfei-kBVACd-7kFSNbdN3YRO_sx2FmejfT5jaQqkeriP97dhoylQMRBtbOlcth6a-nH_zG4EZ18kcKhL-AroQqP4_LwNBjlMmFqTYcbieegZNOT9zxwdzTaA-KlQBi8oaHfe3Hsm6izBrCyEHdW7Bf2vH_104AM00JouDt6YwrS7OX4D8w5EeRGXQCPu7zIf4ZtAnPnw8DYRlVqV4okA',
  logoUrl:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAMxd0IjlKEVioEhqHk9FBqH9V98g1KMCTuI7woS857eIDlz9Ys2IXm-eDaRYNeGCyHjq5YbQHxZEngnfVR46b7IuNtXv9N-yVmSxhmuC3GWfYQgcPIZOCmRaWxDjxPbhvld_SeCOg99TLYOVB6E3jrXYgZ0pn48S41FCzQzEdmKa83GN8tTCZmmjOUXidlKY5jsHMbFBgzKF30SaMbu8SXNQEIfWpByeP8LmPe9YljxWEJAFr2BOPZWM0E6ytf2A',
};

export const PLACEHOLDER_AUTH = {
  badgeText: 'Hệ thống AI Mới Nhất 2025',
  subtitle:
    'Nền tảng mô phỏng phỏng vấn kỹ thuật bằng AI dành riêng cho sinh viên IT thực tập & Fresher',
  emailPlaceholder: 'dang.nguyen@university.edu.vn',
  fullNamePlaceholder: 'Nguyễn Văn A',
  registerRoleOptions: ['Frontend', 'Backend', 'Fullstack'] as const,
};

export interface SetupRoleOption {
  id: 'frontend' | 'backend' | 'fullstack';
  title: string;
  icon: string;
  description: string;
  footnote: string;
}

export interface SetupLevelOption {
  id: 'intern' | 'fresher';
  label: string;
  icon: string;
  heading: string;
  description: string;
  tags: string[];
}

export interface SetupQuestionCountOption {
  count: 3 | 5 | 7;
  duration: string;
  title: string;
  description: string;
  recommended?: boolean;
}

export const PLACEHOLDER_SETUP = {
  quotaRemaining: 2,
  quotaUsed: 1,
  quotaMax: 3,
  unfinishedSession: {
    id: 'demo-in-progress',
    roleLabel: 'Backend Developer (Intern)',
    completedCount: 2,
    totalCount: 5,
  },
  defaultSessionId: 'demo-session-1',
  roles: [
    {
      id: 'frontend',
      title: 'Frontend Developer',
      icon: 'code',
      description:
        'HTML/CSS, JavaScript/TypeScript, React/Vue, State Management, Web Performance, DOM & Browser APIs.',
      footnote: 'Phù hợp Web Client & UI Logic',
    },
    {
      id: 'backend',
      title: 'Backend Developer',
      icon: 'database',
      description:
        'RESTful API, SQL/NoSQL Database, Caching (Redis), OOP/Design Patterns, Authen/Author, System Basics.',
      footnote: 'Đầy đủ kiến trúc server & tối ưu truy vấn',
    },
    {
      id: 'fullstack',
      title: 'Fullstack Developer',
      icon: 'layers',
      description:
        'Kết hợp luồng end-to-end từ giao diện đến API, cơ sở dữ liệu và quy trình tích hợp, triển khai ứng dụng cơ bản.',
      footnote: 'Kiểm tra luồng tương tác trọn vẹn',
    },
  ] as SetupRoleOption[],
  levels: [
    {
      id: 'intern',
      label: 'Intern',
      icon: 'school',
      heading: 'Mức độ: Thực tập sinh (Intern)',
      description:
        'Nhấn mạnh kiến thức nền tảng (Computer Science fundamentals), cú pháp ngôn ngữ, tư duy thuật toán và logic giải quyết vấn đề cơ bản.',
      tags: ['Độ phức tạp: Cơ bản', 'Code review gợi ý nhiều bước'],
    },
    {
      id: 'fresher',
      label: 'Fresher',
      icon: 'workspace_premium',
      heading: 'Mức độ: Lập trình viên mới tốt nghiệp (Fresher)',
      description:
        'Đòi hỏi hiểu sâu hơn về luồng thực thi, tối ưu tài nguyên, xử lý exception, clean code và kinh nghiệm dự án thực tế qua các tình huống bug mô phỏng.',
      tags: ['Độ phức tạp: Nâng cao & Tình huống', 'Đánh giá chuẩn production'],
    },
  ] as SetupLevelOption[],
  questionCounts: [
    {
      count: 3,
      duration: '~15 phút',
      title: 'Khởi động',
      description: '3 câu hỏi nhanh kiểm tra phản xạ kiến thức cốt lõi.',
    },
    {
      count: 5,
      duration: '~30 phút',
      title: 'Tiêu chuẩn',
      description: 'Cân bằng hoàn hảo giữa lý thuyết, thuật toán và tình huống.',
      recommended: true,
    },
    {
      count: 7,
      duration: '~45 phút',
      title: 'Chuyên sâu',
      description: 'Mô phỏng áp lực phòng phỏng vấn kỹ thuật thực tế 1:1.',
    },
  ] as SetupQuestionCountOption[],
};

export const PLACEHOLDER_INTERVIEW = {
  reportId: 'DEV-8492',
  roleLabel: 'Backend Developer',
  levelLabel: 'Intern Cấp Độ 1',
  onlineLabel: 'Đang trực tuyến',
  currentQuestionIndex: 2,
  totalQuestions: 5,
  progressPercent: 40,
  answeredQuestionsCount: 1,
  autoSaveText: 'Auto-save: Đã đồng bộ 2 giây trước',
  topicTag: 'RDBMS & Data Modeling',
  mainQuestionTime: '09:12 AM',
  mainQuestionParagraph1:
    'Hãy giải thích sự khác biệt giữa quan hệ One-to-Many (1:N) và Many-to-Many (N:N) trong cơ sở dữ liệu quan hệ (RDBMS).',
  mainQuestionParagraph2:
    'Bạn sẽ thiết kế bảng trung gian (Junction table / Pivot table) như thế nào trong trường hợp lưu trữ quan hệ giữa Sinh viên (Student) và Khóa học (Course)?',
  schemaReference: {
    left: 'students (id, name, email)',
    middle: '? (junction_table)',
    right: 'courses (id, title, credits)',
  },
  candidateTurnTime: 'Bạn đã gửi • 09:15 AM',
  candidateAnswerP1:
    'Quan hệ 1:N diễn ra khi một bản ghi bảng A liên kết với nhiều bản ghi bảng B, nhưng mỗi bản ghi bảng B chỉ thuộc một bản ghi bảng A (vd: Một Lớp có nhiều Sinh viên). Khóa ngoại (FK) sẽ được đặt ở bảng nhiều (B).',
  candidateAnswerP2Prefix:
    'Quan hệ N:N diễn ra khi một bản ghi bảng A liên kết nhiều bản ghi bảng B và ngược lại (1 Sinh viên học nhiều Khóa, 1 Khóa có nhiều Sinh viên). RDBMS không thể liên kết trực tiếp hiệu quả nên cần bảng trung gian (Junction table), thường đặt tên là ',
  candidateAnswerTableCode: 'student_courses',
  candidateAnswerP2Mid: ' chứa hai Foreign Keys: ',
  candidateAnswerFk1: 'student_id',
  candidateAnswerFk2: 'course_id',
  candidateAnswerP2Suffix: ' tạo thành khóa chính phức hợp (Composite PK).',
  followUpTime: '09:16 AM',
  followUpPrefix: 'Cảm ơn bạn. Nếu cần lưu thêm điểm số (',
  followUpCode: 'grade',
  followUpSuffix:
    ') của sinh viên trong khóa học đó thì bạn sẽ đặt cột này ở bảng nào và tại sao?',
  followUpHint:
    'Gợi ý: Cân nhắc tính độc lập của dữ liệu sinh viên, khóa học và thời điểm phát sinh giá trị điểm số.',
  defaultDraftAnswer:
    'Cột `grade` nên được đặt trực tiếp ở bảng trung gian `student_courses` (hoặc `enrollments`). \n\nLý do vì:\n1. Tính chất dữ liệu: Điểm số là thuộc tính sinh ra từ mối quan hệ giữa MỘT sinh viên cụ thể và MỘT khóa học cụ thể. \n2. Nếu đặt ở bảng `students`: Một sinh viên học 10 môn sẽ không biết điểm này tương ứng môn nào.\n3. Nếu đặt ở bảng `courses`: Một môn có 50 sinh viên cũng không thể gán một giá trị điểm duy nhất.\nVì vậy chỉ có bảng liên kết trung gian mới bảo toàn được tính toàn vẹn dữ liệu (Data Integrity) và chuẩn hóa cơ sở dữ liệu 3NF.',
};

export interface ReportRubricItem {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  iconContainerClass: string;
  score: string;
  percent: number;
  barClass: string;
  summary: string;
}

export const PLACEHOLDER_REPORT = {
  sessionCode: '#DEV-8492',
  candidateSummary: 'Nguyễn Hải Đăng (Intern Backend)',
  disclaimerText: 'Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo',
  statusLabel: 'Hoàn thành',
  totalScore: '3.8',
  completionRatio: 'Tỷ lệ: 4/5 câu hỏi',
  benchmarkLabel: 'Tiêu chuẩn vòng kỹ thuật Intern/Fresher',
  benchmarkPercent: 76,
  benchmarkPercentText: '76% Chuẩn đầu ra',
  overallSummary:
    'Ứng viên Nguyễn Hải Đăng thể hiện tư duy kiến trúc cơ sở dữ liệu quan hệ tốt, hiểu sâu về chuẩn hóa bảng và liên kết đa-đa. Cần rèn luyện cách giải thích gãy gọn hơn dưới áp lực thời gian thực và chú ý hoàn thành đủ toàn bộ câu hỏi mô phỏng.',
  durationText: 'Thời gian: 42 phút 15 giây',
  topicSummary: 'Chủ đề: RDBMS & REST API',
  questionCountBadge: '5 câu hỏi phỏng vấn',
  rubrics: [
    {
      id: 'accuracy',
      title: 'Độ đúng kỹ thuật',
      subtitle: 'Technical Accuracy',
      icon: 'terminal',
      iconContainerClass: 'bg-primary-fixed text-primary',
      score: '4.0',
      percent: 80,
      barClass: 'bg-primary-container',
      summary:
        'Nắm vững bản chất quan hệ bảng và khóa ngoại, giải thích chính xác cơ chế Junction table.',
    },
    {
      id: 'structure',
      title: 'Cấu trúc',
      subtitle: 'Structure & Clarity',
      icon: 'account_tree',
      iconContainerClass: 'bg-surface-container-high text-primary',
      score: '3.5',
      percent: 70,
      barClass: 'bg-surface-tint',
      summary:
        'Trình bày có mở đầu và kết luận rõ ràng, tuy nhiên các bước giải thích cần tách bullet points mạch lạc hơn.',
    },
    {
      id: 'examples',
      title: 'Ví dụ cụ thể',
      subtitle: 'Real-world Examples & Application',
      icon: 'schema',
      iconContainerClass: 'bg-secondary-fixed text-secondary',
      score: '3.9',
      percent: 78,
      barClass: 'bg-primary-container',
      summary:
        'Đưa ra ví dụ bảng Student và Course trực quan, chỉ định đúng vị trí lưu trữ cột Grade.',
    },
  ] as ReportRubricItem[],
  questions: {
    q1: {
      number: 1,
      title: 'Thiết kế bảng quan hệ Many-to-Many trong RDBMS',
      statusBadge: 'Đã hoàn thành • 4.2 / 5.0',
      topics: 'Chủ đề: Database Design, Foreign Keys, Junction Table',
      prompt:
        '"Trong cơ sở dữ liệu quan hệ, làm thế nào để bạn biểu diễn và quản lý mối quan hệ Nhiều - Nhiều (Many-to-Many) giữa thực thể Sinh viên (Student) và Khóa học (Course)? Cột điểm số (Grade) nên được lưu trữ ở đâu?"',
      answerPrefix: '"Dạ thưa anh/chị, ',
      highlight1:
        'để lưu mối quan hệ Many-to-Many giữa Sinh viên và Khóa học, ta cần một bảng trung gian Enrollment [Đoạn trích 1: Độ đúng kỹ thuật], bảng này chứa hai khóa ngoại student_id và course_id',
      answerMid:
        ' liên kết tới khóa chính của hai bảng ban đầu. Cặp khóa ngoại này có thể kết hợp tạo thành Composite Primary Key để tránh trùng lặp. Về câu hỏi điểm số, ',
      highlight2:
        'cột điểm số Grade nên được đặt trực tiếp trong bảng Enrollment này [Đoạn trích 2: Ví dụ cụ thể]',
      answerSuffix:
        ' bởi vì điểm số thuộc tính mô tả hành động một sinh viên cụ thể tham gia một khóa học cụ thể, không thể đặt riêng ở Student hay Course."',
      citation1: {
        badge: 'Đoạn trích 1 • Độ đúng kỹ thuật',
        score: '4.5 / 5.0',
        feedback:
          'Ứng viên giải thích chuẩn xác định nghĩa bảng trung gian (Junction table / Associative table) và cơ chế khóa ngoại.',
      },
      citation2: {
        badge: 'Đoạn trích 2 • Ví dụ cụ thể',
        score: '4.8 / 5.0',
        feedback:
          'Định vị đúng thuộc tính phụ thuộc vào mối quan hệ (relationship attribute). Ví dụ trực quan, dễ hiểu.',
      },
    },
    q2: {
      number: 2,
      title: 'Sự khác biệt giữa REST API và GraphQL',
      statusBadge: 'Chưa có trích dẫn hợp lệ',
      score: '3.2 / 5.0',
      topics: 'Chủ đề: API Architecture, Over-fetching, Under-fetching',
      prompt:
        '"Khi nào bạn nên chọn GraphQL thay vì RESTful truyền thống? Hãy phân tích bài toán over-fetching."',
      warningTitle: 'Không thể trích xuất đoạn đối soát',
      warningBody:
        'Ứng viên trả lời có ý nhưng câu từ ngắn rời rạc, bộ lọc AI không trích được đoạn liên tục đủ ngưỡng tin cậy (Confidence score < 0.60). Cần nghe lại audio ở mốc 14:20 hoặc bấm "Chấm lại báo cáo".',
    },
    q3: {
      number: 3,
      title: 'Cơ chế Transaction ACID và bài toán Deadlock',
      statusBadge: 'Không có nội dung tương ứng',
      score: '2.0 / 5.0',
      topics: 'Chủ đề: Database Concurrency & Locks',
      prompt:
        '"Hãy định nghĩa tính chất Isolation trong ACID và cách khắc phục khi xảy ra hiện tượng Deadlock giữa 2 transactions?"',
      missingTitle: 'Ứng viên bỏ trống luận điểm Deadlock',
      missingBody:
        'Ứng viên chỉ nhắc sơ qua về Isolation level (Read Committed) nhưng không trả lời giải pháp xử lý Deadlock (Retry, Lock Ordering). Do đó phần tiêu chí "Độ đúng kỹ thuật" và "Ví dụ" cho câu này bị trừ điểm nặng.',
    },
    q4: {
      number: 4,
      title: 'Xử lý N+1 Query Problem trong ORM',
      statusBadge: 'Đã hoàn thành • 4.5 / 5.0',
      topics: 'Chủ đề: Hibernate/JPA, Eager vs Lazy Loading, Eager Joins',
      prompt:
        '"Vấn đề N+1 query trong các ORM là gì và bạn giải quyết nó bằng kỹ thuật nào trong môi trường production?"',
      summaryAnswer:
        '"Ứng viên đã trả lời đầy đủ cách sử dụng JOIN FETCH hoặc kỹ thuật Batch Fetching để giảm số lượng query xuống còn 1-2 lần gọi cơ sở dữ liệu."',
    },
    q5: {
      number: 5,
      title: 'Thiết kế hệ thống Rate Limiter đơn giản (Token Bucket)',
      statusBadge: 'Câu hỏi bị bỏ qua',
      score: '-- / 5.0',
      topics: 'Chủ đề: System Design, Redis, Token Bucket Algorithm',
      prompt:
        '"Làm thế nào để xây dựng một Middleware Rate Limiting hạn chế 100 requests/phút cho từng User IP sử dụng Redis?"',
      skippedNote:
        'Phiên phỏng vấn kết thúc trước khi ứng viên tiến hành trả lời câu hỏi này. Không ghi nhận dữ liệu đánh giá.',
    },
  },
};

export type HistorySessionStatus =
  | 'completed'
  | 'ended_early'
  | 'in_progress'
  | 'grading_failed';

export interface HistorySessionRow {
  id: string;
  date: string;
  timeRange: string;
  role: string;
  level: 'Intern' | 'Fresher';
  answeredCount: number;
  totalCount: number;
  progressPercent: number;
  score: string | null;
  status: HistorySessionStatus;
}

export const PLACEHOLDER_HISTORY = {
  dateRange: '15/10/2025 – 24/10/2025',
  summarySubtitle:
    'Đánh giá định lượng từ hệ thống AI Mock Examiner qua 6 buổi thực hành thuật toán, kiến trúc backend và giao diện thực chiến.',
  roleFilters: ['Tất cả', 'Frontend', 'Backend', 'Fullstack'] as const,
  levelFilters: ['Tất cả', 'Intern', 'Fresher'] as const,
  latestCard: {
    label: 'Buổi gần nhất (24/10)',
    score: '3.8',
    delta: '+0.4',
    previousText: 'so với buổi trước (3.4)',
  },
  criteriaCard: {
    averageScore: '3.6',
    weakestText: 'Cần cải thiện: Cấu trúc & Diễn đạt (3.2/5.0)',
  },
  sessionsCard: {
    totalSessions: '6',
    avgCompletionText: '4.5 / 5.0 câu/buổi',
    completionPercent: '90%',
  },
  chartTitle: 'Xu hướng tiến bộ qua 6 buổi luyện tập',
  chartTooltip: {
    sessionLabel: 'Buổi 6 (24/10)',
    overall: '3.8 / 5.0',
    accuracy: '4.1',
    structure: '3.2',
    examples: '4.0',
  },
  chartXLabels: [
    { label: 'Buổi 1', date: '15/10', isLatest: false },
    { label: 'Buổi 2', date: '17/10', isLatest: false },
    { label: 'Buổi 3', date: '19/10', isLatest: false },
    { label: 'Buổi 4', date: '21/10', isLatest: false },
    { label: 'Buổi 5', date: '23/10', isLatest: false },
    { label: 'Buổi 6 (Mới)', date: '24/10', isLatest: true },
  ],
  sessions: [
    {
      id: 'DEV-8492',
      date: '24/10/2025',
      timeRange: '14:30 - 15:15',
      role: 'Backend Developer',
      level: 'Intern',
      answeredCount: 4,
      totalCount: 5,
      progressPercent: 80,
      score: '3.8',
      status: 'completed',
    },
    {
      id: 'DEV-8481',
      date: '23/10/2025',
      timeRange: '09:10 - 09:35',
      role: 'Frontend Developer',
      level: 'Intern',
      answeredCount: 3,
      totalCount: 5,
      progressPercent: 60,
      score: '3.2',
      status: 'ended_early',
    },
    {
      id: 'demo-in-progress',
      date: '22/10/2025',
      timeRange: '16:45 - Hiện tại',
      role: 'Backend Developer',
      level: 'Intern',
      answeredCount: 2,
      totalCount: 5,
      progressPercent: 40,
      score: null,
      status: 'in_progress',
    },
    {
      id: 'DEV-8455',
      date: '21/10/2025',
      timeRange: '20:00 - 20:50',
      role: 'Fullstack Developer',
      level: 'Fresher',
      answeredCount: 5,
      totalCount: 5,
      progressPercent: 100,
      score: null,
      status: 'grading_failed',
    },
  ] as HistorySessionRow[],
  paginationSummary: 'Hiển thị 4 trong tổng số 6 buổi phỏng vấn',
};
