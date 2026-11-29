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

export const snishaperDroidConfig: SoftwareProjectConfig = {
  id: 'snishaper-droid',
  rootClass: 'snishaper-page',
  gradientClass: 'snip-gradient',
  versionTag: 'Android 原生客户端',
  showStars: true,
  fallbackVersion: '1.30.3.2',
  title: 'Snishaper-Droid',
  headline: '把 SniShaper 装进口袋',
  subtitle: 'TLS 分片、加密 DNS / ECH、NAT64、VpnService TUN — 复用桌面版前端与 snishaper-core 引擎，无需 root。',
  divider: '// snishaper-droid',
  repo: 'SnishaperTeam/Snishaper-Droid',
  workerBase: 'https://github.jetcpp.ccwu.cc',
  releasesUrl: 'https://github.com/SnishaperTeam/Snishaper-Droid/releases',
  terminal: {
    barTitle: 'adb shell snishaper-droid',
    command: 'snishaper-droid --status',
    status: 'VpnService：已连接',
    stats: [
      { label: '引擎', value: 'snishaper-core' },
      { label: '模式', value: 'TLS-RF' },
      { label: '最低系统', value: 'Android 7.0' },
      { label: '版本', value: '', version: true },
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
    { icon: 'mdi:lan', title: 'VpnService TUN', desc: 'Kotlin VpnService 建立隧道，sing-tun + gvisor 栈接管全局流量，无需 root，所有应用开箱即用。' },
    { icon: 'mdi:lightning-bolt', title: 'TLS-RF 分片', desc: '记录数、分段数、间隔、TLS 次版本与 OOB 首字节可调，支持全局与规则级参数。' },
    { icon: 'mdi:dns', title: '加密 DNS / ECH', desc: 'DoH 多节点故障转移、ECH（DoH 层）、QUIC DoH 与前端 SNI，域名解析加密进行。' },
    { icon: 'mdi:translate', title: 'NAT64 支持', desc: '多套 NAT64 前缀配置与连通性测试，IPv6 优先 / NAT64 智能分流。' },
    { icon: 'mdi:cloud-search', title: 'CF 优选 IP 池', desc: 'Cloudflare IP 池自动测速、健康检查与失效清理；多 CDN 优选池可按名称绑定规则。' },
    { icon: 'mdi:swap-horizontal', title: '混合端口代理', desc: '单端口同时提供 HTTP CONNECT 与 SOCKS5（默认 127.0.0.1:8080），支持纯透传与直连。' },
    { icon: 'mdi:radar', title: '实时连接与规则解释', desc: '连接表 2.5 秒刷新支持搜索；输入域名走真实匹配管线，查看命中规则与 DNS 策略。' },
    { icon: 'mdi:application-brackets-outline', title: '桌面级前端', desc: '复用桌面版 React 19 + MUI 前端，6 套配色 × 明暗主题，简体中文 / English / Русский。' },
  ],
  techCards: [
    { badge: 'snishaper-core', tag: 'gomobile bind', desc: '代理引擎来自 snishaper-core，经 gomobile 编译为 AAR 进程内运行：代理服务、规则引擎、DoH、TLS 分片与 TUN 数据面与桌面版同源。' },
    { badge: 'WebView 宿主', tag: 'React 19 + MUI', desc: '直接复用桌面版前端 bundle，由 WebView 渲染，Kotlin 只做宿主与桥接；桌面端独有的托盘、自启、系统代理等控件已移除。' },
    { badge: 'VpnService TUN', tag: 'sing-tun + gvisor', desc: 'VpnService 建立 TUN 隧道，FileDescriptor 交给 core 的 singtun.Handler，gvisor 用户态栈处理 TCP/UDP，无需 root。' },
  ],
  highlight: {
    icon: 'mdi:cellphone-link',
    title: '同一引擎',
    desc: '与桌面版 SniShaper 共用 snishaper-core，配置导入导出兼容桌面格式，导入时按 Android 能力自动清洗。',
  },
  faqs: [
    {
      q: 'Snishaper-Droid 和 SniShaper 是什么关系？',
      a: 'Snishaper-Droid 是 SniShaper 的 Android 客户端。代理引擎同样来自 snishaper-core（经 gomobile 编译为 AAR 进程内运行），前端直接复用桌面版 React + MUI bundle，配置格式与桌面端完全兼容。'
    },
    {
      q: '需要 root 吗？',
      a1: '日常使用：不需要。VpnService TUN 全局代理仅需系统 VPN 授权；TLS 分片、DoH / ECH、NAT64 均可正常使用。',
      a2: '系统 CA 证书：可选。规则模式 mitm / quic / migration 依赖根证书，写入系统信任库需要 root（su + certutil）；未 root 设备可导出 PEM 手动安装为用户证书。'
    },
    {
      q: '支持哪些 Android 版本和设备？',
      a: 'Android 7.0（API 24）及以上。一般用户直接从 Releases 下载 arm64-v8a APK 安装；MuMu 等 x86_64 模拟器请使用源码构建 -PdebugAbi=x86_64 的调试包。'
    },
    {
      q: '证书相关的规则模式在手机上怎么用？',
      list: [
        { label: 'mitm / quic / migration', desc: '需要 root 写入系统信任库后生效' },
        { label: '未 root', desc: '导出 PEM 手动安装为用户证书，仅对声明信任它的应用生效' },
        { label: '缺证书环境', desc: '内置规则导入时自动降级为 tls-rf，并汇报改写条数' },
      ]
    },
    {
      q: 'Snishaper-Droid 是否开源免费？',
      a: '是的，项目采用 AGPL-3.0 开源许可证，完全免费。源码托管在 GitHub（SnishaperTeam/Snishaper-Droid），接受社区贡献。'
    },
  ],
  steps: [
    {
      num: '1',
      title: '下载安装',
      desc: '从 GitHub Releases 下载最新稳定版 APK（arm64-v8a），安装到 Android 7.0 及以上设备。',
      note: { type: 'mono', text: 'Android 7.0+ · arm64-v8a' },
    },
    {
      num: '2',
      title: '启动引擎',
      desc: '首次启动自动播种默认规则集，在 Dashboard 一键启动 / 停止代理引擎。',
      note: { type: 'dot', text: '无需 root' },
    },
    {
      num: '3',
      title: '全局代理',
      desc: '开启 VpnService 并授权系统 VPN，TUN 接管全局流量，按规则智能分流。',
      note: { type: 'badges', badges: ['TLS-RF', 'DoH', 'NAT64'] },
    },
  ],
  tips: [
    '混合端口默认 127.0.0.1:8080，同时支持 HTTP CONNECT 与 SOCKS5',
    '多配置档案支持命名快照一键切换规则与设置',
    '诊断包一键打包运行状态与日志，经系统分享面板导出',
    'MuMu 等 x86_64 模拟器请从源码构建调试包',
  ],
  stackDesc: 'Kotlin 宿主 + WebView 渲染桌面版 React 19 / MUI 前端；snishaper-core 经 gomobile bind 编译为 AAR 进程内运行；VpnService + sing-tun + gvisor 提供 TUN 数据面。',
  stackItems: [
    { label: 'Kotlin', text: 'WebView 宿主与桥接' },
    { label: 'React 19', text: 'MUI 前端（与桌面同源）' },
    { label: 'gomobile', text: 'snishaper-core.aar' },
    { label: 'AGPL-3.0', text: '开源免费' },
  ],
  stackTermRows: [
    { label: 'Android 应用', badge: 'WebView + Kotlin' },
    { label: 'Snishaper-Droid', badge: 'VpnService TUN + core', badgeClass: '' },
    { label: '', badge: 'TLS-RF / DoH / NAT64' },
    { label: '目标网站', badge: '畅通', badgeClass: 'ok' },
  ],
  downloadTitle: '把 SniShaper 装进口袋',
  downloadDesc: '下载 Snishaper-Droid Android 版本。AGPL-3.0 开源，无需注册。',
  downloadCta: '下载 Android APK',
  downloadFooter: ['Android 7.0+', '无需 root', '开源项目'],
  modalTitle: '选择下载方式',
  assetGroupRules: [
    { key: 'android-apk', icon: 'mdi:cellphone-android', title: 'Android APK', pattern: /\.apk$/i },
    { key: 'android-aab', icon: 'mdi:google-play', title: 'Android App Bundle (aab)', pattern: /\.aab$/i },
    { key: 'core-aar', icon: 'mdi:language-go', title: 'Go 核心库 (aar)', pattern: /\.aar$/i },
    { key: 'meta', icon: 'mdi:file-check', title: '签名与校验文件', pattern: /^(SHA256SUMS|SIGNING)\.txt$/i },
  ],
  downloadCards: [
    {
      icon: 'mdi:cellphone-android',
      title: 'Android APK',
      buttons: [
        { icon: 'mdi:github', label: 'GitHub 原链下载', kind: 'asset', assetPattern: /\.apk$/i, fallbackUrl: 'https://github.com/SnishaperTeam/Snishaper-Droid/releases/download/v1.30.3.2/snishaper-droid-1.30.3.2.apk' },
        { icon: 'mdi:flash', label: '加速站下载', kind: 'asset', assetPattern: /\.apk$/i, fallbackUrl: 'https://github.com/SnishaperTeam/Snishaper-Droid/releases/download/v1.30.3.2/snishaper-droid-1.30.3.2.apk', proxy: true },
      ],
    },
    {
      icon: 'mdi:google-play',
      title: 'Android App Bundle (aab)',
      buttons: [
        { icon: 'mdi:github', label: 'GitHub 原链下载', kind: 'asset', assetPattern: /\.aab$/i, fallbackUrl: 'https://github.com/SnishaperTeam/Snishaper-Droid/releases/download/v1.30.3.2/snishaper-droid-1.30.3.2.aab' },
        { icon: 'mdi:flash', label: '加速站下载', kind: 'asset', assetPattern: /\.aab$/i, fallbackUrl: 'https://github.com/SnishaperTeam/Snishaper-Droid/releases/download/v1.30.3.2/snishaper-droid-1.30.3.2.aab', proxy: true },
      ],
    },
  ],
  extraLinks: [
    { icon: 'mdi:github', label: '全部资产与历史版本', kind: 'static', url: 'https://github.com/SnishaperTeam/Snishaper-Droid/releases' },
    { icon: 'mdi:code-tags', label: '查看源码', kind: 'static', url: 'https://github.com/SnishaperTeam/Snishaper-Droid' },
  ],
}

export const coreConfig: SoftwareProjectConfig = {
  id: 'snishaper-core',
  rootClass: 'snishaper-page',
  gradientClass: 'snip-gradient',
  versionTag: 'Go 核心库',
  showStars: true,
  fallbackVersion: '0.8.14',
  title: 'snishaper-core',
  headline: '一套引擎，驱动全家产品',
  subtitle: 'SniShaper 系列客户端共用的 Go 核心库：代理引擎、规则演化、TUN、证书管理、订阅解析，开箱即用。',
  divider: '// snishaper-core',
  repo: 'SnishaperTeam/snishaper-core',
  workerBase: 'https://github.jetcpp.ccwu.cc',
  releasesUrl: 'https://github.com/SnishaperTeam/snishaper-core/releases',
  terminal: {
    barTitle: 'go get',
    command: 'go get github.com/SnishaperTeam/snishaper-core',
    status: '模块就绪：17 个导出包可用',
    stats: [
      { label: '语言', value: 'Go' },
      { label: '许可证', value: 'AGPL-3.0' },
      { label: '引擎', value: 'proxy' },
      { label: '版本', value: '', version: true },
    ],
  },
  navLabels: {
    features: '功能特性',
    tech: '包结构',
    faq: '常见问题',
    quickstart: '快速接入',
    changelog: '更新日志',
    download: '获取',
  },
  heroButtons: [
    { icon: 'mdi:book-open-variant', label: '查看 API 文档', action: 'link', target: '/project/snishaper-core/api/' },
    { icon: 'mdi:cube-outline', label: '了解包结构', action: 'scroll', target: 'tech' },
  ],
  features: [
    { icon: 'mdi:engine-outline', title: 'proxy 引擎', desc: 'MITM/SOCKS5 代理服务器、TLS 分片、QUIC 重建、规则匹配一条龙，RuleManager 域名索引毫秒级命中。' },
    { icon: 'mdi:dna-variant', title: 'evolution 规则演化', desc: '对站点规则做自动化 A/B 测试，从真实连通性数据里进化出最优分流策略。' },
    { icon: 'mdi:certificate-outline', title: 'certmanager', desc: 'MITM CA 证书生成与安装向导，签发流程全部内置。' },
    { icon: 'mdi:cloud-outline', title: 'cfpool 优选 IP', desc: 'Cloudflare IP 池拉取与延迟测速，自动挑出最快节点。' },
    { icon: 'mdi:dns-outline', title: 'dohresolver', desc: 'DoH（DNS over HTTPS）解析器，加密域名解析。' },
    { icon: 'mdi:lan-connect', title: 'singtun / TUN', desc: '基于 sing-tun 的虚拟网卡接入，全局流量接管。' },
    { icon: 'mdi:rss', title: 'subscription', desc: '订阅链接抓取与解析，统一转换为内部节点格式。' },
    { icon: 'mdi:layers-outline', title: 'tlsfrag / quicrewrite', desc: 'TLS 记录分片与 QUIC 重写底层件，可独立使用。' },
  ],
  techCards: [
    { badge: 'proxy', tag: '核心引擎', desc: '代理服务器 + 规则引擎 + 流量改写，SniShaper 与 Snishaper-Droid 共用同一数据面，行为一致。' },
    { badge: 'evolution', tag: '规则演化', desc: 'tester / generator / analyzer 三件套：用真实请求结果反馈规则生成，闭环进化。' },
    { badge: 'internal', tag: '质量内建', desc: '零全局可变状态、log.Logger 注入、functional options，可嵌入任意应用进程。' },
  ],
  highlight: {
    icon: 'mdi:source-branch',
    title: '同源引擎',
    desc: '桌面版 SniShaper、Android 版 Snishaper-Droid 的核心都从这里来——一次修复，全线受益。',
  },
  faqs: [
    {
      q: '如何引入 snishaper-core？',
      a: '在项目目录执行 go get github.com/SnishaperTeam/snishaper-core，然后按需导入子包，例如 import "github.com/SnishaperTeam/snishaper-core/proxy"。Go 模块系统会自动解析依赖。'
    },
    {
      q: '它和 SniShaper 主程序是什么关系？',
      a: 'snishaper-core 是纯 Go 库，不含 GUI 和应用层逻辑。SniShaper 桌面版、Snishaper-Droid Android 版都把它作为引擎依赖：应用进程通过 functional options 注入配置和日志，直接调用库内 API。'
    },
    {
      q: '许可证是什么？可以商用吗？',
      a: 'AGPL-3.0。你可以自由使用、修改和分发，但基于它构建并对外提供网络服务的应用必须同样开源。内部自用没有额外义务。'
    },
    {
      q: '哪里有完整的 API 说明？',
      a: '本站提供全量中文 API 文档（/project/snishaper-core/api/ 路径，按包分页），仓库内 docs/api/ 目录同步维护一份。GoDoc/pkg.go.dev 也可直接浏览。'
    },
  ],
  steps: [
    {
      num: '1',
      title: '安装模块',
      desc: '在 Go 项目根目录执行 go get，模块会加入 go.mod 依赖。',
      note: { type: 'mono', text: 'go get github.com/SnishaperTeam/snishaper-core' },
    },
    {
      num: '2',
      title: '导入子包',
      desc: '按需导入 proxy、certmanager、singtun 等子包，不要导入整个模块根路径。',
      note: { type: 'mono', text: 'import "…/snishaper-core/proxy"' },
    },
    {
      num: '3',
      title: '注入并启动',
      desc: '用 functional options 构造引擎实例，注入 log.Logger，调用 Start 即可。',
      note: { type: 'dot', text: '详见 /api/proxy 文档' },
    },
  ],
  tips: [
    '内部包（internal/）不对外导出，文档仅供贡献者参考',
    '所有引擎实例都是进程内对象，可随应用生命周期启停',
    'API 文档按包分页：/project/snishaper-core/api/proxy、/project/snishaper-core/api/evolution …',
    '遇到行为差异先对齐 core 版本，SniShaper 与 Snishaper-Droid 共用同一份引擎',
  ],
  stackDesc: 'snishaper-core 是标准 Go module：proxy 作为数据面核心，evolution 驱动规则进化，certmanager/cfpool/dohresolver/singtun/subscription 提供周边能力，全部以库的形式嵌入宿主应用。',
  stackItems: [
    { label: 'Go', text: '标准 module，无 CGO 依赖' },
    { label: 'AGPL-3.0', text: '开源许可证' },
    { label: 'proxy', text: '核心引擎包' },
    { label: '17 包', text: '全部有中文 API 文档' },
  ],
  stackTermRows: [
    { label: '应用层', badge: 'SniShaper / Snishaper-Droid / CLI' },
    { label: 'snishaper-core', badge: 'proxy · evolution · singtun …', badgeClass: '' },
    { label: '', badge: '网络层' },
    { label: '目标站点', badge: '可达', badgeClass: 'ok' },
  ],
  downloadTitle: '把引擎装进你的项目',
  downloadDesc: '一条 go get 引入全部能力。AGPL-3.0 开源，接受社区贡献。',
  downloadCta: '获取源码',
  downloadFooter: ['Go 1.22+', 'AGPL-3.0', '语义化版本'],
  modalTitle: '选择获取方式',
  downloadCards: [
    {
      icon: 'mdi:github',
      title: '源码仓库',
      buttons: [
        { icon: 'mdi:github', label: 'GitHub 克隆', kind: 'static', url: 'https://github.com/SnishaperTeam/snishaper-core' },
        { icon: 'mdi:flash', label: '加速站克隆', kind: 'static', url: 'https://v6.gh-proxy.org/https://github.com/SnishaperTeam/snishaper-core' },
      ],
    },
    {
      icon: 'mdi:package-variant-closed',
      title: '模块依赖',
      buttons: [
        { icon: 'mdi:language-go', label: 'pkg.go.dev', kind: 'static', url: 'https://pkg.go.dev/github.com/SnishaperTeam/snishaper-core' },
        { icon: 'mdi:tag-outline', label: '版本发布', kind: 'static', url: 'https://github.com/SnishaperTeam/snishaper-core/releases' },
      ],
    },
  ],
  extraLinks: [
    { icon: 'mdi:book-open-variant', label: 'API 文档', kind: 'static', url: '/project/snishaper-core/api/' },
    { icon: 'mdi:file-document-outline', label: '设计文档', kind: 'static', url: 'https://github.com/SnishaperTeam/snishaper-core/blob/main/docs/DESIGN.md' },
  ],
}
