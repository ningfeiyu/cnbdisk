# CNB 小网盘

一个简洁、安全的轻量级小网盘应用，支持密码验证、任意格式文件拖拽上传、图片压缩、文件管理（筛选/搜索）、在线预览与下载，运行在 Cloudflare Pages（Pages Functions）上，文件存储在 CNB(cnb.cool)对象存储中。

> 本项目为 `wujinpai/cnb` 的二次开发版本，在修复线上部署问题的基础上进行了功能增强，适合个人网盘自用。

## 功能特性

- 🔐 密码验证 - 安全访问控制
- 📤 拖拽上传 - 支持拖拽或点击上传，支持多文件与上传进度
- 🗜️ 图片压缩 - 超大图片（超过 1920×1080）上传前自动等比缩小并转为 WebP，GIF 动图自动跳过
- 🗂️ 任意文件 - 不限格式（压缩包、PDF、文档、安装包等均可），保留原文件名
- 🔎 文件管理 - 按类型筛选（图片/视频/音频/文档/其他）、按文件名搜索，按时间倒序
- 🔍 在线预览 - 图片 / 视频 / 音频 / PDF / 纯文本可在线预览，其他文件显示图标并提供下载，支持键盘导航（← / → / Esc）
- ⬇️ 一键下载 - 保留原文件名；直链加 `?download=1` 强制下载
- 📋 链接复制 - 一键复制直链 / Markdown / HTML 引用
- 🗑️ 文件管理 - 支持删除文件
- 📚 API 文档 - 首页内置接口文档，方便对接第三方
- 🌙 主题切换 - 支持明暗主题
- 🎵 音频支持 - 支持 mp3 / wav / ogg / m4a / aac / flac 上传与在线播放
- 📦 单文件最大 100MB（Cloudflare 请求体限制，免费/Pro 计划）

## 技术栈

- **前端**: Vue 3 + TypeScript + Vite + TailwindCSS + Pinia
- **后端**: Cloudflare Pages Functions（`functions/` 目录）
- **存储**: CNB / cnb.cool 对象存储（永久直链，图片与视频分离存储）

## API 文档

所有接口返回统一 JSON 结构：`{ "code": 0, "msg": "ok", "data": ... }`，`code` 为 `0` 表示成功。

### 1. 验证密码

```
POST /api/auth/verify
Content-Type: application/json

{
  "password": "你的密码"
}
```

- 成功：`{ "code": 0, "msg": "ok", "data": { "success": true } }`
- 密码错误：`401` `{ "code": 401, "msg": "wrong password" }`
- 服务器未配置密码：`{ "code": 400, "msg": "server password not configured" }`

### 2. 获取上传签名

前端上传前先调用，获取对象存储的上传地址（`upload_url`）与最终使用的文件名（`safeFileName`）。图片后缀进图片桶（imgs），其余任意文件进文件桶（files）。文件名保留原名，前缀 `随机串~` 仅用于去重、列表中自动隐藏；若 CNB 拒绝该文件名，则自动回退为随机 ASCII 名。

```
GET /api/upload/sign?name=example.png&size=10240
```

- 缺少参数：`{ "code": 400, "msg": "missing name or size param" }`
- 成功：`{ "code": 0, "data": { "upload_url": "...", "assets": {...}, "safeFileName": "..." } }`

### 3. 上传文件（经 EdgeOne 转发至 CNB）

获取签名后，浏览器将文件二进制 **POST** 到本站 `/api/upload/put`，由 EdgeOne Edge Function 服务端转发至 CNB 对象存储，避免跨域限制。

```
POST /api/upload/put?upload_url=<签名返回的URL>
Content-Type: application/octet-stream

<文件二进制>
```

- 成功：`{ "code": 0, "msg": "ok" }`
- 上传失败：非 `2xx`，错误详情在 `msg` 中

### 4. 获取文件列表

```
GET /api/files
```

- 成功：`{ "code": 0, "data": [ { "id": "...", "key": "...", "url": "/img-api/...", "name": "x.png", "size": 123, "type": "image/png", "createdAt": "..." } ] }`（按创建时间倒序）

### 5. 删除文件

```
DELETE /api/file?path=<文件的 key（含 /-/imgs/ 或 /-/files/）>
```

- 成功：`{ "code": 0, "msg": "ok" }`
- 缺少参数：`{ "code": 400, "msg": "missing path param" }`
- 路径无效：`{ "code": 400, "msg": "invalid path" }`

### 6. 访问图片 / 视频直链

```
GET /img-api/<mediaPath>
```

`mediaPath` 是文件在存储中的路径（列表接口 `url` 字段的 `\"/img-api/\"` 之后部分），支持 Range。图片/音视频内联展示；PDF 与纯文本可内联预览；其余类型一律以附件下载（防止 html/js 在本站域名下执行）。追加 `?download=1` 可强制下载。

## 快速开始

### 环境要求

- Node.js >= 20.0.0
- pnpm >= 10.0.0

### 安装

```bash
pnpm install
```

### 开发

```bash
pnpm dev
```

### 构建

```bash
pnpm build
```

## 环境变量（Pages 项目 → Settings → Variables and Secrets）

在 Cloudflare Pages 项目中配置以下变量（建议都用 Secret 类型）：

| 变量 | 说明 |
|------|------|
| `UPLOAD_PASSWORD` | 上传访问密码（`/api/auth/verify` 校验） |
| `SLUG_IMG` | cnb.cool 存储库路径，默认 `wujinpai/cnbimg` |
| `TOKEN_IMG` | cnb.cool 访问令牌（读/写存储） |

## 部署（Cloudflare Pages）

1. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git，选择本仓库
2. 构建配置：Build command `pnpm build`，Build output directory `dist`
3. 在 Settings → Variables and Secrets 添加 `UPLOAD_PASSWORD`、`SLUG_IMG`、`TOKEN_IMG`
4. 重新部署即可。`functions/**` 会自动部署为 Pages Functions

命令行部署：`pnpm build && npx wrangler pages deploy dist`

本地调试：`pnpm build && npx wrangler pages dev dist --binding UPLOAD_PASSWORD=xxx --binding SLUG_IMG=owner/repo --binding TOKEN_IMG=xxx`

### 与 EdgeOne 版的差异

- 登录成功后服务端下发 HttpOnly cookie，`/api/*`（除 `/api/auth/verify`）均需该 cookie；`/img-api/*` 直链保持公开
- Cloudflare 对请求体有大小限制（免费/Pro 100MB），经 `/api/upload/put` 转发的单文件不能超过该值

## 许可证

MIT