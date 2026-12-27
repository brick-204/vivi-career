/**
 * 「下一面」倒计时 composable。
 *
 * 卡片对当前轮次倒计时，横幅对最近的未来轮次倒计时。
 * 抽自 InterviewCard，供面试横幅复用——倒计时是纯展示逻辑，一处实现两处调用。
 *
 * 紧迫度分档（urgencyLevel）：
 *   - far    >72 小时，蓝色，仅卡片显示
 *   - near   24–72 小时，橙色
 *   - urgent 不足 24 小时，红色 + 脉冲
 *   - null   无未来轮次或已过期
 */
import { computed, onUnmounted, ref } from 'vue'
import type { Interview, InterviewRound } from '@/types/interview'

export type UrgencyLevel = 'far' | 'near' | 'urgent' | null

const HOUR_MS = 3_600_000

/**
 * NextRound 由「interviews 列表 + nowTs」共同驱动：
 *
 * 背景 bug：原实现 interview = ongoingInterviews[0]（store 排序依赖 Date.now()），
 * 但 computed 不因 Date.now() 重算，时间流逝不会触发重排。跨过一场面试后，
 * ongoingInterviews[0] 仍是已过期那条，nextRound 找不到未来轮次 → 返回 null → 横幅消失，
 * 不会顺延到下一场（刷新浏览器才恢复）。
 *
 * 根因：所有"按时间选最近待面"的判定都必须挂在 nowTs 这个每秒 tick 的响应式源上，
 * 不能用 Date.now()。
 */
export function useNextRoundCountdown(
  getInterviews: () => Interview | Interview[] | null | undefined,
  placement: 'card' | 'banner',
) {
  const nowTs = ref(Date.now())
  // ponytail: 只要有进行中面试就起定时器（不用 nextRound 有值才起——否则跨场时若当前
  //           nextRound 已为 null，定时器被 stop，19 号临近时不会自动恢复/重选）
  const timer = setInterval(() => { nowTs.value = Date.now() }, 1000)
  onUnmounted(() => clearInterval(timer))

  // 卡片只提醒最后一轮，横幅在进行中的面试里按时间选择轮次。
  const next = computed(() => {
    const now = nowTs.value
    const list = getInterviews()
    const arr: Interview[] = Array.isArray(list) ? list : list ? [list] : []
    let bestIv: Interview | null = null
    let bestRound: InterviewRound | null = null
    let bestTs = Infinity
    for (const iv of arr) {
      if (placement === 'banner' && iv.status !== 'interviewing') continue
      const rounds = placement === 'card' ? iv.rounds.slice(-1) : iv.rounds
      for (const round of rounds) {
        if (!round.scheduledAt || (placement === 'card' && round.status !== 'pending')) continue
        const scheduledTs = new Date(round.scheduledAt).getTime()
        if (scheduledTs > now && scheduledTs < bestTs) {
          bestTs = scheduledTs
          bestIv = iv
          bestRound = round
        }
      }
    }
    return { interview: bestIv, round: bestRound }
  })
  const nextRound = computed<InterviewRound | null>(() => next.value.round)
  /** 选中的整场面试（横幅/卡片展示公司名等），随 nowTs 重算 */
  const interview = computed<Interview | null>(() => next.value.interview)

  /** 下一面距现在的毫秒差；无未来轮次 / 已过期返回 null */
  const diffMs = computed<number | null>(() => {
    const r = nextRound.value
    if (!r?.scheduledAt) return null
    const diff = new Date(r.scheduledAt).getTime() - nowTs.value
    return diff > 0 ? diff : null
  })

  /** 倒计时文本：N天 HH:MM:SS 或 HH:MM:SS */
  const countdownText = computed(() => {
    const diff = diffMs.value
    if (diff === null) return ''
    let rest = diff
    const days = Math.floor(rest / 86_400_000); rest -= days * 86_400_000
    const hours = Math.floor(rest / HOUR_MS); rest -= hours * HOUR_MS
    const mins = Math.floor(rest / 60_000); rest -= mins * 60_000
    const secs = Math.floor(rest / 1000)
    const pad = (n: number) => n.toString().padStart(2, '0')
    return days > 0
      ? `${days}天 ${pad(hours)}:${pad(mins)}:${pad(secs)}`
      : `${pad(hours)}:${pad(mins)}:${pad(secs)}`
  })

  const urgencyLevel = computed<UrgencyLevel>(() => {
    const diff = diffMs.value
    if (diff === null) return null
    if (diff > 72 * HOUR_MS) return 'far'
    if (diff >= 24 * HOUR_MS) return 'near'
    return 'urgent'
  })

  return { nextRound, interview, countdownText, urgencyLevel }
}
