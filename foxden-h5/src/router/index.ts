import {createRouter, createWebHistory} from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/tenant/:code/login',
      name: 'tenant-login',
      component: () => import('@/views/TenantLogin.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/tenant/demo/login',
    },
  ],
});

export default router;
