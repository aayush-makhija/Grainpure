export type PageParams = { offset: number; limit: number };

export function parsePagination(
  searchParams: URLSearchParams,
  defaultLimit = 20,
  maxLimit = 100,
): PageParams {
  const offset = Math.max(0, Number.parseInt(searchParams.get("offset") ?? "0", 10) || 0);
  const requested =
    Number.parseInt(searchParams.get("limit") ?? String(defaultLimit), 10) || defaultLimit;
  return { offset, limit: Math.min(maxLimit, Math.max(1, requested)) };
}
