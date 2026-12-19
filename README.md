# HuiArk Studio

![HuiArk Studio 本地视频工作台](docs/images/00-studio-hero-cover.png)

本地视频工作台。浏览成片、比较版本、预览封面和平台文案，一键在「HuiArk 发布台」准备文件。准备操作不会上传或发布。

## 我为什么做这个工作台

### 先把散落的成片收进飞书

我把家里的 Mac 当个人服务器，跑 AI 视频工作流。片子越做越多，成片、封面、脚本散了一地。想让一条视频「一鱼多吃」，发到几个平台，光是弄清哪版发过、哪版还缺文案，就得翻好几个目录。

更麻烦的是，人在公司，成片还在家里。用 QQ 转发给自己，大文件有体积限制，过几天又得翻聊天记录。我就免费开了飞书团队版，用云盘存素材，文档放脚本和各平台文案，多维表格做总控台。每条作品占一行，点进去就能看详情。这一步没租服务器，也没做内网穿透。

![飞书多维表格中的作品总览与平台视图](docs/images/03-feishu-bitable-hub.png)

![从作品记录打开的飞书详情文档](docs/images/04-feishu-wiki-detail.png)

### 回到电脑上，少翻几层 Finder

手机上能看到成片了，可要仔细审片、来回比较几个版本，还是电脑大屏更快。偏偏选好版本后，又得在 Finder 里一层层找原件。

于是我做了桌面 Web 工作台 HuiArk Studio。先在作品库里挑版本，审完点「定位原件」，Finder 就会打开所在目录并选中文件。我把视频拖进发布页，再从工作台右侧一键复制对应平台的文案，最后自己确认发布。

![桌面作品库中的视频和版本](docs/images/01-studio-desktop-library.png)

![桌面审片界面和右侧平台文案](docs/images/02-studio-desktop-review.png)

### 躺下以后，也能看刚跑完的片子

最想用手机审片的时候，是睡前已经躺下，Mac 刚好跑完一版。我只想看一遍效果，实在不想再爬起来开电脑。于是我适配了手机屏幕，先接通家里的局域网，又给自己配了私网入口。

现在在家走局域网直连，加载更快。出门通过私网看 Studio，飞书继续当云端素材库和总控台。下面是我的使用效果，默认启动只开放本机访问，远程入口需要自行配置。

<p>
  <img src="docs/images/05-studio-mobile-library.png" width="40%" alt="手机端作品库">
  <img src="docs/images/06-studio-mobile-preview.png" width="40%" alt="手机端成片预览">
</p>

## 快速启动

推荐 macOS、Node.js 22.13+ 和 npm。安装带 libx264 的 FFmpeg，确保 ffmpeg 与 ffprobe 可执行。工作目录应支持符号链接。Finder 定位功能仅在 macOS 启用。

```sh
npm ci
npm run build
npm run demo
npm start
```

打开 http://127.0.0.1:43131/ 查看两秒示例。按 Ctrl+C 停止。也可跳过 demo，放入自己的 MP4 后点击刷新。部分 Node 版本会提示内置 SQLite 仍为实验功能。

## 数据和架构

- 浏览器通过同源 HTTP 读取作品索引、分段视频、缩略图与附加文件。默认服务仅监听本机。局域网审片模块独立提供，启动命令不会开启它。
- Node.js 服务扫描工作目录下的 videos，调用 FFprobe 和 FFmpeg 读取尺寸、时长和海报。SQLite 索引及缩略图放在 cache。发布台在「00 当前发布」中准备文件，保留原片。
- 默认工作目录为当前目录的 `.studio`。可先用 `export STUDIO_HOME="$HOME/studio-data"` 指定独立目录，示例和服务共用该设置。仅放入可信素材，运行数据不应提交。
- 在工作目录创建可选的 studio.json，按文件名设置元数据。相同 title 的视频归为一组，at 是取帧秒数。

```json
{
  "demo.mp4": { "title": "示例", "version": "初剪", "format": "竖屏", "primary": true, "at": 1 }
}
```

## 可选接入飞书 · Agent-Native 三句话协作法

1. 免费创建飞书团队，在团队里建一个自建应用，按需开启机器人或智能体能力。
2. 用 Codex、Claude Code 或 Cursor 打开本仓，把下面这句话交给 AI。
   > 请读[飞书字段规范](docs/feishu-hub-schema.md)和[操作模板](templates/feishu-hub/SKILL.template.md)，按[视频适配器示例](examples/video-adapter/README.md)帮我配置九列和平台视图，先给我一条记录预览和所需权限清单，等我确认再写入。
3. 如果连接器报权限不足，让 AI 根据报错指出缺哪项应用权限或文档访问权，只补齐本次操作需要的权限，再核对结果。

本地示例只输出预览。实际写入需要自行接入连接器，凭据留在本机凭据存储中。

## Open Core 边界与扩展

公开部分包括工作台、[视频适配器契约](examples/video-adapter/README.md)、[飞书字段规范](docs/feishu-hub-schema.md)和操作模板。个人素材、账号、自动化生产流程及平台连接器由使用者自行管理。工作台启动无需外部凭据。

把渲染、文件检查、表格写入各做成单用途命令。命令读取 JSON，成功输出结构化结果，失败以非零退出并将诊断写到标准错误。可以先替换示例的渲染步骤，再让检查工具校验 meta 和实际文件，最后由获授权的连接器处理字段。示例只打印回写预览。

## 本地验证

`npm run typecheck` 检查 TypeScript，`npm test` 构建并在临时目录测试生成、浏览和准备发布。提交前执行 `npm run privacy`，扫描 Git 暂存区及工作区中未被忽略的文件。命中时非零退出。规则匹配无法识别所有敏感信息，仍需复核差异。
