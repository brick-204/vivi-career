<template>
  <div class="interview-edit-form">
    <div v-if="section === 'basic'" class="form-grid">
      <div class="form-field">
        <label>公司 <span class="form-field__required">*</span></label>
        <n-input
          :value="form.company"
          placeholder="必填"
          @update:value="onFieldUpdate('company', $event)"
        />
      </div>

      <div class="form-field">
        <label>职位</label>
        <n-input
          :value="form.position"
          placeholder="如：前端工程师"
          @update:value="onFieldUpdate('position', $event)"
        />
      </div>

      <div class="form-field">
        <label>状态</label>
        <n-select
          :value="form.status"
          :options="statusOptions"
          @update:value="(v: string | null) => onFieldUpdate('status', v as InterviewStatus)"
        />
      </div>

      <div class="form-field">
        <label>薪资</label>
        <n-input
          :value="form.salary"
          placeholder="如：20-30k·14薪"
          @update:value="onFieldUpdate('salary', $event)"
        />
      </div>

      <div class="form-field">
        <label>
          面试地点
          <NTooltip placement="top" :style="{ maxWidth: '280px' }">
            <template #trigger>
              <Icon icon="mdi:information-outline" :width="14" class="field-tip-icon" />
            </template>
            <div style="line-height:1.6;">
              · 点放大镜用 POI 搜索选地点：消耗基础搜索服务额度<br>
              · 手输地址在「面试足迹」会调地理编码转坐标，消耗地理编码额度；成功后缓存，每条地址仅消耗一次
            </div>
          </NTooltip>
          <span v-if="form.interviewLocationPoiSelected" class="poi-tag" title="经 POI 搜索定位">
            <Icon icon="mdi:check-circle" :width="13" />
            已定位
          </span>
        </label>
        <div class="field-with-action">
          <n-input
            :value="form.interviewLocation"
            placeholder="如：XX 大厦 12 楼"
            @update:value="onFieldUpdate('interviewLocation', $event)"
          />
          <NButton
            quaternary
            :title="mapAvailable ? '搜索定位' : '地图功能未启用，点击去设置'"
            class="field-with-action__btn"
            @click="openPoiSearch('interviewLocation')"
          >
            <Icon icon="mdi:map-search-outline" :width="18" />
          </NButton>
        </div>
      </div>

      <div class="form-field">
        <label>
          工作地点
          <NTooltip placement="top" :style="{ maxWidth: '280px' }">
            <template #trigger>
              <Icon icon="mdi:information-outline" :width="14" class="field-tip-icon" />
            </template>
            <div style="line-height:1.6;">
              · 点放大镜用 POI 搜索选地点：消耗基础搜索服务额度<br>
              · 手输地址在「面试足迹」会调地理编码转坐标，消耗地理编码额度；成功后缓存，每条地址仅消耗一次
            </div>
          </NTooltip>
          <span v-if="form.locationPoiSelected" class="poi-tag" title="经 POI 搜索定位">
            <Icon icon="mdi:check-circle" :width="13" />
            已定位
          </span>
        </label>
        <div class="field-with-action">
          <n-input
            :value="form.location"
            placeholder="如：上海"
            :disabled="locationSameAsInterview"
            @update:value="onFieldUpdate('location', $event)"
          />
          <NButton
            quaternary
            :title="locationSameAsInterview ? '已同步面试地点' : (mapAvailable ? '搜索定位' : '地图功能未启用，点击去设置')"
            class="field-with-action__btn"
            :disabled="locationSameAsInterview"
            @click="openPoiSearch('location')"
          >
            <Icon icon="mdi:map-search-outline" :width="18" />
          </NButton>
        </div>
        <NCheckbox
          :checked="locationSameAsInterview"
          size="small"
          class="field-same-checkbox"
          @update:checked="onToggleLocationSame"
        >
          同面试地点（勾选后工作地点自动同步面试地点）
        </NCheckbox>
      </div>

      <div class="form-field form-field--switch">
        <label>面试足迹一直展示 <NSwitch :value="!!form.footprintAlwaysShow" @update:value="onFieldUpdate('footprintAlwaysShow', $event)" /></label>
        <span class="field-hint-inline">开启后无视「超过 N 个月不显示」规则，始终展示在面试足迹；已归档的面试不展示在足迹中</span>
      </div>

      <PoiSearchModal
        :visible="poiModalVisible"
        @close="poiModalVisible = false"
        @select="onPoiSelect"
      />

      <div class="form-field">
        <label>招聘渠道</label>
        <n-select
          :value="form.channel"
          :options="channelOptions"
          filterable
          tag
          placeholder="选择或输入"
          @update:value="(v: string | null) => onFieldUpdate('channel', v ?? '')"
        />
      </div>

      <div class="form-field">
        <label>联系人</label>
        <n-input
          :value="form.contactName"
          placeholder="HR 姓名"
          @update:value="onFieldUpdate('contactName', $event)"
        />
      </div>

      <div class="form-field">
        <label>联系方式</label>
        <n-input
          :value="form.contactInfo"
          placeholder="电话 / 邮箱 / 微信"
          @update:value="onFieldUpdate('contactInfo', $event)"
        />
      </div>

      <div class="form-field form-field--full">
        <label>关联简历</label>
        <n-select
          :value="form.resumeId"
          :options="resumeOptions"
          clearable
          placeholder="可选"
          @update:value="(v: string | null) => onFieldUpdate('resumeId', v)"
        />
      </div>
    </div>
    <div v-else class="position-edit">
      <div class="form-field form-field--full position-edit__section">
        <label>职位描述</label>
        <n-input
          :value="form.jd"
          type="textarea"
          :autosize="{ minRows: 3, maxRows: 8 }"
          placeholder="粘贴 JD 文本，或下方上传 JD 截图"
          @update:value="onFieldUpdate('jd', $event)"
          @paste="onImagePaste($event, 'jdImages')"
        />
        <!-- JD 截图区：点击上传 / 拖拽 / 粘贴 均走 addImages -->
        <div
          class="img-attachments"
          :class="{ 'img-attachments--dragover': jdDragover }"
          @dragover.prevent="jdDragover = true"
          @dragleave.prevent="jdDragover = false"
          @drop.prevent="onImageDrop($event, 'jdImages')"
        >
          <div class="img-attachments__list">
            <div v-for="(img, i) in form.jdImages" :key="i" class="img-attachments__item">
              <NImage
                :src="img"
                :width="72"
                :height="72"
                object-fit="cover"
                class="img-attachments__thumb"
                :preview-src="img"
              />
              <button
                type="button"
                class="img-attachments__remove"
                title="删除"
                @click="removeImage('jdImages', i)"
              >
                <Icon icon="mdi:close" :width="14" />
              </button>
            </div>
            <button
              type="button"
              class="img-attachments__add"
              @click="triggerFileInput('jdImages')"
            >
              <Icon icon="mdi:image-plus-outline" :width="22" />
              <span>上传截图</span>
            </button>
          </div>
          <div class="img-attachments__bar">
            <NButton size="small" quaternary @click="triggerFileInput('jdImages')">
              <template #icon>
                <Icon icon="mdi:image-plus-outline" :width="16" />
              </template>
              添加图片
            </NButton>
            <span class="img-attachments__hint">{{ form.jdImages?.length ?? 0 }} 张 · 可粘贴/拖拽截图</span>
          </div>
          <input
            ref="jdFileInputRef"
            type="file"
            accept="image/*"
            multiple
            class="img-attachments__file-input"
            @change="onImageFileChange($event, 'jdImages')"
          />
        </div>
      </div>
      <div class="form-field form-field--full position-edit__section">
        <label>福利待遇</label>
        <n-input
          :value="form.benefits"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 6 }"
          placeholder="如 13薪 / 补充医疗 / 免费三餐 / 弹性工时"
          @update:value="onFieldUpdate('benefits', $event)"
          @paste="onImagePaste($event, 'benefitsImages')"
        />
        <!-- 福利待遇截图区：点击上传 / 拖拽 / 粘贴 均走 addImages -->
        <div
          class="img-attachments"
          :class="{ 'img-attachments--dragover': benefitsDragover }"
          @dragover.prevent="benefitsDragover = true"
          @dragleave.prevent="benefitsDragover = false"
          @drop.prevent="onImageDrop($event, 'benefitsImages')"
        >
          <div class="img-attachments__list">
            <div v-for="(img, i) in form.benefitsImages" :key="i" class="img-attachments__item">
              <NImage
                :src="img"
                :width="72"
                :height="72"
                object-fit="cover"
                class="img-attachments__thumb"
                :preview-src="img"
              />
              <button
                type="button"
                class="img-attachments__remove"
                title="删除"
                @click="removeImage('benefitsImages', i)"
              >
                <Icon icon="mdi:close" :width="14" />
              </button>
            </div>
            <button
              type="button"
              class="img-attachments__add"
              @click="triggerFileInput('benefitsImages')"
            >
              <Icon icon="mdi:image-plus-outline" :width="22" />
              <span>上传截图</span>
            </button>
          </div>
          <div class="img-attachments__bar">
            <NButton size="small" quaternary @click="triggerFileInput('benefitsImages')">
              <template #icon>
                <Icon icon="mdi:image-plus-outline" :width="16" />
              </template>
              添加图片
            </NButton>
            <span class="img-attachments__hint">{{ form.benefitsImages?.length ?? 0 }} 张 · 可粘贴/拖拽截图</span>
          </div>
          <input
            ref="benefitsFileInputRef"
            type="file"
            accept="image/*"
            multiple
            class="img-attachments__file-input"
            @change="onImageFileChange($event, 'benefitsImages')"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Icon } from '@iconify/vue'
import { NInput, NSelect, NButton, NCheckbox, NTooltip, NSwitch, NImage } from 'naive-ui'
import type { SelectOption } from 'naive-ui'
import type { Interview, InterviewStatus, InterviewEditSection } from '@/types/interview'
import { INTERVIEW_STATUSES, INTERVIEW_STATUS_LABEL } from '@/types/interview'
import { useInterviewStore } from '@/stores/interviewStore'
import { useResumeStore } from '@/stores/resumeStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { useRouter } from 'vue-router'
import { message as naiveMessage, dialog } from '@/plugins/naive-ui'
import PoiSearchModal from './PoiSearchModal.vue'
import type { PoiResult } from '@/services/amapService'
import { geocode } from '@/services/amapService'
import { useWorkerImageProcessor } from '@/composables/useWorkerImageProcessor'

const props = defineProps<{ interview: Interview; section: InterviewEditSection }>()

const emit = defineEmits<{
  saved: []
  cancel: []
}>()

const interviewStore = useInterviewStore()
const resumeStore = useResumeStore()
const settingsStore = useSettingsStore()
const router = useRouter()

// 截图处理：复用全局图片 Worker 压缩编码（1600px / jpeg 0.85），JD/福利待遇共用
const { resizeImage } = useWorkerImageProcessor()
const jdFileInputRef = ref<HTMLInputElement | null>(null)
const benefitsFileInputRef = ref<HTMLInputElement | null>(null)
const jdDragover = ref(false)
const benefitsDragover = ref(false)
// 单一处理锁——同时只跑一批压缩，避免并发写同一字段
const imageProcessing = ref(false)
// 字段名 → 对应的隐藏 file input ref（triggerFileInput 用）
const fileInputRefs = {
  jdImages: jdFileInputRef,
  benefitsImages: benefitsFileInputRef,
} as const

// 地图功能可用：开关开 + Key 已配置
const mapAvailable = computed(() => settingsStore.amapEnabled && !!settingsStore.amapKey)

// ponytail: 本地可变副本，避免每次输入触发 store 防抖；保存时一次性写回
const initial = JSON.parse(JSON.stringify(props.interview)) as Interview
const form = ref<Interview>(initial)

// 高德 POI 搜索弹窗显隐 + 当前编辑目标（'interviewLocation' | 'location'）
const poiModalVisible = ref(false)
const poiTarget = ref<'interviewLocation' | 'location'>('interviewLocation')
// 工作地点是否同面试地点（勾选后工作地点同步面试地点的地址+经纬度，且禁用编辑）
// 状态持久化在 interview.locationSameAsInterview，保存时跟着落盘
const locationSameAsInterview = ref(!!form.value.locationSameAsInterview)

const statusOptions = INTERVIEW_STATUSES.map(value => ({ value, label: INTERVIEW_STATUS_LABEL[value] }))

const channelOptions: SelectOption[] = [
  { label: 'Boss 直聘', value: 'Boss 直聘' },
  { label: '拉勾', value: '拉勾' },
  { label: '猎聘', value: '猎聘' },
  { label: '智联招聘', value: '智联招聘' },
  { label: '前程无忧', value: '前程无忧' },
  { label: '内推', value: '内推' },
  { label: '官网', value: '官网' },
  { label: '猎头', value: '猎头' },
]

const resumeOptions = computed(() =>
  resumeStore.resumeList.map(r => ({
    label: r.title || '未命名简历',
    value: r.id,
  })),
)

function onFieldUpdate<K extends keyof Interview>(key: K, value: Interview[K]) {
  const next = { ...form.value, [key]: value }
  // 手输改地址 → 该地点不再是 POI 选的，清标记 + 经纬度 + 失败标记（地址变了，重新试 geocode）
  if (key === 'interviewLocation') {
    next.interviewLocationPoiSelected = false
    next.interviewLocationLng = undefined
    next.interviewLocationLat = undefined
    next.interviewLocationGeocodeFailed = false
  }
  if (key === 'location') {
    next.locationPoiSelected = false
    next.locationLng = undefined
    next.locationLat = undefined
    next.locationGeocodeFailed = false
  }
  // 面试地点变化时，若勾选了「同面试地点」，工作地点跟着同步（地址+经纬度+POI 标记+失败标记）
  if (key === 'interviewLocation' && locationSameAsInterview.value) {
    next.location = value as string
    next.locationLng = next.interviewLocationLng
    next.locationLat = next.interviewLocationLat
    next.locationPoiSelected = next.interviewLocationPoiSelected
    next.locationGeocodeFailed = next.interviewLocationGeocodeFailed
  }
  form.value = next
}

// ===== 截图附件处理（JD / 福利待遇共用） =====

type ImageField = 'jdImages' | 'benefitsImages'

/** 触发对应字段的隐藏 file input 点击 */
function triggerFileInput(field: ImageField) {
  fileInputRefs[field].value?.click()
}

/** file input change：取 files 走 addImages，完后清空 value 允许重复选同一文件 */
function onImageFileChange(e: Event, field: ImageField) {
  const input = e.target as HTMLInputElement
  if (input.files?.length) {
    addImages(Array.from(input.files), field)
  }
  input.value = ''
}

/** 拖拽 drop：取图片文件走 addImages */
function onImageDrop(e: DragEvent, field: ImageField) {
  if (field === 'jdImages') jdDragover.value = false
  else benefitsDragover.value = false
  const files = Array.from(e.dataTransfer?.files ?? []).filter(f => f.type.startsWith('image/'))
  if (files.length) addImages(files, field)
}

/** textarea paste：从剪贴板取图片走 addImages（文本粘贴交给 n-input 默认行为） */
function onImagePaste(e: ClipboardEvent, field: ImageField) {
  const files = Array.from(e.clipboardData?.items ?? [])
    .filter(item => item.type.startsWith('image/'))
    .map(item => item.getAsFile())
    .filter((f): f is File => !!f)
  if (files.length) {
    e.preventDefault()
    addImages(files, field)
  }
}

/**
 * 批量添加图片：每个 File → 加载成 HTMLImageElement → Worker 压缩成 data URL → push 进对应字段。
 * 压缩参数 1600px / jpeg 0.85（截图字多，保留足够清晰度）。
 */
async function addImages(files: File[], field: ImageField) {
  if (imageProcessing.value) return
  imageProcessing.value = true
  try {
    const results: string[] = []
    for (const file of files) {
      try {
        const dataUrl = await compressImage(file)
        results.push(dataUrl)
      } catch (err) {
        console.warn('[截图附件] 压缩失败，跳过', err)
      }
    }
    if (results.length) {
      const prev = form.value[field] ?? []
      form.value = { ...form.value, [field]: [...prev, ...results] }
      naiveMessage.success(`已添加 ${results.length} 张图片`)
    } else {
      naiveMessage.warning('图片添加失败，请重试')
    }
  } finally {
    imageProcessing.value = false
  }
}

/** 单张图片：File → objectURL → HTMLImageElement → resizeImage 压缩 → data URL */
function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = async () => {
      try {
        const dataUrl = await resizeImage(img, 1600, 'image/jpeg', 0.85)
        resolve(dataUrl)
      } catch (err) {
        reject(err)
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片加载失败'))
    }
    img.src = url
  })
}

/** 删除某张图片 */
function removeImage(field: ImageField, index: number) {
  const prev = form.value[field] ?? []
  form.value = { ...form.value, [field]: prev.filter((_, i) => i !== index) }
}

function openPoiSearch(target: 'interviewLocation' | 'location') {
  if (target === 'location' && locationSameAsInterview.value) return
  // 地图功能未启用或未配 Key → 弹提示 + 跳设置入口（不打开搜索弹窗）
  if (!mapAvailable.value) {
    dialog.warning({
      title: '地图功能未启用',
      content: '地点搜索依赖高德地图。请先在「设置 → 地图设置」中开启地图功能并填写高德地图 Key。',
      positiveText: '去设置',
      negativeText: '取消',
      actionStyle: 'flex-direction: row-reverse; justify-content: center; gap: 12px !important;',
      onPositiveClick: () => {
        const goToSettings = () => router.push({ query: { tab: 'settings' } })
        // 跳转前若有未保存改动 → 复用「保存/不保存/取消」三选，跳转即退出编辑态
        if (!isDirty()) {
          goToSettings()
          return
        }
        dialog.warning({
          title: '是否保存修改？',
          content: '当前面试记录有未保存的改动，跳转设置将退出编辑。是否先保存？',
          positiveText: '保存',
          negativeText: '不保存',
          actionStyle: 'flex-direction: row-reverse; justify-content: center; gap: 12px !important;',
          onPositiveClick: () => {
            if (save()) goToSettings()
          },
          onNegativeClick: () => {
            emit('cancel')
            goToSettings()
          },
        })
      },
    })
    return
  }
  poiTarget.value = target
  poiModalVisible.value = true
}

/** POI 选中：按 target 写回对应字段的地址+经纬度+POI 标记（清失败标记）；勾选同面试地点时工作地点一并同步 */
function onPoiSelect(poi: PoiResult) {
  const next = { ...form.value }
  if (poiTarget.value === 'interviewLocation') {
    next.interviewLocation = poi.name
    next.interviewLocationLng = poi.lng
    next.interviewLocationLat = poi.lat
    next.interviewLocationPoiSelected = true
    next.interviewLocationGeocodeFailed = false
    if (locationSameAsInterview.value) {
      next.location = poi.name
      next.locationLng = poi.lng
      next.locationLat = poi.lat
      next.locationPoiSelected = true
      next.locationGeocodeFailed = false
    }
  } else {
    next.location = poi.name
    next.locationLng = poi.lng
    next.locationLat = poi.lat
    next.locationPoiSelected = true
    next.locationGeocodeFailed = false
  }
  form.value = next
  naiveMessage.success(`已定位：${poi.name}`)
}

/** 切换「工作地点同面试地点」勾选：勾选时同步当前面试地点值 */
function onToggleLocationSame(checked: boolean) {
  locationSameAsInterview.value = checked
  const next: Interview = { ...form.value, locationSameAsInterview: checked }
  if (checked) {
    next.location = form.value.interviewLocation
    next.locationLng = form.value.interviewLocationLng
    next.locationLat = form.value.interviewLocationLat
    next.locationPoiSelected = form.value.interviewLocationPoiSelected
    next.locationGeocodeFailed = form.value.interviewLocationGeocodeFailed
  }
  form.value = next
}

function save() {
  if (imageProcessing.value) {
    naiveMessage.warning('图片正在处理，请稍后保存')
    return false
  }
  if (props.section === 'basic' && !form.value.company.trim()) {
    naiveMessage.warning('请填写公司名称')
    return false
  }
  const latest = interviewStore.interviews.find(item => item.id === props.interview.id)
  if (!latest) return false
  const changes = changedFields()
  const saved = { ...latest, ...Object.fromEntries(changes) }
  if (changes.length) interviewStore.updateInterview(saved)
  if (props.section === 'basic') prefetchGeocodeAfterSave(saved)
  emit('saved')
  return true
}

/**
 * 后台预 geocode：对有文本、无经纬度、未标失败的地点字段各自 geocode，结果回写落盘。
 * 竞态保护：回写时取 store 最新记录，若地址已被用户再次编辑（快照不一致）则丢弃结果。
 * locationSameAsInterview=true 时只 geocode 面试地点，工作地点同步其结果。
 */
function prefetchGeocodeAfterSave(saved: Interview) {
  if (!mapAvailable.value) return
  const key = settingsStore.amapKey
  const code = settingsStore.amapSecurityCode

  // 单个字段 geocode + 回写：addr 为保存时的地址快照，field 标识回写哪个字段
  const prefetchField = async (
    addr: string,
    field: 'interviewLocation' | 'location',
  ) => {
    try {
      const pos = await geocode(addr, key, code)
      // 取 store 最新记录（用户可能保存后又改了）
      const latest = interviewStore.interviews.find(i => i.id === saved.id)
      if (!latest) return
      // 地址已变 → 丢弃结果（用户改了地址，会触发新的预 geocode）
      const currentAddr = field === 'interviewLocation' ? latest.interviewLocation : latest.location
      if (currentAddr !== addr) return
      if (pos) {
        if (field === 'interviewLocation') {
          interviewStore.updateInterview({ ...latest, interviewLocationLng: pos.lng, interviewLocationLat: pos.lat, interviewLocationGeocodeFailed: false })
        } else {
          interviewStore.updateInterview({ ...latest, locationLng: pos.lng, locationLat: pos.lat, locationGeocodeFailed: false })
        }
      } else {
        // geocode 返回 null（解析失败或超时）→ 标失败，足迹 tab 不再重试
        if (field === 'interviewLocation') {
          interviewStore.updateInterview({ ...latest, interviewLocationGeocodeFailed: true })
        } else {
          interviewStore.updateInterview({ ...latest, locationGeocodeFailed: true })
        }
      }
    } catch {
      // geocode 抛错 → 标失败
      const latest = interviewStore.interviews.find(i => i.id === saved.id)
      if (!latest) return
      const currentAddr = field === 'interviewLocation' ? latest.interviewLocation : latest.location
      if (currentAddr !== addr) return
      if (field === 'interviewLocation') {
        interviewStore.updateInterview({ ...latest, interviewLocationGeocodeFailed: true })
      } else {
        interviewStore.updateInterview({ ...latest, locationGeocodeFailed: true })
      }
    }
  }

  // 面试地点：有文本、无经纬度、未标失败
  if (saved.interviewLocation && saved.interviewLocationLng == null && !saved.interviewLocationGeocodeFailed) {
    prefetchField(saved.interviewLocation, 'interviewLocation')
  }
  // 工作地点：仅在未勾选「同面试地点」时单独 geocode（勾选时由面试地点同步）
  if (
    !saved.locationSameAsInterview &&
    saved.location &&
    saved.locationLng == null &&
    !saved.locationGeocodeFailed
  ) {
    prefetchField(saved.location, 'location')
  }
}

function changedFields() {
  return (Object.keys(form.value) as (keyof Interview)[])
    .filter(key => JSON.stringify(form.value[key]) !== JSON.stringify(initial[key]))
    .map(key => [key, form.value[key]] as const)
}

function isDirty() {
  return imageProcessing.value || changedFields().length > 0
}

defineExpose({ save, isDirty })
</script>

<style lang="scss" scoped>
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: $spacing-md;

  @include tablet {
    grid-template-columns: 1fr;
  }
}

.position-edit__section + .position-edit__section {
  margin-top: $spacing-lg;
  padding-top: $spacing-lg;
  border-top: 1px solid var(--border-bold);
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 6px;

  &--full {
    grid-column: 1 / -1;
  }

  label {
    font-size: 13px;
    font-weight: 600;
    color: $text-secondary;
  }

  &__required {
    color: $error-color;
  }
}

.field-with-action {
  display: flex;
  gap: 4px;
  align-items: stretch;

  &__btn {
    flex-shrink: 0;
  }
}

.field-same-checkbox {
  margin-top: 6px;
  font-weight: 400;
  font-size: 12px;
}

.field-hint-inline {
  margin-left: 8px;
  font-size: 12px;
  color: $text-light;
}

// ponytail: 开关紧跟 label 文字旁边
.form-field--switch {
  label {
    display: inline-flex;
    align-items: center;
    gap: $spacing-xs;
  }

  .field-hint-inline {
    margin-left: 0;
  }
}

.poi-tag {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: 6px;
  padding: 0 6px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 500;
  color: #67c23a;
  background: rgba(103, 194, 58, 0.12);
}

.field-tip-icon {
  margin-left: 4px;
  color: $text-light;
  cursor: help;
  vertical-align: middle;

  &:hover {
    color: $primary-color;
  }
}

// ponytail: Outfit 可变字体 weight 400 笔画偏细，与中文回退字体粗细不一致致发虚；
// 编辑表单内输入框正文提到 600 对齐视觉粗细（方案 C：更实，仅作用于面试编辑页）
:deep(.n-input .n-input__input-el),
:deep(.n-input .n-input__textarea-el) {
  font-weight: 600;
}

// 截图附件区（JD / 福利待遇共用）
.img-attachments {
  margin-top: 6px;
  border: 1px dashed $border-glass;
  border-radius: $radius-md;
  padding: 8px;
  transition: border-color $transition-base, background $transition-base;

  &--dragover {
    border-color: $primary-color;
    background: var(--bg-secondary, rgba(0, 0, 0, 0.02));
  }

  &__list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  &__item {
    position: relative;
    width: 72px;
    height: 72px;
    border-radius: $radius-sm;
    overflow: visible; // 删除按钮要溢出右上角

    :deep(.n-image) {
      width: 72px;
      height: 72px;
      border-radius: $radius-sm;
      overflow: hidden;
    }
  }

  &__thumb {
    cursor: zoom-in;
  }

  &__remove {
    position: absolute;
    top: -6px;
    right: -6px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: none;
    background: var(--bg-primary);
    color: $text-light;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
    z-index: 2;
    transition: color $transition-base, background $transition-base;

    &:hover {
      color: $error-color;
      background: var(--bg-primary);
    }
  }

  &__add {
    width: 72px;
    height: 72px;
    border: 1px dashed $border-glass;
    border-radius: $radius-sm;
    background: transparent;
    color: $text-light;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    cursor: pointer;
    font-size: 11px;
    transition: border-color $transition-base, color $transition-base;

    &:hover {
      border-color: $primary-color;
      color: $primary-color;
    }
  }

  &__bar {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 6px;
  }

  &__hint {
    font-size: 11px;
    color: $text-light;
  }

  &__file-input {
    display: none;
  }
}
</style>
