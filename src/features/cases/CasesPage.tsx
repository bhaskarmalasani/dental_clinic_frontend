"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, startTransition } from "react";
import Button from "@mui/material/Button";
import { DataLoader } from "@/components/ui/DataLoader";
import Alert from "@mui/material/Alert";
import MenuItem from "@mui/material/MenuItem";
import { CaseStatusSelect } from "@/features/cases/CaseStatus";
import { CaseTable } from "@/features/cases/CaseTable";
import { PageFilterBar, PageFilterSearch, PageFilterSelect } from "@/components/layout/PageFilterBar";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { ALL_FILTER_LABELS } from "@/config/filterLabels";
import { PRIORITY_OPTIONS, normalizeCaseStatus } from "@/config/constants";
import {
  CASE_LIST_FILTER_LABELS,
  filterCasesByListFilter,
  parseCaseListFilter,
  type CaseListFilter,
} from "@/lib/cases";
import { useAuth } from "@/providers/auth-provider";
import { useListCasesQuery } from "@/store/api/casesApi";
import { useProducts } from "@/store/hooks/useProducts";
import type { CaseStatus, Priority } from "@/types";

function parseStatusParam(value: string | null): CaseStatus | "" {
  return normalizeCaseStatus(value);
}

function CasesPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { products } = useProducts({ page: 0, limit: 200 });
  const status = parseStatusParam(searchParams.get("status"));
  const listFilter = parseCaseListFilter(searchParams.get("filter"));
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [priority, setPriority] = useState<Priority | "">("");
  const [product, setProduct] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearchDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const listParams = useMemo(
    () => ({
      page: 0,
      limit: 500,
      search: searchDebounced || undefined,
      status: status || undefined,
      priority: priority || undefined,
      productId: product || undefined,
    }),
    [searchDebounced, status, priority, product],
  );

  const { data, isLoading, isFetching, isError, error } = useListCasesQuery(listParams, { skip: !user });
  const allCases = data?.cases ?? [];

  const updateSearchParams = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    const query = params.toString();
    const href = query ? `${pathname}?${query}` : pathname;
    startTransition(() => {
      router.replace(href);
    });
  };

  const setStatusFilter = (next: CaseStatus | "") => {
    updateSearchParams((params) => {
      if (next) params.set("status", next);
      else params.delete("status");
    });
  };

  const setListFilter = (next: CaseListFilter | "") => {
    updateSearchParams((params) => {
      if (next) params.set("filter", next);
      else params.delete("filter");
    });
  };

  const filtered = useMemo(() => {
    let list = [...allCases];
    if (listFilter) list = filterCasesByListFilter(list, listFilter);
    return list;
  }, [allCases, listFilter]);

  const listLoading = isLoading && filtered.length === 0;

  const canClearFilters = !!search.trim() || !!status || !!listFilter || !!priority || !!product;

  const handleClearFilters = () => {
    setSearch("");
    setPriority("");
    setProduct("");
    updateSearchParams((params) => {
      params.delete("status");
      params.delete("filter");
    });
  };

  const advancedActiveCount = (priority ? 1 : 0) + (product ? 1 : 0);

  const listError =
    isError && error && "message" in error ? String(error.message) : isError ? "Failed to load cases" : null;

  return (
    <>
      <PageHeader
        title="Cases"
        loading={isFetching && !isLoading}
        action={
          <Button component={Link} href="/cases/new" variant="contained">
            + Add Case
          </Button>
        }
      />
      {listError ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {listError}
        </Alert>
      ) : null}
      <PageFilterBar
        onClear={handleClearFilters}
        canClear={canClearFilters}
        advancedActive={advancedActiveCount > 0}
        advancedActiveCount={advancedActiveCount}
        advanced={
          <>
            <PageFilterSelect
              label="Priority"
              labelId="cases-priority-filter"
              value={priority}
              onChange={setPriority}
            >
              <MenuItem value="">{ALL_FILTER_LABELS.priorities}</MenuItem>
              {PRIORITY_OPTIONS.map(({ value, label }) => (
                <MenuItem key={value} value={value}>{label}</MenuItem>
              ))}
            </PageFilterSelect>
            <PageFilterSelect
              label="Product"
              labelId="cases-product-filter"
              value={product}
              onChange={setProduct}
            >
              <MenuItem value="">{ALL_FILTER_LABELS.products}</MenuItem>
              {products.map((p) => (
                <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
              ))}
            </PageFilterSelect>
          </>
        }
      >
        <PageFilterSearch
          placeholder="Patient, dentist, case #..."
          value={search}
          onChange={setSearch}
        />
        <PageFilterSelect
          label="Quick Filter"
          labelId="cases-list-filter"
          value={listFilter}
          onChange={setListFilter}
        >
          <MenuItem value="">{ALL_FILTER_LABELS.cases}</MenuItem>
          {(Object.entries(CASE_LIST_FILTER_LABELS) as [CaseListFilter, string][]).map(([value, label]) => (
            <MenuItem key={value} value={value}>{label}</MenuItem>
          ))}
        </PageFilterSelect>
        <CaseStatusSelect
          labelId="cases-status-filter"
          value={status}
          onChange={(v) => setStatusFilter(v as CaseStatus | "")}
          includeAll="statuses"
          labelPlacement="above"
        />
      </PageFilterBar>
      <Card>
        <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
          {listLoading ? (
            <DataLoader centered size="md" />
          ) : (
            <CaseTable
              cases={filtered}
              showActions
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}

export function CasesPage() {
  return (
    <Suspense fallback={null}>
      <CasesPageContent />
    </Suspense>
  );
}
