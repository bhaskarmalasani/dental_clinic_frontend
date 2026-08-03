import { CasesDataScope } from "@/components/providers/CasesDataScope";
import { ScheduleCapacityPage } from "@/features/schedule/ScheduleCapacityPage";

export default function Page() {
  return (
    <CasesDataScope>
      <ScheduleCapacityPage />
    </CasesDataScope>
  );
}
