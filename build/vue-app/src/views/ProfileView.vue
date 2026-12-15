<template>
  <div>
    <section class="page-head">
      <h1>
        <span>$ whoami {{ userId }}</span><br>
        <span class="typewriter" style="font-size:var(--font-size-lg);">{{ profile?.nickname || '加载中...' }}</span>
      </h1>
    </section>

    <section class="mb-40" style="padding-left:40px; padding-right:40px;">
      <div v-if="loadError" class="text-dim">{{ loadError }}</div>

      <div v-else-if="profile" class="term-block profile-block">
        <div class="term-bar">
          <span class="term-dot"></span>
          <span class="term-dot"></span>
          <span class="term-dot"></span>
          <span class="profile-bar-title">profile.json</span>
        </div>
        <div class="term-body">
          <div class="profile-head">
            <div class="avatar">
              <img v-if="profile.avatarUrl" :src="profile.avatarUrl" :alt="profile.nickname" />
              <span v-else>{{ profile.nickname.slice(0, 1).toUpperCase() }}</span>
            </div>
            <div>
              <div class="profile-name">{{ profile.nickname }}</div>
              <div class="profile-meta">注册于 {{ formatDate(profile.createdAt) }}</div>
              <div v-if="isSelf" class="profile-meta">{{ profile.email }}</div>
              <div v-if="isSelf" class="flex gap-12 mt-20 flex-wrap">
                <RouterLink to="/blog/new" class="btn-geek" style="font-size:var(--font-size-xs); display:inline-flex;">
                  <Icon icon="mdi:pencil" width="14" /> 写文章
                </RouterLink>
                <button class="btn-geek" style="font-size:var(--font-size-xs);" :disabled="avatarBusy" @click="pickAvatar">
                  <Icon icon="mdi:camera" width="14" /> {{ avatarBusy ? '上传中...' : '更换头像' }}
                </button>
              </div>
              <input ref="avatarInput" class="hidden-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" @change="onAvatar" />
              <p v-if="avatarMsg" class="msg mt-20">{{ avatarMsg }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <template v-if="isSelf">
      <div class="divider-geek mb-40" style="margin-left:40px;"><span>edit</span></div>

      <section class="mb-40" style="padding-left:40px; padding-right:40px;">
        <div class="term-block profile-block">
          <div class="term-bar">
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="profile-bar-title">edit-profile.sh</span>
          </div>
          <div class="term-body">
            <form class="edit-form" @submit.prevent="saveProfile">
              <label class="field">
                <span class="field-label">$ nickname</span>
                <input v-model.trim="editNickname" type="text" maxlength="24" placeholder="2-24 个字符" />
              </label>
              <label class="field">
                <span class="field-label">$ avatar_url</span>
                <input v-model.trim="editAvatar" type="url" placeholder="https://...（留空使用首字母头像）" />
              </label>
              <p v-if="profileMsg" class="msg">{{ profileMsg }}</p>
              <button class="btn-geek submit" type="submit" :disabled="profileBusy">
                {{ profileBusy ? '保存中...' : '$ 保存资料' }}
              </button>
            </form>
          </div>
        </div>
      </section>

      <section class="mb-40" style="padding-left:40px; padding-right:40px;">
        <div class="term-block profile-block">
          <div class="term-bar">
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="profile-bar-title">change-password.sh</span>
          </div>
          <div class="term-body">
            <form class="edit-form" @submit.prevent="savePassword">
              <label class="field">
                <span class="field-label">$ current_password</span>
                <input v-model="currentPassword" type="password" autocomplete="current-password" required />
              </label>
              <label class="field">
                <span class="field-label">$ new_password</span>
                <input v-model="newPassword" type="password" autocomplete="new-password" placeholder="至少 8 位" required />
              </label>
              <label class="field">
                <span class="field-label">$ confirm_password</span>
                <input v-model="confirmPassword" type="password" autocomplete="new-password" required />
              </label>
              <p v-if="passwordMsg" class="msg">{{ passwordMsg }}</p>
              <button class="btn-geek submit" type="submit" :disabled="passwordBusy">
                {{ passwordBusy ? '处理中...' : '$ 修改密码' }}
              </button>
            </form>
          </div>
        </div>
      </section>

      <div class="divider-geek mb-40" style="margin-left:40px;"><span>login methods</span></div>

      <section class="mb-40" style="padding-left:40px; padding-right:40px;">
        <div class="term-block profile-block">
          <div class="term-bar">
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="profile-bar-title">oauth-accounts.json</span>
          </div>
          <div class="term-body">
            <p class="text-dim" style="margin-top:0;">已绑定的第三方登录方式。绑定后可直接用对应账号登录本站。</p>
            <div v-for="p in oauthProviders" :key="p.key" class="oauth-line">
              <Icon :icon="p.icon" width="18" />
              <span class="oauth-name">{{ p.label }}</span>
              <span v-if="linked(p.key)" class="badge-geek green">已绑定</span>
              <span v-else class="badge-geek">未绑定</span>
              <span class="spacer"></span>
              <button v-if="linked(p.key)" class="btn-geek small danger" @click="unlink(p.key)">[解绑]</button>
              <button v-else class="btn-geek small" @click="link(p.key)">[绑定]</button>
            </div>
            <p v-if="oauthMsg" class="msg mt-20">{{ oauthMsg }}</p>
            <p class="text-faint mt-20" style="font-size:var(--font-size-xs);">
              使用第三方登录且未设置密码时，上方「修改密码」的当前密码可留空直接设置。
            </p>
          </div>
        </div>
      </section>

      <div class="divider-geek mb-40" style="margin-left:40px;"><span>devices</span></div>

      <section class="mb-40" style="padding-left:40px; padding-right:40px;">
        <div class="term-block profile-block">
          <div class="term-bar">
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="profile-bar-title">devices.json</span>
          </div>
          <div class="term-body">
            <p class="text-dim" style="margin-top:0;">
              已授权的桌面设备（English Listen）。吊销后该设备需重新登录；
              也可前往 <RouterLink to="/device" style="text-decoration:underline;">/device</RouterLink> 生成新的设备登录码。
            </p>
            <div v-for="d in devices" :key="d.id" class="oauth-line">
              <Icon icon="mdi:desktop-classic" width="18" />
              <span class="oauth-name">{{ d.device_name || '未知设备' }}</span>
              <span class="profile-meta">授权于 {{ formatDate(d.created_at) }}</span>
              <span class="spacer"></span>
              <button class="btn-geek small danger" @click="revokeDevice(d.id)">[吊销]</button>
            </div>
            <p v-if="devices.length === 0" class="text-dim">暂无已授权设备。</p>
            <p v-if="deviceMsg" class="msg mt-20">{{ deviceMsg }}</p>
          </div>
        </div>
      </section>

      <div class="divider-geek mb-40" style="margin-left:40px;"><span>local data</span></div>

      <section class="mb-40" style="padding-left:40px; padding-right:40px;">
        <div class="flex gap-12 flex-wrap mb-20">
          <button class="tag-pill" style="cursor:pointer;"
            :style="tabStyle('favorites')" @click="tab = 'favorites'">收藏 ({{ favoriteItems.length }})</button>
          <button class="tag-pill" style="cursor:pointer;"
            :style="tabStyle('history')" @click="tab = 'history'">历史 ({{ historyRecords.length }})</button>
        </div>
        <FavoritesList
          v-if="tab === 'favorites'"
          :items="favoriteItems"
          @item-click="openFavorite"
          @remove="removeFavorite"
        />
        <HistoryList v-else :history="historyRecords" @item-click="openHistory" @clear="clearHistory" />
      </section>

      <div class="divider-geek mb-40" style="margin-left:40px;"><span>christmas trees</span></div>

      <section class="mb-40" style="padding-left:40px; padding-right:40px;">
        <div class="term-block profile-block">
          <div class="term-bar">
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="profile-bar-title">christmas-trees.json</span>
          </div>
          <div class="term-body">
            <p class="text-dim" style="margin-top:0;">
              你种下的圣诞树。留言会在平安夜 20:00 统一揭晓。
            </p>
            <div v-for="t in christmasTrees" :key="t.code" class="oauth-line">
              <Icon icon="mingcute:tree-fill" width="18" />
              <RouterLink :to="`/christmas/${t.code}`" class="oauth-name">{{ t.code }}</RouterLink>
              <span class="profile-meta">{{ t.ornaments }} 件礼物 · 种于 {{ formatDate(t.createdAt) }}</span>
            </div>
            <p v-if="christmasTrees.length === 0" class="text-dim">
              还没有种过圣诞树，去 <RouterLink to="/christmas" style="text-decoration:underline;">/christmas</RouterLink> 种一棵。
            </p>
          </div>
        </div>
      </section>

      <div class="divider-geek mb-40" style="margin-left:40px;"><span>danger zone</span></div>

      <section class="mb-60" style="padding-left:40px; padding-right:40px;">
        <div class="term-block profile-block">
          <div class="term-bar">
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="term-dot"></span>
            <span class="profile-bar-title">danger.sh</span>
          </div>
          <div class="term-body">
            <p class="text-dim" style="margin-top:0;">删除账号将永久移除服务端资料，本地收藏与测评历史仍保留在浏览器中。</p>
            <form class="edit-form" @submit.prevent="removeAccount">
              <label class="field">
                <span class="field-label">$ password</span>
                <input v-model="deletePassword" type="password" autocomplete="current-password" placeholder="输入密码以确认" required />
              </label>
              <p v-if="dangerMsg" class="msg">{{ dangerMsg }}</p>
              <button class="btn-geek submit danger" type="submit" :disabled="dangerBusy">
                {{ dangerBusy ? '处理中...' : '$ 删除账号' }}
              </button>
            </form>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import FavoritesList from '@/components/FavoritesList.vue'
import HistoryList from '@/components/HistoryList.vue'
import { useAuth, type AuthUser } from '@/composables/useAuth'
import type { MyTreeInfo } from '@/data/christmas'
import { useFavorites, useHistory, type FavoriteItem } from '@/composables/useStore'
import { uploadImage } from '@/composables/useMedia'
import {
  getOAuthAccounts,
  startOAuthBind,
  unlinkOAuth,
  type OAuthAccount,
} from '@/composables/useSiteData'

const route = useRoute()
const router = useRouter()
const { user, updateProfile, changePassword, deleteAccount, signOut, getToken } = useAuth()
const { favorites, toggleFavorite, loadFavorites } = useFavorites()
const { history, loadHistory, clearHistory } = useHistory()

const userId = computed(() => (route.params.userId as string) || '')
const profile = ref<AuthUser | null>(null)
const loadError = ref('')

const isSelf = computed(() => !!user.value && user.value.id === userId.value)

const editNickname = ref('')
const editAvatar = ref('')
const profileMsg = ref('')
const profileBusy = ref(false)

const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const passwordMsg = ref('')
const passwordBusy = ref(false)

const deletePassword = ref('')
const dangerMsg = ref('')
const dangerBusy = ref(false)

const tab = ref<'favorites' | 'history'>('favorites')

const avatarInput = ref<HTMLInputElement | null>(null)
const avatarBusy = ref(false)
const avatarMsg = ref('')

function pickAvatar() {
  avatarMsg.value = ''
  avatarInput.value?.click()
}

async function onAvatar(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  avatarBusy.value = true
  avatarMsg.value = ''
  try {
    const url = await uploadImage(file, 'avatar')
    await updateProfile({ avatarUrl: url })
    await loadProfile()
    avatarMsg.value = '头像已更新'
  } catch (e) {
    avatarMsg.value = e instanceof Error ? e.message : '上传失败'
  } finally {
    avatarBusy.value = false
  }
}

const oauthProviders = [
  { key: 'github', label: 'GitHub', icon: 'simple-icons:github' },
  { key: 'google', label: 'Google', icon: 'simple-icons:google' },
  { key: 'microsoft', label: 'Microsoft', icon: 'simple-icons:microsoft' },
]
const oauthAccounts = ref<OAuthAccount[]>([])
const oauthMsg = ref('')

interface DeviceItem {
  id: string
  device_name: string
  created_at: string
}
const devices = ref<DeviceItem[]>([])
const deviceMsg = ref('')

const christmasTrees = ref<MyTreeInfo[]>([])

async function loadChristmasTrees() {
  if (!isSelf.value) return
  try {
    const res = await fetch('/api/christmas/my-trees', {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    const data = (await res.json().catch(() => ({}))) as { trees?: MyTreeInfo[] }
    christmasTrees.value = data.trees || []
  } catch {
    christmasTrees.value = []
  }
}

async function loadDevices() {
  if (!isSelf.value) return
  try {
    const res = await fetch('/api/devices', {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    const data = (await res.json().catch(() => ({}))) as { devices?: DeviceItem[]; error?: string }
    if (!res.ok) throw new Error(data.error || '加载失败')
    devices.value = data.devices || []
  } catch {
    devices.value = []
  }
}

async function revokeDevice(id: string) {
  deviceMsg.value = ''
  try {
    const res = await fetch(`/api/devices/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    if (!res.ok) throw new Error(data.error || '吊销失败')
    devices.value = devices.value.filter((d) => d.id !== id)
    deviceMsg.value = '已吊销，该设备需重新登录'
  } catch (e) {
    deviceMsg.value = e instanceof Error ? e.message : '吊销失败'
  }
}

function linked(key: string) {
  return oauthAccounts.value.some((a) => a.provider === key)
}

async function loadOAuthAccounts() {
  if (!isSelf.value) return
  oauthAccounts.value = await getOAuthAccounts()
}

async function link(key: string) {
  oauthMsg.value = ''
  try {
    const ticket = await startOAuthBind()
    window.location.href = `/api/auth/oauth/${key}/start?bind=${encodeURIComponent(ticket)}`
  } catch (e) {
    oauthMsg.value = e instanceof Error ? e.message : '发起绑定失败'
  }
}

async function unlink(key: string) {
  oauthMsg.value = ''
  try {
    await unlinkOAuth(key)
    oauthMsg.value = '已解绑'
    await loadOAuthAccounts()
  } catch (e) {
    oauthMsg.value = e instanceof Error ? e.message : '解绑失败'
  }
}

const FALLBACK_ICON = 'mdi:bookmark-outline'
const FALLBACK_COLOR = '#FFB347'

const favoriteItems = computed<FavoriteItem[]>(() =>
  favorites.value.map((item) => ({
    id: item.id,
    title: item.title,
    description: item.description || '',
    icon: item.icon || FALLBACK_ICON,
    color: item.color || FALLBACK_COLOR,
    type: item.type,
  })),
)

const historyRecords = computed(() =>
  history.value.map((item) => ({
    id: item.testId,
    testId: item.testId,
    title: item.testTitle,
    type: 'test' as const,
    score: item.score,
    level: item.level,
    completedAt: item.completedAt,
  })),
)

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('zh-CN')
}

function tabStyle(which: 'favorites' | 'history') {
  const on = tab.value === which
  return {
    color: on ? 'rgba(255,255,255,0.85)' : 'var(--color-text-faint)',
    borderColor: on ? 'rgba(255,255,255,0.25)' : 'var(--color-border)',
    background: on ? 'rgba(255,255,255,0.06)' : 'transparent',
  }
}

async function loadProfile() {
  loadError.value = ''
  profile.value = null
  if (!userId.value) {
    loadError.value = '缺少用户 ID'
    return
  }
  try {
    const res = await fetch(`/api/users/${userId.value}`)
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || '加载失败')
    profile.value = data.user
    if (isSelf.value && user.value) {
      editNickname.value = user.value.nickname
      editAvatar.value = user.value.avatarUrl || ''
    }
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : '加载失败'
  }
}

async function saveProfile() {
  profileMsg.value = ''
  profileBusy.value = true
  try {
    await updateProfile({ nickname: editNickname.value, avatarUrl: editAvatar.value || null })
    profileMsg.value = '已保存'
  } catch (e) {
    profileMsg.value = e instanceof Error ? e.message : '保存失败'
  } finally {
    profileBusy.value = false
  }
}

async function savePassword() {
  passwordMsg.value = ''
  if (newPassword.value !== confirmPassword.value) {
    passwordMsg.value = '两次输入的新密码不一致'
    return
  }
  passwordBusy.value = true
  try {
    await changePassword(currentPassword.value, newPassword.value)
    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    passwordMsg.value = '密码已更新'
  } catch (e) {
    passwordMsg.value = e instanceof Error ? e.message : '修改失败'
  } finally {
    passwordBusy.value = false
  }
}

async function removeAccount() {
  dangerMsg.value = ''
  dangerBusy.value = true
  try {
    await deleteAccount(deletePassword.value)
    signOut()
    router.push('/')
  } catch (e) {
    dangerMsg.value = e instanceof Error ? e.message : '删除失败'
  } finally {
    dangerBusy.value = false
  }
}

function openFavorite(item: FavoriteItem) {
  if (item.type === 'test') router.push(`/tests/${item.id}`)
  else router.push('/blogs')
}

function removeFavorite(id: string) {
  const target = favorites.value.find((f) => f.id === id)
  if (target) toggleFavorite(target)
}

function openHistory(item: { testId?: string }) {
  if (item.testId) router.push(`/tests/${item.testId}`)
}

onMounted(() => {
  loadFavorites()
  loadHistory()
  loadProfile()
  loadOAuthAccounts()
  loadChristmasTrees()
})

watch([userId, user], () => {
  loadProfile()
  loadOAuthAccounts()
  loadChristmasTrees()
})
</script>

<style scoped>
.profile-block {
  max-width: 640px;
}

.profile-bar-title {
  margin-left: 8px;
  opacity: 0.55;
  font-family: var(--font-mono);
  font-size: 0.8rem;
}

.profile-head {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  border: 1px solid var(--color-border);
  background: rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-family: var(--font-mono);
  font-size: 1.5rem;
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-name {
  font-size: 1.25rem;
}

.profile-meta {
  font-size: 0.85rem;
  color: var(--color-text-secondary);
  margin-top: 0.25rem;
  font-family: var(--font-mono);
}

.hidden-input {
  display: none;
}

.oauth-line {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-secondary);
}

.oauth-name {
  min-width: 110px;
  color: var(--color-text);
  font-size: var(--font-size-sm);
}

.oauth-line .spacer {
  flex: 1;
}

.edit-form {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field-label {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--color-text-secondary);
}

.field input {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  padding: 0.65rem 0.9rem;
  color: var(--color-text);
  font-size: 0.95rem;
  outline: none;
  transition: border-color 0.2s;
}

.field input:focus {
  border-color: rgba(255, 255, 255, 0.4);
}

.msg {
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-text-secondary);
}

.submit {
  align-self: flex-start;
  font-family: var(--font-mono);
}

.submit.danger {
  border-color: rgba(255, 123, 114, 0.4);
  color: #ff7b72;
}

.submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
