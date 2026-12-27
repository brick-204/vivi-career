<template>
  <div class="dashboard">
    <AppHeader />
    <!-- 最近待面横幅：top-bar 位置时挂在顶栏下方满宽 -->
    <UpcomingInterviewBanner v-if="storesReady && bannerPosition === 'top-bar'" />
    <!-- 主体区域 -->
    <div id="main-content" class="dashboard__body">
      <!-- 侧边栏 -->
      <SidebarNav v-model:active-tab="activeTab" class="dashboard__sidebar">
        <template #footer-banner>
          <UpcomingInterviewBanner v-if="storesReady && bannerPosition === 'bottom-left'" />
        </template>
      </SidebarNav>

      <!-- 内容区 -->
      <div class="dashboard__content">
        <div
          class="dashboard__content-inner"
          :class="{ 'dashboard__content-inner--interviews': activeTab === 'interviews' }"
        >
          <!-- ponytail: 首屏等待 store 就绪时显示整体骨架，避免空白 -->
          <DashboardSkeleton v-if="!storesReady" :variant="activeTab === 'interviewFootprint' ? 'interviews' : activeTab" />
          <!-- ponytail: 面板懒加载（defineAsyncComponent），切换 tab 首次加载时显示骨架 -->
          <component :is="panelMap[activeTab]" v-else />
        </div>
      </div>
    </div>

    <!-- 同步遮罩 -->
    <SyncOverlay />

    <UpcomingInterviewBanner v-if="storesReady && bannerPosition === 'bottom-right'" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, defineAsyncComponent, defineComponent, h, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useResumeStore } from '@/stores/resumeStore'
import { useAIConfigStore } from '@/stores/aiConfigStore'
import { useInterviewStore } from '@/stores/interviewStore'
import { useJournalStore } from '@/stores/journalStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { usePetStore } from '@/stores/petStore'
import type { QuoteCategory } from '@/data/petQuotes'
import type { DashboardTab } from '@/types/dashboard'
import AppHeader from '@/components/common/AppHeader.vue'
import SidebarNav from '@/components/dashboard/SidebarNav.vue'
import DashboardSkeleton from '@/components/dashboard/DashboardSkeleton.vue'
import SyncOverlay from '@/components/dashboard/SyncOverlay.vue'
import UpcomingInterviewBanner from '@/components/dashboard/UpcomingInterviewBanner.vue'

// ponytail: 面板懒加载，首屏只加载当前 tab 对应面板，切换时按需加载
// defineAsyncComponent 的 loadingComponent 在组件首次加载时显示
// ponytail: 每个面板用不同 variant 的骨架屏，与实际布局匹配
const skeletonFor = (variant: Exclude<DashboardTab, 'interviewFootprint'>) =>
  defineComponent({ render: () => h(DashboardSkeleton, { variant }) })

const OverviewPanel = defineAsyncComponent({
  loader: () => import('@/components/dashboard/OverviewPanel.vue'),
  loadingComponent: skeletonFor('overview'),
  delay: 0,
})
const ResumeListPanel = defineAsyncComponent({
  loader: () => import('@/components/dashboard/ResumeListPanel.vue'),
  loadingComponent: skeletonFor('resumes'),
  delay: 0,
})
const TemplateMarketPanel = defineAsyncComponent({
  loader: () => import('@/components/dashboard/TemplateMarketPanel.vue'),
  loadingComponent: skeletonFor('templates'),
  delay: 0,
})
const InterviewPanel = defineAsyncComponent({
  loader: () => import('@/components/dashboard/InterviewPanel.vue'),
  loadingComponent: skeletonFor('interviews'),
  delay: 0,
})
const InterviewFootprintPanel = defineAsyncComponent({
  loader: () => import('@/components/dashboard/InterviewFootprintPanel.vue'),
  loadingComponent: skeletonFor('interviews'),
  delay: 0,
})
const JournalPanel = defineAsyncComponent({
  loader: () => import('@/components/dashboard/JournalPanel.vue'),
  loadingComponent: skeletonFor('journal'),
  delay: 0,
})
const AISettingsPanel = defineAsyncComponent({
  loader: () => import('@/components/dashboard/AISettingsPanel.vue'),
  loadingComponent: skeletonFor('ai'),
  delay: 0,
})
const TrashPanel = defineAsyncComponent({
  loader: () => import('@/components/dashboard/TrashPanel.vue'),
  loadingComponent: skeletonFor('trash'),
  delay: 0,
})
const SettingsPanel = defineAsyncComponent({
  loader: () => import('@/components/dashboard/SettingsPanel.vue'),
  loadingComponent: skeletonFor('settings'),
  delay: 0,
})

// ponytail: 面板映射表，供 <component :is> 动态渲染
const panelMap: Record<DashboardTab, Component> = {
  overview: OverviewPanel,
  resumes: ResumeListPanel,
  templates: TemplateMarketPanel,
  interviews: InterviewPanel,
  interviewFootprint: InterviewFootprintPanel,
  journal: JournalPanel,
  ai: AISettingsPanel,
  trash: TrashPanel,
  settings: SettingsPanel,
}

const store = useResumeStore()
const aiConfigStore = useAIConfigStore()
const interviewStore = useInterviewStore()
const journalStore = useJournalStore()
const settingsStore = useSettingsStore()
const petStore = usePetStore()
const route = useRoute()
const router = useRouter()

const isDashboardTab = (tab: unknown): tab is DashboardTab =>
  typeof tab === 'string' && Object.prototype.hasOwnProperty.call(panelMap, tab)

const activeTab = computed<DashboardTab>({
  get: () => isDashboardTab(route.query.tab) ? route.query.tab : 'overview',
  set: (tab) => {
    if (tab !== activeTab.value) router.replace({ name: 'dashboard', query: { tab } })
  },
})
const storesReady = ref(false)
// 面试提示横幅位置（决定挂载点：top-bar / nav-top / corner）
const bannerPosition = computed(() => settingsStore.interviewBannerPosition)

// 进入工作台及切换面板时使用对应的桌宠话术。
const tabQuoteCategory: Record<DashboardTab, QuoteCategory> = {
  overview: 'enterOverview',
  resumes: 'enterResumes',
  templates: 'enterTemplates',
  interviews: 'enterInterviews',
  interviewFootprint: 'enterInterviewFootprint',
  journal: 'enterJournal',
  ai: 'enterAi',
  trash: 'enterTrash',
  settings: 'enterSettings',
}

watch([storesReady, activeTab], ([ready, tab]) => {
  if (!ready || route.name !== 'dashboard') return
  petStore.sayCategory(tabQuoteCategory[tab])
})

// ponytail: store 并行初始化，缩短首屏等待
onMounted(async () => {
  await Promise.all([
    settingsStore.ready,
    store.ready,
    aiConfigStore.ready,
    interviewStore.ready,
    journalStore.ready,
  ])
  storesReady.value = true
})
</script>

<style lang="scss" scoped>
.dashboard {
  --dashboard-accent: #{$secondary-color};
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: $bg-secondary;
  overflow: hidden;
  position: relative;
}

[data-theme='light'] .dashboard {
  --dashboard-accent: #{$primary-color};
}

// 主体区域（头部下方的侧边栏 + 内容）
.dashboard__body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

// 内容区
.dashboard__content {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  position: relative;
  @include scrollbar;
}

.dashboard__content-inner {
  position: relative;
  z-index: 1;
  padding: $spacing-2xl;
  max-width: 1400px;
  margin: 0 auto;
}

.dashboard__content-inner--interviews {
  box-sizing: border-box;
  height: 100%;
  display: flex;
  flex-direction: column;
}

// 响应式
@include tablet {
  .dashboard__content-inner {
    padding: $spacing-lg;
  }
}
</style>
