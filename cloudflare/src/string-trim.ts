/**
 * Linear-time replacements for regexes such as `/^-+|-+$/g` and `/\/+$/`.
 *
 * Those patterns backtrack quadratically on long runs of the trimmed character
 * that are followed by some other character. These helpers scan with index
 * loops instead, so the cost is O(n) in the input length.
 *
 * `ch` must be a single UTF-16 code unit (for example "-" or "/").
 */

/** Removes every leading and trailing occurrence of `ch`. */
export function trimEdgeChar(value: string, ch: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && value[start] === ch) start += 1;
  while (end > start && value[end - 1] === ch) end -= 1;
  return value.slice(start, end);
}

/** Removes every trailing occurrence of `ch`. */
export function trimTrailingChar(value: string, ch: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === ch) end -= 1;
  return value.slice(0, end);
}
