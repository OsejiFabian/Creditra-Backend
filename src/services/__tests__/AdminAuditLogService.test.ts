import { DefaultAdminAuditLogService } from '../AdminAuditLogService.js';
import { InMemoryAdminAuditLogRepository } from '../../repositories/memory/InMemoryAdminAuditLogRepository.js';
import type { AdminAuditLogRecord } from '../../repositories/interfaces/AdminAuditLogRepository.js';

describe('AdminAuditLogService', () => {
  let service: DefaultAdminAuditLogService;
  let repository: InMemoryAdminAuditLogRepository;

  beforeEach(() => {
    repository = new InMemoryAdminAuditLogRepository();
    service = new DefaultAdminAuditLogService(repository);
  });

  describe('logAction', () => {
    it('should create an audit log entry', async () => {
      const params = {
        adminId: 'admin-123',
        actionType: 'suspend' as const,
        creditLineId: 'credit-123',
        previousStatus: 'active',
        newStatus: 'suspended',
        payload: { reason: 'High risk detected' },
        metadata: { ip: '192.168.1.1' },
      };

      const result = await service.logAction(params);

      expect(result).toBeDefined();
      expect(result.adminId).toBe(params.adminId);
      expect(result.actionType).toBe(params.actionType);
      expect(result.creditLineId).toBe(params.creditLineId);
      expect(result.previousStatus).toBe(params.previousStatus);
      expect(result.newStatus).toBe(params.newStatus);
      expect(result.metadata).toEqual(params.metadata);
      expect(result.payloadHash).toBeDefined();
      expect(result.createdAt).toBeDefined();
    });

    it('should generate consistent hash for same payload', async () => {
      const payload = { reason: 'Test suspension' };
      
      const log1 = await service.logAction({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payload,
      });

      const log2 = await service.logAction({
        adminId: 'admin-456',
        actionType: 'suspend',
        creditLineId: 'credit-456',
        payload,
      });

      expect(log1.payloadHash).toBe(log2.payloadHash);
    });

    it('should generate different hashes for different payloads', async () => {
      const log1 = await service.logAction({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payload: { reason: 'Test suspension' },
      });

      const log2 = await service.logAction({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payload: { reason: 'Different reason' },
      });

      expect(log1.payloadHash).not.toBe(log2.payloadHash);
    });
  });

  describe('queryLogs', () => {
    beforeEach(async () => {
      // Create test data
      await service.logAction({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payload: { reason: 'Risk 1' },
      });

      await service.logAction({
        adminId: 'admin-456',
        actionType: 'close',
        creditLineId: 'credit-456',
        payload: { reason: 'Risk 2' },
      });

      await service.logAction({
        adminId: 'admin-123',
        actionType: 'default',
        creditLineId: 'credit-789',
        payload: { reason: 'Risk 3' },
      });
    });

    it('should return all logs when no filters provided', async () => {
      const results = await service.queryLogs({});
      
      expect(results).toHaveLength(3);
    });

    it('should filter by admin ID', async () => {
      const results = await service.queryLogs({ adminId: 'admin-123' });
      
      expect(results).toHaveLength(2);
      expect(results.every(r => r.adminId === 'admin-123')).toBe(true);
    });

    it('should filter by action type', async () => {
      const results = await service.queryLogs({ actionType: 'suspend' });
      
      expect(results).toHaveLength(1);
      expect(results[0].actionType).toBe('suspend');
    });

    it('should filter by credit line ID', async () => {
      const results = await service.queryLogs({ creditLineId: 'credit-123' });
      
      expect(results).toHaveLength(1);
      expect(results[0].creditLineId).toBe('credit-123');
    });

    it('should apply limit and offset', async () => {
      const results = await service.queryLogs({ limit: 2, offset: 1 });
      
      expect(results).toHaveLength(2);
    });
  });

  describe('getCreditLineHistory', () => {
    it('should return logs for specific credit line', async () => {
      await service.logAction({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payload: { reason: 'Test' },
      });

      await service.logAction({
        adminId: 'admin-456',
        actionType: 'close',
        creditLineId: 'credit-456',
        payload: { reason: 'Test' },
      });

      const results = await service.getCreditLineHistory('credit-123');
      
      expect(results).toHaveLength(1);
      expect(results[0].creditLineId).toBe('credit-123');
    });
  });

  describe('getAdminActivity', () => {
    it('should return logs for specific admin', async () => {
      await service.logAction({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payload: { reason: 'Test' },
      });

      await service.logAction({
        adminId: 'admin-456',
        actionType: 'close',
        creditLineId: 'credit-456',
        payload: { reason: 'Test' },
      });

      const results = await service.getAdminActivity('admin-123');
      
      expect(results).toHaveLength(1);
      expect(results[0].adminId).toBe('admin-123');
    });
  });

  describe('verifyPayloadIntegrity', () => {
    it('should return true for matching payload', async () => {
      const payload = { reason: 'Test verification' };
      
      const log = await service.logAction({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payload,
      });

      const isValid = await service.verifyPayloadIntegrity(log.id, payload);
      
      expect(isValid).toBe(true);
    });

    it('should return false for different payload', async () => {
      const originalPayload = { reason: 'Original reason' };
      const differentPayload = { reason: 'Different reason' };
      
      const log = await service.logAction({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payload: originalPayload,
      });

      const isValid = await service.verifyPayloadIntegrity(log.id, differentPayload);
      
      expect(isValid).toBe(false);
    });

    it('should return false for non-existent log', async () => {
      const isValid = await service.verifyPayloadIntegrity('non-existent', { test: 'data' });
      
      expect(isValid).toBe(false);
    });
  });

  describe('convenience methods', () => {
    it('logSuspension should create suspension log', async () => {
      const result = await service.logSuspension({
        adminId: 'admin-123',
        creditLineId: 'credit-123',
        previousStatus: 'active',
        payload: { reason: 'High risk' },
      });

      expect(result.actionType).toBe('suspend');
      expect(result.newStatus).toBe('suspended');
      expect(result.previousStatus).toBe('active');
    });

    it('logClosure should create closure log', async () => {
      const result = await service.logClosure({
        adminId: 'admin-123',
        creditLineId: 'credit-123',
        previousStatus: 'active',
        payload: { reason: 'Paid off' },
      });

      expect(result.actionType).toBe('close');
      expect(result.newStatus).toBe('closed');
      expect(result.previousStatus).toBe('active');
    });

    it('logDefault should create default log', async () => {
      const result = await service.logDefault({
        adminId: 'admin-123',
        creditLineId: 'credit-123',
        previousStatus: 'active',
        payload: { reason: 'Payment default' },
      });

      expect(result.actionType).toBe('default');
      expect(result.newStatus).toBe('defaulted');
      expect(result.previousStatus).toBe('active');
    });

    it('logResumption should create resumption log', async () => {
      const result = await service.logResumption({
        adminId: 'admin-123',
        creditLineId: 'credit-123',
        previousStatus: 'suspended',
        payload: { reason: 'Risk resolved' },
      });

      expect(result.actionType).toBe('resume');
      expect(result.newStatus).toBe('active');
      expect(result.previousStatus).toBe('suspended');
    });

    it('logTermsModification should create terms modification log', async () => {
      const result = await service.logTermsModification({
        adminId: 'admin-123',
        creditLineId: 'credit-123',
        previousStatus: 'active',
        payload: { newLimit: '2000', newRate: '0.04' },
      });

      expect(result.actionType).toBe('modify_terms');
      expect(result.previousStatus).toBe('active');
      expect(result.newStatus).toBeUndefined();
    });
  });
});
