import {
  Rule,
  SchematicContext,
  Tree,
  chain,
} from '@angular-devkit/schematics';
import { updateWorkspace } from '@schematics/angular/utility/workspace';
import { NodePackageInstallTask } from '@angular-devkit/schematics/tasks';
import {
  addPackageJsonDependency,
  NodeDependencyType,
} from '@schematics/angular/utility/dependencies';

/**
 * Adds the necessary peer dependencies to the project's package.json
 */
function addDependencies(): Rule {
  return (host: Tree) => {
    const dependencies = [
      { name: 'maplibre-gl', version: '^5.0.0' },
      { name: '@lucide/angular', version: '^1.14.0' },
      { name: 'tailwindcss', version: '^4.0.0' },
      { name: 'tailwindcss-animate', version: '^1.0.7' },
    ];

    dependencies.forEach((dep) => {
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

/**
 * Adds the library styles to the project's main stylesheet
 */
function addStyles(): Rule {
  return (tree: Tree, context: SchematicContext) => {
    return updateWorkspace((workspace) => {
      const projectName =
        (workspace.extensions['defaultProject'] as string) ||
        Array.from(workspace.projects.keys())[0];

      const project = workspace.projects.get(projectName);
      if (!project) return;

      const buildTarget = project.targets.get('build');
      if (!buildTarget || !buildTarget.options) return;

      const styles = buildTarget.options['styles'] as (
        | string
        | { input: string }
      )[];
      if (!styles || styles.length === 0) return;

      const mainStylePath =
        typeof styles[0] === 'string' ? styles[0] : (styles[0] as any).input;

      if (mainStylePath && tree.exists(mainStylePath)) {
        let content = tree.read(mainStylePath)?.toString('utf-8') || '';
        const importStr = '@import "mapcn-angular/styles/lib.css";';
        const sourceStr = '@source "../node_modules/mapcn-angular";';
        const pluginStr = '@plugin "tailwindcss-animate";';

        let modified = false;

        // Add tailwindcss-animate plugin if using Tailwind 4
        if (!content.includes(pluginStr)) {
          if (content.includes('@import "tailwindcss";')) {
            content = content.replace(
              '@import "tailwindcss";',
              `@import "tailwindcss";\n${pluginStr}`,
            );
          } else if (content.includes("@import 'tailwindcss';")) {
            content = content.replace(
              "@import 'tailwindcss';",
              `@import 'tailwindcss';\n${pluginStr}`,
            );
          }
          modified = true;
        }

        if (!content.includes(importStr)) {
          if (content.includes(pluginStr)) {
            content = content.replace(pluginStr, `${pluginStr}\n${importStr}`);
          } else if (content.includes('@import "tailwindcss";')) {
            content = content.replace(
              '@import "tailwindcss";',
              `@import "tailwindcss";\n${importStr}`,
            );
          } else {
            content = `${importStr}\n${content}`;
          }
          modified = true;
        }

        if (!content.includes(sourceStr)) {
          content = `${content}\n${sourceStr}`;
          modified = true;
        }

        if (modified) {
          tree.overwrite(mainStylePath, content);
          context.logger.info(
            `✅ Updated ${mainStylePath} with library imports and source scanning.`,
          );
        }
      } else {
        context.logger.warn(
          `Could not find main stylesheet to inject imports. Please add manually: ${mainStylePath}`,
        );
      }
    });
  };
}

export function ngAdd(): Rule {
  return (tree: Tree, context: SchematicContext) => {
    context.logger.info('🚀 Configuring mapcn-angular...');

    return chain([
      addDependencies(),
      addStyles(),
      (_tree: Tree, context: SchematicContext) => {
        context.addTask(new NodePackageInstallTask());
        context.logger.info('✅ Dependencies added and styles configured.');
      },
    ]);
  };
}
