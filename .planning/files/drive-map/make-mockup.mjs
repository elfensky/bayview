// Throwaway: writes mockup.html from the real hardware drawings and invented drive states.
import {readFileSync,writeFileSync} from 'node:fs';
const svg = id => readFileSync(new URL('../../../hardware/' + id + '/view.svg',import.meta.url),'utf8').replace(/^<svg[^>]*>|<\/svg>\s*$/g,'');
const [caseArt,board,card] = ['sliger-cx4150a','gigabyte-x399-aorus-pro','asus-hyper-m2-x16-v2'].map(svg);
const drive = (x,y,w,h,state,name,note,turn) => {
  const cx = x+w/2, cy = y+h/2;
  const text = turn
    ? `<text transform="translate(${cx} ${cy}) rotate(-90)" class="n s" dy="3.5">${name}</text>`
    : `<text x="${cx}" y="${note ? cy-2 : cy+4}" class="n">${state === 'bad' ? '⚠ ' : ''}${name}</text>` + (note ? `<text x="${cx}" y="${cy+11}" class="t">${note}</text>` : '');
  return `<g class="d ${state}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>${text}</g>`;
};
const boardDrives = drive(113,65,22,80,'ok','nvme4n1','',1) + drive(34,65,22,80,'idle','nvme5n1','',1) + drive(27,158,22,80,'none','empty','',1) +
  '<rect x="59" y="40.5" width="12" height="92" rx="2" class="slot"/>';
const cardDrives = [['ok','nvme0n1','36 °C · 0 errors'],['bad','nvme1n1','3 checksum errors'],['ok','nvme2n1','31 °C · 0 errors'],['ok','nvme3n1','29 °C · 0 errors']]
  .map(([s,n,t],i) => drive(108,15+44*i,150,36,s,n,t)).join('');
const part = (x,y,w,h,vw,vh,body) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${vw} ${vh}">${body}</svg>`;
const inCase = caseArt + part(27,18,305,244,305,244,board + boardDrives);
const A = `<svg class="map" viewBox="0 0 900 381" role="img" aria-label="Case with motherboard, and the expansion card enlarged">
  ${inCase}
  <path class="link" d="M92 58 V 51 H 450 V 130 H 474"/>
  <text x="474" y="17" class="cap">Card in PCIEX16_2</text>
  ${part(470,26,430,212,430,212,card + cardDrives)}
  <g transform="translate(474 268)" class="box"><rect width="418" height="100" rx="4"/>
  <text x="14" y="25" class="h bad">⚠ M2_2 · nvme1n1</text><text x="14" y="47">Pool tank · 1 TB · 41 °C</text>
  <text x="14" y="67">ZFS errors: read 0 · write 0 · checksum 3</text><text x="14" y="87">Serial EXAMPLE-0002</text></g></svg>`;
const B = `<div class="tabs"><span>Case</span><span>Motherboard <i class="ok">2 fine</i></span><span class="on">Card <i class="bad">1 problem</i></span></div>
  <svg class="map" viewBox="0 0 430 212" role="img" aria-label="Expansion card">${card + cardDrives}</svg>`;
const legend = [['ok','Green','online, no errors'],['idle','Blue','connected, not in a pool'],['bad','Red, pulsing','error, faulted or missing'],['none','Grey','empty or no reading']]
  .map(([s,a,b]) => `<span><svg viewBox="0 0 22 12"><g class="d ${s}"><rect x="1" y="1" width="20" height="10" rx="2"/></g></svg><b>${a}</b> ${b}</span>`).join('');
writeFileSync(new URL('mockup.html',import.meta.url),`<!doctype html><html lang="en"><meta charset="utf-8"><title>Bayview drive map mockup</title><style>
body{margin:0;font:14px/1.5 var(--font-sans,system-ui);color:var(--foreground,#eee)}
h2{font-size:16px;margin:0 0 2px}p{margin:0 0 10px;opacity:.8}section{margin-bottom:30px}
.panel{background:#1e1e1e;color:#eee;border:1px solid #444;border-radius:6px;padding:14px;font-family:system-ui}
.map{display:block;width:100%;font-family:system-ui}.small .map{max-width:560px;margin:auto}
.d rect{fill:#20272b;stroke:#7d888e;stroke-width:1.6}.d text{fill:#fff;text-anchor:middle}.n{font-size:12px;font-weight:650}.n.s{font-size:11px}.t{font-size:10.5px}
.ok rect{fill:#12502a;stroke:#46c96b}.idle rect{fill:#0b4766;stroke:#39bde8}.none rect{stroke-dasharray:4 3}.none text{fill:#aab4b9}
.bad rect{fill:#7d1518;stroke:#ff6b64;stroke-width:2.6;animation:p 1.4s ease-in-out infinite}
@keyframes p{50%{fill:#d3262b;stroke:#ffd0cd}}@media(prefers-reduced-motion:reduce){.bad rect{animation:none}}
.slot{fill:none;stroke:#39bde8;stroke-width:2}.link{fill:none;stroke:#39bde8;stroke-width:1.6;stroke-dasharray:5 4}.cap{fill:#9bdcf5;font-size:13px}
.box rect{fill:#232323;stroke:#ff6b64}.box text{fill:#e4e4e4;font-size:13px}.box .h{font-size:15px;font-weight:650;fill:#ff8a84}
.legend{display:flex;flex-wrap:wrap;gap:6px 20px;font-size:13px;margin-top:12px}.legend svg{width:22px;height:12px;margin-right:7px;vertical-align:-1px}
.tabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.tabs span{border:1px solid #666;border-radius:4px;padding:6px 12px}.tabs .on{border-color:#39bde8;background:#0099cc33}
i{font-style:normal;font-size:12px;border-radius:9px;padding:1px 8px;margin-left:6px}i.ok{background:#12502a}i.bad{background:#b81f24}
</style><section><h2>A · Everything in one view</h2><p>The case with its motherboard, and the card enlarged beside it. Click a drive for its details.</p>
<div class="panel">${A}<div class="legend">${legend}</div></div></section>
<section class="small"><h2>B · One part at a time</h2><p>Larger drawing. A badge shows where the problem is.</p><div class="panel">${B}</div></section>
<p>Example data. The drive states and positions on the motherboard are invented.</p></html>`);
