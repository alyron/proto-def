# Proto → Code 多语言代码生成

以 **Proto 文件为单一数据源**，经由 **JSON Schema** 中间表示，一键生成 Java、TypeScript、Go 的强类型 POJO。

## 工作流

```
Proto 文件 (.proto)
       │
       │  protobufjs 解析
       ▼
JSON Schema (Draft-07)
       │
       │  quicktype-core 生成
       ▼
Java / TypeScript / Go POJO
```

## 项目结构

```
protoDef/
├── proto/                  # 【唯一数据源】Proto 定义
│   ├── user.proto
│   ├── product.proto
│   └── order.proto
├── scripts/
│   └── generate.ts         # 生成入口
├── gen/                    # 生成输出（不提交 Git）
│   ├── json-schema/        #   中间产物 JSON Schema
│   ├── pojo-java/          #   Java POJO
│   ├── pojo-typescript/    #   TypeScript 类型定义
│   └── pojo-go/            #   Go struct
├── package.json
└── tsconfig.json
```

## 快速开始

### 安装

```bash
npm install
```

### 生成代码

```bash
npm run generate
```

一次性完成整个流程：解析 proto → 生成 JSON Schema → 生成 Java/TS/Go 代码。

## Proto 类型映射

| Proto 类型 | JSON Schema | Java 生成 |
|-----------|-------------|-----------|
| `string` | `string` | `String` |
| `int32` | `integer` (format: int32) | **`int`** |
| `int64` | `integer` (format: int64) | `long` |
| `double` / `float` | `number` | `double` |
| `bool` | `boolean` | `boolean` |
| `bytes` | `string` | `String` |
| 枚举 | `string` + `enum[]` | `enum` |
| 嵌套 message | `$ref` | 引用类型 |

### int32 → int 修正

quicktype 默认将 `integer` 映射为 Java `long`。本工具会在生成后做后处理，将 `format: int32` 的字段替换为 `int`：

```java
// OrderItem.java  — quantity 字段为 proto int32
private int quantity;               // ✓ int 而非 long
public int getQuantity() { ... }
public void setQuantity(int value) { ... }
```

## 添加新的 Proto 类型

1. 在 `proto/` 目录下创建新的 `.proto` 文件
2. 按标准 proto3 语法定义 message 和 enum
3. 运行 `npm run generate`

脚本会自动扫描 `proto/` 目录下所有文件，解析其中的 message 和 enum，无需手动注册。

## 生成代码示例

### 输入：proto 定义

```protobuf
// proto/user.proto
message User {
    string id = 1;
    string username = 2;
    string email = 3;
    int32 age = 6;
    Address address = 8;
    UserRole role = 9;
    bool is_active = 10;
}

enum UserRole {
    USER_ROLE_UNSPECIFIED = 0;
    USER_ROLE_USER = 1;
    USER_ROLE_ADMIN = 2;
    USER_ROLE_MODERATOR = 3;
}
```

### 输出：Java

```java
// gen/pojo-java/User.java
public class User {
    private Address address;
    private int age;
    private String email;
    private String id;
    private boolean isActive;
    private String username;
    private UserRole role;

    // getter / setter ...
}
```

### 输出：TypeScript

```typescript
// gen/pojo-typescript/User.ts
export interface User {
    address: Address;
    age: number;
    email: string;
    id: string;
    isActive: boolean;
    username: string;
    role: UserRole;
}
```

## 工具链

| 工具 | 用途 |
|------|------|
| [protobufjs](https://github.com/protobufjs/protobuf.js) | 解析 `.proto` 文件 |
| [quicktype-core](https://github.com/glideapps/quicktype) | JSON Schema → 多语言代码 |
| [JSON Schema Draft-07](https://json-schema.org/) | 中间表示层 |
| [tsx](https://github.com/privatenumber/tsx) | TypeScript 脚本执行 |