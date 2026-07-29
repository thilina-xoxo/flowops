# FlowOps — Minimum Product Requirements

## 1. Product summary

FlowOps is a configurable request and approval platform for internal business use. The portfolio demo focuses on purchase requests while keeping the architecture extensible for leave, expense, equipment, supplier, and IT requests.

The application must demonstrate custom business-rule implementation, role-based access control, multi-stage approvals, secure data access, auditability, operational dashboards, and a polished working demo.

## 2. Demo scope

### In scope

- Authentication
- Role-based dashboards
- Purchase request creation
- Rule-driven approval paths
- Manager, finance, and director approval
- Comments
- Attachments
- Status and approval history
- Audit logs
- Admin-visible workflow configuration
- Seeded demo accounts and demo data
- Vercel deployment

### Out of scope for version 1

- Real payment processing
- Real ERP integration
- Multi-tenant billing
- Production-grade email delivery
- Native mobile application
- Complex workflow designer
- High-volume background processing

## 3. User roles

### ROLE-001 Employee

An employee can sign in, create a purchase request, save a draft, edit or delete their own draft, submit their own request, view their own requests, add comments, upload supporting documents, and see status and approval history.

An employee cannot view another employee's private request, edit a submitted request, choose approvers directly, change workflow status directly, or modify an audit log.

### ROLE-002 Manager

A manager can perform permitted employee actions, view requests assigned to them, approve or reject the active manager step, add an approval comment, and view relevant request history.

A manager cannot approve a request when they are not the assigned approver, the request is not awaiting manager approval, or a preceding required stage is incomplete.

### ROLE-003 Finance

A finance user can view requests awaiting finance review, approve or reject the active finance step, add an approval comment, and view request values and attachments. Finance cannot act before manager approval.

### ROLE-004 Director

A director can view requests awaiting director review, approve or reject the active director step, and add an approval comment. A director cannot act before manager and finance approval.

### ROLE-005 Administrator

An administrator can view all requests, users, departments, workflow rules, audit logs, and reporting dashboards, and can activate or deactivate workflow rules. Administrators must not rewrite completed request history.

## 4. Purchase request data

### REQ-001 Required fields

- title
- business justification
- amount
- currency
- department
- requested-by user
- required-by date
- category
- current status
- created and updated timestamps

### REQ-002 Optional fields

- supplier name
- supporting attachment
- employee comment
- cost center
- reference number

### REQ-003 Validation

- Title: 5–120 characters.
- Business justification: 20–2,000 characters.
- Amount: greater than 0.
- Required-by date: today or later at submission time.
- Currency: controlled list; default `USD` for the demo.
- Submitted requests must contain all required values.
- Drafts may be incomplete.

## 5. Workflow rules

### WF-001 Low-value request

Amount below $500:

1. Manager approval
2. Request approved

### WF-002 Medium-value request

Amount from $500 through $5,000:

1. Manager approval
2. Finance approval
3. Request approved

### WF-003 High-value request

Amount above $5,000:

1. Manager approval
2. Finance approval
3. Director approval
4. Request approved

### WF-004 Rule evaluation

- The server must determine the approval path.
- The browser must not submit approver IDs or the final approval path as trusted data.
- The applicable workflow rule must be saved with the request.
- Approval steps must be generated when the request is submitted.
- Request submission and approval-step creation must be atomic.

### WF-005 Stage ordering

- Only the active pending stage may be approved or rejected.
- A later stage cannot be acted on early.
- Approval advances the request to the next required stage.
- Approval of the final stage changes the request status to `approved`.
- Rejection changes the request status to `rejected`.
- A rejected workflow cannot continue.

### WF-006 Request states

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

- Employees can select their own permitted requests.
- Employees can insert requests owned by themselves.
- Employees can update or delete only their own drafts.
- Assigned approvers can select requests and approval steps assigned to them.
- Only authorized server-side logic may change workflow states.
- Users cannot directly insert, update, or delete audit logs.
- Administrators can read all application records required by the demo.
- All protected tables must have RLS enabled.

## 7. Comments and attachments

### COM-001 Comments

- Permitted users can add comments.
- Comments must show author and timestamp.
- Comments cannot be silently edited after submission in version 1.
- Approval comments must be linked to the relevant approval action.

### FILE-001 Attachments

- Store files in Supabase Storage.
- Permit PDF, PNG, JPG, JPEG, DOC, and DOCX.
- Maximum demo file size: 5 MB.
- File access must follow request access permissions.
- Use generated storage paths rather than trusting raw user filenames.

## 7A. Reviewer-requested changes and employee response

### CHG-001 Reviewer-requested changes

An assigned manager, finance approver, or director may request changes only for
the active approval step they own. Requesting changes pauses that approval step,
records the requesting stage, changes the request status to
`awaiting_employee_response`, assigns the response to the employee who owns the
request, creates an in-app notification, and writes an audit log entry.

### CHG-002 Response types and modes

Supported request types are clarification, supporting document, correct request
details, additional information, and other. Supported response modes are reply
only, upload supporting document, edit selected fields, and edit and attach
documents. The reviewer message is required, and employee field corrections must
be limited to the fields explicitly allowed by the reviewer.

### CHG-003 Employee response

Only the request owner may respond to an open change request. The response may
include a message, permitted field corrections, and permitted attachments. After
the response is submitted, the request returns to the approval stage that
requested the change and the same approver must review it before approving or
rejecting.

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

### AUTH-004 Change request authorization

Users cannot spoof requester, responder, approval stage, response ownership, or
notification recipient IDs. Unrelated employees cannot view or respond to change
requests. Later approval stages cannot activate while a request is awaiting
employee response. Audit logs remain append-only for normal users.

## 8. Auditability

### AUD-001 Audit log events

Create an audit entry for draft creation, draft update, submission, approval, rejection, cancellation, attachment upload, and administrator rule activation or deactivation.

### AUD-002 Audit record

Each audit entry must contain event ID, request ID when applicable, actor user ID, event type, old state, new state, timestamp, and structured metadata. Audit logs are append-only for normal users.

## 9. Dashboards

### DASH-001 Employee dashboard

Show my draft requests, submitted requests, approved requests, rejected requests, and recent activity.

### DASH-002 Approver dashboard

Show approvals awaiting my action, recently approved, recently rejected, request amount, requester, department, and submitted date.

### DASH-003 Administrator dashboard

Show total requests, pending requests, approved requests, rejected requests, requests by department, requests by status, and average approval duration where data exists.

### DASH-004 Tables

Use TanStack Table for request and approval lists that need sorting, filtering, pagination, status filtering, or row actions.

## 10. Demo experience

### DEMO-001 Demo users

Seed clearly labeled demo accounts for employee, manager, finance, director, and administrator. Do not place actual passwords in the repository.

### DEMO-002 Demo data

Seed synthetic departments, profiles, workflow rules, draft requests, pending requests at different stages, approved and rejected requests, and audit events.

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
- Controlled workflow state transitions.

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

### NFR-004 Reliability

- Atomic operations for workflow submission and transitions.
- Helpful error messages without exposing secrets.
- Build, lint, and type-check must pass before release.

### NFR-005 Performance

- Paginate long tables.
- Avoid unnecessary client-side data loading.
- Use server-side fetching where appropriate.
- Add indexes for ownership, status, assigned approver, and timestamps.

## 13. Acceptance scenarios

### AC-001 Low-value request

Given an employee submits a request for $200, when the manager approves it, then the request becomes approved.

### AC-002 Medium-value request

Given an employee submits a request for $1,500, when the manager approves it, then it moves to finance; when finance approves it, then it becomes approved.

### AC-003 High-value request

Given an employee submits a request for $8,000, when manager and finance approve it in order, then it moves to the director; when the director approves it, then it becomes approved.

### AC-004 Unauthorized approval

Given a user is not the assigned approver, when they attempt to approve a request, then the operation is rejected and the workflow remains unchanged.

### AC-005 Stage skipping

Given a request is awaiting manager approval, when finance attempts to approve it, then the operation is rejected.

### AC-006 Submitted request editing

Given an employee has submitted a request, when they attempt to edit its amount, then the operation is rejected.

### AC-007 Rejection

Given an active approver rejects a request, then the request becomes rejected, remaining approval steps cannot be completed, and an audit entry is created.

### AC-008 RLS isolation

Given two employees exist, when employee A queries requests, then employee A cannot access employee B's private requests.

### AC-009 Reviewer requests changes

Given an assigned active reviewer requests clarification, when the request is
returned to the employee, then the request becomes `awaiting_employee_response`,
the active step becomes `changes_requested`, the employee receives an unread
notification, and no later stage is activated.

### AC-010 Employee responds to requested changes

Given an employee responds to an open change request without changing material
fields, when the response is submitted, then the request returns to the same
reviewer and the same approval stage.

### AC-011 Material change restart

Given an employee changes amount, currency, department, category, or business
justification while responding, when the response is submitted, then the
workflow is re-evaluated and approval restarts from Manager.

## 14. Recommended implementation order

1. Initialize Next.js, TypeScript, Tailwind, and linting.
2. Install and configure shadcn/ui.
3. Create Supabase project and environment variables.
4. Add schema migrations and seed data.
5. Implement authentication and profiles.
6. Implement request drafts and submission.
7. Implement workflow generation.
8. Implement approval actions.
9. Add RLS policies and security tests.
10. Add dashboards and tables.
11. Add comments, attachments, and audit history.
12. Deploy to Vercel and validate demo accounts.
