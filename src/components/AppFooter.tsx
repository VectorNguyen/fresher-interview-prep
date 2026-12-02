export function AppFooter() {
  return (
    <footer className="w-full bg-surface-container-low">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="space-y-1">
          <p className="font-headline-sm text-headline-sm text-on-surface">DevMock</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Luyện phỏng vấn kỹ thuật bằng văn bản cho sinh viên IT ứng tuyển Intern/Fresher.
          </p>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant max-w-md text-right sm:block hidden">
          Chấm điểm theo rubric: Độ đúng kỹ thuật (50%), Cấu trúc trình bày (25%), Ví dụ cụ thể (25%).
        </p>
      </div>
    </footer>
  );
}
