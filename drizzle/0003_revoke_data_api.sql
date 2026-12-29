-- US-006: tutup Data API Supabase untuk tabel fondasi.
-- Role aplikasi belum dipisah dari pemilik tabel. RLS tanpa policy
-- tetap menahan role yang bukan pemilik. Jangan FORCE ROW LEVEL SECURITY.

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE audit_logs FROM PUBLIC;
--> statement-breakpoint
REVOKE ALL ON TABLE rate_limits FROM PUBLIC;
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
