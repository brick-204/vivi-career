<template>
  <!--
    ponytail: Dashboard 路由级整页骨架。
    - 盖在 App.vue 顶层 RouteSkeletonOverlay 上（z-index 9998）
    - 布局对齐 DashboardView 的 SidebarNav + dashboard__content
    - 撤掉覆盖层后 DashboardView 的 storesReady DashboardSkeleton 接力，无需完全一致
    - shimmer 用 opacity 动画（composite-only），与 DashboardSkeleton 一致
  -->
  <div class="dashboard-route-skeleton">
    <!-- Header 条 -->
    <header class="drs-header">
      <div class="drs-header__left">
        <div class="drs-favicon" />
        <div class="drs-logo-text" />
        <div class="drs-nav-pills">
          <div class="drs-pill" style="width: 56px; height: 26px;" />
          <div class="drs-pill" style="width: 56px; height: 26px;" />
        </div>
      </div>
      <div class="drs-header__right">
        <div class="drs-pill drs-theme-btn" style="width: 36px; height: 36px;" />
      </div>
    </header>

    <!-- 主体：侧边栏 + 内容区 -->
    <div class="drs-body">
      <!-- 桌面端侧边栏 -->
      <aside class="drs-sidebar">
        <div
          v-for="(width, index) in navWidths"
          :key="index"
          class="drs-nav-item"
          :class="{ 'drs-nav-item--active': index === 0 }"
        >
          <div class="drs-icon" />
          <div class="drs-bar" :style="{ width }" />
        </div>
        <div class="drs-sidebar-footer">
          <div v-for="width in footerWidths" :key="width" class="drs-nav-item">
            <div class="drs-icon" />
            <div class="drs-bar" :style="{ width }" />
          </div>
        </div>
      </aside>

      <!-- 内容区 -->
      <div class="drs-content">
        <div class="drs-content-inner">
          <DashboardSkeleton />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import DashboardSkeleton from '@/components/dashboard/DashboardSkeleton.vue'

const navWidths = ['65%', '58%', '58%', '58%', '58%', '58%', '55%']
const footerWidths = ['46%', '32%']
</script>

<style lang="scss" scoped>
// ponytail: opacity 动画（composite-only），省去 background-position repaint
@keyframes dashboard-route-shimmer {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 0.85; }
}

.dashboard-route-skeleton {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: $bg-secondary;
  overflow: hidden;
}

// ========== Header ==========
.drs-header {
  height: $header-height;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 $spacing-lg;
  background: var(--header-bg);
  border-bottom: 1px solid $border-glass;
  flex-shrink: 0;

  &__left,
  &__right {
    display: flex;
    align-items: center;
  }

  &__left {
    gap: $spacing-md;
  }

  &__right {
    gap: $spacing-sm;
  }
}

.drs-favicon {
  width: 28px;
  height: 28px;
  border-radius: $radius-sm;
  flex-shrink: 0;
}

.drs-logo-text {
  width: 100px;
  height: 20px;
  border-radius: $radius-sm;
}

.drs-nav-pills {
  display: flex;
  gap: 4px;
  margin-left: $spacing-sm;
}

.drs-theme-btn {
  border: 1px solid var(--border-color);
  opacity: 0.5;
}

// ========== 主体 ==========
.drs-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.drs-sidebar {
  flex-shrink: 0;
  width: 216px;
  background: var(--sidebar-bg);
  border-right: 1px solid $border-glass;
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
  padding: $spacing-lg $spacing-sm $spacing-md;
  overflow: hidden;

  @include tablet {
    width: 64px;
    padding: $spacing-md $spacing-xs $spacing-sm;
  }
}

.drs-sidebar-footer {
  margin-top: auto;
  padding-top: $spacing-sm;
  border-top: 1px solid $border-glass;
}

.drs-nav-item {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-sm $spacing-md;
  border-radius: $radius-md;

  &--active {
    background: color-mix(in srgb, #{$primary-color} 12%, transparent);
  }

  @include tablet {
    justify-content: center;

    .drs-bar {
      display: none;
    }
  }
}

.drs-icon {
  width: 20px;
  height: 20px;
  border-radius: $radius-sm;
  flex-shrink: 0;
}

// ========== 内容区 ==========
.drs-content {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  position: relative;
  @include scrollbar;
}

.drs-content-inner {
  position: relative;
  z-index: 1;
  padding: $spacing-2xl;
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: $spacing-xl;

  @include tablet {
    padding: $spacing-lg;
  }
}

// ========== 基础骨架元素 ==========
.drs-bar,
.drs-icon,
.drs-favicon,
.drs-logo-text {
  border-radius: $radius-sm;
  background: linear-gradient(90deg,
    var(--bg-glass) 25%,
    var(--bg-glass-hover) 50%,
    var(--bg-glass) 75%
  );
  animation: dashboard-route-shimmer 1.5s ease-in-out infinite;
}

.drs-pill {
  border-radius: 100px;
  background: linear-gradient(90deg,
    var(--bg-glass) 25%,
    var(--bg-glass-hover) 50%,
    var(--bg-glass) 75%
  );
  animation: dashboard-route-shimmer 1.5s ease-in-out infinite;
}

</style>
