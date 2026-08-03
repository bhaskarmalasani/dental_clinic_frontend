import { CasesDataScope } from "@/components/providers/CasesDataScope";
import { CaseEditPage } from "@/features/cases/CaseEditPage";

export default function Page() {
  return (
    <CasesDataScope>
      <CaseEditPage />
    </CasesDataScope>
  );
}
