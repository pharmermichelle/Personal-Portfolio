-- The hosted platform may already supply this event-trigger function.
-- Only the PC copy needs a prerequisite for the following original REVOKE.
DO $bootstrap$
BEGIN
  IF to_regprocedure('public.rls_auto_enable()') IS NULL THEN
    CREATE FUNCTION public.rls_auto_enable() RETURNS event_trigger
    LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $helper$
    DECLARE obj record;
    BEGIN
      FOR obj IN SELECT * FROM pg_event_trigger_ddl_commands()
        WHERE schema_name = 'public' AND object_type IN ('table','partitioned table')
          AND command_tag IN ('CREATE TABLE','CREATE TABLE AS','SELECT INTO')
      LOOP
        EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', obj.objid::regclass);
      END LOOP;
    END;
    $helper$;
  END IF;
END;
$bootstrap$;
