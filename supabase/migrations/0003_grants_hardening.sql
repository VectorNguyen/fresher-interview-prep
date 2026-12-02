-- SPEC-13 Grants Hardening & Function search_path Lock

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

ALTER FUNCTION public.enforce_no_scores_while_active() SET search_path = '';
