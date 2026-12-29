export function sanitizeMigrationError(
  error: unknown,
  connectionString?: string,
): string {
  const parts: string[] = [];
  const sqlStates: string[] = [];
  let current: unknown = error;
  const seen = new Set<unknown>();

  while (current && !seen.has(current)) {
    seen.add(current);
    const sqlState = readSqlState(current);
    if (sqlState) {
      sqlStates.push(sqlState);
    }
    if (current instanceof Error) {
      parts.push(stripQueryParams(current.message));
      current = current.cause;
      continue;
    }
    parts.push(stripQueryParams(String(current)));
    break;
  }

  let text = parts.join(" | ") || "kesalahan tidak dikenal";
  const uniqueStates = [...new Set(sqlStates)];
  if (uniqueStates.length > 0) {
    text = `${text} | SQLSTATE ${uniqueStates.join(", ")}`;
  }
  return redactSecrets(text, connectionString);
}

function readSqlState(error: unknown): string | undefined {
  if (!error || typeof error !== "object" || !("code" in error)) {
    return undefined;
  }
  const code = (error as { code: unknown }).code;
  return typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)
    ? code
    : undefined;
}

function stripQueryParams(message: string): string {
  return message
    .replace(/\bparams?:\s*[\s\S]*$/i, "")
    .replace(/\bquery:\s*[\s\S]*$/i, "")
    .trim();
}

function redactSecrets(text: string, connectionString?: string): string {
  // Redaksi literal lebih dulu. Regex umum `password=` berhenti di spasi,
  // jadi password berisi spasi akan bocor jika regex dijalankan lebih awal.
  let sanitized = text;
  if (connectionString) {
    sanitized = redactConnectionSecrets(sanitized, connectionString);
  }

  return sanitized
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[url disembunyikan]")
    .replace(/postgres(?:ql)?%3A%2F%2F[^\s]+/gi, "[url disembunyikan]")
    .replace(/(password|pwd)=([^\s]+)/gi, "$1=[disembunyikan]");
}

function redactConnectionSecrets(
  text: string,
  connectionString: string,
): string {
  let sanitized = text.replaceAll(connectionString, "[url disembunyikan]");
  sanitized = sanitized.replaceAll(
    encodeURIComponent(connectionString),
    "[url disembunyikan]",
  );

  const passwordForms = passwordFormsFromUrl(connectionString);
  for (const secret of passwordForms) {
    if (secret) {
      sanitized = sanitized.replaceAll(secret, "[disembunyikan]");
    }
  }
  return sanitized;
}

function passwordFormsFromUrl(connectionString: string): string[] {
  const encoded = rawPasswordFromUrl(connectionString);
  if (!encoded) {
    return [];
  }

  let decoded = encoded;
  try {
    decoded = decodeURIComponent(encoded);
  } catch {
    decoded = encoded;
  }

  const forms = [
    encoded,
    decoded,
    encodeURIComponent(decoded),
    `"${encoded}"`,
    `'${encoded}'`,
    `"${decoded}"`,
    `'${decoded}'`,
  ];
  return [...new Set(forms.filter((value) => value.length > 0))];
}

function rawPasswordFromUrl(connectionString: string): string {
  try {
    return new URL(connectionString).password;
  } catch {
    const match = connectionString.match(
      /^[a-z][a-z0-9+.-]*:\/\/[^:/?#]+:([^@]*)@/i,
    );
    return match?.[1] ?? "";
  }
}
