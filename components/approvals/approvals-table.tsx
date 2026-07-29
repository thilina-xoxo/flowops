"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { ManagerApprovalActions } from "@/components/approvals/manager-approval-actions";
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
import { formatCurrency, formatDate, formatStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export function ApprovalsTable({ approvals }: { approvals: ApprovalItem[] }) {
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

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search invoices"
          className="sm:w-72"
          aria-label="Search invoices requiring approval"
        />
        {search ? (
          <Button type="button" variant="outline" onClick={() => setSearch("")}>
            Reset search
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 md:hidden">
        {filteredApprovals.length ? (
          filteredApprovals.map((approval) => (
            <ApprovalCard key={approval.stepId} approval={approval} />
          ))
        ) : (
          <div className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
            {search ? "No invoices match your search." : "No invoices require your approval."}
          </div>
        )}
      </div>

      <div className="hidden overflow-x-auto rounded-lg border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Submitted by</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredApprovals.length ? (
              filteredApprovals.map((approval) => (
                <ApprovalRow key={approval.stepId} approval={approval} />
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  {search ? "No invoices match your search." : "No invoices require your approval."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-sm text-muted-foreground">
        Showing {filteredApprovals.length} of {approvals.length} invoices requiring approval.
      </p>
    </div>
  );
}

function ApprovalCard({ approval }: { approval: ApprovalItem }) {
  const canAct = canActOnApproval(approval);

  return (
    <article className="rounded-lg border bg-card p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/requests/${approval.requestId}`} className="font-medium hover:underline">
            {approval.requestTitle ?? "Untitled invoice"}
          </Link>
          <p className="mt-1 text-sm text-muted-foreground">
            {approval.requesterName ?? "Unknown"} · {approval.departmentName ?? "No department"}
          </p>
        </div>
        <StatusBadge status={approval.requestStatus} />
      </div>
      <div className="mt-3 grid gap-1 text-sm text-muted-foreground">
        <span>{formatCurrency(approval.amount, approval.currency)}</span>
        <span>Submitted {formatDate(approval.submittedAt)}</span>
        <span>{formatStatus(approval.stage)} · {formatStatus(approval.stepStatus)}</span>
      </div>
      <div className="mt-3">
        {canAct ? <ApprovalActions approval={approval} /> : <ReviewLink requestId={approval.requestId} />}
      </div>
    </article>
  );
}

function ApprovalRow({ approval }: { approval: ApprovalItem }) {
  const canAct = canActOnApproval(approval);

  return (
    <TableRow>
      <TableCell>
        <Link href={`/requests/${approval.requestId}`} className="font-medium hover:underline">
          {approval.requestTitle ?? "Untitled invoice"}
        </Link>
      </TableCell>
      <TableCell>{approval.requesterName ?? "Unknown"}</TableCell>
      <TableCell>{approval.departmentName ?? "Not assigned"}</TableCell>
      <TableCell>{formatCurrency(approval.amount, approval.currency)}</TableCell>
      <TableCell>{formatDate(approval.submittedAt)}</TableCell>
      <TableCell>
        <div className="flex flex-col gap-1">
          <StatusBadge status={approval.requestStatus} />
          <span className="text-xs text-muted-foreground">
            {formatStatus(approval.stage)} · {formatStatus(approval.stepStatus)}
          </span>
        </div>
      </TableCell>
      <TableCell className="min-w-64">
        {canAct ? <ApprovalActions approval={approval} /> : <ReviewLink requestId={approval.requestId} />}
      </TableCell>
    </TableRow>
  );
}

function ApprovalActions({ approval }: { approval: ApprovalItem }) {
  return (
    <ManagerApprovalActions
      stepId={approval.stepId}
      stage={
        approval.stage === "director"
          ? "director"
          : approval.stage === "finance"
            ? "finance"
            : "manager"
      }
    />
  );
}

function ReviewLink({ requestId }: { requestId: string }) {
  return (
    <Link
      href={`/requests/${requestId}`}
      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
    >
      Review Invoice
    </Link>
  );
}

function canActOnApproval(approval: ApprovalItem) {
  return (
    approval.stepStatus === "active" &&
    approval.requestStatus === `pending_${approval.stage}`
  );
}
