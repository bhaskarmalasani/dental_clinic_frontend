"use client";

import { useMemo } from "react";
import { CaseForm } from "@/features/cases/CaseForm";
import { useScheduleFilters } from "@/features/schedule/ScheduleFiltersContext";
import { SidePanel, SidePanelContent, SidePanelHeader } from "@/components/ui/SidePanel";
import type { LabCase } from "@/types";

export function ScheduleCaseEditPanel({
  caseId,
  cases,
  open,
  onClose,
}: {
  caseId: string | null;
  cases: LabCase[];
  open: boolean;
  onClose: () => void;
}) {
  const { products } = useScheduleFilters();
  const labCase = useMemo(() => cases.find((c) => c.id === caseId) ?? null, [cases, caseId]);
  if (!labCase) return null;

  return (
    <SidePanel open={open} onClose={onClose} width="full">
      <SidePanelHeader
        title={`Edit Case — ${labCase.caseNumber}`}
        subtitle={`${labCase.patientName} · ${labCase.productName}`}
        onClose={onClose}
      />
      <SidePanelContent sx={{ px: { xs: 1.5, sm: 2.5 }, minWidth: 0 }}>
        <CaseForm
          key={labCase.id}
          mode="edit"
          initialCase={labCase}
          embedded
          catalogProducts={products}
          onCancel={onClose}
        />
      </SidePanelContent>
    </SidePanel>
  );
}
