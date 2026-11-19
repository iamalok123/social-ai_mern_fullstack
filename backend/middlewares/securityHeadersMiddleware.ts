import { Request, Response, NextFunction } from "express";

/**
 * Defensive HTTP Security Headers Middleware
 * Implements security headers following Cloudflare Security Audit standards:
 * - X-Content-Type-Options: nosniff (Prevents MIME sniffing attacks)
 * - X-Frame-Options: DENY (Prevents Clickjacking attacks via iframes)
 * - Strict-Transport-Security: Enforces HTTPS encryption
 * - Referrer-Policy: Prevents leaking sensitive tokens/paths in referrer headers
 * - Permissions-Policy: Restricts sensitive browser device capabilities
 */
export const securityHeadersMiddleware = (_req: Request, res: Response, next: NextFunction): void => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "geolocation=(), camera=(), microphone=()");
    next();
};
