# FlowOps — Minimum Product Requirements

## 1. Product summary

FlowOps is an invoice approval and payment authorisation system for internal business use. The demo focuses on supplier invoice submissions, controlled multi-stage approval, information requests, private invoice documents, and auditable payment authorisation.

The application must demonstrate custom invoice approval rules, role-based access control, multi-stage approval, secure document access, auditability, operational dashboards, and a polished working demo.

## 2. Demo scope

### In scope

- Authentication
- Role-based dashboards
- Supplier invoice creation
- Rule-driven approval paths
- Manager, finance, and director approval
- Comments
- Attachments
- Status and approval history
- Audit logs
- Admin-visible approval rule configuration
- Seeded demo accounts and demo data
- Vercel deployment

### Out of scope for version 1

- Real payment processing
- Real ERP integration
- Multi-tenant billing
- Production-grade email delivery
- Native mobile application
- Complex approval-rule designer
- High-volume background processing

## 3. User roles

### ROLE-001 Purchasing Officer

A Purchasing Officer can sign in, create an invoice submission, save an invoice draft, edit or delete their own draft, submit their own invoice, view invoices they submitted, read reviewer comments, upload invoice documents during permitted invoice or information-response flows, respond to information requests, and see compact approval progress.

A Purchasing Officer cannot approve invoices, reject invoices, view unrelated invoice submissions, add general comments to submitted invoice records, edit a submitted invoice except through an authorised information-response flow, choose approvers directly, change approval status directly, or modify an audit log.

### ROLE-002 Manager Approver

A Manager Approver can view invoices assigned to their manager approval stage, review supplier, cost, document, and justification details, approve, reject, request additional information, add an approval comment, and view relevant invoice history.

A Manager Approver cannot create invoices, edit submitted invoice data directly, approve an unassigned invoice, skip approval stages, or approve an invoice when it is not awaiting manager approval.

### ROLE-003 Finance Approver

A Finance Approver can view invoices awaiting finance review, validate supplier and financial details, inspect supporting documents, approve, reject, request clarification or additional documents, and confirm that an invoice is ready for director approval or payment authorisation. Finance cannot create invoice submissions or act before manager approval.

### ROLE-004 Director Approver

A Director Approver can view high-value invoices assigned to them, approve, reject, request additional information, and view the complete approval summary. A Director Approver cannot create invoice submissions or act before manager and finance approval.

### ROLE-005 Administrator

An administrator can view all invoices, users, departments, approval rules, audit logs, and reporting dashboards, and can activate or deactivate approval rules. Administrators must not create invoice submissions unless a future requirement explicitly allows it, and must not rewrite completed invoice history.

## 4. Invoice submission data

### REQ-001 Required fields

- invoice title
- business justification
- invoice amount
- currency
- department
- submitted-by user
- payment due date
- category
- current status
- created and updated timestamps

### REQ-002 Optional fields

- supplier name
- supporting attachment
- discussion note
- cost center
- invoice number or supplier reference

### REQ-003 Validation

- Title: 5–120 characters.
- Business justification: 20–2,000 characters.
- Amount: greater than 0.
- Required-by date: today or later at submission time.
- Currency: controlled list; default `USD` for the demo.
- Submitted invoices must contain all required values.
- Drafts may be incomplete.

## 5. Approval rules

### WF-001 Low-value invoice

Amount below $500:

1. Manager approval
2. Invoice approved for payment

### WF-002 Medium-value invoice

Amount from $500 through $5,000:

1. Manager approval
2. Finance approval
3. Invoice approved for payment

### WF-003 High-value invoice

Amount above $5,000:

1. Manager approval
2. Finance approval
3. Director approval
4. Invoice approved for payment

### WF-004 Rule evaluation

- The server must determine the approval path.
- The browser must not submit approver IDs or the final approval path as trusted data.
- The applicable approval rule must be saved with the invoice.
- Approval steps must be generated when the invoice is submitted.
- Invoice submission and approval-step creation must be atomic.

### WF-005 Stage ordering

- Only the active pending stage may be approved or rejected.
- A later stage cannot be acted on early.
- Approval advances the invoice to the next required stage.
- Approval of the final stage changes the invoice status to `approved`, shown as Approved for Payment.
- Rejection changes the invoice status to `rejected`.
- A rejected approval flow cannot continue.

### WF-006 Invoice states

- `draft`
- `submitted`
- `pending_manager`
- `pending_finance`
- `pending_director`
- `approved`
- `rejected`
- `cancelled`

State transitions must be validated on the server.

## 6. Authentication and authorization

### AUTH-001 Authentication

- Use Supabase email and password authentication.
- Unauthenticated users must be redirected to `/login`.
- Authenticated sessions must be validated server-side for protected routes.

### AUTH-002 User profile

Each authenticated user must have a profile containing user ID, full name, role, department, manager ID where applicable, and active status.

### AUTH-003 Row Level Security

- Purchasing Officers can select invoice submissions they own.
- Only Purchasing Officers can create invoice submissions.
- Purchasing Officers can update or delete only their own drafts.
- Assigned approvers can select invoices and approval steps assigned to them.
- Only authorized server-side logic may change approval states.
- Users cannot directly insert, update, or delete audit logs.
- Administrators can read all application records required by the demo.
- All protected tables must have RLS enabled.

## 7. Comments and attachments

### COM-001 Comments

- Permitted users can add comments.
- Comments must show author and timestamp.
- Comments cannot be silently edited after submission in version 1.
- Approval comments must be linked to the relevant approval action.
- On the Purchasing Officer invoice view, reviewer comments are read-only and Purchasing Officer replies must occur through an explicit information-request response, not through a general comment composer.

### FILE-001 Attachments

- Store files in Supabase Storage.
- Permit PDF, PNG, JPG, JPEG, DOC, and DOCX.
- Maximum demo file size: 5 MB.
- File access must follow invoice access permissions.
- Use generated storage paths rather than trusting raw user filenames.
- Submitted invoice views must not show permanent document-upload controls to Purchasing Officers. Additional documents may be uploaded only when an open information request permits supporting documents.

## 7A. Reviewer-requested information and Purchasing Officer response

### CHG-001 Reviewer-requested information

An assigned manager, finance approver, or director may request information only for
the active approval step they own. Requesting information pauses that approval step,
records the requesting stage, changes the request status to
`awaiting_employee_response`, assigns the response to the Purchasing Officer who owns the
invoice, creates an in-app notification, and writes an audit log entry.

### CHG-002 Response types and modes

Supported information request types are clarification, supporting document, correct request
details, additional information, and other. Supported response modes are reply
only, upload supporting document, edit selected fields, and edit and attach
documents. The reviewer message is required, and Purchasing Officer field corrections must
be limited to the fields explicitly allowed by the reviewer.

### CHG-003 Purchasing Officer response

Only the invoice owner may respond to an open information request. The response may
include a message, permitted field corrections, and permitted attachments. After
the response is submitted, the invoice returns to the approval stage that
requested the change and the same approver must review it before approving or
rejecting.

Requested-document uploads must appear inside the information-response panel rather
than as a permanent upload area on submitted invoice records.

### CHG-004 Material change restart

Material fields are amount, currency, department, category, and business
justification. Comment-only and attachment-only responses do not restart prior
approvals. If a material field changes after submission, the workflow must be
re-evaluated, unfinished approval steps must be invalidated, and approval must
restart from Manager with audit history preserved.

### NOTIF-001 In-app notifications

In-app notifications must support unread count, notification list, mark as read,
and links to the relevant request. Notifications must include request reference,
request title, actor name and role where applicable, request type or action
summary, short message, timestamp, unread status, and recipient ownership.

### AUTH-004 Information request authorization

Users cannot spoof requester, responder, approval stage, response ownership, or
notification recipient IDs. Unrelated Purchasing Officers cannot view or respond to information
requests. Later approval stages cannot activate while an invoice is awaiting
Purchasing Officer response. Audit logs remain append-only for normal users.

## 8. Auditability

### AUD-001 Audit log events

Create an audit entry for draft creation, draft update, submission, approval, rejection, cancellation, attachment upload, and administrator rule activation or deactivation.

### AUD-002 Audit record

Each audit entry must contain event ID, request ID when applicable, actor user ID, event type, old state, new state, timestamp, and structured metadata. Audit logs are append-only for normal users.

## 9. Dashboards

### DASH-001 Purchasing Officer dashboard

Show draft invoices, invoices awaiting approval, invoices approved for payment, rejected invoices, recent invoices, and invoices requiring additional information.

### DASH-002 Approver dashboard

Show approvals awaiting my action, recently approved, recently rejected, invoice amount, submitted-by user, department, and submitted date.

### DASH-003 Administrator dashboard

Show total invoices, pending invoices, invoices approved for payment, rejected invoices, invoices by department, invoices by status, and average approval duration where data exists.

### DASH-004 Tables

Use TanStack Table for invoice and approval lists that need sorting, filtering, pagination, status filtering, or row actions.

## 10. Demo experience

### DEMO-001 Demo users

Seed clearly labeled demo accounts for Purchasing Officer, manager, finance, director, and administrator roles. Do not place actual passwords in the repository.

### DEMO-002 Demo data

Seed synthetic departments, profiles, approval rules, draft invoices, pending invoices at different stages, approved and rejected invoices, and audit events.

### DEMO-003 Portfolio presentation

The deployed application must include a polished login page, role information for demo users, a short product explanation, responsive navigation, clear empty and error states, and no real company or personal information.

## 11. Minimum data model

Expected tables:

- `profiles`
- `departments`
- `workflow_rules`
- `requests`
- `approval_steps`
- `comments`
- `attachments`
- `audit_logs`

The implementation may add supporting tables when justified.

## 12. Non-functional requirements

### NFR-001 Security

- No service-role key in browser code.
- No secrets committed to Git.
- Server-side validation for mutations.
- RLS enabled and tested.
- Controlled approval state transitions.

### NFR-002 Maintainability

- TypeScript strict mode.
- Reusable validation schemas.
- Versioned SQL migrations.
- Clear separation of UI, business logic, and data access.
- No unexplained duplicated business rules.

### NFR-003 Usability

- Responsive design.
- Accessible labels and controls.
- Visible loading, error, empty, and success states.
- Consistent UI components.
- Standard Purchasing Officer invoice views should show compact stage-based approval progress and should not expose technical invoice history or raw audit activity.

### NFR-004 Reliability

- Atomic operations for invoice submission and approval transitions.
- Helpful error messages without exposing secrets.
- Build, lint, and type-check must pass before release.

### NFR-005 Performance

- Paginate long tables.
- Avoid unnecessary client-side data loading.
- Use server-side fetching where appropriate.
- Add indexes for ownership, status, assigned approver, and timestamps.

## 13. Acceptance scenarios

### AC-001 Low-value invoice

Given a Purchasing Officer submits an invoice for $200, when the Manager Approver approves it, then the invoice becomes Approved for Payment.

### AC-002 Medium-value invoice

Given a Purchasing Officer submits an invoice for $1,500, when the Manager Approver approves it, then it moves to Finance Review; when the Finance Approver approves it, then it becomes Approved for Payment.

### AC-003 High-value invoice

Given a Purchasing Officer submits an invoice for $8,000, when manager and finance approve it in order, then it moves to Director Approval; when the Director Approver approves it, then it becomes Approved for Payment.

### AC-004 Unauthorized approval

Given a user is not the assigned approver, when they attempt to approve an invoice, then the operation is rejected and the approval flow remains unchanged.

### AC-005 Stage skipping

Given an invoice is awaiting manager approval, when finance attempts to approve it, then the operation is rejected.

### AC-006 Submitted invoice editing

Given a Purchasing Officer has submitted an invoice, when they attempt to edit its amount outside an authorised information-response flow, then the operation is rejected.

### AC-007 Rejection

Given an active approver rejects an invoice, then the invoice becomes rejected, remaining approval steps cannot be completed, and an audit entry is created.

### AC-008 RLS isolation

Given two Purchasing Officers exist, when Purchasing Officer A queries invoices, then Purchasing Officer A cannot access Purchasing Officer B's private invoices.

### AC-009 Reviewer requests information

Given an assigned active reviewer requests clarification, when the invoice is
returned to the Purchasing Officer, then the invoice becomes `awaiting_employee_response`,
the active step becomes `changes_requested`, the Purchasing Officer receives an unread
notification, and no later stage is activated.

### AC-010 Purchasing Officer responds to requested information

Given a Purchasing Officer responds to an open information request without changing material
fields, when the response is submitted, then the invoice returns to the same
reviewer and the same approval stage.

### AC-011 Material change restart

Given a Purchasing Officer changes amount, currency, department, category, or business
justification while responding, when the response is submitted, then the
approval path is re-evaluated and approval restarts from Manager.

### AC-012 Purchasing Officer creation

Given a Purchasing Officer is authenticated, when they open the invoice creation page, then they may create and submit an invoice.

### AC-013 Manager creation restriction

Given a Manager Approver is authenticated, when they attempt to access the invoice creation route or creation RPC, then access is denied.

### AC-014 Finance creation restriction

Given a Finance Approver is authenticated, when they attempt to create an invoice, then access is denied.

### AC-015 Director creation restriction

Given a Director Approver is authenticated, when they attempt to create an invoice, then access is denied.

### AC-016 Administrator creation restriction

Given an Administrator is authenticated, when they attempt to create an invoice, then access is denied unless a future requirement explicitly allows administrator invoice creation.

### AC-017 Purchasing Officer invoice record

Given a Purchasing Officer opens an invoice they submitted, then the page shows invoice details, compact approval progress, read-only reviewer comments, and supporting documents without exposing technical audit history or permanent submitted-invoice upload controls.

### AC-018 Requested document response

Given an authorised reviewer requests a supporting document, when the Purchasing Officer opens the invoice, then document upload is available inside the Additional Information Required panel and not as a general document action.

## 14. Recommended implementation order

1. Initialize Next.js, TypeScript, Tailwind, and linting.
2. Install and configure shadcn/ui.
3. Create Supabase project and environment variables.
4. Add schema migrations and seed data.
5. Implement authentication and profiles.
6. Implement invoice drafts and submission.
7. Implement approval path generation.
8. Implement approval actions.
9. Add RLS policies and security tests.
10. Add dashboards and tables.
11. Add comments, attachments, and audit history.
12. Deploy to Vercel and validate demo accounts.
