import {describe, expect, it} from 'vitest';
import {normalizeTenantResponse} from './tenant';

describe('normalizeTenantResponse', () => {
  it('normalizes wrapped tenant payloads', () => {
    const tenant = normalizeTenantResponse({
      code: 200,
      data: {
        tenantCode: 'demo',
        tenantId: '000001',
        companyName: 'Demo Tenant',
        status: '0',
      },
    });

    expect(tenant).toMatchObject({
      tenantCode: 'demo',
      tenantId: '000001',
      tenantName: 'Demo Tenant',
    });
  });

  it('rejects disabled tenants', () => {
    expect(() => normalizeTenantResponse({
      tenantCode: 'demo',
      tenantName: 'Demo Tenant',
      status: '1',
    })).toThrow(expect.objectContaining({type: 'disabled'}));
  });
});
