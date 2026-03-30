// Simple hash implementation for payload integrity
// In production, replace with proper crypto import
import type {
  AdminAuditLogRepository,
  AdminAuditLogRecord,
  CreateAdminAuditLogParams,
  AdminAuditLogQueryParams,
} from '../repositories/interfaces/AdminAuditLogRepository.js';

export interface AdminAuditLogService {
  /**
   * Log an admin action on a credit line
   */
  logAction(params: {
    adminId: string;
    actionType: AdminAuditLogRecord['actionType'];
    creditLineId: string;
    previousStatus?: string;
    newStatus?: string;
    payload: any;
    metadata?: Record<string, any>;
  }): Promise<AdminAuditLogRecord>;

  /**
   * Query audit logs with filters
   */
  queryLogs(params: AdminAuditLogQueryParams): Promise<AdminAuditLogRecord[]>;

  /**
   * Get audit logs for a specific credit line
   */
  getCreditLineHistory(creditLineId: string, limit?: number): Promise<AdminAuditLogRecord[]>;

  /**
   * Get audit logs by admin
   */
  getAdminActivity(adminId: string, limit?: number): Promise<AdminAuditLogRecord[]>;

  /**
   * Verify payload integrity using stored hash
   */
  verifyPayloadIntegrity(logId: string, payload: any): Promise<boolean>;
}

export class DefaultAdminAuditLogService implements AdminAuditLogService {
  constructor(private repository: AdminAuditLogRepository) {}

  async logAction(params: {
    adminId: string;
    actionType: AdminAuditLogRecord['actionType'];
    creditLineId: string;
    previousStatus?: string;
    newStatus?: string;
    payload: any;
    metadata?: Record<string, any>;
  }): Promise<AdminAuditLogRecord> {
    // Generate hash of the payload for integrity verification
    const payloadHash = this.hashPayload(params.payload);

    const createParams: CreateAdminAuditLogParams = {
      adminId: params.adminId,
      actionType: params.actionType,
      creditLineId: params.creditLineId,
      previousStatus: params.previousStatus,
      newStatus: params.newStatus,
      payloadHash,
      metadata: params.metadata,
    };

    return this.repository.create(createParams);
  }

  async queryLogs(params: AdminAuditLogQueryParams): Promise<AdminAuditLogRecord[]> {
    return this.repository.query(params);
  }

  async getCreditLineHistory(creditLineId: string, limit = 50): Promise<AdminAuditLogRecord[]> {
    return this.repository.findByCreditLineId(creditLineId, limit);
  }

  async getAdminActivity(adminId: string, limit = 50): Promise<AdminAuditLogRecord[]> {
    return this.repository.findByAdminId(adminId, limit);
  }

  async verifyPayloadIntegrity(logId: string, payload: any): Promise<boolean> {
    const log = await this.repository.findById(logId);
    
    if (!log) {
      return false;
    }

    const expectedHash = this.hashPayload(payload);
    return log.payloadHash === expectedHash;
  }

  /**
   * Generate SHA-256 hash of payload for integrity verification
   * Note: Simple implementation for demonstration - replace with proper crypto in production
   */
  private hashPayload(payload: any): string {
    const payloadString = JSON.stringify(payload, Object.keys(payload).sort());
    // Simple hash for demo - in production use proper SHA-256
    let hash = 0;
    for (let i = 0; i < payloadString.length; i++) {
      const char = payloadString.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16);
  }

  /**
   * Create audit log for credit line suspension
   */
  async logSuspension(params: {
    adminId: string;
    creditLineId: string;
    previousStatus: string;
    payload: any;
    metadata?: Record<string, any>;
  }): Promise<AdminAuditLogRecord> {
    return this.logAction({
      ...params,
      actionType: 'suspend',
      newStatus: 'suspended',
    });
  }

  /**
   * Create audit log for credit line closure
   */
  async logClosure(params: {
    adminId: string;
    creditLineId: string;
    previousStatus: string;
    payload: any;
    metadata?: Record<string, any>;
  }): Promise<AdminAuditLogRecord> {
    return this.logAction({
      ...params,
      actionType: 'close',
      newStatus: 'closed',
    });
  }

  /**
   * Create audit log for credit line default
   */
  async logDefault(params: {
    adminId: string;
    creditLineId: string;
    previousStatus: string;
    payload: any;
    metadata?: Record<string, any>;
  }): Promise<AdminAuditLogRecord> {
    return this.logAction({
      ...params,
      actionType: 'default',
      newStatus: 'defaulted',
    });
  }

  /**
   * Create audit log for credit line resumption
   */
  async logResumption(params: {
    adminId: string;
    creditLineId: string;
    previousStatus: string;
    payload: any;
    metadata?: Record<string, any>;
  }): Promise<AdminAuditLogRecord> {
    return this.logAction({
      ...params,
      actionType: 'resume',
      newStatus: 'active',
    });
  }

  /**
   * Create audit log for terms modification
   */
  async logTermsModification(params: {
    adminId: string;
    creditLineId: string;
    previousStatus: string;
    payload: any;
    metadata?: Record<string, any>;
  }): Promise<AdminAuditLogRecord> {
    return this.logAction({
      ...params,
      actionType: 'modify_terms',
    });
  }
}
