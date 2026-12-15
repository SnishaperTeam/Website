<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { apiRequest } from '@/composables/useSiteData'
import { useAuth } from '@/composables/useAuth'
import {
  clearXmasSession,
  markTreeMine,
  myTrees,
  saveXmasSession,
  xmasAccount,
  xmasHeaders,
  xmasToken,
  type AllTreeInfo,
  type ChristmasAccount,
  type CreateTreeResult,
  type MyTreeInfo,
} from '@/data/christmas'
import { useRouter } from 'vue-router'

const router = useRouter()
const { user } = useAuth()

const creating = ref(false)
const createError = ref('')
const codeInput = ref('')
const codeError = ref('')
const mine = ref<string[]>([])
const serverTrees = ref<MyTreeInfo[]>([])
const allTrees = ref<AllTreeInfo[]>([])
const treeNameInput = ref('')
const listSearch = ref('')

const filteredTrees = computed(() => {
  const q = listSearch.value.trim().toLowerCase()
  if (!q) return allTrees.value
  return allTrees.value.filter((t) =>
    t.code.toLowerCase().includes(q) ||
    (t.name || '').toLowerCase().includes(q) ||
    t.creator.toLowerCase().includes(q),
  )
})

async function loadAllTrees() {
  try {
    const data = await apiRequest<{ trees: AllTreeInfo[] }>('/api/christmas/trees')
    allTrees.value = data.trees || []
  } catch {
    allTrees.value = []
  }
}

function formatTime(iso: string): string {
  return new Date(iso.replace(' ', 'T') + (iso.includes('Z') ? '' : 'Z')).toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 圣诞账号（昵称+密码，独立于主站登录）
const account = ref<ChristmasAccount | null>(xmasAccount())
const authMode = ref<'register' | 'login'>('register')
const accNickname = ref('')
const accPassword = ref('')
const accError = ref('')
const accBusy = ref(false)

const treeEntries = computed(() => {
  const seen = new Set<string>()
  const entries: { code: string; name?: string | null; localOnly: boolean }[] = []
  for (const t of serverTrees.value) {
    if (!seen.has(t.code)) {
      seen.add(t.code)
      entries.push({ code: t.code, name: t.name, localOnly: false })
    }
  }
  for (const code of mine.value) {
    if (!seen.has(code)) {
      seen.add(code)
      entries.push({ code, localOnly: true })
    }
  }
  return entries
})

function refreshMine() {
  mine.value = myTrees()
}

async function loadServerTrees() {
  if (!user.value && !xmasToken()) {
    serverTrees.value = []
    return
  }
  try {
    const data = await apiRequest<{ trees: MyTreeInfo[] }>('/api/christmas/my-trees', {
      headers: xmasHeaders(),
    })
    serverTrees.value = data.trees || []
  } catch {
    serverTrees.value = []
  }
}

// 主站已登录且还有圣诞账号会话 → 数据合并到主站，之后不再需要圣诞会话
async function autoLink() {
  if (!user.value || !xmasToken()) return
  try {
    await apiRequest('/api/christmas/auth/link', { method: 'POST', headers: xmasHeaders() })
    clearXmasSession()
    account.value = null
  } catch {
    /* 绑定失败不影响使用，下次再试 */
  }
  await loadServerTrees()
}

watch(user, (u) => {
  if (u) void autoLink()
  else void loadServerTrees()
}, { immediate: true })

async function submitAccount() {
  if (accBusy.value) return
  accError.value = ''
  accBusy.value = true
  try {
    const path = authMode.value === 'register'
      ? '/api/christmas/auth/register'
      : '/api/christmas/auth/login'
    const data = await apiRequest<{ token: string; account: ChristmasAccount }>(path, {
      method: 'POST',
      body: JSON.stringify({ nickname: accNickname.value.trim(), password: accPassword.value }),
    })
    saveXmasSession(data.token, data.account)
    account.value = data.account
    accNickname.value = ''
    accPassword.value = ''
    await loadServerTrees()
  } catch (e) {
    accError.value = e instanceof Error ? e.message : '操作失败，请重试'
  } finally {
    accBusy.value = false
  }
}

function logoutXmas() {
  clearXmasSession()
  account.value = null
  void loadServerTrees()
}

async function createTree() {
  if (creating.value) return
  creating.value = true
  createError.value = ''
  try {
    const name = treeNameInput.value.trim()
    const data = await apiRequest<CreateTreeResult>('/api/christmas/trees', {
      method: 'POST',
      headers: xmasHeaders(),
      body: JSON.stringify(name ? { name } : {}),
    })
    markTreeMine(data.code)
    treeNameInput.value = ''
    router.push(`/christmas/${data.code}?new=1`)
  } catch (e) {
    createError.value = e instanceof Error ? e.message : '创建失败，请重试'
  } finally {
    creating.value = false
  }
}

function goTree() {
  const code = codeInput.value.trim().toLowerCase()
  if (!/^[a-z0-9]{6}$/.test(code)) {
    codeError.value = '请输入 6 位树编码'
    return
  }
  codeError.value = ''
  router.push(`/christmas/${code}`)
}

onMounted(() => {
  refreshMine()
  void loadAllTrees()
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
      <header class="xmas-hero">
        <div class="xmas-hero-tree">
          <Icon icon="mingcute:star-topper-fill" width="34" class="xmas-star" />
          <div class="xmas-tri xmas-tri-1"></div>
          <div class="xmas-tri xmas-tri-2"></div>
          <div class="xmas-tri xmas-tri-3"></div>
          <div class="xmas-trunk"></div>
        </div>
        <h1 class="xmas-title">圣诞树</h1>
        <p class="xmas-sub">
          种一棵圣诞树，把链接分享给朋友，让他们挂上一个小礼物和想说的话。<br>
          平安夜 20:00，所有的悄悄话一起揭晓。
        </p>
      </header>

      <section class="xmas-card">
        <h2 class="xmas-card-title"><Icon icon="mingcute:user-2-line" width="20" /> 圣诞账号</h2>
        <template v-if="user">
          <p class="xmas-hint" style="margin:0">
            已登录主站（{{ user.nickname }}），新种的树会自动存进你的账号，个人主页也能看到。
          </p>
        </template>
        <template v-else-if="account">
          <p class="xmas-hint" style="margin:0">
            当前圣诞账号：<b>{{ account.nickname }}</b>，种下的树会保存在账号里。
          </p>
          <button class="xmas-btn xmas-btn-plain" @click="logoutXmas">
            <Icon icon="mingcute:exit-line" width="16" /> 退出圣诞账号
          </button>
        </template>
        <template v-else>
          <p class="xmas-hint">注册只需昵称和密码，不需要邮箱。不注册也能玩，树会先记在这台设备上。</p>
          <input v-model="accNickname" class="xmas-input xmas-stack" maxlength="20" placeholder="昵称">
          <input
            v-model="accPassword"
            class="xmas-input xmas-stack"
            type="password"
            maxlength="72"
            placeholder="密码（至少 6 位）"
            @keyup.enter="submitAccount"
          >
          <div class="xmas-row">
            <button class="xmas-btn xmas-btn-primary" :disabled="accBusy" @click="submitAccount">
              <Icon :icon="authMode === 'register' ? 'mingcute:leaf-fill' : 'mingcute:arrow-right-line'" width="16" />
              {{ accBusy ? '请稍候…' : authMode === 'register' ? '注册并登录' : '登录' }}
            </button>
            <button type="button" class="xmas-linklike" @click="authMode = authMode === 'register' ? 'login' : 'register'">
              {{ authMode === 'register' ? '已有账号？去登录' : '没有账号？去注册' }}
            </button>
          </div>
          <p v-if="accError" class="xmas-error">{{ accError }}</p>
        </template>
      </section>

      <section class="xmas-card">
        <h2 class="xmas-card-title"><Icon icon="mingcute:tree-fill" width="20" /> 种一棵新树</h2>
        <template v-if="user || account">
          <p class="xmas-hint">种下的树会存进你当前登录的账号。可以起个名字（可不填）。</p>
          <input v-model="treeNameInput" class="xmas-input xmas-stack" maxlength="30" placeholder="树名称，如「小镇圣诞树」">
          <button class="xmas-btn xmas-btn-primary" :disabled="creating" @click="createTree">
            <Icon icon="mingcute:gift-fill" width="18" />
            {{ creating ? '正在种树…' : '创建我的圣诞树' }}
          </button>
          <p v-if="createError" class="xmas-error">{{ createError }}</p>
        </template>
        <template v-else>
          <p class="xmas-hint">
            需要先登录才能种树：<RouterLink to="/auth">登录主站账号</RouterLink>
            ，或在上方用昵称 + 密码注册一个圣诞账号。
          </p>
        </template>
      </section>

      <section class="xmas-card">
        <h2 class="xmas-card-title"><Icon icon="mingcute:eye-line" width="20" /> 去看一棵树</h2>
        <p class="xmas-hint">输入朋友分享给你的 6 位树编码。</p>
        <div class="xmas-row">
          <input
            v-model="codeInput"
            class="xmas-input xmas-code"
            maxlength="6"
            placeholder="如 a3k9xz"
            @keyup.enter="goTree"
          >
          <button class="xmas-btn xmas-btn-green" @click="goTree">
            <Icon icon="mingcute:tree-fill" width="16" /> 进入
          </button>
        </div>
        <p v-if="codeError" class="xmas-error">{{ codeError }}</p>
      </section>

      <section v-if="treeEntries.length" class="xmas-card">
        <h2 class="xmas-card-title"><Icon icon="mingcute:bookmark-line" width="20" /> 我的圣诞树</h2>
        <ul class="xmas-mine">
          <li v-for="entry in treeEntries" :key="entry.code">
            <RouterLink :to="`/christmas/${entry.code}`" class="xmas-mine-link">
              <Icon icon="mingcute:tree-fill" width="16" /> {{ entry.name || entry.code }}
            </RouterLink>
            <span v-if="entry.localOnly" class="xmas-local-tag">仅本机</span>
          </li>
        </ul>
      </section>

      <section v-if="allTrees.length" class="xmas-card">
        <h2 class="xmas-card-title"><Icon icon="mingcute:tree-2-fill" width="20" /> 所有圣诞树</h2>
        <input v-model="listSearch" class="xmas-input xmas-stack" maxlength="30" placeholder="搜索名称 / 编码 / 创建者">
        <ul class="xmas-all">
          <li v-for="t in filteredTrees" :key="t.code">
            <RouterLink :to="`/christmas/${t.code}`" class="xmas-all-link">
              <span class="xmas-all-code">
                <Icon icon="mingcute:tree-fill" width="15" />
                {{ t.name || t.code }}
              </span>
              <span class="xmas-all-meta">
                <b>{{ t.creator }}</b> · {{ t.name ? t.code + ' · ' : '' }}{{ formatTime(t.createdAt) }} · {{ t.ornaments }} 件礼物
              </span>
            </RouterLink>
          </li>
          <li v-if="!filteredTrees.length" class="xmas-all-empty">没有匹配的圣诞树</li>
        </ul>
      </section>

      <footer class="xmas-footer">平安夜 · 12 月 24 日 20:00 揭晓所有留言</footer>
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
  padding: 48px 16px 64px;
}
.xmas-snow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}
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
.xmas-main {
  max-width: 560px;
  margin: 0 auto;
  position: relative;
  z-index: 1;
}
.xmas-hero {
  text-align: center;
  margin-bottom: 32px;
}
.xmas-hero-tree {
  width: 120px;
  height: 132px;
  margin: 0 auto 8px;
  position: relative;
  filter: drop-shadow(0 8px 16px rgba(62, 125, 90, 0.35));
}
.xmas-star {
  position: absolute;
  top: -6px;
  left: 50%;
  transform: translateX(-50%);
  color: #d4a24e;
  z-index: 2;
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
.xmas-tri-1 {
  top: 22px;
  border-width: 0 32px 38px 32px;
  border-bottom-color: #3e7d5a;
}
.xmas-tri-2 {
  top: 52px;
  border-width: 0 44px 44px 44px;
  border-bottom-color: #2f6647;
}
.xmas-tri-3 {
  top: 88px;
  border-width: 0 56px 46px 56px;
  border-bottom-color: #27563c;
}
.xmas-trunk {
  position: absolute;
  top: 132px;
  left: 50%;
  transform: translateX(-50%);
  width: 16px;
  height: 0;
  display: none;
}
.xmas-title {
  font-family: Georgia, 'Songti SC', 'SimSun', serif;
  font-size: 40px;
  margin: 0 0 12px;
  color: #b0433b;
  letter-spacing: 0.12em;
}
.xmas-sub {
  margin: 0;
  font-size: 15px;
  line-height: 1.9;
  color: #8a6f58;
}
.xmas-card {
  background: #fffdf8;
  border: 1px solid #f0e0c8;
  border-radius: 20px;
  box-shadow: 0 10px 30px rgba(140, 90, 40, 0.12);
  padding: 24px 24px 28px;
  margin-bottom: 20px;
}
.xmas-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  margin: 0 0 8px;
  color: #3e7d5a;
}
.xmas-hint {
  font-size: 13px;
  color: #a58a6f;
  margin: 0 0 16px;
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
  transition: transform 0.15s ease, box-shadow 0.15s ease;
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
  padding: 12px 20px;
}
.xmas-row {
  display: flex;
  gap: 12px;
}
.xmas-input {
  flex: 1;
  border: 1px solid #e8d5bd;
  border-radius: 999px;
  padding: 12px 18px;
  font-size: 15px;
  background: #fffbf2;
  color: #5b4636;
  outline: none;
  font-family: inherit;
}
.xmas-input:focus { border-color: #d4a24e; }
.xmas-code {
  letter-spacing: 0.3em;
  text-transform: lowercase;
  max-width: 200px;
}
.xmas-error {
  color: #c94f43;
  font-size: 13px;
  margin: 10px 0 0;
}
.xmas-mine {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.xmas-mine-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 999px;
  background: #f6ead6;
  color: #7c5a3a;
  text-decoration: none;
  font-size: 14px;
  letter-spacing: 0.15em;
  transition: background 0.15s ease;
}
.xmas-mine-link:hover { background: #f0dfc2; }
.xmas-mine li { display: inline-flex; align-items: center; gap: 6px; }
.xmas-local-tag {
  font-size: 11px;
  color: #b3997d;
  border: 1px solid #ecdcc0;
  border-radius: 999px;
  padding: 2px 8px;
}
.xmas-btn-plain {
  background: #f6ead6;
  color: #7c5a3a;
  margin-top: 12px;
}
.xmas-stack { margin-bottom: 10px; }
.xmas-linklike {
  border: none;
  background: none;
  color: #3e7d5a;
  font-size: 13px;
  cursor: pointer;
  text-decoration: underline;
  font-family: inherit;
  padding: 0;
}
.xmas-linklike:hover { color: #2f6647; }
.xmas-all { list-style: none; margin: 0; padding: 0; }
.xmas-all li { border-bottom: 1px dashed #f0e0c8; }
.xmas-all li:last-child { border-bottom: none; }
.xmas-all-link {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 4px;
  color: #5b4636;
  text-decoration: none;
  border-radius: 10px;
}
.xmas-all-link:hover { background: #faf3e4; }
.xmas-all-code {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #b0433b;
  font-weight: 600;
  letter-spacing: 0.15em;
  min-width: 96px;
}
.xmas-all-meta { font-size: 13px; color: #8a6f58; }
.xmas-all-meta b { color: #3e7d5a; }
.xmas-all-empty { text-align: center; color: #b3997d; font-size: 13px; padding: 14px 0; }
.xmas-footer {
  text-align: center;
  font-size: 13px;
  color: #b3997d;
  margin-top: 28px;
  letter-spacing: 0.08em;
}
</style>
