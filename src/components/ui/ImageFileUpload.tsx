"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { DataLoader } from "@/components/ui/DataLoader";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { mediaUrl, type ImageUploadScope } from "@/lib/media";
import { useUploadImageMutation } from "@/store/api/uploadsApi";

export function ImageFileUpload({
  name,
  image = "",
  size = 72,
  label = "Image",
  hint,
  uploadScope,
  uploadId,
  objectFit = "cover",
  onImageChange,
  onImageRemove,
}: {
  name: string;
  image?: string;
  size?: number;
  label?: string;
  hint?: string;
  uploadScope: ImageUploadScope;
  uploadId?: string;
  objectFit?: "cover" | "contain";
  onImageChange: (url: string) => void;
  onImageRemove?: () => void;
}) {
  const [uploadImage] = useUploadImageMutation();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const previewUrl = mediaUrl(image);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    setUploadError(null);

    try {
      const url = await uploadImage({ file, scope: uploadScope, entityId: uploadId }).unwrap();
      onImageChange(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
        {previewUrl ? (
          <Box
            component="img"
            src={previewUrl}
            alt={name || label}
            sx={{
              height: size,
              width: size,
              flexShrink: 0,
              borderRadius: 2,
              objectFit,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "#fff",
            }}
          />
        ) : (
          <UserAvatar name={name} size={size} fontSize={Math.round(size * 0.36)} />
        )}
        <Stack spacing={0.75}>
          <Typography
            variant="body2"
            sx={{ fontWeight: 600, color: "text.primary", letterSpacing: 0.1 }}
          >
            {label}
          </Typography>
          {hint ? (
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.25 }}>
              {hint}
            </Typography>
          ) : null}
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", alignItems: "center" }}>
            <Button variant="outlined" component="label" size="small" disabled={uploading}>
              {uploading ? (
                <DataLoader size="xs" sx={{ mr: 1 }} />
              ) : null}
              {previewUrl ? "Change" : "Upload"}
              <input type="file" accept="image/*" hidden onChange={(e) => void handleFileChange(e)} />
            </Button>
            {previewUrl && onImageRemove && (
              <Button size="small" color="inherit" onClick={onImageRemove} disabled={uploading}>
                Remove
              </Button>
            )}
          </Stack>
        </Stack>
      </Stack>
      {uploadError && (
        <Alert severity="error" sx={{ py: 0 }}>
          {uploadError}
        </Alert>
      )}
    </Stack>
  );
}
