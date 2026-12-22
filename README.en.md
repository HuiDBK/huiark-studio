# HuiArk Studio

[中文](README.md) | English

![HuiArk Studio local video workspace](docs/images/00-studio-hero-cover.png)

Browse finished videos, compare cuts, and preview covers and copy for each platform. One click prepares your files in the local publishing folder (`HuiArk 发布台`). Nothing gets uploaded or published.

## Why I built Studio

### Bringing scattered videos together in Feishu

I run AI video workflows on a Mac at home. As the videos piled up, the final cuts, covers, and scripts ended up in different folders. To post one video on several platforms, I had to dig through those folders just to figure out which cut was live and which posts still needed copy.

At work, I also needed access to the files back home. Sending them to myself over QQ meant dealing with file size limits and searching old chats. So I set up a free team on Feishu. I put assets in Drive, scripts and platform copy in Docs, and used Base as a dashboard. Each video has a row that opens its detail page. I didn't need to rent a server or set up a tunnel.

![Video overview and platform views in Feishu Base](docs/images/03-feishu-bitable-hub.png)

![Feishu detail page opened from a video record](docs/images/04-feishu-wiki-detail.png)

### Fewer trips through Finder

Feishu let me watch videos on my phone, but a big screen made it easier to review and compare cuts. Once I picked a version, I still had to hunt down the original in Finder.

I built HuiArk Studio as a web app for my desktop. I pick a cut in the library, review it, and click **定位原件** (Locate original). On my Mac, Finder opens with the file selected. I drag it into the publishing page, copy the platform text from the right panel, and confirm publication myself.

![Desktop library with videos and versions](docs/images/01-studio-desktop-library.png)

![Desktop review with platform copy on the right](docs/images/02-studio-desktop-review.png)

### Reviewing a fresh cut from bed

My Mac often finishes a render just after I've gone to bed. I wanted to watch it without getting back up, so I adapted Studio for mobile screens, first over my home LAN and later through a private network.

At home I use the LAN for faster loading. Away from home I reach Studio over a private network. Feishu remains my cloud library and dashboard. The screenshots show my setup. By default, Studio only accepts local connections. Remote access requires separate configuration.

<p>
  <img src="docs/images/05-studio-mobile-library.png" width="40%" alt="Mobile video library">
  <img src="docs/images/06-studio-mobile-preview.png" width="40%" alt="Mobile video preview">
</p>

## Quick start

Install Node.js 22.13+, npm, and FFmpeg with libx264. Make sure both `ffmpeg` and `ffprobe` are on your PATH. The workspace must support directory symlinks or, on Windows, directory junctions.

**Locate original** opens the file manager on the computer running Studio. macOS and Windows select the file. Linux uses `xdg-open` to open its containing folder. Windows support is implemented but hasn't been tested on a Windows machine yet. Please report any problems in an issue.

The workspace defaults to `.studio` in the current directory. To use a different folder for both the demo and the server, set the variable in the same terminal before running the commands below.

- macOS / Linux — `export STUDIO_HOME="$HOME/studio-data"`
- Windows PowerShell — `$env:STUDIO_HOME="$HOME\studio-data"`

```sh
npm ci
npm run build
npm run demo
npm start
```

Open http://127.0.0.1:43131/ to watch the two-second sample. Press Ctrl+C to stop. You can also skip the demo, put your own MP4 in the workspace's `videos` folder, and click Refresh. Some Node.js versions show an experimental SQLite warning.

## Data and architecture

- The browser fetches the library index, video byte ranges, thumbnails, and attachments over same-origin HTTP. The server listens on loopback by default. The start command leaves the separate LAN review module disabled.
- The Node.js server scans `videos` and uses FFprobe and FFmpeg to read dimensions and duration and generate posters. The SQLite index and thumbnails live in `cache`. Studio prepares files in `00 当前发布` and keeps the originals intact.
- Only use trusted assets in the workspace. Keep runtime data out of version control.
- Add an optional `studio.json` in the workspace to set metadata by filename. Videos with the same `title` appear together. The `at` value specifies the frame timestamp in seconds.

```json
{
  "demo.mp4": { "title": "Demo", "version": "Rough cut", "format": "Portrait", "primary": true, "at": 1 }
}
```

### YouTube / Shorts and image posts

Under the workspace, set `video` in `video-projects/demo/dist/manifest.json` to the absolute path of your video. Add this entry to `copy.json` alongside the manifest. Refresh Studio and select YouTube in the publishing copy panel to copy the title, description and pinned comment. Compare the original with a simulated Shorts layout to check subtitle placement in portrait or landscape.

```json
{"youtube":{"title":"Coastal walk","description":"Evening breeze","tags":["#walk"],"comment":"Which view did you like?"}}
```

For an image post, place this `copy.json` and the listed PNG or JPEG files in `assets/tietu/demo/` under the workspace. Refresh and open “贴图 / 图文”. Swipe or use arrow keys to browse in list order, copy text and tags, and download originals individually or as a ZIP. Each image can be up to 20 MiB. ZIP downloads are unavailable when the selected images total more than 60 MiB.

```json
{"title":"Coastal walk","body":"From the beach to the lighthouse","tags":"#walk #coast","images":["beach.jpg","light.png"],"platforms":{"wechat":{},"xhs":{"title":"Lighthouse at dusk"},"x":{"title":"","images":["light.png"]}}}
```

Optional `platforms` entries override the default text and image order. Each image must appear in the top-level `images` list and can only be used once per platform. The X example uses only the lighthouse image and omits the title.

On desktop, switch posts with the left sidebar or ↑↓ and browse images with the bottom filmstrip or ←→. “定位原件” selects the image on macOS and Windows or opens its folder on Linux. “准备发布” stages numbered files in platform order without uploading them. On the same volume, editing a hard link also changes the original.

## Optional Feishu integration · Agent-Native collaboration in three steps

1. Create a free Feishu team and an internal app for that team. Enable bot or agent capabilities as needed.
2. Open this repository in Codex, Claude Code, or Cursor and give the agent this prompt.
   > Read the [Feishu field schema](docs/feishu-hub-schema.md) and [workflow template](templates/feishu-hub/SKILL.template.md). Follow the [video adapter example](examples/video-adapter/README.md) to set up the nine columns and platform views. Show me one sample record and list the required permissions. Wait for my confirmation before writing anything.
3. If the connector reports a permissions error, ask the agent to identify the missing app permission or document access from the error. Grant only what's needed for this operation and verify the result.

The local example only previews the write. Supply your own connector for live writes and keep credentials in your local credential store.

## Open Core scope and extensions

The public repository includes Studio, the [video adapter contract](examples/video-adapter/README.md), the [Feishu field schema](docs/feishu-hub-schema.md), and the workflow template. You manage your own assets, accounts, production automation, and platform connectors. Studio starts without external credentials.

Use separate commands for rendering, checking files, and writing to a table. Each command reads JSON and returns structured output on success. On failure, it exits with a nonzero status and writes diagnostics to stderr. Start by replacing the sample renderer, then validate `meta` and the files on disk. Pass the fields to an authorized connector. The example only prints a preview of the proposed update.

## Local verification

Run `npm run typecheck` to check TypeScript. Run `npm test` to build Studio and test generation, browsing, and publishing preparation in a temporary directory. Before committing, run `npm run privacy` to scan the Git index and non-ignored working files. It exits with a nonzero status on any match. Review the diff yourself as pattern matching can miss sensitive information.
