// Builds the library and packs it into dist/map4ng-<version>.tgz.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const postcss = require('postcss');
const tailwindcss = require('@tailwindcss/postcss');
const autoprefixer = require('autoprefixer');

const root = path.resolve(__dirname, '..');
const project = path.join(root, 'projects/mapng');
const dist = path.join(root, 'dist/map4ng');
// Outside `dist/map4ng`, which ng-packagr empties while the other steps run.
const schematicsOutput = path.join(root, 'dist/schematics');

/** Runs the command of an installed package, without the start-up time of `npx`. */
function run(packageName, command, ...args) {
  const manifest = require.resolve(`${packageName}/package.json`, { paths: [root] });
  const file = path.join(path.dirname(manifest), require(manifest).bin[command]);
  return new Promise((resolve, reject) => {
    spawn(process.execPath, [file, ...args], { cwd: root, stdio: 'inherit' })
      .on('error', reject)
      .on('exit', (code) =>
        code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} failed`)),
      );
  });
}

async function buildCss() {
  const from = path.join(project, 'styles/lib.css');
  const plugins = [tailwindcss(), autoprefixer()];
  const { css } = await postcss(plugins).process(fs.readFileSync(from, 'utf8'), { from });
  return css;
}

async function build() {
  fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });

  const [css] = await Promise.all([
    buildCss(),
    run('@angular/cli', 'ng', 'build', 'mapng'),
    run('typescript', 'tsc', '-p', 'projects/mapng/schematics/tsconfig.schematics.json'),
  ]);

  fs.mkdirSync(path.join(dist, 'styles'), { recursive: true });
  fs.writeFileSync(path.join(dist, 'styles/lib.css'), css);

  fs.renameSync(schematicsOutput, path.join(dist, 'schematics'));
  for (const file of ['schematics/collection.json', 'schematics/package.json']) {
    fs.copyFileSync(path.join(project, file), path.join(dist, file));
  }
  // ng-packagr leaves nested package.json files out of the package, but without this one Node loads
  // the schematics as ES modules and `ng add` silently does nothing.
  fs.appendFileSync(path.join(dist, '.npmignore'), '\n!schematics/package.json\n');

  fs.copyFileSync(path.join(root, 'LICENSE'), path.join(dist, 'LICENSE'));
}

build().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
