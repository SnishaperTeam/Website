<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { apiRequest } from '@/composables/useSiteData'
import { myTrees, markTreeMine, type CreateTreeResult } from '@/data/christmas'
import { useRouter } from 'vue-router'

const router = useRouter()
const creating = ref(false)
const createError = ref('')
const codeInput = ref('')
const codeError = ref('')
const mine = ref<string[]>([])

function refreshMine() {
  mine.value = myTrees()
}

onMounted(refreshMine)

async function createTree() {
  if (creating.value) return
  creating.value = true
  createError.value = ''
  try {
    const data = await apiRequest<CreateTreeResult>('/api/christmas/trees', { method: 'POST' })
    markTreeMine(data.code)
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
</script>

<template>
  <div class="xmas-page">
    <div class="xmas-snow" aria-hidden="true">
      <span v-for="n in 18" :key="n" class="xmas-flake" :style="{ left: (n * 5.4) % 100 + '%', animationDelay: (n % 9) + 's', animationDuration: 7 + (n % 5) + 's' }">
        <Icon icon="mdi:snowflake" width="14" />
      </span>
    </div>

    <main class="xmas-main">
      <header class="xmas-hero">
        <div class="xmas-hero-tree">
          <Icon icon="mdi:star-four-points" width="34" class="xmas-star" />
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
        <h2 class="xmas-card-title"><Icon icon="mdi:pine-tree" width="20" /> 种一棵新树</h2>
        <p class="xmas-hint">不需要登录，创建后会得到一个专属链接，记得保存好。</p>
        <button class="xmas-btn xmas-btn-primary" :disabled="creating" @click="createTree">
          <Icon icon="mdi:gift" width="18" />
          {{ creating ? '正在种树…' : '创建我的圣诞树' }}
        </button>
        <p v-if="createError" class="xmas-error">{{ createError }}</p>
      </section>

      <section class="xmas-card">
        <h2 class="xmas-card-title"><Icon icon="mdi:door-open" width="20" /> 去看一棵树</h2>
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
            <Icon icon="mdi:pine-tree" width="16" /> 进入
          </button>
        </div>
        <p v-if="codeError" class="xmas-error">{{ codeError }}</p>
      </section>

      <section v-if="mine.length" class="xmas-card">
        <h2 class="xmas-card-title"><Icon icon="mdi:bookmark-outline" width="20" /> 我的圣诞树</h2>
        <ul class="xmas-mine">
          <li v-for="code in mine" :key="code">
            <RouterLink :to="`/christmas/${code}`" class="xmas-mine-link">
              <Icon icon="mdi:pine-tree" width="16" /> {{ code }}
            </RouterLink>
          </li>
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
.xmas-footer {
  text-align: center;
  font-size: 13px;
  color: #b3997d;
  margin-top: 28px;
  letter-spacing: 0.08em;
}
</style>
