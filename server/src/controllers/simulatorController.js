const simulatorState = {
  mode: 'healthy',
  delayMs: 2000,
  statusCode: 500,
};

function buildTargetUrl(req) {
  return `${req.protocol}://${req.get('host')}/api/simulator/target`;
}

export async function handleSimulatorTarget(_req, res) {
  if (simulatorState.mode === 'down') {
    return res.status(simulatorState.statusCode).json({
      status: 'down',
      error: 'Simulated internal server failure',
      timestamp: new Date().toISOString(),
    });
  }

  if (simulatorState.mode === 'slow') {
    await new Promise((resolve) => setTimeout(resolve, simulatorState.delayMs));
    return res.status(200).json({
      status: 'slow',
      delayMs: simulatorState.delayMs,
      timestamp: new Date().toISOString(),
    });
  }

  return res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
}

export function getSimulatorMode(req, res) {
  res.status(200).json({
    success: true,
    data: {
      mode: simulatorState.mode,
      delayMs: simulatorState.delayMs,
      targetUrl: buildTargetUrl(req),
    },
  });
}

export function setSimulatorMode(req, res) {
  simulatorState.mode = req.body.mode;
  if (req.body.delayMs !== undefined) {
    simulatorState.delayMs = req.body.delayMs;
  }

  res.status(200).json({
    success: true,
    data: {
      mode: simulatorState.mode,
      delayMs: simulatorState.delayMs,
      statusCode: simulatorState.statusCode,
      targetUrl: buildTargetUrl(req),
    },
  });
}
