/** Accepts only paths on this site. "//host" and "/\host" would leave it. */
export function safeRedirectPath(target: string | null | undefined, fallback = "/listing") {
  if (!target || !/^\/(?![/\\])/.test(target) || /[\u0000-\u001f\\]/.test(target)) return fallback;
  return target;
}
