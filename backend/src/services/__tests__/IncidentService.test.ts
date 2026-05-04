import IncidentService from '../IncidentService';

// Mock the DB config
jest.mock('../../config/db', () => ({
  __esModule: true,
  default: {
    incident: {
      findUnique: jest.fn(),
      update: jest.fn()
    }
  }
}));

// Mock date-fns
jest.mock('date-fns', () => ({
  differenceInMinutes: jest.fn().mockReturnValue(10)
}));

import prisma from '../../config/db';

const Status = {
  OPEN: 'OPEN',
  INVESTIGATING: 'INVESTIGATING',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED'
} as any;

describe('IncidentService RCA Validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should reject closing an incident if RCA is missing', async () => {
    (prisma.incident.findUnique as jest.Mock).mockResolvedValue({
      id: 'test-id',
      status: 'RESOLVED',
      rca: null
    });

    await expect(IncidentService.updateStatus('test-id', Status.CLOSED))
      .rejects.toThrow('Root Cause Analysis (RCA) is mandatory before closing an incident');
  });

  it('should allow closing an incident if RCA is present', async () => {
    (prisma.incident.findUnique as jest.Mock).mockResolvedValue({
      id: 'test-id',
      status: 'RESOLVED',
      createdAt: new Date(),
      rca: {
        endTime: new Date(),
        startTime: new Date(),
        rootCauseCategory: 'CODE_BUG',
        fixApplied: 'Fixed it',
        preventionSteps: 'Test more'
      }
    });

    (prisma.incident.update as jest.Mock).mockResolvedValue({ id: 'test-id', status: Status.CLOSED });

    const result = await IncidentService.updateStatus('test-id', Status.CLOSED);
    expect(result.status).toBe(Status.CLOSED);
  });
});
