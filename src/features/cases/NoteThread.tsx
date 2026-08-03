"use client";

import { forwardRef, useImperativeHandle, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { format, parseISO } from "date-fns";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useUserAccount } from "@/providers/user-account-provider";
import type { CaseNote } from "@/types";

const COLS = "minmax(96px, 1fr) minmax(88px, 0.85fr) minmax(0, 2.2fr) 72px";

function formatNoteDate(iso: string) {
  try {
    const d = parseISO(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return format(d, "d MMM yyyy");
  } catch {
    return "—";
  }
}

function NoteRow({
  name,
  date,
  note,
  onNoteChange,
  onRemove,
}: {
  name: string;
  date: string;
  note: string;
  onNoteChange: (message: string) => void;
  onRemove: () => void;
}) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: COLS,
        gap: 1,
        alignItems: "start",
        py: 0.75,
        px: 1.5,
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Typography variant="body2" sx={{ fontWeight: 500, pt: 1 }}>
        {name}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap", pt: 1 }}>
        {date}
      </Typography>
      <TextField
        fullWidth
        size="small"
        multiline
        minRows={1}
        maxRows={4}
        value={note}
        onChange={(e) => onNoteChange(e.target.value)}
        slotProps={{ input: { sx: { fontSize: "0.875rem", bgcolor: "background.paper" } } }}
      />
      <Box sx={{ display: "flex", justifyContent: "center", pt: 0.5 }}>
        <Tooltip title="Delete note">
          <IconButton size="small" color="error" onClick={onRemove} aria-label="Delete note">
            <Trash2 size={16} />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
}

export type NoteThreadHandle = {
  getPendingMessage: () => string | null;
};

export const NoteThread = forwardRef<
  NoteThreadHandle,
  {
    label: string;
    notes: CaseNote[];
    onAdd: (message: string) => void;
    onEdit: (id: string, message: string) => void;
    onRemove: (id: string) => void;
    placeholder?: string;
  }
>(function NoteThread(
  { label, notes, onAdd, onEdit, onRemove, placeholder = "Enter note" },
  ref,
) {
  const { account } = useUserAccount();
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const todayLabel = format(new Date(), "d MMM yyyy");

  const saveDraft = () => {
    const message = draft.trim();
    if (!message) return false;
    onAdd(message);
    setDraft("");
    return true;
  };

  const handlePlusClick = () => {
    if (!adding) {
      setDraft("");
      setAdding(true);
      return;
    }
    saveDraft();
  };

  const cancelAdding = () => {
    setDraft("");
    setAdding(false);
  };

  useImperativeHandle(
    ref,
    () => ({
      getPendingMessage() {
        const message = draft.trim();
        return adding && message ? message : null;
      },
    }),
    [adding, draft],
  );

  return (
    <>
      <Box>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, mb: 0.75, display: "block" }}>
          {label}
        </Typography>
        <Box
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            overflow: "hidden",
            bgcolor: "background.paper",
          }}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: COLS,
              gap: 1,
              px: 1.5,
              py: 0.75,
              bgcolor: "grey.50",
              borderBottom: 1,
              borderColor: "divider",
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              Name
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              Date
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              Note
            </Typography>
            <Box sx={{ display: "flex", justifyContent: "center" }}>
              <Tooltip title={adding ? "Save note" : "Add note"}>
                <span>
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={handlePlusClick}
                    disabled={adding && !draft.trim()}
                    aria-label={adding ? "Save note" : "Add note"}
                  >
                    <Plus size={16} />
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
          </Box>

          {notes.length === 0 && !adding && (
            <Typography variant="body2" color="text.secondary" sx={{ px: 1.5, py: 2 }}>
              No notes yet.
            </Typography>
          )}

          {notes.map((note) => (
            <NoteRow
              key={note.id}
              name={note.author || "—"}
              date={formatNoteDate(note.createdAt)}
              note={note.message}
              onNoteChange={(message) => onEdit(note.id, message)}
              onRemove={() => setPendingRemoveId(note.id)}
            />
          ))}

          {adding && (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: COLS,
                gap: 1,
                alignItems: "start",
                py: 0.75,
                px: 1.5,
                borderTop: notes.length > 0 ? 1 : 0,
                borderColor: "divider",
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 500, pt: 1 }}>
                {account.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap", pt: 1 }}>
                {todayLabel}
              </Typography>
              <TextField
                fullWidth
                autoFocus
                size="small"
                multiline
                minRows={1}
                maxRows={4}
                placeholder={placeholder}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (saveDraft()) return;
                  }
                  if (e.key === "Escape") {
                    cancelAdding();
                  }
                }}
                slotProps={{ input: { sx: { fontSize: "0.875rem", bgcolor: "background.paper" } } }}
              />
              <Box sx={{ display: "flex", justifyContent: "center", pt: 0.5 }}>
                <Tooltip title="Delete">
                  <IconButton
                    size="small"
                    color="error"
                    onClick={cancelAdding}
                    aria-label="Delete draft note"
                  >
                    <Trash2 size={16} />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          )}
        </Box>
      </Box>
      <ConfirmDialog
        open={!!pendingRemoveId}
        onClose={() => setPendingRemoveId(null)}
        onConfirm={() => {
          if (pendingRemoveId) onRemove(pendingRemoveId);
          setPendingRemoveId(null);
        }}
        title="Delete Note?"
        message="Are you sure you want to delete this note?"
        confirmingLabel="Deleting…"
      />
    </>
  );
});
