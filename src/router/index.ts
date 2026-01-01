import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '../layout/MainLayout.vue'

const routes = [
  {
    path: '/',
    component: MainLayout,
    children: [
      { path: '', redirect: '/dashboard' },
      { path: 'dashboard', component: () => import('../views/Dashboard.vue'), meta: { title: '指标统计看板' } },
      { path: 'data-entry', component: () => import('../views/DataEntry.vue'), meta: { title: '数据录入' } },
      { path: 'datasets', component: () => import('../views/DatasetManagement.vue'), meta: { title: '数据集管理' } },
      { path: 'indicator-items', component: () => import('../views/IndicatorItemManagement.vue'), meta: { title: '指标项管理' } },
      { path: 'indicators', component: () => import('../views/IndicatorManagement.vue'), meta: { title: '指标管理' } },
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
