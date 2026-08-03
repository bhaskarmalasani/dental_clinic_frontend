"use client";

import { User } from "lucide-react";
import Box from "@mui/material/Box";
import { mediaUrl } from "@/lib/media";

export function getUserInitials(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "";
  return trimmed
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function UserAvatar({
  name,
  photo,
  size = 40,
  fontSize,
}: {
  name: string;
  photo?: string;
  size?: number;
  fontSize?: number;
}) {
  const initials = getUserInitials(name);

  if (photo) {
    return (
      <Box
        component="img"
        src={mediaUrl(photo)}
        alt={name || "Profile photo"}
        sx={{
          height: size,
          width: size,
          flexShrink: 0,
          borderRadius: 2,
          objectFit: "cover",
          border: "1px solid",
          borderColor: "divider",
          bgcolor: "#fff",
        }}
      />
    );
  }

  return (
    <Box
      sx={{
        display: "flex",
        height: size,
        width: size,
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 2,
        bgcolor: initials ? "primary.main" : "grey.300",
        color: initials ? "#fff" : "text.secondary",
        fontSize: fontSize ?? Math.max(12, Math.round(size * 0.36)),
        fontWeight: 700,
        border: "1px solid",
        borderColor: initials ? "primary.dark" : "grey.400",
      }}
    >
      {initials || <User size={Math.max(14, Math.round(size * 0.42))} />}
    </Box>
  );
}
