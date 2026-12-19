export default function validate(schema) {
  return (req, _res, next) => {
    const parsed = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (parsed.body !== undefined) {
      req.body = parsed.body;
    }
    // Express 5 defines req.query as a read-only getter; attach parsed values separately.
    req.validatedQuery = parsed.query || {};
    req.validatedParams = parsed.params || {};

    next();
  };
}
