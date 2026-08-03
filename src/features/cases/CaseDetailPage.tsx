"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import { DragScrollBox } from "@/components/ui/DragScrollBox";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getCaseStatusLabel } from "@/config/constants";
import { CASE_PRODUCTION_SCHEDULE_STEPS, WORKFLOW_STEP_NAMES } from "@/config/workflow";
import {
  calcCaseTurnaroundDays,
  caseLabelComponentsOrdered,
  caseLabelDelivery,
  caseLabelImpression,
  caseLabelPriority,
  caseLabelRedo,
  caseLabelYesNo,
  formatCaseDate,
  jobRowUnits,
  technicianNameForWorkflowStep,
} from "@/lib/cases";
import { caseAttachmentUrl, useGetCaseQuery } from "@/store/api/casesApi";
import { useDentists } from "@/store/hooks/useDentists";
import { useProducts } from "@/store/hooks/useProducts";
import { legacyScheduleToWorkflowDates } from "@/lib/schedule/workflowDates";
import { formatDate, isOverdue } from "@/lib/utils";
import type { CaseAttachment, CaseJobRow, CaseNote } from "@/types";

import DescriptionIcon from "@mui/icons-material/Description";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";

function CaseDetailTile({
  label,
  children,
  span,
}: {
  label: string;
  children: React.ReactNode;
  span?: "full";
}) {
  return (
    <Box
      sx={{
        p: 1.75,
        height: "100%",
        borderRadius: 2,
        bgcolor: "#fff",
        border: "1px solid",
        borderColor: "divider",
        gridColumn: span === "full" ? "1 / -1" : undefined,
      }}
    >
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, fontSize: 11 }}
      >
        {label}
      </Typography>
      <Box sx={{ mt: 0.75 }}>{children}</Box>
    </Box>
  );
}

function CaseDetailValue({
  value,
  empty = "—",
  emphasize,
}: {
  value?: string | number | null;
  empty?: string;
  emphasize?: boolean;
}) {
  const display = value === undefined || value === null || value === "" ? empty : String(value);
  return (
    <Typography
      variant="body2"
      sx={{ fontWeight: emphasize ? 600 : 500, color: display === empty ? "text.secondary" : "text.primary" }}
    >
      {display}
    </Typography>
  );
}

function CaseNotesList({ notes, emptyLabel = "No notes yet." }: { notes: CaseNote[]; emptyLabel?: string }) {
  if (notes.length === 0) {
    return <Typography variant="body2" color="text.secondary">{emptyLabel}</Typography>;
  }

  return (
    <Stack spacing={1.25} divider={<Divider flexItem />}>
      {notes.map((n) => (
        <Box key={n.id}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", mb: 0.5, flexWrap: "wrap" }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {n.author || "Staff"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {new Date(n.createdAt).toLocaleString("en-NZ", {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "pre-wrap" }}>
            {n.message}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
}

function getAttachmentExt(fileName?: string): string | undefined {
  if (!fileName) return undefined;
  const idx = fileName.lastIndexOf(".");
  if (idx < 0 || idx === fileName.length - 1) return undefined;
  return fileName.slice(idx + 1).toLowerCase();
}

type AttachmentKind = "image" | "pdf" | "word" | "other";

function getAttachmentKind(file: CaseAttachment): AttachmentKind {
  const mime = (file.fileType ?? "").toLowerCase();
  const name = (file.fileName ?? "").toLowerCase();

  // Photos / scans
  if (mime.startsWith("image/")) return "image";
  if (/\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(name)) return "image";

  // Documents
  if (mime === "application/pdf" || name.endsWith(".pdf")) return "pdf";

  const isWordMime =
    mime === "application/msword" ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mime.includes("wordprocessingml");
  if (isWordMime || /\.(doc|docx)$/i.test(name)) return "word";

  return "other";
}

function getAttachmentLabel(kind: AttachmentKind, fileName?: string): string {
  if (kind === "image") return "Photo";
  if (kind === "pdf") return "PDF";
  if (kind === "word") return "Word";
  return getAttachmentExt(fileName)?.toUpperCase() || "File";
}

function DetailGrid({ children, columns = 2 }: { children: React.ReactNode; columns?: 1 | 2 }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: columns === 1 ? "1fr" : { xs: "1fr", sm: "1fr 1fr" },
        gap: 1.5,
      }}
    >
      {children}
    </Box>
  );
}

const JOB_ROW_COLS =
  "40px minmax(0, 1.6fr) minmax(56px, 0.7fr) 48px minmax(48px, 0.55fr) minmax(56px, 0.65fr) minmax(0, 1.4fr)";

function jobRowDisplayUnits(row: CaseJobRow) {
  return jobRowUnits(row);
}

function CaseJobRowsList({
  rows,
  productNameById,
}: {
  rows: CaseJobRow[];
  productNameById: Map<string, string>;
}) {
  if (rows.length === 0) return null;

  const cellSx = {
    px: 1.25,
    py: 0.75,
    fontSize: "0.875rem",
    lineHeight: 1.4,
  } as const;

  return (
    <DragScrollBox sx={{ border: 1, borderColor: "divider", borderRadius: 2, overflowX: "auto" }}>
      <Box sx={{ minWidth: 640 }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: JOB_ROW_COLS,
          gap: 0.5,
          px: 0.5,
          py: 0.65,
          bgcolor: "grey.50",
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        {["#", "Product", "Teeth", "Qty", "Shade", "Stump", "Note"].map((label) => (
          <Typography key={label} variant="caption" color="text.secondary" sx={{ px: 0.75, fontWeight: 600 }}>
            {label}
          </Typography>
        ))}
      </Box>

      {rows.map((row, index) => {
        const productName = row.productName || productNameById.get(row.productId) || "—";
        const teeth = row.teeth?.trim() || "—";
        const note = row.notes?.trim() || "—";

        return (
          <Box
            key={row.id}
            sx={{
              display: "grid",
              gridTemplateColumns: JOB_ROW_COLS,
              gap: 0.5,
              px: 0.5,
              alignItems: "start",
              borderBottom: index < rows.length - 1 ? 1 : 0,
              borderColor: "divider",
            }}
          >
            <Typography variant="body2" sx={{ ...cellSx, color: "text.secondary", fontWeight: 600 }}>
              {index + 1}
            </Typography>
            <Typography variant="body2" sx={{ ...cellSx, fontWeight: 600 }}>
              {productName}
            </Typography>
            <Typography variant="body2" sx={cellSx}>
              {teeth}
            </Typography>
            <Typography variant="body2" sx={cellSx}>
              {jobRowDisplayUnits(row)}
            </Typography>
            <Typography variant="body2" sx={cellSx}>
              {row.shade?.trim() || "—"}
            </Typography>
            <Typography variant="body2" sx={cellSx}>
              {row.stumpShade?.trim() || "—"}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ ...cellSx, whiteSpace: "pre-wrap" }}>
              {note}
            </Typography>
          </Box>
        );
      })}
      </Box>
    </DragScrollBox>
  );
}

export function CaseDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: c, isLoading: loading } = useGetCaseQuery(params.id, {
    skip: !params.id,
    refetchOnMountOrArgChange: true,
  });
  const { dentists } = useDentists({ page: 0, limit: 200 });
  const { products } = useProducts({ page: 0, limit: 200 });

  const productNameById = useMemo(
    () => new Map(products.map((product) => [product.id, product.name])),
    [products],
  );

  const dentist = useMemo(
    () => (c ? dentists.find((d) => d.id === c.dentistId) : undefined),
    [c, dentists],
  );

  useEffect(() => {
    if (loading || !params.id) return;
    if (!c) {
      router.replace("/cases");
    }
  }, [c, params.id, router, loading]);

  if (loading || !c) return null;

  const jobRows = c.jobRows ?? [];
  const productSummary =
    jobRows.length > 1
      ? `${jobRows.length} products`
      : jobRows[0]?.productName || c.productName;

  const turnaroundDays = calcCaseTurnaroundDays(c.dateReceived, c.dueDate);
  const overdue = isOverdue(c.dueDate, c.status);
  const workflowDates = legacyScheduleToWorkflowDates(c);
  const componentItems = c.componentItems ?? [];

  const dentistNotes = c.dentistCaseNotes ?? [];

  return (
    <>
      <PageHeader
        title={c.caseNumber}
        description={`${c.patientName} · ${productSummary}`}
        action={
          <Stack direction="row" spacing={1}>
            <Link href="/cases" style={{ textDecoration: "none" }}>
              <Button variant="text" size="small" startIcon={<ArrowBackIcon />}>
                Back to Cases
              </Button>
            </Link>
            <Link href={`/cases/${c.id}/edit`} style={{ textDecoration: "none" }}>
              <Button variant="contained" size="small">Edit Case</Button>
            </Link>
          </Stack>
        }
      />

      <Grid container spacing={3} sx={{ alignItems: "flex-start" }}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Stack spacing={3}>
            <Card>
              <CardHeader><CardTitle>1. Dentist Information</CardTitle></CardHeader>
              <CardContent>
                <DetailGrid>
                  <CaseDetailTile label="Dentist" span="full">
                    <CaseDetailValue value={c.dentistName} emphasize />
                  </CaseDetailTile>
                  <CaseDetailTile label="Practice" span="full">
                    <CaseDetailValue value={c.practiceName} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Phone">
                    <CaseDetailValue value={dentist?.phone} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Email">
                    <CaseDetailValue value={dentist?.email} />
                  </CaseDetailTile>
                </DetailGrid>
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                    Dentist Notes
                  </Typography>
                  <CaseNotesList notes={dentistNotes} emptyLabel="No dentist notes." />
                </Box>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>2. Patient Information</CardTitle></CardHeader>
              <CardContent>
                <DetailGrid>
                  <CaseDetailTile label="Full Name" span="full">
                    <CaseDetailValue value={c.patientName} emphasize />
                  </CaseDetailTile>
                  <CaseDetailTile label="Phone Number">
                    <CaseDetailValue value={c.patientPhone} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Email">
                    <CaseDetailValue value={c.patientEmail} />
                  </CaseDetailTile>
                </DetailGrid>
              </CardContent>
            </Card>

          <Card>
              <CardHeader><CardTitle>4. Tooth & Restoration</CardTitle></CardHeader>
            <CardContent>
                {jobRows.length > 0 ? (
                  <CaseJobRowsList rows={jobRows} productNameById={productNameById} />
                ) : (
                  <CaseJobRowsList
                    rows={[
                      {
                        id: c.id,
                        productId: c.productId,
                        productName: c.productName,
                        teeth: c.teeth.length ? c.teeth.join(", ") : "",
                        units: c.units ?? 1,
                        shade: c.shade ?? "",
                        stumpShade: c.stumpShade ?? "",
                        notes: "",
                      },
                    ]}
                    productNameById={productNameById}
                  />
                )}
                <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: "divider" }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                    Internal Notes
                  </Typography>
                  <CaseNotesList notes={c.caseNotes ?? []} />
                </Box>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>7. Attachments</CardTitle></CardHeader>
              <CardContent>
                {(c.attachments?.length ?? 0) === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No attachments saved for this case.
                  </Typography>
                ) : (
                  <Stack spacing={1.5} divider={<Divider flexItem />}>
                    {c.attachments!.map((file) => {
                      const kind = getAttachmentKind(file);
                      const attachmentUrl = caseAttachmentUrl(file.fileUrl);
                      const label = getAttachmentLabel(kind, file.fileName);

                      return (
                        <Box key={file.id} sx={{ display: "flex", alignItems: "center" }}>
                          <Box
                            component="a"
                            href={attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1.25,
                              textDecoration: "none",
                              color: "primary.main",
                              "&:hover": { textDecoration: "underline" },
                            }}
                          >
                            {kind === "image" ? (
                              <Box
                                component="img"
                                src={attachmentUrl}
                                alt={file.fileName || "Attachment image"}
                                loading="lazy"
                                sx={{
                                  width: 64,
                                  height: 64,
                                  borderRadius: 1,
                                  objectFit: "cover",
                                  border: "1px solid",
                                  borderColor: "divider",
                                  bgcolor: "grey.50",
                                }}
                              />
                            ) : (
                              <Box
                                sx={{
                                  width: 40,
                                  height: 40,
                                  borderRadius: 1,
                                  border: "1px solid",
                                  borderColor: "divider",
                                  bgcolor: "grey.50",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  color: "primary.main",
                                }}
                              >
                                {kind === "pdf" ? (
                                  <PictureAsPdfIcon fontSize="small" />
                                ) : kind === "word" ? (
                                  <DescriptionIcon fontSize="small" />
                                ) : (
                                  <InsertDriveFileIcon fontSize="small" />
                                )}
                              </Box>
                            )}

                            {kind !== "image" && (
                              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                {label}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      );
                    })}
              </Stack>
                )}
            </CardContent>
          </Card>
          </Stack>
      </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Stack spacing={3}>
          <Card>
              <CardHeader><CardTitle>3. Case Information</CardTitle></CardHeader>
            <CardContent>
                <DetailGrid>
                  <CaseDetailTile label="Case Number" span="full">
                    <CaseDetailValue value={c.caseNumber} emphasize />
                  </CaseDetailTile>
                  <CaseDetailTile label="Order Date">
                    <CaseDetailValue value={formatCaseDate(c.dateReceived)} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Due Date">
                    <Typography variant="body2" sx={{ fontWeight: 600, color: overdue ? "error.main" : "text.primary" }}>
                      {formatDate(c.dueDate)}
                    </Typography>
                  </CaseDetailTile>
                  <CaseDetailTile label="Delivery Date">
                    <CaseDetailValue value={formatCaseDate(c.deliveryDate)} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Turnaround (Days)">
                    <CaseDetailValue value={turnaroundDays != null ? `${turnaroundDays}` : undefined} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Fit Date">
                    <CaseDetailValue value={formatCaseDate(c.fitDate)} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Impression">
                    <CaseDetailValue value={caseLabelImpression(c.impressionType)} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Status">
                    <CaseDetailValue value={getCaseStatusLabel(c.status)} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Priority">
                    <CaseDetailValue value={caseLabelPriority(c.priority)} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Delivery Method">
                    <CaseDetailValue value={caseLabelDelivery(c.deliveryMethod)} />
                  </CaseDetailTile>
                  {c.deliveryMethod === "courier" && (
                    <CaseDetailTile label="Tracking Number">
                      <CaseDetailValue value={c.trackingNumber} />
                    </CaseDetailTile>
                  )}
                  <CaseDetailTile label="Redo" span="full">
                    <CaseDetailValue value={caseLabelRedo(c.redoType)} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Patient Shade Taking">
                    <CaseDetailValue value={caseLabelYesNo(c.patientShadeTaking)} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Shade Date">
                    <CaseDetailValue value={formatCaseDate(c.patientShadeDate)} />
                  </CaseDetailTile>
                </DetailGrid>
            </CardContent>
          </Card>

          <Card>
              <CardHeader><CardTitle>5. Important Dates</CardTitle></CardHeader>
            <CardContent>
                <Box>
                  <Box sx={{ display: "flex", gap: 1.5, pb: 1, mb: 0.5, borderBottom: 1, borderColor: "divider" }}>
                    <Typography variant="caption" color="text.secondary" sx={{ minWidth: 148, fontWeight: 700, textTransform: "uppercase", fontSize: "0.6875rem" }}>
                      Step
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ minWidth: 96, fontWeight: 700, textTransform: "uppercase", fontSize: "0.6875rem" }}>
                      Date
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase", fontSize: "0.6875rem" }}>
                      Technician
                    </Typography>
                  </Box>
                  {CASE_PRODUCTION_SCHEDULE_STEPS.map((step) => {
                    const label = WORKFLOW_STEP_NAMES[step];
                    const value = workflowDates[step];
                    const technician = technicianNameForWorkflowStep(c, step);
                    return (
                      <Box key={step} sx={{ display: "flex", gap: 1.5, py: 0.35, flexWrap: "wrap" }}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ minWidth: 148, fontWeight: 600, textTransform: "uppercase", fontSize: "0.6875rem", letterSpacing: 0.3 }}
                        >
                          {label}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500, minWidth: 96 }}>
                          {value ? formatDate(value) : "—"}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {technician ?? "—"}
                        </Typography>
                </Box>
                    );
                  })}
                </Box>
            </CardContent>
          </Card>

          <Card>
              <CardHeader><CardTitle>6. Components</CardTitle></CardHeader>
            <CardContent>
                <DetailGrid>
                  <CaseDetailTile label="Components Required">
                    <CaseDetailValue value={caseLabelYesNo(c.componentsRequired)} />
                  </CaseDetailTile>
                  <CaseDetailTile label="Components Ordered">
                    <CaseDetailValue value={caseLabelComponentsOrdered(c.componentsOrdered)} />
                  </CaseDetailTile>
                </DetailGrid>
                {componentItems.length > 0 ? (
                  <Stack spacing={1} sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: "divider" }}>
                    {componentItems.map((item) => (
                      <Box
                        key={item.id}
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 2,
                          flexWrap: "wrap",
                          py: 0.5,
                        }}
                      >
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {item.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          ETA {item.orderEta ? formatDate(item.orderEta) : "—"}
                        </Typography>
                    </Box>
                  ))}
                </Stack>
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    No component items listed.
                  </Typography>
              )}
            </CardContent>
          </Card>
          </Stack>
        </Grid>
      </Grid>
    </>
  );
}
