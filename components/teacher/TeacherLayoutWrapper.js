// components/teacher/TeacherLayoutWrapper.js
import TeacherNav from "@/components/TeacherNav";

export default function TeacherLayoutWrapper({ children }) {
  return (
    <div className="min-h-screen algora-ambient-bg flex flex-col md:flex-row antialiased text-[var(--text)]">
      {/* Sidebar Responsive Desktop & Mobile Drawer */}
      <TeacherNav />

      {/* Konten Utama Desktop (md:pl-64) */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-64">
        {children}
      </div>
    </div>
  );
}
