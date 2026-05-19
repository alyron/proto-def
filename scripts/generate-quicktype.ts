import { quicktype, InputData, JSONSchemaInput, type LanguageName } from 'quicktype-core';
import { schemaForTypeScriptSources } from 'quicktype-typescript-input';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');

interface SchemaConfig {
  name: string;
  file: string;
}

const targetLanguages: Record<string, LanguageName> = {
  'go': 'go',
  'java': 'java',
  'swift': 'swift',
  'kotlin': 'kotlin',
  'rust': 'rust',
  'csharp': 'cs',
  'python': 'python',
  'ruby': 'ruby',
  'dart': 'dart',
  'elm': 'elm',
  'typescript': 'typescript',
  'javascript': 'javascript',
};

async function scanTypesDirectory(): Promise<SchemaConfig[]> {
  const typesDir = path.join(rootDir, 'src/types');
  const files = await fs.readdir(typesDir);
  const schemas: SchemaConfig[] = [];

  for (const file of files) {
    if (!file.endsWith('.ts') || file === 'index.ts') {
      continue;
    }

    const filePath = path.join(typesDir, file);
    const content = await fs.readFile(filePath, 'utf-8');
    const relativePath = path.relative(rootDir, filePath);

    const interfaceRegex = /export\s+interface\s+(\w+)/g;
    let match;
    while ((match = interfaceRegex.exec(content)) !== null) {
      schemas.push({ name: match[1], file: relativePath });
    }

    const typeRegex = /export\s+type\s+(\w+)\s*=/g;
    while ((match = typeRegex.exec(content)) !== null) {
      schemas.push({ name: match[1], file: relativePath });
    }
  }

  return schemas;
}

async function generateFromTypeScript(
  typeName: string,
  tsFile: string,
  targetLang: LanguageName,
  outputDir: string
): Promise<void> {
  const schema = schemaForTypeScriptSources([tsFile]);

  const inputData = new InputData();
  await inputData.addSource('schema', schema, () => new JSONSchemaInput(undefined));

  const result = await quicktype({
    inputData,
    lang: targetLang,
    rendererOptions: {
      'just-types': 'true',
      'package': 'com.example.model',
    },
  });

  const langDir = path.join(outputDir, targetLang);
  await fs.ensureDir(langDir);

  const ext = getFileExtension(targetLang);
  const content = result.lines.join('\n');

  const typeBlocks = splitTypeBlocks(content, targetLang);

  for (const [name, block] of typeBlocks) {
    const fileName = `${name}.${ext}`;
    const filePath = path.join(langDir, fileName);
    await fs.writeFile(filePath, block, 'utf-8');
    console.log(`Generated: ${filePath}`);
  }
}

function splitTypeBlocks(content: string, lang: string): Map<string, string> {
  const blocks = new Map<string, string>();

  if (lang === 'java') {
    const regex = /^\/\/ (\w+)\.java\s*\n([\s\S]*?)(?=^\/\/ \w+\.java|\Z)/gm;
    let match;
    while ((match = regex.exec(content)) !== null) {
      const name = match[1];
      const block = match[2].trim();
      blocks.set(name, block);
    }
  } else if (lang === 'go') {
    const regex = /^type (\w+) struct \{[\s\S]*?\n\}/gm;
    let match;
    while ((match = regex.exec(content)) !== null) {
      const name = match[1];
      const block = match[0];
      blocks.set(name, `package models\n\n${block}\n`);
    }
  } else {
    blocks.set('types', content);
  }

  return blocks;
}

function getFileExtension(lang: string): string {
  const extensions: Record<string, string> = {
    'go': 'go',
    'java': 'java',
    'swift': 'swift',
    'kotlin': 'kt',
    'rust': 'rs',
    'csharp': 'cs',
    'cs': 'cs',
    'python': 'py',
    'ruby': 'rb',
    'dart': 'dart',
    'elm': 'elm',
    'typescript': 'ts',
    'javascript': 'js',
  };
  return extensions[lang] || 'txt';
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const targetArg = args.find(arg => arg.startsWith('--target='));
  const target = targetArg ? targetArg.split('=')[1] : 'all';

  const outputDir = path.join(rootDir, 'generated-quicktype');
  await fs.ensureDir(outputDir);

  const schemas = await scanTypesDirectory();

  console.log('Generating code from TypeScript interfaces...');
  console.log(`Target: ${target}`);
  console.log(`Output: ${outputDir}`);
  console.log(`Found ${schemas.length} types:\n`);

  for (const schema of schemas) {
    console.log(`  - ${schema.name} (${schema.file})`);
  }
  console.log('');

  for (const schema of schemas) {
    const tsFile = path.join(rootDir, schema.file);

    if (target === 'all') {
      for (const [langName, langId] of Object.entries(targetLanguages)) {
        try {
          await generateFromTypeScript(schema.name, tsFile, langId as LanguageName, outputDir);
        } catch (error) {
          console.error(`Error generating ${langName} for ${schema.name}:`, error);
        }
      }
    } else if (targetLanguages[target]) {
      const langId = targetLanguages[target];
      try {
        await generateFromTypeScript(schema.name, tsFile, langId, outputDir);
      } catch (error) {
        console.error(`Error generating ${target} for ${schema.name}:`, error);
      }
    } else {
      console.error(`Unknown target: ${target}`);
      process.exit(1);
    }
  }

  console.log('\nCode generation completed!');
}

main().catch(console.error);
