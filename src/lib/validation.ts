import { z } from "zod";

export const emailSchema = z.email().trim().toLowerCase();
export const passwordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .max(128);
export const controlledUnitSchema = z.enum(["KG", "QUINTAL", "TONNE", "BAG", "PIECE"]);
export const positiveQuantitySchema = z.coerce.number().finite().positive();
export const nonNegativeQuantitySchema = z.coerce.number().finite().nonnegative();

export function safeParse<T>(schema: z.ZodType<T>, value: unknown) {
  const result = schema.safeParse(value);
  return result.success
    ? { data: result.data, fieldErrors: {} }
    : {
        data: null,
        fieldErrors: z.flattenError(result.error).fieldErrors as Record<string, string[]>,
      };
}
