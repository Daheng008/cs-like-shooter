# 部署到 GitHub

## 方法一：使用 GitHub CLI（推荐）

1. **安装 GitHub CLI**（如果尚未安装）：
   ```bash
   # Windows (通过 Chocolatey)
   choco install gh

   # Windows (通过 winget)
   winget install --id GitHub.cli

   # macOS
   brew install gh

   # Linux (Ubuntu/Debian)
   sudo apt install gh
   ```

2. **登录到 GitHub**：
   ```bash
   gh auth login
   ```
   按照提示选择：
   - GitHub.com
   - HTTPS
   - 登录方式：浏览器或令牌

3. **创建新仓库**：
   ```bash
   gh repo create cs-like-shooter --public --source=. --remote=origin --push
   ```

## 方法二：使用 Git 命令和 PAT

1. **生成 GitHub 个人访问令牌 (PAT)**：
   - 访问 https://github.com/settings/tokens
   - 点击 "Generate new token" (classic)
   - 选择权限：`repo`（完全控制仓库）
   - 生成并复制令牌

2. **添加远程仓库**：
   ```bash
   git remote add origin https://daheng008:YOUR_PAT@github.com/daheng008/cs-like-shooter.git
   ```

3. **推送到 GitHub**：
   ```bash
   git push -u origin master
   ```

## 方法三：通过 GitHub 网页界面

1. **在 GitHub 上创建新仓库**：
   - 访问 https://github.com/new
   - 仓库名称：`cs-like-shooter`
   - 选择：Public
   - **不要** 初始化 README、.gitignore 或 license

2. **按照 GitHub 提供的指示推送代码**：
   ```bash
   git remote add origin https://github.com/daheng008/cs-like-shooter.git
   git branch -M main
   git push -u origin main
   ```

## 测试游戏

1. **本地测试**：
   ```bash
   # 使用 Python 简单服务器
   python -m http.server 8000
   # 或使用 Node.js
   npx serve .
   ```

2. **访问游戏**：
   - 打开浏览器访问 http://localhost:8000
   - 点击 "Campaign"、"Bomb" 或 "Team Deathmatch" 开始游戏
   - 点击游戏画面锁定鼠标指针

## GitHub Pages 部署（可选）

1. **启用 GitHub Pages**：
   - 仓库设置 → Pages
   - Source: `master` branch
   - Folder: `/ (root)`

2. **访问在线版本**：
   - 访问：https://daheng008.github.io/cs-like-shooter/

## 项目文件结构

```
cs-like-shooter/
├── index.html          # 主HTML文件
├── css/style.css      # 游戏样式
├── js/               # JavaScript代码
│   ├── config.js     # 游戏配置
│   ├── player.js     # 玩家控制
│   ├── weapon.js     # 武器系统
│   ├── enemy.js      # 敌人AI
│   ├── gamemode.js   # 游戏模式
│   ├── utils.js      # 工具函数
│   └── main.js       # 主游戏循环
├── README.md         # 项目说明
└── DEPLOYMENT.md     # 本部署指南
```

## 故障排除

- **权限问题**：确保 PAT 有正确的 `repo` 权限
- **远程仓库已存在**：使用 `git remote set-url origin ...` 更新远程URL
- **分支名称冲突**：使用 `git branch -M main` 重命名分支
- **CORS 问题**：游戏需要从 HTTP 服务器运行，不能直接打开 file://

## 游戏特性

✅ 已完成：
- 3种游戏模式：单人战役、炸弹模式、团队死斗
- 第一人称3D移动和射击
- 敌人AI（巡逻、追逐、攻击、逃跑）
- 武器系统（手枪、步枪、霰弹枪）
- 炸弹种植/拆除机制
- 健康值、弹药、分数UI
- 粒子效果和爆炸

🔧 可扩展：
- 添加音效
- 添加更多地图
- 添加多人联机
- 添加武器升级
- 添加成就系统