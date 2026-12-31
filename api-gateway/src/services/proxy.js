const { createProxyMiddleware } = require("http-proxy-middleware");
const logger = require("../configs/logger");

/**
 * Creates an HTTP proxy middleware targeting a downstream microservice.
 */
const createServiceProxy = (target, pathRewrite = {}) => {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite,
    on: {
      proxyReq: (proxyReq, req) => {
        if (req.userId) {
          proxyReq.setHeader("x-user-id", req.userId);
        }
      },
      error: (err, req, res) => {
        logger.error(`Proxy error for ${req.originalUrl} -> ${target}:`, err);
        if (!res.headersSent) {
          res.status(502).json({
            success: false,
            error: "BAD_GATEWAY",
            message: "Upstream service is unavailable",
          });
        }
      },
    },
  });
};

module.exports = {
  createServiceProxy,
};
