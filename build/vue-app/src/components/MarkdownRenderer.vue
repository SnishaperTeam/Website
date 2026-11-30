<template>
  <div ref="containerRef" class="markdown-content" v-html="renderedHtml"></div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'

const props = defineProps<{
  content: string
}>()

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fff\u3400-\u4dbf]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/--+/g, '-')
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, char => {
    switch (char) {
      case '&': return '&amp;'
      case '<': return '&lt;'
      case '>': return '&gt;'
      case '"': return '&quot;'
      case "'": return '&#39;'
      default: return char
    }
  })
}

const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
  breaks: true,
})

md.core.ruler.after('inline', 'task-list', (state) => {
  let listItem: any = null
  for (const token of state.tokens) {
    if (token.type === 'list_item_open') listItem = token
    if (token.type !== 'inline' || !token.children?.length) continue
    const first = token.children[0]
    if (first.type !== 'text') continue
    const match = /^\[([ xX])\]\s*/.exec(first.content)
    if (!match) continue
    const checked = match[1].toLowerCase() === 'x'
    first.content = first.content.slice(match[0].length)
    const box = new state.Token('html_inline', '', 0)
    box.content = `<input type="checkbox" class="task-checkbox" disabled${checked ? ' checked' : ''}>`
    token.children.unshift(box)
    if (listItem) listItem.attrJoin('class', 'task-item')
  }
})

md.renderer.rules.heading_open = (tokens, idx) => {
  const token = tokens[idx]
  const nextToken = tokens[idx + 1]
  const text = nextToken.children?.reduce((acc: string, t: any) => acc + t.content, '') || ''
  const id = slugify(text) || `heading-${idx}`
  return `<h${token.tag} id="${id}"><a class="header-anchor" href="#${id}" aria-hidden="true"></a>`
}

const defaultRender =
  md.renderer.rules.fence ||
  function (tokens, idx, options, env, self) {
    return self.renderToken(tokens, idx, options)
  }

md.renderer.rules.fence = (tokens, idx, options, env, self) => {
  const token = tokens[idx]
  const code = token.content
  const lang = escapeHtml(token.info.trim())
  const codeId = `code-${Math.random().toString(36).slice(2, 11)}`
  const originalHtml = defaultRender(tokens, idx, options, env, self)

  return `
    <div class="code-block-wrapper">
      ${lang ? `<div class="code-lang-badge">${lang}</div>` : ''}
      <button class="code-copy-btn" data-copy-target="${codeId}" title="复制代码">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
        <span class="copy-text">复制</span>
      </button>
      <div class="code-content" id="${codeId}">${originalHtml}</div>
    </div>
  `
}

// v-html 输出统一经 DOMPurify 净化（剥离内联事件与脚本）
const renderedHtml = computed(() => DOMPurify.sanitize(md.render(props.content)))

const containerRef = ref<HTMLDivElement | null>(null)

// 复制按钮经 data-copy-target + 根节点事件委托实现（CSP 安全，不依赖内联 onclick）
async function onContainerClick(e: Event) {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('.code-copy-btn')
  if (!btn) return
  const codeId = btn.getAttribute('data-copy-target')
  if (!codeId) return
  const codeElement = document.getElementById(codeId)?.querySelector('code')
  if (!codeElement) return
  const code = codeElement.textContent || ''
  try {
    await navigator.clipboard.writeText(code)
  } catch {
    return
  }
  const copyText = btn.querySelector('.copy-text')
  if (copyText) {
    copyText.textContent = '已复制!'
    btn.classList.add('copied')
    setTimeout(() => {
      copyText.textContent = '复制'
      btn.classList.remove('copied')
    }, 2000)
  }
}

onMounted(() => {
  containerRef.value?.addEventListener('click', onContainerClick)
})

onBeforeUnmount(() => {
  containerRef.value?.removeEventListener('click', onContainerClick)
})
</script>

<style scoped>
@import '@/assets/markdown-styles.css';

.markdown-content :deep(h1) {
  font-size: 2rem;
  font-weight: 400;
  margin: 2.5rem 0 1.25rem;
  color: rgba(255, 255, 255, 0.88);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 0.7rem;
}

.markdown-content :deep(h2) {
  font-size: 1.5rem;
  font-weight: 400;
  margin: 2rem 0 1rem;
  color: rgba(255, 255, 255, 0.82);
  border-left: 1px solid rgba(255, 255, 255, 0.25);
  padding-left: 12px;
}

.markdown-content :deep(h3) {
  font-size: 1.2rem;
  font-weight: 400;
  margin: 1.6rem 0 0.875rem;
  color: rgba(255, 255, 255, 0.78);
}

.markdown-content :deep(ol) {
  list-style: decimal;
  padding-left: 1.8rem;
}

.markdown-content :deep(ol li) {
  list-style: decimal;
  display: list-item;
}

.markdown-content :deep(ol li::marker) {
  color: var(--color-text-dim);
  font-family: var(--font-mono);
}

.markdown-content :deep(.task-checkbox) {
  margin-right: 0.5rem;
  accent-color: #ffb347;
  vertical-align: middle;
}

.markdown-content :deep(li.task-item) {
  list-style: none;
  margin-left: -1.2rem;
}

.markdown-content :deep(li.task-item)::before {
  content: none !important;
}

.markdown-content :deep(li:has(> .task-checkbox))::before {
  content: none !important;
}
</style>
