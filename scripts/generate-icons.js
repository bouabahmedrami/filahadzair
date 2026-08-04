#!/usr/bin/env node
// scripts/generate-icons.js
// Run: node scripts/generate-icons.js
// Generates placeholder PWA icons in public/icons/

const fs   = require('fs')
const path = require('path')

const SIZES = [72, 96, 128, 144, 152, 192, 384, 512]
const DIR   = path.join(__dirname, '..', 'public', 'icons')

if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true })

// Generate minimal SVG icon for each size, then save as .png placeholder
// In production, replace with real PNG icons exported from a design tool

const svgIcon = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${size * 0.2}" fill="#166534"/>
  <text x="50%" y="54%" font-size="${size * 0.5}" font-family="Arial" font-weight="bold" fill="#4ade80" text-anchor="middle" dominant-baseline="middle">🌾</text>
</svg>`

SIZES.forEach(size => {
  const svgPath = path.join(DIR, `icon-${size}x${size}.svg`)
  fs.writeFileSync(svgPath, svgIcon(size))
  console.log(`✅ Generated icon-${size}x${size}.svg`)
})

console.log('\n⚠️  SVG icons generated. For production, convert to PNG using:')
console.log('   npx @squoosh/cli --oxipng {} public/icons/*.svg')
console.log('   or use a tool like https://realfavicongenerator.net')
