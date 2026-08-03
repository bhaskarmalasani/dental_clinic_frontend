"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Grid from "@mui/material/Grid";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import {
  CaseComponentRows,
  CaseJobRows,
} from "@/features/cases/CaseFormRows";
import {
  createComponentRow,
  createJobRow,
  type CaseComponentRow,
  type CaseJobRow,
} from "@/lib/cases";
import { NoteThread, type NoteThreadHandle } from "@/features/cases/NoteThread";
import { WeekdayDateField } from "@/components/ui/WeekdayDateField";
import { Card, CardContent } from "@/components/ui/Card";
import {
  COMPONENTS_ORDERED_OPTIONS,
  IMPRESSION_OPTIONS,
  REDO_OPTIONS,
  YES_NO_OPTIONS,
} from "@/config/case-entry-options";
import { PRIORITY_OPTIONS } from "@/config/constants";
import { CASE_PRODUCTION_SCHEDULE_STEPS, WORKFLOW_STEP_LABELS, WORKFLOW_STEP_TECHNICIAN_LABELS, type WorkflowStep } from "@/config/workflow";
import {
  calcJobLegacyDeptHours,
  calcJobStepDays,
  calcJobStepHours,
  areWorkflowTechniciansComplete,
  areWorkflowDatesComplete,
  areJobRowsTeethAndQtyComplete,
  enrichWorkflowTechnicianIds,
  formValuesToCasePatch,
  getCaseNumberValidationError,
  getDateOnOrAfterOrderDateError,
  labCaseToFormValues,
} from "@/lib/cases";
import {
  availabilityRangeFromDates,
  availableTechniciansOnDate,
  getWorkflowTechnicianAvailabilityIssues,
  type CommittedBookedHoursResolver,
} from "@/lib/schedule/technicianAvailability";
import { bookedHoursForTechByAssignment } from "@/lib/schedule/capacity";
import {
  applyScheduleSuggestionToWorkflowDates,
  calcWorkflowDatesFromProductDays,
  getDeliveryDateScheduleError,
  getOrderDeliveryRangeError,
  getWorkflowScheduleRangeErrors,
  hasWorkflowScheduleRangeErrors,
  isWorkflowScheduleBetweenOrderAndDelivery,
  totalProductScheduleDays,
  type WorkflowStepDates,
} from "@/lib/schedule/workflowDates";
import { getCaseNumberPlaceholder } from "@/config/lab";
import type { WorkflowStepTechnicianIds } from "@/config/workflow";
import { caseAttachmentUrl, formatFileSize } from "@/store/api/casesApi";
import { getEmailValidationError, getPhoneValidationError, sanitizePhoneInput } from "@/lib/validation/contact";
import { createId, getTodayIso } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useCases } from "@/providers/cases-provider";
import { useLabSettings } from "@/providers/lab-settings-provider";
import { useUserAccount } from "@/providers/user-account-provider";
import { useDentists } from "@/store/hooks/useDentists";
import { useListProductsQuery, useUsers, useListAvailabilityQuery } from "@/store";
import { rtkQueryErrorMessage } from "@/store/types";
import type { CaseAttachment, CaseNote, CaseStatus, ComponentsOrdered, ImpressionType, LabCase, RedoType, YesNo } from "@/types";
import type { Product } from "@/config/products";
import { CaseStatusSelect } from "@/features/cases/CaseStatus";

function FormSubheading({ children, sx }: { children: React.ReactNode; sx?: object }) {
  return (
    <Typography
      variant="subtitle2"
      color="text.secondary"
      sx={{ fontWeight: 600, mb: 1.5, ...sx }}
    >
      {children}
    </Typography>
  );
}

function FormSection({
  title,
  description,
  children,
  showDivider = true,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  showDivider?: boolean;
}) {
  return (
    <Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: description ? 0.5 : 1.5 }}>
        {title}
      </Typography>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          {description}
        </Typography>
      )}
      {children}
      {showDivider && <Divider sx={{ mt: 3 }} />}
    </Box>
  );
}

function calcTurnaroundDays(orderDate: string, dueDate: string): number | null {
  if (!orderDate || !dueDate) return null;
  const start = new Date(orderDate + "T12:00:00");
  const end = new Date(dueDate + "T12:00:00");
  const days = Math.round((end.getTime() - start.getTime()) / 86400000);
  return days >= 0 ? days : null;
}

function TechnicianSelect({
  label,
  value,
  options,
  onChange,
  disabled,
  loading,
  helperText,
  required,
  error,
  hasDate = true,
  technicianLookup = [],
}: {
  label: string;
  value: string;
  options: { id: string; name: string }[];
  onChange: (id: string) => void;
  disabled?: boolean;
  loading?: boolean;
  helperText?: string;
  required?: boolean;
  error?: boolean;
  /** False when the workflow step date is not set yet. */
  hasDate?: boolean;
  /** Full technician list — used to show the name when the selected id is no longer available. */
  technicianLookup?: { id: string; name: string }[];
}) {
  const availableIds = new Set(options.map((t) => t.id));
  const selectedUnavailable = hasDate && !loading && !!value && !availableIds.has(value);
  const noOptions = hasDate && !loading && options.length === 0 && !value;

  const resolvedHelperText = loading
    ? "Loading technicians..."
    : selectedUnavailable
      ? "Selected technician is not available on this date"
      : error
        ? "Technician is required"
        : noOptions
          ? "No technician available on this date"
          : helperText;

  return (
    <TextField
      fullWidth
      size="small"
      select
      required={required}
      error={error || (required && noOptions) || selectedUnavailable}
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled || loading}
      helperText={resolvedHelperText}
      slotProps={{
        inputLabel: { shrink: true },
        select: {
          displayEmpty: true,
          renderValue: (selected) => {
            const id = selected as string;
            if (!id) {
              return (
                <Typography
                  variant="body2"
                  color={noOptions || selectedUnavailable ? "warning.main" : "text.secondary"}
                  noWrap
                  sx={{ fontWeight: noOptions || selectedUnavailable ? 600 : 400 }}
                >
                  {selectedUnavailable ? "Technician not available" : emptyLabelFor(noOptions)}
                </Typography>
              );
            }
            return (
              options.find((t) => t.id === id)?.name ??
              technicianLookup.find((t) => t.id === id)?.name ??
              id
            );
          },
        },
      }}
    >
      <MenuItem value="" disabled sx={{ display: noOptions ? undefined : "none" }}>
        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: "italic" }}>
          No technician available
        </Typography>
      </MenuItem>
      {options.map((t) => (
        <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>
      ))}
    </TextField>
  );
}

function emptyLabelFor(noOptions: boolean) {
  return noOptions ? "No technician available" : "Select Technician...";
}

export function CaseForm({
  mode,
  initialCase,
  onSave,
  onCancel,
  onCreateSuccess,
  embedded = false,
  catalogProducts,
}: {
  mode: "create" | "edit";
  initialCase?: LabCase;
  onSave?: (patch: Partial<LabCase>) => void;
  onCancel?: () => void;
  onCreateSuccess?: (caseId: string) => void;
  embedded?: boolean;
  /** Pre-loaded product catalog (e.g. from schedule context) to avoid duplicate API calls. */
  catalogProducts?: Product[];
}) {
  const { account } = useUserAccount();
  const { user } = useAuth();
  const {
    addCase,
    cases,
    updateCaseFromForm,
    uploadCaseAttachments,
    deleteCaseAttachment,
    products: providerProducts,
    productsLoading: providerProductsLoading,
    productsError: providerProductsError,
    productsFromProvider,
  } = useCases();
  const { data: localProductsData, isLoading: localProductsLoading, error: localProductsError } =
    useListProductsQuery({ page: 0, limit: 200 }, {
      skip: productsFromProvider || catalogProducts != null || !user,
    });
  const products = catalogProducts ?? (productsFromProvider ? providerProducts : (localProductsData?.products ?? []));
  const productsLoading =
    catalogProducts != null ? false : productsFromProvider ? providerProductsLoading : localProductsLoading;
  const productsError =
    catalogProducts != null
      ? null
      : productsFromProvider
        ? providerProductsError
        : localProductsError
          ? rtkQueryErrorMessage(localProductsError, "Failed to load products")
          : null;
  const { config: labConfig } = useLabSettings();
  const { getTechnicians, loading: usersLoading, error: usersError } = useUsers();
  const { dentists, loading: dentistsLoading, error: dentistsError } = useDentists({ page: 0, limit: 200 });
  const lab = initialCase?.lab ?? user?.lab ?? 1;

  const createNote = (message: string): CaseNote => ({
    id: createId(),
    author: account.name,
    message,
    createdAt: new Date().toISOString(),
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedAttachments, setSavedAttachments] = useState<CaseAttachment[]>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  const [orderDate, setOrderDate] = useState(() => (mode === "create" ? getTodayIso() : ""));
  const allTechnicians = useMemo(() => getTechnicians(lab), [getTechnicians, lab]);
  const labCases = useMemo(() => cases.filter((c) => c.lab === lab), [cases, lab]);
  const getCommittedBookedHours = useMemo<CommittedBookedHoursResolver>(
    () => (tech, date) => {
      const casesForHours =
        mode === "edit" && initialCase
          ? labCases.filter((c) => c.id !== initialCase.id)
          : labCases;
      return bookedHoursForTechByAssignment(casesForHours, tech, date, labConfig);
    },
    [labCases, labConfig, mode, initialCase],
  );

  const [dentistId, setDentistId] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientEmail, setPatientEmail] = useState("");
  const [caseNumber, setCaseNumber] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [fitDate, setFitDate] = useState("");
  const [priority, setPriority] = useState("standard");
  const [status, setStatus] = useState<CaseStatus>("not_started");
  const [impressionType, setImpressionType] = useState<ImpressionType | "">("");
  const [workflowDates, setWorkflowDates] = useState<WorkflowStepDates>({});
  const [workflowTechnicianIds, setWorkflowTechnicianIds] = useState<WorkflowStepTechnicianIds>({});
  const manualWorkflowStepsRef = useRef(new Set<WorkflowStep>());
  const skipNextAutoScheduleRef = useRef(mode === "edit");
  const [deliveryMethod, setDeliveryMethod] = useState<"hand" | "courier">("hand");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [redoType, setRedoType] = useState<RedoType>("no");
  const [patientShadeTaking, setPatientShadeTaking] = useState<YesNo>("no");
  const [patientShadeDate, setPatientShadeDate] = useState("");
  const [componentsRequired, setComponentsRequired] = useState<YesNo>("no");
  const [componentsOrdered, setComponentsOrdered] = useState<ComponentsOrdered>("no");
  const [componentRows, setComponentRows] = useState<CaseComponentRow[]>([]);
  const [dentistNotes, setDentistNotes] = useState<CaseNote[]>([]);
  const [internalNotes, setInternalNotes] = useState<CaseNote[]>([]);
  const [jobRows, setJobRows] = useState<CaseJobRow[]>(() => [createJobRow()]);
  const dentistNotesRef = useRef<NoteThreadHandle>(null);
  const internalNotesRef = useRef<NoteThreadHandle>(null);
  const hydratedCaseIdRef = useRef<string | null>(null);
  const techniciansEnrichedRef = useRef<string | null>(null);

  const derivedEditValues = useMemo(
    () => (mode === "edit" && initialCase ? labCaseToFormValues(initialCase) : null),
    [mode, initialCase],
  );

  useEffect(() => {
    if (!derivedEditValues || !initialCase) return;
    if (hydratedCaseIdRef.current === initialCase.id) return;
    hydratedCaseIdRef.current = initialCase.id;
    techniciansEnrichedRef.current = null;

    const v = derivedEditValues;
    setDentistId(v.dentistId);
    setPatientName(v.patientName);
    setPatientPhone(sanitizePhoneInput(v.patientPhone));
    setPatientEmail(v.patientEmail);
    setCaseNumber(v.caseNumber);
    setOrderDate(v.orderDate);
    setDueDate(v.dueDate);
    setFitDate(v.fitDate);
    setPriority(v.priority);
    setStatus(v.status);
    setImpressionType(v.impressionType);
    setWorkflowDates(v.workflowDates);
    setWorkflowTechnicianIds(
      allTechnicians.length > 0
        ? enrichWorkflowTechnicianIds(initialCase, v.workflowTechnicianIds, allTechnicians)
        : v.workflowTechnicianIds,
    );
    manualWorkflowStepsRef.current = new Set(
      (Object.entries(v.workflowDates) as [WorkflowStep, string | undefined][])
        .filter(([, value]) => Boolean(value?.trim()))
        .map(([step]) => step),
    );
    skipNextAutoScheduleRef.current = true;
    setDeliveryMethod(v.deliveryMethod);
    setTrackingNumber(v.trackingNumber);
    setRedoType(v.redoType);
    setPatientShadeTaking(v.patientShadeTaking);
    setPatientShadeDate(v.patientShadeDate);
    setComponentsRequired(v.componentsRequired);
    setComponentsOrdered(v.componentsOrdered);
    setComponentRows(v.componentRows);
    setDentistNotes(v.dentistNotes);
    setInternalNotes(v.internalNotes);
    setJobRows(v.jobRows);
    setSavedAttachments(initialCase.attachments ?? []);
    setPendingFiles([]);
  }, [derivedEditValues, initialCase]);

  const jobProducts = products;

  const stepHours = useMemo(() => calcJobStepHours(jobRows, jobProducts), [jobRows, jobProducts]);
  const totalLabourHours =
    stepHours.modelHours +
    stepHours.designHours +
    stepHours.millingHours +
    stepHours.ceramicHours +
    stepHours.qcHours;
  const stepDays = useMemo(() => calcJobStepDays(jobRows, jobProducts), [jobRows, jobProducts]);
  const legacyHours = useMemo(() => calcJobLegacyDeptHours(jobRows, jobProducts), [jobRows, jobProducts]);

  const deliveryDate = workflowDates.dispatch ?? "";
  const scheduleDeliveryDate = deliveryDate || dueDate;

  const availabilityRange = useMemo(
    () =>
      availabilityRangeFromDates([
        orderDate,
        dueDate,
        deliveryDate,
        ...CASE_PRODUCTION_SCHEDULE_STEPS.map((step) => workflowDates[step]),
      ]),
    [orderDate, dueDate, deliveryDate, workflowDates],
  );

  const { data: availabilityEvents = [], isLoading: availabilityLoading } = useListAvailabilityQuery(
    availabilityRange ?? { from: "", to: "" },
    { skip: !availabilityRange },
  );

  const scheduleSuggestion = useMemo(() => {
    const anchor = deliveryDate || dueDate;
    if (!anchor || !orderDate || !jobRows.some((row) => row.productId)) {
      return null;
    }
    if (totalProductScheduleDays(stepDays) <= 0) {
      return null;
    }
    return calcWorkflowDatesFromProductDays(anchor, orderDate, stepDays, labConfig, {
      cases: labCases,
      stepHours,
      excludeCaseId: mode === "edit" ? initialCase?.id : undefined,
      technicians: allTechnicians,
      events: availabilityEvents,
    });
  }, [deliveryDate, dueDate, orderDate, stepDays, jobRows, labConfig, labCases, stepHours, mode, initialCase?.id, allTechnicians, availabilityEvents]);

  const workflowScheduleWarningMessage = useMemo(() => {
    if (!scheduleSuggestion?.insufficient) return null;
    if (scheduleSuggestion.scheduledFromOrder) {
      if (isWorkflowScheduleBetweenOrderAndDelivery(workflowDates, orderDate, scheduleDeliveryDate)) {
        return null;
      }
      return "Not enough working days before delivery — set each production step date manually between the order and delivery dates, or extend the delivery date.";
    }
    return "Not enough days between order and delivery for this product schedule (busy days are skipped). Dates are suggested — adjust manually if needed.";
  }, [scheduleSuggestion, workflowDates, orderDate, scheduleDeliveryDate]);

  useEffect(() => {
    if (skipNextAutoScheduleRef.current) {
      skipNextAutoScheduleRef.current = false;
      return;
    }

    if (!scheduleSuggestion) {
      return;
    }

    setWorkflowDates((prev) =>
      applyScheduleSuggestionToWorkflowDates(
        scheduleSuggestion,
        prev,
        manualWorkflowStepsRef.current,
      ),
    );
  }, [scheduleSuggestion]);

  useEffect(() => {
    if (mode !== "edit" || !initialCase || usersLoading || allTechnicians.length === 0) return;
    if (techniciansEnrichedRef.current === initialCase.id) return;
    techniciansEnrichedRef.current = initialCase.id;
    setWorkflowTechnicianIds((prev) =>
      enrichWorkflowTechnicianIds(initialCase, prev, allTechnicians),
    );
  }, [mode, initialCase, allTechnicians, usersLoading]);

  useEffect(() => {
    if (usersLoading || allTechnicians.length === 0) return;

    setWorkflowTechnicianIds((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const step of CASE_PRODUCTION_SCHEDULE_STEPS) {
        const id = next[step];
        const stepDate = workflowDates[step];
        if (!id || !stepDate) continue;
        const available = availableTechniciansOnDate(
          allTechnicians,
          stepDate,
          labConfig,
          availabilityEvents,
          getCommittedBookedHours,
        );
        if (!available.some((t) => t.id === id)) {
          delete next[step];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [usersLoading, allTechnicians.length, workflowDates, availabilityEvents, labConfig, getCommittedBookedHours]);

  const formCatalog = useMemo(
    () => ({
      dentists,
      products: jobProducts,
      technicians: allTechnicians,
    }),
    [dentists, jobProducts, allTechnicians],
  );

  const handleWorkflowTechnicianChange = (step: WorkflowStep, value: string) => {
    setWorkflowTechnicianIds((prev) => {
      const next = { ...prev };
      if (value) next[step] = value;
      else delete next[step];
      return next;
    });
  };

  const handleDeliveryDateChange = (value: string) => {
    manualWorkflowStepsRef.current.delete("dispatch");
    setWorkflowDates((prev) => ({ ...prev, dispatch: value }));
  };

  const handleWorkflowDateChange = (step: WorkflowStep, value: string) => {
    if (value) manualWorkflowStepsRef.current.add(step);
    else manualWorkflowStepsRef.current.delete(step);
    setWorkflowDates((prev) => ({ ...prev, [step]: value }));

    setWorkflowTechnicianIds((prev) => {
      const currentId = prev[step];
      if (!currentId) return prev;
      if (!value?.trim()) {
        const next = { ...prev };
        delete next[step];
        return next;
      }
      if (allTechnicians.length === 0) return prev;
      const available = availableTechniciansOnDate(
        allTechnicians,
        value,
        labConfig,
        availabilityEvents,
        getCommittedBookedHours,
      );
      if (available.some((t) => t.id === currentId)) return prev;
      const next = { ...prev };
      delete next[step];
      return next;
    });
  };

  const dentist = dentists.find((d) => d.id === dentistId);
  const turnaroundDays = calcTurnaroundDays(orderDate, dueDate);
  const showComponentItems = componentsRequired === "yes" && componentsOrdered === "yes";
  const componentsComplete =
    !showComponentItems ||
    (componentRows.length > 0 && componentRows.every((row) => row.name.trim() && row.orderEta));

  const patientPhoneError = getPhoneValidationError(patientPhone);
  const patientEmailError = getEmailValidationError(patientEmail);
  const caseNumberError = useMemo(
    () =>
      mode === "create"
        ? getCaseNumberValidationError(caseNumber, cases, lab)
        : null,
    [mode, caseNumber, cases, lab],
  );
  const dueDateError = useMemo(
    () => getDateOnOrAfterOrderDateError(dueDate, orderDate, "Due date"),
    [dueDate, orderDate],
  );
  const fitDateError = useMemo(
    () => getDateOnOrAfterOrderDateError(fitDate, orderDate, "Fit date"),
    [fitDate, orderDate],
  );
  const deliveryDateRangeError = useMemo(
    () => getDeliveryDateScheduleError(deliveryDate, workflowDates, orderDate),
    [deliveryDate, workflowDates, orderDate],
  );
  const orderDeliveryRangeError = useMemo(
    () => getOrderDeliveryRangeError(orderDate, deliveryDate),
    [orderDate, deliveryDate],
  );
  const workflowStepDateErrors = useMemo(
    () => getWorkflowScheduleRangeErrors(workflowDates, orderDate, deliveryDate),
    [workflowDates, orderDate, deliveryDate],
  );
  const workflowScheduleRangeInvalid = hasWorkflowScheduleRangeErrors(
    workflowDates,
    orderDate,
    deliveryDate,
  );

  const orderDateMissing = submitAttempted && !orderDate;
  const deliveryDateMissing = submitAttempted && !deliveryDate.trim();
  const orderDateError = orderDateMissing
    ? "Order date is required"
    : orderDeliveryRangeError;
  const deliveryDateError = deliveryDateMissing
    ? "Delivery date is required"
    : deliveryDateRangeError;

  const workflowTechniciansComplete = areWorkflowTechniciansComplete(workflowTechnicianIds);
  const workflowDatesComplete = areWorkflowDatesComplete(workflowDates);
  const jobRowsTeethQtyComplete = areJobRowsTeethAndQtyComplete(jobRows);

  const workflowAvailabilityIssues = useMemo(
    () =>
      availabilityLoading
        ? []
        : getWorkflowTechnicianAvailabilityIssues(
            CASE_PRODUCTION_SCHEDULE_STEPS,
            workflowDates,
            workflowTechnicianIds,
            allTechnicians,
            labConfig,
            availabilityEvents,
            getCommittedBookedHours,
          ),
    [
      availabilityLoading,
      workflowDates,
      workflowTechnicianIds,
      allTechnicians,
      labConfig,
      availabilityEvents,
      getCommittedBookedHours,
    ],
  );

  const workflowAvailabilityBlocksSave = workflowAvailabilityIssues.length > 0;

  const scheduleBlocksSave = Boolean(workflowScheduleWarningMessage);

  const isValid =
    !!dentistId &&
    !!patientName &&
    !!orderDate &&
    !!dueDate &&
    !!deliveryDate.trim() &&
    !!caseNumber.trim() &&
    !caseNumberError &&
    !dueDateError &&
    !fitDateError &&
    !deliveryDateError &&
    !orderDateError &&
    !scheduleBlocksSave &&
    !workflowAvailabilityBlocksSave &&
    !workflowScheduleRangeInvalid &&
    workflowTechniciansComplete &&
    workflowDatesComplete &&
    (mode === "create" ? jobRowsTeethQtyComplete : jobRows.some((row) => row.productId)) &&
    componentsComplete &&
    !patientPhoneError &&
    !patientEmailError;

  const collectFormValues = () => ({
    dentistId,
    patientName,
    patientPhone,
    patientEmail,
    caseNumber,
    orderDate,
    dueDate,
    fitDate,
    priority,
    status,
    impressionType,
    workflowDates,
    workflowTechnicianIds,
    deliveryMethod,
    trackingNumber,
    redoType,
    patientShadeTaking,
    patientShadeDate,
    componentsRequired,
    componentsOrdered,
    componentRows,
    dentistNotes,
    internalNotes,
    jobRows,
  });

  const collectFormValuesForSubmit = () => {
    const values = collectFormValues();
    const pendingDentist = dentistNotesRef.current?.getPendingMessage();
    const pendingInternal = internalNotesRef.current?.getPendingMessage();

    return {
      ...values,
      dentistNotes: pendingDentist
        ? [...values.dentistNotes, createNote(pendingDentist)]
        : values.dentistNotes,
      internalNotes: pendingInternal
        ? [...values.internalNotes, createNote(pendingInternal)]
        : values.internalNotes,
    };
  };

  const handleAttachments = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setPendingFiles((prev) => [...prev, ...Array.from(files)]);
    e.target.value = "";
  };

  const removePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDeleteSavedAttachment = async (attachmentId: string) => {
    if (!initialCase) return;
    try {
      await deleteCaseAttachment(initialCase.id, attachmentId);
      setSavedAttachments((prev) => prev.filter((file) => file.id !== attachmentId));
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to delete attachment");
    }
  };

  const uploadPendingFiles = async (caseId: string) => {
    if (pendingFiles.length === 0) return;
    await uploadCaseAttachments(caseId, pendingFiles);
    setPendingFiles([]);
  };

  const handleSubmit = async () => {
    setSaveError(null);

    if (mode === "edit" && initialCase) {
      setSubmitAttempted(true);
      if (!isValid) return;
      setSaving(true);
      try {
        await updateCaseFromForm(initialCase, collectFormValuesForSubmit(), formCatalog);
        await uploadPendingFiles(initialCase.id);
        onCancel?.();
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : "Failed to update case");
      } finally {
        setSaving(false);
      }
      return;
    }

    if (mode !== "create") return;

    setSubmitAttempted(true);
    if (!isValid) return;

    setSaving(true);
    try {
      const created = await addCase(collectFormValuesForSubmit(), formCatalog, lab);
      await uploadPendingFiles(created.id);
      setSubmitted(true);
      setTimeout(() => onCreateSuccess?.(created.id), 800);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to create case");
    } finally {
      setSaving(false);
    }
  };

  if (submitted && mode === "create") {
    return (
      <Card sx={{ mx: "auto", maxWidth: 480 }}>
        <CardContent sx={{ py: 6, textAlign: "center" }}>
          <Typography variant="h6" color="primary.dark" sx={{ fontWeight: 600 }}>
            Case created successfully
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Redirecting to case list...
          </Typography>
        </CardContent>
      </Card>
    );
  }

  const formBody = (
    <Card sx={embedded ? { boxShadow: "none", border: 0 } : undefined}>
        <CardContent sx={{ p: { xs: 2, sm: 2.5 }, minWidth: 0, overflow: embedded ? "auto" : "hidden" }}>
          {saveError && (
            <Typography variant="body2" color="error" sx={{ mb: 2 }}>
              {saveError}
            </Typography>
          )}
          <Stack spacing={0}>
            <FormSection title="1. Dentist Information">
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    select
                    required
                    label="Dentist"
                    value={dentistId}
                    onChange={(e) => setDentistId(e.target.value)}
                    disabled={dentistsLoading}
                    helperText={dentistsLoading ? "Loading dentists..." : dentistsError ?? undefined}
                    error={!!dentistsError}
                    slotProps={{
                      inputLabel: { shrink: true },
                      select: { displayEmpty: true },
                    }}
                  >
                    <MenuItem value="">Select Dentist...</MenuItem>
                    {dentists.map((d) => (
                      <MenuItem key={d.id} value={d.id}>
                        {d.name} — {d.practiceName}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                {dentist && (
                  <>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <Typography variant="caption" color="text.secondary">Phone</Typography>
                      <Typography variant="body2">{dentist.phone}</Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <Typography variant="caption" color="text.secondary">Email</Typography>
                      <Typography variant="body2">{dentist.email}</Typography>
                    </Grid>
                  </>
                )}
                <Grid size={{ xs: 12 }}>
                  <NoteThread
                    ref={dentistNotesRef}
                    label="Dentist Notes"
                    notes={dentistNotes}
                    onAdd={(message) => setDentistNotes((prev) => [...prev, createNote(message)])}
                    onEdit={(id, message) =>
                      setDentistNotes((prev) => prev.map((n) => (n.id === id ? { ...n, message } : n)))
                    }
                    onRemove={(id) => setDentistNotes((prev) => prev.filter((n) => n.id !== id))}
                    placeholder="Notes from the dentist or prescription"
                  />
                </Grid>
              </Grid>
            </FormSection>

            <FormSection title="2. Patient Information">
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    required
                    label="Full Name"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Phone Number"
                    type="tel"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(sanitizePhoneInput(e.target.value))}
                    error={!!patientPhoneError}
                    helperText={patientPhoneError ?? undefined}
                    slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]*" } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Email"
                    type="email"
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    error={!!patientEmailError}
                    helperText={patientEmailError ?? undefined}
                  />
                </Grid>
              </Grid>
            </FormSection>

            <FormSection title="3. Case Information">
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <TextField
                    fullWidth
                    size="small"
                    required
                    label="Case Number"
                    value={caseNumber}
                    onChange={(e) => setCaseNumber(e.target.value)}
                    placeholder={getCaseNumberPlaceholder(lab)}
                    disabled={mode === "edit"}
                    error={!!caseNumberError}
                    helperText={caseNumberError ?? (mode === "create" ? "Must be unique for this lab" : undefined)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <WeekdayDateField
                    fullWidth
                    size="small"
                    required
                    label="Order Date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    error={!!orderDateError}
                    helperText={orderDateError ?? undefined}
                    slotProps={{
                      htmlInput: { max: deliveryDate || undefined },
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <WeekdayDateField
                    fullWidth
                    size="small"
                    required
                    label="Due Date"
                    value={dueDate}
                    onChange={(e) => {
                      const value = e.target.value;
                      setDueDate(value);
                      setWorkflowDates((prev) => (prev.dispatch ? prev : { ...prev, dispatch: value }));
                    }}
                    error={!!dueDateError}
                    helperText={dueDateError ?? undefined}
                    slotProps={{
                      htmlInput: { min: orderDate || undefined },
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <WeekdayDateField
                    fullWidth
                    size="small"
                    required
                    label="Delivery Date"
                    value={workflowDates.dispatch ?? ""}
                    onChange={(e) => handleDeliveryDateChange(e.target.value)}
                    error={!!deliveryDateError}
                    helperText={deliveryDateError ?? undefined}
                    slotProps={{
                      htmlInput: { min: orderDate || undefined },
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Turnaround (days)"
                    value={turnaroundDays ?? ""}
                    disabled
                    helperText="Auto: due date − order date"
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <WeekdayDateField
                    fullWidth
                    size="small"
                    label="Fit Date"
                    value={fitDate}
                    onChange={(e) => setFitDate(e.target.value)}
                    error={!!fitDateError}
                    helperText={fitDateError ?? undefined}
                    slotProps={{
                      htmlInput: { min: orderDate || undefined },
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <TextField
                    fullWidth
                    size="small"
                    select
                    label="Impression"
                    value={impressionType}
                    onChange={(e) => setImpressionType(e.target.value as ImpressionType)}
                    slotProps={{
                      inputLabel: { shrink: true },
                      select: {
                        displayEmpty: true,
                        renderValue: (selected) => {
                          const value = selected as string;
                          if (!value) return <Typography variant="body2" color="text.secondary" noWrap>Select...</Typography>;
                          return IMPRESSION_OPTIONS.find((o) => o.value === value)?.label ?? value;
                        },
                      },
                    }}
                  >
                    <MenuItem value="" disabled sx={{ display: "none" }} />
                    {IMPRESSION_OPTIONS.map((o) => (
                      <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <TextField fullWidth size="small" select label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
                    {PRIORITY_OPTIONS.map((p) => (
                      <MenuItem key={p.value} value={p.value}>{p.label}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                {mode === "edit" && (
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <CaseStatusSelect
                      labelId="case-form-status"
                      value={status}
                      onChange={(v) => setStatus(v as CaseStatus)}
                      sx={{ bgcolor: "background.paper", "& .MuiOutlinedInput-root": { height: 40 } }}
                    />
                  </Grid>
                )}
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <TextField fullWidth size="small" select label="Delivery Method" value={deliveryMethod} onChange={(e) => setDeliveryMethod(e.target.value as "hand" | "courier")}>
                    <MenuItem value="hand">Hand delivery</MenuItem>
                    <MenuItem value="courier">Courier</MenuItem>
                  </TextField>
                </Grid>
                {deliveryMethod === "courier" && (
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Tracking Number"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="Courier track & trace"
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                  </Grid>
                )}
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <TextField fullWidth size="small" select label="Redo" value={redoType} onChange={(e) => setRedoType(e.target.value as RedoType)}>
                    {REDO_OPTIONS.map((o) => (
                      <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <TextField fullWidth size="small" select label="Patient Shade Taking" value={patientShadeTaking} onChange={(e) => setPatientShadeTaking(e.target.value as YesNo)}>
                    {YES_NO_OPTIONS.map((o) => (
                      <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <WeekdayDateField fullWidth size="small" label="Shade Date" value={patientShadeDate} onChange={(e) => setPatientShadeDate(e.target.value)} disabled={patientShadeTaking === "no"} />
                </Grid>
              </Grid>
            </FormSection>

            <FormSection title="4. Tooth & Restoration">
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Box sx={{ borderRadius: 2, border: 1, borderColor: "divider", bgcolor: "#f8fafc", p: 2, height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/dentalimage.jpg" alt="Dental tooth numbering chart" style={{ width: "100%", maxHeight: 280, objectFit: "contain" }} />
                  </Box>
                </Grid>
                <Grid size={{ xs: 12, md: 8 }}>
                  <CaseJobRows
                    rows={jobRows}
                    onChange={setJobRows}
                    showChart={false}
                    products={jobProducts}
                    productsLoading={productsLoading}
                    requireTeethQty={mode === "create"}
                    showErrors={mode === "create" && submitAttempted}
                  />
                  {mode === "create" && submitAttempted && !jobRowsTeethQtyComplete && (
                    <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                      Enter teeth and qty for each job row with a product selected.
                    </Typography>
                  )}
                  {productsError && (
                    <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                      Could not load products from server. Check that the backend is running.
                    </Typography>
                  )}
                  {!productsLoading && !productsError && jobProducts.length === 0 && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      No products found. Add products under Products in the menu first.
                    </Typography>
                  )}
                  {jobRows.some((row) => row.productId) && (
                    <Box sx={{ mt: 1.5 }}>
                      <Typography variant="body2" color="primary.dark" sx={{ fontWeight: 700 }}>
                        Estimated total labour: {totalLabourHours}h
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Model {stepHours.modelHours}h · Design {stepHours.designHours}h · Manufacturing{" "}
                        {stepHours.millingHours}h · Ceramic {stepHours.ceramicHours}h · Quality check{" "}
                        {stepHours.qcHours}h
                      </Typography>
                    </Box>
                  )}
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <NoteThread
                    ref={internalNotesRef}
                    label="Internal Notes"
                    notes={internalNotes}
                    onAdd={(message) => setInternalNotes((prev) => [...prev, createNote(message)])}
                    onEdit={(id, message) =>
                      setInternalNotes((prev) => prev.map((n) => (n.id === id ? { ...n, message } : n)))
                    }
                    onRemove={(id) => setInternalNotes((prev) => prev.filter((n) => n.id !== id))}
                    placeholder="Lab-only notes for the team"
                  />
                </Grid>
              </Grid>
            </FormSection>

            <FormSection
              title="5. Production Schedule"
              description="Set a date and assign a technician for each production step (all required)."
            >
              {usersError && (
                <Typography variant="body2" color="error" sx={{ mb: 2 }}>
                  Could not load technicians from server.
                </Typography>
              )}
              {submitAttempted && !workflowDatesComplete && (
                <Typography variant="body2" color="error" sx={{ mb: 2 }}>
                  Set a date for each production schedule step before saving.
                </Typography>
              )}
              {submitAttempted && !workflowTechniciansComplete && (
                <Typography variant="body2" color="error" sx={{ mb: 2 }}>
                  Assign a technician for each production step before saving.
                </Typography>
              )}
              {workflowScheduleRangeInvalid && orderDate && deliveryDate && (
                <Typography variant="body2" color="error" sx={{ mb: 2 }}>
                  Each production step date must be between the order date and delivery date, in step order.
                </Typography>
              )}
              {workflowScheduleWarningMessage && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  {workflowScheduleWarningMessage}
                </Alert>
              )}
              {workflowAvailabilityBlocksSave && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  One or more production steps fall on a date when no technician is available (leave, holiday, or week off). Choose another date or assign an available technician before saving.
                </Alert>
              )}
              {!workflowScheduleWarningMessage &&
                orderDate &&
                scheduleDeliveryDate &&
                jobRows.some((row) => row.productId) &&
                !CASE_PRODUCTION_SCHEDULE_STEPS.some((step) => workflowDates[step]) && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Schedule dates will appear here once a product with step-day gaps is selected.
                  </Typography>
                )}
              {!workflowScheduleWarningMessage &&
                orderDate &&
                scheduleDeliveryDate &&
                !jobRows.some((row) => row.productId) && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Select a product in Tooth &amp; Restoration to auto-calculate production dates.
                  </Typography>
                )}
              <Grid container spacing={2}>
                {CASE_PRODUCTION_SCHEDULE_STEPS.map((step: WorkflowStep) => (
                  <Grid key={step} size={{ xs: 12 }}>
                    <Grid container spacing={2}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <WeekdayDateField
                          fullWidth
                          size="small"
                          required
                          label={WORKFLOW_STEP_LABELS[step]}
                          value={workflowDates[step] ?? ""}
                          onChange={(e) => handleWorkflowDateChange(step, e.target.value)}
                          error={
                            (submitAttempted && !workflowDates[step]?.trim()) ||
                            Boolean(workflowStepDateErrors[step])
                          }
                          helperText={
                            workflowStepDateErrors[step] ??
                            (submitAttempted && !workflowDates[step]?.trim()
                              ? "Date is required"
                              : undefined)
                          }
                          slotProps={{
                            htmlInput: {
                              min: orderDate || undefined,
                              max: deliveryDate || undefined,
                            },
                          }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TechnicianSelect
                          label={WORKFLOW_STEP_TECHNICIAN_LABELS[step]}
                          value={workflowTechnicianIds[step] ?? ""}
                          hasDate={!!workflowDates[step]?.trim()}
                          options={availableTechniciansOnDate(
                            allTechnicians,
                            workflowDates[step],
                            labConfig,
                            availabilityEvents,
                            getCommittedBookedHours,
                          )}
                          technicianLookup={allTechnicians}
                          onChange={(id) => handleWorkflowTechnicianChange(step, id)}
                          loading={usersLoading || availabilityLoading}
                          required
                          error={submitAttempted && !workflowTechnicianIds[step]?.trim()}
                          helperText={
                            workflowDates[step]
                              ? "Only technicians available on the step date are listed"
                              : "Set the step date first to see available technicians"
                          }
                        />
                      </Grid>
                    </Grid>
                  </Grid>
                ))}
              </Grid>
            </FormSection>

            <FormSection title="6. Components">
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    select
                    label="Components Required"
                    value={componentsRequired}
                    onChange={(e) => {
                      const val = e.target.value as YesNo;
                      setComponentsRequired(val);
                      if (val === "no") {
                        setComponentsOrdered("no");
                        setComponentRows([]);
                      }
                    }}
                  >
                    {YES_NO_OPTIONS.map((o) => (
                      <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    select
                    label="Components Ordered"
                    value={componentsOrdered}
                    onChange={(e) => {
                      const val = e.target.value as ComponentsOrdered;
                      setComponentsOrdered(val);
                      if (val === "yes") {
                        setComponentRows((prev) => (prev.length > 0 ? prev : [createComponentRow()]));
                      } else {
                        setComponentRows([]);
                      }
                    }}
                    disabled={componentsRequired === "no"}
                  >
                    {COMPONENTS_ORDERED_OPTIONS.map((o) => (
                      <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </Grid>

              {showComponentItems && (
                <Box sx={{ mt: 2 }}>
                  <CaseComponentRows rows={componentRows} onChange={setComponentRows} />
                </Box>
              )}
            </FormSection>

            <FormSection title="7. Attachments" showDivider={false}>
              <Box sx={{ border: 2, borderStyle: "dashed", borderColor: "divider", borderRadius: 2, p: 3, bgcolor: "grey.50" }}>
                <Stack spacing={2} sx={{ alignItems: "center" }}>
                  <CloudUploadOutlinedIcon sx={{ fontSize: 36, color: "text.disabled" }} />
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
                    STL, scans, photos, PDFs, X-rays, design files
                  </Typography>
                  <Button variant="outlined" component="label" size="small">
                    Choose files
                    <input type="file" hidden multiple onChange={handleAttachments} />
                  </Button>
                </Stack>

                {(savedAttachments.length > 0 || pendingFiles.length > 0) && (
                  <Stack spacing={1} sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: "divider" }}>
                    {savedAttachments.map((file) => (
                      <Box key={file.id} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Link href={caseAttachmentUrl(file.fileUrl)} target="_blank" rel="noopener noreferrer" variant="body2" sx={{ fontWeight: 500 }}>
                            {file.fileName}
                          </Link>
                          {file.fileSize != null && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                              {formatFileSize(file.fileSize)}
                            </Typography>
                          )}
                        </Box>
                        {mode === "edit" && (
                          <IconButton size="small" color="error" aria-label={`Delete ${file.fileName}`} onClick={() => handleDeleteSavedAttachment(file.id)}>
                            <DeleteOutlinedIcon fontSize="small" />
                          </IconButton>
                        )}
                      </Box>
                    ))}
                    {pendingFiles.map((file, index) => (
                      <Box key={`${file.name}-${index}`} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>{file.name}</Typography>
                          <Typography variant="caption" color="text.secondary">{formatFileSize(file.size)} · pending upload</Typography>
                        </Box>
                        <IconButton size="small" aria-label={`Remove ${file.name}`} onClick={() => removePendingFile(index)}>
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    ))}
                  </Stack>
                )}
              </Box>
            </FormSection>
          </Stack>
        </CardContent>
      </Card>
  );

  const actions = (
    <Stack direction="row" spacing={1.5} sx={{ mt: embedded ? 2 : 3 }}>
      <Button variant="contained" disabled={!isValid || saving} onClick={handleSubmit}>
        {saving ? (mode === "edit" ? "Updating…" : "Creating…") : mode === "edit" ? "Update" : "Create Case"}
      </Button>
      <Button variant="outlined" onClick={onCancel}>
        Cancel
      </Button>
    </Stack>
  );

  if (embedded) {
    return (
      <Box sx={{ minWidth: 0, width: "100%" }}>
        {formBody}
        {actions}
      </Box>
    );
  }

  return (
    <Box sx={{ pb: 6 }}>
      {formBody}
      {actions}
    </Box>
  );
}
