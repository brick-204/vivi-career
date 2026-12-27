<template>
  <aside class="sidebar-nav">
    <nav class="sidebar-nav__items" aria-label="控制台导航">
      <div class="sidebar-nav__main">
        <UpcomingInterviewBanner v-if="bannerPosition === 'nav-top'" />
        <div
          v-for="group in navGroups"
          :key="group.items[0].tab"
          class="sidebar-nav__group"
          :role="group.label ? 'group' : undefined"
          :aria-label="group.label"
        >
          <div v-if="group.label" class="sidebar-nav__group-label">{{ group.label }}</div>
          <button
            v-for="item in group.items"
            :key="item.tab"
            type="button"
            class="sidebar-nav__item"
            :aria-current="activeTab === item.tab ? 'page' : undefined"
            :aria-label="item.label"
            :title="item.label"
            @click="$emit('update:activeTab', item.tab)"
          >
            <Icon :icon="item.icon" :width="20" aria-hidden="true" />
            <span class="sidebar-nav__item-label">{{ item.label }}</span>
          </button>
        </div>
      </div>
      <div class="sidebar-nav__footer">
        <slot name="footer-banner" />
        <button
          v-for="item in footerItems"
          :key="item.tab"
          type="button"
          class="sidebar-nav__item"
          :aria-current="activeTab === item.tab ? 'page' : undefined"
          :aria-label="item.tab === 'settings' && showAlert ? `设置，${alertLabel}` : item.label"
          :title="item.tab === 'settings' && showAlert ? alertHint : item.label"
          @click="$emit('update:activeTab', item.tab)"
        >
          <Icon :icon="item.icon" :width="20" aria-hidden="true" />
          <span class="sidebar-nav__item-label">{{ item.label }}</span>
          <span
            v-if="item.tab === 'settings' && showAlert"
            class="sidebar-nav__alert"
            :class="`sidebar-nav__alert--${directoryAlert}`"
            aria-hidden="true"
          >
            <Icon icon="mdi:exclamation-thick" :width="11" />
            <span class="sidebar-nav__alert-label">{{ alertLabel }}</span>
          </span>
        </button>
      </div>
    </nav>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { Icon } from '@iconify/vue'
import { useSettingsStore } from '@/stores/settingsStore'
import type { DashboardTab } from '@/types/dashboard'
import UpcomingInterviewBanner from '@/components/dashboard/UpcomingInterviewBanner.vue'

const props = defineProps<{
  activeTab: DashboardTab
}>()

defineEmits<{
  'update:activeTab': [value: DashboardTab]
}>()

interface NavItem {
  tab: DashboardTab
  label: string
  icon: string
}

const navGroups: { label?: string; items: NavItem[] }[] = [
  { items: [{ tab: 'overview', label: '概览', icon: 'mdi:view-dashboard-outline' }] },
  {
    label: '简历管理',
    items: [
      { tab: 'resumes', label: '我的简历', icon: 'mdi:file-document-outline' },
      { tab: 'templates', label: '模版市场', icon: 'mdi:view-grid-outline' },
    ],
  },
  {
    label: '求职管理',
    items: [
      { tab: 'interviews', label: '我的面试', icon: 'mdi:briefcase-outline' },
      { tab: 'interviewFootprint', label: '面试足迹', icon: 'mdi:map-marker-path' },
      { tab: 'journal', label: '求职手账', icon: 'mdi:notebook-outline' },
    ],
  },
  {
    label: '扩展服务',
    items: [{ tab: 'ai', label: 'AI 服务', icon: 'mdi:robot-outline' }],
  },
]

const footerItems: NavItem[] = [
  { tab: 'trash', label: '回收站', icon: 'mdi:delete-outline' },
  { tab: 'settings', label: '设置', icon: 'mdi:cog-outline' },
]

const settingsStore = useSettingsStore()
const { interviewBannerPosition: bannerPosition } = storeToRefs(settingsStore)

// 'unbound'（未绑定，红）| 'unauthorized'（已绑定但权限丢失，黄）| null
const directoryAlert = computed<'unbound' | 'unauthorized' | null>(() => {
  if (!settingsStore.isSupported) return null // 浏览器不支持，不提示
  if (!settingsStore.directoryHandle) return 'unbound' // 未绑定
  if (settingsStore.permissionStatus !== 'granted') return 'unauthorized' // 已绑定但权限丢失
  return null
})

// 用户进入设置 tab 即视为已知晓，本会话内不再打扰；
// 刷新/重开页面（新会话）会重新提醒。状态解决后重置，允许下次新告警再提示。
const dismissed = ref(false)

watch(
  () => props.activeTab,
  (tab) => {
    if (tab === 'settings' && directoryAlert.value) {
      dismissed.value = true
    }
  },
)

watch(directoryAlert, (alert, prev) => {
  if (prev && !alert) {
    dismissed.value = false
  }
})

const showAlert = computed(() => directoryAlert.value && !dismissed.value)
const alertLabel = computed(() => directoryAlert.value === 'unbound' ? '未绑定' : '未授权')
const alertHint = computed(() => directoryAlert.value === 'unbound'
  ? '可绑定本地目录使用，数据将以文件形式备份'
  : '本地目录权限丢失，需重新授权')
</script>

<style lang="scss" scoped>
.sidebar-nav {
  flex-shrink: 0;
  width: 216px;
  min-height: 0;
  background: var(--sidebar-bg);
  border-right: 1px solid $border-glass;
  display: flex;
  flex-direction: column;
  padding: $spacing-lg $spacing-sm $spacing-md;
  transition: width $transition-base;
  overflow: hidden;

  &__items {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }

  &__main {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 0 $spacing-xs $spacing-sm;
    @include scrollbar;
  }

  &__group + &__group {
    margin-top: $spacing-md;
  }

  &__group-label {
    padding: 0 $spacing-md $spacing-sm;
    color: color-mix(in srgb, #{$text-primary} 65%, #{$text-secondary});
    font-size: $font-size-xs;
    font-weight: $font-weight-semibold;
  }

  &__footer {
    flex-shrink: 0;
    padding: $spacing-sm $spacing-xs 0;
    border-top: 1px solid $border-glass;
  }

  &__item {
    position: relative;
    display: flex;
    align-items: center;
    gap: $spacing-sm;
    min-height: 40px;
    padding: $spacing-sm $spacing-md;
    border-radius: $radius-md;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
    color: $text-primary;
    background: transparent;
    border: none;
    width: 100%;
    font-family: $font-family;
    font-size: $font-size-sm;
    font-weight: 500;
    white-space: nowrap;

    & + & {
      margin-top: $spacing-xs;
    }

    > svg {
      flex-shrink: 0;
      color: $text-secondary;
    }

    &:hover {
      background: var(--bg-glass-hover);
    }

    &[aria-current='page'] {
      background: color-mix(in srgb, var(--dashboard-accent) 12%, transparent);
      color: var(--dashboard-accent);
      font-weight: $font-weight-semibold;

      > svg {
        color: inherit;
      }

      &::before {
        position: absolute;
        inset: 9px auto 9px 0;
        width: 3px;
        border-radius: $radius-full;
        background: currentColor;
        content: '';
      }
    }
  }

  &__item-label {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__alert {
    margin-left: auto;
    flex-shrink: 0;
    min-width: 18px;
    height: 18px;
    padding: 0 4px;
    border-radius: 9px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 1px;
    color: $text-white;
    font-size: 10px;
    font-weight: 700;
    line-height: 1;
    white-space: nowrap;
    box-shadow: 0 0 0 2px var(--sidebar-bg);
    z-index: 2;

    &--unbound {
      background: $error-color;
    }

    &--unauthorized {
      background: $warning-color;
    }
  }
}

// 响应式：平板缩至图标模式
@include tablet {
  .sidebar-nav {
    width: 64px;
    padding: $spacing-md $spacing-xs $spacing-sm;
    overflow: visible;

    &__item {
      justify-content: center;
      padding: $spacing-sm;
    }

    &__item-label,
    &__group-label,
    &__alert-label {
      display: none;
    }

    &__group + &__group {
      margin-top: $spacing-sm;
    }

    &__alert {
      position: absolute;
      top: 1px;
      right: 1px;
    }
  }
}
</style>
