import TeacherLayoutWrapper from "@/components/teacher/TeacherLayoutWrapper";
import StudentsPage from "@/components/teacher/students/StudentsPage";

export default function Page() {
  return (
    <TeacherLayoutWrapper>
      <StudentsPage />
    </TeacherLayoutWrapper>
  );
}
