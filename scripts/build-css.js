const postcss = require('postcss');
const tailwindcss = require('@tailwindcss/postcss');
const autoprefixer = require('autoprefixer');
const fs = require('fs');
const path = require('path');

const inputPath = path.resolve(__dirname, '../projects/mapng/styles/lib.css');
const outputPath = path.resolve(__dirname, '../dist/map4ng/styles/lib.css');
const outputDir = path.dirname(outputPath);

const css = fs.readFileSync(inputPath, 'utf8');

console.log('🚀 Processing library CSS for Tailwind 4 (Standard)...');

postcss([
  tailwindcss(),
  autoprefixer(),
])
  .process(css, { from: inputPath, to: outputPath })
  .then((result) => {
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    fs.writeFileSync(outputPath, result.css);
    console.log(`✅ Processed CSS: ${outputPath} (${result.css.length} bytes)`);
  })
  .catch((err) => {
    console.error('❌ CSS compilation failed:', err);
    process.exit(1);
  });
