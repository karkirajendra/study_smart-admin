export interface Subject {
  id: number
  name: string
  slug: string
  description: string | null
  is_published: boolean
  topics_count?: number
}

export interface Topic {
  id: number
  subject_id: number
  title: string
  description: string | null
  keywords: string | null
  estimated_minutes: number
  importance: number
  is_published: boolean
  sort_order: number
  questions_count?: number
  flashcards_count?: number
  resources_count?: number
}

export interface TopicDetail {
  topic: Topic
  prerequisite_ids: number[]
  subject_topics: Pick<Topic, 'id' | 'title'>[]
}

export interface Question {
  id: number
  topic_id: number
  question: string
  options: string[]
  correct_option: number
  version: number
  is_published: boolean
}

export interface Resource {
  id: number
  topic_id: number
  title: string
  description: string | null
  tags: string | null
  type: 'notes' | 'video' | 'article' | 'book' | 'exercise'
  location: string | null
  licence: string | null
  is_published: boolean
}

export interface Flashcard {
  id: number
  topic_id: number
  prompt: string
  answer: string
  is_published: boolean
}

export interface AlgorithmConfigValues {
  mastery: { alpha: number; developing_threshold: number; mastered_threshold: number }
  revision: { share: number; minutes_per_card: number }
}

export interface AlgorithmConfig {
  id: number
  version: string
  config: AlgorithmConfigValues
  is_active: boolean
  created_at: string
}

export interface Overview {
  subjects: number
  published_subjects: number
  topics: number
  questions: number
  resources: number
  flashcards: number
  students: number
  assessment_attempts: number
  flashcard_reviews: number
  study_plans: number
}

export interface StudentRow {
  id: number
  name: string
  email: string
  created_at: string
  subjects_selected: number
}

export interface Paginated<T> {
  data: T[]
  current_page: number
  last_page: number
  total: number
}

export interface EmailTemplateRow {
  key: string
  name: string
  subject: string
  body: string
  variables: string[]
  is_active: boolean
  customised: boolean
}

export interface CmsPageRow {
  id: number
  slug: string
  title: string
  body: string
  is_published: boolean
}

export interface FaqCategoryRow { id: number; name: string; position: number; is_active: boolean; faqs_count?: number }
export interface FaqRow {
  id: number; faq_category_id: number | null; question: string; short_answer: string | null
  answer: string | null; tags: string | null; position: number; is_active: boolean; category?: { id: number; name: string } | null
}
export interface TestimonialRow {
  id: number; name: string; role: string | null; description: string; image_url: string | null
  rating: number; position: number; is_active: boolean
}

export interface SiteSettingRow { id: number; key: string; group: string; value: string | null; type: 'text' | 'textarea' | 'list'; label: string }

export interface MailLogRow {
  id: number; template_key: string; recipient: string; subject: string | null
  status: 'queued' | 'sent' | 'failed'; attempts: number; error: string | null; sent_at: string | null; created_at: string
}

export interface StaffUserRow {
  id: number; name: string; email: string; role: string; email_verified_at: string | null
  two_factor_confirmed_at: string | null; last_login_at: string | null; created_at: string
}
export interface RoleRow { key: string; name: string; permissions: { key: string; description: string }[] }
export interface AuditRow {
  id: number; action: string; subject_type: string | null; subject_key: string | null
  changes: Record<string, [unknown, unknown]> | null; ip: string | null; created_at: string
  actor: { id: number; name: string; email: string } | null
}
export interface Paged<T> { data: T[]; current_page: number; last_page: number; total: number }

export interface EvaluationResults {
  knapsack: { instances: number; dp_matches_brute_force: number; greedy_below_optimum_percent: number; greedy_mean_percent_of_optimum: number; large_instance_ms: { dp: number; greedy: number } }
  deadlines: { profiles: number; tasks: number; edf: { missed_tasks: number; late_minutes: number }; fifo: { missed_tasks: number; late_minutes: number }; edf_fill?: { missed_tasks: number; late_minutes: number } }
  mastery: { students: number; predictions: number; mae: { ewma: number; cumulative_mean: number; last_score: number } }
  retrieval: { queries: number; resources: number; precision_at_5: { keyword_overlap: number; tfidf_cosine: number }; coverage: { keyword_overlap: number; tfidf_cosine: number } }
  horizon: { tuning_missed_by_horizon: Record<string, number>; chosen_horizon: number; default_horizon: number; held_out: { default_edf: { missed_tasks: number; late_minutes: number }; chosen_edf: { missed_tasks: number; late_minutes: number }; fifo: { missed_tasks: number; late_minutes: number }; tasks: number; profiles: number } }
}
