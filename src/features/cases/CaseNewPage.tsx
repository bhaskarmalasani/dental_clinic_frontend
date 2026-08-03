"use client";

import { useRouter } from "next/navigation";
import { CaseForm } from "@/features/cases/CaseForm";

export function CaseNewPage() {
  const router = useRouter();

  return (
    <CaseForm
      mode="create"
      onCancel={() => router.back()}
      onCreateSuccess={() => router.push("/cases")}
    />
  );
}
