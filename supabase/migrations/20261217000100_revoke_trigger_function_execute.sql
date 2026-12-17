-- Trigger functions are only ever invoked by their triggers. Postgres checks
-- EXECUTE when a trigger is created, not when it fires, so revoking it from
-- the API roles keeps them out of /rest/v1/rpc without affecting the triggers.
-- (Flagged by the Supabase security advisor, lints 0028 / 0029.)
revoke execute on function
  public.set_updated_at(),
  public.handle_new_user(),
  public.protect_profile_identity(),
  public.sync_stage_completed_at(),
  public.sync_task_completed_at(),
  public.sync_blocker_resolved_at(),
  public.enforce_client_status_rules(),
  public.log_client_changes(),
  public.log_stage_changes(),
  public.log_task_changes(),
  public.log_blocker_changes(),
  public.log_note_added()
from public, anon, authenticated;
