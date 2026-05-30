# 刑事诉讼法学习平台

展示《中华人民共和国刑事诉讼法》（2018年修正）全部法条，支持精准定位、知识点梳理与相关案例学习。

## 功能

- **全条文库**：308 条法条全文，按编、章、节目录浏览
- **精准定位**：搜索条号（`56`、`第五十六条`）或关键词；快速定位面板
- **知识点**：章节要点、记忆口诀、考试提示
- **相关案例**：指导案例、典型案例与教学示例，关联对应法条

## 日常使用（推荐）

**双击即可打开**（需已安装 [Node.js](https://nodejs.org/)）：

| 文件 | 位置 |
|------|------|
| `打开刑事诉讼法学习平台.command` | 上级「项目1」文件夹（**推荐**） |
| `【双击打开】学习平台.command` | 本项目文件夹内 |

首次双击若提示「无法打开」，请在该文件上 **右键 → 打开** 一次（macOS 安全限制）。也可在终端执行：`chmod +x 打开刑事诉讼法学习平台.command` 后再双击。

首次运行会自动安装依赖并打包；之后双击会打开浏览器访问 http://localhost:4173 。**不要关闭弹出的终端窗口**，关掉即停止网站。

> 若项目是从 Windows 电脑拷贝来的，启动脚本会自动删除旧的 `node_modules` 并在 Mac 上重新安装依赖（约 1 分钟，仅首次）。

### 固定到程序坞 / 桌面

1. 将 `打开刑事诉讼法学习平台.command` **按住 Option 拖到桌面**（创建替身/快捷方式）
2. 或拖到程序坞，以后从桌面或程序坞双击即可

### 命令行方式

```bash
cd criminal-procedure-learning
npm install    # 仅首次
npm start      # 打包并打开浏览器
```

开发调试：`npm run dev` → http://localhost:5173

更新法条数据（修改 `law-source.txt` 后）：

```bash
npm run parse
```

## 在线版（GitHub Pages + PWA）

仓库：[BloodymaryGG/criminal-procedure-learning](https://github.com/BloodymaryGG/criminal-procedure-learning)

部署成功后访问：

**https://bloodymarygg.github.io/criminal-procedure-learning/**

### 首次发布到 GitHub

1. 在 GitHub 新建仓库 `criminal-procedure-learning`（Public）
2. 在本项目目录执行（只需做一次）：

```bash
cd criminal-procedure-learning
git init
git add .
git commit -m "Initial commit: 刑诉学习平台"
git branch -M main
git remote add origin https://github.com/BloodymaryGG/criminal-procedure-learning.git
git push -u origin main
```

3. 打开仓库 **Settings → Pages → Build and deployment → Source** 选 **GitHub Actions**
4. 等 Actions 里 `Deploy to GitHub Pages` 跑绿（约 1～2 分钟）

### iPhone / iPad 添加到主屏幕（像 App）

1. 用 **Safari** 打开上面的网址
2. 点底部分享按钮 → **添加到主屏幕**
3. 名称可保留「刑诉学习」，点添加

之后从主屏幕图标打开即为全屏模式；更新网站后再次打开会自动拉取新版本。

### 本地模拟线上地址

```bash
npm run preview:pages
```

## 技术栈

- React 18 + TypeScript + Vite
- PWA：`vite-plugin-pwa`
- 法条数据由 `scripts/parse-law.mjs` 从源文本解析生成

## 说明

本网站仅供学习参考，法条以全国人大公布文本为准；案例为教学整理，引用请以裁判文书为准。
