import { http, studySmartClient, type StudySmartUser } from './client'
import type {
  EvaluationResults,
  AuditRow,
  Paged,
  RoleRow,
  StaffUserRow,
  MailLogRow,
  SiteSettingRow,
  FaqCategoryRow,
  FaqRow,
  TestimonialRow,
  CmsPageRow,
  EmailTemplateRow,
  AlgorithmConfig,
  AlgorithmConfigValues,
  Flashcard,
  Overview,
  Paginated,
  Question,
  Resource,
  StudentRow,
  Subject,
  Topic,
  TopicDetail,
} from './types'

/** Typed calls for the content-management endpoints under /api/v1/studysmart/admin. */
export const studySmartAdminApi = {
  // Auth
  login: (email: string, password: string) =>
    http.post<{ token: string; user: StudySmartUser }>('/auth/login', { email, password }),
  logout: () => http.post('/auth/logout'),

  overview: () => http.get<{ data: Overview }>('/admin/overview'),

  // Subjects
  subjects: () => http.get<{ data: Subject[] }>('/admin/subjects'),
  createSubject: (payload: Partial<Subject>) => http.post<{ data: Subject }>('/admin/subjects', payload),
  updateSubject: (id: number, payload: Partial<Subject>) => http.put<{ data: Subject }>(`/admin/subjects/${id}`, payload),
  deleteSubject: (id: number) => http.delete<{ message: string }>(`/admin/subjects/${id}`),

  // Topics and prerequisites
  topics: (subjectId: number) => http.get<{ data: Topic[] }>(`/admin/subjects/${subjectId}/topics`),
  createTopic: (subjectId: number, payload: Partial<Topic>) =>
    http.post<{ data: Topic }>(`/admin/subjects/${subjectId}/topics`, payload),
  topic: (id: number) => http.get<{ data: TopicDetail }>(`/admin/topics/${id}`),
  updateTopic: (id: number, payload: Partial<Topic>) => http.put<{ data: Topic }>(`/admin/topics/${id}`, payload),
  deleteTopic: (id: number) => http.delete<{ message: string }>(`/admin/topics/${id}`),
  setPrerequisites: (id: number, prerequisiteIds: number[]) =>
    http.put(`/admin/topics/${id}/prerequisites`, { prerequisite_ids: prerequisiteIds }),

  // Questions
  questions: (topicId: number) => http.get<{ data: Question[] }>(`/admin/topics/${topicId}/questions`),
  createQuestion: (topicId: number, payload: Partial<Question>) =>
    http.post<{ data: Question }>(`/admin/topics/${topicId}/questions`, payload),
  updateQuestion: (id: number, payload: Partial<Question>) =>
    http.put<{ data: Question }>(`/admin/questions/${id}`, payload),
  deleteQuestion: (id: number) => http.delete<{ message: string }>(`/admin/questions/${id}`),

  // Resources
  resources: (topicId: number) => http.get<{ data: Resource[] }>(`/admin/topics/${topicId}/resources`),
  createResource: (topicId: number, payload: Partial<Resource>) =>
    http.post<{ data: Resource }>(`/admin/topics/${topicId}/resources`, payload),
  updateResource: (id: number, payload: Partial<Resource>) =>
    http.put<{ data: Resource }>(`/admin/resources/${id}`, payload),
  deleteResource: (id: number) => http.delete<{ message: string }>(`/admin/resources/${id}`),

  // Flashcards
  flashcards: (topicId: number) => http.get<{ data: Flashcard[] }>(`/admin/topics/${topicId}/flashcards`),
  createFlashcard: (topicId: number, payload: Partial<Flashcard>) =>
    http.post<{ data: Flashcard }>(`/admin/topics/${topicId}/flashcards`, payload),
  updateFlashcard: (id: number, payload: Partial<Flashcard>) =>
    http.put<{ data: Flashcard }>(`/admin/flashcards/${id}`, payload),
  deleteFlashcard: (id: number) => http.delete<{ message: string }>(`/admin/flashcards/${id}`),

  // Algorithm configuration
  algorithmConfigs: () => http.get<{ data: AlgorithmConfig[] }>('/admin/algorithm-configs'),
  createAlgorithmConfig: (payload: { version: string; activate: boolean; config: AlgorithmConfigValues }) =>
    http.post<{ data: AlgorithmConfig }>('/admin/algorithm-configs', payload),
  activateAlgorithmConfig: (id: number) =>
    http.post<{ data: AlgorithmConfig }>(`/admin/algorithm-configs/${id}/activate`),

  // Email templates
  emailTemplates: () => http.get<{ data: EmailTemplateRow[] }>('/admin/email-templates'),
  saveEmailTemplate: (key: string, payload: { subject: string; body: string; is_active: boolean }) =>
    http.put<{ data: unknown }>(`/admin/email-templates/${key}`, payload),
  resetEmailTemplate: (key: string) => http.delete<{ message: string }>(`/admin/email-templates/${key}`),

  // Staff, roles and audit (administrators)
  staffUsers: (params: { role?: string; q?: string; page?: number } = {}) =>
    http.get<Paged<StaffUserRow>>('/admin/staff/users', { params }),
  inviteStaff: (payload: { name: string; email: string; role: string }) =>
    http.post<{ data: StaffUserRow }>('/admin/staff/users', payload),
  changeRole: (id: number, role: string) => http.put<{ data: StaffUserRow }>(`/admin/staff/users/${id}/role`, { role }),
  unlockUser: (id: number) => http.post<{ data: { unlocked: boolean; was_locked: boolean } }>(`/admin/staff/users/${id}/unlock`),
  roles: () => http.get<{ data: RoleRow[] }>('/admin/staff/roles'),
  auditLogs: (params: Record<string, string | undefined> & { page?: number } = {}) =>
    http.get<Paged<AuditRow>>('/admin/staff/audit-logs', { params }),

  // Evaluation reports (administrators)
  evaluationReports: () => http.get<{ data: { name: string; created_at: string }[] }>('/admin/evaluation/reports'),
  evaluationReport: (name: string) => http.get<{ name: string; results: EvaluationResults }>(`/admin/evaluation/reports/${name}`),
  runEvaluation: () => http.post<{ message: string }>('/admin/evaluation/runs'),

  // Relevance judging (content managers)
  relevanceQueue: () => http.get<{ data: { query_key: string; query_text: string; topic_id: number; resource: { id: number; title: string; description: string | null; tags: string | null; type: string } }[] }>('/admin/relevance/queue'),
  judge: (item: { query_key: string; query_text: string }, resourceId: number, relevance: 0 | 1 | 2) =>
    http.post('/admin/relevance/judgements', { query_key: item.query_key, query_text: item.query_text, resource_id: resourceId, relevance }),
  relevanceSummary: () => http.get<{ data: { queries: number; scored_queries: number; judgements: number; precision_at_5: { keyword_overlap: number | null; tfidf_cosine: number | null } } }>('/admin/relevance/summary'),

  // Mail log (administrators)
  mailLogs: (status?: string) => http.get<{ data: MailLogRow[] }>(`/admin/mail-logs${status ? `?status=${status}` : ''}`),

  // Site settings
  siteSettings: () => http.get<{ data: SiteSettingRow[] }>('/admin/site-settings'),
  saveSiteSettings: (settings: Record<string, string>) => http.put<{ data: SiteSettingRow[] }>('/admin/site-settings', { settings }),

  // FAQs and testimonials (consultancy CMS pattern)
  faqCategories: () => http.get<{ data: FaqCategoryRow[] }>('/admin/faq-categories'),
  saveFaqCategory: (id: number | null, payload: Partial<FaqCategoryRow>) =>
    id ? http.put<{ data: FaqCategoryRow }>(`/admin/faq-categories/${id}`, payload) : http.post<{ data: FaqCategoryRow }>('/admin/faq-categories', payload),
  deleteFaqCategory: (id: number) => http.delete<{ message: string }>(`/admin/faq-categories/${id}`),
  faqs: () => http.get<{ data: FaqRow[] }>('/admin/faqs'),
  saveFaq: (id: number | null, payload: Partial<FaqRow>) =>
    id ? http.put<{ data: FaqRow }>(`/admin/faqs/${id}`, payload) : http.post<{ data: FaqRow }>('/admin/faqs', payload),
  deleteFaq: (id: number) => http.delete<{ message: string }>(`/admin/faqs/${id}`),
  testimonials: () => http.get<{ data: TestimonialRow[] }>('/admin/testimonials'),
  saveTestimonial: (id: number | null, payload: Partial<TestimonialRow>) =>
    id ? http.put<{ data: TestimonialRow }>(`/admin/testimonials/${id}`, payload) : http.post<{ data: TestimonialRow }>('/admin/testimonials', payload),
  deleteTestimonial: (id: number) => http.delete<{ message: string }>(`/admin/testimonials/${id}`),

  // CMS pages
  cmsPages: () => http.get<{ data: CmsPageRow[] }>('/admin/cms-pages'),
  createCmsPage: (payload: Partial<CmsPageRow>) => http.post<{ data: CmsPageRow }>('/admin/cms-pages', payload),
  updateCmsPage: (id: number, payload: Partial<CmsPageRow>) => http.put<{ data: CmsPageRow }>(`/admin/cms-pages/${id}`, payload),
  deleteCmsPage: (id: number) => http.delete<{ message: string }>(`/admin/cms-pages/${id}`),

  // Students
  students: (page = 1) => http.get<Paginated<StudentRow>>('/admin/students', { params: { page } }),
}
