"use client";

import { ScheduleLayoutClient } from "@/features/schedule/ScheduleChrome";

export default function ScheduleLayout({ children }: { children: React.ReactNode }) {
  return <ScheduleLayoutClient>{children}</ScheduleLayoutClient>;
}
