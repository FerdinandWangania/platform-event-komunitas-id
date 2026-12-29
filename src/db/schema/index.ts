/**
 * Schema gabungan untuk Drizzle Kit.
 *
 * Setiap modul mengekspor tabel miliknya, lalu file ini mengumpulkan
 * ekspor itu. Modul lain tidak boleh menulis ke tabel yang bukan miliknya.
 *
 * US-003 menambah `audit_logs` (modul audit) dan `rate_limits`
 * (infrastruktur pembatas request).
 */
export { auditLogs } from "@/modules/audit/schema";
export { rateLimits } from "@/db/schema/rate-limits";
