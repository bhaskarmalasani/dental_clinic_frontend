"use client";

import { ImageFileUpload } from "@/components/ui/ImageFileUpload";
import type { ImageUploadScope } from "@/lib/media";

export function ProfilePhotoUpload({
  name,
  photo = "",
  size = 72,
  uploadScope = "users",
  uploadId,
  onPhotoChange,
  onPhotoRemove,
}: {
  name: string;
  photo?: string;
  size?: number;
  uploadScope?: ImageUploadScope;
  uploadId?: string;
  onPhotoChange: (url: string) => void;
  onPhotoRemove?: () => void;
}) {
  return (
    <ImageFileUpload
      name={name}
      image={photo}
      size={size}
      label="Profile photo"
      uploadScope={uploadScope}
      uploadId={uploadId}
      onImageChange={onPhotoChange}
      onImageRemove={onPhotoRemove}
    />
  );
}
