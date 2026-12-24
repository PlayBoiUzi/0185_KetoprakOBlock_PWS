const MAX_PG_INT = 2147483647;

function validateIdParam(paramName = "id") {
  return (req, res, next) => {
    const raw = req.params[paramName];
    const isValid = /^\d+$/.test(String(raw)) && Number(raw) > 0 && Number(raw) <= MAX_PG_INT;

    if (!isValid) {
      return res.status(400).json({
        message: `Parameter '${paramName}' harus berupa bilangan bulat positif yang valid.`,
      });
    }

    req.params[paramName] = Number(raw);
    return next();
  };
}

module.exports = validateIdParam;
