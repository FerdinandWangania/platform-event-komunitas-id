import { createHash, createHmac } from "node:crypto";
import { loadEnv } from "@/lib/env";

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

export function readSessionPepper(pepper = loadEnv().SESSION_SECRET): string {
  const value = pepper.trim();
  if (value.length < 32) {
    throw new Error("SESSION_SECRET wajib diisi.");
  }
  return value;
}

/**
 * Hash email untuk log. Memakai HMAC dengan SESSION_SECRET supaya
 * hash tidak bisa dihitung ulang tanpa pepper (ARD 14.7).
 */
export function hashEmailForLog(
  email: string,
  pepper = readSessionPepper(),
): string {
  return hmacSha256Hex(readSessionPepper(pepper), normalizeEmail(email));
}

/** Hash nilai log yang tidak boleh ditebak dari kamus. */
export function hashValueForLog(
  value: string,
  pepper = readSessionPepper(),
): string {
  return hmacSha256Hex(readSessionPepper(pepper), value);
}
