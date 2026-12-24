import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";
import { ApiError, errorMessage } from "./api";

/**
 * Show API validation errors next to the matching form fields and a toast for
 * the rest. Returns nothing; call it from a mutation's onError.
 */
export function showFormError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
) {
  let shown = false;
  if (error instanceof ApiError && error.errors?.length) {
    for (const issue of error.errors) {
      const field = fields.find(
        (name) => issue.field === name || issue.field.startsWith(`${name}.`),
      );
      if (field) {
        setError(field, { message: issue.message });
        shown = true;
      }
    }
  }
  toast.error(shown ? "Please fix the highlighted fields" : errorMessage(error));
}
