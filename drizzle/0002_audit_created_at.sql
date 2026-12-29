-- Paksa created_at audit dari jam database, termasuk INSERT SQL langsung.
CREATE OR REPLACE FUNCTION audit_logs_force_created_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	NEW.created_at = now();
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER audit_logs_set_created_at
BEFORE INSERT ON audit_logs
FOR EACH ROW
EXECUTE FUNCTION audit_logs_force_created_at();
