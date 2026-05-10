const postcss = require('postcss');
const tailwindcss = require('@tailwindcss/postcss');
const fs = require('fs');
const path = require('path');

const inputPath = path.resolve(__dirname, '../projects/ngx-maplibre/styles/lib.css');
const outputPath = path.resolve(__dirname, '../dist/ngx-maplibre/styles/lib.css');
const outputDir = path.dirname(outputPath);

const css = fs.readFileSync(inputPath, 'utf8');

postcss([tailwindcss()])
  .process(css, { from: inputPath, to: outputPath })
  .then((result) => {
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    fs.writeFileSync(outputPath, result.css);
    console.log(`Compiled Tailwind CSS: ${outputPath} (${result.css.length} bytes)`);
  })
  .catch((err) => {
    console.error('CSS compilation failed:', err);
    process.exit(1);
  });
