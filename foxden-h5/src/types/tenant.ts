export type TenantResolveErrorType = 'missing-code' | 'not-found' | 'disabled' | 'expired' | 'network' | 'unknown';

export interface TenantResolveRequest {
  tenantCode: string;
  host: string;
}

export interface TenantProfile {
  tenantCode: string;
  tenantId?: string;
  tenantName: string;
  companyName?: string;
  domain?: string;
  status?: string | number | boolean;
  expireTime?: string;
}

export interface TenantResolveEnvelope {
  code?: number | string;
  msg?: string;
  message?: string;
  data?: unknown;
}

export interface TenantResolveFailure {
  type: TenantResolveErrorType;
  title: string;
  message: string;
}
