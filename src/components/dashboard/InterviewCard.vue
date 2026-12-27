<template>
  <div
    class="interview-card"
    :class="{ 'interview-card--selected': selected, 'interview-card--selectable': selectable }"
    @click="selectable ? $emit('toggle-select') : $emit('view')"
  >
    <!-- 多选 checkbox -->
    <div v-if="selectable" class="interview-card__checkbox" @click.stop="$emit('toggle-select')">
      <Icon
        :icon="selected ? 'mdi:checkbox-marked-circle' : 'mdi:checkbox-blank-circle-outline'"
        :width="22"
        :class="{ 'interview-card__checkbox-icon--checked': selected }"
      />
    </div>

    <div class="interview-card__body">
      <!-- 公司 + 岗位 -->
      <div class="interview-card__head">
        <div class="interview-card__title-row">
          <h4 class="interview-card__company">{{ interview.company || '未填写公司' }}</h4>
          <span class="interview-card__status" :style="{ background: statusStyle.bg, color: statusStyle.color }">
            {{ statusLabel }}
          </span>
        </div>
        <p class="interview-card__position">
          <span class="interview-card__position-name">{{ interview.position || '未填写岗位' }}</span>
          <span v-if="interview.careerChoiceRecommended" class="interview-card__recommend" title="AI 择业推荐">
            <Icon icon="mdi:star-shooting" :width="13" />
            AI 推荐
          </span>
        </p>
      </div>

      <!-- 轮次摘要 -->
      <div class="interview-card__rounds">
        <Icon icon="mdi:format-list-numbered" :width="14" />
        <span v-if="!currentRound">尚未安排轮次</span>
        <div v-else class="interview-card__round-details">
          <span>第 {{ interview.rounds.length }} 轮 · {{ currentRound.roundType || '面试' }}</span>
          <time v-if="currentScheduledText" :datetime="currentRound.scheduledAt ?? undefined">{{ currentScheduledText }}</time>
          <span v-else>时间待定</span>
          <span
            class="interview-card__round-status"
            :class="`interview-card__round-status--${currentRound.status}`"
          >
            {{ roundStatusLabels[currentRound.status] }}
          </span>
        </div>
      </div>

      <div
        v-if="nextRound"
        class="interview-card__countdown"
        :class="`interview-card__countdown--${urgencyLevel}`"
      >
        <div class="interview-card__countdown-value" role="timer" aria-label="当前轮次倒计时">
          <Icon icon="mdi:timer-sand" :width="14" />
          <span>{{ countdownText }}</span>
        </div>
        <a
          v-if="joinHref"
          class="interview-card__join-btn"
          :href="joinHref"
          target="_blank"
          rel="noopener noreferrer"
          @click.stop
        >
          <Icon icon="mdi:video-outline" :width="14" />
          <span>进入面试</span>
        </a>
      </div>

      <!-- 关联简历 -->
      <div v-if="resumeTitle" class="interview-card__resume">
        <Icon icon="mdi:file-document-outline" :width="14" />
        <span>{{ resumeTitle }}</span>
      </div>

      <div class="interview-card__footer">
        <span class="interview-card__time">
          <Icon icon="mdi:clock-outline" :width="12" />
          <span>{{ relativeTime(interview.updatedAt) }} · 共 {{ interview.rounds.length }} 轮</span>
        </span>
        <!-- 多选模式下隐藏操作按钮 -->
        <div v-if="!selectable" class="interview-card__actions">
          <button class="interview-card__btn interview-card__btn--ai" title="AI 助手" @click.stop="$emit('ai')">
            <Icon icon="mdi:robot-outline" :width="16" />
          </button>
          <button class="interview-card__btn interview-card__btn--copy" title="复制" @click.stop="$emit('copy')">
            <Icon icon="mdi:content-copy" :width="16" />
          </button>
          <button class="interview-card__btn interview-card__btn--archive" title="归档" @click.stop="$emit('archive')">
            <Icon icon="mdi:archive-outline" :width="16" />
          </button>
          <button class="interview-card__btn interview-card__btn--delete" title="删除" @click.stop="$emit('delete')">
            <Icon icon="mdi:trash-can-outline" :width="16" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Interview, InterviewStatus, RoundStatus } from '@/types/interview'
import { INTERVIEW_STATUS_LABEL } from '@/types/interview'
import { useResumeStore } from '@/stores/resumeStore'
import { useNextRoundCountdown } from '@/composables/useNextRoundCountdown'
import { formatInterviewDate } from '@/utils/timestamp'
import { Icon } from '@iconify/vue'

const props = defineProps<{
  interview: Interview
  selectable?: boolean
  selected?: boolean
}>()

defineEmits<{
  view: []
  copy: []
  delete: []
  ai: []
  archive: []
  'toggle-select': []
}>()

const STATUS_STYLE: Record<InterviewStatus, { bg: string; color: string }> = {
  drafting: { bg: 'rgba(52, 152, 219, 0.15)', color: '#3498db' },
  interviewing: { bg: 'rgba(243, 156, 18, 0.15)', color: '#f39c12' },
  offer: { bg: 'rgba(39, 174, 96, 0.15)', color: '#27ae60' },
  closed: { bg: 'rgba(120, 120, 120, 0.15)', color: '#999' },
}

const statusLabel = computed(() => INTERVIEW_STATUS_LABEL[props.interview.status])
const statusStyle = computed(() => STATUS_STYLE[props.interview.status])

const roundStatusLabels: Record<RoundStatus, string> = {
  pending: '待面',
  done: '已面',
  passed: '通过',
  failed: '未通过',
}
const currentRound = computed(() => props.interview.rounds.at(-1))
const currentScheduledText = computed(() => formatInterviewDate(currentRound.value?.scheduledAt, true))

// 关联简历标题
const resumeStore = useResumeStore()
const resumeTitle = computed(() => {
  if (!props.interview.resumeId) return ''
  const r = resumeStore.resumeList.find(r => r.id === props.interview.resumeId)
  return r?.title || ''
})

/** 相对时间：刚刚 / N分钟前 / N小时前 / N天前（仿 ConsultDrawer） */
const relativeTime = (iso: string): string => {
  const ts = new Date(iso).getTime()
  if (isNaN(ts)) return ''
  const diff = Date.now() - ts
  if (diff < 60_000) return '刚刚'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}小时前`
  return `${Math.floor(diff / 86_400_000)}天前`
}

const { nextRound, countdownText, urgencyLevel } = useNextRoundCountdown(() => props.interview, 'card')

const joinHref = computed(() => {
  const link = nextRound.value?.meetingLink?.trim()
  if (!link) return ''
  if (/^https?:\/\//i.test(link)) return link
  return `https://${link.replace(/^\/\//, '')}`
})
</script>

<style lang="scss" scoped>
.interview-card {
  position: relative;
  border-radius: $radius-lg;
  border: 1px solid var(--border-color);
  background: var(--bg-primary);
  cursor: pointer;
  transition: border-color 0.15s ease;
  overflow: hidden;
  display: flex;
  flex-direction: column;

  &:hover {
    border-color: $primary-color;
  }

  &--selectable {
    &:hover {
      border-color: $primary-color;
    }
  }

  &--selected {
    border-color: $primary-color;
    box-shadow: 0 0 0 1px $primary-color;
  }

  &__checkbox {
    position: absolute;
    top: $spacing-sm;
    left: $spacing-sm;
    z-index: 2;
    cursor: pointer;
    display: flex;
    align-items: center;
    color: $text-light;

    &-icon--checked {
      color: $primary-color;
    }
  }

  &__status {
    flex-shrink: 0;
    padding: 2px $spacing-sm;
    border-radius: $radius-full;
    font-size: $font-size-xs;
    font-weight: 600;
    white-space: nowrap;
  }

  &__body {
    padding: $spacing-lg;
    display: flex;
    flex-direction: column;
    gap: $spacing-sm;
    flex: 1;
  }

  &__head {
    margin-bottom: $spacing-xs;
  }

  &__title-row {
    display: flex;
    align-items: center;
    gap: $spacing-sm;
  }

  &__recommend {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-size: $font-size-xs;
    font-weight: 600;
    line-height: 1;
    padding: 3px 6px;
    border-radius: $radius-full;
    color: $secondary-color;
    background: rgba($secondary-color, 0.12);
  }

  &__company {
    flex: 1;
    min-width: 0;
    font-size: $font-size-lg;
    font-weight: 600;
    color: $text-primary;
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    .interview-card--selectable & {
      padding-left: 28px; // 给左上 checkbox 留位
    }
  }

  &__position {
    display: flex;
    align-items: center;
    gap: $spacing-xs;
    font-size: $font-size-sm;
    color: $text-secondary;
    margin: 2px 0 0;
    white-space: nowrap;
  }

  &__position-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__rounds,
  &__resume {
    display: flex;
    align-items: center;
    gap: $spacing-xs;
    font-size: $font-size-xs;
    color: $text-secondary;
  }

  &__rounds {
    align-items: baseline;

    > svg {
      flex-shrink: 0;
      align-self: flex-start;
      margin-top: 2px;
    }
  }

  &__round-details {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px $spacing-sm;

    time {
      white-space: nowrap;
    }
  }

  &__round-status {
    padding: 0 $spacing-xs;
    border-radius: $radius-sm;
    font-weight: 600;
    white-space: nowrap;

    @include interview-round-status-colors;
  }

  &__countdown {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: $spacing-xs;
    padding: $spacing-xs $spacing-sm;
    border: 1px solid transparent;
    border-radius: $radius-md;

    @include interview-countdown-states;
  }

  &__countdown-value {
    display: flex;
    align-items: center;
    gap: $spacing-xs;
    font-size: $font-size-lg;
    font-weight: 700;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  &__join-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px $spacing-sm;
    border-radius: $radius-sm;
    border: 1px solid currentColor;
    color: inherit;
    font-size: $font-size-xs;
    font-weight: 600;
    white-space: nowrap;
    text-decoration: none;
    cursor: pointer;
    transition: opacity 0.15s ease;

    &:hover {
      opacity: 0.7;
    }
  }

  &__footer {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: "footer";
    align-items: center;
    margin-top: auto;
    padding-top: $spacing-sm;
  }

  &__time {
    grid-area: footer;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    white-space: nowrap;
    font-size: $font-size-xs;
    color: $text-light;
  }

  &__actions {
    grid-area: footer;
    justify-self: end;
    display: flex;
    gap: $spacing-xs;
    background: var(--bg-primary);
    border-radius: $radius-sm;

    @media (hover: hover) {
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s ease;

      .interview-card:hover &,
      .interview-card:focus-within & {
        opacity: 1;
        pointer-events: auto;
      }
    }
  }

  &__btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: $radius-sm;
    border: none;
    cursor: pointer;
    transition: background 0.15s ease, transform 0.15s ease;

    &--ai {
      background: rgba($secondary-color, 0.8);
      color: #fff;

      &:hover { background: rgba($secondary-light, 1); }
      &:active { transform: scale(0.95); }
    }

    &--copy {
      background: rgba($primary-color, 0.8);
      color: #fff;

      &:hover { background: rgba($primary-light, 1); }
      &:active { transform: scale(0.95); }
    }

    &--archive {
      background: rgba($secondary-color, 0.8);
      color: #fff;

      &:hover { background: rgba($secondary-light, 1); }
      &:active { transform: scale(0.95); }
    }

    &--delete {
      background: rgba($error-color, 0.8);
      color: #fff;

      &:hover { background: rgba($error-color, 1); }
      &:active { transform: scale(0.95); }
    }
  }
}

// 响应式：仅 tablet 断点，无 mobile
@include tablet {
  .interview-card {
    &__body {
      padding: $spacing-md;
    }

    &__company {
      font-size: $font-size-md;
    }
  }
}
</style>
