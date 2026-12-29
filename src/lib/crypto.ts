import { createHash, createHmac } from "node:crypto";

/**
 * Helper kriptografi untuk token, kredensial, dan hash korelasi.
 * Enkripsi token/kredensial ditambahkan bersama auth dan pembayaran.
 */

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function hmacSha256Hex(pepper: string, value: string): string {
  return createHmac("sha256", pepper).update(value, "utf8").digest("hex");
}

/** Normalisasi email untuk kunci rate limit dan hash korelasi. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Hash email untuk log. Dipakai bila perlu korelasi tanpa menulis
 * alamat lengkap (ARD 14.7).
 */
export function hashEmailForLog(email: string): string {
  return sha256Hex(normalizeEmail(email));
}
