import {defineStore} from 'pinia';
import {computed, ref} from 'vue';
import {createFailure, resolveTenant} from '@/api/tenant';
import type {TenantProfile, TenantResolveFailure} from '@/types/tenant';

export const useTenantStore = defineStore('tenant', () => {
  const loading = ref(false);
  const profile = ref<TenantProfile | null>(null);
  const failure = ref<TenantResolveFailure | null>(null);
  const requestedHost = ref('');
  const requestedPath = ref('');

  const resolved = computed(() => Boolean(profile.value && !failure.value));

  async function resolve(code: string, host: string, path: string) {
    requestedHost.value = host;
    requestedPath.value = path;
    profile.value = null;
    failure.value = null;

    if (!code) {
      failure.value = createFailure('missing-code');
      return;
    }

    loading.value = true;
    try {
      profile.value = await resolveTenant({tenantCode: code, host});
    } catch (error) {
      failure.value = error as TenantResolveFailure;
    } finally {
      loading.value = false;
    }
  }

  return {
    loading,
    profile,
    failure,
    requestedHost,
    requestedPath,
    resolved,
    resolve,
  };
});
