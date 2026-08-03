import { CasesDataScope } from "@/components/providers/CasesDataScope";
import { WorkloadPage } from "@/features/workload/WorkloadPage";

export default function Page() {
  return (
    <CasesDataScope>
      <WorkloadPage />
    </CasesDataScope>
  );
}
