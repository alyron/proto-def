# TypeScript Schema 跨平台代码生成方案

使用 [quicktype](https://github.com/glideapps/quicktype) 从纯 TypeScript 接口定义生成多语言代码。

## 核心理念

> **写一次定义，生成到各种平台**

- 纯 TypeScript 接口定义，无装饰器、无注解
- 自动生成 Go、Java、Swift、Kotlin 等 12+ 种语言代码
- 自动扫描类型，无需手动注册

## 项目结构

```
protoDef/
├── src/types/              # TypeScript 接口定义
│   ├── user.ts
│   ├── product.ts
│   ├── order.ts
│   └── index.ts
├── scripts/
│   └── generate-quicktype.ts
├── package.json
└── tsconfig.json
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 定义 TypeScript 接口

在 `src/types/` 目录下创建接口文件：

```typescript
// src/types/user.ts
export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  age?: number;
  role: 'user' | 'admin' | 'moderator';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

### 3. 生成代码

```bash
# 生成所有语言
npm run generate:quicktype:all

# 生成特定语言
npm run generate:quicktype:go
npm run generate:quicktype:java
npm run generate:quicktype:swift
npm run generate:quicktype:kotlin
```

生成的代码在 `generated-quicktype/` 目录下。

## 支持的语言

| 语言 | 命令 |
|------|------|
| Go | `npm run generate:quicktype:go` |
| Java | `npm run generate:quicktype:java` |
| Swift | `npm run generate:quicktype:swift` |
| Kotlin | `npm run generate:quicktype:kotlin` |
| Rust | `npm run generate:quicktype --target=rust` |
| C# | `npm run generate:quicktype --target=csharp` |
| Python | `npm run generate:quicktype --target=python` |
| Ruby | `npm run generate:quicktype --target=ruby` |
| Dart | `npm run generate:quicktype --target=dart` |
| TypeScript | `npm run generate:quicktype --target=typescript` |
| JavaScript | `npm run generate:quicktype --target=javascript` |

## 配置

### Java 包名

在 `scripts/generate-quicktype.ts` 中修改 `rendererOptions.package`：

```typescript
const result = await quicktype({
  inputData,
  lang: targetLang,
  rendererOptions: {
    'just-types': 'true',
    'package': 'com.example.model',  // 修改包名
  },
});
```

## 添加新类型

1. 在 `src/types/` 目录下创建新的 `.ts` 文件
2. 定义接口（使用 `export interface` 或 `export type`）
3. 运行生成命令

脚本会自动扫描所有接口，无需手动注册。

## 工具链

- [quicktype-core](https://github.com/glideapps/quicktype) - 核心代码生成引擎
- [quicktype-typescript-input](https://github.com/glideapps/quicktype) - TypeScript 输入支持
