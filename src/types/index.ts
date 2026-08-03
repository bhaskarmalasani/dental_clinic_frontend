export type LabLocation = 1 | 2;
export type Priority = "standard" | "urgent" | "rush" | "vip" | "same_day";

export type CaseStatus =
  | "not_started"
  | "in_progress_model"
  | "in_progress_design"
  | "in_progress_manufacturing"
  | "in_progress_ceramics"
  | "in_process_quality_check"
  | "ready_for_dispatch"
  | "completed";

export type ImpressionType = "digital" | "analog";

export type RedoType = "no" | "modification" | "shade_change" | "complete_remake";

export type YesNo = "yes" | "no";

export type ComponentsOrdered = "yes" | "no" | "na";

export type NotificationType =
  | "case_created"
  | "case_due_soon"
  | "case_overdue"
  | "case_ready_for_dispatch"
  | "components_order_reminder"
  | "component_eta_reminder";

export interface AppNotification {
  id: string;
  userId: string;
  caseId: string;
  type: NotificationType;
  title: string;
  message: string;
  dedupKey: string;
  metadata?: {
    caseNumber?: string;
    patientName?: string;
    dentistName?: string;
    dueDate?: string;
    componentName?: string;
    orderEta?: string;
    componentId?: string;
  };
  readAt?: string;
  createdAt: string;
}

export type UserRole = "admin" | "manager" | "technician";

export interface Dentist {
  id: string;
  name: string;
  practiceName: string;
  contactPerson: string;
  phone: string;
  email: string;
  avatar?: string;
  location: LabLocation;
}

export type TechDepartment = "digital" | "ceramic";

export type AvailabilityType = "leave" | "half_day" | "holiday";

export interface TechnicianAvailabilityEvent {
  id: number;
  labId: number;
  userId: string | null;
  type: AvailabilityType;
  startDate: string;
  endDate: string;
  hours: number | null;
  reason: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  lab: LabLocation;
  department?: TechDepartment;
  active: boolean;
  avatar?: string;
  /** Daily working hours (technicians). */
  hoursPerDay?: number;
  /** ISO weekdays 1=Mon … 7=Sun */
  workingDays?: number[];
  minWeeklyHours?: number | null;
}

export interface CaseAttachment {
  id: string;
  fileName: string;
  fileUrl: string;
  fileType?: string;
  fileSize?: number;
  uploadedByName?: string;
  createdAt: string;
}

export interface CaseComponentItem {
  id: string;
  name: string;
  orderEta: string;
}

export interface WorkflowStageLog {
  stage: CaseStatus;
  completedAt: string;
  completedBy: string;
}

export interface CaseNote {
  id: string;
  author: string;
  message: string;
  createdAt: string;
}

export interface LabCase {
  id: string;
  caseNumber: string;
  lab: LabLocation;
  dentistId: string;
  dentistName: string;
  practiceName: string;
  patientName: string;
  patientPhone?: string;
  patientEmail?: string;
  productId: string;
  productName: string;
  units: number;
  teeth: number[];
  priority: Priority;
  status: CaseStatus;
  dateReceived: string;
  dueDate: string;
  fitDate?: string;
  shade?: string;
  stumpShade?: string;
  impressionType?: ImpressionType;
  notes?: string;
  dentistCaseNotes?: CaseNote[];
  internalNotes?: string;
  patientShadeTaking?: YesNo;
  patientShadeDate?: string;
  componentsRequired?: YesNo;
  componentsOrdered?: ComponentsOrdered;
  componentsOrderEta?: string;
  componentItems?: CaseComponentItem[];
  redoType?: RedoType;
  deliveryMethod?: "hand" | "courier";
  trackingNumber?: string;
  digitalTechnicianId?: string;
  digitalTechnicianName?: string;
  ceramicTechnicianId?: string;
  ceramicTechnicianName?: string;
  isRemake: boolean;
  designHoursRequired: number;
  ceramicHoursRequired: number;
  modelHoursRequired?: number;
  millingHoursRequired?: number;
  qcHoursRequired?: number;
  modelDate?: string;
  millingDate?: string;
  qcDate?: string;
  designStartDate?: string;
  ceramicStartDate?: string;
  deliveryDate?: string;
  workflowTechnicians?: import("@/config/workflow").WorkflowStepTechnicians;
  workflowLog?: WorkflowStageLog[];
  caseNotes: CaseNote[];
  attachments?: CaseAttachment[];
  jobRows?: CaseJobRow[];
}

export interface CaseJobRow {
  id: string;
  teeth: string;
  units: number;
  productId: string;
  productName?: string;
  shade: string;
  stumpShade: string;
  notes: string;
}

