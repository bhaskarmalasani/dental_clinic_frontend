"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Button from "@mui/material/Button";
import { DataLoader } from "@/components/ui/DataLoader";
import { CaseForm } from "@/features/cases/CaseForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { useGetCaseQuery } from "@/store/api/casesApi";

export function CaseEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: labCase, isLoading } = useGetCaseQuery(params.id, {
    skip: !params.id,
    refetchOnMountOrArgChange: true,
  });

  const formHydrateKey = labCase
    ? [
        labCase.id,
        labCase.modelDate ?? "",
        labCase.designStartDate ?? "",
        labCase.millingDate ?? "",
        labCase.ceramicStartDate ?? "",
        labCase.qcDate ?? "",
        labCase.deliveryDate ?? "",
        labCase.status,
        JSON.stringify(labCase.workflowTechnicians ?? {}),
        labCase.digitalTechnicianId ?? "",
        labCase.ceramicTechnicianId ?? "",
      ].join("|")
    : params.id;

  useEffect(() => {
    if (isLoading || !params.id) return;
    if (!labCase) {
      router.replace("/cases");
    }
  }, [labCase, params.id, router, isLoading]);

  if (isLoading || !labCase) {
    return <DataLoader centered size="lg" />;
  }

  return (
    <>
      <PageHeader
        title={`Edit ${labCase.caseNumber}`}
        description={`${labCase.patientName} · ${labCase.productName}`}
        action={
          <Link href={`/cases/${labCase.id}`} style={{ textDecoration: "none" }}>
            <Button variant="text" size="small" startIcon={<ArrowBackIcon />}>
              Back to Case
            </Button>
          </Link>
        }
      />
      <CaseForm
        key={formHydrateKey}
        mode="edit"
        initialCase={labCase}
        onCancel={() => router.push(`/cases/${labCase.id}`)}
      />
    </>
  );
}
