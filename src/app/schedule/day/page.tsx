import { CasesDataScope } from "@/components/providers/CasesDataScope";
import { DayCalendarPage } from "@/features/schedule/DayCalendarPage";

export default function Page() {
  return (
    <CasesDataScope>
      <DayCalendarPage />
    </CasesDataScope>
  );
}
