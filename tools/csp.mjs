// Gera o vercel.json com os cabeçalhos de segurança do Athon (inclui a "impressão digital" do script do app).
// Rode depois de mudar o index.html ou o endereço do servidor:  node tools/csp.mjs
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path'; import url from 'node:url';
const root = path.join(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${crypto.createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
let server = ''; try { server = (fs.readFileSync(path.join(root, 'config.js'), 'utf8').match(/ATHON_CONFIG\s*=\s*\{\s*server:\s*'([^']*)'/) || [])[1] || ''; } catch {}
const connect = ["'self'", 'https://*.workers.dev', 'https://*.pages.dev', 'https://*.vercel.app'];
let stats = ''; try { stats = (fs.readFileSync(path.join(root, 'config.js'), 'utf8').match(/stats:\s*'([^']*)'/) || [])[1] || ''; } catch {}
for (const u of [stats]) { if (!u) continue; try { const o = new URL(u).origin; if (!/\.(workers\.dev|pages\.dev|vercel\.app)$/.test(o)) connect.push(o); } catch {} }
if (server) { try { const o = new URL(server).origin; if (!o.endsWith('.workers.dev')) connect.push(o); } catch {} }
const csp = [
  "default-src 'self'", `script-src 'self' ${scripts.join(' ')}`, "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.basemaps.cartocdn.com", "font-src 'self' data:", `connect-src ${connect.join(' ')}`,
  "media-src 'self' blob: data:", "worker-src 'self'", "manifest-src 'self'", "object-src 'none'", "base-uri 'none'",
  "form-action 'none'", "frame-ancestors 'none'", 'upgrade-insecure-requests',
].join('; ');
const sec = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(), microphone=(), payment=(), usb=(), interest-cohort=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];
const out = { headers: [
  { source: '/(.*)', headers: sec },
  { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
  { source: '/index.html', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
  { source: '/config.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
] };
fs.writeFileSync(path.join(root, 'vercel.json'), JSON.stringify(out, null, 2) + '\n');
console.log('vercel.json atualizado. Scripts autorizados:', scripts.length, '| servidor:', server || '(não configurado)');
