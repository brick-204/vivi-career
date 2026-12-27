<template>
  <div class="interview-detail">
    <!-- 顶部 header：返回箭头 + 标题 + 操作按钮 -->
    <div class="interview-detail__header">
      <button class="interview-detail__back" title="返回" @click="leaveSection(() => emit('back'))">
        <Icon icon="mdi:arrow-left" :width="22" />
      </button>

      <div v-if="interview" class="interview-detail__title">
        <h2 class="interview-detail__company">{{ interview.company || '未填写公司' }}</h2>
        <span class="interview-detail__position">{{ interview.position || '未填写岗位' }}</span>
        <span
          class="interview-detail__status"
          :style="{ background: statusStyle.bg, color: statusStyle.color }"
        >
          {{ statusLabel }}
        </span>
      </div>
      <div v-else class="interview-detail__title">
        <h2 class="interview-detail__company">面试记录</h2>
      </div>

      <div v-if="interview?.company.trim()" class="interview-detail__actions">
        <button class="action-btn action-btn--secondary" @click="$emit('ai')">
          <Icon icon="mdi:robot-outline" :width="16" />
          AI 助手
        </button>
      </div>
    </div>

    <!-- 空状态兜底：interview 不存在/已删除 -->
    <div v-if="!interview" class="interview-detail__empty">
      <div class="empty__icon">
        <Icon icon="mdi:alert-circle-outline" :width="56" />
      </div>
      <p class="empty__text">该面试记录不存在或已删除</p>
      <button class="action-btn action-btn--secondary" @click="$emit('back')">返回列表</button>
    </div>

    <template v-else>
      <section v-for="section in sections" :key="section.id" class="detail-section">
        <h3 class="detail-section__title">
          {{ section.label }}
          <span v-if="section.id === 'rounds' && interview.rounds.length > 0" class="detail-section__count">{{ interview.rounds.length }}</span>
          <span class="detail-section__actions">
            <button v-if="section.id === 'rounds'" type="button" class="detail-section__edit" title="添加轮次" aria-label="添加轮次" @click="editRound()">
              <Icon icon="mdi:plus" :width="18" />
            </button>
            <template v-else-if="editingSection === section.id">
              <button type="button" class="detail-section__edit detail-section__edit--save" title="保存" :aria-label="`保存${section.label}`" @click="saveSection">
                <Icon icon="mdi:check" :width="18" />
              </button>
              <button type="button" class="detail-section__edit detail-section__edit--cancel" title="取消" :aria-label="`取消编辑${section.label}`" @click="cancelSection">
                <Icon icon="mdi:close" :width="18" />
              </button>
            </template>
            <button v-else type="button" class="detail-section__edit" title="编辑" :aria-label="`编辑${section.label}`" @click="openSection(section.id)">
              <Icon icon="mdi:pencil-outline" :width="16" />
            </button>
          </span>
        </h3>

        <InterviewEditForm
          v-if="section.id !== 'rounds' && editingSection === section.id"
          :key="section.id"
          ref="editFormRefs"
          :interview="interview"
          :section="section.id"
          @saved="editingSection = null"
          @cancel="cancelSection"
        />
        <template v-else-if="section.id === 'basic'">
          <div class="detail-section__grid">
            <div class="detail-field">
              <span class="detail-field__label">职位</span>
              <span class="detail-field__value" :class="{ 'is-empty': !interview.position }">{{ interview.position || '未填写' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-field__label">薪资</span>
              <span class="detail-field__value" :class="{ 'is-empty': !interview.salary }">{{ interview.salary || '未填写' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-field__label">工作地点</span>
              <span class="detail-field__value" :class="{ 'is-empty': !interview.location }">
                {{ interview.location || '未填写' }}
                <span v-if="interview.locationPoiSelected" class="poi-tag" title="经 POI 搜索定位">
                  <Icon icon="mdi:check-circle" :width="12" />
                  已定位
                </span>
              </span>
            </div>
            <div class="detail-field">
              <span class="detail-field__label">招聘渠道</span>
              <span class="detail-field__value" :class="{ 'is-empty': !interview.channel }">{{ interview.channel || '未填写' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-field__label">关联简历</span>
              <span v-if="resumeTitle" class="detail-field__value detail-field__resume">
                <span class="detail-field__resume-title">{{ resumeTitle }}</span>
                <button
                  class="detail-field__resume-btn"
                  title="前往编辑该简历"
                  @click="goEditResume"
                >
                  <Icon icon="mdi:pencil-outline" :width="14" />
                  前往编辑
                </button>
              </span>
              <span v-else-if="resumeId" class="detail-field__value is-empty">简历已删除</span>
              <span v-else class="detail-field__value is-empty">未关联</span>
            </div>
            <div class="detail-field">
              <span class="detail-field__label">联系人</span>
              <span class="detail-field__value" :class="{ 'is-empty': !interview.contactName }">{{ interview.contactName || '未填写' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-field__label">联系方式</span>
              <span class="detail-field__value" :class="{ 'is-empty': !interview.contactInfo }">{{ interview.contactInfo || '未填写' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-field__label">面试地点</span>
              <span class="detail-field__value" :class="{ 'is-empty': !interview.interviewLocation }">
                {{ interview.interviewLocation || '未填写' }}
                <span v-if="interview.interviewLocationPoiSelected" class="poi-tag" title="经 POI 搜索定位">
                  <Icon icon="mdi:check-circle" :width="12" />
                  已定位
                </span>
              </span>
            </div>
          </div>
        </template>
        <template v-else-if="section.id === 'position'">
          <section v-for="field in positionFields" :key="field.text" class="detail-position__section">
            <h4 class="detail-position__title">{{ field.label }}</h4>
            <div v-if="interview[field.text]" class="detail-jd">{{ interview[field.text] }}</div>
            <div v-else-if="!interview[field.images]?.length" class="detail-jd is-empty">未填写{{ field.label }}</div>
            <div v-if="interview[field.images]?.length" class="detail-jd-images">
              <NImageGroup>
                <NImage
                  v-for="(img, i) in interview[field.images]"
                  :key="i"
                  :src="img"
                  :width="80"
                  :height="80"
                  object-fit="cover"
                  class="detail-jd-images__thumb"
                  :preview-src="img"
                />
              </NImageGroup>
            </div>
          </section>
        </template>
        <template v-else>
          <div v-if="interview.rounds.length === 0" class="detail-empty">尚未安排面试轮次</div>

          <div v-else class="round-board">
            <div v-for="column in roundColumns" :key="column.status" class="round-board__column">
              <h4 class="round-board__column-title">
                {{ roundStatusLabel(column.status) }}
                <span class="detail-section__count">{{ column.rounds.length }}</span>
              </h4>
              <draggable
                :model-value="column.rounds"
                item-key="id"
                group="interview-round-board"
                :sort="false"
                :animation="150"
                filter=".round-board__actions, .round-board__join"
                :prevent-on-filter="false"
                ghost-class="round-board__card--ghost"
                class="round-board__cards"
                @change="onRoundColumnChange(column.status, $event)"
              >
                <template #item="{ element: r }">
                  <article class="round-board__card">
                    <button type="button" class="round-board__card-open" @click="activeRoundId = r.id">
                      <span class="round-board__card-head">
                        <span class="round-board__round-type">第 {{ r.number }} 轮{{ r.roundType ? ` · ${r.roundType}` : '' }}</span>
                        <span class="round-board__round-status" :class="`round-board__round-status--${r.status}`">
                          {{ roundStatusLabel(r.status) }}
                        </span>
                      </span>
                      <span class="round-board__summary">
                        <Icon icon="mdi:calendar-clock-outline" :width="14" />
                        <span>{{ r.scheduledAt ? formatDateTime(r.scheduledAt) : '未安排时间' }}</span>
                        <span v-if="r.format">· {{ formatLabel(r.format) }}</span>
                      </span>
                    </button>
                    <a
                      v-if="r.meetingUrl"
                      :href="r.meetingUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="round-board__join"
                    >
                      <Icon icon="mdi:open-in-new" :width="14" aria-hidden="true" />
                      前往面试
                    </a>
                    <div class="round-board__actions">
                      <button type="button" class="round-board__action round-board__action--copy" title="复制此轮" aria-label="复制此轮" @click="duplicateRound(r.id)">
                        <Icon icon="mdi:content-copy" :width="16" />
                      </button>
                      <button type="button" class="round-board__action round-board__action--delete" title="删除此轮" aria-label="删除此轮" @click="deleteRound(r.id)">
                        <Icon icon="mdi:trash-can-outline" :width="16" />
                      </button>
                    </div>
                  </article>
                </template>
              </draggable>
            </div>
          </div>
        </template>
      </section>
      <NDrawer
        :show="!!roundDraft || !!activeRound"
        width="min(640px, 100vw)"
        placement="right"
        @update:show="onRoundDrawerShow"
      >
        <NDrawerContent closable :native-scrollbar="false">
          <template #header>
            <div class="round-detail__header">
              <span>{{ activeRound ? `第 ${activeRoundIndex + 1} 轮 · ${activeRound.roundType || '未命名轮次'}` : '添加面试轮次' }}</span>
              <span
                v-if="activeRound"
                class="round-board__round-status round-detail__status"
                :class="`round-board__round-status--${activeRound.status}`"
              >
                {{ roundStatusLabel(activeRound.status) }}
              </span>
              <span v-if="roundDraft && !activeRoundId" class="round-detail__actions">
                <button type="button" class="detail-section__edit detail-section__edit--save" title="保存" aria-label="保存轮次" @click="saveRound">
                  <Icon icon="mdi:check" :width="18" />
                </button>
                <button type="button" class="detail-section__edit detail-section__edit--cancel" title="取消" aria-label="取消编辑轮次" @click="cancelRoundEdit">
                  <Icon icon="mdi:close" :width="18" />
                </button>
              </span>
            </div>
          </template>

          <div v-if="activeRound || roundDraft" class="round-detail__sections">
            <section v-for="section in roundSections" :key="section.id" class="detail-section round-detail__section">
              <h3 class="detail-section__title">
                {{ section.label }}
                <span v-if="activeRound" class="detail-section__actions">
                  <template v-if="editingRoundSection === section.id">
                    <button type="button" class="detail-section__edit detail-section__edit--save" title="保存" :aria-label="`保存${section.label}`" @click="saveRound">
                      <Icon icon="mdi:check" :width="18" />
                    </button>
                    <button type="button" class="detail-section__edit detail-section__edit--cancel" title="取消" :aria-label="`取消编辑${section.label}`" @click="cancelRoundEdit">
                      <Icon icon="mdi:close" :width="18" />
                    </button>
                  </template>
                  <button v-else type="button" class="detail-section__edit" title="编辑" :aria-label="`编辑${section.label}`" @click="openRoundSection(section.id)">
                    <Icon icon="mdi:pencil-outline" :width="16" />
                  </button>
                </span>
              </h3>
              <div v-if="roundDraft && (!activeRoundId || editingRoundSection === section.id)" class="round-detail__fields">
                <InterviewRoundEditor
                  v-model:round-number="roundNumber"
                  :section="section.id"
                  :round="roundDraft"
                  :max-round-number="maxRoundNumber"
                  @update:round="roundDraft = $event"
                />
              </div>
              <div v-else-if="activeRound && section.id === 'basic'" class="round-detail__basic">
                <div class="round-detail__card-grid">
                  <div class="detail-field">
                    <span class="detail-field__label">面试时间</span>
                    <span class="detail-field__value round-detail__scheduled-at" :class="{ 'is-empty': !activeRound.scheduledAt }">{{ activeRound.scheduledAt ? formatDateTime(activeRound.scheduledAt) : '未安排' }}</span>
                  </div>
                  <div class="detail-field">
                    <span class="detail-field__label">形式</span>
                    <span class="detail-field__value" :class="{ 'is-empty': !activeRound.format }">{{ activeRound.format ? formatLabel(activeRound.format) : '未选择' }}</span>
                  </div>
                  <div class="detail-field">
                    <span class="detail-field__label">面试官</span>
                    <span class="detail-field__value" :class="{ 'is-empty': !activeRound.interviewer }">{{ activeRound.interviewer || '未填写' }}</span>
                  </div>
                  <div class="detail-field">
                    <span class="detail-field__label">面试链接</span>
                    <a
                      v-if="activeRoundMeetingUrl"
                      :href="activeRoundMeetingUrl"
                      :title="activeRoundMeetingUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="detail-field__link"
                    >
                      <span class="detail-field__link-text">{{ getMeetingLinkLabel(activeRoundMeetingUrl) }}</span>
                      <Icon icon="mdi:open-in-new" :width="12" aria-hidden="true" />
                    </a>
                    <span v-else-if="activeRound.meetingLink" class="detail-field__value">{{ activeRound.meetingLink }}</span>
                    <span v-else class="detail-field__value is-empty">未填写</span>
                  </div>
                </div>
              </div>
              <div v-else-if="activeRound && section.id === 'qa'" class="round-detail__fields round-detail__qa-list">
                <p v-if="!activeRoundQa.length" class="round-detail__text-content is-empty">暂无问答</p>
                <div v-for="(item, index) in activeRoundQa" :key="item.id" class="round-detail__qa">
                  <div class="round-detail__text-block">
                    <span class="round-detail__text-label">问题-{{ index + 1 }}</span>
                    <p class="round-detail__text-content" :class="{ 'is-empty': !item.question }">{{ item.question || '未记录' }}</p>
                  </div>
                  <div class="round-detail__text-block">
                    <span class="round-detail__text-label">回答-{{ index + 1 }}</span>
                    <p class="round-detail__text-content" :class="{ 'is-empty': !item.answer }">{{ item.answer || '未记录' }}</p>
                  </div>
                </div>
              </div>
              <p v-else-if="activeRound" class="round-detail__text-content" :class="{ 'is-empty': !activeRound.notes }">
                {{ activeRound.notes || '无' }}
              </p>
            </section>
          </div>
        </NDrawerContent>
      </NDrawer>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { Interview, InterviewStatus, RoundStatus, InterviewFormat, InterviewEditSection, InterviewRound, InterviewRoundSection } from '@/types/interview'
import { createEmptyRound, getRoundQa, INTERVIEW_STATUS_LABEL } from '@/types/interview'
import draggable from 'vuedraggable'
import { useInterviewStore } from '@/stores/interviewStore'
import { useResumeStore } from '@/stores/resumeStore'
import { dialog, message } from '@/plugins/naive-ui'
import { extractMeetingUrl, getMeetingLinkLabel } from '@/utils/url'
import { Icon } from '@iconify/vue'
import { NDrawer, NDrawerContent, NImage, NImageGroup } from 'naive-ui'
import InterviewEditForm from './InterviewEditForm.vue'
import InterviewRoundEditor from './InterviewRoundEditor.vue'

const props = defineProps<{
  interview: Interview | null
  startEditing?: boolean
}>()

const emit = defineEmits<{ back: []; ai: [] }>()

const sections: { id: InterviewEditSection | 'rounds'; label: string }[] = [
  { id: 'basic', label: '基本信息' },
  { id: 'position', label: '岗位详情' },
  { id: 'rounds', label: '面试轮次' },
]
const positionFields = [
  { label: '职位描述', text: 'jd', images: 'jdImages' },
  { label: '福利待遇', text: 'benefits', images: 'benefitsImages' },
] as const
const editingSection = ref<InterviewEditSection | null>(props.startEditing ? 'basic' : null)
const editFormRefs = ref<InstanceType<typeof InterviewEditForm>[]>([])

function saveSection() {
  return editFormRefs.value[0]?.save()
}

function cancelSection() {
  editingSection.value = null
  if (props.startEditing && !props.interview?.company.trim()) emit('back')
}

function leaveSection(next: () => void) {
  if (!editFormRefs.value[0]?.isDirty()) {
    next()
    return
  }
  dialog.warning({
    title: '是否保存修改？',
    content: '当前区块有未保存的改动。',
    positiveText: '保存',
    negativeText: '不保存',
    actionStyle: 'flex-direction: row-reverse; justify-content: center; gap: 12px !important;',
    onPositiveClick: () => {
      if (!saveSection()) return false
      next()
    },
    onNegativeClick: next,
  })
}

function openSection(section: InterviewEditSection) {
  leaveSection(() => { editingSection.value = section })
}

// ponytail: 复用 InterviewCard 的中文映射，保持详情与卡片视觉一致
const STATUS_STYLE: Record<InterviewStatus, { bg: string; color: string }> = {
  drafting: { bg: 'rgba(52, 152, 219, 0.15)', color: '#3498db' },
  interviewing: { bg: 'rgba(243, 156, 18, 0.15)', color: '#f39c12' },
  offer: { bg: 'rgba(39, 174, 96, 0.15)', color: '#27ae60' },
  closed: { bg: 'rgba(120, 120, 120, 0.15)', color: '#999' },
}

const ROUND_STATUS_LABEL: Record<RoundStatus, string> = {
  pending: '待面',
  done: '已面',
  passed: '通过',
  failed: '未通过',
}

const FORMAT_LABEL: Record<InterviewFormat, string> = {
  onsite: '现场',
  video: '视频',
  phone: '电话',
}

const statusLabel = computed(() => (props.interview ? INTERVIEW_STATUS_LABEL[props.interview.status] : ''))
const statusStyle = computed(() =>
  props.interview ? STATUS_STYLE[props.interview.status] : { bg: '', color: '' },
)

const interviewStore = useInterviewStore()
const roundStatuses: RoundStatus[] = ['pending', 'done', 'passed', 'failed']
const roundColumns = computed(() => {
  const rounds = (props.interview?.rounds ?? []).map((round, index) => ({
    ...round,
    number: index + 1,
    meetingUrl: extractMeetingUrl(round.meetingLink),
  }))
  return roundStatuses.map(status => ({ status, rounds: rounds.filter(round => round.status === status) }))
})

function onRoundColumnChange(status: RoundStatus, change: { added?: { element: { id: string } } }) {
  const interview = props.interview
  if (!interview || !change.added) return
  const { id } = change.added.element
  const round = interview.rounds.find(item => item.id === id)
  if (round && round.status !== status) {
    interviewStore.updateRound(interview.id, { ...round, status })
  }
}

const activeRoundId = ref<string | null>(null)
const roundDraft = ref<InterviewRound | null>(null)
const editingRoundSection = ref<InterviewRoundSection | null>(null)
const roundSections = [
  { id: 'basic', label: '基本信息' },
  { id: 'qa', label: '问答记录' },
  { id: 'notes', label: '备注' },
] as const
const roundSectionFields = {
  basic: ['roundType', 'status', 'scheduledAt', 'format', 'interviewer', 'meetingLink'],
  qa: ['qa'],
  notes: ['notes'],
} as const satisfies Record<InterviewRoundSection, readonly (keyof InterviewRound)[]>
const roundNumber = ref<number | null>(1)
const activeRoundIndex = computed(() => props.interview?.rounds.findIndex(round => round.id === activeRoundId.value) ?? -1)
const activeRound = computed(() => props.interview?.rounds[activeRoundIndex.value])
const activeRoundMeetingUrl = computed(() => extractMeetingUrl(activeRound.value?.meetingLink))
const activeRoundQa = computed(() => activeRound.value ? getRoundQa(activeRound.value) : [])
const maxRoundNumber = computed(() => (props.interview?.rounds.length ?? 0) + (activeRound.value ? 0 : 1))

function editRound() {
  activeRoundId.value = null
  editingRoundSection.value = null
  roundDraft.value = createEmptyRound()
  roundNumber.value = maxRoundNumber.value
}

function cancelRoundEdit() {
  roundDraft.value = null
  editingRoundSection.value = null
}

function confirmRoundDiscard(next: () => void) {
  const draft = roundDraft.value
  const round = activeRound.value
  const section = editingRoundSection.value
  if (!draft || (
    round && section &&
    roundSectionFields[section].every(key => round[key] === draft[key]) &&
    (section !== 'basic' || roundNumber.value === activeRoundIndex.value + 1)
  )) {
    next()
    return
  }
  dialog.warning({
    title: '放弃编辑轮次？',
    content: '这次编辑的内容还未保存。',
    positiveText: '放弃编辑',
    negativeText: '继续编辑',
    onPositiveClick: next,
  })
}

function openRoundSection(section: InterviewRoundSection) {
  confirmRoundDiscard(() => {
    if (!activeRound.value) return
    editingRoundSection.value = section
    roundDraft.value = { ...activeRound.value }
    roundNumber.value = activeRoundIndex.value + 1
  })
}

function onRoundDrawerShow(show: boolean) {
  if (show) return
  confirmRoundDiscard(() => {
    cancelRoundEdit()
    activeRoundId.value = null
  })
}

function saveRound() {
  const draft = roundDraft.value
  const latest = interviewStore.interviews.find(item => item.id === props.interview?.id)
  if (!draft || !latest) return
  const section = editingRoundSection.value
  const index = latest.rounds.findIndex(round => round.id === draft.id)
  const current = latest.rounds[index]
  if (section && !current) return
  const number = section && section !== 'basic' ? index + 1 : roundNumber.value
  const max = latest.rounds.length + (current ? 0 : 1)
  if (number === null || !Number.isInteger(number) || number < 1 || number > max) {
    message.warning(`请输入 1 到 ${max} 之间的整数轮次`)
    return
  }

  const saved = section
    ? { ...current, ...Object.fromEntries(roundSectionFields[section].map(key => [key, draft[key]])) }
    : { ...draft }
  if (section === 'qa' || (!section && saved.qa)) {
    saved.qa = getRoundQa(draft).filter(item => item.question || item.answer)
    delete saved.questions
    delete saved.answers
  }
  const rounds = latest.rounds.filter(round => round.id !== draft.id)
  rounds.splice(number - 1, 0, { ...saved, updatedAt: new Date().toISOString() })
  interviewStore.updateInterview({ ...latest, rounds })
  activeRoundId.value = draft.id
  cancelRoundEdit()
}

function duplicateRound(roundId: string) {
  const rounds = props.interview?.rounds ?? []
  const index = rounds.findIndex(round => round.id === roundId)
  const round = rounds[index]
  if (!round) return
  const { id, createdAt, updatedAt } = createEmptyRound()
  activeRoundId.value = null
  editingRoundSection.value = null
  roundDraft.value = { ...round, id, createdAt, updatedAt }
  roundNumber.value = index + 2
}

function deleteRound(roundId: string) {
  const interview = props.interview
  const round = interview?.rounds.find(item => item.id === roundId)
  if (!interview || !round) return
  dialog.warning({
    title: '删除面试轮次',
    content: `确定删除「${round.roundType || '未命名轮次'}」吗？`,
    positiveText: '删除',
    negativeText: '取消',
    onPositiveClick: () => {
      interviewStore.removeRound(interview.id, round.id)
    },
  })
}

const roundStatusLabel = (s: RoundStatus) => ROUND_STATUS_LABEL[s]
const formatLabel = (f: InterviewFormat) => FORMAT_LABEL[f]

// 关联简历标题
const router = useRouter()
const resumeStore = useResumeStore()
const resumeId = computed(() => props.interview?.resumeId)
const resumeTitle = computed(() => {
  const rid = resumeId.value
  if (!rid) return ''
  const r = resumeStore.resumeList.find(r => r.id === rid)
  return r?.title || ''
})

function goEditResume() {
  const rid = resumeId.value
  if (!rid) return
  // ponytail: 跳转会离开面试详情页，按项目弹窗规范用离散 dialog 确认（操作按钮在左、取消在右）
  dialog.warning({
    title: '前往编辑简历',
    content: '将离开当前面试记录，前往该简历的编辑页面。是否继续？',
    positiveText: '前往编辑',
    negativeText: '取消',
    actionStyle: 'flex-direction: row-reverse; justify-content: center; gap: 12px !important;',
    onPositiveClick: () => {
      router.push(`/editor/${rid}`)
    },
  })
}

const formatDateTime = (iso: string): string => {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<style lang="scss" scoped>
$detail-body-color: color-mix(in srgb, #{$text-primary} 60%, #{$text-secondary});

.interview-detail {
  &__header {
    display: flex;
    align-items: center;
    gap: $spacing-md;
    // ponytail: sticky 吸顶——滚动容器为外层 .dashboard__content，top:0 贴其顶。
    // 背景与 .dashboard__content 同色（$bg-secondary），吸顶时与两侧 padding 区融为一体
    position: sticky;
    top: 0;
    margin-bottom: $spacing-xl;
    padding: $spacing-md 0;
    background: $bg-secondary;
    border-bottom: 1px solid var(--border-color);
    z-index: 10;
    flex-wrap: wrap;
  }

  &__back {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: $radius-lg;
    border: 1px solid $border-glass;
    background: $bg-glass;
    color: $text-primary;
    cursor: pointer;
    transition: all $transition-base;

    &:hover {
      background: $bg-glass-hover;
      border-color: $primary-color;
      color: $primary-color;
    }

    &:active {
      transform: scale(0.95);
    }
  }

  &__title {
    display: flex;
    align-items: center;
    gap: $spacing-sm;
    flex: 1;
    min-width: 0;
    flex-wrap: wrap;
  }

  &__company {
    font-size: $font-size-xl;
    font-weight: 700;
    color: $text-primary;
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    letter-spacing: 0.01em;
  }

  &__position {
    font-size: $font-size-md;
    color: $text-secondary;
  }

  &__status {
    padding: 2px $spacing-sm;
    border-radius: $radius-full;
    font-size: $font-size-xs;
    font-weight: 600;
    flex-shrink: 0;
  }

  &__actions {
    display: flex;
    gap: $spacing-sm;
    flex-shrink: 0;
  }

  &__empty {
    text-align: center;
    padding: $spacing-3xl 0;
  }
}

.detail-section {
  // ponytail: 卡片制——实心背景浮于面板背景 + 边框 + 圆角，遵循项目无阴影设计语言（_theme.scss 注释）
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: $radius-lg;
  padding: $spacing-lg $spacing-xl;
  margin-bottom: $spacing-xl;

  &:last-child {
    margin-bottom: 0;
  }

  &__actions {
    display: flex;
    gap: $spacing-xs;
    margin-left: auto;
    flex-shrink: 0;
  }

  &__edit {
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 1px solid $border-glass;
    border-radius: $radius-md;
    color: $primary-color;
    background: transparent;
    cursor: pointer;

    &:hover {
      background: $bg-glass-hover;
    }

    &--save {
      color: $success-color;
    }

    &--cancel {
      color: $error-color;
    }
  }

  &__title {
    display: flex;
    align-items: center;
    gap: $spacing-sm;
    font-size: $font-size-lg;
    font-weight: 700;
    color: $text-primary;
    margin: 0 0 $spacing-md;
    padding-bottom: $spacing-sm;
    border-bottom: 1px solid var(--border-color);
    letter-spacing: 0.02em;
  }

  &__count {
    padding: 1px $spacing-sm;
    background: $bg-glass;
    color: $text-secondary;
    border-radius: $radius-full;
    font-size: $font-size-xs;
    font-weight: 600;
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: $spacing-md $spacing-xl;
  }
}

.detail-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;

  &__label {
    font-size: $font-size-xs;
    font-weight: 600;
    color: $text-secondary;
    letter-spacing: 0.03em;
  }

  &__value {
    font-size: $font-size-md;
    font-weight: 600;
    color: $detail-body-color;
    word-break: break-word;
    line-height: 1.5;

    // ponytail: 空值占位——灰斜体 + 半透明，更"虚"不抢眼
    &.is-empty {
      color: $text-light;
      font-weight: 400;
      font-style: italic;
      opacity: 0.5;
    }

    // POI 搜索定位标记（值后面的绿色小标）
    .poi-tag {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      margin-left: 6px;
      padding: 0 6px;
      border-radius: 8px;
      font-size: $font-size-xs;
      font-weight: 500;
      color: #67c23a;
      background: rgba(103, 194, 58, 0.12);
      vertical-align: middle;
    }
  }

  &__link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: $font-size-md;
    font-weight: 500;
    color: $primary-color;
    max-width: 100%;
    text-decoration: none;
    transition: opacity $transition-base;

    &:hover {
      opacity: 0.8;
      text-decoration: underline;
    }

    &-text {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    > svg {
      flex-shrink: 0;
    }
  }

  &__resume {
    display: flex;
    align-items: center;
    gap: $spacing-sm;
    flex-wrap: wrap;
  }

  &__resume-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  &__resume-btn {
    display: inline-flex;
    align-items: center;
    gap: $spacing-xs;
    flex-shrink: 0;
    padding: 2px $spacing-sm;
    border-radius: $radius-md;
    font-size: $font-size-xs;
    font-weight: 600;
    color: $primary-color;
    background: rgba($primary-color, 0.12);
    border: 1px solid rgba($primary-color, 0.3);
    cursor: pointer;
    transition: all $transition-base;
    font-family: $font-family;

    &:hover {
      background: rgba($primary-color, 0.2);
    }

    &:active {
      transform: scale(0.95);
    }
  }
}

.detail-position__section + .detail-position__section {
  margin-top: $spacing-lg;
  padding-top: $spacing-lg;
  border-top: 1px solid var(--border-bold);
}

.detail-position__title {
  margin: 0 0 $spacing-sm;
  font-size: $font-size-md;
  font-weight: 700;
  color: $text-primary;
}

.detail-jd {
  font-size: $font-size-md;
  font-weight: 500;
  color: $detail-body-color;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  // ponytail: 卡片内嵌块——去掉背景避免卡片套卡片，用左侧色条强调
  border-left: 3px solid var(--border-bold);
  border-radius: 0 $radius-sm $radius-sm 0;
  padding: $spacing-xs $spacing-lg;

  &.is-empty {
    color: $text-light;
    font-style: italic;
    opacity: 0.5;
  }
}

.detail-jd-images {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: $spacing-sm;

  &__thumb {
    cursor: zoom-in;
    border-radius: $radius-sm;
    overflow: hidden;
  }
}

.detail-empty {
  font-size: $font-size-sm;
  color: $text-light;
  padding: $spacing-lg 0;
}

.round-board {
  display: grid;
  grid-template-columns: repeat(4, minmax(200px, 1fr));
  grid-template-rows: minmax(0, 1fr);
  gap: $spacing-md;
  min-height: 36rem;
  max-height: 38rem;
  overflow-x: auto;
  overflow-y: hidden;
  @include scrollbar;
}

.round-board__column {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border: 1px solid $border-glass;
  border-radius: $radius-lg;
  background: var(--bg-secondary);
}

.round-board__column-title {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: $spacing-sm;
  padding: $spacing-md $spacing-md 0;
  margin: 0;
  font-size: $font-size-md;
}

.round-board__cards {
  flex: 1;
  min-height: 120px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
  padding: $spacing-sm;
  @include scrollbar;
}

.round-board__card {
  --round-action-size: 30px;
  position: relative;
  flex-shrink: 0;
  min-width: 0;
  border: 1px solid var(--border-color);
  border-radius: $radius-lg;
  background: var(--bg-primary);
  touch-action: pan-y;

  &:hover { border-color: $primary-color; }
  &--ghost { opacity: 0.45; }
}

.round-board__card-open {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: $spacing-sm;
  padding: $spacing-md;
  padding-bottom: calc(var(--round-action-size) + #{$spacing-md});
  border: 0;
  border-radius: inherit;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: grab;
}

.round-board__join {
  position: absolute;
  left: $spacing-md;
  bottom: $spacing-sm;
  display: inline-flex;
  align-items: center;
  gap: $spacing-xs;
  height: var(--round-action-size);
  padding: 0 $spacing-xs;
  border: 1px solid currentColor;
  border-radius: $radius-sm;
  color: $primary-color;
  font-size: $font-size-xs;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;

  &:hover { background: $bg-glass-hover; }
}

.round-board__actions {
  position: absolute;
  right: $spacing-sm;
  bottom: $spacing-sm;
  display: flex;
  gap: $spacing-xs;

  @media (hover: hover) {
    opacity: 0;
    pointer-events: none;
    transform: translateY(4px);
    transition: opacity 0.2s ease, transform 0.2s ease;

    .round-board__card:hover &,
    .round-board__card:has(:focus-visible) & {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0);
    }
  }
}

.round-board__action {
  display: grid;
  place-items: center;
  width: var(--round-action-size);
  height: var(--round-action-size);
  padding: 0;
  border: none;
  border-radius: $radius-sm;
  color: #fff;
  cursor: pointer;

  &--copy {
    background: rgba($primary-color, 0.8);
    &:hover { background: $primary-light; }
  }

  &--delete {
    background: rgba($error-color, 0.8);
    &:hover { background: $error-color; }
  }
}

.round-board__summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: $spacing-xs;
  font-size: $font-size-sm;
  color: $text-secondary;
}

.round-detail__header,
.round-detail__actions {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

.round-detail__actions {
  margin-left: auto;
}

.round-detail__sections {
  --round-detail-border: color-mix(in srgb, var(--text-primary) 24%, transparent);
  --round-detail-qa-bg: color-mix(in srgb, var(--text-primary) 4%, var(--bg-primary));
}

.round-detail__section {
  border-color: var(--round-detail-border);
  padding: $spacing-md;
  margin-bottom: $spacing-md;

  .detail-section__title,
  .detail-section__edit {
    border-color: var(--round-detail-border);
  }
}

.round-detail__fields {
  display: grid;
  gap: $spacing-md;
}

.round-detail__status {
  white-space: nowrap;
}

.round-board__card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $spacing-sm;
  flex-wrap: wrap;
}

.round-board__round-type {
  font-size: $font-size-md;
  font-weight: 700;
  color: $text-primary;
  overflow-wrap: anywhere;
}

.round-board__round-status {
  padding: 1px $spacing-sm;
  border-radius: $radius-full;
  font-size: $font-size-xs;
  font-weight: 600;

  @include interview-round-status-colors;
}

.round-detail__basic {
  container-type: inline-size;
}

.round-detail__card-grid {
  display: grid;
  grid-template-columns: minmax(max-content, 1.5fr) repeat(3, minmax(0, 1fr));
  gap: $spacing-sm $spacing-lg;

  @container (max-width: 480px) {
    grid-template-columns: minmax(max-content, 1.5fr) minmax(0, 1fr);
  }

  .detail-field__label {
    font-weight: 700;
    color: $detail-body-color;
  }

  .detail-field__value:not(.is-empty) {
    font-weight: 500;
    color: color-mix(in srgb, #{$text-primary} 35%, #{$text-secondary});
  }
}

.round-detail__scheduled-at {
  white-space: nowrap;
}

.round-detail__text-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.round-detail__qa-list {
  gap: $spacing-lg;
}

.round-detail__qa {
  display: grid;
  gap: $spacing-sm;
  padding: $spacing-md;
  border: 1px solid var(--round-detail-border);
  border-radius: $radius-md;
  background: var(--round-detail-qa-bg);
}

.round-detail__text-label {
  font-size: $font-size-md;
  font-weight: 700;
  color: $text-primary;
}

.round-detail__text-content {
  font-size: $font-size-md;
  font-weight: 400;
  color: $text-secondary;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
  margin: 0;

  &.is-empty {
    color: $text-light;
    font-style: italic;
    opacity: 0.5;
  }
}

.empty__icon {
  margin-bottom: $spacing-md;
  color: $text-light;
  opacity: 0.5;
}

.empty__text {
  font-size: $font-size-md;
  color: $text-light;
  margin: 0 0 $spacing-lg;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: $spacing-xs;
  padding: $spacing-xs $spacing-md;
  border-radius: $radius-lg;
  font-size: $font-size-sm;
  font-weight: 600;
  cursor: pointer;
  transition: all $transition-base;
  border: none;
  font-family: $font-family;

  &--secondary {
    background: $bg-glass;
    color: $text-primary;
    border: 1px solid $border-glass;

    &:hover {
      background: $bg-glass-hover;
      border-color: $primary-color;
    }
  }

  &--danger {
    background: rgba($error-color, 0.12);
    color: $error-color;
    border: 1px solid rgba($error-color, 0.3);

    &:hover {
      background: rgba($error-color, 0.2);
    }
  }

  &:active { transform: scale(0.97); }
}

// 响应式：仅 tablet，无 mobile
@include tablet {
  .detail-section__grid {
    grid-template-columns: 1fr;
  }
}
</style>
