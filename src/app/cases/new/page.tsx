import { CasesDataScope } from "@/components/providers/CasesDataScope";
import { CaseNewPage } from "@/features/cases/CaseNewPage";

export default function Page() {
  return (
    <CasesDataScope>
      <CaseNewPage />
    </CasesDataScope>
  );
}
