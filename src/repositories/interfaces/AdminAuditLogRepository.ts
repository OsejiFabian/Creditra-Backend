export interface AdminAuditLogRecord {
  id: string;
  adminId: string;
  actionType: 'suspend' | 'close' | 'default' | 'resume' | 'modify_terms';
  creditLineId: string;
  previousStatus?: string;
  newStatus?: string;
  payloadHash: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface CreateAdminAuditLogParams {
  adminId: string;
  actionType: AdminAuditLogRecord['actionType'];
  creditLineId: string;
  previousStatus?: string;
  newStatus?: string;
  payloadHash: string;
  metadata?: Record<string, any>;
}

export interface AdminAuditLogQueryParams {
  adminId?: string;
  creditLineId?: string;
  actionType?: AdminAuditLogRecord['actionType'];
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

export interface AdminAuditLogRepository {
  /**
   * Create a new audit log entry
   */
  create(params: CreateAdminAuditLogParams): Promise<AdminAuditLogRecord>;

  /**
   * Query audit logs with optional filters
   */
  query(params: AdminAuditLogQueryParams): Promise<AdminAuditLogRecord[]>;

  /**
   * Get audit log by ID
   */
  findById(id: string): Promise<AdminAuditLogRecord | null>;

  /**
   * Get audit logs for a specific credit line
   */
  findByCreditLineId(creditLineId: string, limit?: number): Promise<AdminAuditLogRecord[]>;

  /**
   * Get audit logs by admin ID
   */
  findByAdminId(adminId: string, limit?: number): Promise<AdminAuditLogRecord[]>;

  /**
   * Count audit logs matching query parameters
   */
  count(params: Omit<AdminAuditLogQueryParams, 'limit' | 'offset'>): Promise<number>;
}
