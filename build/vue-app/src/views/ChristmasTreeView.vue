<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { useRoute } from 'vue-router'
import { apiRequest } from '@/composables/useSiteData'
import {
  CHRISTMAS_ITEMS,
  CHRISTMAS_ITEM_COLORS,
  formatRevealAt,
  markTreeMine,
  myTrees,
  removeTreeMine,
  xmasHeaders,
  type ChristmasOrnament,
  type ChristmasTreeData,
} from '@/data/christmas'
import { useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const code = computed(() => String(route.params.code || '').toLowerCase())

const loading = ref(true)
const notFound = ref(false)
const tree = ref<ChristmasTreeData | null>(null)
const isMine = ref(false)
const justCreated = route.query.new === '1'
const copied = ref(false)
const removing = ref('')

const now = ref(Date.now())
let timer = 0

const revealTime = computed(() => (tree.value ? new Date(tree.value.revealAt).getTime() : 0))
const revealed = computed(() => !!tree.value && tree.value.revealed)
const remaining = computed(() => {
  const diff = revealTime.value - now.value
  if (diff <= 0) return ''
  const days = Math.floor(diff / 86400_000)
  const hours = Math.floor((diff % 86400_000) / 3600_000)
  const minutes = Math.floor((diff % 3600_000) / 60_000)
  if (days > 0) return `${days} 天 ${hours} 小时`
  if (hours > 0) return `${hours} 小时 ${minutes} 分钟`
  return `${minutes} 分钟`
})

const hangForm = ref(false)
const nickname = ref('')
const message = ref('')
const pickedItem = ref(CHRISTMAS_ITEMS[0])
const submitting = ref(false)
const formError = ref('')
const hungOk = ref(false)

// 点击礼物展开详情
const ITEM_LABELS: Record<string, string> = {
  'mingcute:star-topper-fill': '星星',
  'mingcute:bell-ringing-fill': '铃铛',
  'mingcute:candy-fill': '糖果',
  'mingcute:gift-fill': '礼物盒',
  'mingcute:sock-fill': '圣诞袜',
  'mingcute:snowflake-fill': '雪花',
  'mingcute:light-snow-fill': '彩灯',
  'mingcute:heart-fill': '爱心',
}
const selected = ref<ChristmasOrnament | null>(null)

function toggleDetail(o: ChristmasOrnament) {
  selected.value = selected.value?.id === o.id ? null : o
}

function fmtTime(s?: string): string {
  if (!s) return ''
  const d = new Date(s.includes('T') ? s : s.replace(' ', 'T') + 'Z')
  return d.toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function load() {
  loading.value = true
  notFound.value = false
  try {
    tree.value = await apiRequest<ChristmasTreeData>(`/api/christmas/trees/${code.value}`, {
      headers: xmasHeaders(),
    })
    isMine.value = tree.value.mine || myTrees().includes(code.value)
  } catch {
    notFound.value = true
  } finally {
    loading.value = false
  }
}

// 树的主人或管理员删除整棵树
const deletingTree = ref(false)
async function deleteTree() {
  if (deletingTree.value || !tree.value) return
  if (!window.confirm('确定删除这棵圣诞树？树上的所有礼物和留言都会一起消失。')) return
  deletingTree.value = true
  try {
    await apiRequest(`/api/christmas/trees/${code.value}`, {
      method: 'DELETE',
      headers: xmasHeaders(),
    })
    removeTreeMine(code.value)
    router.push('/christmas')
  } catch (e) {
    window.alert(e instanceof Error ? e.message : '删除失败，请重试')
  } finally {
    deletingTree.value = false
  }
}

// 树的主人或管理员重命名
async function renameTree() {
  if (!tree.value) return
  const name = window.prompt('给这棵树起个名字（30 字以内，可留空清除）：', tree.value.name || '')
  if (name === null) return
  try {
    const data = await apiRequest<{ ok: boolean; name: string | null }>(`/api/christmas/trees/${code.value}`, {
      method: 'PATCH',
      headers: xmasHeaders(),
      body: JSON.stringify({ name: name.trim() }),
    })
    tree.value.name = data.name
  } catch (e) {
    window.alert(e instanceof Error ? e.message : '改名失败，请重试')
  }
}

// 树的主人撤下礼物
async function removeOrnament(id: string) {
  if (removing.value) return
  if (!window.confirm('把这枚礼物从树上撤下来？')) return
  removing.value = id
  try {
    await apiRequest(`/api/christmas/ornaments/${id}`, {
      method: 'DELETE',
      headers: xmasHeaders(),
    })
    if (tree.value) {
      tree.value.ornaments = tree.value.ornaments.filter((o) => o.id !== id)
    }
  } catch (e) {
    window.alert(e instanceof Error ? e.message : '撤下失败，请重试')
  } finally {
    removing.value = ''
  }
}

function hashCode(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return h
}

// 树冠轮廓：三层三角形（与 CSS 的 .xmas-tri-* 一致），容器 260x280
// 返回 y 高度处树冠的半宽（px）
function treeHalfWidthAt(y: number): number {
  let w = 0
  const seg = (y0: number, y1: number, half: number) => {
    if (y >= y0 && y <= y1) w = Math.max(w, half * ((y - y0) / (y1 - y0)))
  }
  seg(26, 102, 66)
  seg(88, 174, 90)
  seg(158, 250, 118)
  return w
}

function ornamentStyle(o: ChristmasOrnament) {
  const h = hashCode(o.id)
  // 19% 起：树冠顶端太窄放不下 20px 图标，从图标能完全落进三角形的最低点开始
  const top = 19 + (h % 67)
  const y = (top / 100) * 280
  const cover = treeHalfWidthAt(y)
  // 图标半宽约 10px + 摆动余量
  const usable = Math.max(0, cover - 12)
  const off = ((h >> 8) % 200) / 100 - 1
  const leftPx = 130 + off * usable
  return {
    left: `${(leftPx / 260) * 100}%`,
    top: `${top}%`,
    color: CHRISTMAS_ITEM_COLORS[h % CHRISTMAS_ITEM_COLORS.length],
    animationDelay: `${(h >> 4) % 20 / 10}s`,
  }
}

function itemColor(o: ChristmasOrnament): string {
  return CHRISTMAS_ITEM_COLORS[hashCode(o.id) % CHRISTMAS_ITEM_COLORS.length]
}

async function hangOrnament() {
  if (submitting.value) return
  if (!nickname.value.trim()) {
    formError.value = '请填写昵称'
    return
  }
  submitting.value = true
  formError.value = ''
  try {
    const data = await apiRequest<{ id: string; item: string }>(
      `/api/christmas/trees/${code.value}/ornaments`,
      {
        method: 'POST',
        body: JSON.stringify({
          nickname: nickname.value.trim(),
          item: pickedItem.value,
          message: message.value.trim(),
        }),
      },
    )
    if (tree.value) {
      const ornament: ChristmasOrnament = { id: data.id, item: data.item, createdAt: new Date().toISOString() }
      if (tree.value.revealed) {
        ornament.nickname = nickname.value.trim()
        ornament.message = message.value.trim()
      }
      tree.value.ornaments.push(ornament)
    }
    nickname.value = ''
    message.value = ''
    hungOk.value = true
    setTimeout(() => { hungOk.value = false }, 4000)
  } catch (e) {
    formError.value = e instanceof Error ? e.message : '挂礼物失败，请重试'
  } finally {
    submitting.value = false
  }
}

async function copyShare() {
  const link = `${location.origin}/christmas/${code.value}`
  try {
    await navigator.clipboard.writeText(link)
    copied.value = true
  } catch {
    window.prompt('复制下面的链接分享给朋友：', link)
    return
  }
  setTimeout(() => { copied.value = false }, 2500)
}

onMounted(async () => {
  if (justCreated) markTreeMine(code.value)
  isMine.value = myTrees().includes(code.value)
  timer = window.setInterval(() => { now.value = Date.now() }, 30_000)
  await load()
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <div class="xmas-page">
    <div class="xmas-snow" aria-hidden="true">
      <span v-for="n in 18" :key="n" class="xmas-flake" :style="{ left: (n * 5.4) % 100 + '%', animationDelay: (n % 9) + 's', animationDuration: 7 + (n % 5) + 's' }">
        <Icon icon="mingcute:snowflake-fill" width="14" />
      </span>
    </div>

    <main class="xmas-main">
      <div class="xmas-topbar">
        <RouterLink to="/christmas" class="xmas-back">
          <Icon icon="mingcute:arrow-left-line" width="16" /> 种树 / 找树
        </RouterLink>
        <span v-if="isMine" class="xmas-badge"><Icon icon="mingcute:tree-fill" width="14" /> 我的圣诞树</span>
      </div>

      <div v-if="justCreated" class="xmas-banner">
        <Icon icon="mingcute:celebrate-fill" width="18" />
        树种好啦！把链接分享给朋友，等他们挂上想说的话。
      </div>

      <template v-if="loading">
        <p class="xmas-loading">正在去找这棵树…</p>
      </template>

      <template v-else-if="notFound || !tree">
        <div class="xmas-card xmas-center">
          <Icon icon="mingcute:tree-fill" width="40" class="xmas-empty-icon" />
          <p class="xmas-empty-title">没有找到这棵圣诞树</p>
          <p class="xmas-hint">编码可能抄错了，去问朋友再要一次吧。</p>
          <RouterLink to="/christmas" class="xmas-btn xmas-btn-green">回去看看</RouterLink>
        </div>
      </template>

      <template v-else>
        <section class="xmas-card xmas-tree-card">
          <div class="xmas-code-row">
            <span class="xmas-code-label">树编码</span>
            <span class="xmas-code-value">{{ tree.code }}</span>
            <button
              v-if="tree.mine || tree.isAdmin"
              class="xmas-share"
              title="重命名"
              @click="renameTree"
            >
              <Icon icon="mingcute:edit-2-line" width="14" />
              {{ tree.name || '起名字' }}
            </button>
            <button class="xmas-share" @click="copyShare">
              <Icon :icon="copied ? 'mingcute:check-fill' : 'mingcute:share-forward-line'" width="15" />
              {{ copied ? '已复制' : '分享链接' }}
            </button>
          </div>
          <p v-if="tree.name" class="xmas-tree-name">
            <Icon icon="mingcute:tag-line" width="15" /> {{ tree.name }}
          </p>
          <button
            v-if="(tree.mine || tree.isAdmin) && !deletingTree"
            class="xmas-tree-delete"
            @click="deleteTree"
          >
            <Icon icon="mingcute:delete-2-fill" width="15" /> 删除这棵树
          </button>

          <div class="xmas-tree">
            <Icon icon="mingcute:star-topper-fill" width="34" class="xmas-star" />
            <div class="xmas-tri xmas-tri-1"></div>
            <div class="xmas-tri xmas-tri-2"></div>
            <div class="xmas-tri xmas-tri-3"></div>
            <div class="xmas-trunk"></div>
            <span
              v-for="o in tree.ornaments"
              :key="o.id"
              class="xmas-ornament"
              :class="{ 'xmas-ornament-on': selected?.id === o.id }"
              :style="ornamentStyle(o)"
              :title="revealed ? o.nickname : undefined"
              @click="toggleDetail(o)"
            >
              <Icon :icon="o.item" width="20" />
              <button
                v-if="isMine"
                class="xmas-ornament-del"
                :disabled="removing === o.id"
                title="撤下礼物"
                @click.stop="removeOrnament(o.id)"
              >
                <Icon icon="mingcute:close-fill" width="10" />
              </button>
            </span>
          </div>

          <div v-if="selected" class="xmas-detail">
            <span class="xmas-detail-icon" :style="{ color: itemColor(selected) }">
              <Icon :icon="selected.item" width="22" />
            </span>
            <div class="xmas-detail-body">
              <p class="xmas-detail-line">
                <b>{{ selected.nickname || '神秘朋友' }}</b>
                挂了一件{{ ITEM_LABELS[selected.item] || '礼物' }}
              </p>
              <p class="xmas-detail-time">{{ fmtTime(selected.createdAt) }} 挂上</p>
              <p v-if="revealed" class="xmas-detail-msg">
                “{{ selected.message || '什么也没说，只是悄悄挂了件礼物' }}”
              </p>
              <p v-else class="xmas-detail-locked">
                <Icon icon="mingcute:lock-line" width="14" />
                想说的话平安夜 20:00 揭晓
              </p>
            </div>
            <button class="xmas-detail-close" title="收起" @click="selected = null">
              <Icon icon="mingcute:close-fill" width="14" />
            </button>
          </div>

          <p class="xmas-count">
            <Icon icon="mingcute:gift-line" width="16" />
            已经挂了 {{ tree.ornaments.length }} 件礼物
          </p>

          <div v-if="!revealed" class="xmas-locked">
            <Icon icon="mingcute:lock-line" width="18" />
            <span>
              平安夜 20:00 揭晓所有悄悄话（{{ formatRevealAt(tree.revealAt) }}）
              <template v-if="remaining"> · 还有 {{ remaining }}</template>
            </span>
          </div>
          <div v-else class="xmas-unlocked">
            <Icon icon="mingcute:lock-open-line" width="18" />
            <span>平安夜到啦！下面的悄悄话可以看了。</span>
          </div>
        </section>

        <section class="xmas-card">
          <h2 class="xmas-card-title" style="cursor:pointer;" @click="hangForm = !hangForm">
            <Icon :icon="hangForm ? 'mingcute:close-circle-line' : 'mingcute:gift-fill'" width="20" />
            {{ hangForm ? '收起来' : '挂一件礼物' }}
          </h2>
          <template v-if="hangForm">
            <p class="xmas-hint">留言会在平安夜 20:00 和其他礼物一起揭晓，现在谁都看不到哦。</p>
            <label class="xmas-label">昵称 <em>*</em></label>
            <input v-model="nickname" class="xmas-input" maxlength="30" placeholder="怎么称呼你？">
            <label class="xmas-label">挑一件礼物挂上去</label>
            <div class="xmas-picker">
              <button
                v-for="item in CHRISTMAS_ITEMS"
                :key="item"
                type="button"
                class="xmas-pick"
                :class="{ 'xmas-pick-on': pickedItem === item }"
                @click="pickedItem = item"
              >
                <Icon :icon="item" width="22" />
              </button>
            </div>
            <label class="xmas-label">想说的话（可以不填）</label>
            <textarea v-model="message" class="xmas-input xmas-textarea" maxlength="200" rows="3" placeholder="写给树的主人…"></textarea>
            <p v-if="formError" class="xmas-error">{{ formError }}</p>
            <button class="xmas-btn xmas-btn-primary" :disabled="submitting" @click="hangOrnament">
              <Icon icon="mingcute:gift-fill" width="18" />
              {{ submitting ? '正在挂…' : '挂上去' }}
            </button>
          </template>
          <p v-else class="xmas-hint" style="margin:0; cursor:pointer; text-decoration:underline;" @click="hangForm = true">
            也想送一句祝福？点这里挂一件小礼物。
          </p>
          <p v-if="hungOk" class="xmas-ok"><Icon icon="mingcute:check-circle-fill" width="16" /> 挂好啦，平安夜见！</p>
        </section>

        <section v-if="revealed && tree.ornaments.length" class="xmas-card">
          <h2 class="xmas-card-title"><Icon icon="mingcute:message-2-line" width="20" /> 挂在树上的悄悄话</h2>
          <ul class="xmas-wall">
            <li v-for="o in tree.ornaments" :key="o.id" class="xmas-wall-item">
              <span class="xmas-wall-icon" :style="{ color: itemColor(o) }">
                <Icon :icon="o.item" width="20" />
              </span>
              <div>
                <p class="xmas-wall-nick">{{ o.nickname }}</p>
                <p class="xmas-wall-msg">{{ o.message || '（什么也没说，只是悄悄挂了件礼物）' }}</p>
              </div>
              <button
                v-if="isMine"
                class="xmas-wall-del"
                :disabled="removing === o.id"
                title="撤下礼物"
                @click="removeOrnament(o.id)"
              >
                <Icon icon="mingcute:delete-2-line" width="15" />
              </button>
            </li>
          </ul>
        </section>

        <section v-else-if="tree.ornaments.length" class="xmas-card">
          <h2 class="xmas-card-title"><Icon icon="mingcute:eye-off-line" width="20" /> 谁挂了什么？</h2>
          <p class="xmas-hint" style="margin:0">
            树上已经有 {{ tree.ornaments.length }} 件礼物了，但昵称和留言都要等平安夜 20:00 才揭晓。
          </p>
        </section>
      </template>
    </main>
  </div>
</template>

<style scoped>
.xmas-page {
  min-height: calc(100vh - 52px);
  background: linear-gradient(180deg, #fff8ec 0%, #fdeede 55%, #f7e0cd 100%);
  color: #5b4636;
  font-family: 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  position: relative;
  overflow: hidden;
  padding: 32px 16px 64px;
}
.xmas-snow { position: absolute; inset: 0; pointer-events: none; z-index: 0; }
.xmas-flake {
  position: absolute;
  top: -24px;
  color: rgba(255, 255, 255, 0.9);
  animation: xmas-fall linear infinite;
}
@keyframes xmas-fall {
  0% { transform: translateY(0); opacity: 0.9; }
  100% { transform: translateY(70vh); opacity: 0.2; }
}
.xmas-main { max-width: 560px; margin: 0 auto; position: relative; z-index: 1; }
.xmas-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.xmas-back {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #8a6f58;
  text-decoration: none;
  font-size: 14px;
}
.xmas-back:hover { color: #5b4636; }
.xmas-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #3e7d5a;
  color: #fff;
  font-size: 12px;
  padding: 5px 12px;
  border-radius: 999px;
}
.xmas-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff3d6;
  border: 1px solid #ecd9a8;
  color: #8a6420;
  border-radius: 14px;
  padding: 12px 16px;
  font-size: 14px;
  margin-bottom: 16px;
}
.xmas-card {
  background: #fffdf8;
  border: 1px solid #f0e0c8;
  border-radius: 20px;
  box-shadow: 0 10px 30px rgba(140, 90, 40, 0.12);
  padding: 24px;
  margin-bottom: 20px;
}
.xmas-center { text-align: center; padding: 40px 24px; }
.xmas-empty-icon { color: #cfd8cf; }
.xmas-empty-title { font-size: 17px; color: #5b4636; margin: 12px 0 4px; }
.xmas-loading { text-align: center; color: #a58a6f; padding: 60px 0; }
.xmas-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 17px;
  margin: 0 0 10px;
  color: #3e7d5a;
  cursor: pointer;
}
.xmas-hint { font-size: 13px; color: #a58a6f; margin: 0 0 14px; line-height: 1.8; }
.xmas-code-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
}
.xmas-code-label { font-size: 13px; color: #a58a6f; }
.xmas-code-value {
  font-size: 18px;
  letter-spacing: 0.25em;
  color: #b0433b;
  font-weight: 600;
  text-transform: lowercase;
}
.xmas-share {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid #e8d5bd;
  background: #f6ead6;
  color: #7c5a3a;
  border-radius: 999px;
  padding: 7px 14px;
  font-size: 13px;
  cursor: pointer;
  font-family: inherit;
}
.xmas-share:hover { background: #f0dfc2; }
.xmas-tree {
  width: 260px;
  height: 280px;
  margin: 0 auto;
  position: relative;
  filter: drop-shadow(0 10px 20px rgba(62, 125, 90, 0.3));
}
.xmas-star {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  color: #d4a24e;
  z-index: 3;
  animation: xmas-glow 2.4s ease-in-out infinite;
}
@keyframes xmas-glow {
  0%, 100% { filter: drop-shadow(0 0 2px rgba(212, 162, 78, 0.6)); }
  50% { filter: drop-shadow(0 0 10px rgba(212, 162, 78, 0.95)); }
}
.xmas-tri {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-style: solid;
  border-color: transparent;
}
.xmas-tri-1 { top: 26px; border-width: 0 66px 76px 66px; border-bottom-color: #3e7d5a; }
.xmas-tri-2 { top: 88px; border-width: 0 90px 86px 90px; border-bottom-color: #2f6647; }
.xmas-tri-3 { top: 158px; border-width: 0 118px 92px 118px; border-bottom-color: #27563c; }
.xmas-trunk {
  position: absolute;
  top: 250px;
  left: 50%;
  transform: translateX(-50%);
  width: 22px;
  height: 28px;
  background: #8d5a3b;
  border-radius: 0 0 6px 6px;
}
.xmas-ornament {
  position: absolute;
  transform: translate(-50%, -50%);
  z-index: 2;
  animation: xmas-hang 3s ease-in-out infinite;
  filter: drop-shadow(0 2px 4px rgba(90, 60, 30, 0.3));
}
.xmas-ornament-del {
  position: absolute;
  top: -7px;
  right: -9px;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  border: none;
  background: #c94f43;
  color: #fff;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  font-family: inherit;
}
.xmas-ornament-del:hover { background: #a83a30; }
.xmas-ornament { cursor: pointer; }
.xmas-ornament-on { filter: drop-shadow(0 0 6px rgba(212, 162, 78, 0.9)); }
.xmas-detail {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  background: #faf3e4;
  border: 1px solid #ecd9b8;
  border-radius: 14px;
  padding: 14px 16px;
  margin-top: 14px;
}
.xmas-detail-icon {
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #fffdf8;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.xmas-detail-body { flex: 1; min-width: 0; }
.xmas-detail-line { margin: 0 0 4px; font-size: 14px; color: #5b4636; }
.xmas-detail-line b { color: #3e7d5a; }
.xmas-detail-time { margin: 0 0 4px; font-size: 12px; color: #b3997d; }
.xmas-detail-msg { margin: 0; font-size: 14px; color: #8a6f58; line-height: 1.7; }
.xmas-detail-locked {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin: 0;
  font-size: 12px;
  color: #b3997d;
  background: #f6ead6;
  border-radius: 999px;
  padding: 4px 10px;
}
.xmas-detail-close {
  border: none;
  background: none;
  color: #c9b394;
  cursor: pointer;
  padding: 2px;
  font-family: inherit;
}
.xmas-detail-close:hover { color: #c94f43; }
.xmas-ornament-del:disabled { opacity: 0.5; cursor: not-allowed; }
@keyframes xmas-hang {
  0%, 100% { transform: translate(-50%, -50%) rotate(-4deg); }
  50% { transform: translate(-50%, -50%) rotate(4deg); }
}
.xmas-tree-name {
  display: flex;
  align-items: center;
  gap: 6px;
  justify-content: center;
  font-size: 17px;
  color: #b0433b;
  font-family: Georgia, 'Songti SC', 'SimSun', serif;
  margin: 0 0 6px;
}
.xmas-tree-delete {
  display: block;
  margin: 0 auto 4px;
  border: 1px solid #f2cfc8;
  background: #fdeee9;
  color: #c94f43;
  border-radius: 999px;
  padding: 6px 16px;
  font-size: 12px;
  cursor: pointer;
  font-family: inherit;
}
.xmas-tree-delete:hover { background: #fadfd8; }
.xmas-count {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #7c5a3a;
  font-size: 14px;
  margin: 20px 0 14px;
}
.xmas-locked, .xmas-unlocked {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  border-radius: 14px;
  padding: 12px 16px;
  font-size: 13px;
  line-height: 1.7;
}
.xmas-locked { background: #f6ead6; color: #8a6f58; }
.xmas-unlocked { background: #e8f2e4; color: #3e7d5a; }
.xmas-label {
  display: block;
  font-size: 13px;
  color: #7c5a3a;
  margin: 14px 0 6px;
}
.xmas-label em { color: #c94f43; font-style: normal; }
.xmas-input {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #e8d5bd;
  border-radius: 12px;
  padding: 11px 16px;
  font-size: 15px;
  background: #fffbf2;
  color: #5b4636;
  outline: none;
  font-family: inherit;
}
.xmas-input:focus { border-color: #d4a24e; }
.xmas-textarea { resize: vertical; }
.xmas-picker { display: flex; flex-wrap: wrap; gap: 10px; }
.xmas-pick {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  border: 2px solid #f0e0c8;
  background: #fffbf2;
  color: #8a6f58;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
  font-family: inherit;
}
.xmas-pick:hover { border-color: #d4a24e; }
.xmas-pick-on {
  border-color: #c94f43;
  background: #fdeee9;
  color: #c94f43;
  transform: translateY(-2px);
}
.xmas-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: none;
  border-radius: 999px;
  padding: 12px 26px;
  font-size: 15px;
  color: #fff;
  cursor: pointer;
  margin-top: 16px;
  transition: transform 0.15s ease;
  text-decoration: none;
  font-family: inherit;
}
.xmas-btn:hover { transform: translateY(-2px); }
.xmas-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }
.xmas-btn-primary {
  background: linear-gradient(135deg, #c94f43, #b0433b);
  box-shadow: 0 6px 16px rgba(201, 79, 67, 0.35);
}
.xmas-btn-green {
  background: linear-gradient(135deg, #3e7d5a, #2f6647);
  box-shadow: 0 6px 16px rgba(62, 125, 90, 0.3);
  margin-top: 14px;
}
.xmas-error { color: #c94f43; font-size: 13px; margin: 10px 0 0; }
.xmas-ok {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #3e7d5a;
  font-size: 14px;
  margin: 12px 0 0;
}
.xmas-wall { list-style: none; margin: 0; padding: 0; }
.xmas-wall-item {
  display: flex;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px dashed #f0e0c8;
}
.xmas-wall-del {
  margin-left: auto;
  align-self: flex-start;
  border: none;
  background: none;
  color: #c9b394;
  cursor: pointer;
  padding: 4px;
  border-radius: 8px;
  font-family: inherit;
}
.xmas-wall-del:hover { color: #c94f43; background: #fdeee9; }
.xmas-wall-del:disabled { opacity: 0.5; cursor: not-allowed; }
.xmas-wall-item:last-child { border-bottom: none; }
.xmas-wall-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: #f6ead6;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.xmas-wall-nick { margin: 0 0 4px; font-size: 14px; font-weight: 600; color: #5b4636; }
.xmas-wall-msg { margin: 0; font-size: 14px; color: #8a6f58; line-height: 1.7; }
</style>
