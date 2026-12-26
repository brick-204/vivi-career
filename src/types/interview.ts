/**
 * 「我的面试」tab 的数据模型与工具函数。
 * 与 consult.ts 同风格：类型定义 + 纯函数 + 工厂函数。
 */

import { generateId } from '@/types/resume'

export const INTERVIEW_STATUSES = ['drafting', 'interviewing', 'offer', 'closed'] as const
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number]

export const INTERVIEW_STATUS_LABEL: Record<InterviewStatus, string> = {
  drafting: '准备中',
  interviewing: '面试中',
  offer: 'Offer',
  closed: '已结束',
}

/** 兼容旧版 IndexedDB、绑定目录和备份中的面试状态。 */
export function normalizeInterviewStatus(status: InterviewStatus | 'submitted' | 'rejected'): InterviewStatus {
  switch (status) {
    case 'submitted':
      return 'drafting'
    case 'rejected':
      return 'closed'
    default:
      return status
  }
}
export type InterviewRoundSection = 'basic' | 'qa' | 'notes'
export type InterviewEditSection = 'basic' | 'position'
export type RoundStatus = 'pending' | 'done' | 'passed' | 'failed'
export type InterviewFormat = 'onsite' | 'video' | 'phone'

/** AI 结果缓存（三个功能各自缓存最新一次，随面试持久化） */
export interface MockInterviewResult {
  text: string
  generatedAt: string
}
export interface InterviewReviewResult {
  text: string
  generatedAt: string
}
export interface InterviewJdScanResult {
  score: number | null
  text: string
  scannedAt: string
}

/** AI 择业比较结果缓存（全局最近一次，跨多条面试，存 meta 不挂单条面试） */
export interface CareerChoiceResult {
  text: string
  /** 推荐公司名（从 text 首行提取，便于 UI 直接展示） */
  recommendationCompany: string
  /** 置信度 0-100，缺失为 null */
  confidence: number | null
  /** 参与比较的面试 id 列表（仅记录，不复用——每次都重新生成） */
  selectedIds: string[]
  generatedAt: string
}

export interface InterviewRoundQa {
  id: string
  question: string
  answer: string
}

export interface InterviewRound {
  id: string
  roundType: string            // 轮次类型，预设可选项 + 用户自定义（如「三面」「加面」）
  scheduledAt: string | null   // ISO，待面可空
  status: RoundStatus
  format: InterviewFormat | null
  interviewer: string          // 面试官姓名职务
  meetingLink: string          // 面试链接（腾讯会议 / Zoom / Meet 等）
  qa?: InterviewRoundQa[]
  // 旧版记录将问题和回答各存为一段多行文本。
  questions?: string
  answers?: string
  notes: string
  createdAt: string
  updatedAt: string
}

export function getRoundQa(round: InterviewRound): InterviewRoundQa[] {
  if (round.qa) return round.qa
  if (!round.questions && !round.answers) return []
  return [{ id: round.id, question: round.questions ?? '', answer: round.answers ?? '' }]
}

export interface Interview {
  id: string
  company: string
  position: string
  status: InterviewStatus
  jd: string
  // JD 截图（压缩后的 data URL 数组，可选——旧数据无此字段视为空数组）
  jdImages?: string[]
  salary: string
  location: string
  // 高德 POI 经纬度（面试足迹 tab 标点用，可选——旧数据无此字段时地图侧 geocode 兜底）
  locationLng?: number
  locationLat?: number
  // 工作地点是否经 POI 搜索定位（true=经纬度来自 POI 搜索，准确；未标记=手输/geocode 兜底）
  locationPoiSelected?: boolean
  // 工作地点 geocode 是否失败（true=足迹 tab 跳过该地址不重试，用户改地址后清除）
  locationGeocodeFailed?: boolean
  // 工作地点是否同面试地点（勾选状态持久化，可选——旧数据无此字段视为 false）
  locationSameAsInterview?: boolean
  channel: string
  resumeId: string | null
  contactName: string
  contactInfo: string
  interviewLocation: string
  // 面试地点经纬度（POI 搜索选中后存，可选）
  interviewLocationLng?: number
  interviewLocationLat?: number
  // 面试地点是否经 POI 搜索定位
  interviewLocationPoiSelected?: boolean
  // 面试地点 geocode 是否失败（同 locationGeocodeFailed）
  interviewLocationGeocodeFailed?: boolean
  benefits: string             // 福利待遇（多行文本）
  // 福利待遇截图（压缩后的 data URL 数组，可选——旧数据无此字段视为空数组）
  benefitsImages?: string[]
  rounds: InterviewRound[]
  // AI 结果缓存（可选，各功能最新一次）
  lastMockInterview?: MockInterviewResult
  lastReview?: InterviewReviewResult
  lastJdScan?: InterviewJdScanResult
  // AI 择业推荐反查标记：该面试曾被 AI 择业推荐为最优选择（清旧加新，任意时刻最多一场为 true）
  careerChoiceRecommended?: boolean
  // 是否永久展示在面试足迹（true=无视 N 个月屏蔽规则，始终显示；默认 false，旧数据无此字段视为 false）
  footprintAlwaysShow?: boolean
  // 是否已归档（true=归档箱展示，不再显示卡片列表/不参与 AI 择业与面试提醒；默认 false）
  archived?: boolean
  // 软删除标记：移入回收站时写入，恢复时置 undefined（与 Resume.deletedAt 同名同义）
  deletedAt?: string
  createdAt: string
  updatedAt: string
}

/** 工厂：新建一轮空白面试，默认待面。 */
export function createEmptyRound(): InterviewRound {
  const now = new Date().toISOString()
  return {
    id: generateId(),
    roundType: '',
    scheduledAt: null,
    status: 'pending',
    format: null,
    interviewer: '',
    meetingLink: '',
    qa: [],
    notes: '',
    createdAt: now,
    updatedAt: now,
  }
}

/** 工厂：新建一条空白面试记录（准备中、无轮次、未关联简历） */
export function createEmptyInterview(): Interview {
  const now = new Date().toISOString()
  return {
    id: generateId(),
    company: '',
    position: '',
    status: 'drafting',
    jd: '',
    jdImages: [],
    salary: '',
    location: '',
    channel: '',
    resumeId: null,
    contactName: '',
    contactInfo: '',
    interviewLocation: '',
    benefits: '',
    benefitsImages: [],
    rounds: [],
    footprintAlwaysShow: false,
    createdAt: now,
    updatedAt: now,
  }
}
