import { Rule, SchematicContext, Tree, chain } from '@angular-devkit/schematics';
import { updateWorkspace } from '@schematics/angular/utility/workspace';
import { NodePackageInstallTask } from '@angular-devkit/schematics/tasks';
import {
  addPackageJsonDependency,
  getPackageJsonDependency,
  NodeDependencyType,
} from '@schematics/angular/utility/dependencies';

/**
 * Adds the necessary peer dependencies to the project's package.json
 */
function addDependencies(): Rule {
  return (host: Tree) => {
    const dependencies = [
      { name: 'maplibre-gl', version: '^5.24.1' },
      { name: '@lucide/angular', version: '^1.14.0' },
      { name: 'tailwindcss', version: '^4.0.0' },
      { name: 'tailwindcss-animate', version: '^1.0.7' },
    ];

    dependencies.forEach((dep) => {
      // It can be in `devDependencies`, where Angular puts Tailwind: keep the version of the project.
      if (getPackageJsonDependency(host, dep.name)) return;
      addPackageJsonDependency(host, {
        type: NodeDependencyType.Default,
        name: dep.name,
        version: dep.version,
        overwrite: false,
      });
    });

    return host;
  };
}

const PLUGIN = '@plugin "tailwindcss-animate";';
const LIBRARY_IMPORT = '@import "map4ng/styles/lib.css";';
const TAILWIND_IMPORT = /@import\s+(['"])tailwindcss\1[^;]*;/;

/** Adds the library lines that `content` lacks, right after the Tailwind import. */
function addLibraryStyles(content: string, stylesheet: string): string {
  const depth = stylesheet.split('/').filter((part) => part && part !== '.').length - 1;
  const source = `@source "${'../'.repeat(depth) || './'}node_modules/map4ng";`;

  const has = (text: string) => content.replace(/'/g, '"').includes(text);
  const missing = [PLUGIN, LIBRARY_IMPORT].filter((line) => !has(line));

  if (missing.length > 0) {
    const tailwind = content.match(TAILWIND_IMPORT)?.[0];
    content = tailwind
      ? content.replace(tailwind, () => [tailwind, ...missing].join('\n'))
      : [...missing, content].join('\n');
  }
  return has('node_modules/map4ng"') ? content : `${content.trimEnd()}\n${source}\n`;
}

/**
 * Adds the library styles to the project's main stylesheet
 */
function addStyles(options: NgAddOptions): Rule {
  return (tree: Tree, context: SchematicContext) =>
    updateWorkspace((workspace) => {
      const project = options.project
        ? workspace.projects.get(options.project)
        : [...workspace.projects.values()].find(
            (candidate) => candidate.extensions['projectType'] === 'application',
          );

      const styles = (project?.targets.get('build')?.options?.['styles'] ?? []) as (
        | string
        | { input: string }
      )[];
      const stylesheet = styles
        .map((style) => (typeof style === 'string' ? style : style.input))
        .find((path) => !path.includes('node_modules') && tree.exists(path));

      if (!stylesheet) {
        context.logger.warn(
          `Could not find the main stylesheet. Add these lines to it:\n${PLUGIN}\n${LIBRARY_IMPORT}`,
        );
        return;
      }

      const content = tree.readText(stylesheet);
      const updated = addLibraryStyles(content, stylesheet);
      if (updated !== content) {
        tree.overwrite(stylesheet, updated);
        context.logger.info(`✅ Updated ${stylesheet} with library imports and source scanning.`);
      }
    });
}

export interface NgAddOptions {
  /** Project to configure. Defaults to the first application. */
  project?: string;
}

export function ngAdd(options: NgAddOptions = {}): Rule {
  return (tree: Tree, context: SchematicContext) => {
    context.logger.info('🚀 Configuring map4ng...');

    return chain([
      addDependencies(),
      addStyles(options),
      (_tree: Tree, context: SchematicContext) => {
        context.addTask(new NodePackageInstallTask());
        context.logger.info('✅ Dependencies added and styles configured.');
      },
    ]);
  };
}
