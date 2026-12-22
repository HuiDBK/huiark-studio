export const albumStyles = `
#works:not(.rows) .album .thumb{aspect-ratio:3/4}
.album .thumb img{object-fit:contain}
.album .desc small{color:var(--muted)}
.albumBar,.albumStage>div{display:flex;align-items:center;justify-content:center;gap:18px}
.albumTabs{display:flex;gap:6px;flex-basis:100%;overflow-x:auto;padding-bottom:4px}
.albumTabs button{white-space:nowrap;flex:none}
.albumTabs button[aria-pressed=true]{background:var(--accent);color:var(--card)}
.albumStage .albumGrid{display:grid;width:100%;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:6px}
.albumGrid button{padding:2px;min-width:0}
.albumGrid button[aria-pressed=true]{outline:2px solid var(--accent)}
.albumStage .albumGrid img{width:100%;border-radius:6px}
.albumBar{flex-wrap:wrap;row-gap:6px;justify-content:space-between;padding:6px var(--pad);border-bottom:1px solid var(--line)}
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
.albumRail,.albumBack,.albumTools,.albumHeading,.albumPager svg{display:none}
@media(max-width:800px){
  .albumIdentity{display:contents}
  .albumStage .albumOriginals{display:none}
  .albumSide footer{position:static}
  .albumBody{grid-template-columns:minmax(0,1fr);gap:8px}
  .albumStage img{width:min(100%,420px)}
}
@media(min-width:801px){
  .albumBar{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:14px;padding:9px 18px;font-size:14px}
  .albumIdentity{display:flex;min-width:0;align-items:center;gap:12px}
  .albumBar strong{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:550}
  .albumBar>button:not(.albumBack){display:none}
  .albumBack{display:flex;flex:none;gap:7px;padding:7px 10px}
  .albumBack svg,.albumPager button:first-child svg{transform:rotate(180deg)}
  .albumBack:after{content:"";width:1px;height:16px;background:var(--line);margin-left:12px}
  .albumTabs{grid-area:1/2;max-width:48vw;padding:4px;background:var(--menu);border-radius:11px;gap:2px}
  .albumTabs button{padding:6px 14px;color:var(--muted);border-radius:8px}
  .albumTabs button[aria-pressed=true]{background:var(--card);color:var(--ink);font-weight:600;box-shadow:0 1px 4px #0002}
  .albumTools{grid-area:1/3;display:flex;justify-content:end;gap:6px}
  .albumTools a{display:flex;align-items:center;gap:6px;color:var(--ink);padding:8px 10px;text-decoration:none;white-space:nowrap;border-radius:8px;font-size:13px}
  .albumTools a:hover{background:var(--menu)}
  .albumTools svg{width:17px}
  .albumBody{grid-template-columns:clamp(74px,6.5vw,104px) minmax(0,1fr) clamp(330px,31vw,500px);gap:0;padding:0;align-items:stretch;overflow:hidden;grid-template-rows:minmax(0,1fr)}
  .albumRail{display:flex;flex-direction:column;gap:10px;overflow:auto;scrollbar-width:thin;padding:12px 8px;background:var(--paper)}
  .albumRail button{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;flex:none;padding:6px;text-align:center;color:var(--muted);font-size:12px}
  .albumRail button:hover{background:var(--menu)}
  .albumRail img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:7px;box-shadow:0 1px 4px #0002}
  .albumRail span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .albumRail [aria-current=true]{color:var(--accent);font-weight:650}
  .albumRail [aria-current=true] img{outline:2px solid var(--accent);outline-offset:2px}
  .albumStage{position:relative;grid-template:minmax(0,1fr) auto / minmax(0,1fr);gap:0;background:radial-gradient(ellipse at 50% 36%,#303337,#191b1e 80%);color:var(--dock-ink);padding:16px 0 10px}
  .albumStage>img{grid-area:1/1;width:calc(100% - 96px - min(12vw,220px));height:100%;min-height:0;min-width:0;background:none;aspect-ratio:auto;border-radius:0;filter:drop-shadow(0 5px 12px #0003)}
  .albumStage .albumPager{display:contents}
  .albumPager button{grid-area:1/1;align-self:center;justify-self:start;margin:0 clamp(14px,6vw,110px);z-index:1;justify-content:center;width:40px;height:40px;padding:0;border-radius:50%;background:#ffffff12;border:1px solid #ffffff26;color:white}
  .albumPager button:last-child{justify-self:end}
  .albumPager button:enabled:hover{background:#ffffff30}
  .albumPager button span,.albumStage .albumDownloads{display:none}
  .albumPager svg{display:block;width:22px;height:22px}
  .albumPager>span{position:absolute;left:22px;bottom:33px;color:#d8dadc;font-size:13px;font-variant-numeric:tabular-nums}
  .albumStage .albumGrid{display:flex;grid-area:2/1;width:max-content;max-width:calc(100% - 140px);overflow-x:auto;scrollbar-width:thin;justify-content:start;flex-wrap:nowrap;gap:10px;padding:15px 6px 5px}
  .albumGrid button{padding:2px;flex:none;border-radius:7px;opacity:.68}
  .albumGrid button:hover,.albumGrid button[aria-pressed=true]{opacity:1;background:none}
  .albumGrid button[aria-pressed=true]{outline-color:#ff8251;outline-offset:1px}
  .albumStage .albumGrid img{width:clamp(32px,5.6dvh,56px);border-radius:5px}
  .albumSide{display:grid;grid-template-rows:auto minmax(0,1fr) auto;min-width:0;padding:0 clamp(16px,1.5vw,24px)}
  .albumHeading{display:flex;gap:10px;align-items:center;padding:18px 0 12px;border-bottom:1px solid var(--line);font-size:17px}
  .albumHeading span{color:var(--muted);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .albumFields{overflow:auto;padding:0 0 12px;scrollbar-width:thin;--paper:color-mix(in srgb,var(--card),var(--ink) 4%)}
  .albumFields .fieldHead{margin:10px 0 5px}
  .albumFields .fieldHead button{padding-right:2px}
  .albumSide footer{position:static}
  .albumSide small:not(:empty){display:block;margin-top:8px;color:var(--muted)}
}
@media(min-width:801px) and (max-width:1150px){
  .albumBar{gap:6px;padding-inline:8px}
  .albumIdentity{gap:4px}
  .albumBack{font-size:0;gap:0;padding:7px}
  .albumTabs button{padding:6px;font-size:13px}
  .albumTools{gap:0}
  .albumTools a{font-size:12px;padding:7px 4px}
  .albumTools svg{display:none}
  .albumPager button{margin:0 6px;width:32px;height:32px}
  .albumStage>img{width:calc(100% - 84px)}
  .albumPager>span{left:10px}
  .albumStage .albumGrid{max-width:calc(100% - 100px);gap:6px}
}
`;
