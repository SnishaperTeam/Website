import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.join(__dirname, '..')
const src = path.join(projectRoot, 'dist')
const dest = path.join(projectRoot, '..', '..')

if (!fs.existsSync(src)) { console.error('dist not found'); process.exit(1) }

// content-hashed build output accumulates forever without an explicit clean
for (const dir of ['assets', 'blog', 'project', 'api']) {
  if (fs.existsSync(path.join(src, dir))) {
    fs.rmSync(path.join(dest, dir), { recursive: true, force: true })
  }
}

fs.cpSync(src, dest, { recursive: true, force: true })

// root functions/ is the source of truth; refresh the mirror wrangler packages (sibling of dist)
const functionsSrc = path.join(dest, 'functions')
const functionsMirror = path.join(projectRoot, 'functions')
if (fs.existsSync(functionsSrc)) {
  fs.rmSync(functionsMirror, { recursive: true, force: true })
  fs.cpSync(functionsSrc, functionsMirror, { recursive: true })
  console.log(`Synced ${functionsSrc} -> ${functionsMirror}`)
}

const rootWrangler = path.join(dest, 'wrangler.toml')
fs.writeFileSync(
  rootWrangler,
  [
    'name = "jetcpppages"',
    'compatibility_date = "2024-11-01"',
    'pages_build_output_dir = "build/vue-app/dist"',
    '',
    '[vars]',
    'WRANGLER_CFG_MARK = "yes"',
    '',
    '[[d1_databases]]',
    'binding = "DB"',
    'database_name = "snishaper-web"',
    'database_id = "35660f49-87c6-46a3-9215-f2518733ab27"',
    '',
  ].join('\n'),
)
console.log('Deployed wrangler.toml (pages root)')

console.log(`Deployed ${src} -> ${dest}`)
