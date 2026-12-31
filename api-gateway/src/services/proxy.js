const { createProxyMiddleware } = require("http-proxy-middleware");
const logger = require("../configs/logger");
const { CircuitBreaker } = require("../utils/circuitBreaker");

/**
 * Creates an HTTP proxy middleware protected by a CircuitBreaker for a downstream service.
 */
const createServiceProxy = (target, { serviceName, internalSecret, pathRewrite } = {}) => {
  const breaker = new CircuitBreaker({ name: serviceName });
  const requests = new WeakMap();

  const finish = (req, succeeded) => {
    const complete = requests.get(req);
    requests.delete(req);
    complete?.(succeeded);
  };

  const proxy = createProxyMiddleware({
    target,
    changeOrigin: true,
    proxyTimeout: 10000,
    pathRewrite: pathRewrite ?? ((_path, req) => req.originalUrl),
    on: {
      proxyRes: (proxyRes, req) => {
        finish(req, proxyRes.statusCode < 500);
      },
      error: (err, req, res) => {
        finish(req, false);
        logger.error(`Proxy error for ${req.originalUrl} -> ${serviceName}: ${err.message}`);
        if (res.headersSent) {
          res.destroy();
          return;
        }
        res.status(502).json({
          success: false,
          error: "BAD_GATEWAY",
          message: "Upstream service is unavailable",
        });
      },
    },
  });

  return async (req, res, next) => {
    // Never forward caller-supplied internal credentials or identity.
    delete req.headers["x-gateway-secret"];
    delete req.headers["x-user-id"];
    if (internalSecret) {
      req.headers["x-gateway-secret"] = internalSecret;
      if (req.userId) {
        req.headers["x-user-id"] = req.userId;
      }
    }

    try {
      requests.set(req, breaker.startRequest());
      res.once("close", () => finish(req));
      await proxy(req, res, next);
    } catch (error) {
      finish(req, false);
      return next(error);
    }
  };
};

module.exports = {
  createServiceProxy,
};
