import type { Request, Response, NextFunction } from 'express';
import type { z } from 'zod';

/**
 * Express middleware factory that validates `req.query` against a Zod schema.
 *
 * On success the parsed (and potentially transformed) query replaces `req.query`
 * so downstream handlers always receive well-typed data.
 *
 * On failure a `400` response is returned with structured error details:
 * ```json
 * {
 *   "error": "Validation failed",
 *   "details": [
 *     { "field": "limit", "message": "Required" }
 *   ]
 * }
 * ```
 */
export function validateQuery<T>(schema: z.ZodType<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));

      res.status(400).json({ error: 'Validation failed', details });
      return;
    }

    // Replace query with the parsed & coerced value
    req.query = result.data as any;
    next();
  };
}

/**
 * Express middleware factory that validates `req.params` against a Zod schema.
 *
 * On success the parsed (and potentially transformed) params replace `req.params`
 * so downstream handlers always receive well-typed data.
 *
 * On failure a `400` response is returned with structured error details.
 */
export function validateParams<T>(schema: z.ZodType<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));

      res.status(400).json({ error: 'Validation failed', details });
      return;
    }

    // Replace params with the parsed & coerced value
    req.params = result.data as any;
    next();
  };
}
