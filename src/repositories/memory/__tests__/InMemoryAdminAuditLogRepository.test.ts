import { InMemoryAdminAuditLogRepository } from '../InMemoryAdminAuditLogRepository.js';
import type { AdminAuditLogRecord, CreateAdminAuditLogParams } from '../../interfaces/AdminAuditLogRepository.js';

describe('InMemoryAdminAuditLogRepository', () => {
  let repository: InMemoryAdminAuditLogRepository;

  beforeEach(() => {
    repository = new InMemoryAdminAuditLogRepository();
  });

  describe('create', () => {
    it('should create a new audit log record', async () => {
      const params: CreateAdminAuditLogParams = {
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        previousStatus: 'active',
        newStatus: 'suspended',
        payloadHash: 'hash-123',
        metadata: { ip: '192.168.1.1' },
      };

      const result = await repository.create(params);

      expect(result.id).toBeDefined();
      expect(result.adminId).toBe(params.adminId);
      expect(result.actionType).toBe(params.actionType);
      expect(result.creditLineId).toBe(params.creditLineId);
      expect(result.previousStatus).toBe(params.previousStatus);
      expect(result.newStatus).toBe(params.newStatus);
      expect(result.payloadHash).toBe(params.payloadHash);
      expect(result.metadata).toEqual(params.metadata);
      expect(result.createdAt).toBeDefined();
    });

    it('should generate sequential IDs', async () => {
      const params: CreateAdminAuditLogParams = {
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payloadHash: 'hash-123',
      };

      const record1 = await repository.create(params);
      const record2 = await repository.create(params);

      expect(record1.id).toBe('1');
      expect(record2.id).toBe('2');
    });
  });

  describe('findById', () => {
    it('should return record when found', async () => {
      const params: CreateAdminAuditLogParams = {
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payloadHash: 'hash-123',
      };

      const created = await repository.create(params);
      const found = await repository.findById(created.id);

      expect(found).toEqual(created);
    });

    it('should return null when not found', async () => {
      const result = await repository.findById('non-existent');
      expect(result).toBeNull();
    });
  });

  describe('query', () => {
    beforeEach(async () => {
      // Create test data
      await repository.create({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payloadHash: 'hash-1',
      });

      await repository.create({
        adminId: 'admin-456',
        actionType: 'close',
        creditLineId: 'credit-456',
        payloadHash: 'hash-2',
      });

      await repository.create({
        adminId: 'admin-123',
        actionType: 'default',
        creditLineId: 'credit-789',
        payloadHash: 'hash-3',
      });
    });

    it('should return all records when no filters', async () => {
      const results = await repository.query({});
      expect(results).toHaveLength(3);
    });

    it('should filter by admin ID', async () => {
      const results = await repository.query({ adminId: 'admin-123' });
      expect(results).toHaveLength(2);
      expect(results.every(r => r.adminId === 'admin-123')).toBe(true);
    });

    it('should filter by action type', async () => {
      const results = await repository.query({ actionType: 'suspend' });
      expect(results).toHaveLength(1);
      expect(results[0].actionType).toBe('suspend');
    });

    it('should filter by credit line ID', async () => {
      const results = await repository.query({ creditLineId: 'credit-123' });
      expect(results).toHaveLength(1);
      expect(results[0].creditLineId).toBe('credit-123');
    });

    it('should filter by date range', async () => {
      const now = new Date();
      const past = new Date(now.getTime() - 1000000);
      const future = new Date(now.getTime() + 1000000);

      const results = await repository.query({
        startDate: past.toISOString(),
        endDate: future.toISOString(),
      });

      expect(results).toHaveLength(3);
    });

    it('should apply limit', async () => {
      const results = await repository.query({ limit: 2 });
      expect(results).toHaveLength(2);
    });

    it('should apply offset', async () => {
      const allResults = await repository.query({});
      const offsetResults = await repository.query({ offset: 1 });

      expect(offsetResults).toHaveLength(2);
      expect(offsetResults[0]).toEqual(allResults[1]);
    });

    it('should sort by creation date descending', async () => {
      const results = await repository.query({});
      
      for (let i = 1; i < results.length; i++) {
        const prevDate = new Date(results[i - 1].createdAt);
        const currDate = new Date(results[i].createdAt);
        expect(prevDate.getTime()).toBeGreaterThanOrEqual(currDate.getTime());
      }
    });
  });

  describe('findByCreditLineId', () => {
    it('should return records for specific credit line', async () => {
      await repository.create({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payloadHash: 'hash-1',
      });

      await repository.create({
        adminId: 'admin-456',
        actionType: 'close',
        creditLineId: 'credit-456',
        payloadHash: 'hash-2',
      });

      const results = await repository.findByCreditLineId('credit-123');
      expect(results).toHaveLength(1);
      expect(results[0].creditLineId).toBe('credit-123');
    });

    it('should respect limit parameter', async () => {
      for (let i = 0; i < 5; i++) {
        await repository.create({
          adminId: 'admin-123',
          actionType: 'suspend',
          creditLineId: 'credit-123',
          payloadHash: `hash-${i}`,
        });
      }

      const results = await repository.findByCreditLineId('credit-123', 3);
      expect(results).toHaveLength(3);
    });
  });

  describe('findByAdminId', () => {
    it('should return records for specific admin', async () => {
      await repository.create({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payloadHash: 'hash-1',
      });

      await repository.create({
        adminId: 'admin-456',
        actionType: 'close',
        creditLineId: 'credit-456',
        payloadHash: 'hash-2',
      });

      const results = await repository.findByAdminId('admin-123');
      expect(results).toHaveLength(1);
      expect(results[0].adminId).toBe('admin-123');
    });

    it('should respect limit parameter', async () => {
      for (let i = 0; i < 5; i++) {
        await repository.create({
          adminId: 'admin-123',
          actionType: 'suspend',
          creditLineId: `credit-${i}`,
          payloadHash: `hash-${i}`,
        });
      }

      const results = await repository.findByAdminId('admin-123', 3);
      expect(results).toHaveLength(3);
    });
  });

  describe('count', () => {
    beforeEach(async () => {
      await repository.create({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payloadHash: 'hash-1',
      });

      await repository.create({
        adminId: 'admin-456',
        actionType: 'close',
        creditLineId: 'credit-456',
        payloadHash: 'hash-2',
      });

      await repository.create({
        adminId: 'admin-123',
        actionType: 'default',
        creditLineId: 'credit-789',
        payloadHash: 'hash-3',
      });
    });

    it('should count all records when no filters', async () => {
      const count = await repository.count({});
      expect(count).toBe(3);
    });

    it('should count filtered by admin ID', async () => {
      const count = await repository.count({ adminId: 'admin-123' });
      expect(count).toBe(2);
    });

    it('should count filtered by action type', async () => {
      const count = await repository.count({ actionType: 'suspend' });
      expect(count).toBe(1);
    });

    it('should count filtered by credit line ID', async () => {
      const count = await repository.count({ creditLineId: 'credit-123' });
      expect(count).toBe(1);
    });

    it('should count filtered by multiple criteria', async () => {
      const count = await repository.count({ 
        adminId: 'admin-123',
        actionType: 'suspend'
      });
      expect(count).toBe(1);
    });
  });

  describe('helper methods', () => {
    it('_clear should remove all records', async () => {
      await repository.create({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payloadHash: 'hash-1',
      });

      expect(repository._getAll()).toHaveLength(1);

      repository._clear();
      expect(repository._getAll()).toHaveLength(0);
    });

    it('_getAll should return all records', async () => {
      await repository.create({
        adminId: 'admin-123',
        actionType: 'suspend',
        creditLineId: 'credit-123',
        payloadHash: 'hash-1',
      });

      const allRecords = repository._getAll();
      expect(allRecords).toHaveLength(1);
      expect(allRecords[0].adminId).toBe('admin-123');
    });
  });
});
