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
import { useMemo, useState, useTransition } from "react";
import { ArrowUpDown } from "lucide-react";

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
import { setWorkflowRuleActive } from "@/lib/admin/workflow-rule-actions";
import type { WorkflowRuleListItem } from "@/lib/data/admin";
import { formatCurrency, formatDate, formatStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export function WorkflowRulesTable({ rules }: { rules: WorkflowRuleListItem[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "priority", desc: false },
  ]);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmRuleId, setConfirmRuleId] = useState<string | null>(null);

  function toggleRule(rule: WorkflowRuleListItem) {
    setError(null);
    setMessage(null);

    startTransition(async () => {
      const result = await setWorkflowRuleActive(rule.id, !rule.isActive);

      if (!result.ok) {
        setError(result.message ?? "Could not update approval rule.");
        return;
      }

      setConfirmRuleId(null);
      setMessage(result.message ?? "Approval rule updated.");
    });
  }

  const columns = useMemo<ColumnDef<WorkflowRuleListItem>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: "minAmount",
        header: "Minimum",
        cell: ({ row }) => formatCurrency(row.original.minAmount),
      },
      {
        accessorKey: "maxAmount",
        header: "Maximum",
        cell: ({ row }) =>
          row.original.maxAmount === null ? "No limit" : formatCurrency(row.original.maxAmount),
      },
      {
        accessorKey: "requiredStages",
        header: "Stages",
        cell: ({ row }) => row.original.requiredStages.map(formatStatus).join(" -> "),
      },
      {
        accessorKey: "isActive",
        header: "Status",
        cell: ({ row }) => (
          <StatusBadge status={row.original.isActive ? "active" : "inactive"} />
        ),
      },
      { accessorKey: "priority", header: "Priority" },
      {
        accessorKey: "createdAt",
        header: "Created",
        cell: ({ row }) => formatDate(row.original.createdAt),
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
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/admin/workflow-rules/${row.original.id}/edit`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Edit
            </Link>
            {row.original.isActive && confirmRuleId !== row.original.id ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => setConfirmRuleId(row.original.id)}
              >
                Deactivate
              </Button>
            ) : (
              <Button
                type="button"
                variant={row.original.isActive ? "destructive" : "secondary"}
                size="sm"
                disabled={isPending}
                onClick={() => toggleRule(row.original)}
              >
                {row.original.isActive ? "Confirm" : "Activate"}
              </Button>
            )}
          </div>
        ),
      },
    ],
    [confirmRuleId, isPending]
  );

  const filteredRules = useMemo(() => {
    return rules.filter((rule) => {
      const matchesSearch =
        search.trim().length === 0 ||
        rule.name.toLowerCase().includes(search.toLowerCase());
      const matchesStatus =
        status === "all" ||
        (status === "active" && rule.isActive) ||
        (status === "inactive" && !rule.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [rules, search, status]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filteredRules,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search rules"
            className="sm:w-64"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="all">All rules</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div className="text-sm">
          {error ? <span className="text-destructive">{error}</span> : null}
          {message ? <span className="text-emerald-600">{message}</span> : null}
        </div>
      </div>

      <div className="grid gap-3 md:hidden">
        {table.getRowModel().rows.length ? (
          table.getRowModel().rows.map((row) => (
            <article key={row.original.id} className="rounded-lg border bg-card p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{row.original.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatCurrency(row.original.minAmount)} to{" "}
                    {row.original.maxAmount === null
                      ? "No limit"
                      : formatCurrency(row.original.maxAmount)}
                  </p>
                </div>
                <StatusBadge status={row.original.isActive ? "active" : "inactive"} />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                {row.original.requiredStages.map(formatStatus).join(" -> ")}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">
                  Priority {row.original.priority} · Updated {formatDate(row.original.updatedAt)}
                </span>
                <Link
                  href={`/admin/workflow-rules/${row.original.id}/edit`}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  Edit
                </Link>
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
            No approval rules match the current filters.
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
                  {header.column.getCanSort() ? (
                    <button
                      type="button"
                      className="font-medium"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <span className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown className="size-3" aria-hidden="true" />
                      </span>
                      {header.column.getIsSorted() === "asc" ? " ↑" : null}
                      {header.column.getIsSorted() === "desc" ? " ↓" : null}
                    </button>
                  ) : (
                    flexRender(header.column.columnDef.header, header.getContext())
                  )}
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
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                No approval rules found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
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
