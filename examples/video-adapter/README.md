# 视频适配器契约

在仓库根目录运行 `npm run demo`，或执行 `node examples/video-adapter/mock.mjs < examples/video-adapter/task.json`。依赖带 libx264 的 FFmpeg。示例生成两秒纯色 MP4 和一张 PNG，不访问输入链接。

- 输入为一个 UTF-8 JSON 对象。title、summary 为非空文本，document、source 为 HTTPS 链接，platforms 为[平台名单](../../config/feishu-hub.example.json)的非空子集。
- 成功时脚本退出 0，标准输出一行 JSON。video、cover、meta 是本机文件路径，dryRun 为 true，fields 为[九列回写预览](../../docs/feishu-hub-schema.md)。程序调用时直接执行 node 可避开 npm 的提示文字。
- 失败时非零退出，诊断写入标准错误。不要消费失败任务的部分文件。每次运行生成独立目录。
- 工作目录取 STUDIO_HOME，默认 .studio。成片放在 videos 下。配套文件放在 video-projects/任务标识/dist 下。meta.json 保存 id、video、cover、fields。manifest.json 的 video 指向成片的规范绝对路径，用于工作台匹配封面。迁移目录后需要重建该路径。
- 在 dist 或 dist_pack 中，示例仅生成 cover_3x4_xhs.png，工作台还识别 cover_4x3_douyin.png、cover_16x9.png 和 manifest.json 的 xhsCover、douyinCover、xCover 指向的包内 PNG/JPEG 文件。
- `copy.json` 是机器读取文案的单一事实源，默认先查包内再查项目根目录（可在清单设置 `"copyJson": "../copy.json"` 优先读取项目文件），`distribution_pack.md` 是渲染视图，仅在 JSON 缺失、损坏或无有效字段时兜底（三级标题区分平台，正文放入代码围栏）。
- `xhs`、`douyin` 对象支持 `title`、`body`、`tags` 和可选首评 `comment`（未设置时沿用顶层 `comment`），X 文案用顶层字符串 `x_zh`、`x_en`。

替换生成器时保持输入输出格式，先在临时目录完成渲染和检查，再交付文件。将 fields 交给独立的写入工具前，替换演练链接、清理本机路径并核对目标表。用上游任务编号做去重，示例每次生成的随机编号只标识本次产物。

可直接查看[输入样例](task.json)和[示例实现](mock.mjs)。生成后按[快速启动指南](../../README.md)运行工作台查看成片，或按[飞书操作模板](../../templates/feishu-hub/SKILL.template.md)检查字段预览。
