const playGlyph = '<svg class="playGlyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l12-7z" fill="currentColor"/></svg>';
const pauseGlyph = '<svg class="pauseGlyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z" fill="currentColor"/></svg>';
const replayGlyph = '<svg class="replayGlyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v6h6M4.5 10a8 8 0 1 1 .5 6"/></svg>';
const mutedGlyph = '<svg class="mutedGlyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/></svg>';
const audioGlyph = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/></svg>';
const linkGlyph = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="m10 14 4-4m-6 6-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 8a3.5 3.5 0 0 0 5 0l4-4a3.5 3.5 0 0 0-5-5l-1 1"/></svg>';
const settingsGlyph = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="var(--dock)"/><circle cx="15" cy="17" r="2" fill="var(--dock)"/></svg>';
export const page = `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="HuiArk 创作空间">
<meta name="theme-color" content="#fafaf8">
<title>创作空间 · HuiArk</title>
<link rel="stylesheet" href="/studio.css">
<link rel="icon" type="image/svg+xml" href="/mark.svg">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<script type="module" src="/client.mjs"></script></head>
<body>
<header>
<div class="brand"><svg width="35" height="35" viewBox="0 0 36 36" fill="currentColor" aria-hidden="true">
<path d="M2 9 11 4V17L2 22ZM2 25 34 7V18L2 35ZM25 23 34 18V30L25 35Z"/></svg>HuiArk<span>创作空间</span></div>
<label data-icon="search" title="按 / 搜索，回车查看首个结果"><input type="search" placeholder="搜索作品、版本、规格或文件名" aria-label="搜索作品、版本、规格或文件名"><kbd>/</kbd></label>
<div class="desk"><div id="current"></div><button id="desk" data-icon="folder">发布台</button></div>
</header>
<main>
<div class="bar">
<nav aria-label="浏览作品">
<button data-filter="all">全部视频</button>
<button data-filter="albums">贴图 / 图文</button>
<button data-filter="multi">多版本</button>
<button data-filter="pack">配套素材</button>
<button data-filter="star" data-icon="star">收藏</button>
</nav>
<div class="tools">
<span id="counts" aria-live="polite">读取中…</span>
<button id="refresh" data-icon="reload" title="刷新作品库" aria-label="刷新作品库"></button>
<select aria-label="排序" id="sort"><option value="time">最近更新</option><option value="title">按名称</option><option value="files">文件最多</option></select>
<div class="switch"><button data-icon="grid" id="grid" title="网格视图" aria-label="网格视图" aria-pressed="false"></button><button data-icon="compact" id="compact" title="紧凑视图" aria-label="紧凑视图" aria-pressed="true"></button><button data-icon="list" id="list" title="列表视图" aria-label="列表视图" aria-pressed="false"></button></div>
</div></div>
<div id="works"></div>
<div id="empty" hidden><p></p><button id="reset">返回全部作品</button></div>
</main>
<dialog aria-labelledby="title">
<div class="viewerBar">
<div class="viewerNav"><button id="close" data-icon="arrow" title="返回作品库 Esc">作品库</button>
<span id="viewerWork" aria-hidden="true"></span><div class="pager"><button id="prev" data-icon="arrow" aria-label="上一部作品" title="上一部 ←"></button><div id="workPicker"><span></span><select aria-label="按片名切换作品"></select></div><button id="next" data-icon="arrow" aria-label="下一部作品" title="下一部 →"></button></div></div>
<div id="layouts" role="group" aria-label="查看模式">
<button data-layout="original" data-tip="仅看原片">原片</button>
<button data-layout="platform" data-tip="仅看平台效果">平台</button>
<button data-layout="compare" data-tip="并排查看原片与平台效果">平台对照</button>
<button id="toolbarVersionComparison" aria-controls="versionComparison" aria-pressed="false" hidden>版本对比</button>
</div>
<div class="viewerActions">
<button id="inspectorToggle" aria-controls="studioInspector" aria-expanded="true" title="详情：版本、文件与发布文案">详情</button>
<button id="focusView" data-icon="focus" aria-label="专注预览" aria-pressed="false" title="专注预览"><span class="srOnly">专注预览</span></button>
</div>
</div>
<div class="detail">
<div id="strip" role="group" aria-label="切换作品"></div>
<div id="workPeek" aria-hidden="true"><img alt=""><div><strong></strong><small></small></div></div>
<div class="stage"><div class="mediaViewport"><div class="sourcePane"><strong id="sourceHead"></strong><div class="screen">
<video playsinline preload="metadata" aria-label="版本预览"></video>
<button id="normalCenterPlay" class="centerPlay mediaToggle" aria-label="播放" hidden>${playGlyph}${pauseGlyph}${replayGlyph}</button></div></div>
<div id="compare" hidden></div></div>
<div id="transport" class="mediaDock">
<button id="playToggle" class="dockPlay mediaToggle" aria-label="播放" title="播放">${playGlyph}${pauseGlyph}${replayGlyph}</button>
<input id="seek" type="range" min="0" step="0.05" value="0" aria-label="播放进度">
<span id="elapsed" class="dockTime"></span>
<div class="volume"><button id="mute" aria-label="静音">${audioGlyph}${mutedGlyph}</button>
<input id="level" type="range" min="0" max="1" step="0.01" aria-label="音量" title="音量"></div>
</div>
<div id="versionComparison" hidden aria-label="创作版本对比">
  <span id="versionState" class="srOnly" role="status" aria-atomic="true"></span>
  <div class="versionPair">
    <div class="versionPane" id="versionLeftPane">
      <div class="versionPaneHead"><select id="versionLeftChoice" aria-label="左侧对比版本"></select><button class="versionSound" aria-label="试听左侧" title="试听左侧">${audioGlyph}</button></div>
      <div class="versionFrame"><video playsinline preload="auto" aria-label="左侧视频"></video><span class="versionPaneState" aria-hidden="true" hidden></span></div>
    </div>
    <div class="versionPane" id="versionRightPane">
      <div class="versionPaneHead"><select id="versionRightChoice" aria-label="右侧对比版本"></select><button class="versionSound" aria-label="试听右侧" title="试听右侧">${audioGlyph}</button></div>
      <div class="versionFrame"><video playsinline preload="auto" aria-label="右侧视频" muted></video><span class="versionPaneState" aria-hidden="true" hidden></span></div>
    </div>
    <button id="compareCenterPlay" class="centerPlay mediaToggle" aria-label="同步播放" hidden>${playGlyph}${pauseGlyph}${replayGlyph}</button>
  </div>
  <div class="versionControls mediaDock">
    <div id="versionTransport">
      <button id="versionPlay" class="dockPlay mediaToggle" aria-label="同步播放" title="同步播放">${playGlyph}${pauseGlyph}${replayGlyph}</button>
      <input id="versionSeek" type="range" min="0" step="any" value="0" aria-label="同步播放进度">
      <span id="versionTimes" class="dockTime"></span>
    </div>
    <button id="versionLinked" aria-pressed="true" aria-label="联动播放" title="联动播放">${linkGlyph}</button>
    <details id="versionAlignment"><summary aria-label="时间对齐" title="时间对齐">${settingsGlyph}</summary>
      <div class="versionOffset">右侧偏移 <input id="versionOffset" type="number" value="0" step="0.1" aria-label="右侧时间偏移（秒），正值让右侧提前" title="正值表示左侧 5 秒时，右侧播放到 5 秒加偏移"> 秒</div>
    </details>
    <small id="versionNotice" role="status"></small>
  </div>
</div></div>
<aside class="side" id="studioInspector" aria-label="作品详情">
<button id="inspectorClose" aria-label="收起详情" title="收起详情">×</button>
<h2 id="title"></h2><p id="summary"></p>
<div id="panels" hidden><button id="filesTab">版本与文件</button><button id="copyTab">发布文案</button></div>
<div id="files">
<div class="versionHeading"><h3>创作版本</h3><button id="openVersionComparison" aria-controls="versionComparison" hidden>对比版本</button></div>
<div class="versions" id="versions"></div>
<h3>文件规格</h3><div class="versions" id="formats"></div>
<section><div id="filename"></div><p id="meta"></p><div id="extras"></div></section></div>
<div id="copyPanel" hidden></div>
<footer><div class="actions">
<a id="original" hidden target="_blank" rel="noopener">打开原片</a>
<a id="download" hidden download>下载原片</a>
<button id="reveal" data-icon="folder">定位原件</button>
<button id="prepare" data-icon="arrow">准备发布<span id="prepareVersion"></span></button></div>
<p class="note">在发布台的「00 当前发布」中准备链接，不会自动上传。</p>
<div id="message" role="status"></div></footer>
</aside></div></dialog>
<dialog id="albumViewer" aria-label="贴图 / 图文"></dialog>
<div id="toast" role="status"></div>
</body></html>`;

export const css = `
:root{--paper:#fafaf8;--menu:#efefeb;--ink:#21231f;--muted:#666962;--line:#dedfd7;--accent:#c7451c;--light:#ffede3;--card:#fff;--selected:#e1e3da;color-scheme:light}
[hidden]{display:none!important}*{box-sizing:border-box}body{margin:0;color:var(--ink);background:var(--paper);font:15px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;--pad:clamp(20px,3.6vw,68px)}
button,input,select{font:inherit;color:inherit;border:0;background:none;min-width:0}button,select{cursor:pointer}button{border-radius:9px;display:flex;align-items:center;gap:10px;transition:background-color .16s;padding:10px 13px;text-align:left}
button:hover{background:var(--selected)}button:disabled{cursor:wait;opacity:.65}button:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
svg{flex-shrink:0}
header,.brand,.desk,#current button,label,.bar,.tools,nav,.switch,.info,.actions,.pager{display:flex;align-items:center;gap:10px}
header{position:sticky;top:0;z-index:3;display:grid;grid-template-columns:1fr minmax(260px,32%) 1fr;padding:7px var(--pad);background:var(--card);border-bottom:1px solid var(--line)}
.brand{font-size:24px;font-weight:760;letter-spacing:-1px}
.brand svg{color:#e35424;width:30px}
.brand span{font-weight:500;letter-spacing:1px;font-size:14px;border-left:1px solid var(--line);padding-left:16px;margin-left:6px}
label{background:var(--paper);border:1px solid var(--line);border-radius:11px;padding:0 12px;height:40px;color:var(--muted)}
label:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px var(--light)}
input{flex:1;font-size:14px;color:var(--ink)}input:focus-visible{outline:none}
kbd{padding:0 6px;font:13px/19px monospace;background:var(--card);border-radius:5px;border:1px solid var(--line)}
.desk{justify-content:end;min-width:0}
#desk{background:var(--ink);color:var(--card);font-size:14px;white-space:nowrap;gap:7px;padding:9px 15px}
#desk:hover{opacity:.85}
#current{min-width:0}
#current button{max-width:100%;padding:3px 8px}
#current img{width:33px;height:38px;border-radius:6px;object-fit:cover}
#current div{min-width:0}
#current small{max-width:185px;color:var(--muted);font-size:11px}
#current strong{font-size:13px;font-weight:550;max-width:175px}
main{padding:0 var(--pad) 50px;max-width:2000px;margin:auto}
.bar{justify-content:space-between;margin:9px 0 11px;flex-wrap:wrap}
nav{gap:26px;overflow-x:auto;white-space:nowrap}nav button{flex:none}
#works:not(.rows) .album .thumb{aspect-ratio:3/4}
.album .thumb img{object-fit:contain}
.album .desc small{color:var(--muted)}
.albumBar,.albumStage>div{display:flex;align-items:center;justify-content:center;gap:18px}
.albumBar{justify-content:space-between;padding:6px var(--pad);border-bottom:1px solid var(--line)}
.albumBody{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,440px);gap:24px;overflow:auto;padding:18px var(--pad);align-items:start}
.albumStage{display:grid;justify-items:center;gap:10px}
.albumStage img{display:block;width:min(100%,calc(75dvh - 156px));aspect-ratio:3/4;object-fit:contain;background:var(--paper);border-radius:14px;touch-action:pan-y pinch-zoom}
.albumStage>div{flex-wrap:wrap;gap:8px 14px}
.albumStage small:empty{display:none}
.albumStage a{color:var(--accent);text-underline-offset:4px}
.albumStage button:disabled{cursor:default;opacity:.4}
.albumStage .albumSave{color:var(--accent);background:var(--card);border:1px solid currentColor;font-weight:600;min-height:44px;white-space:nowrap}
.albumStage .albumSave:enabled:hover{background:var(--accent);color:var(--card);border-color:var(--accent)}
.albumStage .albumSave:disabled{color:var(--muted);background:var(--menu);border-color:var(--line);opacity:1;cursor:wait}
@media(max-width:800px){.albumBody{grid-template-columns:minmax(0,1fr);gap:8px}.albumStage img{width:min(100%,420px)}}
nav button{padding:7px 0;gap:7px;font-weight:520;color:var(--muted);position:relative;border-radius:0}
nav button:hover,nav [aria-current=true]{color:var(--ink);background:transparent}
nav [aria-current=true]{font-weight:650}
nav [aria-current=true]:after{content:"";position:absolute;bottom:0;inset-inline:0;height:3px;background:#eb5625;border-radius:3px}
nav small{font-size:12px;font-variant-numeric:tabular-nums}
nav svg,.tools svg{width:17px;height:17px}
.tools{gap:12px;font-size:13px}
#counts,.info,p{font-size:13px;color:var(--muted)}
#refresh{padding:8px}
.switch{padding:3px;background:var(--menu);border-radius:10px;gap:1px}
.switch button{padding:7px 10px;border-radius:7px;color:var(--muted)}
.switch [aria-pressed=true]{background:var(--card);color:var(--ink);box-shadow:0 1px 4px #0002}
#works{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(265px,100%),1fr));gap:23px 21px}
#works.compact{grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:21px 16px}
article{position:relative;min-width:0}
.work{display:block;width:100%;padding:0;text-align:start}
.work:hover{background:none}
.thumb{position:relative;overflow:hidden;aspect-ratio:1/1;background:#20252c;color:white;border-radius:15px;box-shadow:0 2px 5px #14182210}
.compact .thumb{aspect-ratio:4/5}
.thumb img{width:100%;height:100%;object-fit:cover;object-position:50% 17%;display:block;transition:transform .32s}
.work:hover img{transform:scale(1.035)}
.thumb small,.play,.quick button{color:white;background:#101316b8;backdrop-filter:blur(12px)}
.thumb small{position:absolute;bottom:11px;right:11px;font:500 12px/20px ui-monospace,monospace;border-radius:6px;padding:1px 6px}
.quick{position:absolute;top:10px;right:10px;display:flex;gap:6px}
.quick button{padding:8px;border-radius:50%}
.quick button:hover{background:#141414}
.quick [aria-pressed=true] svg{fill:#ffc65b;color:#ffc65b}
.play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;place-items:center;width:48px;height:48px;border-radius:50%;opacity:0;transition:opacity .2s}
@media(hover:hover){.quick button:not([aria-pressed=true]){opacity:0;transition:opacity .16s}
article:hover .quick button,article:focus-within .quick button,.work:hover .play,.work:focus-visible .play,.rows .quick button{opacity:1}}
h3,h2,p{margin:0}
h3{font-size:16px;line-height:1.5;margin:12px 0 4px;font-weight:600}
h3,#current strong,#current small,.info span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.info{justify-content:space-between;gap:5px;font-variant-numeric:tabular-nums}
.compact h3{font-size:14px}.compact .info{font-size:12px}
#works.rows{display:block}
.rows article{display:flex;align-items:center;gap:16px;padding:8px 10px;border-bottom:1px solid var(--line)}
.rows article:hover{background:var(--menu);border-radius:10px}
.rows .work{display:flex;gap:16px;flex:1}
.rows .thumb{width:72px;aspect-ratio:1.25;flex:none;border-radius:8px}
.rows .thumb small{inset:auto 4px 4px auto;font-size:10px;line-height:15px}
.file{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--muted);font-size:12px}.rows h3{margin:0}.rows .desc{flex:1;min-width:0}
.rows .desc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,38%) 58px;align-items:center;column-gap:clamp(16px,3vw,62px)}
.rows .file{grid-area:2/1}
.rows .info{display:grid;grid-area:1/2/3/3;grid-template-columns:minmax(0,2fr) minmax(0,1fr) 84px;gap:12px}
.rows .rowSize,.rows time{text-align:right}
.rows time{grid-area:1/3/3/4;color:var(--muted);font-size:13px;font-variant-numeric:tabular-nums}
@media(max-width:850px){
 .rows .desc{display:block}
 .rows .info{display:flex;justify-content:start;gap:8px}
 .rows .rowSize{flex:none}
 .rows time{display:none}
}
.rows .quick{position:static;flex:none}.rows .quick button{background:transparent;color:var(--muted);opacity:1}
.rows .quick button:hover{background:var(--selected)}
#empty{text-align:center;padding:80px 0}#empty button{margin:10px auto;color:var(--accent)}
body:has(dialog[open]){overflow:hidden}
dialog{--ratio:.5625;overflow:hidden;inset:0;margin:0;width:100%;height:100dvh;max-width:none;max-height:none;border:0;background:var(--card);color:inherit;padding:0;overscroll-behavior:contain}
dialog[open]{display:grid;grid-template-rows:auto minmax(0,1fr);grid-template-columns:minmax(0,1fr)}
.viewerBar{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:6px 12px;min-height:58px;background:var(--card);border-bottom:1px solid var(--line);padding:6px 12px;font-size:14px}
.viewerNav,#layouts{display:flex;align-items:center}
.viewerNav{gap:8px;min-width:0}.viewerNav button,.viewerActions button,.pager{flex:none;white-space:nowrap}
#layouts{grid-column:2;gap:2px;max-width:100%;flex-wrap:wrap;justify-content:center;background:var(--menu);padding:3px;border-radius:10px}
#layouts button{white-space:nowrap;padding:6px clamp(10px,1.5vw,22px);border-radius:8px;color:var(--muted)}
#layouts [aria-pressed=true]{background:var(--card);box-shadow:0 1px 4px #0002;color:var(--ink);font-weight:600}
#layouts button:disabled{cursor:not-allowed;opacity:.5}
dialog.focus #layouts{display:none}
#close{justify-self:start}#close svg{transform:rotate(180deg)}
#focusView{grid-column:3;justify-self:end}#focusView[aria-pressed=true]{background:var(--menu)}
.detail{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr);min-height:0;min-width:0}
#strip{grid-area:1/1}
#strip{width:96px;overflow:auto;scrollbar-width:thin;display:flex;flex-direction:column;gap:10px;padding:16px 10px;align-items:center;border-right:1px solid var(--line)}
#strip button{padding:3px;border:2px solid transparent;border-radius:11px;flex:none}
#strip button[aria-current=true]{border-color:var(--accent)}
#strip img{width:58px;height:clamp(46px,calc((100dvh - 248px)/8),68px);object-fit:cover;object-position:center 24%;border-radius:6px}
.stage,#versionComparison{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;row-gap:10px;min-height:0;min-width:0}
.stage{grid-area:1/2;padding:10px clamp(10px,1.6vw,24px);background:var(--canvas)}
.mediaViewport{display:flex;align-items:center;justify-content:center;gap:var(--media-gap);container-type:size;min-height:0;min-width:0;
  --media-gap:clamp(12px,2vw,36px);--jump-space:0px;--head-h:32px;--head-gap:6px;
  --tools-h:calc(var(--head-h) + var(--head-gap) + var(--jump-space));
  --frame-h:calc(100cqh - var(--tools-h));--phone-ratio:calc(9 / 18.5)}
.sourcePane{display:contents}#sourceHead{display:none}
.screen{position:relative;aspect-ratio:var(--ratio);width:min(100cqw,calc(100cqh * var(--ratio)));background:#080c0e;overflow:hidden;border-radius:7px;flex:none}
.screen:after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;border:1px solid #ffffff26}
video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}
.side{padding:28px 28px 0;overflow:auto;min-width:0;border-left:1px solid var(--line)}
h2{font-weight:650;font-size:23px;overflow-wrap:anywhere}
dialog.focus #strip,dialog[data-version-compare] #strip,dialog[data-version-compare] :is(.mediaViewport,#transport){display:none}
#summary{margin:4px 0 14px}
.versions{display:flex;flex-wrap:wrap;gap:7px}
.versions button{gap:6px;padding:9px 12px;font-weight:540;font-size:14px;overflow-wrap:anywhere;border:1px solid var(--line)}
.versions small{color:var(--muted);font-size:12px}
.versions [aria-pressed=true]{color:var(--accent);background:var(--light);border-color:var(--accent)}
section{border-top:1px solid var(--line);padding:16px 0;margin-top:20px}
#filename{overflow-wrap:anywhere;font-size:14px;font-weight:550;user-select:all}
#meta{margin:6px 0}
#extras{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}
#extras a{color:var(--muted);font-size:13px;display:flex;align-items:center;gap:6px}
#extras img{width:36px;height:38px;object-fit:cover;border-radius:4px}
.actions a{color:var(--accent);text-align:center}
.actions button,.actions a{justify-content:center;flex:1;border:1px solid var(--line);font-size:14px;font-weight:550;padding:12px 6px}
#prepare{background:#c5461a;border-color:#c5461a;color:white}
#prepareVersion{display:none}
dialog[data-version-compare] #prepare{gap:5px}
dialog[data-version-compare] #prepareVersion{display:block;max-width:4em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px}
#prepare:hover{background:#a63a15}footer .note,#message{margin-top:11px;font-size:13px}
#message{color:var(--accent)}#toast:not(:empty){position:fixed;bottom:24px;left:50%;transform:translateX(-50%);padding:12px 22px;border-radius:10px;background:var(--ink);color:var(--card)}
.pager{grid-column:2;font-size:13px;font-variant-numeric:tabular-nums;gap:12px}
.pager button{padding:9px;border-radius:50%}
#prev svg{transform:rotate(180deg)}
.side h3{font-size:13px;color:var(--muted);margin:17px 0 8px}
#versions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
#versions button{padding:6px;text-align:left;font-size:13px}
#versions img{width:40px;height:48px;object-fit:cover;border-radius:5px;flex-shrink:0}
#versions small{margin-left:auto;white-space:nowrap;color:var(--accent);font-size:11px}
#formats button{flex-wrap:wrap}
#formats small{white-space:nowrap}
@media(min-width:721px) and (max-width:940px){#versions{grid-template-columns:1fr}}
footer{position:sticky;bottom:0;padding:14px 0 18px;background:var(--card);border-top:1px solid var(--line)}
#message:empty{display:none}
#panels,.platforms,.fieldHead{display:flex;align-items:center;gap:8px}
#panels{border-bottom:1px solid var(--line);gap:22px}
#panels button{padding:9px 0;border-radius:0;border-bottom:2px solid transparent;color:var(--muted);font-size:14px}
#panels button[aria-pressed=true]{border-color:var(--accent);color:var(--ink);font-weight:600}
#copyPanel{padding:12px 0;overflow-wrap:anywhere}
.side:has(#copyPanel:not([hidden])) footer{position:static}
.side:has(#copyPanel:not([hidden])) .note{display:none}
#copyPanel .platforms{position:sticky;top:0;z-index:1;box-shadow:0 -10px var(--card)}
.platforms{background:var(--menu);border-radius:10px;padding:4px;gap:3px;overflow-x:auto;scrollbar-width:thin}
.platforms button{flex:1 0 auto;white-space:nowrap;justify-content:center;font-size:14px;padding:6px;color:var(--muted);border-radius:7px}
.platforms [aria-pressed=true]{box-shadow:0 1px 4px #0001;color:var(--ink);background:var(--card);font-weight:600}
.fieldHead{justify-content:space-between;margin:14px 0 6px;font-size:13px;color:var(--muted)}
.fieldHead>span{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-variant-numeric:tabular-nums}
.copyWarning{color:var(--accent);background:var(--light);border:1px solid currentColor;border-radius:6px;padding:1px 6px;white-space:nowrap}
.fieldHead button span{min-width:4em;text-align:center}
.fieldHead button{flex:none;white-space:nowrap;font-size:13px;padding:5px 9px;color:var(--accent);gap:5px}
.fieldHead svg{width:15px;height:15px}
.copyText{font-size:14px;line-height:1.75;white-space:pre-wrap;background:var(--paper);border-radius:10px;padding:12px 14px;overflow-wrap:anywhere;user-select:text;cursor:text}
#copyPanel a{font-size:13px;color:var(--accent)}
#extras:empty{display:none}
.jump{display:none}
dialog[data-layout=platform] .sourcePane{display:none}
/* Both frames use one bounded picture height, below matching headers. */
dialog[data-layout=compare] .mediaViewport{--frame-h:min(calc(100cqh - var(--tools-h)),calc((100cqw - var(--media-gap)) / (var(--ratio) + var(--phone-ratio))))}
dialog[data-layout=compare] .sourcePane{
 display:grid;grid-template-rows:var(--head-h) minmax(0,1fr);grid-template-columns:minmax(0,1fr);align-items:center;gap:var(--head-gap);
 width:min(calc(100cqw - var(--media-gap) - 154px),calc(var(--frame-h) * var(--ratio)));
 height:calc(var(--frame-h) + var(--tools-h));padding-bottom:var(--jump-space)}
dialog[data-layout=compare] #sourceHead{display:block;color:var(--dock-ink);font-size:13px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
dialog[data-layout=compare] .screen{width:100%;max-height:100%;align-self:start}
dialog[data-layout=compare] .deviceViewport{align-items:start;grid-template-rows:minmax(0,1fr)}
#compare{height:calc(var(--frame-h) + var(--tools-h));width:min(100%,max(154px,calc(var(--frame-h) * var(--phone-ratio))));min-width:0}
.preview{height:100%;display:grid;grid-template-rows:var(--head-h) minmax(0,1fr);grid-template-columns:minmax(0,1fr);row-gap:var(--head-gap);justify-items:center;color:var(--dock-ink)}
.deviceViewport{display:grid;place-items:center;width:100%;min-height:0;container-type:size}
.deviceViewport .device{width:min(100cqw,calc(100cqh * var(--phone-ratio)));min-height:0;min-width:0}
.previewHead strong{font-size:13px;font-weight:600}
.tweetPost,.feedCard{color:var(--ink)}
.coverPost{display:flex;flex-direction:column;align-items:center;gap:12px}
.previewHead,.modes,.byline,.feedHead,.feedBottom,.social{display:flex;align-items:center}
.previewHead{width:100%;justify-content:space-between;gap:4px}
.modes{border:1px solid var(--dock-line);border-radius:8px;padding:2px;gap:2px;background:var(--dock);overflow-x:auto;scrollbar-width:thin}
.modes button{padding:3px 9px;border-radius:5px;font-size:12px;white-space:nowrap;flex:none;color:#bcbec3}
.modes button:hover{background:#ffffff15}
.modes [aria-pressed=true]{background:#46494e;color:white;font-weight:600}
.hint,.coverPost small{font-size:12px;color:var(--muted)}
.device{width:100%;aspect-ratio:9/18.5;position:relative;container-type:inline-size;overflow:hidden;overflow-wrap:anywhere}
.clipPost,.tweetPost,.feedCard{border:1px solid var(--line);box-shadow:0 12px 30px #1112,0 1px 4px #0002}
.clipPost{background:#09090b;color:white;border:4px solid #292a2d;border-radius:28px}
.mirror,.mirror:hover{padding:0;background:#09090b;width:100%;height:100%;border-radius:0}
.mirror canvas,.mirror img{width:100%;height:100%;object-fit:contain}.mirror img:not([hidden])+canvas{position:absolute;inset:0}.mirror{position:relative;overflow:hidden}
.clipPost .mirror{position:absolute;inset:0}
.clipPost :is(.feedHead,.overlay,.social,.feedBottom){pointer-events:none;position:absolute;z-index:1}
.feedHead,.feedBottom{width:100%;justify-content:space-between;left:0;padding:0 5cqw}
.feedHead{top:0;height:17cqw;background:linear-gradient(#0009,transparent);font-size:4.4cqw}
.feedHead svg:first-child{transform:rotate(180deg)}
.device svg{width:7cqw;height:7cqw;filter:drop-shadow(0 1px 3px #0005)}
.feedBottom{bottom:0;height:15cqw;background:#08080a;color:#ddd;font-size:3.9cqw;border-top:1px solid #fff3}
.short .feedBottom{justify-content:center;white-space:nowrap;font-size:3.5cqw}
.short .social{right:4cqw;bottom:26cqw;flex-direction:column;gap:8cqw}
.short .social svg{width:9cqw;height:9cqw;fill:white}
/* Keep the Shorts controls over the source so covered subtitles are visible during review. */
.mediaViewport:has(.youtube){--phone-ratio:calc(9 / 16)}
.youtube{aspect-ratio:9/16;border:0;border-radius:4cqw}
.youtube .feedHead{justify-content:flex-start;gap:3cqw;font-size:5cqw}
.youtube .feedHead svg:last-child{margin-left:auto}
.youtube .social{right:4cqw;bottom:23cqw;flex-direction:column;gap:8cqw}
.youtube .social svg{width:8cqw;height:8cqw;fill:white}
.youtube .subscribe{background:white;color:#111;border-radius:6cqw;padding:1cqw 3cqw;font-size:3.6cqw;text-shadow:none}
.youtube .overlay{padding-right:19cqw;padding-top:4cqw;border-top:1px dashed #ffffff80;background:linear-gradient(#0003,#000c)}
.youtube .intro{display:none}
.youtube .feedBottom strong{border-bottom:2px solid #ff3048}
[data-wide] .youtube .mirror{height:auto;aspect-ratio:var(--ratio);top:17cqw}
[data-wide] .youtube .overlay{inset:calc(17cqw + 100cqw / var(--ratio)) 0 15cqw;display:flex;flex-direction:column;padding:4cqw;border:0;overflow:hidden}
[data-wide] .youtube .overlay strong{order:-1;font-size:5cqw}
[data-wide] .youtube .intro{display:-webkit-box;margin-top:3cqw;color:#ccc;-webkit-line-clamp:4}
[data-wide] .youtube :is(.social,.feedHead strong){display:none}
.note .social{right:5cqw;gap:6cqw}
.byline{font-weight:600;font-size:4.6cqw;gap:2cqw}
.byline img{width:8cqw;height:8cqw;padding:1cqw;background:white;border-radius:50%}
.overlay{inset:auto 0 15cqw;padding:20cqw 17cqw 5cqw 5cqw;background:linear-gradient(transparent,#000b);font-size:4.1cqw;text-shadow:0 1px 3px #000;line-height:1.5}
.note .overlay{padding-right:5cqw}
.overlay strong,.intro,.feedCard strong{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.overlay strong{margin:2cqw 0 1cqw}.note .intro{ -webkit-line-clamp:1 }
.coverPost{justify-content:center}
.feedCard{width:94%;background:var(--card);border-radius:14px;overflow:hidden}
.feedCard>img{width:100%;display:block;aspect-ratio:3/4;object-fit:cover}
.landscape .feedCard>img{aspect-ratio:4/3}
.feedCard strong{margin:4cqw;font-size:5.5cqw;text-wrap:balance}
.feedCard .byline{margin:4cqw;color:var(--muted)}
.tweetPost{background:var(--card);border-radius:17px;padding:14px;display:flex;flex-direction:column;gap:10px}
.tweetPost .mirror{flex:1;min-height:0;height:auto;border-radius:10px;overflow:hidden}
.postText{flex:none;font-size:4.8cqw;white-space:pre-wrap;max-height:52%;overflow:auto}
#transport input:focus-visible{outline:2px solid var(--media-accent)}
@media(max-height:620px){
  .previewHead{font-size:12px}.modes button{font-size:12px;padding:3px 5px}
}
@media(min-width:980px) and (min-height:540px){
  .side{display:flex;flex-direction:column}
  #files,#copyPanel{flex:1;overflow:auto;scrollbar-width:thin}
  #title,#summary,#panels,.side footer{flex:none}
  .side footer{position:static}
  #copyPanel{padding-top:0}
  #copyPanel .platforms{margin-top:12px}
}
@media(max-width:1100px){.brand span,#counts{display:none}nav{gap:18px}.side{padding:24px 20px 0}}
@media(max-width:850px){header{grid-template-columns:auto 1fr;gap:12px}label{grid-area:2/1/3/-1}.bar{margin:12px 0 18px}.tools{margin-left:auto}#works{grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 14px}}
@media(min-width:721px) and (max-width:940px){#strip{width:70px}#strip img{width:43px;height:53px}}
@media(max-width:720px){
body{--pad:4vw}header{padding-block:10px;position:static}.brand{font-size:20px;gap:5px}.brand svg{width:24px}
.desk{gap:3px}#desk{padding:9px;font-size:13px}#current img{display:none}#current button{padding:0 5px}
nav{gap:6px;width:100%;justify-content:space-between}nav button{font-size:14px;gap:4px}
.tools{width:100%;gap:7px}#counts{display:block;margin-right:auto;font-size:12px}
#works{grid-template-columns:repeat(2,minmax(0,1fr))}
#works.compact{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 9px}
.compact time,.compact .quick button:first-child{display:none}
.quick{top:6px;right:6px}.quick button{padding:7px}.quick svg{width:16px;height:16px}
h3{font-size:14px;margin:7px 0 2px}.info{font-size:11px}
.rows article,.rows .work{gap:8px;padding:4px 0}.rows .thumb{width:60px;aspect-ratio:1}.rows .quick{gap:2px}
.versions button{padding:8px}h2{font-size:20px}
}
.srOnly{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.viewerActions{grid-column:3;display:flex;align-items:center;justify-content:flex-end;gap:4px}
#viewerWork{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted);font-size:13px}
#close,#inspectorToggle{white-space:nowrap}#inspectorToggle[aria-expanded=true]{background:var(--menu);color:var(--accent)}
.pager button{padding:6px}
#focusView{padding:8px}
dialog{--canvas:#151618;--dock:#222427;--dock-line:#ffffff25;--dock-ink:#f2f2f1;--media-accent:#ff9d73}
#strip{width:67px;padding:10px 5px;gap:8px}#strip img{width:40px;height:50px}
/* The work preview lives outside the scrolling strip and fits only in the matte. */
#workPeek{position:absolute;z-index:2;pointer-events:none;visibility:hidden;display:flex;align-items:center;gap:12px;padding:9px 12px 9px 9px;border:1px solid #ffffff21;border-radius:12px;background:#25272a;color:var(--dock-ink);box-shadow:0 6px 18px #0003}
#workPeek[data-open]{visibility:visible}
@media(prefers-reduced-motion:no-preference){
 #workPeek[data-open]{animation:workPeekIn 120ms ease-out}
 @keyframes workPeekIn{from{opacity:0;transform:translateX(-4px)}}
}
#workPeek img{width:56px;height:76px;flex:none;object-fit:contain;border-radius:6px;background:var(--canvas)}
#workPeek div{min-width:0}
#workPeek strong{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;font-size:14px;line-height:20px;font-weight:600}
#workPeek small{display:block;margin-top:5px;font-size:12px;color:#bfc1c5;font-variant-numeric:tabular-nums}
#workPeek[data-compact]{padding:8px 11px}
#workPeek[data-compact] :is(img,small){display:none}
#workPicker{min-height:32px;border-radius:5px;position:relative;display:flex;align-items:center;white-space:nowrap}
#workPicker select{display:none;position:absolute;inset:0;width:100%;height:100%;opacity:0}
#workPicker:has(select:focus-visible){outline:2px solid var(--accent);outline-offset:2px}
#workPicker[data-tight] select{display:block}
#workPicker[data-tight]::after{content:"▾";margin-left:4px;color:var(--muted)}
@media(max-width:979px),(any-pointer:coarse){
 #workPicker select{display:block}
 #workPicker::after{content:"▾";margin-left:4px;color:var(--muted)}
}
#studioInspector{grid-area:1/3;position:relative;min-height:0;width:clamp(320px,28vw,400px);background:var(--card);padding:20px 18px 0;overflow:auto}
#studioInspector footer{position:static}
#studioInspector :is(#files,#copyPanel){min-height:0}
#versions{grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr))}
#studioInspector h2{margin:0 36px 0 0}#inspectorClose{position:absolute;top:9px;right:12px;padding:3px 11px;font-size:27px;font-weight:400;line-height:1.2}
.versionHeading{display:flex;align-items:center;justify-content:space-between;gap:8px}.versionHeading button{color:var(--accent);padding:5px 8px;font-size:13px}
.centerPlay{position:absolute;z-index:2;top:50%;left:50%;transform:translate(-50%,-50%);display:grid;place-items:center;width:56px;height:56px;padding:0;border-radius:50%;color:white;background:#101215a8;border:1px solid #ffffff5c;opacity:0;pointer-events:none;transition:opacity .15s,background .15s}
.centerPlay:hover{background:#101215dd}.centerPlay[data-visible],.centerPlay:focus-visible{opacity:1;pointer-events:auto}
.replayGlyph,.mediaToggle[data-ended] .playGlyph,.stage:has(#normalCenterPlay[data-ended]) .centerMirror svg:not(.replayGlyph){display:none}
.mediaToggle[data-ended] .replayGlyph,.stage:has(#normalCenterPlay[data-ended]) .centerMirror .replayGlyph{display:block}
.mediaToggle .pauseGlyph{display:none}.mediaToggle[data-playing] .pauseGlyph{display:block}.mediaToggle[data-playing] .playGlyph{display:none}
.centerPlay svg{width:27px;height:27px}.centerMirror{display:none;pointer-events:none!important}
dialog[data-layout=platform] .stage:has(#normalCenterPlay[data-visible]) .centerMirror{display:grid;opacity:1}
.versionFrame video{cursor:pointer}.versionFrame video[controls]{cursor:auto}.screen video{cursor:pointer}
.mediaDock{--dock:#222427;display:flex;align-items:center;gap:10px;width:min(100%,780px);min-width:0;justify-self:center;position:relative;min-height:40px;padding:3px 8px;border:1px solid #ffffff12;border-radius:9px;background:#191b1d;color:var(--dock-ink);font-size:12px}
.mediaDock button,.mediaDock summary{color:var(--dock-ink);background:none;padding:5px;min-width:32px;min-height:32px;display:grid;place-items:center;border-radius:6px;cursor:pointer}
.mediaDock button:hover,.mediaDock summary:hover{background:#ffffff1d}
.mediaDock button[aria-pressed=true]{color:var(--media-accent)}
.mediaDock svg{width:19px;height:19px}.mediaDock input[type=range]{width:0;min-width:24px;accent-color:var(--media-accent);cursor:pointer}
.mediaDock :is(#seek,#versionSeek){appearance:none;height:28px;padding:0;--seek-track:#686c70;--seek-played:#a4a7a9;--seek-handle:#c3c6c7;--seek-progress:0%}
.mediaDock :is(#seek,#versionSeek):is(:hover,:focus-visible,:active){--seek-played:var(--media-accent);--seek-handle:#f6d0c1}
.mediaDock :is(#seek,#versionSeek):focus-visible{outline:2px solid var(--media-accent);outline-offset:2px;border-radius:4px}
.mediaDock :is(#seek,#versionSeek)::-webkit-slider-runnable-track{height:2px;border-radius:2px;background:linear-gradient(to right,var(--seek-played) 0 var(--seek-progress),var(--seek-track) var(--seek-progress) 100%)}
.mediaDock :is(#seek,#versionSeek)::-webkit-slider-thumb{appearance:none;width:8px;height:8px;margin-top:-3px;border-radius:50%;background:var(--seek-handle)}
.mediaDock :is(#seek,#versionSeek)::-moz-range-track{height:2px;border-radius:2px;background:var(--seek-track)}
.mediaDock :is(#seek,#versionSeek)::-moz-range-progress{height:2px;border-radius:2px;background:var(--seek-played)}
.mediaDock :is(#seek,#versionSeek)::-moz-range-thumb{width:8px;height:8px;border:0;border-radius:50%;background:var(--seek-handle)}
@media(forced-colors:active){
 .mediaDock :is(#seek,#versionSeek){appearance:auto;accent-color:Highlight}
 .mediaDock :is(#seek,#versionSeek):focus-visible{outline-color:Highlight}
}
.dockTime{color:#d2d4d8;white-space:nowrap;font-size:11px;font-variant-numeric:tabular-nums}
.volume{display:flex;align-items:center;gap:2px;color:#bfc2c5}
#mute{color:inherit}
#mute .mutedGlyph,#mute[data-muted] svg:first-child{display:none}#mute[data-muted] .mutedGlyph{display:block}
.mediaDock #level{appearance:none;width:54px;flex:none;height:24px;accent-color:#c4c6c9}
#level::-webkit-slider-runnable-track{height:3px;border-radius:4px;background:#7c8085}
#level::-webkit-slider-thumb{appearance:none;margin-top:-4px;background:#d2d4d8;width:11px;height:11px;border-radius:50%}
#level::-moz-range-track{height:3px;border-radius:4px;background:#7c8085}
#level::-moz-range-thumb{border:0;background:#d2d4d8;width:11px;height:11px;border-radius:50%}
#versionComparison{grid-area:1/1/-1/-1;color:var(--dock-ink)}
.versionPair{--split-gap:clamp(12px,2.6vw,36px);--left-ratio:.5625;--right-ratio:.5625;--sum-ratio:1.125;--max-ratio:.5625;
  --pair-h:min(calc(100cqh - 35px),calc((100cqw - var(--split-gap)) / var(--sum-ratio)));
  position:relative;display:flex;align-items:center;justify-content:center;gap:var(--split-gap);width:100%;height:100%;min-width:0;min-height:0;container-type:size}
.versionPane{--pane-ratio:var(--left-ratio);display:grid;grid-template-rows:29px minmax(0,1fr);gap:6px;flex:none;width:calc(var(--pair-h) * var(--pane-ratio));height:calc(var(--pair-h) + 35px);min-width:0;min-height:0}
#versionRightPane{--pane-ratio:var(--right-ratio)}
.versionPair[data-stacked]{--pair-h:min(calc((100cqh - var(--split-gap) - 70px) / 2),calc(100cqw / var(--max-ratio)));flex-direction:column}
.versionPaneHead{display:flex;min-width:0;gap:4px;align-items:center}
.versionPaneHead select{flex:1;min-width:0;min-height:28px;color:var(--dock-ink);color-scheme:dark;font-size:13px;font-weight:550;text-overflow:ellipsis;background:var(--dock);border:1px solid var(--dock-line);border-radius:6px;padding:3px 5px}
.versionSound{flex:none;display:grid;place-items:center;padding:5px;background:transparent;color:#bcbec3;border-radius:6px}
.versionSound svg{width:17px;height:17px}.versionSound:hover{background:#ffffff1d}.versionSound[aria-pressed=true]{color:var(--media-accent);background:#ff9d7320}
.versionFrame{position:relative;min-height:0;overflow:hidden;border-radius:7px;background:#08090b}
.versionPaneState{position:absolute;z-index:1;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none}
.versionPaneState[data-busy]{width:24px;height:24px;border:2px solid #ffffff42;border-top-color:#fff;border-radius:50%;animation:studioSpin .75s linear infinite}
.versionPaneState:not([data-busy]){max-width:90%;white-space:nowrap;padding:5px 8px;border-radius:7px;background:#111e;color:white;font-size:12px}
@keyframes studioSpin{to{transform:translate(-50%,-50%) rotate(1turn)}}
#compareCenterPlay{top:calc(50% + 17px)}
#versionTransport{display:flex;gap:8px;align-items:center;flex:1;min-width:0}
.versionControls:has(#versionTransport[hidden]){width:max-content}
#versionLinked:not([aria-pressed=true]){color:#bcbec3;text-decoration:line-through}
#versionAlignment{position:relative;flex:none}#versionAlignment summary{list-style:none}#versionAlignment summary::-webkit-details-marker{display:none}
#versionAlignment[open] summary{background:#ffffff1d}
.versionOffset{position:absolute;bottom:calc(100% + 11px);right:-2px;white-space:nowrap;background:var(--dock);color:var(--dock-ink);padding:10px;border-radius:8px;border:1px solid var(--dock-line);box-shadow:0 4px 18px #0006}
.versionOffset input{width:62px;border:1px solid var(--dock-line);border-radius:5px;padding:2px 4px;color:var(--dock-ink)}
#versionNotice{position:absolute;bottom:calc(100% + 10px);left:0;background:var(--dock);padding:5px 8px;border-radius:7px;color:var(--media-accent)}
#versionNotice:empty{display:none}
#works:not(.rows) .thumb{border-radius:10px;box-shadow:none}
#works:not(.rows) .desc{padding-inline:0}
@media(hover:hover){#works:not(.rows) article .quick button:not([aria-pressed=true]){opacity:0;pointer-events:none}
 #works:not(.rows) article:hover .quick button,#works:not(.rows) article:focus-within .quick button{opacity:1;pointer-events:auto}}
@media(max-width:979px){
 .detail{grid-template-columns:minmax(0,1fr);grid-template-rows:100% auto;overflow:auto;align-content:start}
 .detail:has(#studioInspector:not([hidden])){grid-template-rows:max(230px,calc(100% - 96px)) auto}
 #strip{display:none}
 .stage{grid-area:1/1;padding-inline:10px}
 #studioInspector{grid-area:2/1;width:100%;border:0;overflow:visible;padding:14px 16px 0}
 #copyPanel .platforms{top:0}
 dialog:not(.focus) .mediaViewport{--jump-space:34px}
 dialog:not(.focus) .preview{grid-template-rows:var(--head-h) minmax(0,1fr) 28px}
 .jump{display:flex;justify-content:center;align-items:center;margin:0 auto;color:var(--accent);font-size:13px;padding:4px 10px}
 dialog:not(.focus) .preview .jump{color:var(--dock-ink)}
 dialog.focus .preview .jump{display:none}
 .preview .jump:hover{background:var(--dock)}
}
@media(max-width:900px){
 .viewerBar{grid-template-columns:minmax(0,1fr) auto;min-height:0;gap:4px;padding:5px 8px;font-size:13px}
 .viewerActions{grid-area:1/2}
 #layouts{grid-area:2/1/3/-1;justify-self:center}
 .viewerBar button{padding:7px;gap:4px}
 #layouts button{padding:5px clamp(7px,2.5vw,18px)}
 .pager{gap:2px}
}
@media(max-width:560px){
 #viewerWork{display:none}
 .viewerNav,.viewerActions{gap:2px}
 .viewerNav{flex-wrap:wrap}
 .viewerActions{align-self:start}
 .pager button{padding:5px}
}
@media(max-width:720px){
 .versionPair{--split-gap:10px}
 .versionPaneHead select{font-size:12px}.versionSound{padding:4px}.centerPlay{width:48px;height:48px}
 .mediaDock{gap:5px}.mediaDock #level{display:none}.mediaDock .dockTime{font-size:10px}
}
@media(prefers-reduced-motion:reduce){.versionPaneState[data-busy]{animation:none}}
@media(prefers-color-scheme:dark){:root{--paper:#151719;--menu:#25282b;--card:#1e2022;--line:#393f40;--ink:#f4f4ef;--muted:#b6bcb9;--accent:#ff995e;--light:#41281f;--selected:#323636;color-scheme:dark}.switch [aria-pressed=true]{background:#44484a}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`;
