import type { ImpressionType, TechDepartment } from "@/types";

/** Production workflow steps (excluding booked-in / order_received). */
export type WorkflowStep = "model" | "design" | "milling" | "ceramic" | "qc" | "dispatch";

export const WORKFLOW_STEP_LABELS: Record<WorkflowStep, string> = {
  model: "Model Date",
  design: "Design Date",
  milling: "Manufacturing Date",
  ceramic: "Ceramics Date",
  qc: "Quality Check Date",
  dispatch: "Delivery Date",
};

export const WORKFLOW_STEP_TECHNICIAN_LABELS: Record<WorkflowStep, string> = {
  model: "Model Technician",
  design: "Design Technician",
  milling: "Manufacturing Technician",
  ceramic: "Ceramic Technician",
  qc: "Quality Check Technician",
  dispatch: "Delivery Technician",
};

export const WORKFLOW_STEP_NAMES: Record<WorkflowStep, string> = {
  model: "Model",
  design: "Design",
  milling: "Manufacturing",
  ceramic: "Ceramic",
  qc: "Quality Check",
  dispatch: "Delivery",
};

/** Steps shown on the case entry production schedule (delivery date is on case information). */
export const CASE_PRODUCTION_SCHEDULE_STEPS: WorkflowStep[] = [
  "model",
  "design",
  "milling",
  "ceramic",
  "qc",
];

/** Forward production order after case is booked in. */
export function getWorkflowStepOrder(impressionType: ImpressionType | ""): WorkflowStep[] {
  const tail: WorkflowStep[] = ["milling", "ceramic", "qc", "dispatch"];
  if (impressionType === "digital") {
    return ["design", "model", ...tail];
  }
  return ["model", "design", ...tail];
}

export interface ProductStepHours {
  modelHours: number;
  designHours: number;
  millingHours: number;
  ceramicHours: number;
  qcHours: number;
}

export interface WorkflowTechnicianAssignment {
  id: string;
  name: string;
}

export type WorkflowStepTechnicians = Partial<Record<WorkflowStep, WorkflowTechnicianAssignment>>;

export type WorkflowStepTechnicianIds = Partial<Record<WorkflowStep, string>>;

/** Department for a step — capacity totals only; does not restrict technician assignment. */
export function workflowStepDepartment(step: WorkflowStep): TechDepartment | null {
  if (step === "model" || step === "design" || step === "milling") return "digital";
  if (step === "ceramic" || step === "qc") return "ceramic";
  return null;
}

export const EMPTY_STEP_HOURS: ProductStepHours = {
  modelHours: 0,
  designHours: 0,
  millingHours: 0,
  ceramicHours: 0,
  qcHours: 0,
};

export function sumStepHours(a: ProductStepHours, b: ProductStepHours): ProductStepHours {
  return {
    modelHours: a.modelHours + b.modelHours,
    designHours: a.designHours + b.designHours,
    millingHours: a.millingHours + b.millingHours,
    ceramicHours: a.ceramicHours + b.ceramicHours,
    qcHours: a.qcHours + b.qcHours,
  };
}
