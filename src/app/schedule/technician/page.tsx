import { CasesDataScope } from "@/components/providers/CasesDataScope";
import { ScheduleTechnicianPage } from "@/features/schedule/ScheduleTechnicianPage";

export default function Page() {
  return (
    <CasesDataScope>
      <ScheduleTechnicianPage />
    </CasesDataScope>
  );
}
