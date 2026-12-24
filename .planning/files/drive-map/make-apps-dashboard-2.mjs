// Throwaway: writes apps-dashboard-2.html, after the council. All values and names are invented. Positions come from the hardware profiles.
import {readFileSync,writeFileSync} from 'node:fs';
const profile = id => JSON.parse(readFileSync(new URL('../../../hardware/' + id + '/profile.json',import.meta.url)));
const [chassis,board] = ['sliger-cx4150a','gigabyte-x399-aorus-pro'].map(profile);
const [mx,my] = chassis.mount;
const slotX = id => mx + board.connectors.find(c => c.id === id).x;
const box = (x,y,w,h,cls,r = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${cls}"/>`;
const mark = {ok:'M-4 0 L-1 3 L4 -3',bad:'M-3 -3 L3 3 M3 -3 L-3 3',info:'M-3 0 H3'};
const badge = (x,y,state,s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" class="badge ${state}"><circle r="8"/><path d="${mark[state]}"/></g>`;

// lit: the parts this page is about. The others stay visible but quiet.
function machine(lit,fault) {
  const on = part => lit.includes(part) ? '' : ' quiet';
  const ram = [62,71,80,89,186,195,204,213].map(y => box(mx+150,my+y-0.5,140,7,'part info',1.5)).join('');
  const m2 = [['M2Q_32G','ok'],['M2P_32G','ok']].map(([id,state]) => {
    const s = board.sockets.find(s => s.id === id);
    return box(mx+s.x-11,my+s.y-40,22,80,'part ' + state,3) + badge(mx+s.x,my+s.y,state);
  }).join('');
  const gpu = slotX('PCIEX16_1') - 34, card = slotX('PCIEX16_2') - 5;
  return `<svg class="machine" viewBox="0 0 432 340" role="img" aria-label="Top view of the case">
    ${box(1,1,430,338,'case',8)}${box(mx,my,305,244,'pcb',4)}
    ${box(mx+155,my+2,142,18,'inert')}${box(337,18,82,150,'inert',4)}<text x="378" y="98" class="quietText">PSU</text>
    ${[25,145,265].map(x => box(x,298,118,27,'inert',4)).join('')}
    <g class="${on('cpu')}">${box(mx+161,my+102,119,77,'part info',4)}<text x="${mx+220}" y="${my+147}">CPU</text></g>
    <g class="${on('ram')}">${ram}</g>
    <g class="${on('drives')}">${m2}${box(card-8,14,17,262,'part card ' + (fault ? 'bad' : 'ok'),3)}${badge(card+0.5,250,fault ? 'bad' : 'ok',1.25)}</g>
    <g class="${on('gpu')}">${box(gpu,14,40,270,'part info',4)}<text transform="translate(${gpu+26} 150) rotate(-90)">GPU</text></g></svg>`;
}
const stick = (slot,name,note,state,more = '') => `<div class="stick ${state}"><svg viewBox="-9 -9 18 18">${badge(0,0,state)}</svg><b>${name}</b><span>${note}</span><small>${slot}</small>${more}</div>`;
const card = '<div><p class="sub">Card in PCIEX16_2, seen from the side</p>' + stick('M2_1','nvme0n1','36 °C','ok') +
  stick('M2_2','nvme1n1','Offline','bad','<p>Pool “tank” still works, without a spare copy. <a>Open disk report</a></p>') +
  stick('M2_3','nvme2n1','31 °C','ok') + stick('M2_4','nvme3n1','29 °C','ok') + '</div>';
const fact = (state,name,text,note) => `<li><svg viewBox="-9 -9 18 18">${badge(0,0,state)}</svg><b>${name}</b><span>${text}</span>${note ? `<small>${note}</small>` : ''}</li>`;
const none = 'No health reading';
const facts = bad => `<ul class="facts">${bad ? fact('bad','Drives','5 of 6 online') : fact('ok','Drives','6 of 6 online, no errors')}${fact('info','Memory','128 GB installed',none)}${fact('info','GPU','Found',none)}${fact('info','CPU','12 cores',none)}</ul>`;
const widget = (title,...lines) => `<div><b>${title}</b>${lines.map(l => `<span>${l}</span>`).join('')}</div>`;
const widgets = '<div class="widgets">' + widget('System Information','Version 25.10','Uptime 12 days') + widget('Memory','94 GB used','34 GB free') + '</div>';
const appRows = '<div class="app head"><span>Application</span><span>Status</span><span>CPU</span><span>RAM</span></div>' +
  [['immich','2%','14 GB'],['jellyfin','6%','9 GB'],['ollama','1%','8 GB'],['paperless','0%','2 GB']].map(([n,c,r]) => `<div class="app"><b>${n}</b><span>Running</span><span>${c}</span><span>${r}</span></div>`).join('');
const option = (title,why,page,body) => `<h3>${title}</h3><p class="why">${why}</p><div class="page"><h4>${page}</h4>${body}</div>`;

writeFileSync(new URL('apps-dashboard-2.html',import.meta.url),`<!doctype html><html lang="en"><meta charset="utf-8"><title>Bayview on the Dashboard and Apps pages</title><style>
body{margin:0;font:14px/1.45 var(--font-sans,system-ui)}
h2{font-size:19px;font-weight:600;margin:0 0 14px}h2:not(:first-child){margin-top:44px}h3{font-size:15px;margin:22px 0 2px}.why{margin:0 0 10px;opacity:.8;max-width:75ch}
.page{--ok:#71bf44;--info:#4bb4e6;--bad:#ff6b63;background:#1e1e1e;color:#fff;padding:14px;border-radius:6px;font-family:system-ui}
.page h4{font-size:18px;font-weight:500;margin:0 0 12px}
.panel{background:#282828;padding:16px;display:grid;gap:20px;align-items:start}
.wide{grid-template-columns:minmax(0,1.25fr) minmax(0,1.2fr) minmax(0,.8fr)}.focus{grid-template-columns:minmax(0,1fr) minmax(0,1.25fr)}
svg{display:block}.machine{width:100%}.machine text{fill:#fff;font-size:17px;font-weight:600;text-anchor:middle}.machine .quietText{fill:#8d969b;font-weight:400}
.case{fill:#1b1d1f}.pcb{fill:#2a3034}.inert{fill:#333a3f}
.part{stroke-width:1.5}.part.ok{fill:#2c4a20;stroke:var(--ok)}.part.info{fill:#22323b;stroke:#3a7f9f}.part.bad{fill:#8a1d1d;stroke:var(--bad);stroke-width:2.5}
.quiet{opacity:.28}.badge circle{fill:#111}.badge path{fill:none;stroke-width:2.2;stroke-linecap:round}.badge.ok path{stroke:var(--ok)}.badge.info path{stroke:var(--info)}.badge.bad path{stroke:var(--bad)}
.sub{margin:0 0 8px;color:#c5cbce;font-size:13px}
.stick{display:grid;grid-template-columns:18px 1fr auto;gap:0 8px;align-items:center;background:#22301c;border-left:3px solid var(--ok);padding:7px 9px;margin-bottom:6px;font-size:13px}
.stick.bad{background:#5e1a1a;border-color:var(--bad)}.stick svg,.facts svg{width:18px}.stick small{grid-column:2;color:#c5cbce}
.facts{list-style:none;margin:0;padding:0;font-size:13px}.facts li{display:grid;grid-template-columns:18px 1fr;gap:0 9px;padding:0 0 11px;align-items:center}.facts span{grid-column:2;color:#c5cbce}
.detail{grid-column:1/-1;background:#1e1e1e;border-left:3px solid var(--bad);padding:11px 14px;display:grid;grid-template-columns:auto 1fr auto;gap:16px;align-items:center}
.detail p{margin:0;color:#c5cbce;font-size:13px}a{color:var(--info);text-decoration:underline;font-size:13px}
.widgets{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}.widgets div{background:#282828;padding:14px 16px;min-height:80px}.widgets b,.widgets span{display:block}.widgets span{color:#c5cbce;font-size:13px}
.panel.short{grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);align-items:center}.panel.short .facts{display:grid;grid-template-columns:1fr 1fr;gap:16px 18px}.panel.short .facts li{padding:0;align-content:start}
.facts small{grid-column:2;color:#9aa3a8}.stick p{grid-column:2/-1;margin:6px 0 0;color:#f0dada}.stick a{color:#fff}.part.card.bad{fill:#2f2426}.note{background:#282828;border-left:3px solid var(--info);padding:10px 14px;font-size:13px;margin-bottom:8px}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tiles .ghosts{display:contents}.tiles .ghosts div{height:auto;min-height:110px}.tile{background:#282828;padding:12px}.tile p{margin:8px 0 0;font-size:13px}.tile p b{color:var(--bad)}
.app{display:grid;grid-template-columns:2fr 1fr 60px 60px;padding:9px 14px;margin-top:4px;font-size:13px}.app span{color:#c5cbce}.app.head{background:none;padding-bottom:2px}
.strip{background:#282828;padding:12px 16px;display:grid;grid-template-columns:1fr 1fr auto;gap:22px;align-items:center;font-size:13px}.strip b,.strip span{display:block}.strip span{color:#c5cbce}
.meter{height:6px;background:#45494c;margin-top:6px;border-radius:3px}.meter u{display:block;height:6px;border-radius:3px;background:#aebbc2;width:73%}
.button{border:1px solid #777;border-radius:4px;padding:7px 12px}
.bars{display:grid;grid-template-columns:auto 1fr auto;gap:7px 10px;font-size:13px;align-items:center;margin:8px 0 18px}.bars i{height:9px}.bars u{display:block;height:9px;background:#aebbc2;border-radius:0 4px 4px 0}.bars .free{background:#50575b}.bars em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}
.focus p{margin:3px 0 0;color:#c5cbce;font-size:13px}
@media(max-width:600px){.wide,.panel.short,.focus,.strip,.detail,.tiles{grid-template-columns:minmax(0,1fr)}}
</style>
<h2>Dashboard</h2>
${option('A normal day','The panel stays short. It shows every part, and says where TrueNAS gives no health reading.','Dashboard',
  `<div class="panel short">${machine(['cpu','ram','drives','gpu'])}${facts()}</div>${widgets}`)}
${option('A drive fails','The card opens beside the case and names the exact socket. The reason and the link are in the row of that drive.','Dashboard',
  `<div class="panel wide">${machine(['cpu','ram','drives','gpu'],true)}${card}${facts(true)}</div>${widgets}`)}
<h2>Apps</h2>
${option('One line, possibly later','TrueNAS already shows CPU and RAM for each app. This line adds only what is missing.','Installed',
  `<div class="note">GPU configured for immich, jellyfin and ollama.</div>${appRows}`)}
<p class="why" style="margin-top:22px">Example data. Blue means “found, no health reading”. It does not mean “healthy”.</p></html>`);
