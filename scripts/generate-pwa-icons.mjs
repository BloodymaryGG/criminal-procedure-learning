/**
 * 从 public/icon.svg 生成 PWA / iOS 所需 PNG 图标
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const publicDir = path.join(root, 'public');
const svg = path.join(publicDir, 'icon.svg');

if (!fs.existsSync(svg)) {
  console.error('缺少 public/icon.svg');
  process.exit(1);
}

const sizes = [
  ['pwa-192x192.png', 192],
  ['pwa-512x512.png', 512],
  ['apple-touch-icon.png', 180],
  ['favicon-32x32.png', 32],
];

for (const [name, size] of sizes) {
  const out = path.join(publicDir, name);
  await sharp(svg).resize(size, size).png().toFile(out);
  console.log('生成', name);
}
