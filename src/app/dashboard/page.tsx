import { CasesDataScope } from "@/components/providers/CasesDataScope";
import { DashboardPage } from "@/features/dashboard/DashboardPage";

export default function Page() {
  return (
    <CasesDataScope>
      <DashboardPage />
    </CasesDataScope>
  );
}
