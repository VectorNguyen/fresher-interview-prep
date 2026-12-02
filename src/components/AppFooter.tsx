export function AppFooter() {
  return (
    <footer className="w-full bg-surface-container-low">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="space-y-1">
          <p className="font-headline-sm text-headline-sm text-on-surface">
            DevMock Vietnam
          </p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            © 2024 DevMock. Nền tảng luyện tập phỏng vấn thuật toán &amp; hệ
            thống dành cho kỹ sư phần mềm trẻ.
          </p>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant max-w-md text-right sm:block hidden">
          Hệ thống tự động đánh giá mô phỏng theo tiêu chuẩn vòng kỹ thuật Coding
          &amp; System Design.
        </p>
      </div>
    </footer>
  );
}
