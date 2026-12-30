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
  'schematics/package.json'
];

schematicFiles.forEach(file => {
  // The compiled schematics are already in dist: `build:schematics` writes them there.
  fs.copyFileSync(path.join(projects, file), path.join(dist, file));
  console.log(`✅ Copied ${file}`);
});

// ng-packagr leaves nested package.json files out of the package, but without this one Node loads
// the schematics as ES modules and `ng add` silently does nothing.
fs.appendFileSync(path.join(dist, '.npmignore'), '\n!schematics/package.json\n');

// 4. Copy the license, which only exists at the root of the repository
fs.copyFileSync(path.join(root, 'LICENSE'), path.join(dist, 'LICENSE'));

console.log('✅ Post-build process completed!');
