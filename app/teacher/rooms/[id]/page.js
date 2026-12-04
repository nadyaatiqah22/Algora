import TeacherLayoutWrapper from "@/components/teacher/TeacherLayoutWrapper";
import RoomDetailPage from "@/components/teacher/rooms/detail/RoomDetailPage";

export default function Page({ params }) {
  return (
    <TeacherLayoutWrapper>
      <RoomDetailPage params={params} />
    </TeacherLayoutWrapper>
  );
}
