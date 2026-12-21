/** Passes on the data, or throws, so callers have one way to hear about failures. */
export function unwrap<Result extends { data: unknown; error: Error | null }>(
  result: Result,
): Result['data'] {
  if (result.error) throw result.error;
  return result.data;
}
