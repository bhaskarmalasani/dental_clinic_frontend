"use client";

import { useEffect, useMemo, useState } from "react";

const DEFAULT_ROWS_PER_PAGE = 10;
const ROWS_PER_PAGE_OPTIONS = [5, 10, 25, 50];

export function usePagination<T>(items: T[], defaultRowsPerPage = DEFAULT_ROWS_PER_PAGE) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(defaultRowsPerPage);

  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / rowsPerPage) || 1);

  useEffect(() => {
    setPage(0);
  }, [total]);

  useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(total / rowsPerPage) - 1);
    if (page > maxPage) setPage(maxPage);
  }, [page, total, rowsPerPage]);

  const paginatedItems = useMemo(
    () => items.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [items, page, rowsPerPage],
  );

  const handleRowsPerPageChange = (next: number) => {
    setRowsPerPage(next);
    setPage(0);
  };

  return {
    page,
    rowsPerPage,
    paginatedItems,
    total,
    pageCount,
    setPage,
    setRowsPerPage: handleRowsPerPageChange,
    rowsPerPageOptions: ROWS_PER_PAGE_OPTIONS,
  };
}
