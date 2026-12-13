# Supabase foundation

The Supabase project for NEXTGEN AI WORKFORCE has been created in the NEXTGEN AI WORKFORCE organization.

- Project name: `nextgen-ai-workforce`
- Project reference: `ycjxyzezvzsgcdbunfju`
- Region: `eu-west-3` (Paris)
- Initial state: `ACTIVE_HEALTHY`
- Initial migration: `20261213144240_initial_workforce_schema`

## Database foundation

The initial migration creates nine public tables:

- `profiles`
- `projects`
- `agent_catalog`
- `project_agents`
- `missions`
- `agent_tasks`
- `approvals`
- `artifacts`
- `audit_events`

Row Level Security is enabled on all nine tables. User-owned project data is scoped through `auth.uid()` and project ownership. The agent catalog is readable by authenticated users. Audit events are append-only for authenticated clients.

The profile trigger creates a profile when a new Supabase Auth user is registered. The initial catalog contains Workforce Manager, Software Engineer, Web Researcher, 3D Architect, Quality Assurance and Knowledge Manager.

## Edge Function

`functions/workforce-api/index.ts` is the initial authenticated mission-planning API source.

It:
- validates the caller's Supabase session;
- plans a mission for a project the caller is allowed to access;
- routes the mission to specialist task records;
- marks potentially sensitive missions as awaiting approval;
- records an audit event.

It does **not** call an AI model, execute tasks, deploy code or spend money. The function must be deployed with JWT verification enabled. Deployment is intentionally pending until the public endpoint is approved.

## Secrets and frontend configuration

Never commit a service-role key, database password, or provider API key. Browser clients must use only the Supabase project URL and a publishable key. Provider secrets belong in server-side Supabase secrets.

## Next setup requirements

1. The owner signs in or creates their account in Supabase Auth.
2. Confirm the owner's profile and create the NOVA CITY project under that user.
3. Deploy the Edge Function after approval.
4. Build and test the mobile-first web interface.
5. Connect a deployment host only after a preview is reviewed.
