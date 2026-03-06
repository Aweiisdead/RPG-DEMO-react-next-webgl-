# Seer RPG

基于 **Next.js 14 + WebGL + TypeScript** 构建的 RPG 游戏项目。

## 技术栈

| 层级   | 技术                    |
| ------ | ----------------------- |
| 框架   | Next.js 14 (App Router) |
| 语言   | TypeScript              |
| 渲染   | WebGL（自定义渲染器）   |
| 数据库 | MySQL 8.x               |
| 认证   | JWT + bcryptjs          |

## 项目结构

```
seer/
├── database/
│   └── init.sql              # 数据库初始化脚本
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── user/
│   │   │   │   ├── login/route.ts       # POST 登录
│   │   │   │   └── register/route.ts    # POST 注册
│   │   │   ├── equipment/
│   │   │   │   ├── route.ts             # GET/POST 装备
│   │   │   │   └── [id]/route.ts        # GET/PUT/DELETE 单个装备
│   │   │   └── consumable/
│   │   │       └── route.ts             # GET/POST 消耗品
│   │   ├── game/page.tsx                # 游戏场景页面
│   │   ├── layout.tsx
│   │   ├── page.tsx                     # 主入口（登录/游戏切换）
│   │   └── globals.css                  # 全局RPG暗黑主题样式
│   ├── components/
│   │   ├── game/
│   │   │   └── GameCanvas.tsx           # WebGL画布组件
│   │   └── ui/
│   │       ├── LoginForm.tsx            # 登录/注册表单
│   │       └── GameHUD.tsx              # 游戏HUD（血条/装备/快捷栏）
│   ├── lib/
│   │   ├── db.ts                        # MySQL连接池
│   │   └── webgl/
│   │       ├── shaders.ts               # GLSL着色器源码
│   │       ├── renderer.ts              # WebGLRenderer渲染器
│   │       └── gameLoop.ts              # 游戏主循环
│   └── types/
│       └── index.ts                     # 全局类型定义
└── .env.local                           # 环境变量（本地）
```

## 数据库表结构

- **user_info** — 用户账号信息
- **equirement_info** — 装备数据（名称/品质/类型/数值/耐久）
- **consumable_info** — 消耗品数据（名称/品质/类型）

## 快速开始

### 1. 初始化数据库

```bash
mysql -u root -p123456 < database/init.sql
```

### 2. 安装依赖

```bash
npm install
```

### 3. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## API 接口

| 方法   | 路径               | 说明                                   |
| ------ | ------------------ | -------------------------------------- |
| POST   | /api/user/register | 用户注册                               |
| POST   | /api/user/login    | 用户登录，返回 JWT Token               |
| GET    | /api/equipment     | 获取装备列表（支持 type/quality 筛选） |
| POST   | /api/equipment     | 新增装备                               |
| GET    | /api/equipment/:id | 获取单个装备                           |
| PUT    | /api/equipment/:id | 更新装备                               |
| DELETE | /api/equipment/:id | 删除装备                               |
| GET    | /api/consumable    | 获取消耗品列表                         |
| POST   | /api/consumable    | 新增消耗品                             |
