<template>
  <div class="overview-panel">
    <div class="overview-panel__header">
      <p>{{ todayLabel }}</p>
      <RouterLink class="overview-panel__create" :to="{ name: 'dashboard', query: { tab: 'templates' } }">
        <Icon icon="mdi:plus" :width="18" aria-hidden="true" />
        新建简历
      </RouterLink>
    </div>

    <div class="overview-panel__stats">
      <RouterLink
        v-for="stat in stats"
        :key="stat.tab"
        class="overview-panel__stat"
        :to="{ name: 'dashboard', query: { tab: stat.tab } }"
      >
        <span class="overview-panel__stat-label">
          <Icon :icon="stat.icon" :width="18" aria-hidden="true" />
          {{ stat.label }}
        </span>
        <span class="overview-panel__stat-value">{{ stat.value }} <small>{{ stat.unit }}</small></span>
      </RouterLink>
    </div>

    <div class="overview-panel__grid">
      <section class="overview-panel__card" aria-labelledby="overview-interviews">
        <div class="overview-panel__card-header">
          <h3 id="overview-interviews">近期面试</h3>
          <RouterLink class="overview-panel__link" :to="{ name: 'dashboard', query: { tab: 'interviews' } }">
            我的面试 <Icon icon="mdi:chevron-right" :width="16" aria-hidden="true" />
          </RouterLink>
        </div>
        <ul v-if="upcomingRounds.length" class="overview-panel__list">
          <li v-for="{ interview, round, scheduledAt } in upcomingRounds.slice(0, 3)" :key="round.id" class="overview-panel__row">
            <Icon icon="mdi:calendar-clock" class="overview-panel__row-icon" :width="20" aria-hidden="true" />
            <div class="overview-panel__row-text">
              <strong>{{ interview.company || '未填写公司' }}<template v-if="interview.position"> · {{ interview.position }}</template></strong>
              <span>{{ round.roundType || '待面试' }} · <time :datetime="scheduledAt">{{ formatInterviewDate(scheduledAt, true) }}</time></span>
            </div>
          </li>
        </ul>
        <p v-else class="overview-panel__empty">暂无已排期的面试</p>
      </section>

      <section class="overview-panel__card" aria-labelledby="overview-tasks">
        <div class="overview-panel__card-header">
          <h3 id="overview-tasks">待办事项</h3>
          <RouterLink class="overview-panel__link" :to="{ name: 'dashboard', query: { tab: 'journal' } }">
            求职手账 <Icon icon="mdi:chevron-right" :width="16" aria-hidden="true" />
          </RouterLink>
        </div>
        <ul v-if="pendingTasks.length" class="overview-panel__list">
          <li v-for="task in pendingTasks.slice(0, 3)" :key="task.id" class="overview-panel__row">
            <Icon icon="mdi:checkbox-blank-outline" class="overview-panel__row-icon" :width="20" aria-hidden="true" />
            <div class="overview-panel__row-text">
              <strong>{{ task.label }}</strong>
              <span>{{ task.noteTitle }}</span>
            </div>
          </li>
        </ul>
        <p v-else class="overview-panel__empty">暂无未完成的手账待办</p>
      </section>

      <section class="overview-panel__card" aria-labelledby="overview-resumes">
        <div class="overview-panel__card-header">
          <h3 id="overview-resumes">最近编辑的简历</h3>
          <RouterLink class="overview-panel__link" :to="{ name: 'dashboard', query: { tab: 'resumes' } }">
            全部简历 <Icon icon="mdi:chevron-right" :width="16" aria-hidden="true" />
          </RouterLink>
        </div>
        <ul v-if="recentResumes.length" class="overview-panel__list">
          <li v-for="resume in recentResumes" :key="resume.id">
            <RouterLink class="overview-panel__row overview-panel__row--link" :to="{ name: 'editor', params: { id: resume.id } }">
              <Icon icon="mdi:file-document-outline" class="overview-panel__row-icon" :width="20" aria-hidden="true" />
              <div class="overview-panel__row-text">
                <strong>{{ resume.title || '未命名简历' }}</strong>
                <span v-if="resume.updatedLabel">更新于 {{ resume.updatedLabel }}</span>
              </div>
              <Icon class="overview-panel__arrow" icon="mdi:chevron-right" :width="16" aria-hidden="true" />
            </RouterLink>
          </li>
        </ul>
        <p v-else class="overview-panel__empty">暂无简历，可从模版市场开始创建</p>
      </section>

      <section class="overview-panel__card" aria-labelledby="overview-progress">
        <div class="overview-panel__card-header">
          <h3 id="overview-progress">面试进度</h3>
          <RouterLink class="overview-panel__link" :to="{ name: 'dashboard', query: { tab: 'interviews' } }">
            查看进度 <Icon icon="mdi:chevron-right" :width="16" aria-hidden="true" />
          </RouterLink>
        </div>
        <dl class="overview-panel__progress">
          <div v-for="stage in progress" :key="stage.label">
            <dt>{{ stage.label }}</dt>
            <dd>{{ stage.count }}</dd>
          </div>
        </dl>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { useInterviewStore } from '@/stores/interviewStore'
import { useJournalStore } from '@/stores/journalStore'
import { useResumeStore } from '@/stores/resumeStore'
import { formatInterviewDate } from '@/utils/timestamp'

const interviewStore = useInterviewStore()
const journalStore = useJournalStore()
const resumeStore = useResumeStore()

const now = ref(Date.now())
const todayFormatter = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })
const todayLabel = computed(() => todayFormatter.format(now.value))
let clock: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  clock = setInterval(() => { now.value = Date.now() }, 30_000)
})
onUnmounted(() => clearInterval(clock))

const upcomingRounds = computed(() => interviewStore.ongoingInterviews
  .flatMap(interview => interview.rounds.flatMap(round => {
    if (round.status !== 'pending' || !round.scheduledAt) return []
    const timestamp = Date.parse(round.scheduledAt)
    return timestamp > now.value ? [{ interview, round, scheduledAt: round.scheduledAt, timestamp }] : []
  }))
  .sort((a, b) => a.timestamp - b.timestamp))

const pendingTasks = computed(() => {
  const notes = journalStore.entries
    .filter(entry => entry.type === 'note' && entry.content.includes('data-checked'))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  if (!notes.length) return []

  // 模板内容保持惰性，只取纯文本，不将原笔记 HTML 挂载到页面。
  const template = document.createElement('template')
  return notes.flatMap(note => {
    template.innerHTML = note.content
    const uncheckedItems = template.content.querySelectorAll('ul[data-type="taskList"] > li[data-checked="false"]')
    return Array.from(uncheckedItems).flatMap((item, index) => {
      const label = (item.querySelector(':scope > div > p, :scope > p') ?? item).textContent?.trim()
      return label ? [{ id: `${note.id}-${index}`, label, noteTitle: note.title || '无标题笔记' }] : []
    })
  })
})

const recentResumes = computed(() => [...resumeStore.resumeList]
  .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  .slice(0, 3)
  .map(({ id, title, updatedAt }) => ({ id, title, updatedLabel: formatInterviewDate(updatedAt, true) })))

const stats = computed(() => [
  { tab: 'interviews', label: '已排面试', value: upcomingRounds.value.length, unit: '场', icon: 'mdi:calendar-clock' },
  { tab: 'journal', label: '待办事项', value: pendingTasks.value.length, unit: '项', icon: 'mdi:clipboard-check-outline' },
  { tab: 'resumes', label: '我的简历', value: resumeStore.resumeCount, unit: '份', icon: 'mdi:file-document-outline' },
])

const progress = computed(() => [
  { label: '准备中', count: interviewStore.upcomingInterviews.length },
  { label: '面试中', count: interviewStore.ongoingInterviews.length },
  { label: 'Offer', count: interviewStore.offerInterviews.length },
  { label: '已结束', count: interviewStore.endedInterviews.length },
])
</script>

<style lang="scss" scoped>
.overview-panel {
  &__header,
  &__card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: $spacing-sm;

    h3,
    p {
      margin: 0;
    }
  }

  &__header {
    margin-bottom: $spacing-lg;

    p {
      color: $text-secondary;
      font-size: $font-size-sm;
    }
  }

  &__create,
  &__link {
    display: inline-flex;
    align-items: center;
    gap: $spacing-xs;
    font-size: $font-size-sm;
    text-decoration: none;
    white-space: nowrap;
  }

  &__create {
    padding: $spacing-sm $spacing-md;
    border-radius: $radius-md;
    background: $primary-color;
    color: $text-white;
    font-weight: $font-weight-semibold;

    &:hover {
      background: $primary-light;
      color: $text-white;
    }
  }

  &__stats,
  &__grid {
    display: grid;
    gap: $spacing-md;
  }

  &__stats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-bottom: $spacing-md;
  }

  &__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  &__stat,
  &__card {
    padding: $spacing-md $spacing-lg;
    background: $bg-primary;
    border: 1px solid $border-glass;
    border-radius: $radius-md;
  }

  &__stat {
    display: flex;
    flex-direction: column;
    gap: $spacing-xs;
    text-decoration: none;
    color: $text-primary;

    &:hover {
      border-color: var(--dashboard-accent);
    }
  }

  &__stat-label {
    display: flex;
    align-items: center;
    gap: $spacing-sm;
    color: $text-secondary;
    font-size: $font-size-sm;

    svg {
      flex-shrink: 0;
      color: var(--dashboard-accent);
    }
  }

  &__stat-value {
    color: $text-primary;
    font-size: $font-size-xl;
    font-weight: $font-weight-semibold;
    font-variant-numeric: tabular-nums;

    small {
      color: $text-secondary;
      font-size: $font-size-xs;
      font-weight: 400;
    }
  }

  &__card-header {
    margin-bottom: $spacing-sm;

    h3 {
      font-size: $font-size-md;
      font-weight: $font-weight-semibold;
    }
  }

  &__link {
    color: var(--dashboard-accent);

    &:hover {
      text-decoration: underline;
    }
  }

  &__list {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  &__list > li + li {
    border-top: 1px solid $border-glass;
  }

  &__row {
    display: flex;
    align-items: center;
    gap: $spacing-sm;
    min-width: 0;
    padding: $spacing-sm 0;

    &--link {
      color: $text-primary;
      text-decoration: none;

      &:hover strong {
        color: var(--dashboard-accent);
      }
    }

    &-icon {
      flex-shrink: 0;
      color: var(--dashboard-accent);
    }

    &-text {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      gap: $spacing-xs;

      strong,
      span {
        overflow-wrap: anywhere;
      }

      strong {
        color: $text-primary;
        font-size: $font-size-sm;
        font-weight: $font-weight-semibold;
      }

      span {
        color: $text-secondary;
        font-size: $font-size-xs;
      }
    }
  }

  &__arrow,
  &__empty {
    color: $text-secondary;
  }

  &__empty {
    padding: $spacing-md 0;
    margin: 0;
    font-size: $font-size-sm;
  }

  &__progress {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin: $spacing-lg 0 $spacing-md;
    text-align: center;

    > div + div {
      border-left: 1px solid $border-glass;
    }

    dt {
      font-size: $font-size-xs;
      color: $text-secondary;
    }

    dd {
      margin: $spacing-xs 0 0;
      font-size: $font-size-xl;
      font-weight: $font-weight-semibold;
      font-variant-numeric: tabular-nums;
    }
  }
}

@media (max-width: 760px) {
  .overview-panel {
    &__grid {
      grid-template-columns: 1fr;
    }

    &__card,
    &__stat {
      padding: $spacing-md;
    }
  }
}

@media (max-width: 480px) {
  .overview-panel {
    &__stats {
      gap: $spacing-xs;
    }

    &__stat {
      padding: $spacing-sm;
    }

    &__stat-label {
      font-size: $font-size-xs;

      svg {
        display: none;
      }
    }
  }
}
</style>
