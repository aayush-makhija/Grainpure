export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "PERMISSION_DENIED"
  | "CONFLICT"
  | "NOT_FOUND"
  | "INVALID_STATE"
  | "INTERNAL_ERROR";

export function apiError(
  code: ApiErrorCode,
  message: string,
  fieldErrors: Record<string, string[]> = {},
) {
  return Response.json({ error: { code, message, fieldErrors } }, { status: statusFor(code) });
}

function statusFor(code: ApiErrorCode) {
  switch (code) {
    case "VALIDATION_ERROR":
      return 400;
    case "PERMISSION_DENIED":
      return 403;
    case "CONFLICT":
      return 409;
    case "NOT_FOUND":
      return 404;
    case "INVALID_STATE":
      return 422;
    case "INTERNAL_ERROR":
      return 500;
  }
}
