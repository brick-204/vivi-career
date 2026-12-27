<template>
  <div class="round-editor" :class="{ 'round-editor--qa': section === 'qa' }">
    <div v-if="section === 'basic'" class="round-editor__grid">
      <div class="round-editor__field round-editor__field--full">
        <label>轮次</label>
        <div class="round-editor__round-row">
          <NInputNumber
            :value="roundNumber"
            :min="1"
            :max="maxRoundNumber"
            :validator="Number.isInteger"
            :show-button="false"
            :input-props="{ 'aria-label': '轮次顺序' }"
            size="small"
            @update:value="emit('update:roundNumber', $event)"
          >
            <template #prefix>第</template>
            <template #suffix>轮</template>
          </NInputNumber>
          <n-select
            :value="round.roundType || null"
            :options="roundTypeOptions"
            :input-props="{ 'aria-label': '轮次类型' }"
            filterable
            tag
            size="small"
            placeholder="选择预设或输入自定义名称"
            @update:value="(v: string | null) => onFieldUpdate('roundType', v ?? '')"
          />
        </div>
      </div>

      <div class="round-editor__field">
        <label>面试时间</label>
        <div class="round-editor__time-row">
          <n-date-picker
            :value="scheduledAtTs"
            type="datetime"
            size="small"
            clearable
            format="yyyy-MM-dd HH:mm"
            :default-time="'00:00:00'"
            :time-picker-props="{ format: 'HH:mm' }"
            @update:value="onScheduledAtUpdate"
          />
          <n-button
            quaternary
            size="small"
            class="round-editor__sharp"
            :disabled="!scheduledAtTs"
            title="整点：分秒置 00"
            @click="onSharpClick"
          >
            整点
          </n-button>
        </div>
      </div>

      <div class="round-editor__field">
        <label>状态</label>
        <n-select
          :value="round.status"
          :options="roundStatusOptions"
          size="small"
          @update:value="(v: string | null) => onFieldUpdate('status', v as RoundStatus)"
        />
      </div>

      <div class="round-editor__field">
        <label>形式</label>
        <n-select
          :value="round.format"
          :options="formatOptions"
          size="small"
          clearable
          @update:value="(v: string | null) => onFieldUpdate('format', v as InterviewFormat | null)"
        />
      </div>

      <div class="round-editor__field">
        <label>面试官</label>
        <n-input
          :value="round.interviewer"
          size="small"
          placeholder="姓名 / 职务"
          @update:value="onFieldUpdate('interviewer', $event)"
        />
      </div>

      <div class="round-editor__field round-editor__field--full">
        <label>面试链接</label>
        <n-input
          :value="round.meetingLink"
          size="small"
          placeholder="粘贴完整会议链接，如 https://meeting.tencent.com/..."
          @update:value="onFieldUpdate('meetingLink', $event)"
        />
      </div>
    </div>

    <template v-else-if="section === 'qa'">
      <div v-for="(item, index) in qaItems" :key="item.id" class="round-editor__qa">
        <div class="round-editor__field">
          <div class="round-editor__qa-heading">
            <label :for="`round-question-${item.id}`">问题-{{ index + 1 }}</label>
            <n-button
              v-if="qaItems.length > 1 || item.question || item.answer"
              size="tiny"
              quaternary
              title="删除问答"
              :aria-label="`删除第 ${index + 1} 组问答`"
              @click="removeQa(item.id)"
            >
              <Icon icon="mdi:trash-can-outline" :width="16" aria-hidden="true" />
            </n-button>
          </div>
          <n-input
            :value="item.question"
            :input-props="{ id: `round-question-${item.id}` }"
            type="textarea"
            :autosize="{ minRows: 1, maxRows: 6 }"
            placeholder="记录面试官提问"
            @update:value="updateQa(item.id, 'question', $event)"
          />
        </div>
        <div class="round-editor__field">
          <label :for="`round-answer-${item.id}`">回答-{{ index + 1 }}</label>
          <n-input
            :value="item.answer"
            :input-props="{ id: `round-answer-${item.id}` }"
            type="textarea"
            :autosize="{ minRows: 2, maxRows: 6 }"
            placeholder="记录自己的回答"
            @update:value="updateQa(item.id, 'answer', $event)"
          />
        </div>
      </div>
      <n-button size="small" dashed @click="addQa">
        添加问题
      </n-button>
    </template>
    <n-input
      v-else
      :value="round.notes"
      type="textarea"
      :autosize="{ minRows: 1, maxRows: 4 }"
      :input-props="{ 'aria-label': '备注' }"
      placeholder="其他备注"
      @update:value="onFieldUpdate('notes', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { NSelect, NDatePicker, NInput, NInputNumber, NButton } from 'naive-ui'
import type { InterviewRound, InterviewRoundQa, InterviewRoundSection, RoundStatus, InterviewFormat } from '@/types/interview'
import { getRoundQa } from '@/types/interview'
import { generateId } from '@/types/resume'

const props = defineProps<{
  round: InterviewRound
  section: InterviewRoundSection
  roundNumber: number | null
  maxRoundNumber: number
}>()

const emit = defineEmits<{
  'update:round': [round: InterviewRound]
  'update:roundNumber': [roundNumber: number | null]
}>()

const roundTypeOptions = [
  { label: '技术面', value: '技术面' },
  { label: 'HR面', value: 'HR面' },
  { label: '主管面', value: '主管面' },
  { label: '终面', value: '终面' },
]

const roundStatusOptions: { label: string; value: RoundStatus }[] = [
  { label: '待面', value: 'pending' },
  { label: '已面', value: 'done' },
  { label: '通过', value: 'passed' },
  { label: '未通过', value: 'failed' },
]

const formatOptions: { label: string; value: InterviewFormat }[] = [
  { label: '现场', value: 'onsite' },
  { label: '视频', value: 'video' },
  { label: '电话', value: 'phone' },
]

// n-date-picker datetime 值为 number(timestamp) 或 null；存储为 ISO 字符串或 null
const scheduledAtTs = computed(() => {
  return props.round.scheduledAt ? new Date(props.round.scheduledAt).getTime() : null
})

function onFieldUpdate<K extends keyof InterviewRound>(key: K, value: InterviewRound[K]) {
  emit('update:round', { ...props.round, [key]: value })
}

const qaItems = computed(() => {
  const items = getRoundQa(props.round)
  return items.length ? items : [{ id: props.round.id, question: '', answer: '' }]
})

function updateQa(id: string, field: 'question' | 'answer', value: string) {
  onFieldUpdate('qa', qaItems.value.map(item => item.id === id ? { ...item, [field]: value } : item))
}

function addQa() {
  const item: InterviewRoundQa = { id: generateId(), question: '', answer: '' }
  onFieldUpdate('qa', [...qaItems.value, item])
}

function removeQa(id: string) {
  onFieldUpdate('qa', qaItems.value.filter(item => item.id !== id))
}

// ponytail: 时间统一不存秒——picker 关了秒选择（format HH:mm），存值也清秒，避免显示层带 :00 末尾
function onScheduledAtUpdate(ts: number | null) {
  if (ts === null) {
    onFieldUpdate('scheduledAt', null)
    return
  }
  const d = new Date(ts)
  d.setSeconds(0, 0)
  onFieldUpdate('scheduledAt', d.toISOString())
}

/** 整点按钮：保留年月日时，分秒置 0（如 14:23:45 → 14:00:00） */
function onSharpClick() {
  const ts = scheduledAtTs.value
  if (ts === null) return
  const d = new Date(ts)
  d.setMinutes(0, 0, 0)
  onFieldUpdate('scheduledAt', d.toISOString())
}
</script>

<style lang="scss" scoped>
.round-editor {
  display: flex;
  flex-direction: column;
  gap: $spacing-md;

  &--qa {
    gap: $spacing-lg;
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: $spacing-md;

    @include tablet {
      grid-template-columns: 1fr;
    }
  }

  &__field {
    display: flex;
    flex-direction: column;
    gap: 8px;

    &--full {
      grid-column: 1 / -1;
    }

    label {
      font-size: 13px;
      font-weight: 600;
      color: $text-secondary;
    }
  }

  &__round-row {
    display: grid;
    grid-template-columns: 7rem minmax(0, 1fr);
    gap: $spacing-sm;
  }

  &__qa {
    display: grid;
    gap: $spacing-sm;
    padding: $spacing-md;
    border: 1px solid var(--round-detail-border, var(--border-color));
    border-radius: $radius-md;
    background: var(--round-detail-qa-bg, var(--bg-primary));
  }

  &__qa-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  // 时间选择 + 整点按钮同行
  &__time-row {
    display: flex;
    align-items: center;
    gap: $spacing-xs;
  }

  &__sharp {
    flex-shrink: 0;
    color: $text-light;
    font-size: $font-size-xs;

    &:not(:disabled):hover {
      color: $primary-color;
    }
  }

}

// ponytail: 同 InterviewEditForm——Outfit weight 400 发虚，输入框正文提到 600（方案 C：更实）
:deep(.n-input .n-input__input-el),
:deep(.n-input .n-input__textarea-el) {
  font-weight: 600;
}

.round-editor__qa :deep(.n-input .n-input__textarea-el) {
  font-weight: 500;
  color: color-mix(in srgb, #{$text-primary} 60%, #{$text-secondary});
}
</style>
