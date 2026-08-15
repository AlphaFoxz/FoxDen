<template>
  <main class="tenant-shell" aria-labelledby="tenant-login-title">
    <section class="tenant-intro" aria-label="FoxDen tenant access">
      <div class="brand-row">
        <div class="brand-mark" aria-hidden="true">FD</div>
        <div>
          <p class="eyebrow">FoxDen Tenant</p>
          <h1 id="tenant-login-title">租户登录入口</h1>
        </div>
      </div>

      <p class="intro-copy">
        当前页面仅用于 FoxDen MVP v4 租户识别与登录入口预览。真实租户登录、会员注册和租户后台尚未启用。
      </p>

      <dl class="route-meta">
        <div>
          <dt>当前域名</dt>
          <dd>{{ tenantStore.requestedHost || currentHost }}</dd>
        </div>
        <div>
          <dt>当前路径</dt>
          <dd>{{ tenantStore.requestedPath || currentPath }}</dd>
        </div>
      </dl>
    </section>

    <section class="login-panel" aria-label="Tenant login form">
      <div class="panel-heading">
        <div>
          <el-tag type="warning" effect="dark" round>Beta</el-tag>
          <h2>{{ panelTitle }}</h2>
        </div>
        <el-button :icon="Refresh" circle :loading="tenantStore.loading" aria-label="重新识别租户" @click="reloadTenant" />
      </div>

      <div v-if="tenantStore.loading" class="state-box">
        <el-skeleton :rows="6" animated />
      </div>

      <template v-else-if="tenantStore.resolved && tenantStore.profile">
        <el-alert
          title="租户已识别，登录功能仍处于 Beta 预览"
          type="success"
          :closable="false"
          show-icon
        />

        <dl class="tenant-summary">
          <div>
            <dt>租户名称</dt>
            <dd>{{ tenantStore.profile.tenantName }}</dd>
          </div>
          <div>
            <dt>租户编号</dt>
            <dd>{{ tenantStore.profile.tenantCode }}</dd>
          </div>
          <div v-if="tenantStore.profile.tenantId">
            <dt>租户 ID</dt>
            <dd>{{ tenantStore.profile.tenantId }}</dd>
          </div>
          <div v-if="tenantStore.profile.domain">
            <dt>绑定域名</dt>
            <dd>{{ tenantStore.profile.domain }}</dd>
          </div>
        </dl>

        <el-form ref="loginFormRef" :model="loginForm" :rules="loginRules" label-position="top" class="login-form">
          <el-form-item label="账号" prop="username">
            <el-input v-model.trim="loginForm.username" autocomplete="username" placeholder="请输入租户账号" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              autocomplete="current-password"
              placeholder="请输入密码"
              show-password
            />
          </el-form-item>
          <el-button type="primary" size="large" class="submit-button" :icon="Lock" @click="showBetaNotice">
            登录
          </el-button>
        </el-form>
      </template>

      <el-result v-else :icon="resultIcon" :title="tenantStore.failure?.title" :sub-title="tenantStore.failure?.message">
        <template #extra>
          <el-button type="primary" :icon="Refresh" @click="reloadTenant">重新识别</el-button>
        </template>
      </el-result>
    </section>
  </main>
</template>

<script setup lang="ts">
import {Lock, Refresh} from '@element-plus/icons-vue';
import {
  ElAlert,
  ElButton,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElResult,
  ElSkeleton,
  ElTag,
  type FormInstance,
  type FormRules,
} from 'element-plus';
import {computed, onMounted, reactive, ref, watch} from 'vue';
import {useRoute} from 'vue-router';
import {useTenantStore} from '@/stores/tenant';

const route = useRoute();
const tenantStore = useTenantStore();
const loginFormRef = ref<FormInstance>();
const currentHost = window.location.host;
const currentPath = window.location.pathname;

const loginForm = reactive({
  username: '',
  password: '',
});

const loginRules: FormRules<typeof loginForm> = {
  username: [{required: true, message: '请输入租户账号', trigger: 'blur'}],
  password: [{required: true, message: '请输入密码', trigger: 'blur'}],
};

const tenantCode = computed(() => {
  const code = route.params.code;
  return Array.isArray(code) ? code[0] : code || '';
});

const panelTitle = computed(() => tenantStore.profile?.tenantName || '正在识别租户');
const resultIcon = computed(() => tenantStore.failure?.type === 'network' ? 'warning' : 'error');

async function reloadTenant() {
  await tenantStore.resolve(tenantCode.value, window.location.host, window.location.pathname);
}

function showBetaNotice() {
  ElMessage.warning('租户登录功能未启用');
}

onMounted(reloadTenant);
watch(() => route.fullPath, reloadTenant);
</script>
