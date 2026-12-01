import type { RouteRecordRaw } from 'vue-router'
import { studySmartSession } from './api/client'

const requireStudySmartLogin = (_to: unknown, _from: unknown, next: (to?: string | { name: string }) => void) => {
  const user = studySmartSession.getUser()
  if (!studySmartSession.getToken() || !user?.can_manage_content) {
    studySmartSession.clear()
    next({ name: 'studysmart-login' })

    return
  }
  next()
}

/** StudySmart admin routes. Mounted at /studysmart with their own layout and login. */
export const studySmartRoutes: RouteRecordRaw[] = [
  {
    path: '/studysmart/login',
    name: 'studysmart-login',
    component: () => import('./pages/Login.vue'),
    meta: { title: 'StudySmart sign in' },
  },
  {
    path: '/studysmart',
    component: () => import('./layout/StudySmartLayout.vue'),
    beforeEnter: requireStudySmartLogin,
    children: [
      { path: '', name: 'studysmart-overview', component: () => import('./pages/Overview.vue'), meta: { title: 'Overview' } },
      { path: 'subjects', name: 'studysmart-subjects', component: () => import('./pages/Subjects.vue'), meta: { title: 'Subjects' } },
      { path: 'subjects/:id', name: 'studysmart-subject', component: () => import('./pages/SubjectDetail.vue'), props: true, meta: { title: 'Subject' } },
      { path: 'topics/:id', name: 'studysmart-topic', component: () => import('./pages/TopicDetail.vue'), props: true, meta: { title: 'Topic' } },
      { path: 'algorithm', name: 'studysmart-algorithm', component: () => import('./pages/AlgorithmConfigs.vue'), meta: { title: 'Algorithm configuration' } },
      { path: 'students', name: 'studysmart-students', component: () => import('./pages/Students.vue'), meta: { title: 'Students' } },
      { path: 'emails', name: 'studysmart-emails', component: () => import('./pages/EmailTemplates.vue'), meta: { title: 'Email templates' } },
      { path: 'cms', name: 'studysmart-cms', component: () => import('./pages/CmsPages.vue'), meta: { title: 'CMS pages' } },
      { path: 'content/:type', name: 'studysmart-content', component: () => import('./pages/CmsRecords.vue'), meta: { title: 'Content' } },
      { path: 'media', name: 'studysmart-media', component: () => import('./pages/Media.vue'), meta: { title: 'Media library' } },
      { path: 'messages', name: 'studysmart-messages', component: () => import('./pages/Messages.vue'), meta: { title: 'Messages' } },
      { path: 'profile', name: 'studysmart-profile', component: () => import('./pages/Profile.vue'), meta: { title: 'Profile and security' } },
      { path: 'staff', name: 'studysmart-staff', component: () => import('./pages/Staff.vue'), meta: { title: 'Staff and roles', permission: 'studysmart.users.manage' } },
      { path: 'audit', name: 'studysmart-audit', component: () => import('./pages/AuditLog.vue'), meta: { title: 'Audit log', permission: 'studysmart.audit.view' } },
      { path: 'evaluation', name: 'studysmart-evaluation', component: () => import('./pages/Evaluation.vue'), meta: { title: 'Evaluation', permission: 'studysmart.settings.manage' } },
      { path: 'relevance', name: 'studysmart-relevance', component: () => import('./pages/Relevance.vue'), meta: { title: 'Relevance judging', permission: 'studysmart.content.manage' } },
      { path: 'mail-log', name: 'studysmart-mail-log', component: () => import('./pages/MailLogs.vue'), meta: { title: 'Mail log' } },
      { path: 'settings', name: 'studysmart-settings', component: () => import('./pages/SiteSettings.vue'), meta: { title: 'Site settings' } },
      { path: 'faqs', name: 'studysmart-faqs', component: () => import('./pages/Faqs.vue'), meta: { title: 'FAQs' } },
      { path: 'testimonials', name: 'studysmart-testimonials', component: () => import('./pages/Testimonials.vue'), meta: { title: 'Testimonials' } },
    ],
  },
]
