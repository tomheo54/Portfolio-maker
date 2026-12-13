const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const defaultFiles = [
  'src/templates/archetypes/TemplateInlineEdit.tsx',
  'src/templates/archetypes/FolioFlowTemplate.tsx',
  'src/templates/archetypes/StudioAtelierTemplate.tsx',
  'src/templates/archetypes/ContourTelemetryTemplate.tsx',
  'src/templates/archetypes/CyberLanyardTemplate.tsx',
  'src/templates/archetypes/KineticGalleryTemplate.tsx',
];
const files = process.argv.slice(2);
const targets = files.length > 0 ? files : defaultFiles;

let errorCount = 0;
for (const file of targets) {
  const sourcePath = path.resolve(file);
  const source = fs.readFileSync(sourcePath, 'utf8');
  const sourceFile = ts.createSourceFile(
    sourcePath,
    source,
    ts.ScriptTarget.ES2022,
    true,
    sourcePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const result = ts.transpileModule(source, {
    fileName: sourcePath,
    reportDiagnostics: true,
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const errors = [
    ...(sourceFile.parseDiagnostics ?? []),
    ...(result.diagnostics ?? []).filter(
      (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
    ),
  ];
  const scopes = new Set([
    ts.SyntaxKind.SourceFile,
    ts.SyntaxKind.Block,
    ts.SyntaxKind.CaseBlock,
    ts.SyntaxKind.CatchClause,
    ts.SyntaxKind.ForStatement,
    ts.SyntaxKind.ForInStatement,
    ts.SyntaxKind.ForOfStatement,
  ]);
  const visit = (node) => {
    if (scopes.has(node.kind)) {
      const names = new Map();
      const declarations = [];
      const collect = (child) => {
        if (child !== node && scopes.has(child.kind)) return;
        if (ts.isVariableDeclaration(child) && ts.isVariableDeclarationList(child.parent)) {
          const bindingNames = (name) => {
            if (ts.isIdentifier(name)) declarations.push({ name: name.text, node: name });
            else if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name)) {
              for (const element of name.elements) {
                if (ts.isBindingElement(element)) bindingNames(element.name);
              }
            }
          };
          bindingNames(child.name);
        }
        ts.forEachChild(child, collect);
      };
      collect(node);
      for (const declaration of declarations) {
        const previous = names.get(declaration.name);
        if (previous) {
          const start = declaration.node.getStart(sourceFile);
          errors.push({
            category: ts.DiagnosticCategory.Error,
            code: 2451,
            file: sourceFile,
            start,
            messageText: `Duplicate block-scoped declaration '${declaration.name}' (first declared at line ${sourceFile.getLineAndCharacterOfPosition(previous.getStart(sourceFile)).line + 1}).`,
          });
        } else {
          names.set(declaration.name, declaration.node);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (errors.length === 0) continue;
  errorCount += errors.length;
  for (const diagnostic of errors) {
    const position = diagnostic.file?.getLineAndCharacterOfPosition(diagnostic.start ?? 0);
    const location = position ? `${position.line + 1}:${position.character + 1}` : '';
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ');
    process.stderr.write(`${path.relative(process.cwd(), sourcePath)}${location ? `:${location}` : ''} ${message}\n`);
  }
}

if (errorCount > 0) process.exit(1);
process.stdout.write(`Template syntax and duplicate-binding checks passed (${targets.length} files)\n`);
