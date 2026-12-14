// 圣诞树共享数据：礼物图标（iconify）、类型、我的树（localStorage）
export const CHRISTMAS_ITEMS = [
  'mdi:star-four-points',
  'mdi:bell',
  'mdi:candy',
  'mdi:gift',
  'mdi:sock',
  'mdi:snowflake',
  'mdi:lightbulb-on',
  'mdi:heart',
]

export const CHRISTMAS_ITEM_COLORS = ['#c94f43', '#d4a24e', '#3e7d5a', '#b8674f', '#7c9a5b', '#c9793f']

export interface ChristmasOrnament {
  id: string
  item: string
  nickname?: string
  message?: string
  createdAt?: string
}

export interface ChristmasTreeData {
  code: string
  revealAt: string
  revealed: boolean
  ornaments: ChristmasOrnament[]
}

export interface CreateTreeResult {
  code: string
  revealAt: string
}

const MINE_KEY = 'christmas_mine'

export function myTrees(): string[] {
  try {
    const raw = localStorage.getItem(MINE_KEY)
    const list = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(list) ? list.filter((c): c is string => typeof c === 'string') : []
  } catch {
    return []
  }
}

export function markTreeMine(code: string) {
  const list = myTrees()
  if (!list.includes(code)) list.push(code)
  localStorage.setItem(MINE_KEY, JSON.stringify(list))
}

export function formatRevealAt(iso: string): string {
  return new Date(iso).toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
