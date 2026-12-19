/**
 * Validates that a URL uses http: or https: and is syntactically valid.
 *
 * Production note (SSRF hygiene):
 * In development, localhost/127.0.0.1 is intentionally allowed so evaluators
 * can probe /api/simulator/target locally. In production, resolve DNS first
 * and reject private/loopback/link-local ranges (10.0.0.0/8, 127.0.0.0/8,
 * 169.254.169.254/32, 192.168.0.0/16, ::1, fc00::/7).
 */
export function isSafeHttpUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
