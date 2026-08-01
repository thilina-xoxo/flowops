"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertCircle, Clock3, Search } from "lucide-react";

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
import type { ApprovalItem } from "@/lib/data/approvals";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export function ApprovalsTable({
  approvals,
  role,
}: {
  approvals: ApprovalItem[];
  role: string | null;
}) {
  const [search, setSearch] = useState("");

  const filteredApprovals = useMemo(() => {
    return approvals.filter((approval) => {
      const query = search.trim().toLowerCase();
      return (
        query.length === 0 ||
        (approval.requestTitle ?? "").toLowerCase().includes(query) ||
        (approval.requesterName ?? "").toLowerCase().includes(query) ||
        (approval.departmentName ?? "").toLowerCase().includes(query)
      );
    });
  }, [approvals, search]);

  const hasFilters = search.trim().length > 0;

  return (
    <div className="grid gap-5">
      <ApprovalSummary count={approvals.length} role={role} />

      <div className="flex flex-col gap-3 border-y py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by invoice, submitter, or department"
            className="h-9 pl-8"
            aria-label="Search invoices requiring approval"
          />
        </div>
        <div className="flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:justify-end">
          <span>
            Showing {filteredApprovals.length} of {approvals.length} invoices
          </span>
          {hasFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={() => setSearch("")}>
              Reset filters
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 md:hidden">
        {filteredApprovals.length ? (
          filteredApprovals.map((approval) => (
            <ApprovalCard key={approval.stepId} approval={approval} />
          ))
        ) : (
          <ApprovalEmptyState hasFilters={hasFilters} onReset={() => setSearch("")} />
        )}
      </div>

      <div className="hidden overflow-x-auto rounded-lg border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Submitted by</TableHead>
              <TableHead>Department</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-36">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredApprovals.length ? (
              filteredApprovals.map((approval) => (
                <ApprovalRow key={approval.stepId} approval={approval} />
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="h-32">
                  <ApprovalEmptyState hasFilters={hasFilters} onReset={() => setSearch("")} />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function ApprovalSummary({ count, role }: { count: number; role: string | null }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
        <p className="text-sm font-medium text-muted-foreground">Awaiting my review</p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <p className="text-2xl font-semibold">{count}</p>
          <StatusBadge status="active" />
        </div>
      </div>
      <div className="rounded-lg border p-4">
        <p className="text-sm font-medium text-muted-foreground">Current responsibility</p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <p className="text-base font-semibold">{getStageLabel(role)}</p>
          <Clock3 className="size-4 text-muted-foreground" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

function ApprovalCard({ approval }: { approval: ApprovalItem }) {
  const requesterName = approval.requesterName ?? "Purchasing Officer";

  return (
    <article className="rounded-lg border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={`/requests/${approval.requestId}`}
            className="line-clamp-2 font-medium hover:underline"
          >
            {approval.requestTitle ?? "Untitled invoice"}
          </Link>
          <p className="mt-1 text-sm text-muted-foreground">
            Submitted by {requesterName}
          </p>
        </div>
        <StatusBadge status={approval.requestStatus} />
      </div>
      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <ApprovalMeta label="Amount" value={formatCurrency(approval.amount, approval.currency)} />
        <ApprovalMeta label="Submitted" value={formatDate(approval.submittedAt)} />
        <ApprovalMeta label="Department" value={approval.departmentName ?? "Not assigned"} />
        <ApprovalMeta label="Stage" value={getStageLabel(approval.stage)} />
      </div>
      <div className="mt-3">
        <ReviewLink requestId={approval.requestId} />
      </div>
    </article>
  );
}

function ApprovalRow({ approval }: { approval: ApprovalItem }) {
  const requesterName = approval.requesterName ?? "Purchasing Officer";

  return (
    <TableRow className="hover:bg-muted/40">
      <TableCell className="max-w-72 whitespace-normal">
        <div className="min-w-0">
          <Link
            href={`/requests/${approval.requestId}`}
            className="font-medium [overflow-wrap:anywhere] hover:underline"
          >
            {approval.requestTitle ?? "Untitled invoice"}
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">
            {approval.departmentName ?? "Department not assigned"}
          </p>
        </div>
      </TableCell>
      <TableCell>{requesterName}</TableCell>
      <TableCell>{approval.departmentName ?? "Not assigned"}</TableCell>
      <TableCell className="text-right font-medium">
        {formatCurrency(approval.amount, approval.currency)}
      </TableCell>
      <TableCell>{formatDate(approval.submittedAt)}</TableCell>
      <TableCell>
        <span className="text-sm font-medium">{getStageLabel(approval.stage)}</span>
      </TableCell>
      <TableCell>
        <StatusBadge status={approval.stepStatus} />
      </TableCell>
      <TableCell className="w-36">
        <ReviewLink requestId={approval.requestId} />
      </TableCell>
    </TableRow>
  );
}

function ReviewLink({ requestId }: { requestId: string }) {
  return (
    <Link
      href={`/requests/${requestId}`}
      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full sm:w-auto")}
      aria-label="Review invoice"
    >
      Review Invoice
    </Link>
  );
}

function ApprovalMeta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  );
}

function ApprovalEmptyState({
  hasFilters,
  onReset,
}: {
  hasFilters: boolean;
  onReset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-8 text-center">
      <AlertCircle className="size-5 text-muted-foreground" aria-hidden="true" />
      <p className="mt-3 font-medium">
        {hasFilters ? "No matching invoices" : "No invoices awaiting your approval"}
      </p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {hasFilters
          ? "Try adjusting your search or filters."
          : "Invoices assigned to your approval stage will appear here."}
      </p>
      {hasFilters ? (
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={onReset}>
          Reset filters
        </Button>
      ) : null}
    </div>
  );
}

function getStageLabel(stage: string | null) {
  if (stage === "manager") return "Manager Review";
  if (stage === "finance") return "Finance Review";
  if (stage === "director") return "Director Approval";
  return "Approval Review";
}
