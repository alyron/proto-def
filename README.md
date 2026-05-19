# Quicktype 方案 - 纯 TypeScript 接口定义

## 核心理念

> **定义就是定义，生成就是生成**

- 纯 TypeScript 接口定义
- 无装饰器、无注解
- 生成纯数据结构
- 简洁、清晰

## 快速开始

### 1. 定义 TypeScript 接口

```typescript
// src/types/user.ts
export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  age?: number;
  phone?: string;
  address?: Address;
  role: 'user' | 'admin' | 'moderator';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}
```

### 2. 生成代码

```bash
# 生成所有语言
npm run generate:quicktype:all

# 生成特定语言
npm run generate:quicktype:go
npm run generate:quicktype:java
npm run generate:quicktype:swift
npm run generate:quicktype:kotlin
```

### 3. 查看生成的代码

生成的代码在 `generated-quicktype/` 目录下：

```
generated-quicktype/
├── go/
│   ├── User.go
│   ├── Address.go
│   └── ...
├── java/
│   ├── User.java
│   ├── Address.java
│   └── ...
├── swift/
│   ├── User.swift
│   └── ...
├── kotlin/
│   ├── User.kt
│   └── ...
└── ...
```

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

## 优势对比

### 当前方案（Zod + 装饰器）

```typescript
// 需要 Zod 定义
import { z } from 'zod';

export const UserSchema = z.object({
  id: z.string().uuid(),
  username: z.string().min(3).max(50),
  email: z.string().email(),
  // ...
});

// 需要装饰器
@Schema({ name: 'User' })
export class User {
  @UUID()
  @Required()
  id: string;
  // ...
}
```

### Quicktype 方案

```typescript
// 纯 TypeScript 接口
export interface User {
  id: string;
  username: string;
  email: string;
  // ...
}
```

### 对比总结

| 方面 | 当前方案 | Quicktype 方案 |
|------|---------|---------------|
| 定义方式 | Zod + 装饰器 | 纯 TypeScript 接口 |
| 复杂度 | 复杂 | 简洁 |
| 运行时验证 | 有（仅 TypeScript） | 无 |
| 代码生成 | 自定义生成器 | quicktype-core |
| 语言支持 | 5 种 | 12+ 种 |

## 工具链

- **quicktype-core**: 核心代码生成引擎
- **quicktype-typescript-input**: TypeScript 输入支持

## 最佳实践

1. **保持接口简洁**: 使用清晰的字段名，避免过度嵌套
2. **使用可选字段**: 使用 `?` 标记可选字段
3. **使用联合类型**: 使用 `'value1' | 'value2'` 定义枚举
4. **组织文件**: 按功能模块组织接口文件

## 常见问题

### Q: 为什么不需要运行时验证？

A: 因为其他语言（Go、Java、Swift 等）本身就有类型系统，不需要额外的运行时验证。

### Q: 如何处理复杂类型？

A: 使用 TypeScript 的高级类型特性，如联合类型、交叉类型、泛型等。

### Q: 如何自定义生成的代码？

A: quicktype 支持多种 rendererOptions，可以在生成脚本中配置。

### Q: 如何添加新的接口？

A: 在 `src/types/` 目录下创建新的 TypeScript 文件，然后运行生成命令。
