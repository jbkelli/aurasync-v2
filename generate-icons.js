const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const svgIcon = `
<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0A0E1A"/>
      <stop offset="100%" style="stop-color:#141824"/>
    </linearGradient>
    <linearGradient id="loopGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#00FF88"/>
      <stop offset="50%" style="stop-color:#00D9FF"/>
      <stop offset="100%" style="stop-color:#00FF88"/>
    </linearGradient>
  </defs>
  
  <rect width="1024" height="1024" fill="url(#bgGradient)" rx="230"/>
  
  <!-- Infinity loop -->
  <path d="M 250 512 C 250 420 180 380 140 380 C 100 380 50 420 50 512 C 50 604 100 644 140 644 C 180 644 250 604 250 512
           M 774 512 C 774 420 844 380 884 380 C 924 380 974 420 974 512 C 974 604 924 644 884 644 C 844 644 774 604 774 512
           M 250 512 C 350 470 674 470 774 512
           M 250 512 C 350 554 674 554 774 512"
        fill="none" stroke="url(#loopGradient)" stroke-width="60" stroke-linecap="round"/>
  
  <!-- A -->
  <text x="140" y="560" font-family="Arial Black, sans-serif" font-size="200" font-weight="900" 
        fill="#0A0E1A" text-anchor="middle">A</text>
  
  <!-- S -->
  <text x="884" y="560" font-family="Arial Black, sans-serif" font-size="200" font-weight="900" 
        fill="#0A0E1A" text-anchor="middle">S</text>
</svg>
`;

const svgAdaptive = `
<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="loopGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#00FF88"/>
      <stop offset="50%" style="stop-color:#00D9FF"/>
      <stop offset="100%" style="stop-color:#00FF88"/>
    </linearGradient>
  </defs>
  
  <!-- Infinity loop for adaptive icon (no background) -->
  <path d="M 250 512 C 250 420 180 380 140 380 C 100 380 50 420 50 512 C 50 604 100 644 140 644 C 180 644 250 604 250 512
           M 774 512 C 774 420 844 380 884 380 C 924 380 974 420 974 512 C 974 604 924 644 884 644 C 844 644 774 604 774 512
           M 250 512 C 350 470 674 470 774 512
           M 250 512 C 350 554 674 554 774 512"
        fill="none" stroke="url(#loopGradient)" stroke-width="60" stroke-linecap="round"/>
  
  <text x="140" y="560" font-family="Arial Black, sans-serif" font-size="200" font-weight="900" 
        fill="#00FF88" text-anchor="middle">A</text>
  <text x="884" y="560" font-family="Arial Black, sans-serif" font-size="200" font-weight="900" 
        fill="#00FF88" text-anchor="middle">S</text>
</svg>
`;

async function generateIcons() {
  const assetsDir = path.join(__dirname, 'assets');
  
  // Generate main icon
  await sharp(Buffer.from(svgIcon))
    .resize(1024, 1024)
    .png()
    .toFile(path.join(assetsDir, 'icon.png'));
  
  // Generate adaptive icon
  await sharp(Buffer.from(svgAdaptive))
    .resize(1024, 1024)
    .png()
    .toFile(path.join(assetsDir, 'adaptive-icon.png'));
  
  // Generate splash icon
  await sharp(Buffer.from(svgIcon))
    .resize(1024, 1024)
    .png()
    .toFile(path.join(assetsDir, 'splash-icon.png'));
  
  // Generate favicon
  await sharp(Buffer.from(svgIcon))
    .resize(48, 48)
    .png()
    .toFile(path.join(assetsDir, 'favicon.png'));
  
  console.log('✅ Icons generated successfully!');
}

generateIcons().catch(console.error);
