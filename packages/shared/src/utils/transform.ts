/**
 * Shared transform utilities
 */

/**
 * Convert a path with parameters to a display-friendly format
 * /users/:userId/posts/:postId -> /users/{userId}/posts/{postId}
 */
export function pathParamsToOpenAPI(path: string): string {
  return path.replace(/:(\w+)/g, '{$1}');
}

/**
 * Convert OpenAPI path format back to Express format
 * /users/{userId}/posts/{postId} -> /users/:userId/posts/:postId
 */
export function openAPIToPathParams(path: string): string {
  return path.replace(/\{(\w+)\}/g, ':$1');
}

/**
 * Deep clone an object using structured clone
 */
export function deepClone<T>(obj: T): T {
  return structuredClone(obj);
}

/**
 * Pick specific keys from an object
 */
export function pick<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[],
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (const key of keys) {
    if (key in obj) {
      result[key] = obj[key];
    }
  }
  return result;
}

/**
 * Omit specific keys from an object
 */
export function omit<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[],
): Omit<T, K> {
  const result = { ...obj };
  for (const key of keys) {
    delete result[key];
  }
  return result;
}
