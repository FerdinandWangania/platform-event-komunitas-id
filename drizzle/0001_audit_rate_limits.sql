-- US-003: audit log append-only dan rate limit bersama antar instance.

CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"community_id" uuid,
	"action" text NOT NULL,
	"resource_type" text NOT NULL,
	"resource_id" text NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audit_logs_action_present" CHECK (char_length("audit_logs"."action") > 0),
	CONSTRAINT "audit_logs_resource_type_present" CHECK (char_length("audit_logs"."resource_type") > 0),
	CONSTRAINT "audit_logs_resource_id_present" CHECK (char_length("audit_logs"."resource_id") > 0)
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key_hash" text NOT NULL,
	"window_started_at" timestamp with time zone NOT NULL,
	"hit_count" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "rate_limits_key_window_uidx" UNIQUE("key_hash","window_started_at"),
	CONSTRAINT "rate_limits_hit_count_positive" CHECK ("rate_limits"."hit_count" >= 1)
);
--> statement-breakpoint
CREATE INDEX "audit_logs_community_created_idx" ON "audit_logs" USING btree ("community_id","created_at");
--> statement-breakpoint
-- Append-only di database. Pemilik tabel pun tidak bisa UPDATE/DELETE
-- selama trigger aktif. Hak ubah/hapus dicabut dari PUBLIC.
CREATE OR REPLACE FUNCTION audit_logs_append_only()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	RAISE EXCEPTION 'audit_logs is append-only';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER audit_logs_no_update
BEFORE UPDATE ON audit_logs
FOR EACH ROW
EXECUTE FUNCTION audit_logs_append_only();
--> statement-breakpoint
CREATE TRIGGER audit_logs_no_delete
BEFORE DELETE ON audit_logs
FOR EACH ROW
EXECUTE FUNCTION audit_logs_append_only();
--> statement-breakpoint
CREATE TRIGGER audit_logs_no_truncate
BEFORE TRUNCATE ON audit_logs
FOR EACH STATEMENT
EXECUTE FUNCTION audit_logs_append_only();
--> statement-breakpoint
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE audit_logs FROM PUBLIC;
--> statement-breakpoint
-- Sebelum Supabase: tutup akses Data API. Role anon/authenticated
-- mungkin tidak ada di Postgres lokal, jadi dicek dulu di pg_roles.
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DO $$
BEGIN
	IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
		REVOKE ALL ON TABLE audit_logs FROM anon;
		REVOKE ALL ON TABLE rate_limits FROM anon;
	END IF;
	IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
		REVOKE ALL ON TABLE audit_logs FROM authenticated;
		REVOKE ALL ON TABLE rate_limits FROM authenticated;
	END IF;
END $$;

