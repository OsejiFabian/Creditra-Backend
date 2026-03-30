import type {
  AdminAuditLogRecord,
  AdminAuditLogRepository,
  CreateAdminAuditLogParams,
  AdminAuditLogQueryParams,
} from '../interfaces/AdminAuditLogRepository.js';

export class InMemoryAdminAuditLogRepository implements AdminAuditLogRepository {
  private records: Map<string, AdminAuditLogRecord> = new Map();
  private nextId = 1;

  async create(params: CreateAdminAuditLogParams): Promise<AdminAuditLogRecord> {
    const id = this.nextId.toString();
    this.nextId++;

    const record: AdminAuditLogRecord = {
      id,
      adminId: params.adminId,
      actionType: params.actionType,
      creditLineId: params.creditLineId,
      previousStatus: params.previousStatus,
      newStatus: params.newStatus,
      payloadHash: params.payloadHash,
      metadata: params.metadata,
      createdAt: new Date().toISOString(),
    };

    this.records.set(id, record);
    return record;
  }

  async query(params: AdminAuditLogQueryParams): Promise<AdminAuditLogRecord[]> {
    let records = Array.from(this.records.values());

    // Apply filters
    if (params.adminId) {
      records = records.filter(r => r.adminId === params.adminId);
    }

    if (params.creditLineId) {
      records = records.filter(r => r.creditLineId === params.creditLineId);
    }

    if (params.actionType) {
      records = records.filter(r => r.actionType === params.actionType);
    }

    if (params.startDate) {
      const startDate = new Date(params.startDate);
      records = records.filter(r => new Date(r.createdAt) >= startDate);
    }

    if (params.endDate) {
      const endDate = new Date(params.endDate);
      records = records.filter(r => new Date(r.createdAt) <= endDate);
    }

    // Sort by creation date (newest first)
    records.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Apply pagination
    const offset = params.offset || 0;
    const limit = params.limit || 50;
    
    return records.slice(offset, offset + limit);
  }

  async findById(id: string): Promise<AdminAuditLogRecord | null> {
    return this.records.get(id) || null;
  }

  async findByCreditLineId(creditLineId: string, limit = 50): Promise<AdminAuditLogRecord[]> {
    return this.query({ creditLineId, limit });
  }

  async findByAdminId(adminId: string, limit = 50): Promise<AdminAuditLogRecord[]> {
    return this.query({ adminId, limit });
  }

  async count(params: Omit<AdminAuditLogQueryParams, 'limit' | 'offset'>): Promise<number> {
    const result = await this.query(params);
    return result.length;
  }

  // Helper method for testing - clear all records
  _clear(): void {
    this.records.clear();
    this.nextId = 1;
  }

  // Helper method for testing - get all records
  _getAll(): AdminAuditLogRecord[] {
    return Array.from(this.records.values());
  }
}
