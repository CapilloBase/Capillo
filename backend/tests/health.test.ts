import { describe, expect, it } from 'bun:test';
import request from 'supertest';
import { app } from '../src/app';

describe('GET /health', () => {
  it('returns service status, an ISO timestamp, and a version', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
    expect(response.body.version).toBe('0.1.0');
  });
});
