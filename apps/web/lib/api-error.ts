export function apiErrorCode(error: unknown): string | undefined {
  for (let depth = 0; depth < 4 && error && typeof error === "object"; depth++) {
    const current = error as { data?: { code?: unknown }; cause?: unknown };
    if (typeof current.data?.code === "string") return current.data.code;
    error = current.cause;
  }
}
