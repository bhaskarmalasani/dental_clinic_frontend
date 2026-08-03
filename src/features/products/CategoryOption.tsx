"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { UserAvatar } from "@/components/ui/UserAvatar";
import type { ProductCategoryItem } from "@/config/products";
import { mediaUrl } from "@/lib/media";

export function CategoryThumbnail({
  category,
  size = 40,
}: {
  category: Pick<ProductCategoryItem, "name" | "image">;
  size?: number;
}) {
  if (category.image) {
    return (
      <Box
        component="img"
        src={mediaUrl(category.image)}
        alt={category.name}
        sx={{
          height: size,
          width: size,
          borderRadius: 1.5,
          objectFit: "cover",
          border: "1px solid",
          borderColor: "divider",
          flexShrink: 0,
        }}
      />
    );
  }

  return <UserAvatar name={category.name} size={size} fontSize={Math.max(12, Math.round(size * 0.35))} />;
}

export function CategoryOption({
  category,
  fontSize = 14,
}: {
  category: Pick<ProductCategoryItem, "name" | "image">;
  fontSize?: number;
}) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
      <CategoryThumbnail category={category} size={28} />
      <Typography variant="body2" sx={{ fontSize, fontWeight: 500 }}>
        {category.name}
      </Typography>
    </Stack>
  );
}
