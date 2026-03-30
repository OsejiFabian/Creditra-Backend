import { Router, Request, Response } from 'express';
import { validateBody } from '../middleware/validate.js';
import { validateQuery, validateParams } from '../middleware/validateQuery.js';
import { createApiKeyMiddleware } from '../middleware/auth.js';
import { loadApiKeys } from '../config/apiKeys.js';
import { ok, fail } from '../utils/response.js';
import { z } from 'zod';
import type { AdminAuditLogService } from '../services/AdminAuditLogService.js';

const router = Router();
const requireApiKey = createApiKeyMiddleware(() => loadApiKeys());

// Query parameters schema for audit log queries
const auditLogQuerySchema = z.object({
  adminId: z.string().uuid().optional(),
  creditLineId: z.string().uuid().optional(),
  actionType: z.enum(['suspend', 'close', 'default', 'resume', 'modify_terms']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

// Credit line ID parameter schema
const creditLineIdSchema = z.object({
  creditLineId: z.string().uuid(),
});

// Admin ID parameter schema  
const adminIdSchema = z.object({
  adminId: z.string().uuid(),
});

/**
 * GET /api/admin/audit-logs
 * Query audit logs with optional filters
 * Requires admin API key
 */
router.get(
  '/audit-logs',
  requireApiKey,
  validateQuery(auditLogQuerySchema),
  async (req: Request, res: Response) => {
    try {
      const auditLogService = req.app.locals.services.adminAuditLogService as AdminAuditLogService;
      
      const logs = await auditLogService.queryLogs(req.query);
      
      ok(res, {
        logs,
        pagination: {
          limit: req.query.limit,
          offset: req.query.offset,
          count: logs.length,
        },
      });
    } catch (error) {
      console.error('[AdminAudit] Failed to query audit logs:', error);
      fail(res, 'Internal server error');
    }
  }
);

/**
 * GET /api/admin/audit-logs/count
 * Count audit logs matching query parameters
 * Requires admin API key
 */
router.get(
  '/audit-logs/count',
  requireApiKey,
  validateQuery(auditLogQuerySchema.omit({ limit: true, offset: true })),
  async (req: Request, res: Response) => {
    try {
      const auditLogService = req.app.locals.services.adminAuditLogService as AdminAuditLogService;
      
      const count = await auditLogService.queryLogs(req.query);
      
      ok(res, {
        count: count.length,
      });
    } catch (error) {
      console.error('[AdminAudit] Failed to count audit logs:', error);
      fail(res, 'Internal server error');
    }
  }
);

/**
 * GET /api/admin/credit-lines/:creditLineId/audit-logs
 * Get audit logs for a specific credit line
 * Requires admin API key
 */
router.get(
  '/credit-lines/:creditLineId/audit-logs',
  requireApiKey,
  validateParams(creditLineIdSchema),
  async (req: Request, res: Response) => {
    try {
      const auditLogService = req.app.locals.services.adminAuditLogService as AdminAuditLogService;
      
      const logs = await auditLogService.getCreditLineHistory(
        req.params.creditLineId,
        parseInt(req.query.limit as string) || 50
      );
      
      ok(res, {
        creditLineId: req.params.creditLineId,
        logs,
        count: logs.length,
      });
    } catch (error) {
      console.error('[AdminAudit] Failed to get credit line audit logs:', error);
      fail(res, 'Internal server error');
    }
  }
);

/**
 * GET /api/admin/admins/:adminId/audit-logs
 * Get audit logs for a specific admin
 * Requires admin API key
 */
router.get(
  '/admins/:adminId/audit-logs',
  requireApiKey,
  validateParams(adminIdSchema),
  async (req: Request, res: Response) => {
    try {
      const auditLogService = req.app.locals.services.adminAuditLogService as AdminAuditLogService;
      
      const logs = await auditLogService.getAdminActivity(
        req.params.adminId,
        parseInt(req.query.limit as string) || 50
      );
      
      ok(res, {
        adminId: req.params.adminId,
        logs,
        count: logs.length,
      });
    } catch (error) {
      console.error('[AdminAudit] Failed to get admin audit logs:', error);
      fail(res, 'Internal server error');
    }
  }
);

/**
 * GET /api/admin/audit-logs/:logId/verify
 * Verify payload integrity for a specific audit log
 * Requires admin API key
 */
router.post(
  '/audit-logs/:logId/verify',
  requireApiKey,
  validateParams(z.object({ logId: z.string().uuid() })),
  validateBody(z.object({ payload: z.any() })),
  async (req: Request, res: Response) => {
    try {
      const auditLogService = req.app.locals.services.adminAuditLogService as AdminAuditLogService;
      
      const isValid = await auditLogService.verifyPayloadIntegrity(
        req.params.logId,
        req.body.payload
      );
      
      ok(res, {
        logId: req.params.logId,
        valid: isValid,
      });
    } catch (error) {
      console.error('[AdminAudit] Failed to verify payload integrity:', error);
      fail(res, 'Internal server error');
    }
  }
);

export default router;
