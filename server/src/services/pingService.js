export async function executeCheck(monitor) {
  const controller = new AbortController();
  const timeoutMs = monitor.timeoutMs || 5000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const checkedAt = new Date();
  const start = performance.now();

  try {
    const response = await fetch(monitor.url, {
      method: monitor.method || 'GET',
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'CloudPulse-Monitor/1.0',
      },
    });

    const latencyMs = Math.round(performance.now() - start);
    const statusCode = response.status;
    const isSuccess = statusCode === monitor.expectedStatus;
    const errorMessage = isSuccess
      ? null
      : `Expected HTTP ${monitor.expectedStatus}, got ${statusCode}`;

    return {
      statusCode,
      latencyMs,
      isSuccess,
      errorMessage,
      checkedAt,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    const errorMessage =
      err?.name === 'AbortError'
        ? `Request timed out after ${timeoutMs}ms`
        : err?.cause?.code || err?.message || 'Network request failed';

    return {
      statusCode: null,
      latencyMs,
      isSuccess: false,
      errorMessage,
      checkedAt,
    };
  } finally {
    clearTimeout(timer);
  }
}
