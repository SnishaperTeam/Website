import type { AssetGroupRule } from '@/composables/useGithubRelease'

export interface ProjectFeature {
  icon: string
  title: string
  desc: string
}

export interface ProjectTechCard {
  badge: string
  tag: string
  desc: string
}

export interface ProjectHighlight {
  icon: string
  title: string
  desc: string
}

export interface ProjectFaqList {
  label: string
  desc: string
}

export interface ProjectFaq {
  q: string
  a?: string
  html?: boolean
  content?: string
  list?: ProjectFaqList[]
  a1?: string
  a2?: string
}

export interface ProjectStepNote {
  type: 'mono' | 'dot' | 'badges'
  text?: string
  badges?: string[]
}

export interface ProjectStep {
  num: string
  title: string
  desc: string
  note?: ProjectStepNote
}

export interface ProjectStackItem {
  label: string
  text: string
}

export interface ProjectTermStat {
  label: string
  value: string
  version?: boolean
}

export interface ProjectTermRow {
  label: string
  badge: string
  badgeClass?: string
}

export interface ProjectTerminal {
  barTitle: string
  command: string
  status: string
  stats: ProjectTermStat[]
}

export interface ProjectButton {
  icon: string
  label: string
  action: 'modal' | 'scroll' | 'link'
  target?: string
}

export interface DownloadButton {
  icon: string
  label: string
  kind: 'asset' | 'static'
  assetPattern?: RegExp
  fallbackUrl?: string
  proxy?: boolean
  url?: string
}

export interface DownloadCard {
  icon: string
  title: string
  subtitle?: string
  versionInfo?: boolean
  buttons?: DownloadButton[]
}

export interface SoftwareProjectConfig {
  id: string
  rootClass: string
  gradientClass: string
  versionTag: string
  showStars?: boolean
  fallbackVersion: string
  title: string
  headline: string
  subtitle: string
  divider: string
  repo: string
  workerBase: string
  releasesUrl: string
  terminal: ProjectTerminal
  navLabels: Record<string, string>
  heroButtons: ProjectButton[]
  features: ProjectFeature[]
  techCards: ProjectTechCard[]
  highlight: ProjectHighlight
  faqs: ProjectFaq[]
  steps: ProjectStep[]
  tips: string[]
  stackDesc: string
  stackItems: ProjectStackItem[]
  stackTermRows: ProjectTermRow[]
  downloadTitle: string
  downloadDesc: string
  downloadCta: string
  downloadFooter: string[]
  modalTitle: string
  downloadCards: DownloadCard[]
  assetGroupRules?: AssetGroupRule[]
  extraLinks?: DownloadButton[]
}

export const snishaperConfig: SoftwareProjectConfig = {
  id: 'snishaper',
  rootClass: 'snishaper-page',
  gradientClass: 'snip-gradient',
  versionTag: '三端跨平台应用',
  fallbackVersion: '1.29.0',
  title: 'SniShaper',
  headline: '专为复杂网络环境设计',
  subtitle: 'TLS 分片、QUIC 重建、ECH 注入 — 让你的流量在封锁网络中持续可用。',
  divider: '// snishaper',
  repo: 'SnishaperTeam/SniShaper',
  workerBase: 'https://github.jetcpp.ccwu.cc',
  releasesUrl: 'https://github.com/SnishaperTeam/SniShaper/releases',
  terminal: {
    barTitle: 'snishaper status',
    command: 'snishaper --status',
    status: '代理状态：运行中',
    stats: [
      { label: '上行', value: '1.2 MB/s' },
      { label: '下行', value: '4.7 MB/s' },
      { label: '模式', value: 'TLS-RF' },
      { label: 'GUI', value: '', version: true },
    ],
  },
  navLabels: {
    features: '功能特性',
    tech: '核心技术',
    faq: '常见问题',
    quickstart: '快速上手',
    changelog: '更新日志',
    download: '下载',
  },
  heroButtons: [
    { icon: 'mdi:download', label: '立即下载', action: 'modal' },
    { icon: 'mdi:chip', label: '了解技术原理', action: 'scroll', target: 'tech' },
  ],
  features: [
    { icon: 'mdi:earth', title: '智能分流', desc: '内置 GFWList 规则集，数万个被封锁域名开箱即通。' },
    { icon: 'mdi:lightning-bolt', title: 'CF 优选 IP', desc: '自动从 Cloudflare 全球节点池中挑选延迟最低的节点。' },
    { icon: 'mdi:dns', title: 'DNS 上游', desc: '支持配置 DNS 上游服务器，配合域名绕过功能，智能解析 DNS 请求。' },
    { icon: 'mdi:lan', title: 'TUN 模式', desc: '虚拟网卡实现全局流量代理，所有应用无需配置即可使用。' },
    { icon: 'mdi:code-json', title: 'JSON 规则', desc: '支持域名、IP CIDR、策略组，编辑 JSON 即时生效，无需重启。' },
    { icon: 'mdi:certificate', title: '证书管理', desc: '内置 MITM 代理 CA 证书安装向导，一键完成。' },
    { icon: 'mdi:speedometer', title: '延迟测试', desc: '内置节点测速，智能选择最优路径。' },
    { icon: 'mdi:account-group', title: '多平台支持', desc: '支持 Discord、Twitch 和 XChat 等平台的智能分流和代理规则。' },
  ],
  techCards: [
    { badge: 'TLS-RF', tag: '客户端实现', desc: 'TLS 分片技术将 Client Hello 拆分为多个 TLS 记录分片传输。DPI 设备通常只检查第一个分片，真实 SNI 得以隐藏。' },
    { badge: 'QUIC', tag: '基于 quic-go', desc: '基于 UDP 的 QUIC 协议天然规避 TCP 特征检测。在本地重建 QUIC 连接，将真实流量封装其中。' },
    { badge: 'ECH', tag: 'TLS 1.3 标准', desc: '加密 Client Hello 将原本明文的部分加密，连 TLS 握手的第一步都无法被窥探。兼容 Cloudflare 等主流 ECH 基础设施。' },
  ],
  highlight: {
    icon: 'mdi:swap-horizontal-circle',
    title: '迁移模式',
    desc: '利用TLS 1.2的会话恢复，最大化封锁环境下的可用性。',
  },
  faqs: [
    {
      q: '为什么要安装根证书？',
      a: 'SniShaper 通过 MITM（中间人代理）技术实现流量拦截和分析，以便对特定域名进行智能分流。MITM 代理需要安装自定义 CA 根证书来解密 HTTPS 流量。安装后，所有由 SniShaper 签发的证书都会被系统信任。'
    },
    {
      q: 'TLS-RF 和 ECH 模式有什么区别？',
      html: true,
      content: '<strong style="color:var(--color-white)">TLS-RF</strong>&nbsp;（TLS 分片）通过将 Client Hello 拆分为多个 TLS 记录分片传输，适用于大多数场景，无需服务器特殊配置。<br/><br/><strong style="color:var(--color-white)">ECH</strong>&nbsp;（加密 Client Hello）将原本明文的 TLS 扩展部分完全加密，安全性更高，但需要目标服务器支持 ECH（如 Cloudflare CDN）。'
    },
    {
      q: '如何选择合适的代理模式？',
      list: [
        { label: 'TLS-RF', desc: '推荐作为默认选项，兼容性好' },
        { label: 'ECH', desc: '最高防护级别，适合 Cloudflare 站点' },
        { label: 'QUIC', desc: '基于 UDP，规避 TCP 特征检测' },
      ]
    },
    {
      q: 'TUN 模式和系统代理有什么区别？',
      a1: '系统代理：只影响支持代理设置的应用程序（如浏览器），需要应用主动使用代理配置。',
      a2: 'TUN 模式：通过虚拟网卡接管全部流量，实现全局代理，无需应用程序额外配置。适合游戏、桌面应用等不支持代理协议的场景。'
    },
    {
      q: 'Cloudflare 优选 IP 是什么原理？',
      a: 'Cloudflare 拥有全球数百万个 IP 节点。通过 API 获取 IP 池后，SniShaper 会自动对每个 IP 进行延迟测试，挑选出延迟最低的节点使用。这可以显著提升访问速度和稳定性。'
    },
    {
      q: 'SniShaper 是否开源免费？',
      a: '是的，SniShaper 采用 MIT 开源许可证，完全免费使用。源代码托管在 GitHub 上，接受社区贡献。你可以自由查看、修改和分发代码。'
    },
  ],
  steps: [
    {
      num: '1',
      title: '下载安装',
      desc: '从网站下载最新版本的 SniShaper，解压后双击运行 snishaper.exe。',
      note: { type: 'mono', text: 'Windows 10/11 x64' },
    },
    {
      num: '2',
      title: '安装证书',
      desc: '首次运行后，进入证书管理页面，点击「安装根证书」，按系统提示完成安装。',
      note: { type: 'dot', text: 'Windows 安全提示确认' },
    },
    {
      num: '3',
      title: '启动代理',
      desc: '选择合适的代理模式，点击「开启代理」。可选择开启系统代理或 TUN 模式。',
      note: { type: 'badges', badges: ['TLS-RF', 'ECH', 'QUIC'] },
    },
  ],
  tips: [
    '首次使用建议选择 TLS-RF 模式，兼容性最好',
    '开启系统代理后浏览器即可使用，无需单独配置',
    '游戏或桌面应用建议开启 TUN 模式实现全局代理',
    '勾选开机自启和最小化到托盘获得最佳体验',
  ],
  stackDesc: 'Wails v3 带来原生 Windows 桌面体验。Go 后端处理核心逻辑 — TLS 混淆、QUIC 重建、规则匹配。React/TypeScript 前端提供响应式图形界面。',
  stackItems: [
    { label: 'Go', text: '高性能代理核心' },
    { label: 'React', text: 'TypeScript + Vite 构建 UI' },
    { label: 'Wails', text: '原生 Windows 桌面应用' },
    { label: 'MIT', text: '开源免费' },
  ],
  stackTermRows: [
    { label: '本地应用', badge: '客户端' },
    { label: 'SniShaper', badge: 'TLS-RF / ECH / QUIC', badgeClass: '' },
    { label: '', badge: 'Cloudflare / VPS' },
    { label: '目标网站', badge: '畅通', badgeClass: 'ok' },
  ],
  downloadTitle: '准备掌控流量了吗？',
  downloadDesc: '下载 SniShaper Windows 版本。开源免费，无需注册。',
  downloadCta: '下载 Windows x64',
  downloadFooter: ['Windows 10/11', '图形界面', '开源项目'],
  modalTitle: '选择下载方式',
  // 分类标准：按 release 资产命名形状分组（与发布流水线的产物一一对应），
  // 未命中的资产由 groupAssets 兜底进「其他资源」。
  assetGroupRules: [
    { key: 'android', icon: 'mdi:android', title: 'Android 安装包 (apk)', pattern: /^Snishaper-Android-.+\.apk$/i },
    { key: 'win-installer', icon: 'mdi:microsoft-windows', title: 'Windows 安装程序 (exe)', pattern: /^Snishaper-.+Setup\.exe$/i },
    { key: 'win-msix', icon: 'mdi:package-variant-closed', title: 'MSIX 混合架构包 (zip / msixbundle)', pattern: /^(unsigned_)?dongle\..+\.(zip|7z|msixbundle)$/i },
    { key: 'win-portable', icon: 'mdi:archive', title: 'Windows 便携版 (zip / 7z)', pattern: /^snishaper-windows-[\w-]+\.(zip|7z)$/i },
    { key: 'win-update', icon: 'mdi:autorenew', title: 'Windows 增量更新包 (zip)', pattern: /-windows-[\w-]+-update\.zip$/i },
    { key: 'linux-appimage', icon: 'mdi:linux', title: 'Linux AppImage', pattern: /\.appimage$/i },
    { key: 'linux-deb', icon: 'mdi:linux', title: 'Linux deb 包', pattern: /\.deb$/i },
    { key: 'linux-rpm', icon: 'mdi:linux', title: 'Linux rpm 包', pattern: /\.rpm$/i },
    { key: 'linux-portable', icon: 'mdi:archive', title: 'Linux 便携版 (tar.gz)', pattern: /^snishaper-linux-[\w-]+\.tar\.gz$/i },
    { key: 'cli', icon: 'mdi:console-line', title: 'CLI 命令行版', pattern: /^snishaper-cli-.+\.(zip|tar\.gz|7z)$/i },
    { key: 'updater', icon: 'mdi:update', title: '更新器 (exe)', pattern: /^SniShaperUpdater-/i },
    { key: 'updater-meta', icon: 'mdi:file-cog', title: '更新器元数据与签名', pattern: /^updater-(manifest|public-key)[\w.-]*\.(json|sig|txt)$/i },
    { key: 'checksums', icon: 'mdi:file-check', title: '校验文件 (sha256)', pattern: /\.sha256$/i },
  ],
  downloadCards: [
    {
      icon: 'mdi:microsoft-windows',
      title: '安装程序 (exe)',
      buttons: [
        { icon: 'mdi:github', label: 'GitHub 原链下载', kind: 'asset', assetPattern: /\.exe$/i, fallbackUrl: 'https://github.com/SnishaperTeam/SniShaper/releases/download/v1.29.0/Snishaper-1.29.0-x64Setup.exe' },
        { icon: 'mdi:flash', label: '加速站下载', kind: 'asset', assetPattern: /\.exe$/i, fallbackUrl: 'https://github.com/SnishaperTeam/SniShaper/releases/download/v1.29.0/Snishaper-1.29.0-x64Setup.exe', proxy: true },
      ],
    },
    {
      icon: 'mdi:archive',
      title: '便携版 (7z)',
      buttons: [
        { icon: 'mdi:github', label: 'GitHub 原链下载', kind: 'asset', assetPattern: /^snishaper-windows-[\w-]+\.7z$/i, fallbackUrl: 'https://github.com/SnishaperTeam/SniShaper/releases/download/v1.29.0/snishaper-windows-amd64.7z' },
        { icon: 'mdi:flash', label: '加速站下载', kind: 'asset', assetPattern: /^snishaper-windows-[\w-]+\.7z$/i, fallbackUrl: 'https://github.com/SnishaperTeam/SniShaper/releases/download/v1.29.0/snishaper-windows-amd64.7z' , proxy: true },
      ],
    },
  ],
}