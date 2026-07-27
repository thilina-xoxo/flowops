# AGENTS.md — FlowOps

## Project purpose

FlowOps is a portfolio-ready business workflow and approval platform. It demonstrates the ability to convert custom business requirements into a secure, working software solution.

## Required stack

- Next.js App Router
- React
- TypeScript with strict mode
- Tailwind CSS
- shadcn/ui
- TanStack Table for advanced tables
- React Hook Form
- Zod
- Supabase PostgreSQL
- Supabase Auth
- Supabase Row Level Security
- Supabase Storage
- Vercel for deployment

Do not introduce a separate backend framework unless a requirement cannot be implemented safely with Next.js and Supabase.

## Source of truth

Before implementing any feature:

1. Read `docs/requirements.md`.
2. Identify the relevant requirement IDs.
3. State assumptions when a requirement is unclear.
4. Implement only the requested scope.
5. Update documentation when behavior changes.

## Architecture rules

- Use Server Components by default.
- Use Client Components only when browser interactivity is required.
- Keep business logic out of presentation components.
- Place reusable validation schemas in `lib/validation`.
- Place Supabase clients in `lib/supabase`.
- Use server actions or route handlers for protected mutations.
- Never trust role, approver, status, amount, or owner values supplied by the browser.
- Calculate approval paths on the server.
- Store database changes as versioned SQL migrations under `supabase/migrations`.
- Enforce authorization with Row Level Security, not only hidden UI controls.
- Use database constraints for important workflow invariants.
- Record every significant workflow transition in `audit_logs`.
- Use transactions or database functions when multiple writes must succeed together.
- Never expose the Supabase service-role key to client-side code.
- Do not use `any` unless the reason is documented.
- Avoid unrelated refactors while implementing a feature.

## Security rules

- All protected tables must have Row Level Security enabled.
- Employees may access only records permitted by policy.
- Submitted requests cannot be edited by employees.
- Users cannot directly create, update, or delete audit records.
- Approval actions must verify the authenticated user is the assigned approver.
- Approval stages cannot be skipped.
- Server-side validation is mandatory even when client validation exists.
- File uploads must restrict file type, file size, and access policy.
- Secrets must exist only in environment variables.
- Never commit `.env.local`.

## UI rules

- Build a clean, professional SaaS-style interface.
- Ensure responsive behavior for desktop, tablet, and mobile.
- Use accessible labels, keyboard navigation, and visible focus states.
- Include loading, empty, success, and error states.
- Use shadcn/ui primitives before creating custom components.
- Use TanStack Table when sorting, filtering, pagination, or row actions are needed.
- Do not display actions that the current user cannot perform.
- Do not rely on disabled or hidden buttons as authorization.

## Data and workflow rules

- Monetary values must use an exact numeric database type.
- Store timestamps in UTC.
- Prefer UUID primary keys.
- Use database constraints or enums for controlled workflow states.
- Request creation, approval-step creation, and initial audit logging must be atomic.
- Rejection ends the active approval flow.
- Final approval changes the request to `approved`.
- Every transition must include actor, timestamp, old status, new status, and context.

## Testing requirements

For each business rule:

- Add a happy-path test.
- Add an invalid-state test.
- Add an unauthorized-access test where relevant.
- Run linting and type checking after changes.
- Test RLS behavior with different authenticated roles.
- Do not claim completion while required checks are failing.

Preferred commands:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

If a command is not yet configured, explain that clearly instead of inventing a successful result.

## Working style for Codex

For each task:

1. Read the relevant files.
2. Summarize the intended change.
3. List the requirement IDs being implemented.
4. Identify security or data-model implications.
5. Make the smallest coherent change.
6. Run appropriate checks.
7. Summarize changed files, test results, and remaining risks.

When asked to review code:

- Do not edit unless explicitly requested.
- Prioritize security, data integrity, requirement gaps, and regressions.
- Cite exact file paths and lines when possible.

When asked to implement:

- Do not create placeholder behavior that appears complete.
- Do not silently weaken a business rule.
- Do not seed real personal or company data.
