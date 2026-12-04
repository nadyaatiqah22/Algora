import TeacherLayoutWrapper from "@/components/teacher/TeacherLayoutWrapper";
import AttemptDetailPage from "@/components/teacher/attempts/detail/AttemptDetailPage";

export default function Page({ params }) {
  return (
    <TeacherLayoutWrapper>
      <AttemptDetailPage params={params} />
    </TeacherLayoutWrapper>
  );
}
