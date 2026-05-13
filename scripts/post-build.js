const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const dist = path.resolve(root, 'dist/map4ng');
const projects = path.resolve(root, 'projects/mapng');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

console.log('🛠️ Starting post-build process...');

// 1. Ensure directories
ensureDir(path.join(dist, 'styles'));
ensureDir(path.join(dist, 'schematics/ng-add'));

// 2. Build CSS
console.log('🎨 Building CSS...');
try {
  execSync('node scripts/build-css.js', { stdio: 'inherit' });
} catch (e) {
  console.error('❌ CSS build failed');
  process.exit(1);
}

// 3. Copy Schematics
console.log('📜 Copying Schematics...');
const schematicFiles = [
  'schematics/collection.json',
  'schematics/package.json',
  'schematics/ng-add/index.js',
  'schematics/ng-add/index.d.ts'
];

schematicFiles.forEach(file => {
  const src = path.join(projects, file);
  const dest = path.join(dist, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`✅ Copied ${file}`);
  } else {
    // Try to find in dist/mapng if they were compiled there (legacy)
    const legacySrc = path.join(root, 'dist/mapng', file);
    if (fs.existsSync(legacySrc)) {
        fs.copyFileSync(legacySrc, dest);
        console.log(`✅ Copied ${file} (from legacy dist)`);
    } else {
        console.warn(`⚠️ Warning: ${file} not found in ${src}`);
    }
  }
});

console.log('✅ Post-build process completed!');
