import { quicktype, InputData, JSONSchemaInput } from 'quicktype-core';
import fs from 'fs-extra';
import path from 'path';
import protobuf from 'protobufjs';

const rootDir = process.cwd();

function toPascalCase(str: string): string {
  return str
    .split('_')
    .map(word =>
      word === word.toUpperCase()
        ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join('');
}

function toSnakeCase(str: string): string {
  return str
    .replace(/([A-Z])/g, '_$1')
    .toLowerCase()
    .replace(/^_/, '');
}

function protoTypeToJsonSchemaType(type: string): string {
  const typeMap: Record<string, string> = {
    'string': 'string',
    'int32': 'integer',
    'int64': 'integer',
    'double': 'number',
    'float': 'number',
    'bool': 'boolean',
    'bytes': 'string',
  };
  return typeMap[type] || 'object';
}

function protoTypeToFormat(type: string): string | undefined {
  const formatMap: Record<string, string> = {
    'int32': 'int32',
    'int64': 'int64',
  };
  return formatMap[type];
}

interface MessageDef {
  name: string;
  fields: Record<string, { type: string; rule?: string }>;
}

interface EnumDef {
  name: string;
  values: Record<string, number>;
}

interface TypeBlock {
  name: string;
  content: string;
}

function parseProtoFile(file: string): { messages: MessageDef[]; enums: EnumDef[] } {
  const content = fs.readFileSync(file, 'utf-8');
  const root = protobuf.parse(content, { keepCase: false }).root;

  const messages: MessageDef[] = [];
  const enums: EnumDef[] = [];

  const process = (ns: protobuf.INamespace) => {
    if (ns.nested) {
      for (const [name, item] of Object.entries(ns.nested)) {
        if (item instanceof protobuf.Type) {
          const fields: Record<string, { type: string; rule?: string }> = {};
          for (const [fName, f] of Object.entries(item.fields || {})) {
            fields[fName] = { type: f.type, rule: (f as any).rule };
          }
          messages.push({ name, fields });
        } else if (item instanceof protobuf.Enum) {
          enums.push({ name, values: item.values || {} });
        } else if (item instanceof protobuf.Namespace) {
          process(item);
        }
      }
    }
  };

  process(root);
  return { messages, enums };
}

function generateFullJsonSchema(msg: MessageDef, enums: EnumDef[], allMessages: MessageDef[]): Record<string, unknown> {
  const definitions: Record<string, any> = {};

  for (const enumDef of enums) {
    definitions[enumDef.name] = {
      type: 'string',
      enum: Object.keys(enumDef.values).map(k => k.replace(/^.*_/, '').toLowerCase()),
    };
  }

  for (const m of allMessages) {
    definitions[m.name] = messageToSchemaDefinition(m, enums, allMessages);
  }

  return {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: msg.name,
    ...definitions[msg.name],
    definitions,
  };
}

function messageToSchemaDefinition(msg: MessageDef, enums: EnumDef[], allMessages: MessageDef[]): object {
  const enumNames = enums.map(e => e.name);
  const messageNames = allMessages.map(m => m.name);
  const properties: Record<string, any> = {};
  const required: string[] = [];

  for (const [fName, f] of Object.entries(msg.fields)) {
    if (enumNames.includes(f.type) || messageNames.includes(f.type)) {
      properties[fName] = { $ref: `#/definitions/${f.type}` };
    } else {
      properties[fName] = {
        type: protoTypeToJsonSchemaType(f.type),
        ...(protoTypeToFormat(f.type) && { format: protoTypeToFormat(f.type) }),
      };
    }

    if (f.rule !== 'optional') {
      required.push(fName);
    }
  }

  return {
    type: 'object',
    properties,
    required: required.length > 0 ? required : undefined,
    additionalProperties: false,
  };
}

function getInt32Fields(schema: any): string[] {
  const fields: string[] = [];
  const mainDef = schema.definitions?.[schema.title] || schema;
  
  if (mainDef.properties) {
    for (const [propName, prop] of Object.entries(mainDef.properties)) {
      const propDef = prop as any;
      if (propDef.type === 'integer' && propDef.format === 'int32') {
        fields.push(propName);
      }
    }
  }
  
  return fields;
}

function getInt32FieldsForType(schema: any, typeName: string): string[] {
  const typeDef = schema.definitions?.[typeName];
  if (!typeDef?.properties) return [];

  const fields: string[] = [];
  for (const [propName, prop] of Object.entries(typeDef.properties)) {
    const propDef = prop as any;
    if (propDef.type === 'integer' && propDef.format === 'int32') {
      fields.push(propName);
    }
  }
  return fields;
}

function applyInt32Replacements(content: string, int32Fields: string[]): string {
  let result = content;
  for (const field of int32Fields) {
    const pascalField = toPascalCase(field);

    result = result.replace(
      new RegExp(`private (?:Long|long) ${field};`, 'g'),
      `private int ${field};`
    );
    result = result.replace(
      new RegExp(`public (?:Long|long) get${pascalField}\\(\\)`, 'g'),
      `public int get${pascalField}()`
    );
    result = result.replace(
      new RegExp(`public void set${pascalField}\\((?:Long|long)`, 'g'),
      `public void set${pascalField}(int`
    );
  }
  return result;
}

function splitTsBlocks(content: string): TypeBlock[] {
  const blocks: TypeBlock[] = [];
  const regex = /^export (interface|enum) (\w+)/gm;
  let match: RegExpExecArray | null;
  const positions: { name: string; start: number }[] = [];

  while ((match = regex.exec(content)) !== null) {
    positions.push({ name: match[2], start: match.index });
  }

  for (let i = 0; i < positions.length; i++) {
    const start = positions[i].start;
    const end = i < positions.length - 1 ? positions[i + 1].start : content.length;
    blocks.push({ name: positions[i].name, content: content.slice(start, end).trim() });
  }

  return blocks;
}

function splitGoBlocks(content: string): TypeBlock[] {
  const blocks: TypeBlock[] = [];
  const regex = /^type (\w+) (struct|string|int|float64|bool)/gm;
  let match: RegExpExecArray | null;
  const positions: { name: string; start: number }[] = [];

  while ((match = regex.exec(content)) !== null) {
    positions.push({ name: match[1], start: match.index });
  }

  for (let i = 0; i < positions.length; i++) {
    const start = positions[i].start;
    const end = i < positions.length - 1 ? positions[i + 1].start : content.length;
    blocks.push({ name: positions[i].name, content: content.slice(start, end).trim() });
  }

  return blocks;
}

function splitTypeBlocks(content: string, lang: string): TypeBlock[] {
  if (lang === 'typescript') return splitTsBlocks(content);
  if (lang === 'go') return splitGoBlocks(content);
  return [];
}

async function generateJavaCode(schema: any, outputDir: string, fileName: string): Promise<void> {
  const schemaInput = new JSONSchemaInput(undefined);
  await schemaInput.addSource({ name: fileName, schema: JSON.stringify(schema) });

  const inputData = new InputData();
  inputData.addInput(schemaInput);

  const result = await quicktype({
    inputData,
    lang: 'java',
    rendererOptions: { 'just-types': 'true' },
  });

  await fs.ensureDir(outputDir);

  const content = result.lines.join('\n');
  const typeBlocks = splitJavaBlocks(content);

  if (typeBlocks.size === 0) {
    const int32Fields = getInt32Fields(schema);
    const processed = applyInt32Replacements(content, int32Fields);
    const filePath = path.join(outputDir, `${fileName}.java`);
    await fs.writeFile(filePath, processed, 'utf-8');
    console.log(`Generated: ${filePath}`);
    return;
  }

  for (const [name, block] of typeBlocks) {
    const typeInt32Fields = getInt32FieldsForType(schema, name);
    const processedBlock = applyInt32Replacements(block, typeInt32Fields);

    const filePath = path.join(outputDir, `${name}.java`);
    await fs.writeFile(filePath, processedBlock, 'utf-8');
    console.log(`Generated: ${filePath}`);
  }
}

function splitJavaBlocks(content: string): Map<string, string> {
  const blocks = new Map<string, string>();
  const lines = content.split('\n');
  let currentName = '';
  let currentBlock: string[] = [];

  for (const line of lines) {
    const match = line.match(/^\/\/ (\w+)\.java$/);
    if (match) {
      if (currentName && currentBlock.length > 0) {
        blocks.set(currentName, currentBlock.join('\n').trim());
      }
      currentName = match[1];
      currentBlock = [];
    } else {
      currentBlock.push(line);
    }
  }

  if (currentName && currentBlock.length > 0) {
    blocks.set(currentName, currentBlock.join('\n').trim());
  }

  return blocks;
}

async function generateCode(schema: object, lang: string, outputDir: string, fileName: string): Promise<void> {
  await generateJavaCode(schema, outputDir, fileName);
}

async function generateAllTypesCode(
  allMessages: MessageDef[],
  allEnums: EnumDef[],
  lang: string,
): Promise<string> {
  const baseSchema = generateFullJsonSchema(allMessages[0], allEnums, allMessages);

  const allTypeNames = [
    ...allMessages.map(m => m.name),
    ...allEnums.map(e => toPascalCase(e.name)),
  ];

  const catalogSchema: Record<string, unknown> = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: 'AllTypesCatalog',
    type: 'object',
    properties: Object.fromEntries(
      allTypeNames.filter(n => (baseSchema.definitions as Record<string, unknown>)?.[n])
        .map(n => [n, { $ref: `#/definitions/${n}` }])
    ),
    definitions: baseSchema.definitions,
  };

  const schemaInput = new JSONSchemaInput(undefined);
  await schemaInput.addSource({ name: 'models', schema: JSON.stringify(catalogSchema) });

  const inputData = new InputData();
  inputData.addInput(schemaInput);

  const result = await quicktype({
    inputData,
    lang: lang as any,
    rendererOptions: { 'just-types': 'true' },
  });

  return result.lines.join('\n');
}

// 排除 quicktype 生成的 catalog wrapper 类型
const CATALOG_WRAPPER_NAMES = new Set(['Models', 'ModelsClass']);

async function generateMultiFile(
  allMessages: MessageDef[],
  allEnums: EnumDef[],
  lang: string,
  outputDir: string,
): Promise<void> {
  const content = await generateAllTypesCode(allMessages, allEnums, lang);
  const blocks = splitTypeBlocks(content, lang);

  const ext = { typescript: 'ts', go: 'go' }[lang] || 'txt';
  await fs.ensureDir(outputDir);

  if (lang === 'typescript') {
    const allTypeNames = new Set([
      ...allMessages.map(m => m.name),
      ...allEnums.map(e => toPascalCase(e.name)),
    ]);

    const deps = new Map<string, string[]>();
    for (const msg of allMessages) {
      const refs = [...new Set(
        Object.values(msg.fields).map(f => f.type).filter(t => allTypeNames.has(t))
      )].sort();
      if (refs.length > 0) deps.set(msg.name, refs);
    }

    for (const block of blocks) {
      if (CATALOG_WRAPPER_NAMES.has(block.name)) continue;
      const imports = deps.get(block.name);
      if (imports) {
        const importLines = imports.map(t => `import { ${t} } from './${t}';`).join('\n');
        block.content = importLines + '\n\n' + block.content;
      }
    }
  }

  for (const block of blocks) {
    if (CATALOG_WRAPPER_NAMES.has(block.name)) continue;

    const fileName = lang === 'go' ? toSnakeCase(block.name) : block.name;
    const filePath = path.join(outputDir, `${fileName}.${ext}`);
    await fs.writeFile(filePath, block.content, 'utf-8');
    console.log(`Generated: ${filePath}`);
  }
}

async function main(): Promise<void> {
  const protoDir = path.join(rootDir, 'proto');
  const outputDir = path.join(rootDir, 'gen');
  const jsonSchemaDir = path.join(outputDir, 'json-schema');

  await fs.ensureDir(jsonSchemaDir);

  const protoFiles = (await fs.readdir(protoDir)).filter(f => f.endsWith('.proto'));

  let allMessages: MessageDef[] = [];
  let allEnums: EnumDef[] = [];

  for (const file of protoFiles) {
    const { messages, enums } = parseProtoFile(path.join(protoDir, file));
    allMessages = [...allMessages, ...messages];
    allEnums = [...allEnums, ...enums];
  }

  console.log(`Found ${allMessages.length} messages and ${allEnums.length} enums\n`);

  console.log('Generating JSON Schema files...');
  for (const msg of allMessages) {
    const schema = generateFullJsonSchema(msg, allEnums, allMessages);
    const schemaFile = path.join(jsonSchemaDir, `${msg.name}.json`);
    await fs.writeFile(schemaFile, JSON.stringify(schema, null, 2), 'utf-8');
    console.log(`  JSON Schema: ${schemaFile}`);
  }

  const languages = ['java', 'typescript', 'go'];

  console.log('\nGenerating code from JSON Schema...');
  for (const lang of languages) {
    console.log(`\n${lang.toUpperCase()}:`);
    const langDir = path.join(outputDir, `pojo-${lang}`);

if (lang === 'java') {
        for (const msg of allMessages) {
          const schema = generateFullJsonSchema(msg, allEnums, allMessages);
          await generateCode(schema, lang, langDir, msg.name);
        }
      } else {
        await generateMultiFile(allMessages, allEnums, lang, langDir);
      }
  }

  console.log('\nCode generation completed!');
}

main().catch(console.error);
