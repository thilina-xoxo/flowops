"use client";

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type ColumnDef,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpDown, Eye } from "lucide-react";

import { StatusBadge } from "@/components/status/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { RequestListItem } from "@/lib/data/requests";
import type { RequestStatus } from "@/lib/workflow/purchase-request";
import { requestStatuses } from "@/lib/validation/request";
import { formatCurrency, formatDate, formatStatus } from "@/lib/formatters";

const INVOICE_TABLE_PAGE_SIZE = 5;

export function RequestsTable({
  requests,
  initialStatus = "all",
}: {
  requests: RequestListItem[];
  initialStatus?: string;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(
    initialStatus === "all" ||
      requestStatuses.includes(initialStatus as RequestStatus)
      ? initialStatus
      : "all"
  );
  const [category, setCategory] = useState("all");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "updatedAt", desc: true },
  ]);

  const columns = useMemo<ColumnDef<RequestListItem>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Invoice",
        cell: ({ row }) => (
          <div className="min-w-0">
            <Link
              className="font-medium [overflow-wrap:anywhere] hover:underline"
              href={`/requests/${row.original.id}`}
            >
              {row.original.title ?? "Untitled invoice draft"}
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              {row.original.category ?? "Uncategorized"}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "referenceNumber",
        header: "Invoice number",
        cell: ({ row }) => (
          <span className={cn(!row.original.referenceNumber && "text-muted-foreground")}>
            {row.original.referenceNumber ?? "Not set"}
          </span>
        ),
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => formatCurrency(row.original.amount, row.original.currency),
      },
      { accessorKey: "category", header: "Category" },
      {
        accessorKey: "requiredBy",
        header: "Due date",
        cell: ({ row }) => formatDate(row.original.requiredBy),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "updatedAt",
        header: "Updated",
        cell: ({ row }) => formatDate(row.original.updatedAt),
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <Link
            href={`/requests/${row.original.id}`}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <Eye />
            Open
          </Link>
        ),
      },
    ],
    []
  );

  const categories = useMemo(
    () =>
      Array.from(
        new Set(requests.map((request) => request.category).filter(Boolean))
      ).sort() as string[],
    [requests]
  );

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const matchesSearch =
        search.trim().length === 0 ||
        (request.title ?? "").toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === "all" || request.status === status;
      const matchesCategory = category === "all" || request.category === category;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [category, requests, search, status]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filteredRequests,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: INVOICE_TABLE_PAGE_SIZE,
      },
    },
  });

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search invoices"
            className="sm:w-64"
            aria-label="Search invoices"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="all">All statuses</option>
            {requestStatuses.map((requestStatus) => (
              <option key={requestStatus} value={requestStatus}>
                {formatStatus(requestStatus)}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {categories.map((requestCategory) => (
              <option key={requestCategory} value={requestCategory}>
                {requestCategory}
              </option>
            ))}
          </select>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setSearch("");
            setStatus("all");
            setCategory("all");
          }}
        >
          Reset filters
        </Button>
      </div>

      <div className="grid gap-3 md:hidden">
        {table.getRowModel().rows.length ? (
          table.getRowModel().rows.map((row) => (
            <article key={row.original.id} className="rounded-lg border bg-card p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    className="font-medium hover:underline"
                    href={`/requests/${row.original.id}`}
                  >
                    {row.original.title ?? "Untitled invoice draft"}
                  </Link>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {row.original.category ?? "Uncategorized"} ·{" "}
                    {formatCurrency(row.original.amount, row.original.currency)}
                  </p>
                </div>
                <StatusBadge status={row.original.status} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">
                  Updated {formatDate(row.original.updatedAt)}
                </span>
                <Link
                  href={`/requests/${row.original.id}`}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  Open
                </Link>
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
            No invoices match the current filters.
          </div>
        )}
      </div>

      <div className="hidden overflow-x-auto rounded-lg border md:block">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  <button
                    className="font-medium"
                    type="button"
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <ArrowUpDown className="size-3" aria-hidden="true" />
                    </span>
                    {header.column.getIsSorted() === "asc" ? " ↑" : null}
                    {header.column.getIsSorted() === "desc" ? " ↓" : null}
                  </button>
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      cell.column.id === "title" && "max-w-72 whitespace-normal",
                      cell.column.id === "actions" && "w-20"
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                No invoices found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      </div>

      <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>
          Showing {table.getRowModel().rows.length} of {filteredRequests.length} invoices · Page{" "}
          {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
