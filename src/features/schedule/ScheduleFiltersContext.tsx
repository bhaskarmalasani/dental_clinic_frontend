"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { addDays, addMonths, addWeeks, subDays, subMonths, subWeeks } from "date-fns";
import { usePathname } from "next/navigation";
import { resolveCaseWorkloadHours } from "@/lib/cases";
import {
  filterScheduleCases,
  formatScheduleViewTitle,
  getVisibleDayStrings,
} from "@/lib/schedule/buildScheduleEvents";
import { getTodayIso } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useUserAccount } from "@/providers/user-account-provider";
import { useListCasesQuery, useListProductsQuery, useUpdateCaseMutation, useUsers } from "@/store";
import type { CasesListParams } from "@/store/api/casesApi";
import type { Product } from "@/config/products";
import type { LabCase, User } from "@/types";

interface ScheduleFiltersContextValue {
  technicianFilter: string | null;
  setTechnicianFilter: (s: string | null) => void;
  technicians: string[];
  canClear: boolean;
  handleClear: () => void;
  cases: LabCase[];
  filteredCases: LabCase[];
  products: Product[];
  technicianUsers: User[];
  updateCase: (id: string, partial: Partial<LabCase>) => Promise<LabCase | void>;
  loading: boolean;
  visibleDays: string[];
  weekDays: string[];
  viewTitle: string;
  weekViewTitle: string;
  dayViewTitle: string;
  selectedDay: string;
  goToday: () => void;
  goPrev: () => void;
  goNext: () => void;
  goPrevWeek: () => void;
  goNextWeek: () => void;
  goPrevDay: () => void;
  goNextDay: () => void;
  goToDay: (isoDate: string) => void;
}

const ScheduleFiltersContext = createContext<ScheduleFiltersContextValue | null>(null);

export function ScheduleFiltersProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isDayCalendarView = pathname === "/schedule/day";
  const { user } = useAuth();
  const [updateCaseMutation] = useUpdateCaseMutation();
  const { getTechnicians } = useUsers();
  const { account } = useUserAccount();
  const isTechnician = (user?.role ?? account.role) === "technician";

  const technicianUsers = useMemo(() => {
    if (!user?.lab) return [];
    return getTechnicians(user.lab).filter((tech) => tech.active);
  }, [getTechnicians, user?.lab]);

  const selfTechnicianName = useMemo(() => {
    if (!isTechnician) return null;
    if (user?.id) {
      const match = technicianUsers.find((u) => u.id === user.id);
      if (match?.name) return match.name;
    }
    return user?.name || account.name || null;
  }, [isTechnician, user?.id, user?.name, account.name, technicianUsers]);

  const technicians = useMemo(
    () => technicianUsers.map((u) => u.name).sort(),
    [technicianUsers],
  );

  const [technicianFilter, setTechnicianFilter] = useState<string | null>(null);
  const [viewDate, setViewDate] = useState(() => new Date(`${getTodayIso()}T12:00:00`));

  useEffect(() => {
    if (!isTechnician || !selfTechnicianName) return;
    setTechnicianFilter((current) => current ?? selfTechnicianName);
  }, [isTechnician, selfTechnicianName]);

  const dayStrings = useMemo(() => getVisibleDayStrings(viewDate, "day"), [viewDate]);
  const selectedDay = dayStrings[0] ?? getTodayIso();

  const casesQueryParams = useMemo<CasesListParams>(
    () => (isDayCalendarView ? { scheduleDate: selectedDay } : { page: 0, limit: 500 }),
    [isDayCalendarView, selectedDay],
  );

  const { data: scheduleData, isLoading: scheduleLoading, isFetching: scheduleFetching } = useListCasesQuery(
    casesQueryParams,
    { skip: !user },
  );

  const { data: productsData } = useListProductsQuery({ page: 0, limit: 200 }, { skip: !user });

  const cases = useMemo(() => {
    const products = productsData?.products ?? [];
    return (scheduleData?.cases ?? []).map((c) => resolveCaseWorkloadHours(c, products));
  }, [scheduleData?.cases, productsData?.products]);

  const products = useMemo(() => productsData?.products ?? [], [productsData?.products]);

  const updateCase = useCallback(
    async (id: string, partial: Partial<LabCase>) => {
      if (Object.keys(partial).length === 0) return;
      return updateCaseMutation({ id, body: partial }).unwrap();
    },
    [updateCaseMutation],
  );

  const activeTechnician = technicianFilter ?? undefined;

  const filteredCases = useMemo(
    () => filterScheduleCases(cases, "all", "", activeTechnician),
    [cases, activeTechnician],
  );

  const visibleDays = useMemo(() => getVisibleDayStrings(viewDate, "month"), [viewDate]);
  const weekDays = useMemo(() => getVisibleDayStrings(viewDate, "week"), [viewDate]);
  const viewTitle = useMemo(() => formatScheduleViewTitle(viewDate, "month"), [viewDate]);
  const weekViewTitle = useMemo(() => formatScheduleViewTitle(viewDate, "week"), [viewDate]);
  const dayViewTitle = useMemo(() => formatScheduleViewTitle(viewDate, "day"), [viewDate]);

  const handleClear = () => {
    setTechnicianFilter(isTechnician ? selfTechnicianName : null);
  };

  const canClear = isTechnician ? technicianFilter !== selfTechnicianName : !!technicianFilter;

  const value = useMemo<ScheduleFiltersContextValue>(
    () => ({
      technicianFilter,
      setTechnicianFilter,
      technicians,
      canClear,
      handleClear,
      cases,
      filteredCases,
      products,
      technicianUsers,
      updateCase,
      loading: isDayCalendarView ? scheduleLoading || scheduleFetching : scheduleLoading,
      visibleDays,
      weekDays,
      viewTitle,
      weekViewTitle,
      dayViewTitle,
      selectedDay,
      goToday: () => setViewDate(new Date(`${getTodayIso()}T12:00:00`)),
      goPrev: () => setViewDate((d) => subMonths(d, 1)),
      goNext: () => setViewDate((d) => addMonths(d, 1)),
      goPrevWeek: () => setViewDate((d) => subWeeks(d, 1)),
      goNextWeek: () => setViewDate((d) => addWeeks(d, 1)),
      goPrevDay: () => setViewDate((d) => subDays(d, 1)),
      goNextDay: () => setViewDate((d) => addDays(d, 1)),
      goToDay: (isoDate: string) => {
        if (!isoDate) return;
        setViewDate(new Date(`${isoDate}T12:00:00`));
      },
    }),
    [
      technicianFilter,
      technicians,
      canClear,
      cases,
      filteredCases,
      products,
      technicianUsers,
      updateCase,
      scheduleLoading,
      scheduleFetching,
      isDayCalendarView,
      visibleDays,
      weekDays,
      viewTitle,
      weekViewTitle,
      dayViewTitle,
      selectedDay,
    ],
  );

  return (
    <ScheduleFiltersContext.Provider value={value}>{children}</ScheduleFiltersContext.Provider>
  );
}

export function useScheduleFilters() {
  const ctx = useContext(ScheduleFiltersContext);
  if (!ctx) throw new Error("useScheduleFilters must be used within ScheduleFiltersProvider");
  return ctx;
}
