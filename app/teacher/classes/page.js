import TeacherLayoutWrapper from "@/components/teacher/TeacherLayoutWrapper";
import ClassesPage from "@/components/teacher/classes/ClassesPage";

export default function Page() {
  return (
    <TeacherLayoutWrapper>
      <ClassesPage />
    </TeacherLayoutWrapper>
  );
}
