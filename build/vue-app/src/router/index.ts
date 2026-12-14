import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { coreConfig } from '../data/projects'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/projects',
      name: 'projects',
      // 使用动态导入实现懒加载，并添加预取提示
      component: () => import('../views/ProjectsView.vue'),
    },
    {
      path: '/project/:slug',
      name: 'project-detail',
      component: () => import('../views/ProjectDetailView.vue'),
    },
    {
      path: '/blogs',
      name: 'blogs',
      component: () => import('../views/BlogView.vue'),
    },
    // 旧博客列表路由，保留重定向
    { path: '/blog', redirect: '/blogs' },
    {
      path: '/blog/new',
      name: 'post-editor-new',
      component: () => import('../views/PostEditorView.vue'),
    },
    {
      path: '/blog/edit/:id',
      name: 'post-editor-edit',
      component: () => import('../views/PostEditorView.vue'),
    },
    {
      path: '/blog/:slug',
      name: 'blog-post',
      component: () => import('../views/BlogPostView.vue'),
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('../views/AboutView.vue'),
    },
    // 项目详情页统一挂在 /project/<project> 下，静态路由需放在 /project/:slug 之前
    {
      path: '/project/snishaper',
      name: 'project-snishaper',
      component: () => import('../views/SniShaperView.vue'),
    },
    {
      path: '/project/snishaper-core',
      name: 'project-snishaper-core',
      component: () => import('../components/ProjectTemplate.vue'),
      props: { config: coreConfig },
    },
    // 旧项目路由重定向
    { path: '/snishaper', redirect: '/project/snishaper' },
    {
      path: '/tests',
      name: 'tests',
      component: () => import('../views/TestsView.vue'),
    },
    {
      path: '/emergency',
      name: 'emergency',
      component: () => import('../views/EmergencyView.vue'),
    },
    {
      path: '/tests/mbti',
      name: 'mbti',
      component: () => import('../views/MbtiView.vue'),
    },
    {
      path: '/tests/substance',
      name: 'substance',
      component: () => import('../views/SubstanceView.vue'),
    },
    {
      path: '/tests/:testId',
      name: 'test-page',
      component: () => import('../views/TestPageView.vue'),
    },
    {
      path: '/auth',
      name: 'auth',
      component: () => import('../views/AuthView.vue'),
    },
    {
      path: '/device',
      name: 'device',
      component: () => import('../views/DeviceView.vue'),
    },
    {
      path: '/auth/oauth-bind',
      name: 'oauth-bind',
      component: () => import('../views/BindAccountView.vue'),
    },
    {
      path: '/auth/oauth-callback',
      name: 'oauth-callback',
      component: () => import('../views/OAuthCallbackView.vue'),
    },
    {
      path: '/user/:userId',
      name: 'profile',
      component: () => import('../views/ProfileView.vue'),
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('../views/AdminView.vue'),
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: () => import('../views/PrivacyView.vue'),
    },
    {
      path: '/christmas',
      name: 'christmas',
      component: () => import('../views/ChristmasView.vue'),
    },
    {
      path: '/christmas/:code',
      name: 'christmas-tree',
      component: () => import('../views/ChristmasTreeView.vue'),
    },
    {
      path: '/terms',
      name: 'terms',
      component: () => import('../views/TermsView.vue'),
    },
    // 404 页面 - 必须放在最后
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
    },
  ],
})

export default router
