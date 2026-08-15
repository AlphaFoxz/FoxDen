import axios, {AxiosError} from 'axios';
import type {
  TenantProfile,
  TenantResolveEnvelope,
  TenantResolveFailure,
  TenantResolveRequest,
} from '@/types/tenant';

const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/dev-api',
  timeout: 15_000,
});

export async function resolveTenant(parameters: TenantResolveRequest): Promise<TenantProfile> {
  try {
    const response = await service.get<TenantResolveEnvelope | TenantProfile>('/auth/tenant/resolve', {
      params: parameters,
    });
    return normalizeTenantResponse(response.data);
  } catch (error) {
    throw normalizeResolveError(error);
  }
}

export function normalizeTenantResponse(payload: TenantResolveEnvelope | TenantProfile): TenantProfile {
  const envelope = payload as TenantResolveEnvelope;
  const code = Number(envelope.code ?? 200);

  if (Number.isFinite(code) && code !== 200) {
    throw failureFromMessage(envelope.msg || envelope.message, code);
  }

  const rawTenant = (envelope.data && typeof envelope.data === 'object' ? envelope.data : payload) as Record<string, unknown>;
  const tenantCode = stringValue(rawTenant.tenantCode ?? rawTenant.code ?? rawTenant.tenantId);
  const tenantName = stringValue(rawTenant.tenantName ?? rawTenant.companyName ?? rawTenant.name);

  if (!tenantCode || !tenantName) {
    throw createFailure('not-found');
  }

  const profile: TenantProfile = {
    tenantCode,
    tenantId: stringValue(rawTenant.tenantId ?? rawTenant.id),
    tenantName,
    companyName: stringValue(rawTenant.companyName),
    domain: stringValue(rawTenant.domain ?? rawTenant.host),
    status: rawTenant.status as TenantProfile['status'],
    expireTime: stringValue(rawTenant.expireTime ?? rawTenant.expiredAt),
  };

  if (isDisabledStatus(profile.status)) {
    throw createFailure('disabled');
  }

  if (isExpired(profile.expireTime)) {
    throw createFailure('expired');
  }

  return profile;
}

export function createFailure(type: TenantResolveFailure['type'], customMessage?: string): TenantResolveFailure {
  const messages: Record<TenantResolveFailure['type'], TenantResolveFailure> = {
    'missing-code': {
      type: 'missing-code',
      title: '租户路径不正确',
      message: '当前访问地址缺少租户编号，请确认链接后重试。',
    },
    'not-found': {
      type: 'not-found',
      title: '租户不存在',
      message: '未找到当前租户，请检查租户编号或联系平台管理员。',
    },
    disabled: {
      type: 'disabled',
      title: '租户已停用',
      message: '当前租户已被停用，暂时无法继续登录。',
    },
    expired: {
      type: 'expired',
      title: '租户已过期',
      message: '当前租户服务期限已过期，请联系平台管理员处理续期。',
    },
    network: {
      type: 'network',
      title: '租户识别失败',
      message: '暂时无法连接租户识别服务，请稍后重试。',
    },
    unknown: {
      type: 'unknown',
      title: '租户识别异常',
      message: '租户识别服务返回异常，请稍后重试或联系平台管理员。',
    },
  };

  return customMessage ? {...messages[type], message: customMessage} : messages[type];
}

function normalizeResolveError(error: unknown): TenantResolveFailure {
  if (isTenantResolveFailure(error)) {
    return error;
  }

  if (error instanceof AxiosError) {
    const status = error.response?.status;
    const data = error.response?.data as TenantResolveEnvelope | undefined;
    const message = data?.msg || data?.message || error.message;

    if (!error.response) {
      return createFailure('network');
    }

    if (status === 404) {
      return createFailure('not-found', message);
    }

    if (status === 403) {
      return createFailure('disabled', message);
    }

    if (status === 410) {
      return createFailure('expired', message);
    }

    return failureFromMessage(message, status);
  }

  return createFailure('unknown');
}

function failureFromMessage(message?: string, code?: number): TenantResolveFailure {
  const normalized = `${code ?? ''} ${message ?? ''}`.toLowerCase();

  if (normalized.includes('not_found') || normalized.includes('not found') || normalized.includes('不存在')) {
    return createFailure('not-found', message);
  }

  if (normalized.includes('disabled') || normalized.includes('停用') || normalized.includes('禁用')) {
    return createFailure('disabled', message);
  }

  if (normalized.includes('expired') || normalized.includes('过期')) {
    return createFailure('expired', message);
  }

  return createFailure('unknown', message);
}

function stringValue(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

function isDisabledStatus(status: TenantProfile['status']): boolean {
  return status === false || status === 1 || status === '1' || status === 'disabled' || status === 'DISABLED';
}

function isExpired(expireTime?: string): boolean {
  if (!expireTime) {
    return false;
  }

  const time = new Date(expireTime).getTime();
  return Number.isFinite(time) && time < Date.now();
}

function isTenantResolveFailure(value: unknown): value is TenantResolveFailure {
  return Boolean(value && typeof value === 'object' && 'type' in value && 'title' in value && 'message' in value);
}
