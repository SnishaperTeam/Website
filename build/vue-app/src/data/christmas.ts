// 圣诞树共享数据：礼物图标（MingCute）、类型、我的树（localStorage）
export const CHRISTMAS_ITEMS = [
  'mingcute:star-topper-fill',
  'mingcute:bell-ringing-fill',
  'mingcute:candy-fill',
  'mingcute:gift-fill',
  'mingcute:sock-fill',
  'mingcute:snowflake-fill',
  'mingcute:light-snow-fill',
  'mingcute:heart-fill',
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
  name?: string | null
  revealAt: string
  revealed: boolean
  mine: boolean
  isAdmin?: boolean
  ornaments: ChristmasOrnament[]
}

export interface CreateTreeResult {
  code: string
  name?: string | null
  revealAt: string
}

export interface ChristmasAccount {
  id: string
  nickname: string
}

export interface MyTreeInfo {
  code: string
  name?: string | null
  revealAt: string
  createdAt: string
  ornaments: number
}

export interface AllTreeInfo {
  code: string
  name?: string | null
  creator: string
  createdAt: string
  revealAt: string
  ornaments: number
}

// 圣诞账号会话（独立于主站登录，仅昵称+密码）
const XMAS_TOKEN_KEY = 'christmas_token'
const XMAS_ACCOUNT_KEY = 'christmas_account'

export function xmasToken(): string {
  return localStorage.getItem(XMAS_TOKEN_KEY) || ''
}

export function xmasAccount(): ChristmasAccount | null {
  try {
    const raw = localStorage.getItem(XMAS_ACCOUNT_KEY)
    if (!raw) return null
    const obj = JSON.parse(raw) as Partial<ChristmasAccount>
    if (obj && typeof obj.id === 'string' && typeof obj.nickname === 'string') {
      return { id: obj.id, nickname: obj.nickname }
    }
    return null
  } catch {
    return null
  }
}

export function saveXmasSession(token: string, account: ChristmasAccount) {
  localStorage.setItem(XMAS_TOKEN_KEY, token)
  localStorage.setItem(XMAS_ACCOUNT_KEY, JSON.stringify(account))
}

export function clearXmasSession() {
  localStorage.removeItem(XMAS_TOKEN_KEY)
  localStorage.removeItem(XMAS_ACCOUNT_KEY)
}

export function xmasHeaders(): Record<string, string> {
  const token = xmasToken()
  return token ? { 'X-Christmas-Token': token } : {}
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

export function removeTreeMine(code: string) {
  localStorage.setItem(MINE_KEY, JSON.stringify(myTrees().filter((c) => c !== code)))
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
