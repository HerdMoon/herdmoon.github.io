
'use strict';
const $=id=>document.getElementById(id),db=window.RT_PAYLOAD.maps,maps=db.maps,groups=db.groups,byId=new Map(maps.map(a=>[a.id,a]));
const paths={
download:'M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6',
map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6M12 7v.5',bookmark:'M6 3h12v18l-6-4-6 4z',
close:'M5 5l14 14M5 19 19 5',menu:'M3 5h18M3 12h18M3 19h18',plus:'M4 12h16M12 4v16',minus:'M4 12h16',focus:'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',arrow:'M9 6l6 6-6 6',back:'M20 12H4m7-7-7 7 7 7',down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',done:'M4 12l5 5L20 6',
layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',all:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
loot:'M3 10V7l3-3h12l3 3v3M3 10h7v4h4v-4h7v10H3ZM7 4v6M17 4v6M7 14v5M17 14v5',
enemy:'M7 16Q3 15 3 10a9 8 0 0 1 18 0q0 5-4 6v4H7ZM10.5 20v-3m3 3v-3M7 9l3 1q-1 4-3 1zM17 9l-3 1q1 4 3 1zM12 13v1',
zone:'M12 2l9 10-9 10-9-10ZM12 7v6m0 3v.3',trap:'M12 3l10 17H2ZM12 9v5m0 3v.2',npc:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2c0-6 16-6 16 0v2',check:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',exit:'M12 4H4v16h8m-2-8h11m-5-5 5 5-5 5',star:'M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6Z',pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',quest:'M4 4q5-2 8 1 3-3 8-1v15q-4-2-8 1-4-3-8-1zM12 5v15',reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',tick:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12l3 3 5-6',list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',copy:'M8 8h12v13H8zM4 16V3h12'
};
function icon(n,z=18,bold=false){return '<svg width="'+z+'" height="'+z+'" viewBox="0 0 24 24" fill="'+(bold?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i));
const cats={all:['全部','#ddc08a'],loot:['物品','#f9ca72'],enemy:['敌人','#f58374'],zone:['触发区','#c69bfa'],check:['检定互动','#74ccad'],trap:['陷阱','#ffa45e'],npc:['其他单位','#94baff'],exit:['出入口','#6bd2e2'],star:['星体节点','#99d8ff']};
const col=k=>cats[k][1],name=k=>cats[k][0],ic=k=>'<span class="ico" style="--c:'+col(k)+'">'+icon(k,19)+'</span>';
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const empty=x=>'<div class="empty">'+x+'</div>',sec=x=>'<div class="sectiontitle">'+x+'</div>',clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let area,openGroup=1,category='all',tab='points',layer=-1,selected=null,cluster=null,filtered=[],visible=[],hideDone=false,prevScroll=0,favs,done;
try{favs=new Set(JSON.parse(localStorage.getItem('rt-atlas-favs')||'[]'));done=new Set(JSON.parse(localStorage.getItem('rt-atlas-done')||'[]'))}catch{favs=new Set();done=new Set()}
function code(a,i){return a.id+'~'+i}
function save(){try{localStorage.setItem('rt-atlas-favs',JSON.stringify([...favs]));localStorage.setItem('rt-atlas-done',JSON.stringify([...done]))}catch{$('version').textContent='仅本次有效'}$('favcount').textContent=favs.size}
const key=i=>code(area,i),point=i=>area.points[i],isEvent=p=>p.events?.some(x=>/目标|任务/.test(x[0])),qevent=e=>/目标|任务/.test(e[0]);
const order=p=>p.k==='loot'?(p.items?.some(x=>['武器','护甲','饰品','植入物','任务','钥匙'].includes(x[2]))?0:p.sub==='货物容器'?2:1):isEvent(p)?3:p.k==='enemy'?4:p.k==='zone'?5:p.k==='star'?0:6;
const roman=['序','I','II','III','IV','V','D1','D2','D3','D4','✧','✦','✧','✥'];
$('mapcount').textContent=maps.length;$('version').textContent='v'+db.ver;save();
function catalog(jump=false){
 const top=$('catalog').scrollTop;
 $('catalog').innerHTML=groups.map((n,i)=>{
 let arr=maps.filter(a=>a.grp===i).sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
 return '<section class="section"><button class="group '+(openGroup===i?'open':'')+'" aria-expanded="'+(openGroup===i)+'" onclick="toggleGroup('+i+')"><span class="gnum">'+roman[i]+'</span>'+n+'<span class="counter">'+arr.length+'</span>'+icon(openGroup===i?'down':'arrow',15)+'</button>'+(openGroup===i?arr.map(a=>'<button class="area '+(a===area?'sel':'')+'" onclick="go(\''+a.id+'\')" title="'+esc(a.n+' · '+a.id)+'"><span class="dot"></span><span class="ellipsis">'+esc(a.n)+'</span>'+(a===area?icon('focus',14):'')+'</button>').join(''):'')+'</section>'}).join('');
 $('catalog').scrollTop=jump?0:top;if(jump)document.querySelector('.area.sel')?.scrollIntoView({block:'nearest'})
}
function toggleGroup(i){openGroup=openGroup===i?-1:i;catalog();document.querySelector('.group.open')?.scrollIntoView({block:'nearest'})}
function drawer(show){$('left').classList.toggle('reveal',show)}
$('menub').onclick=()=>drawer(true);
function go(id,i=null,write=true){
 area=byId.get(id)||byId.get('StarPort'); openGroup=area.grp;selected=null;cluster=null;category='all';layer=-1;tab='points';prevScroll=0;hideDone=false;
 $('layers').hidden=true;$('results').hidden=true;$('search').value='';$('panel').classList.remove('full');drawer(false);modal(false);
 $('chapter').textContent=groups[area.grp];$('codename').textContent=area.id;$('name').textContent=area.n;document.title=area.n+' · 行商浪人探索图鉴';
 catalog(true);rtBegin();layers();prepGrid();fit();visible=available();if(i!==null&&point(i))selectPoint(i,true);else list();
 if(write)setURL()
}
function setURL(){try{history.replaceState(null,'','#'+area.id+(selected!==null?'~'+selected:''))}catch{}}
function readURL(){let [a,i]=decodeURIComponent(location.hash.slice(1)).split('~');go(a,i?Number(i):null,false)}

function layers(){
 const ls=area.layers,lab=layer===-2?'当前流程场景':layer<0?'全部场景':ls[layer][1];
 $('layerBtn').innerHTML=icon('layers',16)+'<span class="ellipsis">'+esc(lab)+'</span>'+icon('down',14);$('layerBtn').title=lab;
 $('layers').innerHTML=['合并查看所有场景',...ls.map(([type,n,fn,conditions],idx)=>esc(type)+' · '+esc(n)+'<br><small>'+area.points.filter(p=>p.l===idx).length+' 个点位'+(conditions.length?'　'+conditions.length+' 条剧情关联':'')+'</small>')].map((n,i)=>'<button class="'+(layer===i-1?'sel':'')+'" onclick="setLayer('+(i-1)+')">'+n+'</button>').join('');
 rtUI()
}
$('layerBtn').onclick=()=>{$('layers').hidden=!$('layers').hidden};
function setLayer(i){layer=i;$('layers').hidden=true;layers();tab='points';category='all';cluster=null;selected=null;prevScroll=0;list();fit();setURL()}
function shortpos(p){return 'X '+p.p[0].toFixed(1)+'　Z '+p.p[2].toFixed(1)}
function row(i){
 const p=point(i),d=done.has(key(i)),count=p.items?.length||0;
 let tail=p.k==='loot'?(count?count+' 种物品':'待解析'):(p.flags?.includes('条件敌对')?'条件敌对':p.k==='enemy'?'敌人':p.sub);
 if(p.k==='loot'&&p.flags?.some(x=>x.startsWith('察觉')))tail=p.flags.find(x=>x.startsWith('察觉'));
 if(isEvent(p))tail='任务关联';
 return '<button class="listrow '+(d?'done':'')+'" onclick="selectPoint('+i+',true)" title="'+esc(p.n+' · '+p.obj)+'">'+ic(p.k)+'<span class="grow"><span class="primary ellipsis">'+esc(p.n)+'</span><span class="secondary ellipsis">'+esc(tail)+'　<span class="mono">'+shortpos(p)+'</span></span></span><span class="arr">'+(d?icon('done',16):favs.has(key(i))?icon('bookmark',15,true):icon('arrow',15))+'</span></button>'
}
const mobilebar=()=>'<button id="mobilebar" title="切换面板高度" onclick="expandPanel()">'+icon($('panel').classList.contains('full')?'down':'up',16)+'</button>';
function expandPanel(){$('panel').classList.toggle('full');$('mobilebar').innerHTML=icon($('panel').classList.contains('full')?'down':'up',16)}
function tabs(){return mobilebar()+'<div class="tabs">'+[['points','list','点位索引'],['quest','quest','任务线索']].map(([k,ic,n])=>'<button class="tab center '+(tab===k?'active':'')+'" onclick="changeTab(\''+k+'\')">'+icon(ic,17)+n+'</button>').join('')+'</div>'}
function changeTab(k){tab=k;selected=cluster=null;prevScroll=0;list();setURL()}
function filterBy(k){category=k;tab='points';selected=cluster=null;prevScroll=0;expandLoot=(k==='loot');list();setURL()}
let expandLoot=true;
function inventory(ids){
 let entries=ids.flatMap(i=>(point(i).items||[['内容待定',0,'拾取容器','',point(i).obj]]).map(r=>[r,i]));
 entries.sort(([a],[b])=>Number(a[2]==='货物'||!a[1])-Number(b[2]==='货物'||!b[1])||a[0].localeCompare(b[0],'zh-CN'));
 return entries.map(([[n,num,t,c,blue],i])=>'<button class="listrow '+(done.has(key(i))?'done':'')+'" onclick="selectPoint('+i+',true)" title="'+esc(blue)+'">'+ic('loot')+'<span class="grow"><span class="primary ellipsis">'+esc(n)+'</span><span class="secondary ellipsis">'+esc(t)+(c?' · 有条件':'')+'　<span class="mono">'+shortpos(point(i))+'</span></span></span><span class="gold mono">'+(num?'× '+num:'')+'</span></button>').join('')
}
const available=()=>area.points.map((p,i)=>i).filter(i=>layer===-2?layerSet.includes(point(i).l):layer<0||point(i).l===layer);
function list(){
 let ids=available(),counts={all:ids.length};
 ids.forEach(i=>{let k=point(i).k;counts[k]=(counts[k]||0)+1});
 filtered=ids.filter(i=>(category==='all'||point(i).k===category)&&(!hideDone||!done.has(key(i)))).sort((a,b)=>order(point(a))-order(point(b)));
 visible=filtered;
 if(tab==='quest'){visible=ids.filter(i=>isEvent(point(i)));quests();draw();return}
 let ks=Object.keys(cats).filter(k=>k==='all'||counts[k]||k!=='star'&&area.grp<12);if(counts.star||small())ks=ks.filter(k=>counts[k]);
 let filters=ks.map(k=>'<button style="--c:'+col(k)+'" class="filter '+(category===k?'active':'')+'" '+(!counts[k]?'disabled':'')+' onclick="filterBy(\''+k+'\')">'+icon(k,17)+name(k)+'<span class="count">'+(counts[k]||0)+'</span></button>').join('');
 let msg=filtered.length?'':'未找到符合条件的点位';
 $('panel').innerHTML=tabs()+'<div class="filters">'+filters+'</div><div class="sectiontitle">'+(category==='all'?'全部点位':name(category))+' <span class="mono">'+filtered.length+'</span><button onclick="hideDone=!hideDone;prevScroll=0;list()">'+icon(hideDone?'tick':'check',14)+(hideDone?'显示已探索':'隐藏已探索')+'</button></div><div class="scroll" id="rows">'+(msg?empty(msg):filtered.map(row).join(''))+'</div><div class="rightfoot">'+icon('info',13)+(layer===-2?'按攻略阶段筛选，可切回全部场景':layer<0&&area.layers.length>1?'合并了不同剧情阶段，可按场景筛选':'点位来自静态数据，实际状态随剧情变化')+'</div>';
 if(category==='loot'&&filtered.length){
  let head=$('panel').querySelector('.sectiontitle');
  head.innerHTML='<button style="margin:0;color:var(--gold)" onclick="expandLoot=!expandLoot;prevScroll=0;list()">'+icon('list',14)+(expandLoot?'按容器查看':'展开物品')+'</button><span>'+filtered.length+' 处</span>'+head.querySelector('button').outerHTML;
  if(expandLoot)$('rows').innerHTML=inventory(filtered)
 }
 $('rows').scrollTop=prevScroll;draw()
}
function eventsHTML(ev){return ev.map(([k,label,path,dist,id,from])=>'<div class="info"><em>'+esc(k)+'</em>　'+esc(label)+'<small>'+esc(from||'剧情节点')+' · '+(dist?'分支关联 '+dist+' 步':'直接引用')+'</small><div class="mono">'+esc(path.join(' / '))+'</div></div>').join('')}
function quests(){
 let q=area.quests,story=area.story.slice().sort((a,b)=>b[3].length-a[3].length);
 let html='<div class="tipmsg">仅点位随场景筛选。地图目标和剧情节点按整张地图列出，分支可能互斥。</div>';
 html+=sec('可定位的任务关联　'+visible.length)+visible.map(i=>{let p=point(i),e=p.events.find(qevent);return '<button class="scriptrow" onclick="selectPoint('+i+',true)"><strong>'+esc(e[1])+'</strong><small>'+esc(e[0])+' · '+esc(p.obj)+' · '+(e[3]?'分支关联':'直接引用')+'</small></button>'}).join('');
 html+=sec('地图目标　'+q.length)+q.map(([name,id,d])=>'<div class="scriptrow"><strong>'+esc(name)+'</strong><small>'+esc(d||id)+'</small></div>').join('');
 html+=sec('关联剧情节点　'+story.length)+story.map(([n,c,checks,ev])=>'<details class="scriptrow"><summary>'+esc(n)+(ev.length?' · '+ev.length+' 项关联':'')+'</summary><small>'+esc(c||'未列出激活条件')+'</small><small class="mono">'+esc(checks.join(' / '))+'</small>'+eventsHTML(ev)+'</details>').join('');
 if(!q.length&&!story.length&&!visible.length)html=empty('这张地图没有读到明确的任务关联。');
 $('panel').innerHTML=tabs()+'<div class="scroll" id="rows">'+html+'</div>';$('rows').scrollTop=prevScroll
}
function dhead(label,back){return mobilebar()+'<div class="dhead"><button class="tool" onclick="'+back+'">'+icon('back')+label+'</button></div>'}
function seeCluster(ids){
 prevScroll=$('rows')?.scrollTop||0;selected=null;cluster=ids;
 $('panel').innerHTML=dhead('返回索引','backList()')+'<div class="sectiontitle">附近点位　'+ids.length+'<button onclick="zoomAt(w/2,h/2,1.6)">放大地图</button></div><div class="scroll">'+ids.map(row).join('')+'</div>';draw();setURL()
}
function backList(){selected=cluster=null;list();setURL()}
function backPoint(){if(cluster){let p=prevScroll;seeCluster(cluster);prevScroll=p}else backList()}
function selectPoint(i,focus){
 if($('rows'))prevScroll=$('rows').scrollTop;
 selected=i;let p=point(i);if(!visible.includes(i))visible=available();if(focus){[cx,cz]=rtOrient(p.p[0],p.p[2]);zoom=Math.max(zoom,Math.min(8,Math.max(1.5,9/base)))}
 details();draw();setURL()
}
function mark(t){const a=t==='fav'?favs:done,k=key(selected);a.has(k)?a.delete(k):a.add(k);save();let y=$('detail').scrollTop;details();$('detail').scrollTop=y;draw()}
const tag=t=>'<span class="tag">'+esc(t)+'</span>';
function details(){
 const p=point(selected),k=key(selected),layerInfo=area.layers[p.l],fav=favs.has(k),ok=done.has(k);
 let html=rtMarkerInfo()+'<div class="row" style="color:'+col(p.k)+'">'+icon(p.k,20)+esc(p.sub)+'</div><h2>'+esc(p.n)+'</h2><div class="mono muted">X '+p.p[0]+'　Y '+p.p[1]+'　Z '+p.p[2]+'</div><div>'+(p.flags||[]).map(tag).join('')+'</div>';
 html+=xMapDetail(p);html+='<div class="row" style="margin-top:15px"><button class="action center '+(fav?'lit':'')+'" onclick="mark(\'fav\')">'+icon('bookmark',15,fav)+(fav?'已收藏':'收藏')+'</button><button class="action center '+(ok?'lit':'')+'" onclick="mark(\'done\')">'+icon('tick',16)+(ok?'已探索':'标为已探索')+'</button></div>';
 if(p.items?.length)html+='<h3>'+(p.k==='loot'?'容器物品':'附加战利品')+' · '+p.items.length+'</h3>'+p.items.map(([n,num,t,c,r,itemId])=>'<div class="info item" title="'+esc(r)+'"><span class="grow">'+xItem(itemId,0,n)+'</span><span class="muted" style="font-size:11px">'+esc(t)+'</span><span class="mono">× '+num+'</span>'+(c?'<small>条件 · '+esc(c)+'</small>':'')+'</div>').join('');
 if(p.k==='loot'&&!p.items)html+='<div class="info">未解析到固定清单，可能由脚本填充。</div>';
 if(p.dest)html+=p.dest.filter(id=>id!==area.id).map(id=>'<div class="info"><button class="link" onclick="go(\''+id+'\')">查看 '+esc(byId.get(id).n)+' →</button></div>').join('');
 if(p.peer!==undefined)html+='<div class="info"><button class="link" onclick="go(area.id,'+p.peer+')">定位到另一端 →</button></div>';
 if(p.when?.length)html+='<h3>点位条件</h3>'+p.when.map(x=>'<div class="info">'+esc(x)+'</div>').join('');
 if(p.facts)html+='<h3>机制详情</h3>'+p.facts.map(x=>'<div class="info">'+esc(x)+'</div>').join('');
 if(p.events)html+='<h3>任务与物品关联</h3><div class="muted" style="font-size:12px">分支可能互斥。步数是从此点位到目标动作经过的脚本引用次数。</div>'+eventsHTML(p.events);
 html+='<h3>所属场景</h3><div class="info">'+esc(layerInfo[0])+'<div class="mono">'+esc(layerInfo[1])+'</div>'+(layerInfo[3]||[]).map(([n,c])=>'<small>'+esc(n)+(c?'　'+esc(c):'')+'</small>').join('')+'</div>';
 html+='<details><summary>查看源数据</summary>'+[p.obj,p.blue,p.uid,layerInfo[2]+'.scenes',...(p.raw||[])].filter(Boolean).map(t=>'<div class="info mono">'+esc(t)+'</div>').join('')+'</details>';
 $('panel').innerHTML=dhead(cluster?'附近点位':tab==='quest'?'返回任务线索':'返回点位索引','backPoint()')+'<div id="detail" class="scroll detail">'+html+'</div>';
 if(typeof gwWalk==='function')gwWalk($('detail'),'t'+xMapNum.get(area.id))
}

let rtAngle=0,rtMode=0,rtSurfaceCache=new Map(),rtPhotos=new Map();
function rtOrient(x,z,deg=rtAngle){
 switch((deg%360+360)%360){case 90:return [z,-x];case 180:return [-x,-z];case 270:return [-z,x];default:return [x,z]}
}
function rtProject(x,z){let [a,b]=rtOrient(x,z);return [xp(a),zp(b)]}
function rtBounds(x,z,X,Z,deg=rtAngle){
 let a=rtOrient(x,z,deg),b=rtOrient(X,Z,deg);return [Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]
}
function rtCanvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rtSurface(a){
 if(!a.grid)return null;
 if(rtSurfaceCache.has(a.id))return rtSurfaceCache.get(a.id);
 const [W,H,x,z,d,rle]=a.grid,R=Math.min(6,Math.max(2,Math.floor(1220/Math.max(W,H)))),cell=new Uint8Array(W*H);
 let ix=0;for(let v of atob(rle)){let b=v.charCodeAt(0),next=ix+1+(b&31);cell.fill(b>>5,ix,next);ix=next}
 let wall=new Path2D(),ridge=new Path2D(),mask=rtCanvas(W*R,H*R),dst=rtCanvas(W*R,H*R),m=mask.getContext('2d'),g=dst.getContext('2d');
 let l=W,r=0,b=H,t=0;
 m.scale(R,R);m.fillStyle='rgb(73,255,124)';
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const k=j*W+i,c=cell[k];if(c<2)continue;
  l=Math.min(l,i);r=Math.max(r,i);b=Math.min(b,j);t=Math.max(t,j);
  let y=H-1-j;m.fillRect(i,y,1,1);
  function edge(v,X,Y,U,V){let f=v==null||v<2?wall:c>v+1?ridge:null;if(f){f.moveTo(X,Y);f.lineTo(U,V)}}
  edge(i?cell[k-1]:0,i,y,i,y+1);edge(i+1<W?cell[k+1]:0,i+1,y,i+1,y+1);
  edge(cell[k-W],i,y+1,i+1,y+1);edge(cell[k+W],i,y,i+1,y)
 }
 const cw=dst.width,ch=dst.height,tmp=rtCanvas(Math.ceil(cw/2),Math.ceil(ch/2)),u=tmp.getContext('2d');
 u.filter='blur('+Math.max(.65,.17*R)+'px)';u.drawImage(mask,0,0,tmp.width,tmp.height);
 g.globalAlpha=.18;g.filter='blur('+(.65*R+.25)+'px)';g.drawImage(tmp,0,0,cw,ch);
 g.filter='none';g.globalAlpha=.22;g.drawImage(tmp,0,0,cw,ch);g.globalAlpha=1;
 g.scale(R,R);g.lineJoin='round';g.lineCap='round';g.strokeStyle='rgba(72,245,139,.22)';g.lineWidth=.87;g.stroke(wall);
 g.strokeStyle='rgba(73,255,124,.596)';g.lineWidth=.36;g.stroke(wall);
 g.strokeStyle='rgba(4,30,21,.55)';g.lineWidth=.24;g.stroke(ridge);
 let surface={img:dst,left:x-d/2,top:z+(H-.5)*d,width:W*d,height:H*d,rect:[x+l*d,z+b*d,x+r*d,z+t*d]};
 if(rtSurfaceCache.size>=3)rtSurfaceCache.delete(rtSurfaceCache.keys().next().value);
 rtSurfaceCache.set(a.id,surface);return surface
}
function rtDescribe(a){
 return a.grid?(a.partial?'小地图重绘 · 局部':'小地图重绘'):'坐标示意图'
}
function rtUI(){
 const photo=rtPhotos.has(area.id),lbl=rtMode===2&&photo?'截图底图':rtMode===1&&area.grid?'高差网格':rtDescribe(area);
 $('summary').textContent=lbl+'　/　'+area.layers.length+' 个场景　/　'+area.points.length+' 个点位';
 $('rtBase').textContent=lbl+' ⇄';$('rtBase').disabled=!area.grid&&!photo;
 $('rtRotate').textContent='↻ '+rtAngle+'°';$('compass').style.transform='rotate('+rtAngle+'deg)';
 $('rtImg').textContent=photo?'管理截图':'导入截图'
}
function rtBegin(){
 rtAngle=area.rot||0;rtMode=rtPhotos.has(area.id)?2:0;rtUI()
}
$('rtRotate').onclick=()=>{rtAngle=(rtAngle+90)%360;rtUI();fit();if(selected!=null)selectPoint(selected,true)};
$('rtBase').onclick=()=>{do{rtMode=(rtMode+1)%3}while(rtMode===1&&!area.grid||rtMode===2&&!rtPhotos.has(area.id));rtUI();draw()};
function rtShowPhoto(g,a,project,angle,mult){
 let obj=rtPhotos.get(a.id);if(!obj)return;
 g.save();g.translate(...project(...obj.origin));g.rotate(angle*Math.PI/180+obj.rad);g.scale(mult*obj.ratio,mult*obj.ratio);g.translate(-obj.pt[0],-obj.pt[1]);g.drawImage(obj.img,0,0);g.restore()
}
function rtPreview(can,a,pins=[],align=false){
 let box=can.getBoundingClientRect(),W=box.width,H=box.height;if(!W||!H)return;
 let R=dpr();can.width=W*R;can.height=H*R;let g=can.getContext('2d');g.scale(R,R);
 let sf=rtSurface(a),angle=a.rot||0,[l,b,r,t]=sf?.rect||[Infinity,Infinity,-Infinity,-Infinity];
 let points=sf?(align?[]:pins.map(pin=>a.points[pin[1]])):a.points;
 for(const p of points){let [x,y,z]=p.p;l=Math.min(l,x);b=Math.min(b,z);r=Math.max(r,x);t=Math.max(t,z)}
 if(!isFinite(l)){l=b=-1;r=t=1}
 let [x,z,X,Z]=rtBounds(l,b,r,t,angle),unit=Math.min((W-46)/Math.max(1,X-x),(H-46)/Math.max(1,Z-z)),cx=(x+X)/2,cz=(z+Z)/2;
 function project(x,z){let [i,j]=rtOrient(x,z,angle);return [W/2+(i-cx)*unit,H/2-(j-cz)*unit]}
 g.strokeStyle='#96d3cc0e';g.beginPath();for(let i=.5;i<W;i+=22){g.moveTo(i,0);g.lineTo(i,H)}
 for(let j=.5;j<H;j+=22){g.moveTo(0,j);g.lineTo(W,j)}g.stroke();
 if(!align&&rtPhotos.has(a.id))rtShowPhoto(g,a,project,angle,unit);
 else if(sf){g.save();g.translate(...project(sf.left,sf.top));g.rotate(angle*Math.PI/180);g.drawImage(sf.img,0,0,sf.width*unit,sf.height*unit);g.restore()}
 else for(let p of points){
  let [i,j]=project(p.p[0],p.p[2]);g.beginPath();g.arc(i,j,p.k==='star'?3.2:2,0,7);g.fillStyle=col(p.k)+'b8';g.fill()
 }
 let dots=[];
 for(let [n,pin] of pins.entries()){
  let p=a.points[pin[1]],pos=project(p.p[0],p.p[2]),[i,j]=pos;
  for(let step=0;step<180&&dots.some(d=>Math.hypot(i-d[0],j-d[1])<22);step++){
   let ang=step*2.4,dis=13+Math.sqrt(step)*5;i=clamp(pos[0]+Math.cos(ang)*dis,12,W-12);j=clamp(pos[1]+Math.sin(ang)*dis,12,H-12)
  }
  dots.push([i,j]);g.strokeStyle='#ffe3a8';g.lineWidth=1;g.beginPath();g.moveTo(...pos);g.lineTo(i,j);g.stroke();g.fillStyle='#ffe3a8';g.fillRect(pos[0]-1,pos[1]-1,2,2)
 }
 for(let [n,[i,j]] of dots.entries()){
  g.beginPath();g.arc(i,j,9.6,0,7);g.strokeStyle='#0b1419';g.lineWidth=2.5;g.stroke();g.fillStyle='#edd19a';g.fill();g.fillStyle='#172320';g.font='bold 12px Consolas';g.textAlign='center';g.textBaseline='middle';g.fillText(String.fromCharCode(n+65),i,j+.5)
 }
 return {dots,invert:(i,j)=>rtOrient(cx+(i-W/2)/unit,cz-(j-H/2)/unit,-angle)}
}

const canvas=$('map'),ctx=canvas.getContext('2d'),dpr=()=>Math.min(devicePixelRatio||1,2);
let w=1,h=1,cx=0,cz=0,zoom=1,base=1,bounds,tiles,clusters=[],hover=null,drag=null,raf=0;
const images=Object.fromEntries(Object.entries(paths).map(([k,v])=>[k,new Path2D(v)]));
function prepGrid(){
 tiles=null;bounds=[Infinity,Infinity,-Infinity,-Infinity];
 if(area.grid){
  const [W,H,x,z,cell,str]=area.grid;let data=new Uint8Array(W*H),i=0;
  for(let r of atob(str)){let k=r.charCodeAt(0);data.fill(k>>5,i,i+(k&31)+1);i+=(k&31)+1}
  const cells=[],walls=new Path2D(),ridges=new Path2D(),blocked=new Path2D(),ends=new Path2D();
  for(let j=0;j<H;j++)for(let l=0;l<W;l++){
   let t=j*W+l,u=data[t];if(!u)continue;
   let a=l,b=H-1-j;
   if(u===1){blocked.rect(a,b,1,1);continue}
   extend(x+l*cell,z+j*cell);
   let val=(a*331+j*173+a*j*7)%9;cells.push([a,b,u,val]);
   function side(v,A,B,X,Y){if(v<2||v==null){walls.moveTo(A,B);walls.lineTo(X,Y);if(Y===B&&B===b+1){ends.moveTo(A,B);ends.lineTo(X,Y)}}else if(v<u-1){ridges.moveTo(A,B);ridges.lineTo(X,Y)}}
   side(l>0?data[t-1]:0,a,b,a,b+1);side(l<W-1?data[t+1]:0,a+1,b,a+1,b+1);side(data[t-W],a,b+1,a+1,b+1);side(data[t+W],a,b,a+1,b)
  }
  tiles={W,H,x,z,cell,cells,walls,ridges,blocked,ends};
 }
 if(!tiles||area.partial)area.points.forEach(p=>extend(p.p[0],p.p[2]));
 if(!isFinite(bounds[0]))bounds=[-20,-20,20,20]
}
function extend(x,z){bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],z);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],z)}
const small=()=>innerWidth<=720;
function fit(){
 let [x,z,X,Z]=bounds;
 if(layer>=0&&available().length){let pp=available().map(i=>point(i).p);x=Math.min(...pp.map(p=>p[0]));X=Math.max(...pp.map(p=>p[0]));z=Math.min(...pp.map(p=>p[2]));Z=Math.max(...pp.map(p=>p[2]))}
 [x,z,X,Z]=rtBounds(x,z,X,Z);
 const top=small()?82:142,bottom=small()?40:74;
 base=Math.max(.00001,Math.min((w-(small()?60:100))/Math.max(tiles?13:3,X-x),(h-top-bottom)/Math.max(tiles?13:3,Z-z)));
 zoom=1;cx=(x+X)/2;cz=(z+Z)/2+(top-bottom)*.5/base;hover=null;$('tip').hidden=true;draw()
}
const pix=()=>base*zoom,xp=x=>w/2+(x-cx)*pix(),zp=z=>h/2-(z-cz)*pix(),wx=x=>cx+(x-w/2)/pix(),wz=y=>cz-(y-h/2)/pix();
function resize(){
 if(!canvas.clientWidth||!canvas.clientHeight)return;
 const old=w;w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=Math.round(w*dpr());canvas.height=Math.round(h*dpr());
 if(!area)return;
 if(selected===null&&zoom===1||old===1)fit();else draw()
}
const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
function draw(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;paint()})}
function bg(){
 ctx.clearRect(0,0,w,h);let step=10**Math.floor(Math.log10(100/pix()));if(step*pix()<36)step*=5;else if(step*pix()<67)step*=2;
 let size=step*pix(),ox=xp(0)%size,oy=zp(0)%size;
 for(let q of [0,1]){
  let gap=size/(q?1:4);ctx.lineWidth=1;ctx.strokeStyle=q?'#6fabb61b':'#6fabb609';ctx.beginPath();
  for(let x=ox%gap;x<w;x+=gap){ctx.moveTo(Math.round(x)+.5,0);ctx.lineTo(Math.round(x)+.5,h)}
  for(let y=oy%gap;y<h;y+=gap){ctx.moveTo(0,Math.round(y)+.5);ctx.lineTo(w,Math.round(y)+.5)}
  ctx.stroke()
 }
 ctx.fillStyle='#83adbb44';
 for(let x=ox;x<w;x+=size)for(let y=oy;y<h;y+=size){ctx.fillRect(Math.floor(x)-2,Math.floor(y),5,1);ctx.fillRect(Math.floor(x),Math.floor(y)-2,1,5)}
 let rand=13;const num=()=>{rand=rand*16807%2147483647;return rand/2147483647};
 for(let i=0;i<w*h/1300;i++){ctx.fillStyle='rgba(176,212,214,'+num()*(tiles?.14:.48)+')';let d=num()*1.4;ctx.fillRect(num()*w,num()*h,d,d)}
 if(!tiles&&area.grp>=12){
  ctx.strokeStyle='#70bece24';ctx.setLineDash([5,6]);ctx.lineWidth=1;
  for(let i of visible){let p=point(i).p,r=Math.hypot(p[0],p[2])*pix();if(r>5&&r<3000&&area.grp===12){ctx.beginPath();ctx.arc(xp(0),zp(0),r,0,Math.PI*2);ctx.stroke()}}
  ctx.setLineDash([])
 }
 $('scale').style.width=size+'px';$('scaleText').textContent=+step.toPrecision(4)+' u';$('percent').textContent=Math.round(zoom*100)+'%';
}
function terrain(){
 if(rtMode===2&&rtPhotos.has(area.id)){rtShowPhoto(ctx,area,rtProject,rtAngle,pix());return}
 if(!tiles)return;
 const {W,H,x,z,cell,cells,walls,ridges,blocked,ends}=tiles;
 let s=pix()*cell;
 ctx.save();ctx.translate(...rtProject(x-cell/2,z+(H-.5)*cell));ctx.rotate(rtAngle*Math.PI/180);ctx.scale(s,s);
 if(rtMode===0){ctx.drawImage(rtSurface(area).img,0,0,W,H);ctx.restore();return}
 ctx.fillStyle='#20353e';ctx.fill(blocked);ctx.strokeStyle='#354d55';ctx.lineWidth=.35/s;ctx.stroke(blocked);
 ctx.lineJoin='round';ctx.strokeStyle='#061016aa';ctx.lineWidth=6/s;ctx.stroke(walls);
 ctx.translate(0,2.5/s);ctx.strokeStyle='#366067';ctx.lineWidth=3/s;ctx.stroke(ends);ctx.translate(0,-2.5/s);
 let colors=['','','#244c54','#2a575e','#2f6066','#37676b','#3c7173','#467c7b'];
 for(let [a,b,u,v] of cells){
  ctx.fillStyle=colors[u];ctx.fillRect(a,b,1+.26/s,1+.26/s);
  if(s>2&&v>5){ctx.fillStyle='#bbfff70a';ctx.fillRect(a,b,1,1)}
 }
 if(s>3){
  ctx.beginPath();
  for(let [a,b] of cells){ctx.moveTo(a,b);ctx.lineTo(a+1,b);ctx.lineTo(a+1,b+1)}
  ctx.strokeStyle=s>12?'#b5e1dd35':'#adf2ee20';ctx.lineWidth=.56/s;ctx.stroke()
 }
 ctx.strokeStyle='#86c4c590';ctx.lineWidth=1.05/s;ctx.stroke(ridges);ctx.lineJoin='miter';ctx.lineWidth=1.1/s;ctx.strokeStyle='#84c6c7';ctx.stroke(walls);ctx.restore()
}
function linksOnMap(){
 if(tab!=='points'||!['exit','all'].includes(category))return;
 const seen=new Set();
 for(let i of visible){
  const p=point(i);if(p.peer===undefined)continue;
  const dest=point(p.peer);
  const ky=[p.l,dest.l].sort().join('-');
  if(p.l===dest.l&&i!==selected&&i!==hover)continue;
  if(seen.has(ky)&&i!==selected&&i!==hover)continue;
  seen.add(ky);
  let [a,b]=rtProject(p.p[0],p.p[2]),[x,y]=rtProject(dest.p[0],dest.p[2]);
  if(Math.hypot(a-x,b-y)<48)continue;
  let midX=(a+x)/2,midY=(b+y)/2,focus=i===selected||i===hover;
  ctx.save();ctx.beginPath();ctx.moveTo(a,b);
  if(tiles&&Math.abs(a-x)>80&&Math.abs(b-y)>80){
   midX=Math.min(a,x)+.23*Math.abs(a-x);midY=Math.max(b,y)-.23*Math.abs(b-y);
   ctx.quadraticCurveTo(2*midX-.5*(a+x),2*midY-.5*(b+y),x,y)
  }else ctx.lineTo(x,y);
  ctx.setLineDash([5,6]);ctx.strokeStyle=focus?'#b8fbff':'#79c7d395';ctx.lineWidth=focus?1.6:1;ctx.stroke();ctx.setLineDash([]);
  if(Math.hypot(a-x,b-y)>260&&midX>60&&midY>115&&midY<h-55){
   let text=area.id==='StarPort'?'燃料室通道':'区域切换';
   ctx.font='12px Microsoft YaHei';ctx.fillStyle='#0f222a';ctx.strokeStyle='#41616a';ctx.beginPath();ctx.roundRect(midX-43,midY-12,86,24,3);ctx.fill();ctx.stroke();ctx.fillStyle='#a0c9cb';ctx.textAlign='center';ctx.fillText(text,midX,midY+4)
  }
  ctx.restore()
 }
}
function drawZone(p){
 if(!p?.poly)return;
 ctx.save();ctx.fillStyle='#cea3ff26';ctx.strokeStyle='#deb9ff';ctx.lineWidth=1.4;ctx.setLineDash([5,4]);
 for(let poly of p.poly){ctx.beginPath();poly.forEach(([x,z],i)=>i?ctx.lineTo(...rtProject(x,z)):ctx.moveTo(...rtProject(x,z)));ctx.closePath();ctx.fill();ctx.stroke()}
 ctx.restore()
}
function clusterize(){
 const out=[],prior={loot:1,zone:3,enemy:4,trap:5,star:0,exit:6,check:7,npc:9};
 const rank=i=>i===selected?-10:favs.has(key(i))?-4:prior[point(i).k]+(isEvent(point(i))?-1.6:0);
 let compact=category==='all'&&tab!=='quest'&&visible.length>30;
 let seq=visible.slice().sort((a,b)=>rank(a)-rank(b));
 for(let i of seq){
  let p=point(i),[x,y]=rtProject(p.p[0],p.p[2]);
  if(x<-22||x>w+22||y<-22||y>h+22)continue;
  let r=compact&&['npc','check','exit'].includes(p.k)&&!isEvent(p)&&!favs.has(key(i))&&i!==selected?(zoom<2.2?(p.k==='npc'?3.4:5):8):p.k==='enemy'&&zoom<1.4?9:11.5;
  if(small())r*=.9;
  if(i===selected)r=14;
  let target=null,dist=Infinity;
  for(let a of out){
   let dd=(a.x-x)**2+(a.y-y)**2;let minsep=(a.r+r+3);
   if(a.k===p.k&&p.k==='enemy'&&zoom<2)minsep+=10;
   if(dd<minsep*minsep&&dd<dist){dist=dd;target=a}
  }
  if(target){target.ids.push(i);continue}
  out.push({x,y,r,k:p.k,ids:[i]})
 }
 return out
}
function drawPin(q){
 let {x,y,r,k,ids}=q,i=ids[0],p=point(i),c=col(k),sel=i===selected,hot=i===hover,small=r<7;
 ctx.save();ctx.translate(x,y);
 if(ids.every(t=>done.has(key(t)))&&!sel&&!hot)ctx.globalAlpha=.42;
 if(hot)r+=2;
 if(sel||hot||favs.has(key(i))){
  ctx.beginPath();ctx.arc(0,0,r+5,0,7);ctx.strokeStyle=sel?'#fff3c6':c;ctx.lineWidth=1.7;ctx.stroke();
  if(sel){ctx.beginPath();ctx.arc(0,0,r+10,0,7);ctx.strokeStyle='#fff0bf7a';ctx.setLineDash([3,5]);ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([])}
 }
 ctx.beginPath();
 if(k==='zone'){let a=r*1.12;ctx.moveTo(0,-a);ctx.lineTo(a,0);ctx.lineTo(0,a);ctx.lineTo(-a,0);ctx.closePath()}
 else if(k==='loot'){ctx.roundRect(-r*.94,-r*.9,r*1.88,r*1.8,4)}
 else ctx.arc(0,0,r,0,7);
 ctx.fillStyle=small?c:({loot:'#332818',enemy:'#35191c',zone:'#271d39',npc:'#142734',trap:'#382418'}[k]||'#0d222b');ctx.shadowColor='#010408cc';ctx.shadowBlur=4;ctx.shadowOffsetY=1;ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.lineWidth=small?1.4:1.5;ctx.strokeStyle=small?'#0a1921':c;ctx.stroke();
 if(!small){
  ctx.strokeStyle=c;ctx.lineWidth=2.1;ctx.lineCap='round';ctx.lineJoin='round';
  if(k==='zone'){ctx.beginPath();ctx.moveTo(0,-r*.47);ctx.lineTo(0,r*.1);ctx.stroke();ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,r*.42,1.25,0,7);ctx.fill()}
  else{ctx.save();ctx.scale(r/16,r/16);ctx.translate(-12,-12);ctx.stroke(images[k]);ctx.restore()}
 }
 if(ids.length>1&&(!small||ids.length>3)){
  let count=ids.length;ctx.font='bold 10px Consolas,monospace';let tw=ctx.measureText(count).width+5;
  ctx.beginPath();ctx.roundRect(r*.8-tw/2,-r-5,tw,12,4);ctx.fillStyle=c;ctx.fill();ctx.fillStyle='#0b1619';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(count,r*.8,-r+1.5);
 }
 ctx.restore()
}
function paint(){
 if(!area||!w||!h||document.body.classList.contains('reading'))return;
 ctx.setTransform(dpr(),0,0,dpr(),0,0);bg();terrain();linksOnMap();
 clusters=clusterize();
 if(hover!==null)drawZone(point(hover));if(selected!==null)drawZone(point(selected));
 for(let j=clusters.length-1;j>=0;j--)drawPin(clusters[j]);
 if(selected!==null)coords(...rtProject(point(selected).p[0],point(selected).p[2]));
 else if(hover==null)coords(w/2,h/2)
}
function coords(x,y){let [u,v]=rtOrient(wx(x),wz(y),-rtAngle);$('xy').textContent='X '+u.toFixed(1)+'　Z '+v.toFixed(1)}
function zoomAt(x,y,mul){
 const a=wx(x),b=wz(y);zoom=clamp(zoom*mul,.25,32);cx=a-(x-w/2)/pix();cz=b+(y-h/2)/pix();clearTip();draw()
}
$('zin').onclick=()=>zoomAt(w/2,h/2,1.4);$('zout').onclick=()=>zoomAt(w/2,h/2,1/1.4);$('fit').onclick=fit;
canvas.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.offsetX,e.offsetY,Math.exp(clamp(-e.deltaY*.0017,-.7,.7)))},{passive:false});
function hit(x,y){
 let best=null,d=Infinity;
 for(let v of clusters){let t=Math.hypot(x-v.x,y-v.y);if(t<=Math.max(9,v.r+4)&&t<d){d=t;best=v}}
 return best
}
function clearTip(){hover=null;$('tip').hidden=true}
canvas.onpointerleave=()=>{clearTip();draw()};
let pointers=new Map(),pinch=0;
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.offsetX,e.offsetY]);clearTip();
 drag={x:e.offsetX,y:e.offsetY,cx,cz,moved:false};canvas.style.cursor='grabbing';
 if(pointers.size===2){let [a,b]=pointers.values();pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);drag.moved=true}
};
canvas.onpointermove=e=>{
 let x=e.offsetX,y=e.offsetY;
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,[x,y]);
 if(pointers.size===2){let [a,b]=pointers.values();let m=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&m)zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,m/pinch);pinch=m;return}
 coords(x,y);
 if(drag){if(Math.hypot(x-drag.x,y-drag.y)>3)drag.moved=true;if(drag.moved){cx=drag.cx-(x-drag.x)/pix();cz=drag.cz+(y-drag.y)/pix();draw()}return}
 let a=hit(x,y);canvas.style.cursor=a?'pointer':'grab';
 if(a){
  let i=a.ids[0],p=point(i);hover=i;let tip=$('tip');tip.hidden=false;
  tip.innerHTML='<b style="color:'+col(p.k)+'">'+esc(p.n)+'</b>'+(a.ids.length>1?'<br>附近共 '+a.ids.length+' 个点位':'')+'<div class="mono">'+shortpos(p)+'</div>';
  tip.style.left=clamp(x+17,4,w-tip.offsetWidth-5)+'px';tip.style.top=clamp(y-tip.offsetHeight-12,3,h-tip.offsetHeight-4)+'px'
 }else clearTip();draw()
};
canvas.onpointerup=e=>{
 pointers.delete(e.pointerId);
 if(!drag)return;
 if(!drag.moved){let a=hit(e.offsetX,e.offsetY);if(a){if(a.ids.length===1){cluster=null;selectPoint(a.ids[0],false)}else seeCluster(a.ids)}else if(selected!==null||cluster)backList()}
 drag=null;canvas.style.cursor='grab';clearTip();draw()
};
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null};
canvas.onkeydown=e=>{if(['+','='].includes(e.key))$('zin').click();if(e.key==='-')$('zout').click();if(e.key==='0')fit();if(e.key.startsWith('Arrow')){e.preventDefault();cx+=({ArrowLeft:-1,ArrowRight:1}[e.key]||0)*35/pix();cz+=({ArrowUp:1,ArrowDown:-1}[e.key]||0)*35/pix();draw()}};

let searchIndex=[],si=-1,matched=[];
const normal=t=>String(t).toLowerCase().replace(/[\s·_（）()【】\-]/g,'');
for(let a of maps){
 function entry(i,k,n,x='',j=null){
  searchIndex.push({id:a.id,i,k,n,x,txt:normal([n,a.n,a.id,x].join(' ')),short:normal(n),j})
 }
 entry(null,'map',a.n,groups[a.grp]+' · '+a.id);
 for(let [i,p] of a.points.entries()){
  entry(i,p.k,p.n,[p.obj,p.blue,p.sub,...(p.items||[]).map(r=>r[0]+' '+r[4]),...(p.events||[]).map(r=>r[1]+' '+r[4]),...(p.flags||[])].join(' '));
 }
 a.quests.forEach(([n,b,d],j)=>entry(null,'quest',n,b+' '+d,j))
}
function resultrow(r,idx){
 let a=byId.get(r.id),p=r.i===null?null:a.points[r.i];
 let label=r.n,second=p?a.n+' · '+name(r.k)+' · '+shortpos(p):r.k==='map'?r.x:a.n+' · 地图目标';
 const tokens=normal($('search').value);
 if(p&&tokens&&!normal(label).includes(tokens)){
  let more=p.items?.find(o=>normal(o[0]+o[4]).includes(tokens))||null;
  if(more)label=more[0]+' × '+more[1];else label=p.events?.find(o=>normal(o[1]).includes(tokens))?.[1]||label
 }
 return '<button class="result" onclick="pick('+idx+')">'+(p?ic(r.k):'<span class="gold">'+icon(r.k,20)+'</span>')+'<span class="grow"><span class="primary ellipsis">'+esc(label)+'</span><span class="secondary ellipsis">'+esc(second)+'</span></span>'+icon('arrow',14)+'</button>'
}
function doSearch(){
 let s=$('search').value.trim();si=-1;let win=$('results');win.hidden=!s;if(!s)return;
 let q=normal(s),parts=s.split(/\s+/).map(normal);
 let hits=searchIndex.filter(o=>parts.every(p=>o.txt.includes(p)));
 let score=o=>(o.short===q?-70:o.short.includes(q)?-35:0)+(o.k==='map'?-18:o.k==='quest'?-6:0);
 hits.sort((a,b)=>score(a)-score(b));
 matched=hits;searchPage(60)
}
function searchPage(n){let win=$('results'),t=win.scrollTop;win.innerHTML=matched.length?sec('全图搜索　·　'+matched.length+' 条结果')+matched.slice(0,n).map(resultrow).join('')+(matched.length>n?'<button class="result center gold" onclick="searchPage('+(n+100)+')">显示更多结果</button>':''):empty('没有匹配的记录，试试较短的中文名或英文内部名。');win.scrollTop=n>60?t:0}
function pick(i){let r=matched[i];$('search').blur();go(r.id,r.i);if(r.k==='quest'){changeTab('quest');let e=$('rows').querySelectorAll('div.scriptrow')[r.j];if(e){e.style.background='#413722';e.scrollIntoView({block:'center'})}}}
$('search').oninput=doSearch;$('search').onfocus=doSearch;$('search').onkeydown=e=>{
 if(e.isComposing||$('results').hidden)return;
 if(e.key==='Enter'&&matched.length){pick(Math.max(0,si));return}
 if(!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();let arr=$('results').querySelectorAll('.result');if(!arr.length)return;if(arr[si])arr[si].classList.remove('hi');si=clamp(si+(e.key==='ArrowDown'?1:-1),0,Math.min(arr.length,matched.length)-1);arr[si].classList.add('hi');arr[si].scrollIntoView({block:'nearest'})
};
function modal(show){$('dialog').hidden=!show}
$('stars').onclick=()=>{
 $('search').value='';matched=[...favs].map(k=>{let [id,t]=k.split('~'),i=+t,p=byId.get(id)?.points[i];return p?{id,i,k:p.k,n:p.n}:null}).filter(Boolean);
 $('modalcontent').innerHTML='<h2>我的收藏</h2><p>保存在当前浏览器中，点击可返回地图点位。</p>'+(matched.map(resultrow).join('')||empty('还没有收藏。在点位详情中点击“收藏”即可。'));modal(true)
};
$('about').onclick=()=>{
 $('modalcontent').innerHTML='<h2>地图数据说明</h2><p>《战锤 40,000：行商浪人》　v'+db.ver+'<br>包含主线与扩展内容剧透。收藏和构筑保存在当前浏览器中。</p>'+
 '<h3>收录范围</h3><p>依据本机官方模组模板、游戏索引、简中词条与 '+db.scenes+' 个场景文件整理。295 张主地图含 169 张地面及剧情地图、63 张太空战地图、61 个星系和 2 张星区图。子区域并入主地图，不含无对应场景的测试或草稿蓝图。两个同名补充场景按文件名归类。部分中文名和同名地图后缀按内部名补译。</p>'+
 '<h3>地图怎么读</h3><p>225 张地图依据游戏寻路数据、小地图方向及配色重绘，13 张为局部覆盖。游戏会动态生成小地图，绿色区域是可通行范围，未还原运行时迷雾与动态状态。底部可以切换高差网格、旋转，或导入自己的游戏截图，以两处地标对齐。其余 70 张采用坐标示意，包括 4 张点位与网格不匹配的地图。罗盘标出 +Z 方向，比例尺 u 表示场景坐标单位。图上数字为附近聚合点数量，颜色代表优先展示的类别。点击可展开全部点位，缩放可拆分。虚线连接同地图内可匹配的跨区出入口，仅示意跳转关系。选中触发区可查看有记录的边界。</p>'+
 '<h3>场景与触发条件</h3><p>默认合并多个剧情阶段，重复出现或互斥的单位可能共存于图上。可用右上角场景选择器切换。敌对关系按阵营与可追踪的阵营切换脚本判断。生命值与 DC 为配置值。1,260 个拾取点中有 1,180 个解析出物品，另有 80 个保留坐标并标注内容待定。容器可能受检定、任务或运行时脚本影响，未读出内容不代表为空。</p>'+
 '<p>“任务线索”区分任务目标标注的地图与脚本关联的点位。脚本按直接动作、对话、过场及部分剧情节点追踪，最多 48 跳。不模拟分支选择、存档状态或随机生成，不能保证所有条件和奖励均会触发。</p>'+
 '<h3>快捷操作</h3><p>按 / 搜索中文名或内部名，用空格组合关键词。按 Esc 返回。点击地图后可用方向键、+、− 和 0 移动、缩放与复位。收藏和探索进度仅保存在当前浏览器，不会改动游戏文件或存档。</p>';
 modal(true)
};
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('.searchbox'))$('results').hidden=true;
 if(!e.target.closest('.stage'))$('layers').hidden=true;
 if(e.target===$('dialog'))modal(false);
 if(!e.target.closest('.left')&&!e.target.closest('#menub'))drawer(false)
});
document.addEventListener('keydown',e=>{
 if(e.isComposing||document.body.classList.contains('reading')||!$('rtOverlay').hidden)return;
 if(e.key==='/'&&document.activeElement!==$('search')&&$('dialog').hidden){e.preventDefault();$('search').focus()}
 if(e.key==='Escape'){
  if(!$('dialog').hidden)modal(false);
  else if(!$('results').hidden||document.activeElement===$('search')){$('results').hidden=true;$('search').blur()}
  else if(!$('layers').hidden)$('layers').hidden=true;
  else if($('left').classList.contains('reveal'))drawer(false);
  else if(selected!==null)backPoint();else if(cluster)backList()
 }
});




const exportBtn=document.createElement('button');
exportBtn.title='导出地图数据';exportBtn.className='tool';exportBtn.id='export';exportBtn.innerHTML=icon('download')+'<span class="txt">导出</span>';
$('about').before(exportBtn);
exportBtn.onclick=()=>{
 $('modalcontent').innerHTML='<h2>导出地图数据</h2><p>CSV 文件适合在表格软件中查阅。每条记录表示一个场景点位，坐标按 X、Y、Z 排列。导出包含互斥场景，请按场景名区分。</p><button class="result gold" onclick="csv(false)">'+icon('download')+'当前地图 · '+esc(area.n)+'（'+area.points.length+' 个点位）</button><button class="result gold" onclick="csv(true)">'+icon('download')+'全部地图 · 295 张地图</button><button class="result gold" onclick="jsonExport()">'+icon('download')+'完整 JSON 数据</button><p>JSON 另含任务目标、剧情节点、触发区域边界和压缩寻路网格，便于后续分析。</p>';modal(true)
};
function download(blob,n){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);modal(false)
}
function jsonExport(){download(new Blob([JSON.stringify(db)],{type:'application/json'}),'RogueTrader-'+db.ver+'.json')}
function csv(all){
 const csvCell=v=>{
  let r=String(v??'').replaceAll('"','""');
  if(typeof v!=='number'&&/^\s*[=+@\-]/.test(r))r="'"+r;
  return '"'+r+'"'
 };
 let rows=[['章节','地图','地图内部名','场景类型','场景名','类别','名称','类型','X','Y','Z','物品及数量','标记','条件','机制','脚本关联及跳数','场景对象','蓝图','场景对象ID','引用','版本'].map(csvCell).join(',')];
 for(let a of all?maps:[area])for(let p of a.points){
  let l=a.layers[p.l];
  rows.push([groups[a.grp],a.n,a.id,l[0],l[2],name(p.k),p.n,p.sub,...p.p,(p.items||[]).map(([n,c,t,cond])=>n+' × '+c+(cond?'（'+cond+'）':'')).join(' | '),p.flags?.join(' | '),p.when?.join(' | '),p.facts?.join(' | '),(p.events||[]).map(([action,n,path,steps])=>action+' '+n+' ['+steps+'] '+path.join('/')).join(' | '),p.obj,p.blue,p.uid,p.raw?.join(' | '),db.ver].map(csvCell).join(','))
 }
 download(new Blob(['\uFEFF',rows.join('\r\n')],{type:'text/csv;charset=utf-8'}),'RogueTrader-'+(all?'All':area.id)+'-'+db.ver+'.csv')
}

let rtUploaded=null,rtClick=[[],[]],rtConv=[],rtUploadSerial=0;
function rtPaintPair(){
 let p=$('rtPhoto'),src=$('rtWorld'),g=p.getContext('2d'),W=p.clientWidth,H=p.clientHeight;if(!W||!H)return;
 rtConv[0]=rtPreview(src,area,[],true).invert;
 p.width=W*dpr();p.height=H*dpr();g.scale(dpr(),dpr());
 if(rtUploaded){
  let m=Math.min(W/rtUploaded.width,H/rtUploaded.height),w=rtUploaded.width*m,h=rtUploaded.height*m,x=(W-w)/2,y=(H-h)/2;
  g.drawImage(rtUploaded,x,y,w,h);
  rtConv[1]=(i,j)=>i<x||i>x+w||j<y||j>y+h?null:[(i-x)/m,(j-y)/m]
 }else{g.fillStyle='#85989e';g.textAlign='center';g.font='14px Microsoft YaHei';g.fillText('请选择 PNG、JPG 或 WebP 截图',W/2,H/2)}
 for(let j=0;j<2;j++){
  let c=[src,p][j].getContext('2d');for(let [i,[x,y]] of rtClick[j].entries()){
   c.strokeStyle='#090f16';c.lineWidth=2;c.fillStyle='#f8db99';c.beginPath();c.arc(x,y,7,0,7);c.fill();c.stroke();
   c.fillStyle='#102030';c.textAlign='center';c.textBaseline='middle';c.font='bold 11px Consolas';c.fillText(i+1,x,y)
  }
 }
 $('rtConfirm').disabled=rtClick.some(v=>v.length!==2);
 $('rtMsg').textContent=$('rtConfirm').disabled?'已标记　场景 '+rtClick[0].length+'/2　·　截图 '+rtClick[1].length+'/2':'两组地标已选好。应用后请核实其他点位是否重合。'
}
function rtClearPair(){rtClick=[[],[]];rtPaintPair()}
function rtClosePair(){rtUploadSerial++;$('rtOverlay').hidden=true;rtUploaded=null;$('rtUpload').value='';for(let id of ['rtPhoto','rtWorld'])$(id).width=0}
$('rtQuit').onclick=rtClosePair;
$('rtImg').onclick=()=>{
 $('rtOverlay').hidden=false;$('rtRemove').hidden=!rtPhotos.has(area.id);rtUploaded=rtPhotos.get(area.id)?.img||null;rtClearPair()
};
$('rtAgain').onclick=rtClearPair;
$('rtUpload').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;
 let n=++rtUploadSerial;
 try{
  if(!['image/png','image/jpeg','image/webp'].includes(f.type))throw new Error();
  let im=await createImageBitmap(f);if(n!==rtUploadSerial){im.close();return}
  rtUploaded=im;rtClick[1]=[];rtPaintPair()
 }catch{$('rtMsg').textContent='无法读取，请改用普通的 PNG 或 JPG 图片。'}
};
for(let [j,id] of ['rtWorld','rtPhoto'].entries())$(id).onclick=e=>{
 if(j===1&&!rtUploaded||!rtConv[j])return;
 let a=rtClick[j],x=e.offsetX,y=e.offsetY;if(!rtConv[j](x,y))return;
 if(a.length===2)a.length=0;
 if(a.length&&Math.hypot(x-a[0][0],y-a[0][1])<20){$('rtMsg').textContent='两处地标太近，请选更远的第二处。';return}
 a.push([x,y]);rtPaintPair()
};
$('rtRemove').onclick=()=>{rtPhotos.delete(area.id);rtMode=0;rtClosePair();rtUI();draw()};
$('rtConfirm').onclick=()=>{
 const [[a,b],[c,d]]=rtClick.map((v,i)=>v.map(p=>rtConv[i](...p)));
 let x=b[0]-a[0],y=a[1]-b[1],u=d[0]-c[0],v=d[1]-c[1];
 rtPhotos.set(area.id,{img:rtUploaded,origin:a,pt:c,ratio:Math.hypot(x,y)/Math.hypot(u,v),rad:Math.atan2(y,x)-Math.atan2(v,u)});
 rtMode=2;rtClosePair();rtUI();draw()
};
window.addEventListener('resize',()=>{if(!$('rtOverlay').hidden)rtClearPair()});

const rtBook=window.RT_PAYLOAD.book,rtCh=rtBook.ch,rtPg=rtBook.pg,rtQ=rtBook.q;
const rtFmt=i=>String(i).padStart(2,'0'),rtGet=(k,def)=>{try{return JSON.parse(localStorage.getItem('rt-book-1-'+k))??def}catch{return def}},rtPut=(k,v)=>{try{localStorage.setItem('rt-book-1-'+k,JSON.stringify(v))}catch{}};
function rtMarkerInfo(){
 if(rtIdx<0||!area||selected===null)return '';
 let pins=rPins(area),j=pins.findIndex(s=>s[1]===selected);
 if(j<0)return '';
 return '<div class="rtMark"><span>'+String.fromCharCode(65+j)+'</span>'+esc(pins[j][2])+'</div>'
}
let rtIdx=-1,rtMapId='',rtTreeOpen=0,rtPosition=0,rtRead=new Set(rtGet('read',[])),rtPrevStage=rtGet('stage',0),rtSavedPos={};
const rtSearchIndex=rtPg.map(p=>[rtCh[p.c].k,rtCh[p.c].t,p.t,p.tag,...p.lines.flat(),...(p.qs||[]),...(p.pz||[]),...p.steps.flatMap(s=>[s.t,s.k,s.a,s.r,s.travel,s.phase]),...p.m.flatMap(id=>[id,byId.get(id).n]),...p.q.flatMap(q=>[rtQ[q].t,rtQ[q].en,...rtQ[q].o.map(o=>o[0])]),...p.pins.map(m=>m[2])].join(' ').toLowerCase());
function rtExternal(k){
 const [label,url]=rtBook.ref[k];
 return '<a rel="noopener noreferrer" target="_blank" href="'+esc(url)+'">'+(url.includes('neoseeker')&&k!=='neo'?'Neoseeker · ':'')+esc(label)+' ↗</a>'
}
function rtGoButton(i,extra=''){
 let p=rtPg[i];return '<button class="rtGo '+extra+'" onclick="rtGoto('+i+')"><span>'+rtCh[p.c].k+'</span>'+esc(p.t)+icon('arrow',14)+'</button>'
}
function rtVersion(){
 $('modalcontent').innerHTML='<h2>攻略与游戏版本</h2><p>核对日期　2026 年 12 月 26 日 · Windows / Steam</p>'+
 '<div class="rtOK">本机 Steam Build 27628873 与核对时的公开分支一致。</div>'+
 '<p>本机 Version.info 为 1.7.2.2549，appmanifest_2186680.acf 中已安装与目标版本均为 27628873。12 月 23 日的更新公告标题为 1.7.2.2533。两处编号不同，原因未确认。判断是否更新以同平台的 Build ID 为准。</p>'+
 '<div class="rtSources">'+['steamdb','news','patch23'].map(rtExternal).join('')+'</div>'+
 '<h3>Neoseeker 能用到哪一步</h3><p>可用来对照本篇路线和前三部扩展。本次核对了能访问的分篇、检索摘要、合集视频画面与内嵌字幕。未取得完整讲解音轨，也没有逐张核对全站配图。此处按场景重写，对话后果另从本机配置提取。目录中的版本标签只适用于相应条目。</p><div class="rtSources">'+rtExternal('neo')+'</div>'+
 [['本篇 · 序章至第五章','可对照任务先后、地点、招募与主要分歧。检定难度、商人库存、战利品和结局要看当前版本与存档。',0,'n0'],
 ['DLC 1 · 虚空之影','有舰内主线与绮贝菈相关条目。第一章起留意舰内通讯，后续事件分批出现。',34,'d1'],
 ['DLC 2 · 帝国法典','有索罗蒙招募、调查及后续任务。第二章在落脚港留意法务官，第四章回收后续。',39,'d2'],
 ['DLC 3 · 无限藏馆','可见展区与《失窃的权柄》等分篇。第二章起步，第四章跨门前复查，第五章仍有内容。',43,'d32'],
 ['DLC 4 · 亡者行军','在所见目录中仅确认斯特拉的 1.7 配装页，未找到完整流程。本书另用本机任务、机关条件、官方更新和补充攻略整理了 11 节。',50,'rel']].map(([t,d,i,k])=>'<div class="rtCheck"><button onclick="rtGoto('+i+')" class="row">'+t+icon('arrow',14)+'</button><p>'+d+'</p>'+rtExternal(k)+'</div>').join('')+
 '<h3>哪些地方需要用本机数据复核</h3><p>欧拉克五号实验室的旧讨论提到多瓶解毒剂。本机配方和物品说明指向两种有永久副作用的药剂。第三章早期有些旧版能操作完整背包，1.7.2 已修正。建议按临时装备规划这段战斗。</p><div class="rtSources">'+rtExternal('n1')+rtExternal('p172')+'</div><p>1.7.1.2 修复了斯特拉相关计数。1.7.1.5 为最后的对峙增加自由主义和异端主义选择，旧版结局列表可能缺项。1.7.2 调整了仪式回应和卢修斯战斗，修复了离开后仍能返回远征区的问题。12 月 23 日公告还提到玛拉斋的异端恋爱后日谈。</p>'+
 '<div class="rtSources">'+['hot','fix15','p172','patch23'].map(rtExternal).join('')+'</div>'+
 '<h3>如何核对一条路线</h3><p>看每步的「对白与后果」可分辨回答直接写入的状态、后继对白改动及其他脚本检查。相关事件只是候选，可能互斥。点敌人查看基础属性、技能、抗性、战利品和各场战斗。点「解谜手册」按地点查机关，展开答案可见操作步骤和奖励。点物品看用途和商人，点「场景拾取」查容器、数量与附加战利品，坐标可跳至地图。× 后的敌人数是配置点位数，包含条件敌对、增援和不同阶段。固定战利品仍受存档、检定和剧情状态影响。</p><h3>本书范围</h3><p>共 '+rtPg.length+' 节，以本机简中任务、场景与脚本为线索，配合分篇攻略整理。分支目标可能互斥，章节顺序是建议走法。没有逐一实机通关验证所有存档组合，未编为完整路线的支线另列日志索引。构筑页含 17 名同伴和 3 条主角路线。地图配置中的扩展内容不代表当前存档已开启。</p>'+
 '<p>有寻路数据的区域依据游戏小地图方向、颜色与可通行区重绘。实际画面由运行时渲染，迷雾、层高、动态障碍和标记可能有差异。可在大图中导入实机截图对齐。未取得可靠网格的区域保留坐标示意。进度只保存在当前浏览器。</p>';
 modal(true);$('modalcontent').parentElement.scrollTop=0
}
function rtNav(v){$('rtMain').classList.toggle('rtNavOpen',v)}
function rtProgress(){
 $('rtCount').textContent=rtRead.size+' / '+rtPg.length;
 $('rtBar').firstElementChild.style.width=(100*rtRead.size/rtPg.length)+'%';
 if($('rtDone')){$('rtDone').innerHTML=icon(rtRead.has(rtIdx)?'tick':'done',16)+(rtRead.has(rtIdx)?'已读完':'标为已读');$('rtDone').classList.toggle('ok',rtRead.has(rtIdx))}
}
function rtToggle(){if(rtRead.has(rtIdx))rtRead.delete(rtIdx);else rtRead.add(rtIdx);rtPut('read',[...rtRead]);rtProgress();rtTree()}
function rtExpand(n){rtTreeOpen=n===rtTreeOpen?-1:n;rtTree();let b=$('rtCh'+n);b?.scrollIntoView({block:'nearest'})}
function rtTree(){
 const q=$('rtSearch').value.trim().toLowerCase(),words=q.split(/\s+/),box=$('rtTree');
 let html='',count=0;
 for(let [n,c] of rtCh.entries()){
  let ids=c.ids.filter(i=>!q||words.every(k=>rtSearchIndex[i].includes(k)));if(!ids.length)continue;
  let op=rtTreeOpen===n||q;count+=ids.length;
  if(!q&&(n===0||n===6||n===10))html+='<div class="rtSection">'+(n===0?'主线流程':n===6?'剧情扩展':'个人任务')+'</div>';
  html+='<button id="rtCh'+n+'" class="rtChapter row '+(op?'open':'')+'" aria-expanded="'+!!op+'" onclick="'+(q?'rtGoto('+ids[0]+')':'rtExpand('+n+')')+'"><span>'+c.k+'</span><div class="grow">'+c.t+'</div>'+icon(op?'down':'arrow',13)+'</button>';
  if(op)html+=ids.map(id=>'<button class="rtLeaf '+(id===rtIdx?'here':'')+'" onclick="rtGoto('+id+')">'+(rtRead.has(id)?icon('done',13):'<i></i>')+'<span>'+esc(rtPg[id].t)+'</span></button>').join('')
 }
 box.innerHTML=(q?'<div class="rtSection">'+count+' 节相关内容</div>':'')+(html||empty('没有找到相关内容，试试任务名或地名。'));rtProgress()
}
$('rtSearch').oninput=()=>{rtTree();$('rtTree').scrollTop=0};
$('rtSearch').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('rtTree').querySelector('.rtLeaf')?.click()};
function rtQuest(id){
 let q=rtQ[id];return '<details class="rtQuest" data-walk="w'+id+'"><summary><span class="gwSkip">'+esc(q.t)+'</span><small>'+esc(q.en)+'</small></summary><div class="xrow">'+xButton('w',id,'查看任务详情与推进步骤 ↗','xlead')+'</div>'+
 (q.o.length?'<ul>'+q.o.map(([t,aa])=>'<li>'+esc(t)+' '+aa.map(a=>'<button class="rtInline" onclick="rtOpen(\''+a+'\')">'+esc(byId.get(a).n)+' ↗</button>').join(' ')+'</li>').join('')+'</ul>':'<p>此处没有单独标注的目标。</p>')+'</details>'
}
function rtEntries(p){
 let n=0;return xSteps(p)+p.lines.map(([k,l,v])=>k==='!'?'<div class="rtNote">'+icon('zone',19)+'<div>'+esc(l)+'</div></div>':k==='?'?'<details class="rtSpoil"><summary>'+esc(l)+'</summary><div>'+esc(v)+'</div></details>':'<div class="rtStep"><span>'+rtFmt(++n)+'</span><p>'+esc(l)+'</p></div>').join('')
}
function rtLabel(a){return rtPhotos.has(a.id)?'截图底图':rtDescribe(a)}
function rtChoose(k,focused=null){routeFocus=focused;
 let p=rtPg[rtIdx],a=byId.get(p.m[k]);rtMapId=a.id;
 let pins=rPins(a);
 $('rtAtlas').title='打开 '+a.n;
 $('rtRef').innerHTML='<div class="rtRHead row">'+icon('map',17)+'<strong class="grow">场景参考</strong><small class="mono">'+rtFmt(k+1)+' / '+rtFmt(p.m.length)+'</small></div>'+
 '<div class="rtTabs">'+p.m.map((id,i)=>'<button class="'+(k===i?'sel':'')+'" title="'+esc(id)+'" onclick="rtChoose('+i+')">'+esc(byId.get(id).n)+'</button>').join('')+'</div>'+
 rScope(a)+'<div class="rtCard"><button class="rtCan" aria-label="查看地图 '+esc(a.n)+'" onclick="rtPinClick(event)"><canvas id="rtMini"></canvas><i>'+icon('focus',16)+'</i></button>'+
 '<div class="rtBelow row"><div class="grow"><b>'+esc(a.n)+'</b><small>'+rtLabel(a)+' · '+(routeFocus!=null?'本段 '+rSubset(xStep(routeFocus),a,a.points.map((p,i)=>i)).length:'全图 '+a.points.length)+' 个点位</small></div><button class="rtInline row" onclick="routeFocus!=null?rOpen(routeFocus):rtOpen(rtMapId)">看大图 '+icon('arrow',13)+'</button></div></div>'+
 xMini(xMapNum.get(a.id),routeFocus)+(pins.length?'<div class="rtPinTitle">'+(pins[0][3]?'本节标记':'地图索引 · '+(a.points[pins[0][1]].k==='loot'?'附近可拾取物':'相关脚本'))+'</div>'+pins.map((pin,j)=>{let pt=a.points[pin[1]];return '<button class="rtPin row" onclick="routePin(xMapNum.get(rtMapId),'+pin[1]+',null)" title="'+esc(pt.n+' · '+shortpos(pt))+'"><i>' +String.fromCharCode(j+65)+'</i><span class="grow">'+esc(pin[2])+'</span><span style="color:'+col(pt.k)+'">'+icon(pt.k,15)+'</span>'+icon('arrow',13)+'</button>'}).join(''):'')+
 '<div class="rtHint">'+(pins.length?'点字母定位，标记顺序不代表执行顺序。':'打开大图查看物品、单位和任务线索。')+(rtPhotos.has(a.id)?'正在使用本次导入的截图。':a.grid?'底图按本机寻路数据重绘。':'此场景以坐标示意。')+'</div>';
 rtRepaint();$('rtRef').scrollTop=0
}
let rtHit=[];
function rtRepaint(){
 let a=byId.get(rtMapId),m=$('rtMini');if(!a||!m||!document.body.classList.contains('reading'))return;
 rtHit=rtPreview(m,a,rPins(a))?.dots||[]
}
function rtPinClick(e){
 let b=$('rtMini').getBoundingClientRect(),idx=rtHit.findIndex(([x,y])=>Math.hypot(x-e.clientX+b.x,y-e.clientY+b.y)<13);
 let p=rPins(byId.get(rtMapId))[idx];if(routeFocus!=null)rOpen(routeFocus,p?p[1]:null);else rtOpen(rtMapId,p?p[1]:null)
}
new ResizeObserver(rtRepaint).observe($('rtRef'));
function rtRender(i){
 rtIdx=i;
 let p=rtPg[i],c=rtCh[p.c],all=c.ids,seq=all.indexOf(i);
 let prev=seq?i-1:p.c>0&&p.c<=5?i-1:null,next=seq<all.length-1?i+1:p.c<5?i+1:null;
 document.title=p.t+' · 行商浪人精准流程攻略';
 $('rtText').innerHTML='<div class="rtCrumb row"><b>'+c.k+'</b><em></em>'+c.t+'<div class="grow"></div><small class="mono">'+rtFmt(seq+1)+' / '+rtFmt(all.length)+'</small></div>'+
 '<h1>'+esc(p.t)+'</h1><div class="rtMeta"><span>'+esc(p.tag)+'</span>'+p.q.slice(0,3).map(k=>'<button onclick="xShow(\'w'+k+'\')">'+esc(rtQ[k].t)+'</button>').join('')+'</div>'+
 '<p class="rtIntro">'+esc(c.d)+'</p>'+
 '<button class="rtJump" onclick="$(\'rtRef\').scrollIntoView({block:\'start\'})">'+icon('map',16)+'场景参考 · '+p.m.length+' 张地图 ↓</button>'+
 '<div class="rtSteps">'+gwHint+rIntro(p)+rtEntries(p)+'</div>'+
 '<div class="rtEnds row"><button id="rtDone" class="row" onclick="rtToggle()"></button><div class="grow"></div>'+(prev!=null?'<button class="rtPrev" onclick="rtGoto('+prev+')">上一节</button>':'')+(next!=null?'<button class="rtBtn row" onclick="rtGoto('+next+')">'+(rtPg[next].c!==p.c?rtCh[rtPg[next].c].k+' · ':'下一节 · ')+esc(rtPg[next].t)+icon('arrow',14)+'</button>':'<button class="rtBtn" onclick="rtGuideIndex()">查看章节</button>')+'</div>'+
 (p.related.length?'<div class="rtSub">同期与后续任务</div><div class="rtLinks">'+p.related.map(i=>rtGoButton(i)).join('')+'</div>':'')+
 '<div class="rtSub">游戏任务日志</div><div class="rtHint">点开对照简中目标。下列内容包含后续剧透及互斥分支，不需要全部完成。</div><div id="rtQuests">'+p.q.map(rtQuest).join('')+'</div>'+
 '<div class="rtSub">资料对照</div><div class="rtSources">'+p.s.map(rtExternal).join('')+'</div><div class="rtHint">综合本机 1.7.2.2549 的任务和场景配置整理。'+(p.c===9?'此章使用官方补丁、实机配置及补充攻略，Neoseeker 目录未见完整的第四部扩展流程。':'参考 Neoseeker 分篇核对流程。剧情标记、敌方配置、容器与装备来自本机游戏。')+' <button onclick="rtVersion()">版本差异与收录范围 ↗</button></div>';
 gwReader(p);$('rtBack').title='返回攻略 · '+p.t;
 rtChoose(p.steps[0].m,i*100)
}
function rtJumpQuest(k){let el=$('rtQuests').children[rtPg[rtIdx].q.indexOf(String(k))];if(!el)return xShow('w'+k);el.open=true;el.scrollIntoView({block:'center'})}
function rtGuideIndex(){
 $('modalcontent').innerHTML='<h2>选择章节</h2><div class="rtIndex">'+rtCh.map(c=>'<button class="rtGo" onclick="rtGoto('+c.ids[0]+')"><span>'+c.k+'</span>'+c.t+icon('arrow',14)+'</button>').join('')+'</div>';modal(true);$('modalcontent').parentElement.scrollTop=0
}
function rtWrite(u,replace=false){
 try{history[replace?'replaceState':'pushState'](null,'','#'+u)}catch{location.hash=u}
}
function rtGoto(i,write=true,restore=false){
 if(!rtPg[i])i=0;modal(false);rtNav(false);rtClosePair();drawer(false);
 let reading=document.body.classList.contains('reading');
 if(reading&&rtIdx>=0)rtSavedPos[rtIdx]=$('rtScroll').scrollTop;
 document.body.classList.add('reading');let reuse=rtIdx===i&&!!$('rtMini')&&restore;
 rtIdx=i;rtTreeOpen=rtPg[i].c;$('rtSearch').value='';rtPut('stage',i);
 if(!reuse)rtRender(i);else{document.title=rtPg[i].t+' · 行商浪人精准流程攻略';rtChoose(Math.max(0,rtPg[i].m.indexOf(rtMapId)),routeFocus)}
 rtTree();$('rtScroll').scrollTop=restore?rtSavedPos[i]||0:0;
 let a=$('rtTree').querySelector('.here');if(a)a.scrollIntoView({block:'nearest'});
 if(write&&location.hash!=='#guide-'+i)rtWrite('guide-'+i);rtRepaint()
}
function rtOpen(id,index=null,write=true){
 if(libState.on)libLeave(false);
 if(document.body.classList.contains('reading'))rtSavedPos[rtIdx]=$('rtScroll').scrollTop;
 document.body.classList.remove('reading');rtNav(false);rtClosePair();modal(false);
 area=null;resize();if(write)rtWrite(id+(index!=null?'~'+index:''));
 go(id,index,false)
}
function rtDispatch(){
 let route=location.hash.slice(1).split('!')[0];
 if(!route||route.startsWith('guide-')){rtGoto(route?Number(route.slice(6)):rtPrevStage,false,true);if(!route)rtWrite('guide-'+rtIdx,true)}
 else{let [id,pt]=route.split('~');if(rtIdx<0)rtIdx=rtPg[rtPrevStage]?rtPrevStage:0;rtOpen(id,pt!=null&&Number.isInteger(+pt)?+pt:null,false)}
}
$('rtBack').onclick=()=>rtGoto(rtIdx,true,true);
$('rtLogo').innerHTML=document.querySelector('header .logo').innerHTML.replace('探索图鉴','流程攻略').replace('ROGUE TRADER ATLAS','ROGUE TRADER  /  FIELD GUIDE').replaceAll('wing','rtWing');
document.addEventListener('keydown',e=>{
 if(e.isComposing)return;
 if(!$('rtOverlay').hidden){if(e.key==='Escape')rtClosePair();return}
 if(!document.body.classList.contains('reading'))return;
 if(e.key==='Escape'){if(!$('dialog').hidden)modal(false);else if($('rtSearch').value){$('rtSearch').value='';rtTree()}else rtNav(false)}
 if(e.key==='/'&&$('dialog').hidden&&document.activeElement!==$('rtSearch')){e.preventDefault();rtNav(true);$('rtSearch').focus()}
});
const XA=window.RT_PAYLOAD.content,xMapNum=new Map(maps.map((m,i)=>[m.id,i]));
const xUnits=new Map(),xGoods=new Map(),xItemsFrom=new Map(),xMeet=new Map(),xGifts=new Map(),xLines=new Map(),xPoints=new Map(),xMapLoot=[],xMapPeople=[];
const xAdd=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
const xUnique=a=>[...new Set(a)],xOk=i=>i!=null&&i!==''&&Number.isInteger(+i);
maps.forEach((a,j)=>{
 xMapLoot[j]=[];xMapPeople[j]=[];
 a.points.forEach((p,i)=>{
  if(xOk(p.u)){xAdd(xUnits,p.u,[j,i]);xMapPeople[j].push(i)}
  if(p.k==='loot'||p.items?.length)xMapLoot[j].push(i);
  for(let r of p.items||[])if(xOk(r[5]))xAdd(xGoods,r[5],[j,i,r[1],r[3]]);
 })
});
XA.u.forEach((u,i)=>{for(let k of xUnique(u.e||[]))xAdd(xItemsFrom,k,i)});
XA.d.forEach((d,i)=>{
 for(let [m,j] of d.pins)xAdd(xPoints,m+'~'+j,i);
 let seen=new Set();
 for(let r of d.rows)for(let a of r.a)if(xOk(a[4])&&!seen.has(a[4])&&a[0].startsWith('得到')){seen.add(a[4]);xAdd(xGifts,a[4],i)}
});
rtPg.forEach(p=>p.steps.forEach((s,i)=>{
 let id=p.id*100+i;
 for(let d of s.d)xAdd(xLines,d,id);
 for(let u of xUnique(s.b.map(j=>byId.get(p.m[s.m]).points[j].u)))xAdd(xMeet,u,id)
}));
const xStep=k=>rtPg[Math.floor(k/100)].steps[k%100];
const xTitle=k=>rtPg[Math.floor(k/100)].t+' · '+rtFmt(k%100+1)+' '+xStep(k).t;
const xQuest=d=>xUnique(d.qs.map(q=>XA.q[q]).filter(Boolean)).slice(0,3).join('、');
function xDName(i){
 const d=XA.d[i],first=xLines.get(i)?.[0];
 return (first!=null?xStep(first).t:d.who.slice(0,2).join('、')||xQuest(d)||d.n)
}
function xButton(k,id,txt,cls=''){
 return '<button type="button" class="xb '+cls+'" onclick="xShow(\''+k+id+'\')">'+txt+'</button>'
}
function xItem(i,num=0,name=''){
 let o=XA.i[i];
 return !o?esc(name):xButton('i',i,esc(name||o.n)+(num?' × '+esc(num):''),'xgold')
}
function xUnit(i,num=0){
 let u=XA.u[i];return !u?.n?'':xButton('u',i,esc(u.n)+(num>1?' <small>×'+num+'</small>':''),'xred')
}
function xPoint(m,i,t=''){
 let p=maps[m].points[i];return '<button class="xb xpt" onclick="xPin('+m+','+i+')" title="'+esc(p.obj+' · '+shortpos(p))+'">'+icon('focus',13)+esc(t||p.n)+'</button>'
}
function xPin(m,i){let k=/^[lnt]/.test(xCurrent)?Number(xCurrent.slice(1))-10000:xCurrent.startsWith('b')?Number(xCurrent.slice(1)):-1;
 if(lMap.has(k)&&mapFor(k)===m&&xStep(k).ls.includes(maps[m].points[i].l)){rOpen(k,i);return}
 $('xPanel').hidden=true;rtOpen(maps[m].id,i)}
function xJump(k){
 selectJourney(k)
}
function xStepLink(k){return '<button class="xb" onclick="xJump('+k+')">'+esc(xTitle(k))+' ↗</button>'}
function rSubset(s,a,idx){return s&&(s.focus.length||s.ls.length>1)?idx.filter(j=>s.ls.includes(a.points[j].l)):idx}
function xMini(m,k=null){
 const s=k!=null?xStep(k):null,places=rSubset(s,maps[m],xMapLoot[m]),units=rSubset(s,maps[m],xMapPeople[m]),n=s?10000+k:m;
 return '<div class="xmini">'+xButton('l',n,icon('loot',14)+' 拾取 '+places.length)+xButton('n',n,icon('enemy',14)+' 单位 '+units.length)+xButton('t',n,icon('zone',14)+' 触发点')+puzzleOnMap(m)+'</div>'
}
function xSee(slot){
 rtChoose(slot);if(innerWidth<=780)$('rtRef').scrollIntoView({block:'start'})
}
function xGroup(m,indices){
 let g=new Map();for(let i of indices)xAdd(g,maps[m].points[i].u,i);
 function importance([k]){let u=XA.u[k];return (/极光|破晓锋刃|伊芮梅莉斯|卢修斯|织锦者|乌拉隆|虫群族长|特拉金|卡尔卡扎|玛拉斋/.test(u.n)?4:0)+(u.f?.some(x=>x[1]==='首领')?2:0)}
 return new Map([...g].sort((a,b)=>importance(b)-importance(a)))
}
function xCompare(ids){
 let entries=[];
 for(let id of ids)XA.d[id].rows.forEach((r,j)=>{
  if(r.k!=='选项'||!r.t||/^Answer_/.test(r.t))return;
  let changes=r.a.filter(a=>a[3]===r.s&&!a[1]&&!a[2]&&!/^(播放过场|转入对话|记录所选回答|传送队伍|开启交易)/.test(a[0]));
  if(!changes.length)return;
  entries.push('<div class="gwCompare" data-walk="d'+id+'"><span>'+esc(r.t)+'</span><span>'+changes.map(a=>xOk(a[4])?xButton('i',a[4],esc(aMeaning(a).label),'xgold'):esc(aMeaning(a).label)).join('<br>')+'</span><button type="button" class="gwInspect" onclick="xInspect('+id+','+j+')">查看选项与后果 ›</button></div>')
 });
 if(!entries.length)return '';
 return '<details class="xcompare"><summary>回答速查　'+entries.length+'</summary><small>只列选项节点上直接执行的改动。点「查看选项与后果」查前置条件、其他分支和后续检查。</small>'+entries.join('')+'</details>'
}
function xInspect(i,j){
 xShow('d'+i);$('xquery').value=XA.d[i].rows[j].s;xDraw(true);
 $('xresults').querySelector('details')?.setAttribute('open','');
 $('xscroll').scrollTop=$('xquery').closest('.xfind').offsetTop
}
function xSteps(p){
 let revealed=new Set();
 return p.steps.map((s,j)=>{
  const k=p.id*100+j,m=xMapNum.get(p.m[s.m]),a=maps[m],rows=s.d.reduce((n,id)=>n+XA.d[id].rows.length,0),b=xGroup(m,s.b),named=[];
  let local=s.p.map(([slot,i])=>{
   let mid=xMapNum.get(p.m[slot]),pt=maps[mid].points[i],pin=p.pins.find(r=>r[0]===p.m[slot]&&r[1]===i);
   if(pt.items?.length){
    let r=pt.items[0];named.push(r[5]);return xItem(r[5],r[1])+xPoint(mid,i,'定位')
   }
   return (xOk(pt.u)&&XA.u[pt.u]?.n?xUnit(pt.u):'')+xPoint(mid,i,pin?.[2]||pt.n)
  });
  for(let i of s.i){named.push(i);local.push(xItem(i))}
  let pickups=rSubset(s,a,xMapLoot[m]),other=[];
  if(!revealed.has(m)){
   revealed.add(m);
   let goods=pickups.filter(i=>a.points[i].k==='loot').flatMap(i=>a.points[i].items||[]);
   other=xUnique(goods.filter(r=>/武器|护甲|饰品|钥匙|植入物|盾牌|头部|足部|手套|肩部|颈部/.test(r[2])&&!named.includes(r[5])).map(r=>r[5])).slice(0,3);
  }
  let foes=[...b].slice(0,5).map(([u,ids])=>xUnit(u,ids.length)).join('');
  let conditional=s.b.some(i=>a.points[i].k!=='enemy'||a.points[i].sub==='条件敌对');
  return '<section class="xstep" id="xstep'+k+'"><div class="xcap"><span class="xno">'+rtFmt(j+1)+'</span><span class="xkind">'+esc(s.k)+'</span><strong>'+esc(s.t)+'</strong></div>'+
   '<div class="xbody">'+rStep(k)+
   '<p>'+esc(s.a)+'</p><div class="xout"><b>后续</b>'+esc(s.r)+'</div>'+
   (foes?'<div class="xrow"><label>'+(conditional?'可能对阵':'对阵')+'</label>'+foes+(b.size>5?'<details class="gwFoes"><summary>另 '+(b.size-5)+' 项</summary><div class="xrow">'+[...b].slice(5).map(([u,ids])=>xUnit(u,ids.length)).join('')+'</div></details>':'')+'</div>':'')+
   (local.length?'<div class="xrow"><label>关联</label>'+local.join('')+'</div>':'')+
   rNear(k)+
   '<div class="xops">'+(rows?xButton('s',k,'对白与后果 <b>'+rows+'</b>','xlead'):'')+
   (s.b.length?xButton('b',k,'敌方点位 <b>'+s.b.length+'</b>'):'')+
   (pickups.length?xButton('l',10000+k,'本段拾取 <b>'+pickups.length+'</b>'):'')+
   (!pickups.length&&!s.b.length?xButton('t',10000+k,'场景触发'):'')+
   '<button class="xb" onclick="rOpen('+k+')">本段地图 ↗</button></div>'+puzzleAt(k)+xCompare(s.d)+qSide(k)+rNext(k)+'</div></section>'
 }).join('')
}
function xMapDetail(p){
 let v=xPoints.get(area.id+'~'+selected)||[];
 return qMapRefs(xMapNum.get(area.id),selected)+puzzleOnMap(xMapNum.get(area.id),selected)+(xOk(p.u)?'<div class="xrow">'+xButton('u',p.u,icon('info',14)+' '+(p.k==='enemy'?'敌人资料':'角色资料')+' · '+esc(XA.u[p.u].n)+' ↗','xlead')+'</div>':'')+(v.length?'<div class="xrow">'+v.map(i=>xButton('d',i,'互动 · '+esc(xDName(i)))).join('')+'</div>':'')
}
let xCurrent='',xRecord=[],xFilter=0,xLimit=0,xTrail=new Map(),xOrigin='',xPreviousFocus=null;
const xH=t=>'<h3>'+esc(t)+'</h3>',xN=t=>'<div class="xnote">'+esc(t)+'</div>';
const xSection=(t,a)=>a.length?xH(t)+'<div class="xrow">'+a.join('')+'</div>':'';
function xHead(k,t,n=''){
 return '<div class="xk">'+esc(k)+'</div><h2>'+esc(t)+'</h2>'+(n?xN(n):'')
}
function xSpot(m,i,extra=''){
 const a=maps[m],p=a.points[i];
 return '<div class="xloc"><div><strong>'+esc(a.n)+'</strong>　'+esc(p.n)+' '+esc(extra)+
  '<div class="xnote">'+esc([a.layers[p.l]?.[0],p.sub,...p.flags||[],...p.when||[]].filter(Boolean).join(' · '))+'</div></div>'+xPoint(m,i,shortpos(p))+'</div>'
}
function xStats(o){
 return (o.f?.length?'<div class="xstats">'+o.f.map(([n,v])=>'<div>'+esc(n)+'<b>'+esc(v==='Common'?'普通':v)+'</b></div>').join('')+'</div>':'')+
 (o.d?'<p>'+esc(o.d)+'</p>':'')+((o.perks||o.ab)?.length?xH(o.ab?'配置能力':'使用与效果')+'<div class="xrow">'+(o.ab||o.perks).map(t=>'<span class="xtag">'+esc(t)+'</span>').join('')+'</div>':'')
}
function xInfo(k,i){
 let o=XA[k][i];if(!o?.n)return xN('没有对应资料。');
 if(k==='i')return catalogItem(i);
 if(k==='u'&&BC[i])return beastPage(i);
 let unit=k==='u',spots=(unit?xUnits:xGoods).get(i)||[],foe=unit&&(xMeet.has(i)||spots.some(([m,j])=>maps[m].points[j].k==='enemy'));
 let out=xHead(unit?(foe?'敌人资料 · 含条件敌对':'单位资料'):'物品资料 · '+o.t,o.n,[o.en,o.key].filter(Boolean).join('   /   '))+(o.f?.length||o.ab?.length?lxHint:'')+lxStats(o,i,false,true);
 if(unit){
  out+=gwPerson(i)+xN('数值取自基础配置。实际生命、属性与可用能力受难度、等级、增益和剧情影响。');
  out+=xSection('随身装备 · 不保证掉落',xUnique(o.e||[]).map(id=>xItem(id)))+
   xSection('附加战利品 · 按场景区分',xUnique(spots.flatMap(([m,j])=>(maps[m].points[j].items||[]).map(r=>r[5]))).map(id=>xItem(id)))+
   xSection('相关步骤',(xMeet.get(i)||[]).map(xStepLink))
 }else{
  let give=xGifts.get(i)||[];
  out+=xSection('可能获得物品的对白 · 点开核对条件',give.map(id=>xButton('d',id,esc(xAlias(id))+' ↗')));
  let carriers=xItemsFrom.get(i)||[];
  if(carriers.length)out+='<details class="xmore"><summary>装备此物的单位 · '+carriers.length+'　不等于击杀掉落</summary><div class="xrow">'+carriers.map(u=>xUnit(u)).join('')+'</div></details>';
  if(!spots.length&&!give.length)out+=xN('未定位到固定容器、附加战利品或直接发放对白。商店、制造和随机分配另计。');
 }
 if(spots.length)out+=xH((unit?'出现位置':'拾取来源')+' · '+spots.length)+spots.map(([m,j,n,c])=>xSpot(m,j,unit?'':(maps[m].points[j].k==='loot'?'容器':'附加战利品')+' × '+n+(c?' · '+c:''))).join('');
 return out
}
function xScene(k,id){
 const fight=k==='b',anchor=fight?id:id>=10000?id-10000:null,s=anchor!=null?xStep(anchor):null,m=s?mapFor(anchor):id,a=maps[m];
 if(!a)return xN('没有此场景。');
 const loot=k==='l',trig=k==='t';
 let idx=fight?s.b:loot?[...xMapLoot[m]]:trig?a.points.flatMap((p,i)=>p.k==='zone'||p.k==='check'||p.k==='trap'||p.events?.length||xPoints.has(a.id+'~'+i)?[i]:[]):xMapPeople[m];
 if(s&&!fight)idx=rSubset(s,a,idx);
 let h=xHead(fight?'战斗与阵营':loot?'场景拾取':trig?'触发点与检定':'敌人和角色',fight?s.t:a.n,(fight?a.n+' · ':'')+idx.length+' 个点位 · '+a.id);
 if(s)h+='<div class="xrow">'+xN('已定位　'+s.phase+'　·　含同阶段的其他分支')+xButton(fight?'n':k,m,'查全图所有阶段 ↗')+'</div>';
 h+=xMini(m,anchor);
 if(!idx.length)return h+xN('本场景没有这类已定位记录。请打开地图，查看其他场景或脚本事件。');
 if(loot){
  h+=xN('点击物品看资料，点击坐标在大图定位。数量按单个点位列出。互斥场景、仅脚本生成的容器及条件战利品可能不会同时出现。');
  const priority=i=>{let p=a.points[i];return p.k!=='loot'?3:!p.items?.length?4:p.items.some(r=>/武器|护甲|饰品|钥匙|植入物|手套|颈部|足部|头部|肩部/.test(r[2]))?0:1};
  idx.sort((i,j)=>priority(i)-priority(j));
  let data=idx.map(i=>{
   let p=a.points[i],html=xSpot(m,i,p.k==='loot'?'':'· 附加战利品')+'<div class="xrow">'+
    (p.items||[]).map(([n,num,t,c,b,item])=>'<div class="xgoods">'+xItem(item,num,n)+'<small>'+esc(t)+(c?' · '+esc(c):'')+'</small></div>').join('')+
    (!p.items?.length?xN('未解析到固定清单，可能由脚本填充。'):'')+'</div>';
   return ['<div class="xblock">'+html+'</div>',[p.n,p.obj,a.layers[p.l][0],...(p.items||[]).flat()].join(' ')]
  });
  return h+xList(data,'按物品名、类型、容器或条件查找')
 }
 if(trig){
  h+=xN('列出本图区域、交互、检定与陷阱。后继任务可能还要经过对白或其他条件。点击坐标查场景和脚本路径。');
  return h+xList(idx.map(i=>{
   let p=a.points[i],links=xPoints.get(a.id+'~'+i)||[];
   return ['<div class="xblock">'+xSpot(m,i)+'<div class="xnote">'+esc([...(p.facts||[]).slice(0,5),...(p.events||[]).slice(0,5).map(e=>e[0]+' · '+e[1])].join(' / '))+'</div><div class="xrow">'+links.map(j=>xButton('d',j,esc(xDName(j)))).join('')+'</div></div>',JSON.stringify(p)]
  }),'按目标、地名、角色或脚本标记查找')
 }
 h+=xN('数字表示同一配置的场景点位数。增援、阶段切换及条件敌对可能互斥。装备和附加战利品分别列在单位资料页。');
 let groups=[...xGroup(m,idx)].sort((a1,b1)=>Number(a.points[b1[1][0]].k==='enemy')-Number(a.points[a1[1][0]].k==='enemy'));
 return h+xList(groups.map(([u,ids])=>{
  let o=XA.u[u],pts=ids.map(i=>a.points[i]),modes=xUnique(pts.flatMap(p=>[p.sub,...p.flags||[]])).join(' · '),configs=xUnique(pts.flatMap(p=>(p.raw||[]).filter(t=>t.startsWith('单位池'))));
  return ['<div class="xblock"><div class="xrow">'+xUnit(u,ids.length)+'<small>'+esc(modes)+'</small></div>'+xN([o.key,...configs].join(' / '))+'<div class="xrow">'+ids.map(i=>xPoint(m,i,shortpos(a.points[i]))).join('')+'</div></div>',[o.n,o.en,o.key,modes,...configs].join(' ')]
 }),'搜索名称、敌对条件、敌群或配置名')
}

const shopRows=new Map(),cargoPeers=new Map(),sameItemNames=new Map();
const modules={DLC1:'虚空之影',DLC2:'帝国法典',DLC3:'无限藏馆',DLC4:'亡者行军'};
const moduleName=id=>id?id+' · '+(modules[id]||id):'';
const merchantList=o=>xUnique((o.buy||[]).map(z=>XA.vt[z[0]].shop));
const money=n=>Number(n).toLocaleString('zh-CN');
const itemTypeName=o=>o.kind===o.t?o.t:o.t+' · '+o.kind;
const byOrigin=o=>XA.cargo[o.meta.o];
const mainShop=sid=>XA.vendors[sid].title;
const itemRoles=(o,mode)=>(o.roles||[]).filter(r=>r[0]===mode).map(r=>r.slice(1));
const tradeGroupName=v=>v.f==='特殊交易'?'独立商人':v.f;
const shopRank={'3':1,'13':2,'1':3,'5':4,'10':5,'15':6,'19':7,'27':8,'18':9,'8':10};
const shopOrder=Object.keys(XA.vendors).map(Number).sort((a,b)=>shopRank[a]-shopRank[b]);
XA.i.forEach((o,i)=>{
 xAdd(sameItemNames,o.n,i);
 for(let sale of o.buy||[])xAdd(shopRows,XA.vt[sale[0]].shop,[i,sale]);
 if(o.t==='货物'&&o.meta.v&&!o.caution&&byOrigin(o))xAdd(cargoPeers,o.meta.o,i)
});
for(let xs of cargoPeers.values())xs.sort((a,b)=>XA.i[b].meta.v-XA.i[a].meta.v);
function catNote(title,txt,extra=''){
 return '<details class="xmore icfold '+extra+'"><summary>'+esc(title)+'</summary>'+txt+'</details>'
}
function catTradeLabel(sale){
 let [id,pf,rep,count,dlc]=sale,t=XA.vt[id],special=[8,18].includes(t.shop);
 let txt=(special?'剧情交易':('利润因子 '+money(pf)+(rep?'　声望 '+money(rep):t.shop===27?'':'　无单品声望要求')));
 return '<div class="tradePrice"><b>'+esc(txt)+'</b><span>库存 × '+esc(count)+'</span>'+(dlc?'<span class="tradeDlc">'+esc(moduleName(dlc))+'</span>':'')+'</div>'
}
function vendorActors(sid,full=true){
 let v=XA.vendors[sid],actors=v.s;
 let line=([name,points,primary])=>{
  let pins=points.map(([m,i])=>xPoint(m,i,maps[m].n)).join('');
  return '<div class="tradeActor"><div>'+esc(name)+'</div>'+pins+'</div>'
 };
 let alt=actors.filter(r=>!r[2]);
 return '<div class="tradeActors">'+actors.filter(r=>r[2]).map(line).join('')+'</div>'+
 (alt.length?catNote('同一库存的其他交易角色或站点 · '+alt.length, xN('角色会随章节、阵营和剧情状态变化。坐标指向该角色的一处场景配置。')+alt.map(line).join('')):'')+
 (full?xN('地图显示商人或站点配置。实际能否交易还取决于剧情、阵营关系与角色存活状态。'):'')
}
function vendorMini(v){
 let rs=shopRows.get(v)||[],o=XA.vendors[v],cnt=new Set(rs.map(r=>r[0])).size;
 return xButton('v',v,'<span><b>'+esc(o.short)+'</b><small>'+esc(tradeGroupName(o)+' · '+o.place)+'</small></span><em>'+cnt+' 件 ›</em>','vendorTile')
}
function vendorIndex(){
 return '<div class="vendorGrid">'+shopOrder.map(v=>vendorMini(v)).join('')+'</div>'+xN('按共享库存归类。物品页列出可购买的商人，货物收购阵营另列。门槛为未计折扣的配置值。')
}
function vendorPage(v){
 let trader=XA.vendors[v],rows=shopRows.get(v)||[],cnt=new Set(rows.map(x=>x[0])).size;
 let h=xHead('商人库存　/　'+tradeGroupName(trader),trader.title,cnt+' 件物品　·　'+rows.length+' 条供货记录　·　'+trader.place)+vendorActors(v);
 let options=xUnique(rows.map(([i,s])=>XA.vt[s[0]].k)),entries=[];
 for(let [i,sale] of rows){
  let o=XA.i[i],t=XA.vt[sale[0]],stage=options.indexOf(t.k)+1;
  entries.push([()=>'<div class="tradeRow"><div>'+xItem(i)+' <small>'+esc(itemTypeName(o))+'</small></div><small>'+esc(t.k)+'</small>'+catTradeLabel(sale)+(t.rule?xN(t.rule):'')+'</div>',
  [o.n,o.key,o.t,o.kind,o.en,t.k,moduleName(sale[4]),sale[1],sale[2],t.rule].join(' '),stage,sale[1],sale[2]])
 }
 entries.sort((a,b)=>a[3]-b[3]||a[4]-b[4]);
 return h+xN('同名条目可能有不同入库条件或库存批次。点物品名查作用、其他商家、任务和地图。')+xList(entries,'搜索商品、类型、利润因子或 DLC',['全部',...options])
}
function catalogShelf(){
 let entries=[],labels=['全部','商人出售','任务关联','货物','武器','护甲','配件','消耗品','文献','植入物','舰装','协议','其他'];
 XA.i.forEach((o,i)=>{
  let shops=merchantList(o),v=shops.map(a=>XA.vendors[a]),g=byOrigin(o),occ=xGoods.get(i)||[],locs=xUnique(occ.map(([m])=>maps[m].n));
  let filters=[labels.includes(o.t)?labels.indexOf(o.t):['饰品','手套','头部','肩部','足部','颈部','盾牌','机械附肢'].includes(o.t)?6:12];
  if(v.length)filters.push(1);
  if(o.meta.quest||itemRoles(o,0).length)filters.push(2);
  let extra=v.length?v[0].short+(v.length>1?' 等 '+v.length+' 组':''):o.t==='货物'&&g?g.n+' '+o.meta.v+'%':o.keep;
  let flags=v.flatMap(f=>[f.f,...f.s.map(s=>s[0])]),dlcs=(o.buy||[]).map(z=>moduleName(z[4]));
  let hint=(!o.caution?100:0)+(shops.length?40:0)+(o.meta.quest?15:0)+Math.min(15,occ.length);
  entries.push([()=>xButton('i',i,'<span>'+esc(o.n)+'</span><small>'+esc([o.kind,o.en||o.key].join('　·　'))+'</small><small class="'+(v.length?'tradeYes':'')+'">'+esc((v.length?'出售 · ':'')+extra)+'</small>','xline'),
   [o.n,o.en,o.key,o.t,o.kind,o.keep,o.meta.r,o.meta.g,...flags,...dlcs,...locs,(g&&o.meta.v?g.n:'')].filter(Boolean).join(' '),filters,hint])
 });
 entries.sort((a,b)=>b[3]-a[3]);
 return xN('共 '+XA.i.length.toLocaleString('zh-CN')+' 件物品。可搜简中名、英文名、商人、阵营、货物分类和内部编号。')+xList(entries,'例如 格洛克斯肉排、莱萨、口粮、宏炮',labels)
}
function itemSales(o){
 let ids=merchantList(o);
 const prev=history.state?.xparent||'';
 if(/^v\d+$/.test(prev))ids.sort((a,b)=>Number('v'+b===prev)-Number('v'+a===prev));
 if(!ids.length)return '<div class="tradeNone"><b>商人出售</b><span>未在本机正式商店库存表中找到该配置。</span></div>';
 let out='<section id="catBuy">'+xH('哪里买 · '+o.buy.length+' 条供货记录');
 if(ids.length>1)out+='<div class="xrow catShops">'+ids.map(sid=>'<button class="xb" onclick="catJump(\'shop'+sid+'\')">'+esc(XA.vendors[sid].short)+' ↓</button>').join('')+'</div>';
 for(let sid of ids){
  let v=XA.vendors[sid],offers=o.buy.filter(r=>XA.vt[r[0]].shop===sid);
  out+='<div id="shop'+sid+'" class="shopBox"><div class="shopTitle"><span>'+esc(tradeGroupName(v))+'</span>'+xButton('v',sid,'查看全部商品 ↗')+'</div>'+vendorActors(sid,false)+
   offers.map(row=>{let t=XA.vt[row[0]];return '<div class="offer"><strong>'+esc(t.k)+'</strong>'+catTradeLabel(row)+(t.rule?xN(t.rule):'')+'</div>'}).join('')+'</div>'
 }
 return out+xN('利润因子和声望为库存准入条件，表内数量为配置值。实际库存受已购记录、剧情和扩展启用状态影响。')+'</section>'
}
function catJump(target){
 let sc=$('xscroll'),pos=$(target);
 if(pos)sc.scrollTop+=pos.getBoundingClientRect().top-sc.getBoundingClientRect().top-12
}
function catIndex(items){
 return '<div class="catIndex">'+items.filter(x=>x[2]).map(([id,t])=>'<button onclick="catJump(\''+id+'\')">'+t+' ↓</button>').join('')+'</div>'
}
function launchScript(di,node,word){
 let d=XA.d[di],idx=d.rows.findIndex(r=>r.s===node);
 if(idx>=0){xInspect(di,idx);return}
 xShow('d'+di);
 if(word>=0&&$('xquery')){
  let n=XA.i[word].n;
  if(xRecord.some(r=>r[1].includes(n.toLowerCase()))){$('xquery').value=n;xDraw(true)}
 }
}
function catRef(r,id){
 let [type,name,line,di,node,need]=r,code=node&&/^(Cue|Answer)_\d+$/.test(node)?node:'';
 let jump=di!=null?'<button class="xb" onclick="launchScript('+di+',\''+code+'\','+id+')">查看对白 ↗</button>':'';
 return '<div class="catRef"><div><b>'+esc(type)+'</b><span>'+esc(name)+'</span>'+jump+'</div>'+
 (line?'<div class="catLine">'+esc(line)+'</div>':'')+(need?xN(need):'')+(!jump&&node&&node!==name?xN(node):'')+'</div>'
}
function catRefs(rows,id,n=3){
 let render=x=>catRef(x,id);
 return rows.slice(0,n).map(render).join('')+(rows.length>n?catNote('其余 '+(rows.length-n)+' 条记录',rows.slice(n).map(render).join('')):'')
}
function cargoMath(pct){
 let n=Math.min(9999,Math.max(0,Math.trunc(Number($('cgN').value))||0)),total=n*pct;
 $('cgValue').textContent='填充 '+money(total)+'%　'+(total>=100?'达到一批所需容量':'还差 '+money(100-total)+'%');
 $('cgFill').style.width=Math.min(100,total)+'%'
}
function catCargo(o,i){
 let meta=o.meta,group=byOrigin(o),vol=meta.v;
 if(!group||!vol)return xH('货舱与交易')+xN('未配置可核对的货物分类或填充量。没有据此估算声望收益。');
 let peers=cargoPeers.get(meta.o)||[],use=group.checks||[],isGoods=o.t==='货物';
 let out=xH('货舱与交易')+(meta.quest||meta.blocked||o.caution||o.t==='文献'?xN('下列数值是蓝图字段。剧情物品或受限物品可能无法转入货舱，处理前请核对背包中的实际选项。'):'')+
 '<div class="catCargo"><div><small>货物类别</small><b>'+esc(group.n)+'</b></div><div><small>单件填充</small><b>'+esc(vol)+'%</b></div><div><small>满载基础声望</small><b>'+money(group.points)+'</b></div><div><small>自动转货舱</small><b>'+(meta.auto?'是':'否')+'</b></div></div>';
 if(group.buyers.length)out+='<div class="xrow"><small>收购整批货物</small>'+group.buyers.map(sid=>xButton('v',sid,esc(XA.vendors[sid].f)+' ↗')).join('')+'</div>'+xN('按一批满载货物计算声望。收购方不一定出售这件物品。');
 else out+=xN('当前阵营收购目录未匹配到该分类。');
 if(isGoods&&!o.caution){
  out+='<div class="cargoCalc"><label>数量 <input type="number" aria-label="计算填充量的物品数量" min="0" max="9999" id="cgN" value="1" oninput="cargoMath('+vol+')"></label><span id="cgValue">填充 '+vol+'%　'+(vol>=100?'达到一批所需容量':'还差 '+(100-vol)+'%')+'</span><div><i id="cgFill" style="width:'+Math.min(100,vol)+'%"></i></div></div>'
 }
 if(use.length){
  let text=xN('以下事件读取或消耗整批「'+group.n+'」。同类货物可以混装，单件物品未必能满足要求。');
  if(meta.o==='Provisions'||meta.o==='Fuel')text+='<div class="catLine">「黑暗阶层」两条和解回答会消耗一整批燃料和一整批口粮。两者没有同时备齐时，改扣 2 点利润因子。</div>';
  out+='<details class="xmore icfold" '+(isGoods&&!o.caution&&meta.o==='Provisions'?'open':'')+'><summary>整批货物的剧情用途 · '+use.length+' 条脚本记录</summary>'+text+catRefs(use,-1,2)+'</details>'
 }
 if(peers.length>1){
  let comparison='<div class="cargoTable">'+peers.map(id=>'<div class="'+(i===id?'isSelf':'')+'">'+(i===id?'<b>'+esc(o.n)+'</b>':xItem(id))+'<div><i style="width:'+Math.min(100,XA.i[id].meta.v)+'%"></i></div><span>'+XA.i[id].meta.v+'%</span></div>').join('')+'</div>';
  out+=catNote('同类货物填充量比较 · '+peers.length+' 种',comparison)
 }
 return out
}
function catalogItem(i){
 let o=XA.i[i],meta=o.meta,spots=xGoods.get(i)||[],checks=itemRoles(o,0),rewards=itemRoles(o,1),wearers=xItemsFrom.get(i)||[],gifts=xGifts.get(i)||[];
 let badge=[meta.r,meta.quest?'重要物品':'',meta.stack?'可堆叠':'不可堆叠',meta.blocked?'不可搜刮':''].filter(Boolean);
 let variants=(sameItemNames.get(o.n)||[]).filter(j=>i!==j);
 let out=xHead('物品资料　/　'+itemTypeName(o),o.n,[o.en,o.key].filter(Boolean).join('   /   '))+
  '<div class="catTags"><b>'+esc(o.keep)+'</b>'+badge.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>'+
  (o.f?.length||o.powers?.length||o.perks?.length||LX.iTags[i]?lxHint:'')+'<div class="catUse"><strong>用途</strong><div>'+lxItemText(i,o.use)+'</div></div>'+
  (o.caution?'<div class="catCaution">'+lxItemText(i,o.caution)+'</div>':'');
 out+=catIndex([['catBuy','供货记录 '+(o.buy?.length||0),o.buy],['catEffects','属性与效果',o.f?.length||o.powers?.length||o.perks?.length],['catUse','任务与交互 '+checks.length,checks.length],['catCargo','货舱',byOrigin(o)&&meta.v],['catGain','剧情来源 '+rewards.length,rewards.length],['catSpots','地图拾取 '+spots.length,spots.length]]);
 if(o.d&&o.d!==o.use)out+='<div class="catDesc">'+lxItemText(i,o.d)+'</div>';
 if(variants.length){
  let options=variants.map(j=>{
   let z=XA.i[j],p=xGoods.get(j)?.[0],group=byOrigin(z),g=merchantList(z).map(sid=>XA.vendors[sid].short);
   let how=g.length?'出售 · '+g.join('、'):p?maps[p[0]].n:z.keep;
   let tags=[z.kind,group&&z.meta.v?group.n+' '+z.meta.v+'%':'',z.meta.blocked?'不可搜刮':'',z.f?.find(t=>t[0]==='基础伤害')?.[1]].filter(Boolean);
   return xButton('i',j,'<span>'+esc(tags.join(' · '))+'</span><small>'+esc(z.key)+'</small><small>'+esc(how)+'</small>','xline')
  }).join('');
  out+=catNote('其他同名配置 · '+variants.length+' 件',xN('同名记录的属性、获取渠道和可用性可能不同。下方按内部编号分别列出。')+options)
 }
 if(o.relatedItems)out+=xSection('关联物品',o.relatedItems.map(j=>xItem(j)));
 if(o.go)out+='<div class="xrow">'+o.go.map(k=>xStepLink(k)).join('')+'</div>';
 if(o.read)out+=catNote('阅读游戏内文', '<p class="catDesc">'+esc(o.read)+'</p>');
 out+=itemSales(o);
 out+='<div id="catEffects"></div>'+lxStats({f:o.f,perks:o.perks},i,o.t==='舰装');
 if(o.reqs?.length)out+=xH('使用限制')+o.reqs.map(r=>lxNote(r,LX.rTags[i])).join('');
 if(o.pair!=null)out+=xSection('关联武器配置',[xItem(o.pair)]);
 if(o.powers?.length)out+=xH('装备与能力效果')+o.powers.map(([n,t],a)=>lxEquip(i,n,t,a)).join('');
 out+='<div id="catUse"></div>';
 if(checks.length){
  out+=xH('直接使用与剧情检查 · '+checks.length)+xN('可能来自不同路线。持有检查不代表交出物品。消耗、移除和反向判断单独列出。')+catRefs(checks,i)
 }else out+=xH('直接使用与剧情检查')+xN('在已扫描的任务、对白和交互蓝图中，未找到点名检查或移除这件物品的记录。场景专用交互仍可能另有条件。');
 if(o.onMap?.length)out+=catNote('场景配置引用 · '+o.onMap.length,xN('武器可能由陷阱调用，单位战利品也可能使用独立的生成配置。')+o.onMap.map(([m,j,n,c])=>'<div class="tradeActor">'+esc(c==='SimpleTrapObjectView'?'陷阱调用':'单位战利品')+' '+esc(n)+(j!=null?xPoint(m,j,maps[m].n):esc(maps[m].n))+'</div>').join(''));
 const cargo='<div id="catCargo"></div>'+catCargo(o,i);
 if(o.t==='货物')out+=cargo;
 if(rewards.length)out+='<div id="catGain"></div>'+xH('剧情、探索与项目来源 · '+rewards.length)+xN('列出脚本可能授予、生成或放入容器的物品。所在场景、任务和选项可能互斥。')+catRefs(rewards,i);
 let extra=gifts.filter(k=>!rewards.some(row=>row[3]===k));
 if(extra.length)out+=xSection('可能发放此物的其他对白',extra.map(k=>xButton('d',k,esc(xAlias(k))+' ↗')));
 if(spots.length)out+='<div id="catSpots"></div>'+xH('拾取来源 · '+spots.length)+spots.map(([m,j,n,c])=>xSpot(m,j,(maps[m].points[j].k==='loot'?'容器':'附加战利品')+' × '+n+(c?' · '+c:''))).join('');
 if(!spots.length&&!rewards.length&&!gifts.length&&!bcLoot.has(i))out+=xN('未定位到固定拾取点或脚本发放记录。');
 out+=beastDropSources(i)+puzzleItems(i);
 if(wearers.length)out+=catNote('装备此物的单位 · '+wearers.length+'　不保证掉落','<div class="xrow">'+wearers.map(u=>xUnit(u)).join('')+'</div>');
 if(o.t!=='货物')out+=cargo;
 out+=catNote('本机数据来源与判定范围',xN('版本 1.7.2.2549　·　Modding / WhRtModificationTemplate.tar')+xN('Blueprints/'+meta.path+'.jbp')+xN(meta.src+'　/　'+meta.g)+xN('货舱原始字段　'+meta.o+'　·　'+meta.v+'%　·　自动装货 '+(meta.auto?'是':'否'))+
 xUnique((o.buy||[]).map(s=>XA.vt[s[0]].src)).map(t=>xN('库存表　'+t)).join('')+xN('按物品内部编号匹配。建议根据装备、任务、商店和货舱配置生成。测试条目与尸体掉落表已从商店列表排除。没有读取你的存档。'));
 return out
}

const BC=XA.beasts,BPowers=XA.powers,bcSteps=new Map(),bcLoot=new Map(),bcPacks=new Map(),bcUnits=new Map(),bcFamily=new Map();
const bcPos=(m,j)=>m+'~'+j,bcOff=p=>p.flags?.includes('禁用掉落')||false;
rtPg.forEach(pg=>pg.steps.forEach((s,k)=>s.b.forEach(j=>xAdd(bcSteps,bcPos(xMapNum.get(pg.m[s.m]),j),pg.id*100+k))));
const bcPool=(m,j,p)=>XA.pools[bcPos(m,j)]?.join(' / ')||(p.raw||[]).find(t=>t.startsWith('单位池 · '))?.slice(6)?.trim()||'';
const bcEnt=(m,j,p)=>p.k==='enemy'||bcSteps.has(bcPos(m,j));
const bcGear=b=>b.ship?[]:b.e.filter(e=>!e[1]);
const bcScope=(m,pool)=>m+'~'+pool;
for(let key in BC){
 let i=+key,b=BC[i],spots=(xUnits.get(i)||[]).filter(([m,j])=>bcEnt(m,j,maps[m].points[j])),groups=new Map();
 xAdd(bcFamily,XA.u[i].n,i);
 for(let [m,j]of spots){
  let p=maps[m].points[j],pool=bcPool(m,j,p),steps=bcSteps.get(bcPos(m,j))||[],off=bcOff(p);
  if(pool)xAdd(bcPacks,bcScope(m,pool),i);
  let extra=off?[]:(p.items||[]).filter(r=>xOk(r[5])).map(r=>[r[5],r[1],r[3]]);
  let k=JSON.stringify([m,steps,pool,p.l,off,extra]);
  if(!groups.has(k))groups.set(k,{m,steps,pool,off,extra,ps:[]});
  groups.get(k).ps.push(j);
 }
 let index=[...groups.values()].sort((a,b)=>b.steps.length-a.steps.length||a.m-b.m);
 bcUnits.set(i,index);
 for(let r of index){
  if(r.off)continue;
  if(i===107&&r.m===6)for(let [id]of bcGear(b))if([2258,2651,860].includes(id))xAdd(bcLoot,id,[i,r,'攻略记录可搜取',1]);
  for(let [id,n]of r.extra)xAdd(bcLoot,id,[i,r,'场景追加',n]);
  for(let [id,n]of b.bag||[])xAdd(bcLoot,id,[i,r,'初始背包',n]);
  for(let [items]of b.rw||[])for(let [id,n]of items)xAdd(bcLoot,id,[i,r,'舰战奖励',n])
 }
}
function beastDropSources(i){
 let rows=bcLoot.get(i)||[];if(!rows.length)return '';
 let unique=new Map();
 for(let [u,r,t,n]of rows){
  let label=t+' × '+n+' · '+maps[r.m].n,key=u+'/'+label;
  if(!unique.has(key))unique.set(key,'<div class="xrow">'+xUnit(u)+xPoint(r.m,r.ps[0],label)+'</div>')
 }
 return xH('击杀与战后物品来源')+xN('按场景与单位归并。初始背包可能被消耗，舰战奖励另有结算条件。点击单位查看具体位置与限制。')+[...unique.values()].join('')
}
const bcStepsFor=i=>xMeet.get(i)||[];
function beastShelf(){
 const items=Object.keys(BC).map(Number).map(i=>{
  let b=BC[i],u=XA.u[i],rows=bcUnits.get(i),areas=xUnique(rows.map(r=>maps[r.m].n)),counts=rows.reduce((n,r)=>n+r.ps.length,0);
  let step=bcStepsFor(i),labels=[b.ship?'舰战':b.rank,b.ship?'舰体 '+b.f[0][1]:'生命 '+b.hp,areas.slice(0,2).join('、')];
  let bag=rows.some(r=>!r.off&&(r.extra.length||b.bag?.length||b.rw?.length));
  let meta=step.length?xStep(step[0]).t:rows.find(r=>r.pool)?.pool||u.key;
  let tags=[step.length&&1,/首领/.test(b.rank)&&2,b.ship&&3,bag&&4,rows.some(r=>r.off)&&5,(b.def.length||b.res.some(([s])=>s.startsWith('承受')))&&6].filter(Boolean);
  let names=[...b.sk.map(([a])=>a),...b.e.flatMap(r=>r[2].map(v=>v[0]))].map(j=>BPowers[j][0]);
  let goods=[...(b.bag||[]),...rows.flatMap(z=>z.extra),...(i===107?bcGear(b):[]),...(b.rw||[]).flatMap(z=>z[0])].map(([j])=>XA.i[j]?.n);
  return [()=>xButton('u',i,'<span>'+esc(u.n)+'</span><small>'+esc(labels.join(' · '))+'</small><small>'+esc(meta)+' · '+counts+' 处</small>','xline'),[u.n,u.en,u.key,...areas,...names,...b.res.flat(),...b.def.map(r=>r[1]),...labels,...goods,...rows.map(r=>r.pool),...step.map(xTitle)].join(' '),tags,step.length?10000-step[0]:counts,u.n+' '+(u.en||'')]
 });
 items.sort((a,b)=>b[3]-a[3]);
 return xN('同名敌人按配置分列。物品检索只查背包、场景追加和舰战奖励。')+xList(items,'搜敌人、地图、战斗、技能、免疫状态或战利品',['全部','流程战斗','首领','敌舰','有战利品记录','含禁掉落点','有伤害修正'])
}
const bcLink=(id,name)=>xButton('u',id,esc(name),'xred');
function bcLocation(i,r){
 let {m,ps,steps,pool}=r,a=maps[m],p=a.points[ps[0]],lab=a.layers[p.l]?.[0];
 let foes=xUnique((steps.length?steps.flatMap(k=>xStep(k).b.map(j=>a.points[j].u)):pool?bcPacks.get(bcScope(m,pool)):[])||[]).filter(v=>v!==i&&xOk(v));
 let flags=xUnique(ps.flatMap(j=>[...(a.points[j].flags||[]),...(a.points[j].when||[])]));
 let name=steps.length?steps.map(k=>xStep(k).t).join(' / '):pool?'生成组 · '+pool:'场景配置 · '+(lab||p.obj);
 let out='<article class="bcase"><div class="bcap"><strong>'+esc(a.n)+'</strong><small>'+ps.length+' 个点位'+(a.cr!=null?'　区域 CR '+esc(a.cr):'')+'</small></div><div class="xrow">'+(steps.length?steps.map(xStepLink).join(''):esc(name))+'</div>';
 if(steps.length&&steps.length<=2)out+=steps.map(k=>xN(xStep(k).a)).join('');
 if(foes.length)out+=xSection(steps.length?'同一步的对手':'同组单位',foes.slice(0,12).map(id=>xUnit(id)))+(foes.length>12?xButton('n',m,'查看全图单位'):'');
 out+=xN([steps.length&&pool?'生成组 · '+pool:'',...flags].filter(Boolean).join('　'));
 if(r.off)out+='<div class="bban">此处禁用掉落</div>';
 if(r.extra.length)out+='<div class="xrow"><label>此处追加</label>'+bcGoods(r.extra)+'</div>';
 const pins=ps.map(j=>xPoint(m,j,shortpos(a.points[j]))).join('');
 return out+(ps.length>5?catNote('展开 '+ps.length+' 个地图坐标','<div class="xrow">'+pins+'</div>'):'<div class="xrow">'+pins+'</div>')+'</article>'
}
const bcGoods=a=>a.map(([id,n,c])=>xItem(id,n)+(c?xN(c):'')).join('');
function bcDrops(i,b,rows){
 const allowed=rows.filter(r=>!r.off),has=allowed.length>0,blocked=rows.filter(r=>r.off);
 let out='<div id="bcDrops">'+xH(b.ship?'击毁后的舰战结算':'击杀后可搜到什么')+'</div>';
 if(blocked.length)out+='<div class="bban">禁用掉落　'+blocked.map(r=>xPoint(r.m,r.ps[0],maps[r.m].n+' × '+r.ps.length)).join('')+'</div>';
 if(!has)return out+xN('已关联的遭遇均禁止掉落。装备仅用于说明作战能力。');
 if(b.ship){
  if(!b.rw.length)return out+xN('该舰没有独立的击毁奖励记录。整场任务的结算另计。');
  return out+xN('逐条列出舰战结算配置。各行独立判断，舰装见下方。')+b.rw.map(([items,scrap,cargo,cond])=>'<div class="bcase">'+xN(cond.join('，')||'本条未附加状态条件')+'<div class="xrow">'+bcGoods(items)+esc([scrap?'废料 × '+scrap:'',...cargo].filter(Boolean).join('、')||(!items.length?'没有物品或废料':''))+'</div></div>').join('')
 }
 let specific=allowed.filter(r=>r.extra.length);
 for(let r of specific)out+='<div class="xrow"><label>场景追加</label>'+xPoint(r.m,r.ps[0],maps[r.m].n+' · '+shortpos(maps[r.m].points[r.ps[0]]))+bcGoods(r.extra)+'</div>';
 if(b.bag.length)out+='<div class="xrow"><label>初始背包</label>'+bcGoods(b.bag)+'</div>'+xN('仅限允许掉落的点位。战斗中用掉、移除或被剧情接管的物品可能不再留在尸体上。');
 if(!specific.length&&!b.bag.length&&i!==107)out+=xN('未查到独立的背包物品或点位追加记录。');
 let gear=bcGear(b);
 if(i===107&&allowed.some(r=>r.m===6)){
  out+='<div class="btip"><b>星港撤离战 · 有攻略拾取记录</b><div class="xrow">'+[2258,2651,860].map(j=>xItem(j)).join('')+'</div>本机三件装备均通过基础拾取检查，<a class="pzsrc" target="_blank" rel="noopener noreferrer" href="https://gamefaqs.gamespot.com/pc/473432-warhammer-40k-rogue-trader-void-shadows/faqs/82192/chapter-1-looking-for-trouble">GameFAQs 第一章实录 ↗</a> 也记载了战后从这名星际战士身上搜取这三件物品。剧情状态可能影响本次结算。</div>';
  gear=gear.filter(([j])=>![2258,2651,860].includes(j))
 }
 if(gear.length)out+='<div class="bpossible"><b>可拾取的装备候选 · 尚未证实掉落</b><div class="xrow">'+gear.map(([id])=>xItem(id)).join('')+'</div>'+xN('已排除天生武器与禁止拾取项。此处只表示通过物品本身的检查，运行时还能禁止拾取、转移或清除装备，不能据此认定必掉。')+'</div>';
 if(!bcGear(b).length)out+=xN('未找到通过基础拾取检查的随身装备。');
 if(b.post.length)out+=xSection('死亡脚本涉及的物品 · 需满足事件条件',b.post.map(id=>xItem(id)));
 return out
}
function bcSkill(a,t,src,cost=null){
 let [n,d,m,key,guess]=BPowers[a],ap=m;
 if(cost!=null)ap=[cost+' AP',m.replace(/^\d+ AP( · )?/,'')].filter(Boolean).join(' · ');
 return lxPower(a,t,src,ap,n,d,guess)
}
function bcResist(b,i){
 let out='<div id="bcRes">'+xH('抗性与弱点')+'</div>';
 if(b.ship){
  let sides=b.sides,low=Math.min(...sides.map(r=>r[1])),weak=sides.filter(r=>r[1]===low);
  return out+'<div class="bcship">'+lxStats({f:sides.map(([n,v,w])=>[n+' · 装甲 / 护盾',v+' / '+w])},i,true)+'</div>'+xN(weak.length===4?'各面基础装甲相同，优先从护盾已经破损的一面集火。':'装甲较薄的一面为'+weak.map(r=>r[0]).join('、')+'。转向之前先比较各面剩余护盾。')
 }
 let raw=xUnique(b.res.map(([s])=>s)),pass=b.sk.filter(([a,t])=>t!=='主动'&&t!=='战术'&&/免疫|护甲|受伤|受到.{0,12}伤害|偏转|弱点|易伤|抗性|无视|伤害减免|闪避|招架|无法移动|倒地|眩晕/.test(BPowers[a][1]));
 let armor=b.e.filter(([j])=>XA.i[j]?.t==='护甲');
 if(b.def.length)out+=b.def.map(([j,txt])=>'<div class="bweak"><button class="xb" onclick="catJump(\'skill'+j+'\')">'+esc(BPowers[j][0])+' ↓</button><span>'+lxText(txt,LX.scoped[j])+'</span></div>').join('');
 if(raw.length)out+='<div class="xrow">'+raw.map(s=>'<span class="xtag">'+lxRes(s,i)+'</span>').join('')+'</div>';
 if(armor.length)out+='<div class="xrow"><label>穿戴防具</label>'+armor.map(([j])=>xItem(j)+lxStatLine((XA.i[j].f||[]).filter(([k])=>/^(护甲|偏转|闪避)/.test(k)&&!k.includes('类型')))).join('')+'</div>';
 if(!raw.length&&!pass.length&&!b.def.length&&!armor.length)out+=xN('未识别出独立免疫或减伤条目。护甲、队友光环与战中状态仍可能改变结果。');
 pass=pass.filter(([a])=>!b.def.some(x=>x[0]===a));
 if(pass.length)out+='<div class="xrow"><label>相关特性</label>'+pass.map(([a])=>'<button class="xb" onclick="catJump(\'skill'+a+'\')">'+esc(BPowers[a][0])+' ↓</button>').join('')+'</div>';
 let tests=b.f.filter(([n])=>['坚韧','意志','敏捷'].includes(n)),val=Math.min(...tests.map(r=>r[1])),weak=tests.filter(r=>r[1]===val);
 if(b.tip)out+='<div class="btip"><b>应对建议</b>　'+lxText(b.tip)+'</div>';
 out+='<div class="btip"><b>检定建议</b>　'+lxText(weak.length===3?'三项防御属性相同，优先检查状态免疫。':'优先考虑要求目标做'+weak.map(([n])=>n).join('或')+'检定的能力。这项基础值为 '+val+'，在坚韧、意志和敏捷中最低。')+xN('这是属性比较，不能据此认定有元素易伤。免疫、状态替换和技能自身的检定修正优先。')+'</div>';
 return out+(b.res.length?catNote('查看防御效果的来源',b.res.map(([s,t])=>'<div class="xnote">'+lxRes(s,i)+'　／　'+lxText(t)+'</div>').join('')):'')
}
function beastPage(i){
 const u=XA.u[i],b=BC[i],rows=bcUnits.get(i),n=rows.reduce((v,r)=>v+r.ps.length,0),others=bcFamily.get(u.n).filter(j=>j!==i);
 let out=xHead((b.ship?'舰战目标':'地面单位 · '+b.rank)+'　/　'+rows.length+' 组记录　'+n+' 个点位',u.n,[u.en,xUnique(rows.map(r=>maps[r.m].n)).slice(0,4).join('、')].filter(Boolean).join('　·　'));
 out+=catIndex([['bcRes','抗性与弱点',1],['bcPower','技能效果',1],['bcDrops',b.ship?'击毁奖励':'击杀掉落',1],['bcFight','战斗与地图',1],['bcWear',b.ship?'舰装':'装备',b.e.length]]);
 if(others.length)out+=catNote('同名的其他配置 · '+others.length,'<div class="xrow">'+others.map(j=>bcLink(j,maps[bcUnits.get(j)[0].m].n+' · '+BC[j].rank+' · '+XA.u[j].key)).join('')+'</div>');
 let f=b.ship?b.f:[['基础生命',b.hp],['初始蓝点',b.ap[0]],['初始黄点',b.ap[1]],...b.f];
 out+=lxHint+'<div class="'+(b.ship?'bcship':'bcbase')+'">'+lxStats({f},i,b.ship)+'</div>'+xN(b.ship?'舰体与装甲读取自舰船配置，护盾按发生器分面列出。':'基础配置值。未叠加难度、区域、装备、临时状态和剧情修正。')+bcResist(b,i);
 out+='<div id="bcPower">'+xH('技能与具体效果')+'</div>';
 if(b.ship)out+=b.guns.map(v=>'<div class="bskill">'+lxText(v,LX.ship)+'</div>').join('');
 let modes=b.e.filter(e=>e[2].length);
 if(!b.sk.length&&!modes.length&&!b.guns?.length)out+=xN('此配置没有可解析的独立战斗技能。剧情模型、机关和同名变体可能另有配置。');
 let ordered=[...b.sk].sort((a,b)=>Number(b[1]==='主动')-Number(a[1]==='主动')||Number(a[1]==='战术')-Number(b[1]==='战术'));
 out+=ordered.map(([a,t,s])=>'<div id="skill'+a+'">'+bcSkill(a,t,s)+'</div>').join('');
 if(ordered.some(r=>r[1]==='战术'))out+=xN('「战术」来自行动优先表，需满足施放条件和当前配装。');
 for(let [id,,list]of modes){
  let o=XA.i[id];
  out+='<div class="bcase"><div class="xrow"><label>'+lxLink(LX.alias['武器动作'],'武器动作')+'</label>'+xItem(id)+'</div>'+lxStatLine(o.f||[],!!b.ship)+list.map(([a,ap])=>bcSkill(a,'武器','',ap)).join('')+'</div>'
 }
 out+=bcDrops(i,b,rows);
 out+='<div id="bcFight">'+xH('战斗与地图')+'</div>'+xN('有流程记录时可跳回对应步骤。其他记录按场景生成组或地图层归类，可能包含增援、条件敌对和互斥阶段，点位数不等于出战人数。')+rows.map(r=>bcLocation(i,r)).join('');
 if(b.e.length)out+='<div id="bcWear">'+xH(b.ship?'舰装 · 仅供战术参考':'随身装备 · 不代表实际掉落')+'</div>'+b.e.map(([id,no])=>'<div class="xrow">'+xItem(id)+'<small>'+esc(no||'装备栏')+'</small></div>').join('');
 return out+catNote('配置来源与数值口径',xN(u.key+'　'+b.key)+xN(b.ship?'读取舰体、护盾和独立舰战奖励。':b.army?'九项属性按部队模板 '+b.army+' 的基础值、单位与部队档次差、专长系数和单位修正计算。':'没有部队模板，使用单位自身的九项属性。')+xN('来自本机游戏配置。技能说明中的动态值需由战场状态决定。背包、点位追加和装备分开读取，未用存档逐个验证实际掉落。'))
}

const pzSteps=new Map(),pzAreas=new Map(),pzGoods=new Map(),pzAll=XA.puzzles,pzTags=xUnique(pzAll.map(z=>z.tag));
pzAll.forEach((z,i)=>{
 xAdd(pzSteps,z.step,i);
 for(let a of xUnique([z.m,...z.pins.map(p=>p[0])]))xAdd(pzAreas,a,i);
 for(let id of xUnique([...z.items,...z.loot.flatMap(j=>maps[z.m].points[j].items.map(r=>r[5]))]))xAdd(pzGoods,id,i)
});
const pzLink=i=>xButton('p',i,esc(pzAll[i].t)+'　›','pzb');
function puzzleAt(k){
 let ids=pzSteps.get(k)||[];
 return ids.length?'<div class="pzstep"><label>解谜手册</label>'+ids.map(pzLink).join('')+'</div>':''
}
function puzzleOnMap(m,j=null){
 let items=(pzAreas.get(m)||[]).filter(i=>j==null||pzAll[i].pins.some(p=>p[0]===m&&p[1]===j));
 return !items.length?'':j!=null?'<div class="xrow">'+items.map(pzLink).join('')+'</div>':items.map(i=>xButton('p',i,'解谜 · '+esc(pzAll[i].t.split(' · ').at(-1)),'pzb')).join('')
}
function puzzleItems(i){return xSection('解谜手册 · 相关机关',(pzGoods.get(i)||[]).map(pzLink))}
function puzzleShelf(){
 let rows=pzAll.map((z,i)=>{
  let areas=xUnique([z.m,...z.pins.map(v=>v[0])].map(m=>maps[m].n)),items=xUnique([...z.items,...z.loot.flatMap(j=>maps[z.m].points[j].items.map(r=>r[5]))]).map(j=>XA.i[j]?.n);
  let q=[z.tag,z.t,...areas,z.hint,...z.actions,z.result,...items,z.extra,...z.pins.map(v=>v[2]),...z.actions.map(s=>s.replace(/[^\d]/g,''))].join(' ');
  return [()=>xButton('p',i,'<span>'+esc(z.t)+'</span><small>'+esc(z.tag+' · '+areas.join(' / '))+'</small><small>'+esc(z.tool==='ring'?'含开关求解器':z.tool==='disc'?'含转盘编号图':z.pins.length?z.pins.length+' 处定位':'星图指引')+'</small>','xline pzrow'),q,pzTags.indexOf(z.tag)+1]
 });
 return '<div class="bcap pztop"><b>解谜手册</b><small>'+rows.length+' 项　·　答案默认折叠</small></div>'+xN('按章节、扩展或地点查找。独立探索地点挂在相近的航行步骤，实际顺序由航线和任务决定。')+xList(rows,'搜索地图、机关、线索、密码或奖励',['全部',...pzTags])
}
function ringSolve(bits){
 for(let m=0;m<256;m++){
  let t=bits,press=[];
  for(let k=0;k<8;k++)if(m&(1<<k)){
   t^=(1<<k)|(1<<((k+1)%8))|(1<<((k+7)%8));press.push(k+1)
  }
  if(t===255)return press
 }
 return null
}
function ringSet(bits){
 let result=ringSolve(bits),s=$('pzRing');s.dataset.val=bits;
 s.innerHTML='<div class="bcap"><b>八颅骨求解器</b><button class="xb" onclick="ringSet(41)">恢复初始</button></div>'+xN('点数字对照游戏设置当前亮灯。红色实心灯表示亮起，未点亮的灯留空。')+'<div class="pzlights">'+Array.from({length:8},(_,k)=>'<button aria-pressed="'+!!(bits&(1<<k))+'" onclick="ringSet('+ (bits^(1<<k)) +')">'+((bits&(1<<k))?'● ':'○ ')+(k+1)+'</button>').join('')+'</div><div class="btip" aria-live="polite">'+(result?.length?'在游戏中依次按　<b>'+result.join(' → ')+'</b>':'已全部点亮，无需操作。')+'</div>'
}
function discPanel(){
 const times={7:1,10:2,11:2,12:1,15:1,21:1,22:2,23:2};
 return '<div class="pzdisc">'+[1,2,3,4,5,6,12,11,10,9,8,7,13,14,15,16,17,18,24,23,22,21,20,19].map(k=>'<div class="'+(times[k]?'turn':'')+'"><small>'+rtFmt(k)+'</small><b>'+(times[k]?'×'+times[k]:'·')+'</b></div>').join('')+'</div>'+xN('第一行从 01 到 06。金色数字表示要转的次数，圆点表示不动。先对照下方的角落坐标确认方向。')
}
function puzzlePage(i){
 let z=pzAll[i],a=maps[z.m],same=(pzAreas.get(z.m)||[]).filter(j=>j!==i);
 let h=xHead('解谜手册　/　'+z.tag,z.t,a.n+'　·　'+rtPg[Math.floor(z.step/100)].t);
 h+='<div class="xrow">'+xButton('r',5,'全部解谜')+xStepLink(z.step)+'<button class="xb xpt" onclick="xPin('+z.m+',null)">打开地图 ↗</button></div>';
 h+='<div class="btip"><b>提示</b>　'+esc(z.hint)+'</div>';
 if(z.pins.length)h+='<div class="xrow"><label>从这里开始</label>'+xPoint(...z.pins[0])+'</div>';
 h+='<details class="pzanswer" '+(z.tool==='ring'?'ontoggle="if(this.isConnected&&this.open&&!$(\'pzRing\').innerHTML)ringSet(41)"':'')+'><summary>展开解法与奖励</summary><div class="pzbody"><ol>'+z.actions.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'+(z.tool==='ring'?'<div id="pzRing"></div>':z.tool==='disc'?discPanel():'');
 if(z.pins.length)h+=xH('机关定位')+'<div class="pzgrid">'+z.pins.map(([m,j,name])=>'<button class="xb xpt" onclick="xPin('+m+','+j+')"><b>'+esc(name)+'</b><small>'+esc((m!==z.m?maps[m].n+' ':'')+shortpos(maps[m].points[j]))+' ↗</small></button>').join('')+'</div>';
 h+=xSection('关联物品',z.items.map(id=>xItem(id)))+xH('结果与奖励')+'<p>'+esc(z.result)+'</p>';
 for(let j of z.loot)h+='<div class="xrow">'+xPoint(z.m,j,'容器 · '+shortpos(a.points[j]))+a.points[j].items.map(([name,num,t,c,raw,id])=>xItem(id,num,name)+(c?xN(c):'')).join('')+'</div>';
 if(z.loot.length)h+=xN('这里列出容器的配置清单，部分内容受剧情、扩展与检定影响。');
 h+=xSection('可能触发的战斗',xUnique(z.foes.map(j=>a.points[j].u)).map(id=>xUnit(id)));
 h+=xSection('关联对白与触发器',z.dlg.map(id=>xButton('d',id,esc(XA.d[id].who.slice(0,2).join('、')||XA.d[id].n)+' ↗')));
 if(i===27)h+=qClip(46);
 if(z.extra)h+='<div class="btip">'+xN(z.extra)+'</div>';
 if(z.src)h+='<p class="pzsrc">本机地图与物品配置　·　<a href="'+esc(z.src)+'" target="_blank" rel="noopener noreferrer">参考图文 ↗ '+esc(new URL(z.src).hostname)+'</a></p>';
 return h+'</div></details>'+xSection('同场机关',same.map(pzLink))
}

const ac=XA.classes,af=XA.feats,ae=XA.extras,heroes=XA.heroes,plans=XA.builds;
const acLab={Talent:'天赋',Skill:'技能',ActiveAbility:'能力',Attribute:'属性',CommonTalent:'通用天赋',PetKeystone:'使仆',PetUltimateAbility:'使仆绝技',UltimateUpgradeAbility:'英雄升级',AscensionTalent:'典范天赋',FirstCareerTalent:'一阶天赋',SecondCareerTalent:'二阶天赋',FirstCareerAbility:'一阶能力',SecondCareerAbility:'二阶能力',FirstOrSecondCareerTalent:'任一阶天赋',FirstOrSecondCareerAbility:'任一阶能力'};
const acRefs=['https://cixgaming.com/articles/rogue-trader-companion-builds/','https://www.freerpgportraits.com/guides/rogue-trader-best-builds.html'];
function aLink(url,t){return '<a class="xb" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(t)+' ↗</a>'}
function aVideo(id){
 let [key,n,t,d]=XA.videos[id-1];return '<div class="avid"><span>维维豆糕 · '+(id===46?'DLC 3 番外 · ':id>7?'第 '+(id-7)+' 期 · ':'角色篇 · ')+esc(n)+'　'+esc(d)+'</span> '+t.map(x=>aLink('https://www.bilibili.com/video/'+key+'/?t='+x,rtFmt(Math.floor(x/60))+':'+rtFmt(x%60))).join('')+srcPinNote(id-1)+'</div>'
}
function aNote(t,s){return '<div class="acard"><strong>'+esc(t)+'</strong><p>'+esc(s)+'</p></div>'}
const aHero=i=>heroes[plans[i].n],aName=s=>s==='格雷托'?'监察官 · 格雷托':s,aFirst=i=>aHero(i)?.c[0]||plans[i].c;
const aStore='rt-offline-builds-172-v1';let aDraft={},aStash=[],aMode=0;
try{let d=JSON.parse(localStorage.getItem(aStore)||'[]');if(Array.isArray(d))aStash=d.filter(aValid)}catch{}
function aLegal(c,o,i){let fixed=aHero(i)?.c[1];if(fixed)return [fixed];return Object.keys(ac).filter(k=>ac[k].t==='Two'&&k!=='格雷托'&&(ac[k].c.includes(c)||k==='监察官'&&/Psyker|Arbitrator/.test(o))&&!(k==='监察官'&&plans[i].n==='伊莉耶特'))}
function aValid(z){
 if(!z||z.v!==1||!Number.isInteger(z.i)||!plans[z.i]||typeof z.name!=='string'||z.name.length>100||typeof z.notes!=='string'||z.notes.length>12000||!XA.worlds.includes(z.w)||!XA.origins.includes(z.o)||!Object.hasOwn(ac,z.c)||ac[z.c].t!=='One'||aHero(z.i)&&aFirst(z.i)!==z.c||!aLegal(z.c,aHero(z.i)?.p.join(' ')||z.o,z.i).includes(z.d)||!Array.isArray(z.items)||z.items.length>12||z.items.some(i=>!Number.isInteger(i)||!XA.i[i])||!z.pick||typeof z.pick!=='object'||Array.isArray(z.pick))return false;
 return Object.entries(z.pick).every(([k,v])=>/^(?:[1-9]|[1-4]\d|5[0-5])-\d$/.test(k)&&Number.isInteger(v)&&af[v])
}
function aFresh(i){
 let b=plans[i],h=aHero(i);return {v:1,i,name:b.n+' · '+b.t,c:aFirst(i),d:b.d,w:XA.worlds[[0,3,1][i]||0],o:XA.origins[[0,2,7][i]||0],items:b.i.slice(),notes:'',pick:{}}
}
function aSchools(z,lv=56){
 let h=aHero(z.i),out=new Set(h?.school||[]),o=h?.p.find(s=>s.includes('Psyker'))||z.o;
 if(!h||h.p.some(s=>s.includes('Psyker'))){
  let school=XA.psy[XA.origins.indexOf(o.replace('_NoKEE',''))-7];if(school)out.add(school)
 }
 for(let [k,v] of Object.entries(z.pick))if(parseInt(k)<lv){
  let name=af[v][3];for(let p of XA.psy)if(name===p||name==='AscensionTalent44'+p.split('_')[0]+'Feature')out.add(p)
 }
 return [...out]
}
function aMin(z,j){
 let m=af[j][3].match(/^PsyRating([1-4])$/),h=aHero(z.i);
 return m?10*Number(m[1])-((h?h.p.join(' '):z.o).includes('SanctionedPsyker')?6:1):af[j][5]
}
function aReq(i){
 let o=XA.i[i];return [...XA.gearStats[i]||[],...(o.reqs||[]).filter(t=>!XA.gearStats[i]||!/^力量 ≥|^敏捷 ≥/.test(t))].join('　·　')
}
function aAudit(z,slots){
 let alerts=[],known=new Set(),schools=aSchools(z);
 for(let r of slots){
  for(let j of r.f)known.add(af[j][3]);
  for(let s of r.slots){
   if(s.v==null)continue;let [n,d,p,id,rank]=af[s.v],label='第 '+r.l+' 级「'+n+'」';
   if(!s.preset){
    if(r.l<aMin(z,s.v))alerts.push(label+'至少需要 '+aMin(z,s.v)+' 级。');
    else if(!s.list.includes(s.v))alerts.push(label+'不在当前栏位，检查已选学派或路线。');
    if(known.has(id)&&rank===1&&!['Attribute','Skill'].includes(s.type))alerts.push(label+'已在前面取得，请检查重复选择。');
    if(/^PsyRating[2-4]$/.test(id)&&!known.has('PsyRating'+(Number(id.slice(-1))-1)))alerts.push(label+'需要先取得上一级灵能者天赋。')
   }
   known.add(id)
  }
 }
 let equip=z.items.map(j=>aReq(j)?'<li>'+xItem(j,0,XA.i[j].n)+'　'+esc(aReq(j))+'</li>':'').join('');
 return '<details class="agloss" '+(alerts.length?'open':'')+'><summary>搭配检查 · '+(alerts.length?alerts.length+' 处需核对':'查看装备与前置条件')+'</summary>'+
  (alerts.length?aNote('需要检查',alerts.join(' ')):'')+(schools.length?xN('已规划的学派　'+schools.map(k=>ae[k].n).join('、')+'。新增学派的候选能力从下一等级起列出。'):'')+
  (equip?'<ul>'+equip+'</ul>':'')+xN('检查职业栏位、部分等级门槛、学派及重复选择。装备为候选清单，属性最终值、剧情许可、种族与互斥条件请在游戏里确认。没有提示也可能无法装备或升级。')+'</details>'
}
function aSlots(z){
 let h=aHero(z.i),pool=[...(h?.p||[z.w,z.o,...(z.o.includes('SanctionedPsyker')?['SanctionedPsyker_Occupation_Biomancer_NoKEE']:[])]),'BaseCharacterFeatures','ShieldTalentsList_Feature'];
 let ar=[],lv=0,cs=[z.c,z.d,'典范'],train=Object.entries({...h?.f,...z.pick}).filter(([k,v])=>XA.authors.train[v]);
 cs.forEach((k,t)=>ac[k].r.forEach(([f,groups])=>{
  ++lv;let l=lv,preset=l<=(h?.l||0),school=aSchools(z,l);
  let slots=groups.map((g,j)=>{
   let key=l+'-'+j,candidates=[],type=g.replace(/^(FirstOrSecond|First|Second)Career/,'').replace(/^Ability$/,'ActiveAbility');
   let from=g.startsWith('FirstOrSecond')?[z.c,z.d]:g.startsWith('First')?[z.c]:g.startsWith('Second')?[z.d]:[k];
   for(let v of from)candidates.push(...(ac[v].p[type]||[]));
   for(let q of [...pool,...school]){let e=ae[q]?.p;if(e)candidates.push(...(e[g]||(!g.includes('Career')?e[type]:[])||[]))}
   if(type==='Attribute'||type==='Skill')for(let [p,v] of train)if(parseInt(p)<l)candidates.push(...(XA.authors.train[v][type]||[]));
   return {key,g,type,list:xUnique(candidates).filter(v=>preset||l>=aMin(z,v)&&!school.includes(af[v][3])),v:preset?h.f[key]:z.pick[key],preset}
  });
  ar.push({k,t,l,f,slots,preset})
 }));return ar
}
function aSuggest(z){
 let b=plans[z.i],used=new Set(),counts={},path=z.c===aFirst(z.i)&&z.d===b.d,rounds=aSlots(z);
 for(let r of rounds){
  r.f.forEach(j=>used.add(af[j][0]));
  for(let slot of r.slots){
   let {key,v,g,type,list,preset}=slot;
   let stat=type==='Skill'||type==='Attribute',order=stat?(type==='Skill'?b.s:b.a.map(n=>n+'进阶')):path?[...b.want[r.t],...(r.t===2?b.want.slice(0,2).flat():[])]:[];
   if(!preset&&v==null){
    if(z.i===4&&path&&({36:['防御衰退','火力增幅'],37:['爆破','缠斗训练'],38:['弹道技能进阶','基础技能：爆破'],39:['急速冲刺','爆破'],40:['连续暴击','首选目标']})[r.l])order=[({36:['防御衰退','火力增幅'],37:['爆破','缠斗训练'],38:['弹道技能进阶','基础技能：爆破'],39:['急速冲刺','爆破'],40:['连续暴击','首选目标']})[r.l][Number(key.slice(-1))],...order];
    if(stat&&!(z.i===4&&path&&r.l>=36&&r.l<=40))order=order.slice().sort((a,b)=>(counts[r.t+a]||0)-(counts[r.t+b]||0));
    for(let n of order){
     if(stat?(counts[r.t+n]||0)>=2:used.has(n))continue;
     let j=list.find(j=>af[j][0]===n&&!(/^PsyRating[2-4]$/.test(af[j][3])&&!used.has(af.find(f=>f?.[3]==='PsyRating'+(Number(af[j][3].slice(-1))-1))?.[0])));
     if(j!=null){z.pick[key]=v=j;break}
    }
   }
   if(v!=null){let n=af[v][0];used.add(n);counts[r.t+n]=(counts[r.t+n]||0)+1}
  }
 }
 return z
}
function aSelect(k,arr,v,lab=x=>x,disable=false){return '<select aria-label="'+k+'" data-ak="'+k+'" onchange="aChange(this)" '+(disable?'disabled':'')+'>'+arr.map(x=>'<option value="'+esc(x)+'" '+(v===x?'selected':'')+'>'+esc(lab(x))+'</option>').join('')+'</select>'}
function aLibrary(){
 return '<div class="astore"><div class="xrow"><b>本机方案 · '+aStash.length+'</b><button class="xb" onclick="$(\'aFile\').click()">导入 JSON</button><input hidden type="file" id="aFile" accept=".json,application/json" onchange="aImport(this)"></div><div id="acMsg" role="status"></div>'+aStash.map((z,j)=>'<div class="xrow"><button class="xb xlead" onclick="aLoad('+j+')">'+esc(z.name)+'　·　'+esc(plans[z.i].n)+' / '+aName(z.d)+'</button><button class="xb" onclick="aDownload('+j+')">导出</button><button class="xb" onclick="aRemove('+j+')">删除</button></div>').join('')+'</div>'
}
function aBuilds(){
 let info=xHead('王朝学院　/　01','角色构筑与生成器 · Build','选择角色，沿升级表调整方案。每一套都能另存、导出和重新导入。')+aLibrary()+
 '<details class="agloss"><summary>如何从零搭一套队伍</summary>'+aNote('01　先确定谁完成击杀','六人可以分成指挥、承伤、爆发、破甲、控制和机动补位。示例用主角军官、阿贝拉德、阿洁塔、帕斯卡、卡西娅、海因里希。把运动、爆破、科技使用、劝说、警觉、医疗分给不同主力，避免拆队后没人通过检定。')+
 aNote('02　母星与出身提供额外选项','母星补基础特性，出身可能给职业以外的能力。主角先选装备门槛和检定职责，再定属性。武器技能管格斗，弹道技能管射击，感知克制闪避，意志影响许多灵能，社交支持指挥。')+
 aNote('03　1–15 级定循环，16–35 级选进阶，36–55 级补缺口','职业每级给固定能力或选项。原型天赋、通用天赋、主动能力、英雄升级分栏选择。典范阶段能回到前两阶补选。已有同伴的初始等级取自入队蓝图，剧情或版本会改变实际状态。')+
 '<div class="xrow">'+xButton('r',7,'战斗规则和计算示例')+aLink(acRefs[0],'CIX · 同伴路线核对')+aLink(acRefs[1],'主角职业组合')+'</div>'+xN('职业和效果按本机 1.7.2.2549。推荐是结合战斗分工重排的方案。角色视频只在下方所列时间点取样核对，剧情片段不能推出作者的全部加点。')+'</details>'+
 '<details class="agloss"><summary>查职业与可转路线</summary>'+Object.entries(ac).filter(([k])=>k!=='格雷托').map(([k,v])=>aNote(k+(v.t==='One'?'　→　'+aLegal(k,'',0).join(' / '):''),v.d)).join('')+xN('监察官另有法务官及灵能出身分支。刀锋舞者、行刑者、监察官、狂信徒等须留意对应扩展。')+'</details>';
 let rows=plans.map((v,i)=>[()=>'<button class="acHero" onclick="xShow(\'g'+i+'\')"><small>'+esc(v.t)+'</small><strong>'+esc(v.n)+'</strong><span>'+aFirst(i)+' → '+aName(v.d)+' → 典范</span><small>'+v.a.join(' · ')+'</small></button>',[v.n,v.t,aFirst(i),v.d,v.a,...v.want.flat(),...v.i.map(j=>XA.i[j].n)].join(' '),i<3?1:i<13?2:i<17?3:4]);
 return info+xList(rows,'输入同伴、职业、天赋或装备查方案',['全部','主角','本篇','扩展','隐藏同伴 · 剧透'])
}
function aFeat(v){let [n,d,p,id]=af[v];return '<details class="afeat"><summary>'+esc(n)+'</summary>'+xN(d||'此栏记录升级选择，实际效果见游戏升级界面。')+(p?xN('涉及前置　'+p):'')+'<small>'+esc(id)+'</small></details>'}
function aEditor(i){
 aMode=i;let b=plans[i],z=aDraft[i]??=aSuggest(aFresh(i)),h=aHero(i),legal=aLegal(z.c,h?.p.join(' ')||z.o,i),slots=aSlots(z),pending=slots.flatMap(r=>r.slots).filter(o=>!o.preset&&o.v==null).length;
 let guide=b.want.map((w,j)=>'<div class="apriority"><small>'+['入门 / 已有','进阶','典范补选'][j]+'</small>'+w.map(n=>af.findIndex(q=>q?.[0]===n)).filter(v=>v>=0).map(aFeat).join('')+'</div>').join('');
 let out=xHead('路线 '+rtFmt(i+1)+'　/　'+b.n,b.t,aFirst(i)+' → '+aName(b.d)+' → 典范　·　'+b.a.join(' › '))+'<div class="xrow">'+xButton('r',6,'全部构筑')+xButton('r',7,'战斗手册')+'<button class="xb xlead" onclick="aFocus(\'aMaker\')">编辑升级方案 ↓</button></div>'+aNote('回合示例',b.turn)+aNote('使用条件',b.warn)+(b.vid?aVideo(b.vid):'')+'<details class="agloss" open><summary>推荐顺序 · 点名称查看效果</summary>'+guide+xN('推荐顺序保留原路线。换职业后请在下方重新挑选匹配的能力。')+'</details>'+
 '<div id="aMaker">'+xH('构筑生成器')+'<div class="agrid"><label>方案名称<input maxlength="100" id="aName" value="'+esc(z.name)+'" oninput="aDraft[aMode].name=this.value"></label>'+
 (h?'<label>母星与出身<span>'+esc(h.b.join(' · '))+'</span></label>':'<label>母星'+aSelect('w',XA.worlds,z.w,k=>ae[k].n)+'</label><label>出身'+aSelect('o',XA.origins,z.o,k=>ae[k].n)+'</label>')+
 '<label>一阶职业'+aSelect('c',Object.keys(ac).filter(k=>ac[k].t==='One'),z.c,k=>k,!!h)+'</label><label>二阶职业'+aSelect('d',legal,z.d,aName,legal.length===1)+'</label></div>'+
 (h?xN('入队预置至 '+h.l+' 级。按游戏预设的选取优先级展示，实际已学项目请对照存档。'):'<details class="agloss"><summary>母星与出身效果</summary>'+[z.w,z.o].map(k=>aNote(ae[k].n,ae[k].d)).join('')+'</details>')+
 xN('推荐只预填与路线匹配的重点栏位。选择新学派后，下一等级起可挑选相应能力。更换母星、出身或职业时清空相应阶段的自选项，预置栏保留。')+aAudit(z,slots)+
 '<div class="xrow"><b>备选装备</b>'+z.items.map((v,j)=>'<span>'+xItem(v,0,XA.i[v].n+(v===400?' · Fire':v===401?' · Fury':''))+'<button class="xb" aria-label="移除备选" onclick="aDraft[aMode].items.splice('+j+',1);aRefresh()">−</button></span>').join('')+(z.items.length<12?'<button class="xb" onclick="aPicker(\'gear\')">＋ 查装备</button>':'')+'</div><textarea id="aNotes" maxlength="12000" placeholder="记录装备门槛、属性分配、换装策略和队友…" oninput="aDraft[aMode].notes=this.value">'+esc(z.notes)+'</textarea>'+
 '<div class="atools xrow"><button class="xb xlead" id="aSave" onclick="aSave()">保存方案</button><button class="xb" id="aExport" onclick="aDownload()">导出 JSON</button><button class="xb" onclick="aSuggest(aDraft[aMode]);aRefresh()">按推荐补空位</button><button class="xb" onclick="aClear()">清空自选</button><small>待选 '+pending+' 栏</small></div>'+xN('同名同角色保存时更新原方案。改名后保存另一份。浏览器的数据可能随文件位置、隐私模式或清理设置丢失，请导出备份。')+aLibrary();
 let seen=new Set();for(let t=0;t<3;t++){
 let k=[z.c,z.d,'典范'][t];
 out+='<details class="agloss aranks" '+((h?.l||0)<[15,35,55][t]?'open':'')+'><summary>'+['01–15','16–35','36–55'][t]+'　'+aName(k)+'</summary>'+xN(ac[k].d)+slots.filter(r=>r.t===t).map(r=>'<div class="arank"><b>'+rtFmt(r.l)+(r.preset?'<small>预置</small>':'')+'</b><div>'+r.f.map(j=>'<div class="apriority"><small>固定</small>'+aFeat(j)+'</div>').join('')+r.slots.map(s=>{
 let dupe=s.v!=null&&seen.has(s.v)&&!['Attribute','Skill'].includes(s.type);seen.add(s.v);
 return '<div class="apriority"><small>'+acLab[s.g]+'</small>'+(s.v!=null?aFeat(s.v):r.preset?'按入队状态':'')+(dupe?'<small>重复，请核对</small>':'')+(r.preset?'':'<button class="xb" data-pick="'+s.key+'" onclick="aPicker(\''+s.key+'\')">'+(s.v!=null?'更换':'＋ 选择')+'</button>')+'</div>'}).join('')+'</div></div>').join('')+'</details>'
 }
 return out+'</div>'
}
function aFocus(id){let el=$(id);if(el?.tagName==='DETAILS')el.open=true;el?.scrollIntoView({block:'start'})}
function aRefresh(msg=''){
 let y=$('xscroll').scrollTop,op=[...document.querySelectorAll('#xcontent .agloss')].map(d=>d.open);$('xcontent').innerHTML=aEditor(aMode);
 [...document.querySelectorAll('#xcontent .agloss')].forEach((e,i)=>{if(op[i]!=null)e.open=op[i]});$('xscroll').scrollTop=y;$('acMsg').textContent=msg
}
function aChange(el){
 let z=aDraft[aMode],k=el.dataset.ak;if(z[k]===el.value)return;
 let start=k==='d'?16:1;
 if(Object.keys(z.pick).some(x=>parseInt(x)>=start)&&!confirm('变更将清空 '+start+' 级起的自选栏位，已保存的版本会保留。继续吗？')){el.value=z[k];return}
 z[k]=el.value;let opts=aLegal(z.c,aHero(z.i)?.p.join(' ')||z.o,z.i);if(!opts.includes(z.d))z.d=opts[0];for(let x in z.pick)if(parseInt(x)>=start)delete z.pick[x];aRefresh()
}
function aClear(){if(confirm('清空当前草稿的自选栏位？已保存的版本和预置栏保留。')){aDraft[aMode].pick={};aRefresh()}}
let aChoice=null;
function aPicker(key){
 let z=aDraft[aMode],s=aSlots(z).flatMap(r=>r.slots).find(t=>t.key===key),gear=key==='gear';
 let root=document.createElement('div');root.id='apick';root.innerHTML='<div><div class="xrow"><b>'+(gear?'选择备选装备':parseInt(key)+' 级 · '+acLab[s.g])+'</b><button class="xb" onclick="aClosePick()">取消</button>'+(gear?'':'<button class="xb" onclick="aSet(-1)">留空</button>')+'</div><input id="aQuery" type="search" placeholder="按名称或效果搜索" oninput="aDraw()"><div id="aFound"></div></div>';
 aChoice={key,gear,s,arr:gear?XA.i.map((o,i)=>i).filter(i=>!z.items.includes(i)&&/武器|护甲|手套|饰品|盾牌|消耗品|头部|肩部|足部|颈部|协议|机械附肢|植入物/.test(XA.i[i].t)):s.list};$('xcontent').append(root);aDraw();$('aQuery').focus()
}
function aDraw(limit=45){
 let {arr,gear}=aChoice,t=$('aQuery').value.trim().toLowerCase(),z=aDraft[aMode],pref=plans[z.i].want.flat();
 let list=arr.filter(j=>(gear?[XA.i[j].n,XA.i[j].key,XA.i[j].d,XA.i[j].t,aReq(j)]:af[j]).join(' ').toLowerCase().includes(t));
 if(!gear)list.sort((a,b)=>+pref.includes(af[b][0])-+pref.includes(af[a][0]));
 $('aFound').innerHTML=list.slice(0,limit).map(j=>{let o=XA.i[j],[n,d,p,id]=gear?[o.n,o.d,[o.t,aReq(j)].filter(Boolean).join('　'),o.key]:af[j];return '<button class="aopt" onclick="aSet('+j+')"><b>'+esc(n)+'</b>　<small>'+esc(id)+'</small><div>'+esc(d||'')+'</div>'+(p?'<small>'+(gear?'':'涉及前置　')+esc(p)+'</small>':'')+'</button>'}).join('')+(list.length>limit?'<button class="xb" onclick="aDraw('+(limit+60)+')">加载更多</button>':!list.length?xN('没有匹配项。'):'')
}
function aClosePick(){$('apick')?.remove();aChoice=null}
function aSet(j){let z=aDraft[aMode];if(aChoice.gear)z.items.push(j);else if(j<0)delete z.pick[aChoice.key];else z.pick[aChoice.key]=j;aClosePick();aRefresh()}
function aPersist(arr){
 try{localStorage.setItem(aStore,JSON.stringify(arr));aStash=arr;return true}catch{$('acMsg').textContent='保存受限，请用 JSON 导出备份。';return false}
}
function aSave(){
 let z=aDraft[aMode];z.name=z.name.trim();if(!z.name||!aValid(z)){$('acMsg').textContent='请检查方案名称与路线。';return}
 if(aPersist([structuredClone(z),...aStash.filter(t=>!(t.name===z.name&&t.i===z.i))]))aRefresh('已保存在当前浏览器　'+z.name)
}
function aLoad(j,z=aStash[j]){if(aDraft[z.i]&&JSON.stringify(z)!==JSON.stringify(aDraft[z.i])&&JSON.stringify(aSuggest(aFresh(z.i)))!==JSON.stringify(aDraft[z.i])&&!aStash.some(o=>JSON.stringify(o)===JSON.stringify(aDraft[z.i]))&&!confirm('用这份方案替换当前路线的草稿吗？'))return;aDraft[z.i]=structuredClone(z);xShow('g'+z.i);aFocus('aMaker')}
function aRemove(j){if(confirm('从浏览器删除已保存的「'+aStash[j].name+'」吗？')&&aPersist(aStash.filter((_,i)=>i!==j))){if(xCurrent==='r6')xShow('r6');else aRefresh()}}
function aDownload(j){let z=j==null?aDraft[aMode]:aStash[j],a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(z,null,2)],{type:'application/json'}));a.download=z.name.replace(/[\\/:*?"<>|]/g,'_')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
async function aImport(el){try{let file=el.files[0];if(!file)return;if(file.size>250000)throw Error();let z=JSON.parse(await file.text());if(!aValid(z))throw Error();let slots=aSlots(z).flatMap(r=>r.slots);if(!Object.entries(z.pick).every(([k,v])=>slots.some(s=>!s.preset&&s.key===k&&s.list.includes(v))))throw Error();aLoad(0,z);$('acMsg').textContent='已导入草稿。请核对后保存。'}catch{$('acMsg').textContent='无法导入。请选择由本版生成器导出的有效 JSON。'}finally{el.value=''}}

const legs=XA.windows,seqAll=legs.flatMap(v=>v[3]),lMap=new Map(legs.flatMap(([c,t,d,a],i)=>a.map(k=>[k,i]))),questAt=new Map();
const qType=q=>XA.kind[q]||'支线', leg=k=>legs[lMap.get(k)],mapFor=k=>xMapNum.get(rtPg[Math.floor(k/100)].m[xStep(k).m]);
let routeFocus=null,layerSet=null;
const rMuted=new Set(rtGet('skipdlc',[])), rQuests=k=>[xStep(k).qid,...xStep(k).also],rActive=k=>!rMuted.has(qType(xStep(k).qid));
function rToggle(c,on){
 if(on)rMuted.delete(rtCh[c].k);else rMuted.add(rtCh[c].k);
 rtPut('skipdlc',[...rMuted]);
 let prev=[...document.querySelectorAll('#xcontent details[id^="routeCh"][open]')].map(e=>e.id),y=$('xscroll').scrollTop;
 $('xcontent').innerHTML=rIndex();document.querySelectorAll('#xcontent details[id^="routeCh"]').forEach(e=>e.open=prev.includes(e.id));$('xscroll').scrollTop=y;
 document.querySelectorAll('.xstep .rnext').forEach(el=>{let k=+el.closest('.xstep').id.slice(5);el.outerHTML=rNext(k)});
 document.querySelectorAll('.xstep .qside').forEach(el=>{let next=qSide(+el.dataset.qstep),host=el.parentElement;el.outerHTML=next;gwWalk(host.querySelector('.qside'),'k'+el.dataset.qstep)});
 let el=document.querySelector('.rnav');if(el&&rtIdx>=0){el.outerHTML=rIntro(rtPg[rtIdx]);gwWalk(document.querySelector('.rnav'),'h'+rtIdx)};gwPanel($('xcontent'))
}
function rSwitches(){return '<div class="rSwitch"><strong>纳入推荐路线</strong>'+rtCh.slice(6,10).map((c,i)=>'<label><input type="checkbox" '+(rMuted.has(c.k)?'':'checked')+' onchange="rToggle('+(6+i)+',this.checked)">'+esc(c.t)+'</label>').join('')+'</div>'+xN('开关只改变章节路线和“接着走”。未勾选的扩展仍可在目录和全书检索中查阅。')}
function selectJourney(k){xHide();if(!document.body.classList.contains('reading')||rtIdx!==Math.floor(k/100))rtGoto(Math.floor(k/100));rPick(k);$('xstep'+k)?.scrollIntoView({block:'start'})}
function rbtn(k,t='',cls=''){return '<button class="xb '+cls+'" onclick="selectJourney('+k+')">'+esc(t||xStep(k).t)+' ↗</button>'}
function rPick(k,show=false){
 if(Math.floor(k/100)!==rtIdx)return;
 document.querySelectorAll('.xstep.follow').forEach(e=>e.classList.remove('follow'));$('xstep'+k)?.classList.add('follow');
 rtChoose(xStep(k).m,k);
 if(show&&innerWidth<=780)$('rtRef').scrollIntoView({block:'start'})
}
function rPins(a){
 if(routeFocus==null||mapFor(routeFocus)!==xMapNum.get(a.id))return rtPg[rtIdx].pins.filter(p=>p[0]===a.id);
 let s=xStep(routeFocus),j=xUnique([...s.focus,...s.near.map(r=>r[0]),...s.leave||[]]);
 return j.map(i=>[a.id,i,a.points[i].n,1])
}
function rScope(a){
 if(routeFocus==null)return '';
 let s=xStep(routeFocus),k=routeFocus;
 return '<div class="phase"><b>第 '+rtFmt(k%100+1)+' 步　'+esc(s.phase)+'</b><div>'+(s.focus.length?'对应位置与邻近参考':'仅定位区域，未确定具体站位')+'</div><button class="xb xlead" onclick="rOpen('+k+')">打开本段场景 ↗</button> <button class="xb" onclick="rReturn('+k+')">回到这一步</button></div>'
}
function rReturn(k){$('xstep'+k)?.scrollIntoView({block:'start'})}
function rOpen(k,j=null){
 let s=xStep(k),m=mapFor(k),a=maps[m];if(j==null)j=s.focus[0]??null;
 $('xPanel').hidden=true;rtOpen(a.id,j);
 if(a.layers.length>1&&s.ls.length<a.layers.length&&(s.ls.length>1||s.focus.length)){
  layerSet=s.ls;layer=-2;layers();visible=available();if(j!=null&&visible.includes(j))selectPoint(j,true);else list()
 }
}
function routePin(m,j,title){
 let k=routeFocus;if(k!=null&&mapFor(k)===m&&xStep(k).ls.includes(maps[m].points[j].l))rOpen(k,j);else xPin(m,j)
}
function rStep(k){
 let s=xStep(k),m=mapFor(k),a=maps[m],q=s.qid;
 return '<div class="rmeta"><button class="xmap" onclick="rPick('+k+',true)">'+icon('map',13)+esc(a.n)+'　↗</button>'+rQuests(k).map(q=>'<button class="rquest" onclick="xShow(\'w'+q+'\')">'+qType(q)+' · '+esc(rtQ[q].t)+'</button>').join(' ')+(rtPg[Math.floor(k/100)].q.includes(String(q))?'<button class="gwLog" onclick="rtJumpQuest(\''+q+'\')">日志 ↓</button>':'')+'</div><div class="rpath"><b>怎么走</b>'+esc(s.travel)+'</div>'
}
function rNear(k){
 let s=xStep(k),m=mapFor(k),a=maps[m],ids=s.focus.filter(j=>a.points[j].k==='loot'),pts=s.focus.filter(j=>!['enemy','loot'].includes(a.points[j].k)&&!s.leave?.includes(j)).filter((j,i,arr)=>arr.findIndex(h=>a.points[h].n===a.points[j].n)===i).slice(0,4);
 const pin=(j,t)=>'<button class="xb xpt" title="'+esc(a.points[j].obj)+'" onclick="rOpen('+k+','+j+')">'+icon('focus',12)+esc(t)+'</button>';
 const spots=ids.map(j=>[j,0]).concat(s.near).map(([j,d])=>{
 let pt=a.points[j],goods=pt.items?.filter(r=>xOk(r[5]))||[];if(!goods.length)return '';
 return '<span>'+goods.slice(0,2).map(r=>xItem(r[5],r[1])).join('')+pin(j,(d?'距参考点约 '+d+' m':'定位')+(pt.when?.length||goods.some(r=>r[3])?' · 有条件':''))+'</span>'
 }).filter(Boolean);
 let near=spots.length?'<div class="xrow"><label>沿途查找</label>'+spots.join('')+'</div>':'';
 return (pts.length?'<div class="xrow"><label>地点</label>'+pts.map(j=>{
  let pt=a.points[j],txt=pt.n.replace(/^关联 · /,'').slice(0,22);
  if(xOk(pt.u)&&XA.u[pt.u]?.n)return '<span>'+gwButton(txt,['u'+pt.u])+' '+pin(j,'定位')+'</span>';
  if(pt.sub==='技能检定')return '<span>'+gwText(pt.n,'k'+k)+' '+pin(j,'定位')+'</span>';
  return pin(j,txt)
 }).join('')+'</div>':'')+near+(!s.focus.length?'<div class="xnote">当前仅定位到区域，按日志和路标前进。</div>':'')+((s.leave||[]).length?'<div class="xrow"><label>换区</label>'+s.leave.filter((j,i,arr)=>arr.findIndex(h=>a.points[h].n===a.points[j].n)===i).map(j=>pin(j,a.points[j].n)).join('')+'</div>':'')
}
function rNext(k){
 let seq=seqAll.filter(j=>j===k||rActive(j)),j=seq.indexOf(k),next=seq[j+1],prev=seq[j-1],alt={1900:1902,1901:1903,1902:2000,1903:2000};
 next=alt[k]??next;
 if(k===1901)prev=1802;
 let extra='',kind=next!=null?qType(xStep(next).qid):'';
 if(k===1802)extra=rbtn(1901,'另一条线 · 阿吉里亚斯');
 else if(k===1900)extra=rbtn(1901,'改走阿吉里亚斯线');
 else if(k===1901)extra=rbtn(1900,'改走伊莉耶特线');
 else if(kind&&kind!=='主线'&&kind!==qType(xStep(k).qid)){
  let resume=seq.slice(j+1).find(x=>qType(xStep(x).qid)==='主线');
  if(resume!=null)extra=rbtn(resume,'跳到主线 · '+xStep(resume).t)
 }
 return '<div class="rnext">'+(prev!=null?rbtn(prev,'上一步'):'')+extra+(next!=null?rbtn(next,'接着走 · '+(kind==='主线'?'':kind+' · ')+xStep(next).t,'xlead'):'')+'</div>'
}
function rIntro(p){
 let k=p.id*100,row=leg(k),extra=xUnique(p.steps.map((s,i)=>lMap.get(k+i)));
 return '<div class="rnav"><div class="xrow">'+xButton('r',8,'章节路线与任务','xlead')+xButton('r',6,'角色构筑')+xButton('r',16,'作者推荐')+xButton('r',7,'战斗手册')+'</div><b>'+esc(rtCh[row[0]].k+'　'+row[1])+'</b><p>'+esc(row[2])+'</p><details><summary>展开顺路任务与转场'+(p.vid?.length?' · 视频对照':'')+'</summary>'+extra.map(i=>routeCard(i,p.id)).join('')+(p.vid||[]).map(aVideo).join('')+xN('沿途查找按同一阶段附近容器的水平直线距离筛选，可能隔墙、要检定或受任务条件限制。地图按步骤选择相关场景，点位包含备选分支。')+'</details></div>'
}
function routeCard(i,cur=-1){
 let [c,t,d,ks]=legs[i];ks=ks.filter(rActive);if(!ks.length)return '';
 return '<div class="leg">'+(cur<0?'<small>'+rtCh[c].k+' · '+rtFmt(i+1)+'</small><strong>'+esc(t)+'</strong><p>'+esc(d)+'</p>':'')+ks.map(k=>{
  let s=xStep(k),m=maps[mapFor(k)],q=s.qid;
  return '<button '+(Math.floor(k/100)===cur?'class="sel"':'')+' onclick="selectJourney('+k+')"><small>'+esc(qType(q))+'</small><span>'+esc(s.t)+'</span><em>'+esc(m.n)+'</em></button>'
 }).join('')+'</div>'
}
function rIndex(){
 let h=xHead('航行目录　/　按剧情插入扩展','章节路线与任务','先按推荐顺序走，出现限时求援时优先跳转。角色入队、航行次数、扩展开关和已作选择会改变实际顺序。未启用的扩展、尚未触发的请求与互斥分支可以跳过。')+
 '<div class="xrow">'+rtCh.slice(0,6).map((c,i)=>'<button class="xb" onclick="aFocus(\'routeCh'+i+'\')">'+c.k+'</button>').join('')+'<button class="xb xlead" onclick="aFocus(\'routeQ\')">按任务查找 ↓</button></div>'+
 qReviewPanel()+rSwitches()+'<details class="agloss"><summary>视频索引与资料边界 · 7 期角色 / 38 期流程 / 两期番外 / 工具篇</summary>'+xButton('r',16,'作者推荐与完整视频索引')+''+xN('维维豆糕合集。第 16–38 期与陈列馆番外逐条打开，抽看能正常加载的画面、内嵌字幕，参考作者说明。部分片段未能加载，未逐分钟看完，未核对口播。时间点供回看。攻略按当前安装版重排，举例路线可选。Neoseeker 分篇与本机数据在每节末尾对照，未逐图验证全部页面。')+srcClips()+'</details>';
 rtCh.slice(0,6).forEach((c,i)=>{
 let inds=legs.map((r,j)=>j).filter(j=>legs[j][0]===i),all=inds.flatMap(j=>legs[j][3]).filter(rActive),qs=xUnique(all.flatMap(rQuests).filter(q=>q&&!rMuted.has(qType(q))));
 h+='<details id="routeCh'+i+'" class="agloss" '+(leg(Math.max(0,rtIdx)*100)[0]===i?'open':'')+'><summary>'+c.k+'　'+esc(c.t)+'　·　'+all.length+' 步</summary>'+['主线','支线','同伴','扩展'].map(t=>xSection(t,qs.filter(q=>t==='扩展'?qType(q).startsWith('DLC'):qType(q)===t).map(q=>'<span class="gwPair">'+xButton('w',q,esc(rtQ[q].t))+rbtn(all.find(k=>rQuests(k).includes(q)),'步骤')+'</span>'))).join('')+inds.map(j=>routeCard(j)+qChips(j)).join('')+'</details>'
 });
 let cats=qCats,entries=[];
 for(let [q,o] of Object.entries(rtQ)){
  let notes=rtPg.filter(p=>p.q.includes(q)),ks=seqAll.filter(k=>rQuests(k).includes(q)),more=notes.filter(p=>!ks.some(k=>Math.floor(k/100)===p.id)),chs=xUnique([...ks,...more.map(p=>p.id*100)].map(k=>rtCh[leg(k)[0]].k)),kind=qType(q);
  entries.push([()=>'<details class="agloss"><summary>'+esc(kind+'　'+o.t)+'<small>　'+chs.join(' / ')+'</small></summary>'+xButton('w',q,'查看任务详情 ↗','xlead')+xN(o.en)+xSection('推进步骤',ks.map(k=>rbtn(k)))+xSection('相关章节与日志',more.map(p=>rbtn(p.id*100,p.t)))+'<ol>'+o.o.map(([t])=>'<li>'+esc(t)+'</li>').join('')+'</ol></details>',[o.t,o.en,kind,...chs,...notes.map(p=>p.t),...o.o.map(o=>o[0])].join(' '),cats.indexOf(kind)])
 }
 qSearch(entries,cats);
 return h+'<div id="routeQ">'+xH('全书任务检索')+xN('“推进步骤”列出直接目标和本步可同时推进的委托。跨章与并行任务可从“相关章节与日志”查看。分类按攻略用途整理。新增条目可点标题查看分步路线。选择“可接传闻”查看本次核实的四条消息。旧版与未接入条目在资料库历史档案中单列。')+'</div>'+xList(entries,'搜章节、任务名、英文名或目标',cats)
}
function watchSteps(){
 let sc=$('rtScroll');let lock=false;sc.addEventListener('scroll',()=>{
  if(lock||innerWidth<=780||!document.body.classList.contains('reading'))return;lock=true;
  requestAnimationFrame(()=>{lock=false;if(!document.body.classList.contains('reading'))return;
   let y=sc.getBoundingClientRect().top+Math.min(150,sc.clientHeight*.3),el=[...sc.querySelectorAll('.xstep')].find(e=>{let b=e.getBoundingClientRect();return b.top<=y&&b.bottom>y});
   if(el){let k=+el.id.slice(5);if(k!==routeFocus)rPick(k)}
  })
 },{passive:true})
}
watchSteps();

const lessons=[
['怎样安排第一轮','看先攻条，再看敌人。优先处理即将行动、能扫到多人或能引起连锁控制的敌人。先为射手留一条斜线，再把前排放到能堵住过道而不挡枪的位置。','地面战会把角色分为每组 2 至 4 人的行动组，双方交替。先攻参考敏捷加值＋一半感知加值＋1 至 10 的随机数，先动组依据平均先攻比较。属性加值通常看十位，例如敏捷 43 对应 4。部分职业另有先手规则。','演练　看敌方第一组。能在其出手前打倒狙击手就集中火力，否则先找全身掩体，避免把三个人摆在一个扇面内。','InitiativeGlossary'],
['行动点、移动点与攻击次数','把 AP、移动点和本回合攻击次数分开记。回合开始恢复行动与移动资源。默认多数角色只有一次攻击，AP 有剩余仍可能无法再开枪。近身、换位、装填和治疗要提前预算。','地面直行一格通常花 1 移动点，斜走一格花 2。普通攻击会限制之后的常规移动，先站位再出手。查看技能写的是恢复移动、额外攻击，还是给予额外回合。离开敌人近战威胁区或在其中执行某些动作会触发借机攻击。','示例　4 AP 的回合，假设增益 1、射击 2、治疗 1，三项正好用完。即便改为两次 2 AP 射击，仍要先找到解除攻击上限的来源。','ActionPoints MovementPoints AttacksPerTurn AttackOfOpportunityFullGlossary'],
['单发、掩体与暴击','普通单发基础命中为 30＋弹道技能，按百分比读。超出有效射程通常减半，有效射程通常是最大射程的一半。非必中远程攻击通常上限 95%。检定成功后仍要过闪避与掩体。','半身掩体默认掩护 35%，全身 60%，受难度和状态修正。普通远程基础暴击率 10%，近战 0%，正常暴击伤害为 150%。有 10% 暴击率也要先命中，别把它加到命中率上。','若射手弹道 50，基础命中 80%。对方敏捷 40，射手感知 35，基础闪避 35%。再有半掩体，按三次简化独立检查估算，直击约为 0.80 × 0.65 × 0.65 ≈ 34%。换角度绕掉掩体能明显改善结果。','HitSequenceGlossary SingleRangedAttacksGlossary MaxHitChance DetailsOfTheCoverGlossary CritChancesAndCritDamageGlossary'],
['连发、范围、误伤和过穿','连发按射速生成多条弹道。后坐力增加偏移，额外命中可收拢弹道。每条弹道先撞上谁就可能击中谁，敌我都算。整轮扫射通常只占一个攻击动作，不能把标为“每次攻击”的加成逐弹重复计算。','连发和范围使用不同标签。范围射击对区域内各目标分别判断，未命中仍可能产生通常 50% 的流弹伤害。闪避时可尝试移出范围，最多三格，角落里的敌人较难脱离。','单发通常不会误伤射手与目标之间的人，但脱靶、闪避、过度穿透都可能波及目标身后。带跳弹效果时还要考虑初始目标周边。让阿洁塔从侧面顺着敌人队列开火，绮贝菈再跳入。','BurstAttacksGlossary RangeAreaAttacksGlossary OverpenetrationFullGlossary RicochetFullGlossary'],
['近战、闪避与招架','近战主要看能否突破防御。持近战武器的防守者会同时尝试招架和闪避。招架基准约为 20＋防守武器技能＋招架加值－攻击武器技能－招架减免，另算近战优势。','闪避基准约为 30＋目标敏捷－攻击者闪避减免。远程通常用感知抵消，近战再加攻击者一半敏捷。感知有助于打中灵活的目标，单堆力量很难解决连续闪避。','连续近战通常共用首击的命中、防守结果。先由特工暴露弱点，再让近战队员连击。若敌人改为围攻后排，就保留能脱离威胁区的技能。','Parry DodgeGlossary MeleeAttacksGlossary'],
['伤害结算与装备取舍','先看固定偏转，再算护甲百分比。偏转穿透抵消固定值，穿甲抵消百分比，两种有效防御都不会被穿透降成负数。不同伤害标签、免疫、最低伤害和特定技能会改变实际结果。','示例　每发 20，偏转 5，护甲 50%，穿甲 10 个百分点。先减到 15，再按剩余 40% 护甲结算，理论上每发 9。相同总面板若拆成四发，每发都会遇到偏转。','对高速低甲目标优先补感知和射线。面对高偏转先找大单发或偏转穿透，面对高护甲先减甲再穿甲。可在下方修改参数，比较同一总伤害拆成多发后的结果。','DamageProtectionGlossary WarhammerArmourGlossary ArmourPenetration'],
['抗性、控制和持续伤害','先读目标状态与技能说明的检定种类。意志常抵抗恐惧和精神控制，坚韧常抵抗毒素与眩晕，敏捷用于避险、扑灭燃烧等。免疫会直接阻断指定效果，抗性检定仍有失败机会。','遇到机械敌人或首领，不要按外观推定免疫。打开敌人页核对明确防护和触发条件。行刑者要先确认流血、毒或燃烧实际挂上，再使用依赖这些状态的能力。','分辨行动失败与效果被抵抗。战斗日志若先出现命中，随后显示通过坚韧检定，再加命中帮助不大。可改打较低的一项抗性，或直接清掉这个目标。','ResistanceTest SkillTestsGlossary NegativeEffectTypesGlossary'],
['士气、决心与额外回合','队伍通常从 100 士气开始，范围 0 至 200。达到 175 可用英雄壮举，低于 25 可用带代价的背水一战。决心影响回合开始与击杀获得的士气，伤势会拖慢积累。','军官先给队友指挥之声，再使用「把它干掉！」。基础额外回合提供 2 AP、没有常规移动点，同一盟友每轮限一次，额外回合里不能继续套用给予额外回合的能力。提前装好弹比把回合给到空枪更重要。','若一名射手打倒杂兵就能跨过 175，先做这次确定击杀，再把关键技能用在尚未行动的强敌身上。背水一战要读负面说明，确保代价不会让下一轮断档。','MomentumWithDetailsGlossary Resolve ExtraTurn'],
['灵能、障壁恶化与亚空间','普通战斗障壁恶化通常从 0 开始。次要灵能通常加 1，主要灵能加 3，每轮开始回落 1。敌我双方的施法都要观察。达到 15 后，主要灵能可能招来亚空间的威胁。','游戏词条给出的基础危险几率为（10＋灵能等级＋障壁恶化程度）%。灵能异象另有自己的判定。合法灵能者的异象风险降低，伊迪拉作为非法灵能者要额外当心。','例如障壁已经 14，下一次大招要先看预览，不能因为当前低于 15 就保证安全。队友挤在灵能者旁边时，改用枪械、职业减益或修补现实。部分攻击型灵能也占攻击次数。','VeilThickness VeilDegradationGlossary PsychicPhenomena PerilsOfWarp PsykerPowersGlossary'],
['生命、伤势和治疗','临时生命适合在接敌前取得。常见难度下，单轮损失超过非临时生命上限的一半或触发陷阱，可能受新伤。失去意识还可能留下与最后一击有关的严重惩罚。','新伤尽量在三轮内用医疗包处理，拖成旧伤要额外做医疗检定。伤势通常累积到三处就会转为创伤，阈值按难度变化。返回虚空舰休整是可靠的清除办法。','把治疗道具分给至少两人，别让唯一医疗员倒下后无人救场。长地图每场结束先看伤势与决心，再开下一道门。','Injury Traumas WoundsAndTraumaGlossary'],
['队伍协作与三场实战','特工回合开始给视线内敌人加研究。自己攻击可消耗研究提高伤害，暴露弱点则牺牲层数降低目标闪避、招架和护甲。全队要打同一目标时，通常先削防更合算。','电驱修会的极光先看目标与护卫，星港的同名敌人另有独立配置。撤离战中首轮拉开队形，压制能覆盖多人或威胁穿梭机的火力，别让潜入后排的同伴落在扫射线上。','漂流舰先排气、开门、拆陷阱。进大教堂后让前排卡住机仆，射手选音阵头骨或控制者，确认免疫再投入持续伤害。用下方链接比对三场敌人。','CombatLogGlossary'],
['虚空舰战与地面战的区别','小型舰船往往更早行动。先看敌舰移动区，再看自己本回合必须到达的实色终点。无法随意刹停，先规划下一轮舰首朝向。','每个武器栏有独立开火弧和射程，命中与俄歇矩阵及敌方闪避有关。移动预览时检查舰首武器、侧舷武器能否先后获得射界，鱼雷群等小目标更难命中。','虚空护盾分四区独立吸收。集中打穿一面后继续从这个方向攻击。自身一面快见底时，把较完整的一面转向敌舰，别以为总能量充足就能保护破口。','SpaceBattleInitiativeGlossary SpaceBattleEndTurnGlossary SpaceBattleDamageGlossary FiringArcGlossary VoidshipShieldsGlossary']
];
const drills=[
['轮到军官时，两名队友都能攻击，选谁？','一名射手装满弹药但需要移动，另一名已经有清晰射线。若给予的额外回合不能移动，先让第二名射手解决即将行动的敌人。把移动、装弹和攻击分别算清，再交出指挥技能。'],
['单发和连发怎么换？','要救被围住的队友，先检查敌人背后有没有人。对面只剩一个威胁时，用单发争取精确击杀。敌人在狭长通道排成一列时，先让队友离开扇面，再沿通道连发。'],
['同为 60 点，为什么单发能打 33 点，三发却只打 27 点？','偏转 5、剩余护甲 40% 时，单发先扣一次 5，再保留 60%。三发要扣三次 5，合计多扣 10，乘上 60% 就相差 6 点。若额外效果按命中次数累计，把它另行计入。'],
['队伍士气 170，下一枪打谁？','先看行动条。若打掉残血敌人足以跨过 175，确认有队友能立刻使用合适的英雄壮举。若还差几点或无人能接上，就别为凑数放过一个下回合能控制全队的敌人。'],
['障壁接近阈值，又有同伴受伤怎么办？','先查看角色身上的新伤还剩几轮。若能用医疗包解决，就让医疗员先动，灵能者用武器或职业能力补位。确需施放主要灵能时，先拉开与同伴的距离，复核预览后的风险。'],
['一场伏击失利，重来前该改哪里？','先找到战斗日志里第一次让队伍失去主动的事件。若狙击手先动击倒军官，调整部署和掩体。若射手先动却全被闪避，先施加减益。每次只改变一项，下一次才看得出差异。']
];
function warManual(){
 let h=xHead('王朝学院　/　02','战斗系统手册','本机 1.7.2.2549 · 按游戏百科、职业效果与士气配置重写。示例省略难度、装备和特殊能力修正，实际以逐项战斗日志为准。')+'<div class="xrow">'+xButton('r',6,'按角色查构筑')+xButton('r',1,'核对敌人属性')+'<button class="xb" onclick="aFocus(\'calcBox\')">减伤试算 ↓</button></div><div class="warIndex">'+lessons.map((l,i)=>'<button onclick="aFocus(\'lesson'+i+'\')"><small>'+rtFmt(i+1)+'</small>'+esc(l[0])+'</button>').join('')+'</div>';
 return h+lessons.map(([n,a,b,c,keys],i)=>'<article class="lesson" id="lesson'+i+'"><small>作战条令　/　'+rtFmt(i+1)+'</small>'+xH(n)+'<p>'+esc(a)+'</p><p>'+esc(b)+'</p><div class="tip">'+esc(c)+'</div>'+
 (i%2?aNote(...drills[(i-1)/2]):'')+(i===5?calculator():i===9?xItem(237):i===10?'<div class="xrow">'+[803,901,1307].map(k=>xButton('b',k,esc(xStep(k).t))).join('')+'</div>':i===2?xItem(2045)+xItem(2260):'')+
 '<details class="agloss"><summary>游戏内核对词条</summary>'+keys.split(' ').filter(k=>XA.rules[k]?.[1]).map(k=>aNote(...XA.rules[k])).join('')+'</details><button class="xb" onclick="$(\'xscroll\').scrollTop=0">回目录 ↑</button></article>').join('')
}
function calculator(){
 return '<div id="calcBox"><b>偏转与护甲试算</b><div class="agrid">'+['每发伤害','命中发数','偏转','偏转穿透','护甲 %','穿甲 %'].map((t,i)=>'<label>'+t+'<input type="number" min="0" max="9999" value="'+[20,3,5,0,50,10][i]+'" oninput="warCalc()"></label>').join('')+'</div><output id="warResult">每发 9　·　命中 3 发合计 27　·　同总面板仅一发 33</output>'+xN('按每发已命中、无暴击的情况试算。显示未取整的理论值，省略特殊减伤。')+'</div>'
}
function warCalc(){let [d,n,p,b,a,c]=[...document.querySelectorAll('#calcBox input')].map(e=>Math.max(0,Math.min(9999,Math.trunc(+e.value||0)))),hit=v=>Math.max(0,v-Math.max(0,p-b))*Math.max(0,1-Math.max(0,a-c)/100);$('warResult').textContent='每发 '+hit(d).toFixed(2)+'　·　命中 '+n+' 发合计 '+(n*hit(d)).toFixed(2)+'　·　同总面板仅一发 '+hit(d*n).toFixed(2)}

const flagNames={
 TheodorasFate_Idira_cutscene_flag:'伊迪拉起身后的现场演出',TheodorasFate_AM_cutscene_flag:'首席战士遗体的调查演出',PlayerTookLetter:'已取走西奥多拉的信件',PlayerMoveToLocatorAndCamera_LC_Param:'调整角色站位与调查镜头',Prologue_Corruption:'序章选择接受异端的帮助',Prologue_Faith:'序章选择以信仰穿越火场',Prologue_Hope:'序章选择疏散船员',Prologue_OfficersDeckAgain:'返回军官甲板',Warrant_Combat:'授状大厅交火',CanStandUp:'允许起身',StellaRecruited:'已接受斯特拉同行',DLC4_BernartHatesStella:'贝尔纳特厌恶斯特拉',
 StellaDogmatic_counter:'斯特拉 · 教条倾向',StellaIconoclast_counter:'斯特拉 · 自由倾向',StellaHeretical_counter:'斯特拉 · 异端倾向',AttentionToStella_counter:'对斯特拉的关注',KillStella_counter:'处决斯特拉倾向',FreeStella_counter:'释放斯特拉倾向',Sororitas_Fire:'阿洁塔 · 烈焰',Sororitas_Fury:'阿洁塔 · 怒火',Sororitas_Humility:'阿洁塔 · 谦卑',PasqalLoyalCounter:'帕斯卡 · 忠诚',PasqalEgoCounter:'帕斯卡 · 自我',PasqalAmarnathCounter:'帕斯卡 · 阿玛纳特',IdiraHumanity:'伊迪拉 · 人性',IdiraEffectiveness:'伊迪拉 · 效率',Heinrix_Romance_Closeness:'海因里希 · 亲密',Heinrix_Romance_Devil:'海因里希 · 恋爱中的诱惑',Kibellah_Fanatic:'绮贝菈 · 狂热',Kibellah_Distortion:'绮贝菈 · 扭曲',Kibellah_Humility:'绮贝菈 · 谦卑',KibellahConcentration:'绮贝菈 · 专注',Jae_Shadow:'婕伊 · 暗影',Jae_Independent:'婕伊 · 独立',Jae_Approval:'婕伊 · 认可',Ulfar_Wulfen:'乌尔法 · 狼人',Ulfar_Chapter:'乌尔法 · 战团',Ulfar_Loner:'乌尔法 · 独行',NomosLearning_Faith:'诺莫斯观察到的教条选择',NomosLearning_Hope:'诺莫斯观察到的自由选择',NomosLearning_Corruption:'诺莫斯观察到的异端选择',YrlietPatienceCounter:'伊莉耶特 · 耐心',YrlietAwaken:'伊莉耶特 · 觉醒',PersuadeCassia:'说服卡西娅',PersuadeIdira:'说服伊迪拉',CassRomanceInsulted:'卡西娅 · 恋爱中受到冒犯',DL_Loop_counter:'展区循环轮次',DL_TimeloopPhase_counter:'展区当前阶段',DL_LariaClues_counter:'菈丽雅线索',DL_ExaltTrust_counter:'尊使的信任',HasFact:'拥有特性或职业',FlagUnlocked:'已开启标记',AnswerSelected:'已选回答',EtudeStatus:'剧情进度',LockControl:'暂时锁定操控',UnlockControl:'恢复操控'
};
Object.assign(flagNames,{
 DL_TraitorsConspiracy_Controller:'叛徒密谋',DL_SpysFirstMeet_Controller:'初见间谍',DL_Treason_counter:'展区 · 叛变计数',DL_MetSeberianInThisLoop_Controller:'本轮已见塞贝里安',DL_LariaPlan_counter:'菈丽雅的计划',DL_JuvennaSuspicionTraitor_Controller:'尤文娜对叛徒的怀疑',DL_BombsNoMore_Controller:'炸弹已耗尽',DL_BombsOnHQ_Controller:'指挥部的炸弹',DL_BombsOnMerovians_Controller:'针对梅洛维人的炸弹',DL_LariaDecision_Controller:'菈丽雅的决定',DL_ToldLariaAboutLoop_Controller:'已告诉菈丽雅循环的事',DL_JuvennaArrestedOrDead_Controller:'尤文娜被捕或死亡',DL_ConspiracyDenied_Controller:'已否认密谋',DL_LariaHasQuestion_Controller:'菈丽雅有疑问',DL_JuvennaAskToConvoy_Controller:'尤文娜要求护送',DL_VoxSecurityBreach_Controller:'音阵安全漏洞',DL_ExaltTurretsTrust_Controller:'尊使对炮塔的信任',DL_SeberianWithoutSword_Controller:'塞贝里安未持剑',DL_JuvennaAgentMask_Controller:'尤文娜的特工伪装',DL_SeberianDecision_Controller:'塞贝里安的决定',DL_KnowLariaCodePhrase:'掌握菈丽雅的暗号',DL_LariaPhraseLoopNumber:'获得暗号时的循环轮次',
 YrlietRomanceFailed:'伊莉耶特恋爱线中断',YrlietRomanceActive:'伊莉耶特恋爱进行中',Marazhai:'玛拉斋',JaeRomance:'婕伊的恋爱线',KibellahRomanceActive:'绮贝菈恋爱进行中',ArbitesRomance:'索罗蒙的恋爱线',CassiaRomanceFailed:'卡西娅恋爱线中断',StellaRomanceFailed:'斯特拉恋爱线中断',CassiaRomanceActive:'卡西娅恋爱进行中',StellaRomanceActive:'斯特拉恋爱进行中',HarlequinsFight:'与丑角交战',ShuttlesEvac:'穿梭机撤离',NomosEnemy:'诺莫斯敌对',HieronimusAlly:'希罗尼穆斯结盟',NomosDialogueSeen:'已看过诺莫斯对话',HieronimusDeadFootfall:'希罗尼穆斯死于落脚港',DargonusCeremony:'达戈努斯的典礼',SavedAtlas:'已救下阿特拉斯',JanusGovernorAttacked:'攻击加努斯总督',JanusRebelEliminated:'加努斯叛军已被消灭',ComissarPrisoner:'政委被俘',YdiraDead:'伊迪拉死亡',AeldariKilled:'艾达灵族遭到杀害',YrlietSeenEldarSkull:'已向伊莉耶特展示艾达灵族头骨',Pasqal_DementzAugment:'帕斯卡调查德曼兹的仿生部件',CassiaQ2RadicalLeaderDead:'卡西娅个人任务中的激进派首领死亡',ReavingTempestSpire_FinalFarseerDead:'尖塔最后的先知死亡'
});
for(let [n,t] of Object.entries({Cassia:'卡西娅',Heinrix:'海因里希',Argenta:'阿洁塔',Solomorne:'索罗蒙',Yrliet:'伊莉耶特',Jae:'婕伊',Marazhai:'玛拉斋',Idira:'伊迪拉',Kibellah:'绮贝菈',Pasqal:'帕斯卡',Abelard:'阿贝拉德',Ulfar:'乌尔法'})){
 flagNames['CanFind'+n]='可搜寻'+t;flagNames['Find'+n]='寻找'+t;flagNames[n+'Banished']=t+'被逐出队伍'
}
function plainScript(t){return String(t||'').replace(/[A-Za-z_][\w]*/g,w=>Object.hasOwn(flagNames,w)?flagNames[w]:w).replace(/ →\s*$/,'').replace(/不满足 已解锁 /g,'尚未解锁 ').replace(/ ∈ \[(-?\d+), \1\]/g,' 等于 $1')}
function aMeaning(a){
 let [t,,,node,it,checks]=a,[verb,v='']=t.split(' · '),key=v.split(' ')[0],s=plainScript(v),explain='',known=Object.hasOwn(flagNames,key)||/[\u4e00-\u9fff]/.test(v),heading=verb,label=verb+(v?' · '+s:'');
 let other=checks?.find(x=>x[1]&&!/^[A-Za-z0-9_]+$/.test(x[1].split('　')[0])&&/[\u4e00-\u9fff]/.test(x[1].split('　')[0]));
 let ops={'开启目标':'日志新增','完成目标':'日志完成','目标状态 失败':'目标失败','得到':'获得','移除':'失去','施加状态':'获得状态','新增特性':'新增特性','移除状态':'移除状态','播放过场':'现场演出','启动剧情':'开启剧情','结束剧情':'结束剧情','传送队伍':'前往','调整计数':'累计变化','锁定标记':'关闭标记','解锁标记':'开启标记'};
 if(ops[verb])heading=ops[verb];
 if(key==='TheodorasFate_Idira_cutscene_flag'){
  label=verb==='锁定标记'?'复位伊迪拉的调查镜头标记':'伊迪拉起身，现场演出继续';
  explain=verb==='锁定标记'?'若该标记还开着，本次调查会重新安排主角走位和镜头，随后关闭标记。下一次检查不会重复这段条件动作。':'伊迪拉啜泣着起身，提出可以感应凶手留下的痕迹。过场等待这个开关。这里把值设为 1，没有给人性、效率或好感加分。'
 }else if(key==='DL_Loop_counter'&&verb==='调整计数'){
  label='展区循环轮次 '+v.slice(key.length).trim();explain='以菈丽雅的暗号为例，后续对白会同时检查你是否知道暗号、当前轮次是否已晚于得到暗号的那一轮。'
 }else if(verb==='调整计数'){
  let val=v.slice(key.length).trim();label=(known?flagNames[key]||key:'剧情计数')+' '+val;
  explain=/^Stella(Dogmatic|Iconoclast|Heretical)/.test(key)?'后续会比较斯特拉的三条倾向。教条分支有一项检查要求教条不低于另两项。此处只改变她的倾向，主角信念要另看。':
  /^Sororitas_/.test(key)?'个人任务会比较烈焰、怒火、谦卑。烈焰判定要求它严格高于另外两项，单次加分不能保证取得某一版护甲。':
  /^Pasqal/.test(key)?'帕斯卡的选择会比较三条计数。例如部分自我分支要求自我高于阿玛纳特，且不低于忠诚。':
  /^Idira(Humanity|Effectiveness)/.test(key)?'后续重逢对白会比较人性与效率，还会检查她是否在队以及相关剧情进度。':
  /^NomosLearning/.test(key)?'记录诺莫斯从舰长行为中学到的倾向，与本次直接获得的信念点分开计算。':
  /^Ulfar_/.test(key)?'后续回答会比较狼人、战团与独行三个方向。只看这一项无法预判结局。':
  /^DL_/.test(key)?'属于达戈努斯展区的循环状态。推进轮次时留意其他计数是否同时被复位。':
  known?'这项数值在现有基础上改变。还要满足后续检查，才能看到对应分支。':'在现有数值上增减。具体用途需结合下方检查，无法单凭数值判断结局。'
 }else if(verb==='锁定标记'||verb==='解锁标记'){
  let on=verb==='解锁标记';label=(on?'启用':'停用')+(known?s.replace(/ = /,'，设为 '):/cutscene/i.test(key)?'过场开关':'剧情开关'+(on&&v.includes(' = ')?'，设为 '+v.split(' = ')[1]:''));
  explain=on?'记录该条件已经开启。赋值会覆盖旧值，开关状态与数值是两项判断。':'之后需要它已解锁的检查将无法通过，直到某处重新启用。不能据此断定数值已清零。'
 }else if(!known&&v&&['启动剧情','结束剧情','播放过场','传送队伍','施加状态','移除状态','新增特性'].includes(verb)){
  label=({'启动剧情':'启动一段剧情状态','结束剧情':'结束一段剧情状态','播放过场':'播放场景动作或镜头','传送队伍':'切换队伍位置','施加状态':'施加一项状态','移除状态':'移除一项状态','新增特性':'记录一项特性'})[verb];
  explain=XA.storyNotes?.[key]||(/剧情/.test(verb)?'后续可检查这段剧情是否正在进行或已经结束。尚未确认独立的长期影响。':'')
 }else if(v&&ops[verb])label=heading+' · '+s;
 if(/RomanceFailed$/.test(key)&&verb==='启动剧情')explain='这条分支会记下恋爱线中断。后续要求恋爱仍在进行的选项可能不再出现。是否离队另有判断。'
 if(other&&!explain&&/剧情|标记|计数/.test(verb))explain='后文可能检查此状态。';
 return {label,heading,explain,example:other?plainScript(other[1].split('　')[0]).slice(0,75):'',code:key,known}
}
function clearAction(a,r){
 let [t,c,p,node,it,checks]=a,m=aMeaning(a),condition=plainScript([p,c].filter(Boolean).join(' → '));
 return '<div class="xact cleanact"><div class="xres">'+(xOk(it)?xButton('i',it,esc(m.label)+' ↗','xgold'):esc(m.label))+'</div>'+(condition?'<div class="xreq">限于　'+esc(condition)+'</div>':'')+
 (m.explain?'<p>'+esc(m.explain)+'</p>':'')+(m.example?'<div class="xnote">一处后文检查　'+esc(m.example)+'</div>':'')+
 '<details class="acode" '+(!m.known&&m.code&&!m.example?'open':'')+'><summary>脚本依据 · '+esc(node)+'</summary><code>'+esc(t)+'</code>'+((p||c)?xN([p,c].filter(Boolean).join(' → ')):'')+'</details>'+xCheck(checks)+'</div>'
}
function diagIntro(ids){
 let h='';
 if(ids.includes(142))h+='<div class="dcase"><b>现场调查　/　西奥多拉之死</b><p>阿贝拉德看到遗体时，沉默、指认昆拉德、表示怀疑都能接到同一段伊迪拉起身的演出。要检查文件，先选择检查西奥多拉的尸体。</p><p>检查桌边碎片、阅读文件、请伊迪拉感应碎片这三项都会查看演出开关。首次满足时重排镜头并关掉它。取信和前往舰桥是分开的脚本动作。</p>'+xN('TheodorasFate_Idira_cutscene_flag = 1　·　Cue_0009 写入，WaitFlag 等待。Answer_0013 / 0014 / 0016 检查并锁定。没有发现该标记直接选择伊迪拉结局。')+'<div class="xrow">'+[0,5,6,7].map(j=>'<button class="xb" onclick="xInspect(142,'+j+')">'+esc(XA.d[142].rows[j].t)+'</button>').join('')+'</div></div>';
 if(ids.includes(140))h+=aNote('火海的选择','接受帮助、以信仰穿越火海、疏散人群三个选项互斥。分别给异端、教条、自由加 15，还会独立记录诺莫斯观察到的倾向。');
 if(ids.includes(1061))h+=aNote('区分招募和倾向','先看是否招募及是否开始「等待征兆」。后续还会按王朝世界的进度检查征兆。斯特拉的三个计数单列，和主角的信念不同。');
 return h
}
function compactEffects(a,r){
 let drop=a.filter(o=>o[0].startsWith('锁定标记 · DL_'));
 if(drop.length<6)return a.map(o=>clearAction(o,r)).join('');
 let keep=a.filter(o=>!drop.includes(o));
 return keep.map(o=>clearAction(o,r)).join('')+'<details class="agloss"><summary>展区循环 · 本轮关闭 '+drop.length+' 项标记</summary>'+xN('这些动作批量关闭旧轮次的条件，例如会面、投票或布防记录。锁定开关不一定把原数值清零。检查是否保留暗号时，还要看后文是否比较了获得暗号的轮次。')+drop.map(o=>clearAction(o,r)).join('')+'</details>'
}
function aPreview(a){
 let locks=a.filter(o=>o[0].startsWith('锁定标记 · DL_'));if(locks.length>=6)return (a.some(o=>o[0].includes('DL_Loop_counter +1'))?'展区进入下一轮，':'展区状态更新，')+'关闭 '+locks.length+' 项标记'+(a.some(o=>o[0].startsWith('移除 · '))?'，并有移除物品的操作':'')+'。展开核对条件。';
 let u=xUnique(a.slice().sort((x,y)=>+(/播放过场|锁定标记/.test(x[0]))-+(/播放过场|锁定标记/.test(y[0]))).map(o=>((o[1]||o[2])?'条件成立时 · ':'')+aMeaning(o).label));
 return u.slice(0,2).join('　/　')+(u.length>2?'　等 '+u.length+' 项':'')
}

const qExtra=XA.side,qDone=new Set(rtGet('entryDone',[]).filter(k=>qExtra[k])),qByPoint=new Map();
for(const [id,o]of Object.entries(qExtra))for(const [m,j]of o.loc)if(j!=null){const k=m+'~'+j;if(!qByPoint.has(k))qByPoint.set(k,[]);qByPoint.get(k).push(id)}
function qMapRefs(m,j){return (qByPoint.get(m+'~'+j)||[]).map(q=>xButton('q',q,'任务 · '+esc(qExtra[q].name))).join('')}
function qMarks(o){
 let tags=[...o.tags];if(o.state!=='有接取与结算记录')tags.push(o.state);
 return tags.map(t=>'<span class="qmark '+(/易错过|判败|伪情报/.test(t)?'hot':/互斥|待核/.test(t)?'warn':'')+'">'+esc(t)+'</span>').join('')
}
function qCheck(q,full=false){
 return '<label class="qcheck" title="本机阅读标记，不读写游戏存档"><input type="checkbox" data-qdone="'+q+'" '+(qDone.has(q)?'checked':'')+' onchange="qMark(\''+q+'\',this.checked)">'+(full?'本周目已处理':'已处理')+'</label>'
}
function qMark(q,on){
 if(on)qDone.add(q);else qDone.delete(q);rtPut('entryDone',[...qDone]);
 document.querySelectorAll('[data-qdone="'+q+'"]').forEach(el=>el.checked=on);
 document.querySelectorAll('[data-qcount]').forEach(el=>el.textContent=qDone.size);
 document.querySelectorAll('[data-qjump="'+q+'"]').forEach(el=>el.classList.toggle('qisdone',on))
}
function qJump(q,label){
 let o=qExtra[q];return '<button class="xb qjump '+(qDone.has(q)?'qisdone':'')+'" data-qjump="'+q+'" onclick="xShow(\'q'+q+'\')">'+esc(label||o.name)+'</button>'
}
const qChap=k=>rtCh[leg(k)[0]].k,qRoute=k=>qChap(k)+' · '+xStep(k).t;
function qTile(q,k=null){
 let o=qExtra[q],danger=k!=null&&xStep(k).deadline?.includes(q);
 let desc=danger?o.risk:k==null||k===o.at[0]?o.start:k===3002?o.risk:qStage[k]?.[q]||o.go.at(-1);
 return '<div class="qtile'+(danger?' qurgent':'')+'"><div class="qtop">'+qCheck(q)+'<button data-qjump="'+q+'" class="qname '+(qDone.has(q)?'qisdone':'')+'" onclick="xShow(\'q'+q+'\')">'+esc(o.name)+' ›</button>'+qMarks(o)+'</div><div class="qbrief" data-walk="q'+q+'">'+(k==null?'<b>'+esc(qType(q)+'　'+xUnique(o.at.map(qChap)).join(' / '))+'</b>　':'')+esc(desc)+'</div></div>'
}
function qSide(k){
 const s=xStep(k),a=(s.side||[]).filter(q=>!rMuted.has(qType(q))),urgent=a.filter(q=>s.deadline?.includes(q)),more=a.filter(q=>!urgent.includes(q)),vid=s.walkvid||[];
 let h=urgent.length?'<div class="qalert"><b>推进前先处理 · '+urgent.length+' 项有失败条件</b>'+urgent.map(q=>qTile(q,k)).join('')+'</div>':'';
 if(more.length){
  let rows=qBundles(k,more,false),title='顺路任务与传闻　'+more.length;
  h+='<details class="qinline" '+(more.length<=3?'open':'')+'><summary>'+title+(more.length>3?'　·　展开接取与回访':'')+'</summary>'+rows+'</details>';
  if(more.length>3)h+='<div class="qpeek">'+qBundles(k,more,true)+'</div>'
 }
 if(s.supply)h+='<div class="qtile">'+xButton('q',9001,'回收站 · 三轮补给、印章与安置','xlead')+'　每轮口粮或纺织品择一，前两轮成交后各等两次亚空间航行。</div>';
 if(vid.length)h+='<details class="qinline"><summary>维维豆糕 · 本步视频对照　'+vid.map(id=>id===46?'陈列馆番外':'第 '+(id-7)+' 期').join(' / ')+'</summary>'+vid.map(qClip).join('')+'</details>';
 if(k===3002&&!rMuted.has('DLC 3'))h+=rbtn(4900,'收到塞贝里安的紧急报告后 · 失窃的权柄');return '<div class="qside" data-qstep="'+k+'">'+h+'</div>'
}
function qClip(id,index=false){
 let mapsHere={17:[21],18:[98,106],19:[245],21:[18],22:[43],23:[252,26],24:[278,248,24],25:[112,113],30:[23],31:[249,235,262],35:[44],37:[115],38:[115],39:[129]}[id-7]||[];
 let extra=mapsHere.map(m=>qOpenMap(m)).join('')+qSupplement(id-7);
 if(id===44)extra+=aNote('行刑现场 · 索要项链','约 05:04 的选项可对照游戏回答「真是条精美的项链」。收下将使陷阱计数加 1，闹闹在后续换身事件中会注意它。想比较不拿的分支，先在对话前存档。')+xItem(851)+xButton('d',309,'索取与触发')+xButton('d',328,'后续辨认');
 if(id===31)extra+=xItem(931)+xItem(1031)+xN('约 06:07 留意物品展示。画面中出现的装备不等于此处的固定掉落。');
 if(id===46&&xCurrent!=='p27')extra+=xButton('p',27,'红线转盘 · 操作与奖励');
 return '<div class="qclip">'+aVideo(id)+extra+(index?xSection('对应流程',seqAll.filter(k=>xStep(k).walkvid?.includes(id)).map(k=>rbtn(k))):'')+'</div>'
}
function qOpenMap(m){return '<button class="xb xpt" onclick="xPin('+m+',null)">'+esc(maps[m].n)+' ↗</button>'}
function qScene(o){
 return xUnique(o.loc.map(l=>l[0])).map(m=>{
  let pts=o.loc.filter(l=>l[0]===m&&l.length===2).map(([,j])=>xPoint(m,j));
  let slots=pts.join('')+(m<230?(xMapLoot[m].length?xButton('l',m,'拾取'):'')+(xMapPeople[m].length?xButton('n',m,'角色与敌人'):'')+xButton('t',m,'互动'):'');
  return '<div class="qplace">'+qOpenMap(m)+slots+'</div>'
 }).join('')
}
const qNode=(o,i)=>i?(o.o[i-1]?.t||'目标 '+i):'全任务';
function qProof(r,o){
 let op=r.op,c=r.src.split('/'),n=c.at(-1),who=r.dlg!=null?XA.d[r.dlg]?.who||[]:[],extra=(r.also||[]).filter(t=>!t.includes(o.name+' / '));
 let effects=(r.item||[]).map(([id,num,add])=>(add?'获得 ':'消耗 ')+xItem(id,num)).join(' ');
 return '<div class="qproof"><b>'+esc(op+' · '+qNode(o,r.idx))+'</b> '+(r.dlg!=null&&XA.d[r.dlg]?.rows.length?xButton('d',r.dlg,esc(who.slice(0,2).join('、')||'查看对白')+' ↗'):'')+
 (r.prev||[]).map(([s,t])=>'<div>可接到此处的回答　'+esc(s)+(t?'　'+esc(t):'')+'</div>').join('')+
 (r.txt?'<div class="qquote">'+esc(r.txt)+'</div>':'')+(r.cond?.length?xN('节点条件　'+r.cond.map(qClean).join(' / ')):'')+
 (effects?'<div>'+effects+'</div>':'')+(extra.length?xN('同段动作　'+extra.map(qClean).join(' / ')):'')+
 '<details><summary>来源 · '+esc(n)+'</summary><code>'+esc(r.src)+'</code></details></div>'
}
function qClean(t){
 return t.replace(/GoToLastArena/g,'前往最后一场竞技场战斗').replace(/EogannBanished/g,'伊奥贡被放逐').replace(/KibellahBanished/g,'绮贝菈被放逐').replace(/JaeBanished/g,'婕伊被放逐').replace(/ContextConditionHasItem /g,'持有 ').replace(/PlayerStarshipHasComponent /g,'已装舰 ').replace(/Chapter0([345])/g,'进入第 $1 章').replace(/Objective_0*(\d+)/g,'目标 $1')
}
function qEvidence(o){
 let h='<div class="qsource">'+xH('本机游戏数据核对')+xN('以下为本机任务蓝图、对白和事件中的直接引用。每个节点单独判断，前置回答列出可能的来路，同段动作可能还有分支。检查记录只说明其他剧情读取过进度。');
 if(o.timer)h+='<details class="agloss"><summary>航行计时配置</summary><code>'+esc(o.timer[0])+'</code>'+xN('WarpTravelTriggerCount = '+o.timer[1])+'</details>';
 if(o.desc||o.end||o.o.length)h+='<details class="agloss"><summary>日志、目标与结语</summary><p>'+esc(o.desc||'日志未附说明。')+'</p>'+o.o.map((v,i)=>'<p><b>'+esc((i+1)+' · '+(v.t||(v.kind==='Addendum'?'进度补记':'内部目标'))+(v.hide?'（隐藏）':'')+(v.end?' · 可结束任务':''))+'</b>　'+esc(v.d||v.n)+'</p>').join('')+(o.end?aNote('预设结语 · 需满足对应条件',o.end):'')+'<code>'+esc(o.src)+'</code></details>';
 for(let [n,ops] of [['接取与推进',['接取']],['目标完成',['完成']],['明确的失败写入',['失败','任务失败']],['后续检查',['检查']]]){
  let rr=o.records.filter(r=>ops.includes(r.op));if(!rr.length)continue;
  h+='<details class="agloss"><summary>'+n+'　'+rr.length+' 处引用</summary>'+rr.map(r=>qProof(r,o)).join('')+'</details>'
 }
 return h+'</div>'
}
function qPage(id){
 if(id===9001)return supplyPage();if(XA.retired[id])return archivePage(id);
 let q=String(id),o=qExtra[q],old=o.state.includes('待核'),personal=o.ty==='RumourAboutUs',fail=o.tags.includes('脚本判败');
 let label=o.state==='旧条目待核'?'入口待核 · 仅作关联排查':o.state;
 let h=xHead('任务手册　/　'+(id===166?'可选交易':qType(q))+'　/　'+qChap(o.at[0]),o.name,o.en)+'<div class="qtop">'+qCheck(q,true)+qMarks(o)+'</div>';
 h+='<div class="qguide">'+(old?'<div class="qwarn">'+esc(label)+'　'+esc(o.state==='首尾待核'?'只在同名任务中查到部分接取与完成节点，先核对日志目标。':o.state==='结算待核'?'能查到开始记录，未找到直接完成动作。以下按相邻事件追查。':o.state==='入口待核'?'接取方式未能从当前可用的对话菜单或事件确认。':'未找到独立接取和完成动作。请以关联任务为准，不计作必做目标。')+'</div>':'');
 if(id===166||o.state==='可接传闻')h+='<div class="qwarn">'+(id===166?'可实际兑换佣兵。未确认会新建同名任务，手动勾选只记录这笔交易。':'可以获得这条消息。关联事件结束后，传闻可能仍留在日志里。')+'</div>';
 h+=aNote(personal?'什么选择会留下记录':old?'从这里排查':'如何触发',o.start);
 if(o.timer)h+='<div class="qclock"><b>条件满足后 · '+o.timer[1]+' 次亚空间航行</b><div>'+esc(o.timer[2])+'</div>'+xN('这是事件的等待次数，实际通讯会受其他事件影响。它不代表失败期限。')+'</div>';
 h+='<ol class="qpath">'+o.go.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>';
 h+='<div class="qrisk">'+aNote(o.false?'为什么会显示失败':fail?'失败条件与分支':'错过风险与选择',o.risk)+(!fail&&!personal?xN('未检出独立的失败写入。场景关闭或角色离队仍可能使事件无法继续。'):'')+'</div>';
 h+=aNote(personal?'记录与后续':'奖励与后续',o.reward);
 if(o.audit)h+=xN(o.audit);
 if(o.extraDlg)h+=xSection('核对对白与后果',o.extraDlg.map(j=>xButton('d',j,esc(xAlias(j)))));
 if(o.trade)h+=xButton('d',64,'核对回收站供货菜单');
 if(o.items.length)h+=xSection('相关物品 · 含条件所得及消耗品',o.items.map(i=>xItem(i)));
 if(o.xp.length&&id!==166)h+=xN('经验配置　'+o.xp.map(([i,t,c,v])=>qNode(o,i)+'　CR '+c+' × '+v).join('　/　')+'。这是脚本的难度与倍率，实际经验以结算为准。');
 else if(!o.items.length&&!/利润|货物|装备|声望|经验|物资/.test(o.reward))h+=xN('本条未核实独立的固定物品或利润奖励。');
 h+='</div>'+xH('在流程中查看')+'<div class="xrow">'+o.at.map(k=>rbtn(k,(xStep(k).deadline?.includes(q)?'截止前 · ':'')+qRoute(k))).join('')+'</div>';
 h+=xH('路线地图与互动')+qScene(o)+xSection('区域内可能交战 · 点名称查看能力与掉落',o.foes.map(i=>xUnit(i)))+xSection('相关解谜',o.pz.map(i=>xButton('p',i,esc(XA.puzzles[i].t))))+xSection('同一事件与后续任务',o.rel.map(j=>qExtra[j]?qJump(j):xButton('w',j,esc(rtQ[j].t))));
 if(o.vid.length)h+=xH('维维豆糕 · 相关行程片段')+xN('时间点供对照画面与字幕。任务判定按本机脚本核查。')+o.vid.map(qClip).join('');
 if(id===290)h+=xSection('若已收到前往授状大厅的紧急报告',[rbtn(4900,'直接处理权柄失窃')]);return h+sourceBox(o.source)+qEvidence(o)+'<div class="xrow">'+xButton('r',8,'回章节路线与任务')+'</div>'
}

function qChips(i){
 let [,title,,ks]=legs[i],seen=new Set(),a=[];
 for(let k of ks)for(let q of xStep(k).side||[]){
  if(seen.has(q)||rMuted.has(qType(q)))continue;
  seen.add(q);a.push(q)
 }
 if(!a.length)return '';
 let last=a.filter(q=>ks.some(k=>xStep(k).deadline?.includes(q)));
 return '<div class="qleg">'+(last.length?'<b>离开前核对</b> '+last.map(q=>qJump(q)).join('')+'<br>':'')+(a.length>last.length?'<span>顺路与回访</span> '+qBundles(ks.includes(1300)?1300:ks.includes(2500)?2500:ks.includes(3002)?3002:ks[0],a.filter(q=>!last.includes(q)),true):'')+'</div>'
}
function qSearch(entries,cats){
 for(let [q,o] of Object.entries(qExtra)){
  let all=[...o.tags,o.state,qType(q),'新增攻略'];
  let tokens=[o.name,o.en,o.desc,o.start,...o.go,o.risk,o.reward,...all,...o.at.map(qRoute),...o.o.flatMap(v=>[v.t,v.d]),...o.loc.flatMap(([m,j])=>[maps[m].n,maps[m].points[j]?.n]),...o.items.map(i=>XA.i[i].n),...o.vid.map(v=>'第'+(v-7)+'期')];
  entries.push([()=>qTile(q),tokens.join(' '),all.map(v=>cats.indexOf(v))])
 }
}
function qQuick(f){
 let i=qCats.indexOf(f);
 if(i<0||!$('xquery'))return;
 $('xquery').value='';xFilter=i;xDraw(true);$('routeQ').scrollIntoView({block:'start'})
}
const qCats=['全部','主线','支线','同伴','DLC 1','DLC 2','DLC 3','DLC 4','传闻','新增攻略','易错过','互斥','脚本判败','个人传闻','可接传闻','交易可用'];
const qStage={
 1300:{221:'去崔尼多斯调查难民，决定是否建立殖民地。',214:'到朗恩之带处理遗失空间站。'},
 1404:{237:'入队后问伊莉耶特，袭击是否可能来自克鲁达拉赫。'},
 2100:{166:'确认灵魂石还在背包、恶棍仍可交谈。要换佣兵就先谈价，不要先交给特万提亚斯。'},
 2202:{206:'到解剖歌剧院见乌尔法。是否招募与第二章的传闻分别处理。'},
 1802:{215:'加冕前核对融冰调查。装备合格阵列，到百梦岔口扫描冰封世界。'},
 1302:{237:'求援事件按《虚空之刃》继续。此处不要求先清掉异形传闻。'},
 1600:{215:'带上从朝圣者处取得的古文件，查舰船阵列是否足以融冰。',208:'登陆前确认已在虚空舰残骸里看过视讯。未看过时先去阿加索斯·阿基狄斯。',217:'调查制造工厂，返舰后等善后简报。'},
 1602:{208:'别漏掉制造工厂转台和暗门后的桥控制器。搜完四角再撤。'},
 1702:{219:'教团与异形两条消息指向同一艘方舟，识破陷阱后立即撤。',220:'查完主舱后转向原气闸，先逃出去。'},
 2500:{227:'清点 4 种不同碎片，再到母舰取宝。',228:'回穆罗霍79号星的岩石世界使用罗盘。'},
 3000:{238:'没查到装置去向时，追问大审判官怎样处理异形盟友。'}
};
const qGroups=[
 ['落脚港 · 同一次会面',[206,217,219,221,237]],
 ['殖民与太空探索',[48,203,209,236,276]],
 ['烈焰之子号 → 基亚瓦伽马',[208]],
 ['猩红追击者号 · 燃烧世界',[207,211]],
 ['朝圣者 → 海洋沉船与冰封世界',[213,234,215,222]],
 ['遗忘双子星 · 另留一批口粮',[223]],
 ['奥米克隆 → 落脚港质问',[210,245]],
 ['四枚碎片 → 穆罗霍79号星',[226,227,228]],
 ['恶咒滩涂 · 琥珀世界的选择',[233,261,262,263]],
 ['荒野旅人号 · 搜查后撤离',[219,220,152]],
 ['第四章舰桥 · 两份汇报',[168,87,278,280,286]],
 ['桑提尔之傲 · 地表救援与室内调查',[256,169]],
 ['朗恩之带 → 拉托什通道 → 梅赛格里特之默',[240,241,242]],
 ['血伶人棱镜 · 四次定位',[248,249,250,251]],
 ['玛拉斋 · 出发前确认两处都已解决',[178,253,254]],
 ['船员报告 · 失联舰船与异象',[244,247,252,255]],
 ['维格迪斯 · 传言和调查',[218,243,257]],
 ['落脚港 → 艾维罗斯',[258]],
 ['宫殿与同伴线',[170,277]],['仿生区与伊奥贡',[285,294,289,288,286]],
 ['帝皇之手 · 预备登陆',[246]]
];
function qBundles(k,a,mini){
 let entries=[],left=new Set(a),render=q=>mini?qJump(q):qTile(q,k);
 if(a.length<5)return a.map(render).join('');
 let groups=qGroups.filter((row,i)=>i!==0||k===1002);
 for(let [title,ids]of groups){
  let keys=ids.map(String).filter(q=>left.has(q));
  if(!keys.length)continue;
  keys.forEach(q=>left.delete(q));
  entries.push('<div class="qbundle"><div>'+esc(title)+'</div>'+keys.map(render).join('')+'</div>')
 }
 if(left.size)entries.push('<div class="qbundle"><div>同段其他线索</div>'+[...left].map(render).join('')+'</div>');
 return entries.join('')
}
function qSupplement(ep){
 const points={16:[[106,28],[106,45],[107,20]],17:[[246,1],[21,10],[21,26]],18:[[98,69]],19:[[245,6]],21:[[18,19],[18,21],[18,43]],22:[[284,1],[43,31],[43,37]],23:[[269,2],[26,13]],24:[[248,1],[24,8],[24,15]],25:[[113,1],[113,8]],26:[[10,95]],29:[[10,192]],30:[[253,0],[23,7],[23,25]],31:[[249,1],[235,5]],32:[[281,0]],33:[[37,12],[37,68]],35:[[272,1],[44,44]],36:[[10,204]],37:[[115,130]],38:[[115,56]]}[ep]||[];
 const puzzles={23:[10],24:[7],26:[11],33:[12,13],37:[23],38:[24]}[ep]||[];
 let text={16:'先搜墓穴侧室，进主厅后再找老旧钥匙。',17:'到凯布利摇篮的冰封世界。场内有多处炮台，先看射界再让人员通过。',21:'毁坏的虚空舰内还有干扰斗篷与卡西尼家族之杖所在的容器，点下方位置核对。',22:'留意“疯子”吉尔与投毒者。主路战后回搜多键钥匙和游侠面甲。',23:'无名星的地堡另有毒气、炮塔与温特斯凯尔的音阵记录。',24:'拉托什通道的干旱世界是废墟入口。光柱结局和容器物品分开查。',25:'舰桥上先确认萨戈纳和舵手的位置，进单位页查防护。',29:'舰桥上的加努斯异虎有独立点位。',30:'维瑞迪斯之柱的冰封世界通往沉船，先找日记与舰船日志。',31:'朝圣者舰船与融冰目标在不同星系。先核对古文件，再对照冰封世界。',33:'两套机关各有解法。转台的隐藏桥还用于完成冯·戴恩的藏匿处。',35:'荒野旅人号的气闸可按完成区定位。',36:'海因里希的舰桥位置随剧情变化，点位仅作参照。'}[ep]||'';
 return (text?xN('本机地图对照　'+text):'')+points.map(([m,j])=>{
  let pt=maps[m].points[j],txt=xPoint(m,j,pt.n);
  if(pt.k==='enemy'&&xOk(pt.u))txt+=xUnit(pt.u);
  if(pt.k==='loot')txt+=(pt.items||[]).slice(0,2).filter(r=>xOk(r[5])).map(r=>xItem(r[5])).join('');
  return txt
 }).join('')+puzzles.map(j=>xButton('p',j,esc(XA.puzzles[j].t))).join('')
}

function sourceBox(key){
 if(!key)return '';
 return xH('资料核对')+xN('本机游戏 1.7.2.2549 的对白、区域和任务脚本为判定依据。以下公开攻略、检索摘要和玩家记录用于交叉核对具体场景。')+'<div class="xrow">'+XA.citations[key].map(([n,url])=>aLink(url,n)).join('')+'</div>'
}
const archivedCase=q=>xButton('q',q,esc(XA.retired[q].name));
function archivePage(q){
 let o=XA.retired[q],target={hive:[256,169],hunt:[259],nomos:[],trade:[]}[o.source];
 return xHead('历史档案　/　'+o.reason,o.name,o.en)+'<div class="qwarn">不列入当前版本的推荐路线和完成统计。</div>'+aNote('为何归档',o.note)+xH('当前版本可以做什么')+'<div class="xrow">'+target.map(v=>qJump(v)).join('')+
 (o.source==='trade'?xButton('q',9001,'回收站 · 三轮补给与人员安置'):o.source==='nomos'?rbtn(6602,'调查诺莫斯')+rbtn(6603,'奇异事件后续'):o.source==='hunt'?rbtn(2700,'狩猎场'):rbtn(2500,'第四章返航'))+'</div>'+
 sourceBox(o.source)+qEvidence(o)+xButton('r',9,'查看全部历史档案')
}
function supplyPage(){
 return xHead('地点事件　/　第二章　/　阿德马特二号星','回收站 · 三轮补给','这里仍能用货物换废料。旧版的四个独立需求日志没有接入当前交易菜单。')+
 '<div class="xrow">'+rbtn(1300,'开始星系探索')+rbtn(1502,'办证与印章')+xPoint(249,3,'阿德马特二号星 · 回收站')+qOpenMap(25)+'</div>'+
 aNote('先谈印章','联系蕾塔·玛西莫娃。若婕伊正在办执照，先问回收专员是否见过失踪的帝国内政部印章，再决定聚落去留。要进站探索时选造访殖民地。')+
 '<ol class="qpath"><li>检查货舱，备好整批口粮或纺织品。每轮选一种。派遣补给船使用口粮，提供衣物使用纺织品。</li><li>第一次交易后离开，完成两次亚空间航行再回来。期间不要试交。交付选项本身就有扣货动作，即使随后蕾塔拒收，也没有查到退货动作。</li><li>第二次成交后再等两次亚空间航行。第三次交易完成后，蕾塔会说明残骸已被搜空。</li><li>结尾根据立场接纳人员上舰或留下他们。决定前存档，检查还有没有站内物资与印章话题。若以后回访出现废弃空船的拆解选项，可另取 120 废料，拆解后该点消失。</li></ol>'+
 aNote('奖励与互斥选择','成功交易的 Cue_0005 和 Cue_0011 各有增加 200 废料的配置。以库存变化确认本轮是否成功，不把冷却期间的交互算作收益。接纳居民可获自由主义 +3。下令宏炮摧毁聚落走异端主义 +3 路线，会失去继续交易的机会。')+
 xN('本机对白 SpaceScavengers 的 AnswersList_2 使用 Answer_3 与 Answer_6。冷却剧情 ScavengersTrade1Cooldown 和 ScavengersTrade2Cooldown 的航行计数均为 2。')+
 '<div class="xrow">'+xButton('d',64,'交易对白与消耗')+xButton('p',8,'回收站保险柜')+qJump(223,'另留一批口粮给哨站')+'</div>'+sourceBox('trade')
}
function qReviewPanel(){
 return '<div class="qover"><div><b>顺路任务与传闻</b>　<span data-qcount>'+qDone.size+'</span> / '+Object.keys(qExtra).length+' 已处理</div><div class="qfilters">'+['新增攻略','易错过','互斥','脚本判败','可接传闻','交易可用'].map(t=>'<button class="xb" onclick="qQuick(\''+t+'\')">'+t+' ↓</button>').join('')+'</div>'+xN('勾选只影响本机阅读进度。易错过是路线提示，脚本判败表示存在明确的失败写入。')+
 '<details class="agloss"><summary>本次核查的 20 条线索　·　4 条传闻，1 笔交易，15 条归档</summary>'+
 xN('四条传闻均能接取，尚未查到独立完成动作。出卖灵魂可以成交，同名独立日志未证实。回收站仍可供货。')+'<div class="xrow">'+[206,237,215,236,166].map(i=>qJump(i)).join('')+xButton('q',9001,'回收站补给')+xButton('r',9,'历史档案 · 15 条')+'</div></details></div>'
}


const libTabs=[
 [0,'物品','M4 7l8-4 8 4v10l-8 4-8-4z M4 7l8 4 8-4 M12 11v10 M8 5l8 4'],
 [1,'敌人','M5 3l14 16m0-16L5 19M3 17l4 4m10 0 4-4M4 8l1-5 5 1m4 0 5-1 1 5'],
 [2,'人物','M7 8a5 5 0 1 0 10 0 5 5 0 1 0-10 0 M3 21a9 7 0 0 1 18 0'],
 [4,'商人','M3 10h18l-2-6H5z M5 10v10h14V10 M9 20v-6h5v6'],
 [10,'任务','M5 3h14v18H5z M8 8h8M8 12h8M8 16h5'],
 [11,'地图','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15'],
 [3,'对白','M3 4h18v13H10l-5 4v-4H3z M7 9h10M7 13h6'],
 [12,'解谜','M12 2l10 10-10 10L2 12z M9 10a3 3 0 1 1 5 2l-2 1v1 M12 17h.1'],
 [13,'收藏','M6 3h12v18l-6-4-6 4z'],
 [9,'历史档案','M4 8v13h16V8M3 3h18v5H3zM9 12h6']
];
const libIcons=Object.fromEntries(libTabs.map(([id,n,p])=>[id,'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+p+'"/></svg>']));
const libNames=Object.fromEntries(libTabs.map(([k,n])=>[k,n])),libChapter=['序章','第一章','第二章','第三章','第四章','第五章','扩展','未定位'];
const lNorm=s=>String(s??'').toLowerCase().normalize('NFKC').replace(/[ \t·•‘’“”'_\-]/g,'');
const libArmies={NewHumanImperiumArmy:'帝国军与人类',NewDrukhariArmy:'黑暗灵族',NewHumanBanditsArmy:'匪徒与海盗',NewHumanAdMechArmy:'机械修会',NewDaemonArmy:'混沌恶魔',NewGenestealersCultArmy:'基因窃取者教派',NewNecronArmy:'太空死灵',NewHumanCultistsArmy:'人类邪教徒',NewCreaturesArmy:'野兽与异种生物',NewAeldariArmy:'艾达灵族',NewChaosSpaceMarineArmy:'混沌星际战士',NewMachineArmy:'机械与炮台',NewSpaceMarineArmy:'星际战士',NewHumanWarpNullArmy:'无魂者',NewBeastLimpArmy:'野兽与异种生物',NewHumanCultistsRuinsArmy:'人类邪教徒',NewDaemonArmy_DLC:'混沌恶魔',NewBeastLimpArmy_NotStat:'野兽与异种生物',HumanVoidBornArmy:'帝国军与人类',DrukhariKabalitesArmy:'黑暗灵族',DaemonNurgleArmy:'混沌恶魔'};
const libOrder=['近战武器','基础枪械','手枪','重型武器','投掷武器','其他武器','盾牌','护甲','头部','颈部','肩部','手套','足部','饰品','消耗品','植入物','机械附肢','协议','舰装','剧情物件','钥匙','物品','文献','货物'];
const libFav=new Set(rtGet('codex-fav',[])),libRanks=new Map(seqAll.map((k,j)=>[k,j])),libCmp=new Intl.Collator('zh-CN',{numeric:true});
const libState={tab:0,query:'',ch:-1,leg:'',group:'',sub:'',tag:'',sort:'cat',limit:70,code:'',rows:[],on:false};
let libData=[],libRecords=new Map(),libReady=false,libTimer=null,libFiltered=[],libReturn='';
const libKey=k=>libRanks.get(k)??9999,libSmall=()=>innerWidth<=940;
const libStepSet=a=>xUnique(a.filter(k=>libRanks.has(k))).sort((a,b)=>libKey(a)-libKey(b));
function libIndex(){
 if(libReady)return;
 const indirect=new Map(),mm=new Map(),ii=new Map(),dd=new Map(),uu=new Map(),baseQ=new Map();
 for(let k of seqAll){
  let s=xStep(k),m=mapFor(k);
  xAdd(mm,m,k);
  for(let q of rQuests(k))xAdd(baseQ,String(q),k);
  for(let j of s.i)xAdd(ii,j,k);
  for(let j of s.d)xAdd(dd,j,k);
  for(let [mi,j]of s.p)for(let row of byId.get(rtPg[Math.floor(k/100)].m[mi])?.points[j]?.items||[])if(xOk(row[5]))xAdd(ii,row[5],k);
  for(let [j]of s.near)for(let row of maps[m].points[j]?.items||[])if(xOk(row[5]))xAdd(ii,row[5],k)
 }
 for(let q of Object.values(XA.side)){
  for(let [m] of q.loc)if(m!==10&&m!==293&&m!==53&&!mm.has(m)){
   let grp=maps[m].grp,ks=q.at.filter(k=>leg(k)[0]===grp||rtPg[Math.floor(k/100)].c===grp);
   for(let k of ks.length?ks:q.at.slice(0,1))xAdd(indirect,m,k)
  }
  for(let j of q.items)for(let k of q.at)xAdd(ii,j,k);
  for(let j of q.foes)for(let k of q.at)if((bcUnits.get(j)||[]).some(row=>row.m===mapFor(k)))xAdd(uu,j,k);
  for(let d of xUnique([...q.extraDlg||[],...q.records.map(r=>r.dlg)].filter(xOk)))for(let k of q.at)xAdd(dd,d,k)
 }
 for(let z of pzAll){xAdd(mm,z.m,z.step);for(let i of z.items)xAdd(ii,i,z.step)}
 for(let m of [249,25])xAdd(mm,m,1300);
 function talkInfo(id){
  let d=XA.d[id],ms=d?.pins.map(([m])=>xMapNum.get(m)).filter(m=>m!=null)||[],src=d?.loc||[];
  let chapter=src.map(v=>/^Ch(?:apter)?([0-5])(?:_|$)/.exec(v)?.[1]).find(Boolean);
  let dlc=src.find(v=>/^DLC[1-4]$/.test(v)),area=src.filter(v=>xMapNum.has(v)).map(v=>xMapNum.get(v));
  if(!ms.length)ms=area.filter(j=>chapter===undefined||maps[j].grp===Number(chapter));
  return {ms,chapter:chapter===undefined?null:+chapter,dlc}
 }
 const firstPos=(ms)=>ms.flatMap(m=>m===53?[]:(mm.get(m)||indirect.get(m)||[]));
 function put(tab,code,n,g,h,sub,meta,ms=[],steps=[],tokens=[],tags=[],info='',context={}){
  if(!n)return;
  ms=xUnique(ms.filter(m=>maps[m]));
  let exact=libStepSet(steps),near=libStepSet(firstPos(ms)).filter(k=>context.chapter==null||leg(k)[0]===context.chapter),ks=exact.length?exact:near,at=ks[0],cp=at!=null?leg(at)[0]:null;
  let ch=xUnique(ks.map(k=>leg(k)[0])),dlc=xUnique([...ms.map(m=>maps[m].grp),...ks.map(k=>rtPg[Math.floor(k/100)].c)].filter(n=>n>=6&&n<=9));
  if(!ch.length&&context.chapter!=null)ch=[context.chapter];
  if(!ch.length)ch=xUnique(ms.map(m=>maps[m].grp).filter(i=>i<6&&i>=0));
  if(dlc.length||g?.startsWith('DLC')||tags.some(t=>t&&String(t).startsWith('DLC')))ch.push(6);
  if(!ch.length)ch=[7];
  if(tab===9)ch=[];const locked=ms.length===1&&ms[0]===53&&!exact.length;
  if(locked){ch=[7];cp=null;at=null;exact=[];tags.push('未开放区域')}
  let names=xUnique(ms.map(m=>maps[m].n));
  let label=cp!=null?libChapter[cp]:libChapter[ch[0]]||'归档';
  let hint=at!=null?(exact.length?xStep(at).t:maps[ms.find(m=>firstPos([m]).includes(at))]?.n||xStep(at).t):names[0]||info;
  let link=locked?'未开放区域':context.kind||(exact.length?'流程关联':at!=null?'场景关联':ch[0]===7?'未定位':context.chapter!=null||ch[0]===6?'章节线索':'区域记录');
  let term=[n,g,h,sub,meta,...tokens,...names,...ch.map(j=>libChapter[j]),...tags,...dlc.map(j=>rtCh[j].k+' '+rtCh[j].t),...ks.slice(0,10).map(k=>xStep(k).t),info].filter(Boolean).join(' ');
  let obj={tab,code,n,g,h,sub,meta,ms,exact,ks,at,ch,cp:cp??ch[0]??9,label,hint,link,tags:tags.filter(Boolean),name:lNorm(n),key:lNorm(term),rank:libKey(at)};
  libData.push(obj);libRecords.set(code,obj)
 }
 for(let [id,o]of XA.i.entries()){
  let shops=merchantList(o),locs=(xGoods.get(id)||[]).filter(([m,j])=>m!==53&&!bcOff(maps[m].points[j])&&maps[m].points[j].k!=='enemy'),sal=shops.map(n=>XA.vendors[n]),gear=o.kind.split(' · '),g=o.t,h=o.kind;
  if(g==='武器'){g=libOrder.slice(0,5).includes(gear.at(-1))?gear.at(-1):'其他武器';h=gear.length>1?gear[0]:o.kind}
  if(g==='物品'&&o.kind==='剧情物件')g=o.kind;
  if(g==='货物')h=byOrigin(o)?.n||g;
  if(g==='护甲')h=({LightArmour:'轻甲',MediumArmour:'中甲',HeavyArmour:'重甲',PowerArmour:'动力甲'})[(o.f||[]).find(row=>row[0]==='护甲类型')?.[1].split('_')[0]]||g;
  if(g==='舰装'){
   let [,t,v]=(o.meta.path||'').split('/');
   h=({ArmorPlatings:'舰体装甲',Arsenals:'武器库',Auger:'扫描阵列',PlasmaDrives:'等离子引擎',Shields:'护盾'})[v]||({Units:'舰船配置',Weapons:'舰载武器',Trash:'其他组件'})[t]||g
  }
  if(g==='植入物'){let a=(o.meta?.path||'').split('/');h=({Arms:'手臂',Legs:'腿部',Systems:'系统',Body:'躯体',Head:'头部',Eyes:'眼部'})[a[1]]||(/手臂|眼|腿|大脑|心脏|脊椎|皮肤/.exec(o.n)||['其他植入物'])[0]}
  let drops=(bcLoot.get(id)||[]).filter(r=>r[1].m!==53),frames=xUnique([...locs.map(z=>z[0]),...drops.map(z=>z[1].m),...sal.flatMap(t=>t.s.flatMap(a=>a[1].map(p=>p[0])))]);
  let use=o.meta.quest||itemRoles(o,0).length,detail=(o.f||[]).filter(a=>['基础伤害','持用','护甲','偏转','装甲','最大距离','适用对象'].includes(a[0])).slice(0,2).map(([x,y])=>x.replace('基础','')+' '+y).join('　');
  let extra=sal.length?'出售 · '+sal[0].short+(sal.length>1?' 等':''):drops.length?'战后物资':locs.length?'场景拾取':g==='货物'&&o.meta.v?'装载 '+o.meta.v+'%':use?'剧情有关':o.caution?'特殊配置':o.meta.r;
  let steps=[...ii.get(id)||[],...drops.flatMap(z=>z[1].steps),...(xGifts.get(id)||[]).flatMap(j=>dd.get(j)||[])];
  let dlc=/DLC[1-4]/i.exec(o.key+' '+o.meta.path)?.[0]?.toUpperCase();
  let refs=(o.roles||[]).filter(z=>xOk(z[4])&&XA.d[z[4]]),people=xItemsFrom.get(id)||[],context={};
  if(!steps.length&&!frames.length&&xGoods.get(id)?.some(row=>row[0]===53))frames.push(53);
  if(!steps.length&&!frames.length&&refs.length){
   let related=refs.map(r=>talkInfo(r[4])),chapters=xUnique(related.map(r=>r.chapter).filter(x=>x!=null));
   frames=related.flatMap(a=>a.ms);
   let ch=chapters.length===1?chapters[0]:null;
   steps=refs.flatMap(r=>dd.get(r[4])||[]);
   if(steps.length||frames.length||ch!=null)context={chapter:ch,kind:'对白关联'};
   dlc=dlc||related.find(r=>r.dlc)?.dlc
  }
  if(!steps.length&&!frames.length&&context.chapter==null&&people.length){
   frames=xUnique(people.flatMap(j=>(xUnits.get(j)||[]).map(p=>p[0])));
   if(frames.length){context.kind='随身装备';extra='见于 '+(XA.u[people[0]]?.n||'角色')+' 身上'}
  }
  put(0,'i'+id,o.n,g,h,detail||o.kind,extra,frames,steps,[o.t,o.kind,o.en,o.key,o.d,o.meta.r,o.meta.g,o.keep,o.use,...(o.powers||[]).flat(),...o.reqs||[],...Object.values(LX.perks[id]||{}).map(fbText),...people.map(j=>XA.u[j]?.n),...refs.flatMap(r=>r.slice(1,4)),...o.perks||[],...sal.flatMap(t=>[t.title,t.f,...t.s.map(s=>s[0])]),...(o.f||[]).flat(),...drops.map(a=>XA.u[a[0]]?.n),...o.buy?.map(a=>moduleName(a[4]))||[]],[(sal.length||locs.length||drops.length||itemRoles(o,1).length)&&'有获取记录',sal.length&&'有商人',locs.length&&'可拾取',drops.length&&'战后物资',use&&'任务相关',o.caution&&'特殊配置',people.length&&'随身装备',dlc],'',context)
 }
 const libLootNames=new Map();for(let [i,drops] of bcLoot)for(let [j,r]of drops)if(r.m!==53)xAdd(libLootNames,j,XA.i[i].n);
 for(let [id,u]of XA.u.entries()){
  if(!u.n)continue;
  let b=BC[id],rows=bcUnits.get(id)||[],isShip=b?.ship,ms=xUnique(b?rows.map(v=>v.m):(xUnits.get(id)||[]).map(p=>p[0])),areas=ms.map(m=>maps[m].n);
  let steps=[...xMeet.get(id)||[],...uu.get(id)||[]];
  let group=b?(isShip?'敌方舰船':libArmies[b.army]||'其他战斗单位'):ms.length?(areas[0]||'场景人物'):'未定位人物';
  let loot=libLootNames.get(id)||[];
  let names=b?[...b.sk.map(z=>z[0]),...b.e.flatMap(r=>r[2].map(v=>v[0]))].flatMap(j=>[BPowers[j]?.[0],BPowers[j]?.[1],...(LX.cases[j]||[]).map(fbName)]):[];
  let typ=b?b.rank:ms.length?'场景人物':'其他人物';
  put(b?1:2,'u'+id,u.n,group,typ,b?(isShip?'舰体 '+b.f[0][1]:'生命 '+b.hp):u.en||u.key,areas[0]||u.key,ms,steps,[u.en,u.key,...u.ab||[],...Object.values(LX.units[id]||{}).map(fbText),...(b?.f||u.f||[]).map(r=>r[0]),...b?.guns||[],...names,...loot,...b?.res?.flat()||[],...b?.def?.flat()||[],...rows.map(r=>r.pool),b?.army],[steps.length&&'流程战斗',/首领/.test(typ)&&'首领',isShip&&'敌舰',loot.length&&'有战利品记录',rows.some(r=>r.off)&&'含禁掉落点',ms.length&&'有固定位置'])
 }
 for(let [id,v]of Object.entries(XA.vendors)){
  let rows=shopRows.get(+id)||[],types=xUnique(rows.map(z=>XA.i[z[0]].t));
  put(4,'v'+id,v.short,tradeGroupName(v),v.place,v.place,xUnique(rows.map(z=>z[0])).length+' 件物品',v.s.flatMap(r=>r[1].map(p=>p[0])),[],[v.title,...v.s.map(r=>r[0]),...types,...rows.map(z=>XA.i[z[0]].n)],types)
 }
 for(let [id,d]of XA.d.entries()){
  if(!d.rows.length||['QA','Test'].includes(d.loc[0]))continue;
  let ctx=talkInfo(id),ms=ctx.ms,sp=d.who.filter(n=>n&&!/^\w+/.test(n)),s=dd.get(id)||[];
  let caption=xSnips[id]||s.length&&xStep(s[0]).t||sp.slice(0,2).join('、')||xQuest(d)||d.rows.find(v=>v.t&&!/^(Cue|Answer)/.test(v.t))?.t?.slice(0,28)||d.n;
  let h=sp[0]||'事件与旁白';
  put(3,'d'+id,caption,h,d.n,sp.slice(0,3).join('、')||xQuest(d)||d.n,d.rows.length+' 条记录',ms,s,[JSON.stringify(d.rows),xQuest(d),d.n,...d.who,...d.loc],[d.rows.some(v=>v.k==='选项')&&'含回答',s.length&&'在流程中',ctx.dlc],'',ctx)
 }
 for(let [id,o]of Object.entries(rtQ)){
  let a=baseQ.get(id)||[],b=rtPg.filter(p=>p.q.includes(id)).map(p=>p.id*100);
  put(10,'w'+id,o.t,qType(id),'章节任务',o.en,'章节任务',[],[...a,...b.filter(k=>!a.some(j=>Math.floor(j/100)===k/100))],o.o.map(row=>row[0]))
 }
 for(let [id,o]of Object.entries(qExtra))put(10,'q'+id,o.name,+id===166?'可选交易':qType(id),o.state,o.start,o.tags.join(' · ')||o.state,o.loc.map(v=>v[0]),o.at,[o.en,o.desc,o.risk,...o.go,o.reward,...o.items.map(i=>XA.i[i].n),...o.foes.map(i=>XA.u[i].n)],[...o.tags,o.state,[166,206,215,236,237].includes(+id)&&'本次核实']);
 put(10,'q9001','回收站 · 三轮补给','地点事件','回收站','口粮、纺织品与人员安置','交易可用',[249,25],[1300,1502,1600],['回收专员','蕾塔','废料'],['交易可用']);
 for(let [id,o]of Object.entries(XA.retired))put(9,'q'+id,o.name,o.reason,'旧记录',o.en,'历史档案',[],[],[o.note,o.desc,o.src],[]);
 for(let [id,p]of maps.entries()){
  let phase=p.grp<10?rtCh[p.grp].k:({10:'随机遭遇',11:'太空战',12:'星系',13:'星区'})[p.grp]||'其他';
  put(11,'t'+id,p.n,id===53?'未开放区域':phase,'场景',p.layers.length+' 个场景层 · '+p.points.length+' 个点位',p.grp>=12?'星图':xMapLoot[id].length+' 处拾取',[id],mm.get(id)||[],[p.id,...p.points.map(v=>v.n)],[(p.grp>=12)&&'星图',p.layers.length>1&&'多场景',xMapLoot[id].length&&'有拾取',pzAreas.get(id)?.length&&'有谜题'])
 }
 for(let [id,z]of pzAll.entries())put(12,'p'+id,z.t,z.tag,'解谜',z.hint,maps[z.m].n,[z.m],[z.step],[z.result,...z.actions,...z.items.map(i=>XA.i[i]?.n)],[]);
 libReady=true
}

let libRendering=false,libPageTitle='',libBackStack=[],libStarts=new Map();
const libOrderOf=n=>libOrder.includes(n)?libOrder.indexOf(n):999;
function libAtChapter(v){
 let ch=libState.ch;
 if(libState.leg){
  let k=v.ks.find(k=>String(lMap.get(k))===libState.leg);
  if(k!=null)return {...v,cp:leg(k)[0],at:k,label:libChapter[leg(k)[0]],hint:xStep(k).t,rank:libKey(k)}
 }
 if(ch<0||ch>=6||v.cp===ch||!v.ch.includes(ch))return v;
 let k=v.ks.find(k=>leg(k)[0]===ch);if(k==null)return v;
 return {...v,cp:ch,at:k,label:libChapter[ch],hint:xStep(k).t,rank:libKey(k)}
}
const libByTime=(a,b)=>a.cp-b.cp||a.rank-b.rank||Number(/^[A-Za-z0-9]+_/.test(a.n))-Number(/^[A-Za-z0-9]+_/.test(b.n))||libCmp.compare(a.n,b.n);
const libHeader=v=>libState.sort==='az'||libState.query?'':libState.sort==='cat'?(libState.tab===13?libNames[v.tab]+' · ':'')+v.g:v.label+(v.at!=null?' · '+leg(v.at)[1]:'');
function libArt(v,cls=''){
 let id=XA.pic[v.code];return '<span class="libArt '+cls+'">'+(id!=null?'<img loading="lazy" decoding="async" src="'+XA.art[id]+'" alt="">':libIcons[v.tab])+'</span>'
}
function libQPage(id){return gwQuest(id)}
function libMount(){
 if($('libPage'))return;
 $('xPanel').insertAdjacentHTML('beforebegin','<section id="libPage" aria-label="王朝资料库" hidden>'+
 '<div id="libTop"><div class="libBrand"><svg width="38" height="38" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 10l17 6 17-6v18l-17 6-17-6zM20 16v18M8 6l12 5 12-5M8 16l7 3M8 21l7 3M32 16l-7 3M32 21l-7 3M18 4l2-2 2 2-2 2z"/></svg><div>王朝资料库<small>ROGUE TRADER &nbsp; / &nbsp; CODEX</small></div></div>'+
 '<label id="libField"><svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><input type="text" id="libQuery" placeholder="全库检索名称、效果、人物、地点… " aria-label="全库检索" autocomplete="off"><button id="libClear" aria-label="清空搜索">×</button><kbd>/</kbd></label>'+
 '<button id="libForge" onclick="xShow(\'r6\')">构筑学院</button><button id="libExit" onclick="libLeave(true)">← 返回攻略</button></div>'+
 '<div id="libBody"><aside id="libRail"><div class="libLabel">查阅目录</div><div id="libNav"></div><div class="libHelp"><b>版本 1.7.2.2549</b><br>章节取首次关联位置。<br>场景关联仅供定位，实际可得性请查详情。</div></aside>'+
 '<div id="libMain"><div id="libTools"><div id="libCap"></div><div id="libCh"></div><div id="libFilters"></div><div id="libNote"></div></div><div id="libList" tabindex="0" aria-label="资料列表"></div></div></div></section>');
 $('libQuery').oninput=e=>{if(!e.isComposing)libSearch()};
 $('libQuery').oncompositionend=libSearch;
 $('libQuery').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){libSearch(true);if(libState.rows.length)libPick(libState.rows[0].code,true);}};
 $('libClear').onclick=()=>{$('libQuery').value='';libSearch(true);$('libQuery').focus()};
 $('libList').onscroll=()=>{let el=$('libList');if(el.scrollTop+el.clientHeight>=el.scrollHeight-170&&libState.limit<libState.rows.length)libMore()};
 $('xquit').onclick=()=>libState.on?libUnpick():xHide()
}
function libSearch(immediate=false){
 clearTimeout(libTimer);
 let go=()=>{if(!libState.on)return;Object.assign(libState,{query:$('libQuery').value.trim(),group:'',tag:'',sub:'',ch:-1,leg:''});libRender(true,true)};
 if(immediate===true)go();else libTimer=setTimeout(go,140)
}
function libChange(field,value){
 let s=libState;
 if(field==='reset'){s.query=$('libQuery').value='';s.ch=-1;s.group=s.sub=s.tag=s.leg=''}
 else{s[field]=value;if(field==='group'&&s.tab===0)s.sub='';if(field==='ch')s.leg=''}
 libRender(true)
}
function libSelect(k,all,opts){
 return '<select aria-label="'+all+'" onchange="libChange(\''+k+'\',this.value)">'+(k==='sort'?'':'<option value="">'+all+'</option>')+opts.map(([val,text])=>'<option value="'+esc(val)+'" '+(libState[k]===val?'selected':'')+'>'+esc(text)+'</option>').join('')+'</select>'
}
function libCounts(values){let out=new Map();for(let v of values)if(v)out.set(v,1+(out.get(v)||0));return [...out].map(([v,n])=>[v,v+' ('+n+')'])}
function libNav(){
 let s=libState,counts=libTabs.map(([id,n])=>[id,n,libFiltered.filter(v=>id===13?libFav.has(v.code):v.tab===id).length]);
 $('libNav').innerHTML=counts.map(([id,n,num])=>'<button class="'+(s.tab===id?'active':'')+'" id="libTab'+id+'" onclick="libEnter('+id+')">'+libIcons[id]+n+'<small>'+num.toLocaleString()+'</small></button>').join('')
}
function libRender(reset=true,switchTab=false){
 let s=libState,toks=s.query.split(/\s+/).map(lNorm).filter(Boolean),match=v=>!toks.length||toks.every(t=>v.key.includes(t)||v.code===t);
 libFiltered=libData.filter(match);
 if(switchTab&&s.query&&s.tab!==13){
  let first=libFiltered.find(v=>v.name===lNorm(s.query))||libFiltered.find(v=>v.tab===s.tab)||libFiltered[0];
  if(first&&first.tab!==s.tab){s.tab=first.tab;s.sort=s.tab<=1?'cat':'time';libWrite('',true)}
 }
 let base=libFiltered.filter(v=>s.tab===13?libFav.has(v.code):v.tab===s.tab);
 libNav();$('libClear').hidden=!s.query;
 let current=base.filter(v=>(s.ch===-1||v.ch.includes(s.ch))&&(!s.leg||v.ks.some(k=>String(lMap.get(k))===s.leg)));
 const facet=(field,values)=>{
  let opts=libCounts(values);
  if(s[field]&&!opts.some(row=>row[0]===s[field]))opts.unshift([s[field],s[field]+' (0)']);
  return opts
 };
 const withGroup=v=>!s.group||v.g===s.group,withSub=v=>!s.sub||v.h===s.sub,withTag=v=>!s.tag||v.tags.includes(s.tag);
 let groups=facet('group',current.filter(v=>withTag(v)&&(s.tab!==1||withSub(v))).map(v=>v.g));if(s.tab===0)groups.sort((a,b)=>libOrderOf(a[0])-libOrderOf(b[0]));else groups.sort((a,b)=>libCmp.compare(a[0],b[0]));
 let tags=facet('tag',current.filter(v=>withGroup(v)&&withSub(v)).flatMap(v=>xUnique(v.tags))),subcats=facet('sub',current.filter(v=>withGroup(v)&&withTag(v)).map(v=>v.h));
 let windows=s.ch>=0&&s.ch<=5?legs.flatMap(([c,t],i)=>c===s.ch&&base.some(v=>v.ks.some(k=>lMap.get(k)===i))?[[String(i),t]]:[]):[];
 let showSub=s.tab===1||s.tab===0&&s.group&&(s.sub||subcats.length>1);
 $('libCh').innerHTML=s.tab===9?'':[-1,0,1,2,3,4,5,6,7].map(i=>{
  let count=i<0?base.length:base.filter(v=>v.ch.includes(i)).length;
  return !count&&i!==-1&&i!==s.ch?'':'<button class="'+(s.ch===i?'active':'')+'" title="'+count+' 条" data-ch="'+i+'" onclick="libChange(\'ch\','+i+')">'+(i<0?'全部':libChapter[i])+'</button>'
 }).join('');
 $('libFilters').innerHTML=(windows.length>1?libSelect('leg','全部行程',windows):'')+libSelect('group',({1:'全部阵营',2:'全部地点',3:'全部人物'})[s.tab]||'全部分类',groups)+(showSub?libSelect('sub',s.tab===1?'全部位阶':'全部子类',subcats):'')+(tags.length?libSelect('tag',s.tab===0?'用途与来源':'全部标签',tags):'')+'<button onclick="libChange(\'reset\')">重置</button>';
 $('libNote').textContent=s.tab===9?'安装版中未找到正常接取路径，保留原始记录及现行替代玩法。未获官方删除确认。':s.tab===13?'收藏保存在当前浏览器和本地页面中。':'';
 let rows=current.filter(v=>withGroup(v)&&withSub(v)&&withTag(v)).map(libAtChapter);
 let valuation=v=>v.name===lNorm(s.query)?(v.tab===0&&FW[+v.code.slice(1)]?.[2]?0.5:0):toks.every(t=>v.name.includes(t))?1:2;
 let ordered=[...rows].sort(libByTime),groupsRank=new Map();
 for(let v of ordered)if(!groupsRank.has(v.g))groupsRank.set(v.g,groupsRank.size);
 let classRank=v=>s.tab===0?libOrderOf(v.g):s.tab===1&&v.g==='其他战斗单位'?999:groupsRank.get(v.g);
 rows.sort((a,b)=>(toks.length?valuation(a)-valuation(b):0)||(s.sort==='az'?libCmp.compare(a.n,b.n):s.sort==='cat'?classRank(a)-classRank(b)||libByTime(a,b):libByTime(a,b)));
 s.rows=rows;libStarts=new Map();
 for(let v of rows)libStarts.set(libHeader(v),(libStarts.get(libHeader(v))||0)+1);
 $('libCap').innerHTML='<div>'+libNames[s.tab]+'<small aria-live="polite">'+rows.length.toLocaleString()+' 条</small></div>'+libSelect('sort','排序',[['time','章节顺序'],['cat','同类分组'],['az','名称排序']]);
 s.limit=70;if(reset){$('libList').scrollTop=0;libBackStack=[];s.code=''}
 libRows();
 if(reset){
  if(rows.length&&!libSmall())libPick(rows[0].code,false);
  else libUnpick(false);
  if(location.hash.split('!')[1]?.startsWith('r'+s.tab+'.')&&!s.entering)libWrite('',true)
 }
}
function libRows(start=0){
 let s=libState,rows=s.rows,html='',last=start?libHeader(rows[start-1]):'';
 for(let v of rows.slice(start,s.limit)){
  let title=libHeader(v);
  if(title&&title!==last)html+='<div class="libGroup">'+esc(title)+'<small>'+libStarts.get(title)+'</small></div>';
  last=title;
  let type=s.tab===13?libNames[v.tab]:[0,1].includes(v.tab)?v.h:'';
  let info=xUnique([type&&!(v.sub||'').startsWith(type)?type:'',v.sub,v.meta].filter(t=>t&&t!==v.n&&t!==v.g&&t!==title&&t!==v.hint&&t!=='历史档案')).join('　·　');
  if((s.sort!=='cat'||s.query)&&s.tab!==13)info=v.g+(info?'　·　'+info:'');
  if(s.query&&v.tab===0&&FW[+v.code.slice(1)]?.[2])info=FW[+v.code.slice(1)][2]+'　·　'+info;
  html+='<button class="libEntry '+(s.code===v.code?'active':'')+'" data-lib="'+v.code+'" onclick="libPick(\''+v.code+'\',true)">'+libArt(v)+'<span class="libTitle"><strong>'+esc(v.n)+'</strong><small>'+esc(info||v.g)+'</small>'+(v.hint?'<small class="libHint">'+esc(v.hint)+'</small>':'')+'</span><span class="libPlace"><span>'+esc(v.label)+'</span><small>'+(v.tab===9?'历史记录':v.link)+'</small></span>'+(libFav.has(v.code)?'<i>★</i>':'')+'</button>'
 }
 let node=$('libList');
 if(!rows.length)html='<div class="libZero">'+(s.tab===13&&!libFav.size?'暂无收藏。打开条目，点击「收藏」即可保留。':'本类没有符合条件的记录。可从目录查看其他分类的命中数。')+'<br><button class="xb" onclick="libChange(\'reset\')">清除筛选</button></div>';
 if(rows.length>s.limit)html+='<button id="libMore" onclick="libMore()">继续显示 · 余 '+(rows.length-s.limit)+' 条</button>';
 if(start){$('libMore')?.remove();node.insertAdjacentHTML('beforeend',html)}else node.innerHTML=html
}
function libMore(){let s=libState,was=s.limit;s.limit+=70;libRows(was)}

function libWrite(code='',replace=false){
 let base=location.hash.slice(1).split('!')[0]||'guide-0',target=base+'!r'+libState.tab+(code?'.'+code:'');
 if(location.hash!=='#'+target)rtWrite(target,replace)
}
function libFind(code){libIndex();let v=libRecords.get(code);if(v){libState.query='';libEnter(v.tab,code,true,true)}}
function libEnter(id,code='',write=true,fresh=false){
 libIndex();libMount();
 let s=libState,was=s.on,changed=s.tab!==id||!was||fresh;
 if(!was){
  libPageTitle=document.title;libReturn=document.activeElement;
  if(!$('xPanel').hidden)xRemember();
  $('xPanel').hidden=true;xCurrent='';s.on=true;
  document.body.classList.add('inLib');$('libPage').hidden=false;$('xmodal').setAttribute('role','region');$('xmodal').removeAttribute('aria-modal');
  for(let el of $('libPage').parentElement.children)if(!['libPage','xPanel'].includes(el.id)&&!el.inert&&el.tagName!=='SCRIPT'){el.inert=true;el.dataset.libInert='yes'}
 }
 if(changed||write&&!code){
  clearTimeout(libTimer);Object.assign(s,{tab:id,ch:-1,leg:'',group:'',sub:'',tag:'',sort:id===0||id===1||id===9?'cat':'time'});
  if(!was||fresh)s.query='';$('libQuery').value=s.query;
  s.entering=true;try{libRender(true)}finally{s.entering=false}
  if(libSmall())$('libTab'+id)?.scrollIntoView({block:'nearest',inline:'nearest'})
 }else if(!code){libBackStack=[];if(libSmall()||!s.rows.length)libUnpick(false);else libPick(s.rows[0].code,false)}
 if(code){
  libPick(code,false);
  let i=s.rows.findIndex(v=>v.code===code);
  if(i>=s.limit){s.limit=i+40;libRows()}
  $('libList').querySelector('.libEntry.active')?.scrollIntoView({block:'nearest'})
 }
 if(write)libWrite(code);else if(code&&location.hash.split('!')[1]!=='r'+id+'.'+code)libWrite(code,true);
 document.title=libNames[id]+' · 王朝资料库'
}
function libPick(code,write=true,restore=false){
 let s=libState,v=libRecords.get(code),prev=s.code;if(v)v=libAtChapter(v);
 if(!s.on)return;
 if(write&&prev&&prev!==code)libBackStack.push(prev);
 libRendering=true;
 try{xShow(code,false,restore)}finally{libRendering=false}
 if(xCurrent!==code)return;
 s.code=code;document.body.classList.add('libRead');
 $('libList').querySelector('.libEntry.active')?.classList.remove('active');
 $('libList').querySelector('[data-lib="'+code+'"]')?.classList.add('active');
 $('xback').textContent=libBackStack.length?'← 上一条':'← 返回列表';
 let head='';
 if(v){
  let fav=libFav.has(code),id=+code.slice(1);
  head='<div class="libTrail">'+libArt(v,'big')+'<div><b>'+esc(libNames[v.tab]+'　/　'+v.g)+'</b><div>'+(v.at!=null?rbtn(v.at,v.link+' · '+qRoute(v.at)):esc(v.tab===9?'不计入正常路线':v.link==='未开放区域'?'限未开放区域，不计入正常路线':'暂无明确流程位置'))+'</div></div><button id="libStar" aria-pressed="'+fav+'" onclick="libStar()">'+(fav?'★ 已收藏':'☆ 收藏')+'</button></div>';
  if(v.link==='未开放区域')head+='<p class="libCaveat">这条记录来自巢都深处。安装版中未找到可用的常规入口。</p>';
  if(v.link==='随身装备')head+='<p class="libCaveat">这里用穿戴者的出场场景帮助查找。随身装备不保证会掉落，请核对下方获取记录。</p>';
  if(v.link==='对白关联')head+='<p class="libCaveat">这里的章节和地点取自涉及本物品的对白，可能是检查、消耗或发放。请核对实际作用。</p>';
  if(v.link==='章节线索')head+='<p class="libCaveat">根据配置所属章节或扩展归类，未定位到具体流程步骤。</p>';
  if(v.ks.length>1&&v.tab!==9&&v.tab!==10){
   let links=libStepSet(v.ks).filter(k=>k!==v.at);
   head+='<details class="libRefs"><summary>其他'+v.link+' · '+links.length+'</summary><div class="xrow">'+links.map(k=>rbtn(k,qRoute(k))).join('')+'</div></details>'
  }
  if(v.tab===0&&FW[id]?.[1]){
   let links=[];fbWalk(FW[id][1],(k,t)=>{if(fbVisible(k)&&t!=='排除')links.push(xButton('f',k,esc(fbName(k))+' ↗'))});
   if(links.length)head+='<details class="libRefs"><summary>构筑学院 · 相关专精与属性</summary><div class="xrow">'+xUnique(links).join('')+'</div></details>'
  }
  if(v.tab===11)head+='<div class="xrow">'+qOpenMap(id)+xButton('l',id,'拾取')+xButton('n',id,'敌人与人物')+xButton('t',id,'触发点')+'</div>'
 }else if(/^[lnt]/.test(code)&&maps[+code.slice(1)])head='<div class="xrow">'+qOpenMap(+code.slice(1))+xButton('t',+code.slice(1),'查看地图资料')+'</div>';
 $('xcontent').insertAdjacentHTML('afterbegin',head);
 if(write)libWrite(code);
 if(libSmall()&&write)$('xback').focus({preventScroll:true})
}
function libStar(){
 let s=libState,code=s.code;
 if(libFav.has(code))libFav.delete(code);else libFav.add(code);
 rtPut('codex-fav',[...libFav]);
 let v=libFav.has(code);
 $('libStar').textContent=v?'★ 已收藏':'☆ 收藏';$('libStar').setAttribute('aria-pressed',v);
 if(s.tab===13)libRender(true);else{libNav();let row=$('libList').querySelector('[data-lib="'+code+'"]');if(row){row.querySelector('i')?.remove();if(v)row.insertAdjacentHTML('beforeend','<i>★</i>')}}
}
function libUnpick(write=true){
 if(!$('xPanel').hidden)xRemember();
 $('xPanel').hidden=true;xCurrent='';libState.code='';libBackStack=[];
 document.body.classList.remove('libRead');$('libList').querySelector('.libEntry.active')?.classList.remove('active');if(write){libWrite('',true);$('libList').focus({preventScroll:true})}
}
function libBack(){
 if(!libBackStack.length)return libUnpick();
 let code=libBackStack.pop();libPick(code,false,true);libWrite(code,true)
}
function libLeave(write=false){
 if(!libState.on)return;
 clearTimeout(libTimer);libUnpick(false);libState.on=false;
 document.body.classList.remove('inLib');$('libPage').hidden=true;$('xback').textContent='← 返回';
 $('xmodal').setAttribute('role','dialog');$('xmodal').setAttribute('aria-modal','true');
 for(let el of document.querySelectorAll('[data-lib-inert]')){el.inert=false;delete el.dataset.libInert}
 document.title=libPageTitle;
 if(write){rtWrite(location.hash.slice(1).split('!')[0]||'guide-0',true);libReturn?.focus?.({preventScroll:true})}
}


const FB=XA.forge,FN=FB.nodes,FW=FB.wear,fc=FB.roles;
const fbTheme={Damage:'伤害',CharacteristicBonus:'属性强化',HeroicAct:'英雄壮举',Buff:'增益',Debuff:'减益',EquipmentUsage:'装备专精',Psy:'灵能',AP:'行动点',Crit:'暴击',HealWound:'治疗与创伤',Occupation:'出身',MP:'移动',Armour:'护甲',Dodge:'闪避',TakingDamage:'承伤',Navigator:'导航者',DoT:'持续伤害',SaveCheck:'抗性检定',Parry:'招架',Augmentation:'植入物',Miraculist:'圣迹士',Momentum:'士气',Cover:'掩体',SkillCheck:'技能检定',Consumable:'消耗品'};
const fbCat=['全部','天赋','能力','属性','技能','职业','背景','使仆','特性','效果','规则','关联动作'],fbGroup=o=>o.fx?(/效果|状态/.test(o.t)?'效果':/关联|敌方技能|物品动作/.test(o.t)?'关联动作':'规则'):o.t.includes('天赋')?'天赋':['背景','出身','母星'].includes(o.t)?'背景':['英雄升级','能力'].includes(o.t)?'能力':o.t==='固定特性'?'特性':o.t;
const fbNorm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\s_·\-\(\)（）]/g,'');
const fbText=j=>FN[j]?.d||af[j]?.[1]||'',fbName=j=>FN[j]?.n||'未知',fbThemeOf=j=>fbTheme[FN[j].theme]||'',fbVisible=j=>FN[j]&&!FN[j].internal;
const fbButton=(label,action,cl='',rest='')=>'<button class="fbBtn '+cl+'" onclick="'+esc(action)+'" '+rest+'>'+label+'</button>';
const fbIcon=(j,big='')=>{
 let o=FN[j],a=FB.icons[j];return '<span class="fbIcon '+big+(a?.[1]==='天赋分类图标'?' theme':'')+'" title="'+esc(a?.[1]||o.t)+'">'+(a?'<img alt="" loading="lazy" decoding="async" src="'+FB.pics[a[0]]+'">':esc(o.n.slice(0,1)))+'</span>'
};
const fbFace=(i,big='')=>{let pic=FB.faces[plans[i].n];return pic!=null?'<span class="fbFace '+big+'"><img alt="" loading="lazy" decoding="async" src="'+FB.pics[pic]+'"></span>':fbIcon(fc[aFirst(i)],'captain '+big)};
const fbTag=(s,cl='')=>s?'<span class="fbTag '+cl+'">'+esc(s)+'</span>':'',fbH=(t,n='')=>'<div class="fbH">'+esc(t)+(n!==''?'<small>'+esc(n)+'</small>':'')+'</div>';
const fbSource=j=>xUnique([...(FN[j].src||[]),...(FN[j].auto||[])].map(t=>t[0])).filter(fbVisible);
const fbSummary=j=>{let o=FN[j],r=fbSource(j);return [o.t,o.variant||fbThemeOf(j),r.length?(r.length>3?fbName(r[0])+' 等 '+r.length+' 项':r.map(fbName).join(' / ')):''].filter(Boolean).join(' · ')};
const fbUp=FN.map(()=>[]),fbDown=FN.map(()=>[]),fbUse=FN.map(()=>[]),fbAble=FN.map(()=>[]),fbGiven=FN.map(()=>[]),fbChild=FN.map(()=>[]),fbIndex=[],fbKeys=FN.map(o=>o.k);
const fbWalk=(e,fn,neg=false)=>{if(!e)return;let [op,j]=e;if(op==='&'||op==='|')e.slice(1).forEach(x=>fbWalk(x,fn,neg));else if(op==='!')fbWalk(j,fn,!neg);else if(op==='f'||op==='s'){fn(j,neg?'排除':op==='s'?'属性门槛':'前置');if(op==='s'&&e[3]!=null)fn(e[3],'降低门槛')}};
for(let [j,o]of FN.entries()){
 fbWalk(o.req,(v,t)=>{if(FN[v]){fbUp[j].push([v,t]);if(fbVisible(j))fbDown[v].push([j,t])}});
 if(!fbVisible(j))continue;
 for(let v of o.scale||[])fbAble[v].push(j);
 for(let v of fbSource(j))fbChild[v].push(j);
 for(let v of o.give||[])fbGiven[v]?.push(j)
}
for(let id in FW)fbWalk(FW[id][1],(v,t)=>{if(fbVisible(v))fbUse[v].push([+id,t])});
for(let [j,o]of FN.entries())if(fbVisible(j)){
 let terms=[o.n,o.k,o.t,fbText(j),o.stat?'计算 检定 属性加值 关联属性 '+(o.scale||[]).map(fbName).join(' '):'',...(XA.fx.lazy[j]||[]).map(fbName),fbThemeOf(j),...fbSource(j).map(fbName),...fbUp[j].map(([i])=>fbName(i)),...fbUse[j].filter(t=>t[1]!=='排除').map(([i])=>XA.i[i].n)];
 fbIndex.push({j,t:fbGroup(o),n:fbNorm(o.n),key:fbNorm(terms.join(' '))})
}
const fbState={tab:'全部',filter:'',query:'',type:'',id:459,limit:55,history:[],team:0,heroQ:'',view:0,mode:plans[rtGet('forge-active',0)]?Number(rtGet('forge-active',0)):0,select:null,visible:[],y:0};
const fbSlots=['主手 Ⅰ','副手 Ⅰ','主手 Ⅱ','副手 Ⅱ','护甲','头部','颈部','肩部','手套','足部','饰品 Ⅰ','饰品 Ⅱ'];
const fbGearSlot=(j,k)=>{let t=XA.i[j]?.t;return k<4?t==='武器'&&(!(k%2)||!FW[j]?.[0])||t==='盾牌'&&!!(k%2):k>=10?t==='饰品':fbSlots[k]===t};
const fbId=k=>fbKeys.indexOf(k);
const fbIdentity=new Set(['ManipulusOccupation_Feature','KabaliteDraconOccupation_Feature','Pasqual_Background_Feature','SpaceMarineEquipment_Feature','SpaceMarineEquipment_Proficiency','AeldariArmourProficiency_Feature','DrukhariArmourProficiency_Feature','AeldariRace','SanctionedPsyker'].map(fbId));
function fbKnown(z,lv=55,stop='',rows=aSlots(z)){
 let counts=new Map(),b=plans[z.i],h=aHero(z.i);
 function grant(j,num=1){
  if(j==null||!FN[j])return;
  let old=counts.get(j)||0;counts.set(j,old+num);
  if(!old)for(let a of FN[j].give||[])grant(a)
 }
 for(let j of h?FB.heroes[b.n]:[FB.kit[z.w],FB.kit[z.o]])grant(j);
 for(let k of h?.p||[])grant(FB.kit[k]);
 let origin=h?h.p.join(' '):z.o;
 if(origin.includes('SanctionedPsyker'))grant(fbId('SanctionedPsyker'));
 if(/Psyker/.test(origin))grant(fbId('PsyRating0'));
 for(let k of h?.school||[])grant(FB.kit[k]);
 for(let row of rows){
  if(row.l>lv)break;
  grant(fc[row.k]);row.f.forEach(j=>grant(j));
  for(let s of row.slots){if(stop===s.key)return counts;if(s.v!=null)grant(s.v)}
 }
 return counts
}
function fbEval(e,known,lv,z){
 if(!e)return 1;
 let [op,j,n,m,r]=e;
 if(op==='!' )return -fbEval(j,known,lv,z);
 if(op==='&'||op==='|')return (op==='&'?Math.min:Math.max)(...e.slice(1).map(v=>fbEval(v,known,lv,z)));
 if(op==='l')return lv>=j?1:-1;
 if(op==='s'){let val=z.panel?.[j];return val==null||val===''?0:+val>=n-(m!=null&&known.has(m)?r:0)?1:-1}
 if(op==='f')return (known.get(j)||0)>=Math.max(1,n||1)?1:af[j]!=null||fbIdentity.has(j)||FN[j].t==='职业'||FB.heroes[plans[z.i].n]?.includes(j)?-1:0;
 return 0
}
const fbBranchName={MainPlayer:'主角身份限制',NoShield:'盾牌限制',MachineTrait:'机械特性',AugmentTier:'植入物阶级',MasterHasFacts:'主人特性'};
function fbCondition(e,known=null,lv=55,z=null,depth=0){
 if(!e)return '';
 let [op,j,n,m,r]=e,html='',v=known?fbEval(e,known,lv,z):0,cls=known?(v===1?'yes':v===-1?'no':'maybe'):'';
 if(op==='&'||op==='|')return '<div class="fbLogic '+cls+'"><b>'+(op==='&'?'全部满足':'任一满足')+'</b><div>'+e.slice(1).map(q=>fbCondition(q,known,lv,z,depth+1)).join('')+'</div></div>';
 if(op==='!')return '<div class="fbLogic excl '+cls+'"><b>不得满足</b><div>'+fbCondition(j,null,lv,z,depth+1)+'</div></div>';
 if(op==='f')html=fbChip(j)+(n>1?' ≥ '+n+' 阶':'');
 if(op==='s')html=fbChip(j)+' ≥ '+(known&&m!=null&&known.has(m)?n-r:n)+(m!=null?'　'+fbChip(m)+' 可从 '+n+' 降至 '+(n-r):'');
 if(op==='l')html='角色等级 ≥ '+j;
 if(op==='?')html=fbBranchName[j]||j;
 return '<div class="fbLeaf '+cls+'">'+(known?'<em>'+(v===1?'✓':v===-1?'缺':'?')+'</em>':'')+html+'</div>'
}
function fbChip(j,sub='',cls=''){
 if(!fbVisible(j))return '<span class="fbTag">角色内部标记</span>';
 return fbButton(fbIcon(j)+'<span>'+esc(fbName(j))+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>','fbInspect('+j+')','fbChip '+cls,'data-fact="'+j+'"')
}
function fbMore(list,draw,n=7){return list.slice(0,n).map(draw).join('')+(list.length>n?'<details class="fbMore"><summary>再看 '+(list.length-n)+' 项</summary><div class="fbWrap">'+list.slice(n).map(draw).join('')+'</div></details>':'')}
function fbGo(c){xShow(c)}
function fbFrame(tab,content){
 let st=fbState;
 return '<div id="fbFrame"><div class="fbTop"><div class="fbBrand"><svg width="35" height="37" viewBox="0 0 40 42" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 8l16 7 16-7-4 7-12 6-12-6zM4 19l16 8 16-8-6 8-10 6-10-6zM20 2l4 4-4 4-4-4zM20 32v8"/></svg><div>构筑学院<small>ROGUE TRADER　/　1.7.2</small></div></div><div class="fbTabs">'+['构筑百科','角色路线','升级与配装','我的方案','作者推荐'].map((n,i)=>fbButton(n+(i===3?' <small>'+aStash.length+'</small>':''),"fbGo('"+['r6','r14','g'+st.mode,'r15','r16'][i]+"')",tab===i?'active':'','id="fbNav'+i+'"')).join('')+'</div><div class="fbTopEnd">'+fbButton('战斗手册',"fbGo('r7')",'soft')+fbButton('资料库',"fbGo('r0')",'soft')+fbButton('返回攻略　×','xHide()','exit')+'</div></div>'+content+'<div id="fbToast" role="status"></div></div>'
}
function fbBook(id){
 let s=fbState;if(fbVisible(id))s.id=id;
 let scope=['',...Object.keys(fc),...XA.worlds,...XA.origins,'BaseCharacterFeatures'];
 return fbFrame(0,'<div class="fbBook"><div class="fbCatalog"><div class="fbTools"><label class="fbSearch"><span>⌕</span><input id="fbQ" placeholder="名称、效果、前置或装备" aria-label="百科搜索" value="'+esc(s.query)+'" oninput="fbFilter(\'query\',this.value)">'+fbButton('×',"fbFilter('query','')",'clear','aria-label="清空搜索"')+'</label><div id="fbCats"></div><div class="fbPair"><select aria-label="来源" id="fbScope" onchange="fbFilter(\'filter\',this.value)">'+scope.map(k=>'<option value="'+esc(k)+'" '+(s.filter===k?'selected':'')+'>'+esc(k?(fc[k]!=null?aName(k):fbName(FB.kit[k])):'全部职业与出身')+'</option>').join('')+'</select><select aria-label="关系" onchange="fbFilter(\'type\',this.value)">'+['','有前置','有后续','涉及装备','有属性关联'].map(k=>'<option '+(s.type===k?'selected':'')+' value="'+k+'">'+(k||'全部关系')+'</option>').join('')+'</select>'+fbButton('重置','fbReset()','soft')+'</div><div class="fbCount" id="fbCount"></div></div><div id="fbRows" onscroll="fbScroll(this)"></div></div><div id="fbReader"></div></div>')
}
function fbReset(){Object.assign(fbState,{query:'',tab:'全部',filter:'',type:'',limit:55});$('fbScope').value='';$('fbScope').nextElementSibling.value='';$('fbQ').value='';fbList(true)}
function fbFilter(k,v){
 let s=fbState;s[k]=v;s.limit=55;if(k==='query'&&!v)$('fbQ').value='';
 fbList(true)
}
function fbList(select=false,append=false){
 let s=fbState,qs=s.query.trim().split(/\s+/).map(fbNorm).filter(Boolean),source=fc[s.filter]??FB.kit[s.filter];
 let vals=fbIndex.filter(({j,key})=>(source==null||j===source||fbSource(j).includes(source))&&(!s.type||[false,fbUp[j].length||FN[j].req,fbDown[j].length,fbUse[j].length,FN[j].scale?.length||fbAble[j].length][['','有前置','有后续','涉及装备','有属性关联'].indexOf(s.type)])&&qs.every(q=>key.includes(q)));
 let tally=t=>t==='技能'?new Set(vals.filter(v=>v.t===t).map(v=>FN[v.j].stat)).size:vals.filter(v=>t==='全部'||v.t===t).length;
 $('fbCats').innerHTML=fbCat.map(t=>fbButton(t+'<small>'+tally(t)+'</small>',"fbFilter('tab','"+t+"')",t===s.tab?'active':'')).join('');
 let score=v=>v.n===fbNorm(s.query)?0:qs.length&&qs.every(q=>v.n.includes(q))?1:v.j===459?2:v.t==='属性'?3:v.t==='技能'?4:5;
 let list=s.visible=vals.filter(v=>s.tab==='全部'||v.t===s.tab).sort((a,b)=>score(a)-score(b)||a.j-b.j).map(v=>v.j);
 if(select&&list.length)s.id=list[0];
 $('fbCount').innerHTML='<span>'+list.length.toLocaleString()+' 条记录'+(s.tab==='技能'&&list.includes(632)&&list.includes(23)?' · 亚空间知识有两种来源':'')+'</span><span>前置　/　后续</span>';
 let node=$('fbRows'),y=node.scrollTop;
 let row=j=>'<button class="fbRow '+(j===s.id?'active':'')+'" data-j="'+j+'" onclick="fbInspect('+j+')">'+fbIcon(j)+'<span><b>'+esc(fbName(j))+'</b><small>'+esc(fbSummary(j))+'</small></span><em>'+fbUp[j].length+'　/　'+fbDown[j].length+'</em></button>';
 let html=list.slice(append?s.limit-55:0,s.limit).map(row).join('');
 if(append){$('fbNext')?.remove();node.insertAdjacentHTML('beforeend',html)}else node.innerHTML=html||'<div class="fbEmpty">本分类无结果，可切换分类或重置。</div>';
 if(list.length>s.limit)node.insertAdjacentHTML('beforeend',fbButton('显示更多','fbNextPage()','more','id="fbNext"'));
 if(!append){node.scrollTop=select?0:y;if(select&&!list.length){$('fbReader').innerHTML='<div class="fbEmpty">本次筛选没有匹配条目。试试其他关键词或放宽筛选。</div>'}else{fbShowDetail(s.id);if(select)fbURL(s.id,true)}}
}
function fbNextPage(){fbState.limit+=55;fbList(false,true)}
function fbScroll(el){if(el.scrollHeight-el.clientHeight-el.scrollTop<160&&fbState.limit<fbState.visible.length)fbNextPage()}
function fbURL(j,replace=false){
 let code='f'+j;if(!fbVisible(j)||code===xCurrent)return;
 let base=location.hash.slice(1).split('!')[0]||'guide-0';rtWrite(base+'!'+code,replace);xCurrent=code
}
function fbInspect(j){
 if($('lxDialog')?.open)return lxOpen(j);
 let s=fbState;if(!fbVisible(j))return;
 if($('fbReader')&&!$('fbOverlay')){
  if(j!==s.id){s.history.push(s.id);s.id=j;fbURL(j)}
  $('fbRows').querySelector('.active')?.classList.remove('active');$('fbRows').querySelector('[data-j="'+j+'"]')?.classList.add('active');fbShowDetail(j);$('fbFrame').classList.add('focusDetail')
 }else if($('fbFrame'))fbOverlayInfo(j);else xShow('f'+j)
}
function fbShowDetail(j){let el=$('fbReader');if(!el)return;el.innerHTML='<div class="fbReadInner">'+fbDetail(j)+'</div>';el.scrollTop=0}
function fbPrev(){
 let h=fbState.history,j=h.pop();
 if(j!=null){fbState.id=j;fbURL(j,true);fbList(false)}else $('fbFrame').classList.remove('focusDetail')
}

function fbTree(j,dir,depth=0,path=[]){
 let list=(dir?fbDown[j]:fbUp[j]).filter(([v,t])=>fbVisible(v)&&!path.includes(v)&&v!==j&&t!=='排除');
 if(!list.length||depth===4)return '';
 return '<ul class="fbTree">'+list.slice(0,18).map(([k,t])=>'<li>'+fbChip(k, t==='前置'?'':t)+fbTree(k,dir,depth+1,[...path,j])+'</li>').join('')+(list.length>18?'<li>另有 '+(list.length-18)+' 项，见直接关系。</li>':'')+'</ul>'
}
function fbVariant(i){
 let o=XA.i[i];
 if((sameItemNames.get(o.n)?.length||0)<2)return '';
 let v=(o.f||[]).find(a=>['基础伤害','护甲','偏转','穿甲'].includes(a[0]));
 return (v?v[0].replace('基础','')+' '+v[1]+' · ':'')+(i===400?'Fire':i===401?'Fury':o.key)
}
function fbLinkGear(i,reason=''){
 let o=XA.i[i];return fbButton(libArt({tab:0,code:'i'+i})+'<span>'+esc(o.n)+'<small>'+esc([(reason||o.kind),fbVariant(i)].filter(Boolean).join(' · '))+'</small></span>','fbItem('+i+')','fbChip')
}
function fbGraph(j){
 let o=FN[j],up=fbUp[j],down=fbDown[j],req=o.req,sc=o.scale||[],out=fbAble[j],src=fbSource(j),gear=fbUse[j].filter(t=>t[1]!=='排除'),gives=(o.give||[]).filter(fbVisible),given=fbGiven[j].filter(fbVisible),child=fbChild[j];
 let left=req?fbCondition(req):sc.length?fbMore(sc,t=>fbChip(t,o.t==='技能'?'基础属性':'效果提及'),4):given.length?fbMore(given,k=>fbChip(k,'随附获得'),3):src.length?fbMore(src,k=>fbChip(k,'可选来源'),3):'<small>未列出前置条件</small>';
 let right=down.length?fbMore(down,([v,t])=>fbChip(v,t==='前置'?'前置之一':t),4):out.length?fbMore(out,v=>fbChip(v,FN[v].t==='技能'?'属性影响':'效果提及'),4):gear.length?fbMore(gear,([id,t])=>fbLinkGear(id,t==='降低门槛'?t:'装备要求'),4):gives.length?fbMore(gives,v=>fbChip(v,'同时获得'),4):child.length?fbMore(child,v=>fbChip(v,FN[v].t),4):'<small>无直接后续记录</small>';
 let name=req?'学习条件':sc.length?'属性与技能':given.length?'获得途径':'来源',end=down.length?'后续条件':out.length?'关联效果':gear.length?'关联装备':gives.length?'同时获得':child.length?'可选项目':'后续';
 let lines='<div class="fbDiagram"><div class="fl"><label>'+name+'</label><div>'+left+'</div></div><div class="fbArrow">→</div><div class="fbRoot">'+fbIcon(j,'big')+'<b>'+esc(o.n)+'</b><small>'+o.t+'</small></div><div class="fbArrow">→</div><div class="fr"><label>'+end+'</label><div>'+right+'</div></div></div>';
 if((up.length&&up.some(([k])=>fbUp[k].length))||down.some(([k])=>fbDown[k].length))lines+='<details class="fbChains"><summary>展开多级依赖树　·　沿分支追溯，最多四层</summary><div class="fbTreePair">'+[0,1].map(d=>'<div><small>'+(d?'后续项目':'前置项目')+'</small>'+fbChip(j)+(fbTree(j,d)||'<p>没有更多层级</p>')+'</div>').join('')+'</div><small>树按引用展开。可选路径和排除项请在每一项的条件中核对。</small></details>';
 return lines
}
const fbReadMore={Navigator_Occupation_Feature:'卡西娅的导航者背景。可在职业选择以外学习导航者专属能力与天赋，优先查看下方的来源项目。',ImperialWorld_Feudal_Homeworld:'帝国世界的同伴预设。具体加成请结合角色的入队数据查看。',ColdTraderOrigin:'婕伊的出身标记。与她的阵营和交易相关能力配合使用。',ShieldTalentsList_Feature:'盾牌相关的训练选项。部分角色受种族或出身限制，装备前请查看各项排除条件。',BaseCharacterFeatures:'不同职业共同使用的升级池，包含武器与护甲专精、属性训练等。每项仍有自己的学习条件。',Master_CyberEagle_PetUnit:'监察官的使仆单位。相关技能请在使仆分类和监察官职业下查找。'};
function fbDetail(j){
 let o=FN[j],s=fbState,g=fbGroup(o),a=o.ab||[],sources=fbSource(j),usedBy=plans.flatMap((b,i)=>b.want.flat().includes(o.n)||b.a.includes(o.n)||b.s.includes(o.n)||fc[aFirst(i)]===j||fc[b.d]===j?[i]:[]);
 let opts=fbUse[j],gear=opts.filter(([i,t])=>t!=='排除'&& !FW[i][2]),ban=opts.filter(([i,t])=>t==='排除'),over=$('fbOverlay')!=null;
 let html='<div class="fbCrumb">'+(over?'':fbButton('‹ 目录',"$('fbFrame').classList.remove('focusDetail')",'mobileOnly')+(s.history.length?fbButton('← 上一项','fbPrev()','soft'):'')
 )+'<span>百科　/　'+esc(o.t)+'</span><span class="fbGrow"></span>'+(o.fx?'':fbButton('用这项查找方案','fbMatch('+j+')','soft'))+(af[j]!=null?fbButton('＋ 规划到角色','fbApply('+j+')','gold'):'')+'</div>';
 html+='<div class="fbLead">'+fbIcon(j,'big')+'<div><h2>'+esc(o.n)+'</h2><div class="fbWrap">'+fbTag(o.t,'gold')+fbTag(fbThemeOf(j))+fbTag(o.variant&&o.variant+'栏')+fbTag(o.stat==='SkillLoreWarp'?'同一技能有两种来源记录':'')+fbTag((o.auto||[]).map(([v,l])=>fbName(v)+' Lv.'+l).join(' / '))+fbTag(o.req?'有学习条件':'')+fbTag(FB.icons[j]?.[1]?.includes('分类')?'共用分类图标':'')+'</div></div></div>';
 html+='<div class="fbDescription">'+fxText(fbText(j)||fbReadMore[o.k]||'此项用于判断角色身份、职业或可选范围，请对照下方来源与关联项目。',j)+'</div>';
 if(a.length)html+='<div class="fbWrap">'+a.map(([n,ap,r,range,d])=>'<div class="fbAbility">'+(a.length>1?esc(n)+'　':'')+fbTag(ap+' AP','teal')+fbTag(({Personal:'自身',Weapon:'按武器射程',Custom:range+' 格',Touch:'接触',Unlimited:'不限距离'})[r]||'')+(d?'<details><summary>动作说明</summary>'+fxText(d,j)+'</details>':'')+'</div>').join('')+'</div>';
 html+=fxBody(j);if(o.fx)return html+fxFooter(j);
 html+=fbH('依赖关系','点任一节点继续查找')+fbGraph(j)+'<div class="fbHint">“前置之一”可能属于任选分支。属性关联来自规则或效果文本，不等于学习要求。装备另有职业与身份限制。</div>';
 function section(t,arr,display,n=9){if(arr.length)html+=fbH(t,arr.length)+'<div class="fbWrap">'+fbMore(arr,display,n)+'</div>'}
 if(o.req)section('效果涉及的属性与技能',o.scale||[],v=>fbChip(v));
 if(fbDown[j].length)section('受此项影响的技能与效果',fbAble[j],v=>fbChip(v,FN[v].t),10);
 section('来源与栏位',sources,v=>fbChip(v,xUnique((o.src||[]).filter(t=>t[0]===v).map(t=>acLab[t[1]]||'创建角色')).join(' / ')));
 if(o.req||o.scale?.length)section('由这些项目授予',fbGiven[j].filter(fbVisible),v=>fbChip(v));
 if(fbDown[j].length||fbAble[j].length||gear.length)section('随附获得',(o.give||[]).filter(fbVisible),v=>fbChip(v));
 if(fbDown[j].length||fbAble[j].length||gear.length||o.give?.length)section('此来源的升级选项',fbChild[j],v=>fbChip(v,FN[v].t),10);
 if(fbDown[j].length||fbAble[j].length)section('相关装备',gear,([i,t])=>fbLinkGear(i,t==='降低门槛'?t:'装备要求'),6);
 if(ban.length)html+='<details class="fbChains"><summary>装备排除条件涉及此项 · '+ban.length+'</summary><div class="fbWrap">'+fbMore(ban,([i])=>fbLinkGear(i,'排除条件'),8)+'</div></details>';
 html+=fxReverse(j);
 section('推荐路线中使用',usedBy,i=>fbButton(fbFace(i)+'<span>'+esc(plans[i].n)+'<small>'+esc(plans[i].t)+'</small></span>',"fbGo('g"+i+"')",'fbChip'),6);
 return html+'<div class="fbFoot">本机配置　'+esc(o.k)+'　·　'+esc(FB.icons[j]?.[1]||'未配置独立图标')+'</div>'
}
function fbMatch(j){
 let s=fbState;s.heroQ=fbName(j);s.team=0;fbGo('r14')
}
function fbHeroList(){
 let s=fbState;
 return fbFrame(1,'<div class="fbScroll"><div class="fbPage"><div class="fbPageHead"><div><small>BUILD ROUTES　 /　01–20</small><h2>本站方案 · 选择角色与打法</h2><p>这里的 20 条路线由本站编排。每条路线可查 1–55 级选择与配合、分章装备和动态面板。已有草稿可用「套用 55 级推荐」切换到新路线。</p></div>'+fbButton('维维豆糕 / Neoseeker　→',"srcCompare()",'gold')+'</div><div class="fbLine"><label class="fbSearch"><span>⌕</span><input id="fbHeroQ" placeholder="角色、专精、装备、属性…" value="'+esc(s.heroQ)+'" oninput="fbState.heroQ=this.value;fbHeroes()">'+fbButton('×',"fbState.heroQ=$('fbHeroQ').value='';fbHeroes()",'clear')+'</label><div class="fbWrap" id="fbTeam"></div></div><div id="fbGrid"></div>'+fbH('如何搭配一支队伍')+'<div class="fbHint">安排指挥、承伤、爆发、破甲、控制和机动补位，再分配运动、爆破、科技使用、劝说、警觉和医疗。主角先确认想用的装备与检定职责，再选母星和出身。职业每级的固定项与可选栏分开记录，预置等级以同伴蓝图为参考。</div><div class="fbWrap">'+aLink(acRefs[0],'同伴路线参考')+aLink(acRefs[1],'主角职业组合')+'</div></div></div>')
}
function fbHeroes(){
 let s=fbState;
 $('fbTeam').innerHTML=['全部','主角','本篇','扩展','隐藏同伴'].map((n,i)=>fbButton(n,'fbState.team='+i+';fbHeroes()',s.team===i?'active':'')).join('');
 $('fbGrid').innerHTML=plans.map((p,i)=>{
  let h=aHero(i),z=aDraft[i]||aFresh(i),type=i<3?1:i<13?2:i<17?3:4;
  let text=fbNorm([p.n,p.t,aFirst(i),p.d,...p.a,...p.s,...p.want.flat(),...pgRoute[i].flat().map(j=>XA.i[j].n),...p.i.map(j=>XA.i[j].n),p.warn,...(h?.b||[]),...aSlots(z).flatMap(r=>[...r.f,...r.slots.flatMap(t=>t.list)]).map(fbName)].join(' '));
  if(s.team&&s.team!==type||!s.heroQ.trim().split(/\s+/).every(q=>text.includes(fbNorm(q))))return '';
  return '<button class="fbHero acHero" onclick="xShow(\'g'+i+'\')"><div>'+fbFace(i,'portrait')+'<div><small>本站方案 · '+['','主角','本篇','扩展','隐藏同伴'][type]+'　 /　 '+(h?'预设至 '+h.l+' 级':'自建角色')+'</small><strong>'+esc(p.n)+'</strong><b>'+esc(p.t)+'</b></div></div><div class="fbPath">'+aFirst(i)+'　→　'+aName(p.d)+'　→　典范</div><div class="fbWrap">'+p.a.map(v=>fbTag(v)).join('')+'</div><div class="fbHeroFoot">'+p.i.slice(0,4).map(j=>libArt({tab:0,code:'i'+j})).join('')+'<em>'+(aDraft[i]?(srcRecord(z)?.by||'')+' 继续编辑':'打开路线')+'　↗</em></div></button>'
 }).join('')||'<div class="fbEmpty">没有匹配的角色。可试着清除筛选，或在百科查阅条件。</div>'
}


const fbFreshKey='rt-forge-drafts-172-v2';
function fbValid(z){
 try{
  if(!aValid(z))return false;
  if(z.src!=null&&!XA.authors.plans.some(r=>r.id===z.src&&r.i===z.i))return false;
  if(z.original!=null&&(!z.src||typeof z.original!=='object'||Array.isArray(z.original)||!Object.entries(z.original).every(([k,j])=>/^\d{1,2}-\d$/.test(k)&&Number.isInteger(j)&&af[j])))return false;
  let attr=j=>Number.isInteger(j)&&j>=2&&j<=10;
  if(z.level!=null&&(!Number.isInteger(z.level)||z.level<1||z.level>55)||z.hand!=null&&![0,1].includes(z.hand)||z.imperial!=null&&!attr(z.imperial)||z.start!=null&&(!Array.isArray(z.start)||z.start.length!==6||z.start.some(j=>!attr(j)||z.start.filter(v=>j===v).length>2)))return false;
  if(z.panel&&Object.entries(z.panel).some(([k,v])=>!(/^\d+$/.test(k)&&FN[k]?.t==='属性'&&Number.isInteger(v)&&v>=0&&v<=999)))return false;
  if(z.worn&&(!Array.isArray(z.worn)||z.worn.length!==12||z.worn.some((v,k)=>v!=null&&(!Number.isInteger(v)||!FW[v]||!fbGearSlot(v,k)||k<4&&k%2&&FW[z.worn[k-1]]?.[0]))))return false;
  let rows=aSlots(z);
  return Object.keys(z.pick).every(k=>rows.some(r=>r.slots.some(s=>s.key===k&&!s.preset)))
 }catch{return false}
}
try{for(let z of rtGet(fbFreshKey,[]))if(fbValid(z))aDraft[z.i]=z}catch{}
let fbSavedMsg='',fbToastTimer,fbRecover=true;
function fbDraft(){
 try{localStorage.setItem('rt-book-1-'+fbFreshKey,JSON.stringify(Object.values(aDraft)));fbRecover=true}
 catch{fbRecover=false}
 if($('fbSync'))$('fbSync').textContent=fbRecover?'草稿已在本机保存':'本机存储受限，请导出';
}
function fbToast(t){if(!$('fbToast'))return;clearTimeout(fbToastTimer);$('fbToast').textContent=t;$('fbToast').classList.add('show');fbToastTimer=setTimeout(()=>$('fbToast')?.classList.remove('show'),3200)}
function fbSuggest(z){return pgFill(z)}
function fbPreview(i){return aDraft[i]||fbSuggest(aFresh(i))}
function fbGet(i){
 let z=aDraft[i]??=fbSuggest(aFresh(i));z.panel??={};z.worn??=aHero(i)?pgBody(z):Array(12).fill(null);return z
}
const fbMark=v=>fbTag(v===1?'已满足':v===-1?'条件不符':'待核对',v===1?'teal':v===-1?'red':'gold');
function fbAudit(z,rows){
 let list=[],empty=0,total=0,inUse=new Map();
 for(let r of rows){
  for(let j of r.f)inUse.set(j,r.l);
  for(let sl of r.slots){
   if(!sl.preset)total++;
   if(sl.v==null){if(!sl.preset)empty++;continue}
   let j=sl.v,known=fbKnown(z,r.l,sl.key,rows);
   if(!sl.preset){
    let v=fbEval(FN[j].req,known,r.l,FN[j].req?pgForCheck(z,known,r.l,rows):z),wrong=!sl.list.includes(j),over=pgBlocked(r,sl,rows,j),repeat=over||known.has(j)&&af[j][4]===1&&!FN[j].stat;
    if(v!==1||wrong||repeat)list.push({j,sl,r,known,v:wrong||repeat?-1:v,msg:wrong?'不在该栏可选范围':over?'累计进阶已达上限':repeat?'此前已获得':v===0?'需核对属性或身份':'缺少前置或触发排除'})
   }
   inUse.set(j,r.l)
  }
 }
 return {list,empty,total,inUse,known:fbKnown(z,55,'',rows)}
}
const fbTitles=['01–15 级','16–35 级','36–55 级','装备配置','条件核对','笔记与备份','动态面板','本站分章装备'];
function fbEditor(i){
 let s=fbState,h=aHero(i),b=plans[i],z=fbGet(i);
 aMode=i;
 if(i!==s.mode||!s.started){s.mode=i;s.started=true;s.view=(h?.l||0)>=35?2:(h?.l||0)>=15?1:0}
 let rows=aSlots(z),a=fbAudit(z,rows),done=a.total-a.empty;
 let cols='<div class="fbEditTop"><div>'+fbFace(i,'head')+'<div><small>'+esc(b.n)+'　 /　 '+esc(srcRecord(z)?.by||'本站方案')+'</small><input id="aName" maxlength="100" aria-label="方案名称" value="'+esc(z.name)+'" oninput="fbEditName(this.value)"></div></div><div><span id="fbSync">'+(fbRecover?'自动保存草稿':'存储受限，请导出')+'</span>'+fbButton('另存为','fbSave(true)','soft')+fbButton('保存方案','fbSave()','gold','id="aSave"')+fbButton('导出','fbExport()','soft','id="aExport"')+'</div></div>';
 let left='<div class="fbAside"><div class="fbSideBlock"><div class="fbLine"><b>角色与路线</b>'+fbButton('换角色 ↗',"fbGo('r14')",'soft')+'</div>';
 let select=(prop,t,opts,label,locked=false)=>'<label>'+t+'<select data-ak="'+prop+'" onchange="fbCareer(this)" '+(locked?'disabled':'')+'>'+opts.map(k=>'<option value="'+esc(k)+'" '+(z[prop]===k?'selected':'')+'>'+esc(label(k))+'</option>').join('')+'</select></label>';
 let legal=aLegal(z.c,h?.p.join(' ')||z.o,i);
 left+='<div class="fbFields">'+(h?'<div class="fbHint">'+esc(h.b.join(' · '))+'<br>预置至 '+h.l+' 级，以实际入队状态为准。</div>':select('w','母星',XA.worlds,k=>ae[k].n)+select('o','出身',XA.origins,k=>ae[k].n))+select('c','一阶',Object.keys(ac).filter(k=>ac[k].t==='One'),aName,!!h)+select('d','二阶',legal,aName,legal.length===1)+'</div>';
 left+='<div class="fbWrap">'+(h?h.p:[z.w,z.o]).map(v=>FB.kit[v]!=null?fbChip(FB.kit[v]):'').join('')+'</div></div>';
 left+='<div class="fbSideBlock"><div class="fbLine"><b>自选进度</b><small>'+done+' / '+a.total+'</small></div><div class="fbMeter"><i style="width:'+Math.round(done*100/Math.max(a.total,1))+'%"></i></div><div class="fbWrap">'+fbButton('套用 55 级推荐','pgReplace()','gold')+fbButton('本站补空位','fbFill()','teal')+fbButton('清空自选','fbClear()','soft')+'</div><div class="fbHint">补空位保留已有选择。套用 55 级推荐会恢复本站职业与建角路线，装备和笔记保留。</div></div>';
 left+='<div class="fbSideBlock"><b>本站参考 · 属性与技能</b><div class="fbWrap">'+[...b.a,...b.s].map(t=>{let j=FN.findIndex(o=>o.stat&&o.n===t);return j>=0?fbChip(j):fbTag(t)}).join('')+'</div></div>';
 left+='<div class="fbSideBlock"><b>'+esc(srcRecord(z)?.by||'本站')+' · 推荐装备</b><div class="fbWrap">'+(srcRecord(z)?.gear||b.i).slice(0,12).map(j=>fbButton(libArt({tab:0,code:'i'+j}),'fbItem('+j+')','fbThumb','title="'+esc(XA.i[j].n)+'"')).join('')+'</div>'+fbButton('管理武器和防具 →','fbView(3)','soft')+'</div></div>';
 let stage=s.view;
 let main='<div id="fbBench"><div class="fbBenchTabs">'+fbTitles.map((t,j)=>fbButton(t+(j===4?' · '+a.list.length:''),'fbView('+j+')',stage===j?'active':'','data-view="'+j+'"')).join('')+'</div><div id="fbWork">';
 let original=z.c===aFirst(i)&&z.d===b.d;
 let guide='<details class="fbGuide" '+(s.guide!==false&&stage<3?'open':'')+' ontoggle="if(fbState.view<3&&this.isConnected)fbState.guide=this.open"><summary>'+esc(b.t)+'　·　推荐打法与选择依据'+(original?'':'（原路线参考）')+'</summary><div><b>回合顺序</b><p>'+fxText(b.turn)+'</p><b>配装与限制</b><p>'+fxText(b.warn)+'</p>'+(b.vid?aVideo(b.vid):'')+'</div></details>';
 if(srcRecord(z)){let r=srcRecord(z);guide='<details class="fbGuide"><summary>'+esc(r.title)+' · 查看原始出处</summary><div><p>'+fxText(r.note||'可在作者推荐查看等级表及可选替代项。')+'</p>'+srcLinks(r)+'</div></details>'}
 main+=srcIntro(z)+(stage===6?'':pgRibbon(z,rows))+(stage<3?guide+fbStage(z,rows,a):stage===3?fbArmory(z,a):stage===4?fbChecks(z,rows,a):stage===6?pgLive(z,rows):stage===7?pgWhere(z,rows):fbNotes(z)+guide);
 return fbFrame(2,cols+'<div class="fbEditor">'+left+main+'</div></div></div>')
}
function fbStage(z,rows,a){
 let t=fbState.view,p=plans[z.i],k=[z.c,z.d,'典范'][t],list=rows.filter(r=>r.t===t),want=srcRecord(z)?[]:p.want[t].map(n=>FN.findIndex((o,j)=>af[j]&&o.n===n)).filter(j=>j>=0);
 let links=pgPlanLinks(z,rows);let h=fbH(aName(k)+'　·　'+fbTitles[t],list.filter(r=>!r.preset).flatMap(r=>r.slots).filter(s=>s.v==null).length+' 栏待选');
 h+='<div class="fbWrap">'+fbChip(fc[k],'职业详情')+want.map(j=>fbChip(j,a.inUse.has(j)?'已选 · '+a.inUse.get(j)+' 级':'备选')).join('')+'</div><div class="fbLvBar">'+list.map(r=>fbButton(rtFmt(r.l),'fbJump('+r.l+')',r.preset?'dim':a.list.some(v=>v.r===r)?'warn':r.slots.some(sl=>sl.v==null)?'':'ok')).join('')+'</div>';
 if(!t&&!aHero(z.i))h+='<div class="pgBuild">建角分配　'+[...new Set(z.start||pgMainStats[z.i])].map(j=>fbName(j)+' +'+5*(z.start||pgMainStats[z.i]).filter(v=>v===j).length).join('　')+(z.w===XA.worlds[0]?'　人类精英 · '+fbName(z.imperial||6)+' +10':'')+fbButton('调整','fbView(6)','soft')+'</div>';
 h+=list.map(r=>'<div class="fbLevel" id="fbLv'+r.l+'"><div><b>'+rtFmt(r.l)+'</b><small>'+(r.preset?'预置':'等级')+'</small></div><div class="fbPicks">'+r.f.map(j=>'<div><label>固定</label>'+fbChip(j)+'</div>').join('')+r.slots.map(sl=>{
  let issue=a.list.find(v=>v.sl===sl);
  return '<div><label>'+esc(acLab[sl.g]||'升级')+srcTag(z,r,sl)+'</label>'+(sl.v!=null?fbChip(sl.v):r.preset?fbChip(pgAlt[z.i]?.[sl.key],'重训参考 · 不计入面板'):'')+(issue?fbTag(issue.msg,issue.v<0?'red':'gold'):'')+(sl.preset?'':fbButton(sl.v==null?'＋ 选择':'更换',"fbPicker('"+sl.key+"')",sl.v==null?'pick':'soft','data-pick="'+sl.key+'"'))+'</div>'
 }).join('')+'</div></div>'+pgWhy(z,r,rows,links)).join('');
 return h+(t<2?fbButton('继续至 '+fbTitles[t+1]+'　→','fbView('+(t+1)+')','gold nextstage'):fbButton('检查装备与升级条件 →','fbView(4)','gold nextstage'))
}
function fbJump(l){
 let t=l>35?2:l>15?1:0;if(fbState.view!==t)fbView(t);
 $('fbLv'+l)?.scrollIntoView({block:'start'});$('fbLv'+l)?.animate([{background:'#415144'},{background:'transparent'}],{duration:1050})
}
function fbRefresh(msg='',top=false){
 let y=$('fbWork')?.scrollTop||0,left=document.querySelector('.fbAside')?.scrollTop||0,edit=document.querySelector('.fbEditor')?.scrollTop||0;
 fbDraft();$('xcontent').innerHTML=fbEditor(fbState.mode);
 if(!top){$('fbWork').scrollTop=y;document.querySelector('.fbEditor').scrollTop=edit}
 document.querySelector('.fbAside').scrollTop=left;
 if(msg)fbToast(msg)
}
function fbView(t){fbState.view=t;fbRefresh('',true);document.querySelector('#fbBench .fbBenchTabs .active')?.scrollIntoView({block:'nearest',inline:'nearest'});if(innerWidth<=820)$('fbBench').scrollIntoView({block:'start'})}
function fbEditName(v){fbGet(fbState.mode).name=v;fbDraft()}
function fbCareer(el){
 let z=fbGet(aMode),k=el.dataset.ak,from=k==='d'?16:1;
 if(z[k]===el.value)return;
 if(Object.keys(z.pick).some(key=>parseInt(key)>=from)&&!confirm('更换后清空 '+from+' 级起的自选项目？已保存的方案保留。')){el.value=z[k];return}
 z[k]=el.value;let legal=aLegal(z.c,aHero(aMode)?.p.join(' ')||z.o,z.i);if(!legal.includes(z.d))z.d=legal[0];
 for(let key in z.pick)if(parseInt(key)>=from){delete z.pick[key];if(z.original)delete z.original[key]}
 fbRefresh('职业路线已更新，请核对现有装备。')
}
function fbFill(){let z=fbGet(aMode),a=Object.keys(z.pick).length;fbSuggest(z);fbRefresh('补入 '+(Object.keys(z.pick).length-a)+' 项推荐选择')}
function fbClear(){if(confirm('清空自选升级项目？已保存版本、装备与预置等级保留。')){fbGet(aMode).pick={};if(fbGet(aMode).src)fbGet(aMode).original={};fbRefresh('已清空自选栏位')}}
function fbChecks(z,rows,a){
 let auto=pgCalc(z,pgLv(z),rows).panel;let alt=[...z.worn.filter(v=>v!=null),...z.items].filter(i=>FW[i]),gear=xUnique(alt);
 return fbH('面板属性','用于核对数值门槛')+'<div class="fbHint">留空自动按各级已学项目与当前穿戴判断。手填值优先用于门槛，不更改动态面板。没有历史装备记录，试穿装备可能影响早期条件。</div><div class="fbStatGrid">'+FN.slice(2,11).map((o,i)=>'<label>'+fbIcon(i+2)+esc(o.n)+'<input type="number" min="0" max="999" aria-label="'+esc(o.n)+'" placeholder="'+auto[i+2]+'" value="'+(z.panel[i+2]??'')+'" onchange="fbPanel('+(i+2)+',this)"></label>').join('')+'</div>'+
 fbH('逐级检查',a.list.length+' 处需核对　·　'+a.empty+' 栏待选')+xN('逐级读取固定能力与已选项目，核对前置、排除、等级及重复选择。初始特性、剧情和模组可能改变结果，绿色仅表示已建模的条件满足。')+(a.list.map(v=>'<div class="fbCheck"><div class="fbLine">'+fbChip(v.j,'第 '+v.r.l+' 级')+fbTag(v.msg,v.v===0?'gold':'red')+fbButton('回到栏位','fbJump('+v.r.l+')','soft')+'</div>'+fbCondition(FN[v.j].req,v.known,v.r.l,z)+'</div>').join('')||'<p class="fbHint">已填写的栏位未发现明确冲突。</p>')+
 fbH('装备要求',gear.length+' 件')+gear.map(i=>fbGearInfo(i,z,a.known)).join('')
}
function fbPanel(j,el){
 let v=el.value,z=fbGet(aMode),focus=document.activeElement?.getAttribute('aria-label');
 if(!v)delete z.panel[j];else z.panel[j]=Math.max(0,Math.min(999,Math.round(+v)));fbRefresh();
 if(focus)Array.from(document.querySelectorAll('.fbStatGrid input')).find(t=>t.getAttribute('aria-label')===focus)?.focus({preventScroll:true})
}
function fbGearInfo(i,z,known){
 let lv=pgLv(z);known=fbKnown(z,lv);z=pgForCheck(z,known,lv,aSlots(z),z.worn?.indexOf(i)??-1);let w=FW[i],o=XA.i[i],check=w?.[1];return '<div class="fbCheck"><div class="fbLine">'+fbLinkGear(i)+(check?fbMark(fbEval(check,known,lv,z)):fbTag('未列专门条件'))+'</div>'+fbCondition(check,known,lv,z)+(w?.[2]?fbTag(w[2],'red'):'')+'</div>'
}
function fbArmory(z,a){
 let b=plans[z.i],slots=z.worn;
 let html=fbH('装备栏','两套武器　/　八个穿戴栏')+'<div class="fbHint">装备按动态面板的 '+pgLv(z)+' 级核对。双手武器占用同组副手。穿戴栏用于搭配预览，特殊角色的额外部位、植入物及使仆协议可放入备选。</div><div class="fbLoadout">'+fbSlots.map((t,k)=>{
  let j=slots[k],locked=k<4&&k%2&&FW[slots[k-1]]?.[0],e=FW[j]?.[1];
  return '<div class="fbEquip"><div class="fbLine"><b>'+t+'</b>'+(locked?fbTag('双手占用'):fbButton(j!=null?'替换':'＋ 选择','fbPicker('+k+')','soft','data-equip="'+k+'"'))+'</div>'+(j!=null?fbLinkGear(j)+(e?fbMark(fbEval(e,fbKnown(z,pgLv(z)),pgLv(z),pgForCheck(z,fbKnown(z,pgLv(z)),pgLv(z),aSlots(z),k))):'')+fbButton('卸下','fbWear('+k+',null)','soft'):'')+'</div>'
 }).join('')+'</div>';
 html+=fbH('此路线推荐',b.i.length+' 件')+'<div class="fbHint">'+fxText(b.warn)+'</div>'+b.i.map(i=>fbGearRow(i,z,a.known)).join('');
 html+=fbH('备选清单',z.items.length+' / 12')+fbButton('＋ 查找装备',"fbPicker('gear')",'teal')+z.items.map((j,n)=>'<div class="fbLine fbAlt">'+fbLinkGear(j)+fbButton('移出','fbDrop('+n+')','soft')+'</div>').join('');
 return html+fbButton('查看属性与完整限制 →','fbView(4)','gold nextstage')
}
function fbGearRow(i,z,known){
 let html=fbGearInfo(i,z,known),choices=fbSlots.flatMap((t,k)=>fbGearSlot(i,k)&&!(k<4&&k%2&&FW[z.worn[k-1]]?.[0])?[fbButton('放入'+t,'fbWear('+k+','+i+')','soft')]:[]);
 return '<div class="fbKit">'+html+'<div class="fbWrap">'+choices.join('')+(!z.items.includes(i)?fbButton('加入备选','fbWear("gear",'+i+')','soft'):'')+'</div></div>'
}
function fbWear(k,i){
 let z=fbGet(aMode);
 if(k==='gear'){
  if(z.items.includes(i))return fbToast('备选清单已收录');
  if(z.items.length>=12)return fbToast('备选已满，请先移出一件');
  z.items.push(i)
 }else{
  if(i!=null&&(!fbGearSlot(i,k)||k%2&&k<4&&FW[z.worn[k-1]]?.[0]))return;
  if(k<4&&!(k%2)&&FW[i]?.[0]&&z.worn[k+1]!=null){if(!confirm('双手武器将卸下本组副手，继续吗？'))return;z.worn[k+1]=null}
  z.worn[k]=i
 }
 fbRefresh(i==null?'已卸下':'已加入 '+XA.i[i].n)
}
function fbDrop(n){fbGet(aMode).items.splice(n,1);fbRefresh()}

let fbPopup=[],fbChooser=null;
function fbOverlay(html,title,remember=true){
 let old=$('fbOverlay');if(!old){fbPopup=[];$('fbFrame').insertAdjacentHTML('beforeend','<div id="fbOverlay" onclick="if(event.target===this)fbClose()"></div>')}
 else if(remember)fbPopup.push([old.innerHTML,$('fbInside').scrollTop,$('fbFind')?.value]);
 $('fbOverlay').innerHTML='<div role="dialog" aria-label="'+esc(title)+'" aria-modal="true" class="fbFloat"><div class="fbLine fbFloatTop">'+(fbPopup.length?fbButton('← 上一级','fbPop()','soft'):'')+'<b>'+esc(title)+'</b><span class="fbGrow"></span>'+fbButton('关闭 ×','fbClose()','soft','id="fbQuit"')+'</div><div id="fbInside">'+html+'</div></div>';
 $('fbQuit').focus({preventScroll:true})
}
function fbPop(){if(!fbPopup.length)return fbClose();let [s,y,v]=fbPopup.pop();$('fbOverlay').innerHTML=s;$('fbInside').scrollTop=y;if($('fbFind'))$('fbFind').value=v||''}
function fbClose(){$('fbOverlay')?.remove();fbPopup=[];fbChooser=null}
function fbOverlayInfo(j){if(!$('fbOverlay'))fbOverlay('','条目详情');let old=$('fbInside').innerHTML;fbOverlay(fbDetail(j),'百科 · '+fbName(j),!!old)}
function fbItem(i){
 if($('lxDialog')?.open){lxClose();return xShow('i'+i)}
 let z=fbPreview(fbState.mode),known=fbKnown(z),o=XA.i[i];
 fbOverlay('<div class="fbLead">'+libArt({tab:0,code:'i'+i},'big')+'<div><h2>'+esc(o.n)+'</h2>'+fbTag(o.kind)+fbTag(o.key)+'</div></div><p>'+fxText(o.use||o.d||'',-1,i)+'</p><div class="fbWrap">'+(o.f||[]).map(([k,v])=>fbTag(k+' '+v)).join('')+'</div>'+(o.d&&o.use&&o.d!==o.use?'<p>'+fxText(o.d,-1,i)+'</p>':'')+fxGearRefs(i)+fbH('装备条件',z.name)+(FW[i]?fbGearInfo(i,z,known):xN(aReq(i)))+'<div class="fbWrap">'+fbButton('完整资料与获取位置 ↗',"xShow('i"+i+"')",'gold')+($('fbWork')&&FW[i]?fbButton('加入备选','fbWear("gear",'+i+')','teal'):'')+'</div>','装备资料')
}
function fbApply(j){
 let current=fbState.mode,opts=plans.map((p,i)=>{let z=fbPreview(i),rows=aSlots(z),picks=rows.flatMap(r=>r.slots.filter(sl=>!sl.preset&&sl.list.includes(j)).map(sl=>[r,sl])),learned=fbKnown(z,55,'',rows).has(j);
  return {i,picks,learned}
 }).filter(o=>o.picks.length||o.learned).sort((a,b)=>Number(b.i===current)-Number(a.i===current));
 fbOverlay('<p>选择角色后可以指定等级。候选栏按当前路线和学派列出，已学项目与未满足前置会单独提示。</p>'+opts.map(({i,picks,learned})=>'<div class="fbLine fbAlt">'+fbFace(i)+'<div class="fbGrow"><b>'+esc(plans[i].n+' · '+plans[i].t)+'</b><br><small>'+esc(fbPreview(i).name)+'</small></div>'+fbTag(learned?'计划已含此项':picks.length+' 个候选栏')+(picks.length?fbButton('指定等级','fbChooseLv('+j+','+i+')','gold'):fbButton('查看',"xShow('g"+i+"')",'soft'))+'</div>').join('')+(!opts.length?xN('现有路线没有匹配的自选栏。先调整出身、职业或灵能学派，固定项目会按等级自动加入。'):'') ,'规划「'+fbName(j)+'」')
}
function fbChooseLv(j,i){
 let z=fbPreview(i),rows=aSlots(z),html=rows.flatMap(r=>r.slots.filter(sl=>!sl.preset&&sl.list.includes(j)).map(sl=>{
  let known=fbKnown(z,r.l,sl.key,rows),v=pgBlocked(r,sl,rows,j)?-1:fbEval(FN[j].req,known,r.l,pgForCheck(z,known,r.l,rows));
  return '<div class="fbLine fbAlt"><b>Lv. '+r.l+'　'+aName(r.k)+'</b><span class="fbGrow">'+(sl.v==null?'空栏':'替换 '+esc(fbName(sl.v)))+'</span>'+fbMark(v)+fbButton('选在此级',"fbAssign("+i+",'"+sl.key+"',"+j+",true)",'gold')+'</div>'
 })).join('');
 fbOverlay(html,plans[i].n+' · '+fbName(j))
}
function fbAssign(i,key,j,go=false){
 let z=fbGet(i),l=parseInt(key),old=z.pick[key],known=fbKnown(z,l,key);
 if(j!=null){
  if(!aSlots(z).some(r=>r.slots.some(v=>v.key===key&&!v.preset&&v.list.includes(j))))return;
  let rows=aSlots(z),r=rows[l-1],sl=r.slots.find(s=>s.key===key);
  let fail=pgBlocked(r,sl,rows,j)||fbEval(FN[j].req,known,l,pgForCheck(z,known,l,rows))<0||!FN[j].stat&&known.has(j)&&af[j][4]===1;
  if((fail||go&&old!=null&&old!==j)&&!confirm((fail?'存在前置或重复冲突。':'')+(old!=null?'会替换「'+fbName(old)+'」。':'')+'仍要写入草稿吗？'))return;
  z.pick[key]=j
 }else delete z.pick[key];
 if(z.original&&j!==old)delete z.original[key];
 fbClose();fbDraft();if(go){fbGo('g'+i);fbJump(l)}else fbRefresh(j==null?'已清除选择':'已加入 '+fbName(j))
}
function fbPicker(key){
 let z=fbGet(aMode),rows=aSlots(z),sl=rows.flatMap(r=>r.slots).find(s=>s.key===key),gear=!sl;
 let ids=gear?Object.keys(FW).map(Number).filter(i=>(key==='gear'||fbGearSlot(i,key))&&!FW[i][2]):sl.list;
 let l=gear?pgLv(z):parseInt(key),known=fbKnown(z,l,gear?'':key,rows);
 fbChooser={z,key,ids,known,l,gear,limit:40};
 let tags=gear?xUnique(ids.map(j=>XA.i[j].t)):xUnique(ids.map(fbThemeOf).filter(Boolean));
 fbOverlay('<div class="fbFindBar"><label class="fbSearch"><input id="fbFind" placeholder="搜索名称、效果、条件…" aria-label="候选检索" oninput="fbResults()"></label><select id="fbFindType" aria-label="候选类别" onchange="fbResults()"><option value="">所有类型</option>'+tags.map(t=>'<option>'+esc(t)+'</option>').join('')+'</select><label><input type="checkbox" id="fbEligible" onchange="fbResults()"> 隐藏冲突</label>'+(!gear?fbButton('清空',"fbAssign("+aMode+",'"+key+"',null)",'soft'):'')+'</div><div id="fbResults"></div>',gear?key==='gear'?'备选装备':fbSlots[key]:'第 '+l+' 级 · '+acLab[sl.g]);fbResults();$('fbFind').focus()
}
function fbResults(limit=40){
 let {z,key,ids,known,l,gear}=fbChooser,qs=$('fbFind').value.trim().split(/\s+/).map(fbNorm),type=$('fbFindType').value,hide=$('fbEligible').checked,p=plans[z.i];
 let arr=[];
 let rows=aSlots(z),r=rows[l-1],sl=r.slots.find(s=>s.key===key),check=pgForCheck(z,known,l,rows,gear&&typeof key==='number'?key:-1);for(let j of ids){
  let o=gear?XA.i[j]:FN[j],g=gear?o.t:fbThemeOf(j);
  if(type&&type!==g)continue;
  let n=o.n,d=gear?o.use||o.d:fbText(j),cond=gear?FW[j][1]:o.req,ok=fbEval(cond,known,l,check);
  let extra=gear?[o.key,o.kind,o.en,aReq(j)]:[o.k,af[j][2],fbSummary(j)];
  let str=fbNorm([n,d,...extra].join(' '));if(!qs.every(q=>str.includes(q)))continue;
  let dup=!gear&&(pgBlocked(r,sl,rows,j)||!o.stat&&known.has(j)&&af[j][4]===1);
  if(hide&&(dup||ok<0))continue;
  let ref=srcRecord(z),wanted=ref?(gear?ref.gear.includes(j):srcIn(ref,l,j)):gear?p.i.includes(j):[...p.want.flat(),...p.s,...p.a].includes(n);
  let score=(dup||ok<0?-40:ok*2)+(wanted?12:0)+(qs[0]&&fbNorm(n)===qs.join('')?100:0)+(gear&&o.caution?-15:0);
  arr.push({j,n,d,ok,dup,wanted,cond,score,g})
 }
 arr.sort((a,b)=>b.score-a.score);
 $('fbResults').innerHTML=fbH('候选',arr.length+' 项')+arr.slice(0,limit).map(({j,n,d,ok,dup,wanted,cond,g})=>'<div class="fbChoice"><div class="fbLine">'+(gear?fbLinkGear(j):fbChip(j,g))+fbTag(wanted?(srcRecord(z)?.by||'本站')+'推荐':'','gold')+(dup?fbTag(FN[j]?.stat?'已达累计上限':'已学','red'):cond?fbMark(ok):'')+'<span class="fbGrow"></span>'+fbButton(gear?'加入':'选取',gear?'fbWear('+JSON.stringify(key)+','+j+')':"fbAssign("+z.i+",'"+key+"',"+j+")",'gold','data-add="'+j+'"')+'</div><p>'+fxText(d||'',gear?-1:j,gear?j:-1)+'</p>'+(cond?fbCondition(cond,known,l,z):'')+'</div>').join('')+(arr.length>limit?fbButton('更多候选','fbResults('+(limit+45)+')','teal'):'')
}
function fbNotes(z){return fbH('作战笔记')+'<textarea id="aNotes" maxlength="12000" oninput="fbGet(aMode).notes=this.value;fbDraft()" placeholder="记录装备门槛、技能循环和队友配合…">'+esc(z.notes)+'</textarea><div class="fbWrap">'+fbButton('保存方案','fbSave()','gold')+fbButton('另存为','fbSave(true)','teal')+fbButton('导出 JSON','fbExport()')+fbButton('管理方案与导入',"fbGo('r15')")+'</div>'+xN('同角色同名保存会更新原方案。草稿在当前浏览器与当前文件内自动保存。跨设备或在不同文件之间使用，请先导出 JSON。')}
function fbSave(as=false){
 let z=fbGet(aMode),name=z.name.trim();
 if(as){let v=prompt('新方案名称',name+' · 副本');if(!v?.trim())return;name=v.trim().slice(0,100);if(aStash.some(t=>t.i===z.i&&t.name===name))return fbToast('已有同名方案，请使用其他名称。')}
 let copy=structuredClone(z);copy.name=name;
 if(!name||!fbValid(copy))return fbToast('请核对方案名称和职业。');
 let arr=[copy,...aStash.filter(v=>v.name!==name||v.i!==z.i)];
 try{localStorage.setItem(aStore,JSON.stringify(arr));aStash=arr;z.name=name;fbRefresh('已保存　'+name)}catch{fbToast('保存失败，请导出 JSON 备份。')}
}
function fbExport(j){let z=j==null?fbGet(aMode):aStash[j];if(!z.name.trim()||!fbValid(z))return fbToast('请先填写名称并核对方案。');aDownload(j)}
function fbLoad(j,z=aStash[j]){
 if(!fbValid(z))return fbToast('方案格式不兼容');
 let old=aDraft[z.i];
 if(old&&JSON.stringify(old)!==JSON.stringify(z)&&!aStash.some(o=>JSON.stringify(o)===JSON.stringify(old))&&!confirm('该角色已有草稿。用所选方案替换草稿？已保存版本不受影响。'))return;
 aDraft[z.i]=structuredClone(z);fbDraft();fbGo('g'+z.i);fbToast('已载入　'+z.name)
}
async function fbImport(el){
 try{
  let file=el.files[0];if(!file)return;if(file.size>250000)throw Error();
  let z=JSON.parse(await file.text());
  if(!fbValid(z)||!z.name.trim())throw Error();
  let clean={};for(let key of ['i','name','v','o','c','d','w','panel','worn','pick','items','notes','level','hand','start','imperial','src','original'])if(z[key]!=null)clean[key]=z[key];
  fbLoad(0,clean)
 }catch{fbToast('无法导入，请选择本手册生成的方案 JSON。')}finally{el.value=''}
}
function fbRemove(j){
 if(!confirm('删除已保存的「'+aStash[j].name+'」？对应角色的草稿仍保留。'))return;
 let arr=aStash.filter((_,i)=>i!==j);
 try{localStorage.setItem(aStore,JSON.stringify(arr));aStash=arr;fbGo('r15')}catch{fbToast('浏览器存储不可用')}
}
function fbVault(){
 let row=(z,i,draft=false)=>'<div class="fbSaved">'+fbFace(z.i,'head')+'<div class="fbGrow"><b>'+esc(z.name||'未命名')+'</b><p>'+esc((srcRecord(z)?.by||'本站 / 自选')+' · '+plans[z.i].n+' · '+z.c+' → '+aName(z.d))+'</p><small>'+Object.keys(z.pick).length+' 个自选项　/　'+(z.worn||[]).filter(j=>j!=null).length+' 件穿戴　/　'+z.items.length+' 件备选</small></div>'+fbButton('编辑',draft?"fbGo('g"+z.i+"')":'fbLoad('+i+')','teal')+(draft?'':fbButton('导出','fbExport('+i+')')+fbButton('删除','fbRemove('+i+')','soft'))+'</div>';
 return fbFrame(3,'<div class="fbScroll"><div class="fbPage narrow"><div class="fbPageHead"><div><small>BUILD ARCHIVE</small><h2>我的方案</h2><p>沿用旧版保存的方案。文件之间通过 JSON 迁移，浏览器清理数据可能移除本机记录。</p></div>'+fbButton('导入 JSON',"$('aFile').click()",'gold')+'<input type="file" id="aFile" accept=".json,application/json" hidden onchange="fbImport(this)"></div>'+fbH('已保存',aStash.length)+'<div class="astore">'+(aStash.map((z,i)=>row(z,i)).join('')||'<div class="fbEmpty">尚未保存方案。打开角色路线，在升级与配装页点击「保存方案」。</div>')+'</div>'+fbH('自动保存的草稿')+Object.values(aDraft).map(z=>row(z,0,true)).join('')+fbButton('选择角色路线',"fbGo('r14')",'gold nextstage')+'</div></div>')
}
function fbRoute(code,write=true){
 if(!$('xPanel').hidden)xRemember();else xPreviousFocus=document.activeElement;
 let prev=xCurrent,base=location.hash.slice(1).split('!')[0]||'guide-0';
 if(write&&location.hash!==('#'+base+'!'+code)){
  rtWrite(base+'!'+code);
  try{history.replaceState({xparent:prev},'',location.href)}catch{}
 }
 let k=code[0],i=+code.slice(1);fbClose();xCurrent=code;
 $('xPanel').hidden=false;$('xPanel').classList.add('fbMode');$('xmodal').setAttribute('aria-label','构筑学院');
 $('xcontent').innerHTML=k==='g'?fbEditor(i):code==='r14'?fbHeroList():code==='r15'?fbVault():code==='r16'?srcHome():fbBook(k==='f'?i:null);
 if($('fbRows')){fbList();if(k==='f')$('fbFrame').classList.add('focusDetail')}
 if($('srcList'))srcDraw();if($('fbGrid'))fbHeroes();if(k==='g'){fbDraft();rtPut('forge-active',i)}
 $('xscroll').scrollTop=0;$('fbFrame').tabIndex=-1;$('fbFrame').focus({preventScroll:true})
}
function fbOff(){$('xPanel').classList.remove('fbMode');$('xmodal').setAttribute('aria-label','游戏资料库')}


/* Routes are ordered by role. Slot pools, schools and prerequisites come from the installed career paths. */
const pgPref={
 军官:[344,340,341,343,342,351,353,369,349,350,352,356,358,360,362,363,364,367,370,371,372,345,347,346,348],
 特工:[275,271,272,274,273,280,284,289,295,291,292,293,294,296,299,281,283,285,287,288,290,300],
 士兵:[459,460,458,457,456,468,466,481,473,478,486,470,477,479,482,475,483,484,467,469,461,463,462,464],
 战士:[123,119,125,124,122,121,139,142,131,140,136,143,146,144,148,130,132,134,135,137,138,141,145,147,149,150,151,152,153,154,126,128,127,129],
 刀锋舞者:[192,195,196,193,194,201,214,202,207,208,209,211,213,215,216,218,219,221,225,226,229],
 狂信徒:[599,602,600,603,601,619,620,616,618,621,622,623,624,625,626,629,630],
 首席战士:[564,560,561,559,562,563,567,588,581,572,583,574,568,570,586,585,566,565,569,571,573,575,576,579,584,587,590],
 行刑者:[82,83,84,85,86,87,92,102,100,95,106,93,94,97,98,99,101,103,104,109,110,111,113,117],
 赏金猎人:[161,159,158,157,160,162,167,164,163,168,172,175,178,179,180,182,183,184,165,166],
 刺客:[303,304,305,306,307,308,311,320,314,328,322,331,309,310,312,313,316,319,321,323,324,325,327],
 战略大师:[489,493,494,492,490,491,498,495,507,502,496,500,501,504,505,506,508,509,512,513,515,517],
 战术专家:[236,233,234,235,237,238,241,250,251,240,242,243,245,246,249,253,254,255,256,257,258,259,261],
 格雷托:[379,380,381,377,378,386],
 典范:[35,24,25,30,34,32,29,39,37]
};
const pgRole=[
 [716,920,712,922,710],[910,914,916,711,915,752,921],[725,726,727,728,709,943,922,948],
 [901,919,917,948,714],[914,916,915,711,752,921],[725,726,727,728,922,921,710],
 [922,921,716,710,712],[906,909,920,752,921],[725,726,727,728,709,943,922,948],
 [763,949,716,752,764],[752,921,764,710,712],[711,914,916,752,917,919],
 [948,764,917,712,710],[709,943,948,764,917,710],[752,921,716,712,710],[920,716,921,710],
 [922,918,917,948,714],[948,917,918,919,712],[711,752,716,922,714],[716,922,919,714,712]
];
const pgSpecial=[
 [],[481,574,586],[95,853,842,102],[562,585,586,143,125],[481,574,586],[890,889,893,894,888],
 [668,650,662,653,667,649,669,672,675,665,659,676,674],[],[95,853,842,102],
 [343,341,358],[295,289,272],[481,570,586],[322,331,305,328,136],
 [95,196,202,102],[457,460,466],[],[562,585,586],[562,585,586,143,136],[481,473,459],[341,344,343]
];
const pgSupport=[
 [14,17,22,12],[11,20,14,22],[23,13,14,12],[14,12,20,16],[20,11,18,14],
 [17,19,20,18],[23,14,18,17],[12,19,20,18],[23,11,19,18],[14,22,17,12],
 [16,11,20,17],[12,13,14,20],[12,19,13,16],[20,13,16,14],[12,11,13,20],
 [19,18,12,15],[13,18,19,23],[13,12,16,20],[12,18,21,20],[21,18,13,15]
];
const pgHigh=[[47,46,49,48,37],[50,39,52,43,44],[42,25,50,35,24],[24,25,37,35,30],[50,39,43,44,52],[56,57,30,58,37],[46,47,37,49,24],[51,50,43,52,60],[50,39,42,25,35],[46,39,48,47,37],[43,52,60,51,53],[39,24,50,43,44],[29,40,37,54,41],[42,29,39,41,54],[24,50,51,43,37],[46,49,47,48,37],[50,30,24,35,41],[54,37,50,35,41],[49,39,52,44,43],[46,49,45,47,24]];
const pgMainStats=[[6,6,7,7,10,10],[2,2,4,4,3,3],[9,9,10,10,8,8]];
const pgMapKey=j=>FN[j]?.stat||'',pgAtt=[9,2,5,8,3,7,4,10,6],pgSk=[11,12,13,14,15,16,17,18,19,20,21,22,23];
const pgStatId=k=>[...pgAtt,...pgSk].find(j=>pgMapKey(j)===k);
function pgLimit(r,s,rows,j){
 if(!pgMapKey(j))return 0;
 let times=0;
 for(let row of rows)if(row.t===r.t&&row.l<=r.l)for(let q of row.slots){if(q.key===s.key)return times;if(q.v!=null&&pgMapKey(q.v)===pgMapKey(j))times++}
 return times
}
function pgBlocked(r,s,rows,j,future=false){
 if(!FN[j]?.stat)return false;
 let times=0;
 for(let row of rows){
  for(let q of row.slots){
   if(q.key===s.key){if(!future)return times>=2*(r.t+1);times++}
   else if(q.v===j)times++
  }
  if(future&&times>2*(row.t+1))return true
 }
 return false
}
const pgReserve={36:['防御衰退','火力增幅'],37:['爆破','缠斗训练'],38:['弹道技能','基础技能：爆破'],39:['急速冲刺','爆破'],40:['连续暴击','首选目标']};
function pgSelect(z,rows,r,s,known){
 let i=z.i,b=plans[i],p=z.c===aFirst(i)&&z.d===b.d;
 let a=s.type==='Attribute'||s.type==='Skill',order=s.type==='Skill'?b.s:b.a;
 let first=p&&i===4?pgReserve[r.l]?.[+s.key.split('-')[1]]:'';
 let focus=p?[...b.want[r.t],...(r.t===2?b.want.slice(0,2).flat():[])]:[];
 let common=pgRole[i].concat([712,710,714],b.a.map(t=>'属性训练：'+t),...b.s.map(t=>['基础技能：'+t,'进阶技能：'+t]));
 let pref=[...(pgPref[r.k]||[]),...(r.t===2?[...pgPref[z.c]||[],...pgPref[z.d]||[]]:[])];
 let grade=(arr,j,n)=>arr.findIndex(v=>v===j||v===n);
 let rank=j=>{
  let n=fbName(j),k=order.indexOf(n),v=first===n;
  if(v)return -1000;
  if(p&&s.type==='AscensionTalent'&&pgHigh[i].includes(j))return -500+pgHigh[i].indexOf(j);
  if(p&&i===8&&j===742&&r.l===30&&s.type==='ActiveAbility')return -400;
  if(p&&i===15&&j===703)return -180;
  if(p&&[2,8,13].includes(i)&&a&&j===20&&pgLimit(r,s,rows,j)<2)return -20;
  if(p&&[3,16,17].includes(i)&&j===585&&!known.has(562))return 946;
  if(p&&[3,16,17].includes(i)&&[574,580,570,568,572].includes(j))return 945;
  if(p&&[1,4,11].includes(i)&&[569,585].includes(j))return 940;
  if(p&&[2,13].includes(i)&&[106,98].includes(j))return 940;
  if(p&&[1,4,11].includes(i)&&[580,582,573,589,579].includes(j))return 45+[580,582,573,589,579].indexOf(j);
  if(p&&[3,16,17].includes(i)&&[573,578,569,589,579].includes(j))return 45+[573,578,569,589,579].indexOf(j);
  if(a){
   let extra=pgSupport[i].indexOf(j);
   if(k<0&&extra>=0)return 24+extra*3+pgLimit(r,s,rows,j);
   return (k<0?40:2*k)+pgLimit(r,s,rows,j)*Math.max(5,order.length*2)
  }
  if(p&&i===4&&r.l<40&&Object.values(pgReserve).flat().includes(n))return 990;
  if([725,726,727,728].includes(j)&&[2,5,8].includes(i))return -200;
  if(s.type==='CommonTalent'&&grade(common,j,n)>=0)return grade(common,j,n)-60;
  if(focus.includes(n))return focus.indexOf(n);
  if(p&&pgSpecial[i].includes(j))return 25+pgSpecial[i].indexOf(j);
  if(pref.includes(j))return 60+pref.indexOf(j);
  if(grade(common,j,n)>=0)return 160+grade(common,j,n);
  return 300
 };
 let best=null,score=Infinity;
 for(let j of s.list){
  if(!FN[j]||a&&pgBlocked(r,s,rows,j,true)||!a&&known.has(j)||fbEval(FN[j].req,known,r.l,z)!==1)continue;
  if(z.src&&!a&&Object.values(z.pick).includes(j))continue;
  let n=rank(j);
  if(n<score){score=n;best=j}
 }
 return best
}
function pgFill(z){
 let rows=aSlots(z);
 for(let r of rows)for(let s of r.slots){
  if(s.preset||s.v!=null)continue;
  let j=pgSelect(z,rows,r,s,fbKnown(z,r.l,s.key,rows));
  if(j!=null){s.v=z.pick[s.key]=j;if(ae[FN[j].k]||XA.authors.train[j])return pgFill(z)}
 }
 return z
}
function pgReplace(){
 let z=fbGet(aMode);
 if(!confirm('按原角色推荐重建 1–55 级路线和建角选项？当前自选会替换，保留方案名、装备、笔记和已保存的副本。'))return;
 let {c,d,w,o}=aFresh(z.i);Object.assign(z,{c,d,w,o,pick:{}});if(z.src)z.name=plans[z.i].n+' · '+plans[z.i].t;delete z.src;delete z.original;delete z.start;delete z.imperial;pgFill(z);fbRefresh('已套用完整推荐',true)
}


const pgAlt={12:{'13-1':19},15:{'11-1':7,'14-0':6},17:{'9-0':126,'15-0':128,'33-1':3,'34-0':3}};
const pgLv=z=>z.level||55,pgSlot=z=>z.hand||0,pgInc=v=>v>0?'+'+v:''+v;
function pgCalc(z,lv=pgLv(z),rows=aSlots(z),known=fbKnown(z,lv,'',rows),skip=-1){
 let db=XA.levels,[base,picks]=db.base[plans[z.i].n],main=!aHero(z.i),start=main?(z.start||pgMainStats[z.i]).map(pgMapKey):picks,initial=fbKnown(z,0,'',rows);
 let ap=base.WarhammerInitialAPYellow,mp=base.WarhammerInitialAPBlue;
 let stats={},panel={},swaps=[],gear=[],missing=[],pass=[],all=[...pgAtt,...pgSk];
 for(let j of all)stats[j]={base:base[pgMapKey(j)]||0,start:start.filter(k=>k===pgMapKey(j)).length*5,lvl:0,pass:0,gear:0};
 if(main&&z.w===XA.worlds[0])stats[z.imperial||6].start+=10;
 function add(data,k,name){
  if(!data)return;
  for(let [stat,v] of data[0]){
   if(stat==='WarhammerInitialAPYellow')ap+=v;
   if(stat==='WarhammerInitialAPBlue')mp+=v;
   let j=pgStatId(stat);if(!j||!Number.isFinite(v))continue;
   stats[j][k]+=v;pass.push([j,name,v,k])
  }
  swaps.push(...data[1])
 }
 if(main&&z.o.includes('SanctionedPsyker'))add(db.psy,'start','合法灵能者');
 for(let [j,num] of known){
  let id=pgStatId(pgMapKey(j));
  if(id!=null)stats[id].lvl+=num*(id<11?5:10);
  add(db.feat[j],initial.has(j)?'start':'pass',fbVisible(j)?fbName(j):'固有修正')
 }
 for(let [k,j]of (z.worn||[]).entries())if(j!=null&&skip!==k&&(k>=4||Math.floor(k/2)===pgSlot(z))){
  gear.push([k,j]);add(db.gear[j],'gear',XA.i[j].n)
 }
 for(let row of rows)if(row.l<=lv)for(let s of row.slots)if(s.v==null)missing.push(s);
 if(known.has(59))for(let j of pgAtt){stats[j].pass+=5;pass.push([j,fbName(59),5,'pass'])}
 if(known.has(56)&&!gear.some(([k,j])=>k<4&&XA.i[j].t==='武器'&&XA.i[j].f?.some(([n,v])=>n==='最大距离'&&+v>2)&&!XA.i[j].n.includes('杖'))){stats[10].pass+=15;pass.push([10,fbName(56),15,'pass'])}
 for(let j of [...pgAtt,20,...pgSk.filter(j=>j!==20)]){
  let v=stats[j],attr=FN[j].scale?.[0];
  if(j>10){
   for(let [key,k,more] of swaps)if(key===pgMapKey(j)){let next=pgStatId(k);if(next&&(!more||panel[next]>panel[attr]))attr=next}
   v.attr=attr;v.base+=panel[attr];
   if(j===19&&known.has(94)){let inc=Math.floor(panel[20]/5);v.pass+=inc;pass.push([19,fbName(94),inc,'pass'])}
  }
  if((j===19||j===23)&&known.has(636)){
   let offset=-(v.base+v.start+v.lvl+v.pass+v.gear);
   v.pass+=offset;pass.push([j,fbName(636)+' · 归零',offset,'pass'])
  }
  panel[j]=v.val=v.base+v.start+v.lvl+v.pass+v.gear
 }
 let via=known.has(92)?20:known.has(668)&&panel[10]>panel[8]?10:8;
 let raw=lv<35?15+lv:50+(lv-35)*2;
 let hp=(base.MaxHP||0)+raw+Math.floor(raw*Math.floor(panel[via]/10)/10)+(known.has(714)?Math.ceil(lv/2):0)+(known.has(24)?12+Math.floor(12*Math.floor(panel[8]/10)/10):0);
 if(known.has(35)){
  let inc=Math.floor(hp/5);pass.push([5,fbName(35),inc,'pass']);stats[5].pass+=inc;panel[5]=stats[5].val+=inc;
  for(let j of pgSk)if(stats[j].attr===5){stats[j].base+=inc;panel[j]=stats[j].val+=inc}
 }
 return {stats,ap,mp,extra:base.MaxHP||0,panel,via,raw,hp,known,gear,missing,pass,dodge:30+panel[3]+(known.has(710)?10:0)}
}
function pgForCheck(z,known,lv,rows,skip=-1){
 return {...z,panel:{...pgCalc(z,lv,rows,known,skip).panel,...z.panel}}
}
function pgBody(z){
 let slots=Array(12).fill(null);
 for(let j of XA.levels.body[plans[z.i].n]){
  let k=slots.findIndex((v,k)=>v==null&&fbGearSlot(j,k)&&!(k<4&&k%2&&FW[slots[k-1]]?.[0]));
  if(k>=0)slots[k]=j
 }
 return slots
}
function pgPutBody(){
 let z=fbGet(aMode);if(z.worn.some(j=>j!=null)&&!confirm('把当前穿戴栏换成同伴预设的可识别装备？'))return;
 z.worn=pgBody(z);z.hand=0;fbRefresh('已换回入队装备，专属扩展槽另计')
}
function pgClick(l){fbGet(aMode).level=l;fbView(6)}
function pgHand(j){fbGet(aMode).hand=j;fbRefresh()}
function pgStart(k,j){
 let z=fbGet(aMode),a=[...(z.start||pgMainStats[z.i])];
 if(k===-1)z.imperial=j;
 else{a[k]=j;if(a.filter(t=>j===t).length>2){fbRefresh('同一属性最多分配两次');return}z.start=a}
 fbRefresh()
}
function pgInit(z){
 if(aHero(z.i))return '';
 let sel=(k,j,t)=>'<label>'+t+'<select onchange="pgStart('+k+',+this.value)">'+pgAtt.map(i=>'<option '+(i===j?'selected':'')+' value="'+i+'">'+fbName(i)+'</option>').join('')+'</select></label>';
 return '<div class="pgInit"><b>主角创建</b><div class="fbFields">'+(z.w===XA.worlds[0]?sel(-1,z.imperial||6,'人类精英 +10'):'')+(z.start||pgMainStats[z.i]).map((j,k)=>sel(k,j,'第 '+(k+1)+' 次 +5')).join('')+'</div></div>'
}
function pgRibbon(z,rows){
 let c=pgCalc(z,pgLv(z),rows),order=plans[z.i].a.slice(0,3).map(n=>pgAtt.find(j=>fbName(j)===n)).filter(Boolean);
 return '<div class="pgRibbon"><div>'+fbButton('Lv. '+pgLv(z)+'　动态面板 ↗','fbView(6)','teal')+'<span>生命约 <b>'+c.hp+'</b></span>'+order.map(j=>'<span>'+fbName(j)+' <b>'+c.panel[j]+'</b></span>').join('')+'</div>'+fbButton('分章装备 ↗','fbView(7)','soft')+'</div>'
}
function pgSlide(l){
 let z=fbGet(aMode);z.level=Math.min(55,Math.max(1,Math.round(l)||1));
 $('pgRange').value=z.level;$('pgLevel').value=z.level;
 let rows=aSlots(z);$('pgNumbers').innerHTML=pgNumbers(z,rows);fbDraft()
}
function pgLive(z,rows){
 return '<div class="pgTrack"><b>当前等级</b><input id="pgLevel" aria-label="当前等级" type="number" min="1" max="55" value="'+pgLv(z)+'" onchange="pgSlide(+this.value)"><input id="pgRange" aria-label="等级滑块" type="range" min="1" max="55" value="'+pgLv(z)+'" oninput="pgSlide(+this.value)">'+[1,15,35,55].map(l=>fbButton(l+'','pgSlide('+l+')','soft')).join('')+'</div><div id="pgNumbers">'+pgNumbers(z,rows)+'</div>'+pgInit(z)
}
function pgArmament(c){
 let row=c.gear.filter(([k,j])=>k<=4).map(([k,j])=>{
   let o=XA.i[j],arr=(o.f||[]).filter(([n,v])=>['基础伤害','穿甲','最大距离','射速','弹匣','格挡率','护甲','偏转'].includes(n)&&v!='-1').map(([n,v])=>n+' '+v).join('　');
   return '<div><b>'+fbSlots[k]+' · '+esc(o.n)+'</b><span>'+esc(arr||o.kind)+'</span></div>'
 }).join('');
 return '<div class="pgArms"><small>穿戴 '+c.gear.length+' 件　·　下列为装备原值，未计攻击动作和战斗修正</small>'+row+'</div>'
}
function pgNumbers(z,rows){
 let lv=pgLv(z),c=pgCalc(z,lv,rows),{stats,panel,known}=c,h=aHero(z.i);
 let indicators=[['预估生命',c.hp,'按'+fbName(c.via)+'计算'],['基础闪避',c.dodge+'%','未扣护甲和敌方减免'],['行动点',c.ap+' AP',known.has(37)?'首回合另加 2 AP':'常规回合起始'],['移动点',c.mp+' MP','未计回合与负重修正']];
 function table(ids,skill){
  return '<div class="pgTable"><table><thead><tr><th>'+(skill?'技能 · 关联属性':'属性')+'</th><th>当前</th>'+(skill?'':'<th>加值</th>')+'<th>'+(skill?'属性及底值':'底值')+'</th><th>出身与建角</th><th>升级</th><th>天赋</th><th>装备</th></tr></thead><tbody>'+ids.map(j=>{
   let v=stats[j];return '<tr><th>'+fbButton(fbIcon(j)+fbName(j),'fbInspect('+j+')','pgKey')+(skill?'<small>'+fbName(v.attr)+'</small>':'')+'</th><td><strong>'+v.val+'</strong></td>'+(skill?'':'<td>'+Math.trunc(v.val/10)+'</td>')+'<td>'+v.base+'</td>'+['start','lvl','pass','gear'].map(k=>'<td class="'+(v[k]?(v[k]>0?'pgPlus':'pgMinus'):'')+'">'+(v[k]?pgInc(v[k]):'·')+'</td>').join('')+'</tr>'
  }).join('')+'</tbody></table></div>'
 }
 let active=c.gear.filter(([k,j])=>FW[j][2]||fbEval(FW[j][1],known,lv,pgForCheck(z,known,lv,rows,k))!==1);
 return '<div class="pgMetrics">'+indicators.map(([s,v,t])=>'<div><small>'+s+'</small><b>'+v+'</b><small>'+t+'</small></div>').join('')+'</div>'+
 '<div class="fbWrap">'+fbButton('查看 '+lv+' 级选择','fbJump('+lv+')','gold')+[0,1].map(k=>fbButton('武器 '+(k?'Ⅱ':'Ⅰ'),'pgHand('+k+')',k===pgSlot(z)?'teal':'soft')).join('')+fbButton('编辑穿戴','fbView(3)','soft')+(h?fbButton('载入入队装备','pgPutBody()','soft'):fbButton('调整创建加点',"document.querySelector('.pgInit').scrollIntoView({block:'center'})",'soft'))+'</div>'+
 (h&&lv<h.l?'<p class="pgWarning">预设至 '+h.l+' 级。此前为拆分预演，固有特性可能早于实际入队生效。</p>':'')+
 (active.length?'<p class="pgWarning">模拟试穿包含需核对的装备　'+active.map(([k,j])=>esc(XA.i[j].n)).join('、')+'。其固定数值仍计入预览。</p>':'')+
 (c.missing.length?'<p class="pgWarning">空栏或未确认的预置不计入　'+xUnique(c.missing.map(s=>s.key.split('-')[0])).map(l=>fbButton(l+' 级','fbJump('+l+')','soft')).join('')+'</p>':'')+
 pgArmament(c)+fbH('九项属性','属性加值取整十位')+table(pgAtt,false)+
 fbH('十三项技能','点技能名查看计算过程和检定')+'<p class="fxSmall">关联属性全值 + 技能自身底值 + 各项修正。直接提升一次技能 +10，提升一次关联属性 +5。下表按当前加点与装备选取关联属性。</p>'+table(pgSk,true)+
 fbH('计算明细','不读取游戏存档')+
 '<div class="fbWrap">'+c.gear.map(([k,j])=>fbLinkGear(j,fbSlots[k])).join('')+'</div><p class="fbHint">生命底值 '+c.raw+'，加上'+fbName(c.via)+'加值 × 10% 的底值增量（向下取整）'+(known.has(24)?'、钢铁身躯':'')+(known.has(714)?'、坚毅不倒':'')+'。属性进阶每次 +5，技能进阶每次 +10。装备仅算已穿戴的当前武器组与全身栏，切换等级沿用同一套。备选物品不计入。战斗冥想按当前武器组预估，愈挫愈勇按常态计算。</p>'+
 '<p class="fbHint">这是常驻数值预览。未覆盖所有百分比、动态公式、专属扩展槽、剧情奖励、伤势、战斗状态及难度修正。条件核对页手填值只覆盖门槛判断。数值差异请以游戏为准。</p><details class="fbGuide"><summary>逐项核对固定修正</summary><div class="pgLedger">'+c.pass.map(([j,n,v,k])=>'<span>'+esc(n)+' · '+fbName(j)+' '+pgInc(v)+'</span>').join('')+'</div></details>'
}


const pgPairs=[
 [245,241,'用手枪连续命中积累战术优势，靠近主力枪手再换弹，让队伍也省下装填费用。'],[583,564,'请队友先压低强敌的闪避，再用追加攻击集中打它，提高暴击机会。'],[460,572,'双手远程武器被贴身时可以继续开火，先保护射线内的队友，再检查命中减值。'],[557,578,'用不同类型的攻击叠层，同时提高护甲，适合需要持续顶在前线的回合。'],[562,585,'把猛踢留给适合逼退的敌人，利用力量抬高检定难度。'],[459,245,'弹匣消耗快时先靠近队伍再换弹，然后恢复射线。'],[338,245,'在下令前为邻近射手完成联动换弹，让他把短回合用来攻击。'],

 [155,165,'选一名靠近敌群、能尽快解决的猎物。击杀后在两轮内转火受影响的敌人。'],[167,168,'首次暴击同时削甲并补移动，优先用这段移动换到下一条射线。'],[159,180,'被近战逼近时保留首次自动闪避，轮到自己先解决贴身威胁。'],[161,183,'请队友先定身或眩晕，再用单发穿刺，才能利用返费条件。'],[175,182,'优先暴击收掉残血目标，同时提高自身后续伤害和附近队友的暴击率。'],
 [233,338,'标记能在本轮击杀的目标，马上给队友额外回合完成收割。'],[233,242,'需要个人决心时自己击杀，指定目标则让队友收尾，提前分配两名敌人。'],[237,242,'靠补刀积累自己的决心，把关键战术优先给队伍的主力。'],[243,250,'先积攒士气，争取下回合在 125 以上取得首发减费。'],[245,763,'双枪消耗弹药快，换弹前靠近其他射手，尽量一起补满。'],[248,246,'预留医疗包，在低费救人时一并给盟友叠决心。'],[251,459,'交叉火力前先移开盟友，降低误伤风险的效果不能确保安全。'],[252,242,'血线低于一半的敌人留给自己补刀，尽快触发决心增长。'],
 [312,318,'集中一击争取至少 5 点直击伤害，触发能在战斗中累积的致命加成。'],[318,320,'叠到 100 致命后，把当轮的第一次命中机会留给高费攻击。'],[301,320,'先检查致命是否达到 100，再从破绽侧打出本轮第一记昂贵攻击。'],[301,323,'选满血敌人，从有破绽的一侧开局，利用针对该目标的闪避优势。'],[301,328,'优先瞄准高最大生命敌人的破绽，争取按目标生命额外结算。'],[379,399,'獒犬要留在目标身边，先把它的生命上限补起来再让它深入。'],
 [557,565,'让队友先削甲，再交替使用攻击类型对付同一名目标。'],[558,583,'开爆发前请队友降低主目标闪避，再把暴击机会集中在它身上。'],[561,581,'用范围攻击承载毁灭攻势，同时降低命中目标的护甲与偏转。'],[487,509,'规划后线时远离敌人，保持区域内没有敌军，射手首攻才能减费。'],[337,358,'把指挥之声与另一项不给额外回合的军官能力排在同轮使用。'],[595,569,'先在近战中收掉残血敌人，再利用当轮的闪避加成留在近处投掷。'],[557,568,'近战收尾后换远程攻击，既利用减费也改变攻击类型。'],[714,24,'两项都提高最大生命，一项随等级成长，一项额外受坚韧影响。'],[714,155,'移动到猎物附近收尾时，用随等级成长的生命缓冲反击。'],[714,379,'贴近獒犬指挥时，保留一段额外生命应对近身敌人。'],[714,487,'站在能覆盖多片区域的位置时，用额外生命应对绕过前排的敌人。'],[869,39,'先靠多段伤害叠高暴击率，再争取触发暴击伤害加成。'],[237,637,'让非异形队友分享母星加值，再把额外决心给最需要启动的队员。'],[457,251,'范围火力贴近队友时仍应先调整角度，减伤只用于应急。'],[710,29,'闪避加成也进入致命疾速的计算，换甲时记得重新检查。'],[457,39,'范围攻击尽量覆盖多个目标，增加打出暴击的机会。'],[564,569,'先用一次近战收尾提高闪避，再把追加攻击转给下一名目标。'],

 [337,351,'让主要输出离开军官身边也能接到命令，军官可以留在安全掩体后。'],[337,369,'率先给能攻击未行动敌人的队友下令，避免浪费开场窗口。'],[338,349,'给相邻的队友额外回合，让回合开始的相邻收益也触发。'],[339,46,'把完整额外回合留给能连续攻击的队友，扩大本次增伤的利用率。'],[339,48,'优先把额外回合交给能用完行动点的队友。'],[337,350,'面对频繁控制的敌人，开战先给关键队员加上军官效果。'],[338,49,'把射手和指挥位布在两格内，利用光环后再追加回合。'],
 [118,131,'在身边尚无敌人的回合先拉好冲锋线，第一刀给威胁最大的目标。'],[119,139,'准备承受第一波伤害时就开防护，避免首次受击后才补防。'],[143,146,'护甲提高招架后，下一次战士职业能力更容易省下行动点。'],[118,54,'冲锋适合作为首击，先观察起点和攻击位置的距离。'],[118,37,'用首回合多出的两点行动完成突入与保护，后续回合按常规点数规划。'],[119,30,'承受控制前先注意当前偏转，毫不动摇会把偏转换成抗性。'],[123,130,'标记后站到敌人的攻击范围，让对手的进攻变成自己反打的机会。'],[125,35,'最大生命转成力量，直接改善猛击的穿甲收益。'],[146,30,'这点常驻偏转也会转化成抗性检定加成。'],
 [189,213,'尽早打出多次斩击，把更重的攻击留在本回合后半段。'],[189,41,'连续近战可以逐次削甲，先处理护甲高、能承受多刀的目标。'],[190,54,'让首击吃到移动距离的收益，再决定是否追击。'],[189,29,'堆闪避同时换取暴击能力，多次斩击能提供更多暴击机会。'],[599,618,'双手钝器优先投向满生命目标，先别让队友蹭掉它的血。'],[629,630,'先用意志接管三项知识，再按敌人种类把知识转成武器增伤。'],
 [459,580,'先扫过即将还手的敌群，命中的目标会受到武器技能压制。'],[459,582,'优先覆盖高闪避敌人，给后续队友留出更容易命中的目标。'],[459,39,'对同一片目标争取多次暴击判定，单次暴击不保证触发加成。'],[459,50,'尽早打出足额伤害叠层，让后动盟友接着压制同一批敌人。'],[459,43,'多发子弹容易反复碰到偏转，先用弹道技能换来逐次穿透。'],[453,475,'首击先打一个目标，第二次攻击再转向本回合未伤到的敌人。'],[453,44,'争取每回合多做一次攻击，越早积累越有利于长战。'],[470,479,'优先找全身掩体，挡下对面攻击后回击同一人。'],[470,710,'闪避成功后检查是谁开的枪，下一次攻击优先回敬该敌人。'],[457,466,'用范围攻击先铺开命中，后续攻击再追打已经受伤的敌人。'],[457,581,'霰弹或喷火攻击覆盖多人时同时拆偏转，普通连发需另查动作类型。'],[453,454,'先用追加攻击争取击杀，留意满足清除疲惫的条件。'],[458,712,'先消耗普通移动找角度，再冲刺撤离。冲刺会吃掉剩余移动。'],[455,44,'用最低费用的武器动作反复出手，为后续攻击累积伤害。'],[463,52,'利用爆发回合对闪避的压制，优先射击已经容易命中的目标。'],
 [268,284,'首回合先看研究层数落点，手动分析补在漏掉的关键敌人上。'],[268,299,'持续研究同一名强敌，让回合开始的补层尽量落在它身上。'],[289,292,'远处选好掩体后先射击再移动，同时满足站定与距离要求。'],[289,295,'把开枪点放在七格以外，优先利用站定时的弹道收益。'],[161,51,'让穿甲超过目标护甲，把溢出的部分转成暴击机会。'],[161,60,'开火前把敌人排成线，注意后方是否站有友军。'],[167,51,'先以暴击压低敌人护甲，再让穿甲溢出提供下一次暴击机会。'],[155,175,'把队伍暴击收割集中在已标猎物周围，后续攻击再转向强敌。'],
 [77,79,'先叠持续伤害，再将攻击痛处留给同时带有多类效果的目标。'],[77,103,'每个敌人首次被施加持续伤害时收益最高，起手先覆盖新目标。'],[79,100,'先削甲和施加持续伤害，再对削弱后的敌人引爆伤害。'],[82,101,'先让持续伤害跳一次，再由队友追加需要抗性检定的控制。'],[84,93,'用流血换队友防护前先看血量，减伤能缓解代价。'],[92,94,'一份医疗投入同时供给生命和异形知识，队伍可以少分配一个专职检定。'],[79,42,'和破甲队友约好顺序，目标护甲或偏转归零后再用主攻技能。'],[303,314,'如果已经能造成直击伤害，额外出手机会可以用来累积易伤。'],[304,29,'解除隐匿前先选好切入角度，闪避同时影响后续暴击。'],[890,57,'对低意志目标优先用需要意志检定的控心能力，失败检定会带来额外伤害。'],[890,56,'让控心者切至法杖或近战套组，优先获得不带远程武器时的意志加成。'],
 [487,495,'先把后排放稳，避免每轮移动全部区域而丢掉驻守加值。'],[489,504,'在能影响多位盟友时使用战略能力，顺带推进完美战略的层数。'],[665,676,'让同一片敌人同时承受闪避削弱和减甲，再由枪线跟进。'],[653,669,'先用一次能影响敌人的导航者能力，再接需要检定的定身。'],[230,249,'敌人越多，开场能分配给战术能力的层数越充裕。'],[230,239,'提高社交后，少量实际层数也能支撑一次战术支出。'],[236,250,'开局检查士气，省下第一次连发或范围攻击费用后再安排增益。'],[379,401,'让獒犬停在前排队友三格之内，咬住威胁时也提供决心。'],[379,402,'让獒犬贴住敌人前先提高承伤能力，维持控制位置。'],[380,405,'獒犬冲进敌群后再咆哮，主人开火时依然要检查友伤范围。'],[379,403,'需要顶住反击时让主人与獒犬相邻，保留闪避重掷机会。'],

 [337,353,'先给主要输出下令，短期属性增益结束后仍保留一半。'],[337,338,'先强化主力再给额外回合。额外回合没有移动点，提前站好射线。'],[338,46,'把额外回合交给能马上打出高伤的队友，利用这段回合的 15% 增伤。'],[338,47,'给需要冲入前排的队友追加回合，顺便补足后续防护和移动。'],[338,667,'每次送出额外回合都能叠意志，先下令再施展依赖意志的导航者力量。'],[650,662,'交替使用本场没施放过的导航者力量，给盟友加固的同时累积感知。'],[650,668,'意志同时支持揭示明光和自身生存，优先堆意志。'],
 [268,271,'留一层研究给重点目标，再开精准攻击处理高掩体或擅长格挡的敌人。'],[268,275,'尽量覆盖多名已研究的敌人。若要单点，先确认不会抽空主目标的研究。'],[271,161,'选择纵向排成一列的敌人，给前排保留研究，降低掩体影响后再打穿。'],[155,164,'优先把难度 IV 以上的精英标为猎物，争取亲自完成击杀。'],[155,159,'在猎物残血时补一发单体攻击，把正常攻击留给下个目标。'],[766,906,'主手选等离子，把专精收益和智力带来的瞄准补正用于同一发射击。'],[766,161,'先用等离子协议校正命中，再把珍贵的穿刺机会留给高甲或排队的目标。'],
 [459,481,'用无尽怒火抵消快速射击的伤害折减，再以高射速武器集中火力。'],[459,473,'先翻倍射速，让连发首次命中的额外伤害同步提高。'],[459,460,'队友挡住扇面时，先发信号再连发，避免随机弹道误伤。'],[459,478,'用多次命中累积暴击伤害，把后续高伤攻击留给精英。'],[459,468,'翻倍射速会迅速清空弹匣，省下换弹行动才能维持下一轮输出。'],[453,459,'连发后再用奔袭射击补攻击，提前留好行动点与弹药。'],[914,916,'换上重武器后补足每次命中的伤害并穿过部分偏转。'],[914,574,'把重武器作为主手，节约下来的行动点可留给下一次射击。'],[457,486,'改用霰弹或喷火等范围攻击时，爆破也参与伤害计算。普通连发不等同于范围攻击。'],
 [118,123,'先锁定能活过首轮的强敌，再冲近对攻。杂兵不值得消耗标记。'],[119,142,'预计要承受多次命中时先开防护，让后续伤害受到逐次增加的偏转限制。'],[118,125,'冲锋负责贴近，保留下一次近战攻击的破甲窗口给重甲敌人。'],[123,140,'优先标记远离杂兵的精英，贴身时同时发挥孤立加伤。'],[189,201,'招架成功后再开利刃之舞，把防守转成额外斩击。'],[190,195,'突入前确认起点安全，清掉侧翼后退回原位，避免被围。'],[595,599,'投掷前先调整角度，让武器穿过第一名敌人再打到后排。'],[599,619,'优先投向厚甲目标，队伍后续攻击都能利用削甲。'],[599,620,'站在普通投掷距离之外开凝神，把移动留给回收或调整角度。'],
 [557,567,'开局直接带层数，第一轮继续交替攻击类型。'],[557,564,'先交替攻击积累层数，再压低野火燎原的费用并追加一次攻击。'],[564,586,'以每三层作为费用检查点，不必等到第四层才追加攻击。'],[560,588,'切换到激流勇进后仍保留一半常规层数加成，适合集中爆发。'],[557,566,'多才多艺既供职业能力消耗，也能在叠层时提高暴击。'],[561,589,'先用毁灭攻势打中一组敌人，为队友留下持续的破甲与坚韧削减。'],
 [92,102,'医疗同时提高生存和推开敌人时的流血等级。需要实际产生推开。'],[92,97,'先靠医疗抬高最大生命，再把这部分收益转成护甲。'],[82,83,'先靠近再用远程攻击或法杖能力施加持续伤害，注意四格范围。'],[82,95,'把不同类型的持续伤害集中到同一个高血量目标，再贴近结算。'],[82,99,'让持续伤害尽早结算，利用当轮首次触发的削甲窗口。'],[92,709,'把医疗当成生存属性培养，进阶技能也继续投在同一项。'],[742,869,'学会炎术后，用多段伤害逐步积累暴击率。'],[890,889,'保留单体削弱选项，敌人聚拢时改用扇形灵能攻击，先让队友让开。'],
 [301,303,'走到破绽一侧再追加攻击，节约本回合的常规出手次数。'],[301,311,'让队友先暴击，轮到刺客时再从靠近自己的破绽侧切入。'],[304,322,'隐去威胁后保留神出鬼没到下回合，换取切入用的移动和致命。'],[487,489,'先划定区域再调动盟友。尽量让需要转场的队友靠近战略大师。'],[489,498,'后线有射手时把战略能力投到后线，帮助他们打掩体内的敌人。'],[230,241,'多次命中积累战术优势，留给关键目标出现时使用。'],[230,236,'当前主力还有完整回合时，把积存的层数转为队伍输出。'],[763,949,'只在同一套里放两把单手武器，预留副手攻击费用。'],[379,410,'让獒犬先贴住被捕获的敌人，再集中后续撕咬，不要频繁换目标。'],[379,380,'指挥獒犬贴近敌群后再咆哮，让更多敌人落在两格范围内。'],[703,692,'把带电打击交给马上能命中的队友，受击者回合结束时再结算一次。'],[24,25,'最大生命越高，按比例回复的实际数值也越高。']
];
const pgWhyStat=['','','提升远程命中，优先保证首轮火力。','提高先攻和闪避，争取先走位再出手。','增强对高闪避目标的压制，也改善警觉。','改善近战伤害、运动与部分装备门槛。','加强交涉，支撑以社交加值结算的团队能力。','同步提高技术和知识类检定的底值。','加强坚韧检定，常规路线还会提高生命。','提高近战命中和招架，减少贴身对攻的损失。','提高意志抗性，支撑以意志结算的能力。','承担攀爬、跳跃和搬开阻碍。','接近机关前探查陷阱和隐藏点。','应对饮酒检定与耐受挑战。','在强硬交涉时争取额外选项。','负责贸易谈判与商业检定。','负责拆除陷阱和爆破障碍。','应付推理与逻辑机关。','辨认帝国制度、信仰与历史线索。','解读异形技术与文化线索。','提高医疗检定，承担战后救护。','争取谈判与说服选项。','处理终端、门锁和机械装置。','辨识灵能现象和亚空间线索。'];
function pgPlanLinks(z,rows){
 let all=[];
 for(let row of rows){
  for(let j of row.f)all.push([j,row.l]);
  for(let s of row.slots)if(s.v!=null)all.push([s.v,row.l])
 }
 return all
}
function pgWhy(z,r,rows,links){
 let picks=[...r.f,...r.slots.map(s=>s.v??pgAlt[z.i]?.[s.key]).filter(j=>j!=null)];
 let combined=[],line=[],refs=[],lookup=(j,l)=>fbButton((l>r.l?'后续 ':l<r.l?'回看 ':'同级 ')+l+' 级 · '+esc(fbName(j)),'fbJump('+l+')','pgJump');
 let add=(j,l)=>{if(!refs.some(i=>i[0]===j))refs.push([j,l])};
 let c=pgCalc(z,r.l,rows);
 for(let j of picks){
  let id=pgStatId(pgMapKey(j)),text=fbText(j).replace(/\s+/g,' '),n=fbName(j);
  if(id){
   let related=links.filter(([v,l])=>v!==j&&!pgMapKey(v)&&(FN[v].scale||[]).includes(id));
   if(id===20)related.unshift(...links.filter(([v])=>v===92||v===102));
   let aim=id===8&&links.some(([v,l])=>v===92&&l<=r.l)?'解剖专家已让医疗接管生命，这里取坚韧检定和饮酒收益。':id===20&&z.d==='行刑者'&&links.some(([v])=>v===92)?'医疗决定解剖专家的生命收益，也会加强推开时的流血。':id===16&&links.some(([v])=>v===486)?'用于拆雷，爆破工程师也让它参与远程范围伤害。':pgWhyStat[id];
   let alt=r.preset&&r.slots.some(s=>s.v==null&&pgAlt[z.i]?.[s.key]===j);
   line.push('<b>'+n+' +'+(id<11?5:10)+'</b>　'+fxText(aim,j)+(!alt&&id<11?' <small>本级 '+c.panel[id]+' · 加值 '+Math.trunc(c.panel[id]/10)+'</small>':''));
   let late=related.find(([,l])=>l>r.l),early=related.filter(([,l])=>l<r.l).pop();
   if(late)add(...late);if(early)add(...early);
   continue
  }
  let pairs=pgPairs.filter(([a,b])=>a===j||b===j);
  for(let [x,y,t] of pairs){
   let v=x===j?y:x,m=links.find(([q])=>q===v);if(!m)continue;
   combined.push([v,m[1],t])
  }
  if([0,1,81].includes(j)){
   let target=({军官:338,士兵:453,战士:118,特工:268,狂信徒:599,刀锋舞者:189,刺客:303,战略大师:489,首席战士:564,战术专家:236,行刑者:82,赏金猎人:159,格雷托:379})[j===81?z.c:z.d];
   let m=links.find(([v])=>v===target);if(m)combined.push([...m,'本级常规回合有 '+c.ap+' 点行动。为「'+fbName(target)+'」和主攻动作留费，再安排支援。'])
  }
  let req=links.filter(([v,l])=>v!==j&&((l<r.l&&fbUp[j].some(([k,t])=>k===v&&t!=='排除'))||(l>r.l&&fbDown[j].some(([k,t])=>k===v&&t!=='排除'))));
  for(let pair of req)add(...pair);
  let names=links.filter(([v,l])=>v!==j&&!pgMapKey(v)&&fbName(v).length>=3&&(text.includes(fbName(v))||fbText(v).includes(n)&&n.length>=3));
  for(let pair of names)add(...pair);
  let e=text.match(/^.{4,128}?[。！]/)?.[0]||text.slice(0,110)+(text.length>110?'…':'');
  if([0,1,81].includes(j))e='本级固定增加行动点。规划一轮时，先给核心攻击留费，再安排位移、换弹或辅助。';
  if(j===245)e='自己装填前先走到队友三格内，顺带为附近盟友完成换弹。';
  if(j===98)e='强化持续伤害。先查看百科列出的元素天赋，需要对应天赋的分项不会无条件生效。';
  if(j===914)e='为了使用重型武器并衔接后续专精。力量是否达标，仍需对照具体武器。';
  if(j>=725&&j<=728)e='提高基础灵能等级，优先满足下一档灵能与高阶法术的门槛。';
  line.push('<b>'+esc(n)+'</b>　'+fxText(e,j))
 }
 let pair=combined.find(([,l])=>l>r.l)||combined[0];
 let prev=pair&&pair[1]>r.l?combined.find(([,l])=>l<r.l):null;
 if(prev)add(prev[0],prev[1]);
 if(!pair&&!refs.length){
  for(let j of picks){
   let n=fbName(j).split('（升级')[0],source=pgStatId(pgMapKey(j)),stat=source?FN[source].scale?.[0]:null;
   let other=links.filter(([v,l])=>l!==r.l&&(stat&&v===stat||source&&v===source||n!==fbName(j)&&fbName(v)===n||!source&&FN[j].scale?.includes(v)||!source&&fbName(v).startsWith(n+'（升级')));
   if(other.length){other.sort((a,b)=>Math.abs(a[1]-r.l)-Math.abs(b[1]-r.l));add(...other[0])}
  }
 }
 if(pair)refs=refs.filter(([v])=>v!==pair[0]);
 if(prev)refs=refs.filter(([v])=>v!==prev[0]);
 let focus=refs.filter(([,l])=>l<r.l).slice(-1).concat(refs.filter(([,l])=>l>r.l).slice(0,2));
 let txt=pair?'<div class="pgPair">'+lookup(...pair)+' '+fxText(pair[2])+'</div>':'';
 if(prev)txt='<div class="pgPair">'+lookup(...prev)+' '+fxText(prev[2])+'</div>'+txt;
 if(!line.length)line.push('本级没有已选项目。选择后显示效果与前后配合。');
 return '<div class="pgReason"><div>'+line.map(v=>'<div>'+v+'</div>').join('')+txt+'</div><div class="fbWrap">'+focus.map(([j,l])=>lookup(j,l)).join('')+fbButton('看本级面板 ↗','pgClick('+r.l+')','pgToPanel')+'</div></div>'
}


/* Map drops must have an active non-enemy loot record. Vendors use the exact stock entry. */
const pgRoute=[
 [[454,707],[441,743],[747,930],[1049,761],[764,406],[508,367]],
 [[2295,707],[2045,765],[2260,659,658],[2045,1047],[2435,843],[648,1057]],
 [[2542,1949],[469,471],[814,538,658],[964,2553],[653,738],[846,470]],
 [[1949,707],[1933,469],[658,814],[1934,2553],[490,2599],[470,648]],
 [[707,2295],[765,794],[2260,502,659],[2045,1047],[2435,843],[648,1057]],
 [[722,654],[2507,769],[538,478],[1095,1049],[738,406],[2510,1063]],
 [[],[441,471],[2497,501,747],[1049,761],[2493,407],[508,367]],
 [[],[2362,765],[657,930,2000],[2357,1047],[2358,1059],[2352,1057]],
 [[],[469,769],[814,538,2519],[964,2250],[653,738],[846,470]],
 [[],[],[973,1965,747],[698,988],[2172,843],[2610,2611]],
 [[],[],[666,890],[1990,962],[1988,739],[1957,1057]],
 [[],[],[],[2469],[2481,334,734],[2457,2463]],
 [[],[],[],[2142,1076],[2135,286],[2145,629]],
 [[],[2291,471],[482,658],[2553,2173],[490,653],[846,470]],
 [[],[],[753,666],[2554,1068],[843,406],[2607,1057]],
 [[],[],[2000,930,657],[1049,2357],[764,1059],[2352,508]],
 [[],[471,794],[2251,658],[2250,1049],[738,490],[648,470]],
 [[],[],[],[],[2599,490],[648,470]],
 [[],[],[],[],[406,843],[508,1057]],
 [[],[],[],[],[422],[2463,1057]]
];
const pgCh=['序章','第一章','第二章','第三章','第四章','第五章'];
const pgEquipGoal=[
 '优先增加命令距离与社交，后排主手可继续使用单手枪。','从普通连发过渡到重爆矢。力量不足时优先换手套，先保留上一把枪。','前排优先医疗与意志，近战和灵能法杖分置两套。','按单手主武器加盾牌配装。招架与反击优先于面板白字。','重爆矢负责清场，保留副套应对贴身。射程和后坐力影响能否安全连发。','用意志与灵能装备补强控场，触发亚空间异象的收益只作保险。','法杖优先意志与感知，控场时注意无睑凝视的友伤。','首选等离子枪与科技使用。电弧步枪用于换射线，仍需核对武器权限。','用近战与灵能配合叠持续伤害，换医疗装备时对比生命收益。','两把手枪放在同一组，饰品围绕暴击和再次开枪配置。','保留长枪的射程优势，优先配合单发与暴击。近战武器只作备用。','只比较阿斯塔特兼容装备，近战与远程分套。','近身打破绽，换刃时留意双手占用和黑暗灵族限制。','频繁切入时优先机动、招架与医疗，装备要能用于刀锋舞者的近战动作。','保留法务部霰弹枪，替换前确认所需攻击方式，使仆装备另配。','叠科技使用，电弧与等离子按目标站位切换。','优先满足狂热投掷的武器要求，先在游戏中确认锤类动作可用。','仅限对应招募分支。已错过斧头的地图时直接保留入队主手。','仅限对应招募分支。沿用入队枪械，找掩体并为战术能力留出行动点。','异端分支先保留专属权杖。普通阿斯塔特武器也要按角色权限单独核对。'
];
const pgNotes={2045:'先检查爆矢专精，先用普通枪熟悉扇面。',502:'异端主义达到追随者会被排除，先核对信念。',2260:'落脚港开放交易后查库存。重型武器专精能降低力量要求。',2435:'声望与利润因子要求很高，建议第四章返航前查库存。未达标继续用普通重型爆矢枪。',814:'开拓者交易开放后作为生存备选。',2251:'以投掷为核心时先确认武器动作，不能投掷就留在第二套。',2469:'在解剖歌剧院剧情交易时查看。缺少等离子权限时沿用阿斯塔特爆矢枪。',2519:'先备货，学会炎术并满足装备要求后再用。',1990:'若带入的长枪一时拿不回来，先到深坑找替代。',2357:'等离子专精通过后作过渡，未通过时沿用入队武器。',1957:'这是被贴身时可用的备用刀，长枪仍是主武器。',2599:'前往格扎尔特默时先留存，别当货物交掉。',666:'主堆弹道技能与暴击伤害，优先分给常驻的远程输出。',653:'解剖专家生效时切换手套，可直接比较医疗与生命的变化。',658:'力量未达武器门槛时优先，再考虑换输出手套。',648:'力量已够时比较原手套的伤害收益，无需强换。'};
function pgSources(i,ch){
 let o=XA.i[i],a=[];
 for(let [m,j] of xGoods.get(i)||[]){
  let map=maps[m],p=map.points[j];
  if(m===53||map.grp!==ch||bcOff(p)||p.k==='enemy')continue;
  let type=/hidden|secret/i.test(p.obj)?'隐蔽点 · 先做警觉检查':/body|corpse/i.test(p.obj)?'搜索遗体':'搜索地图点';
  a.push('<div class="pgPlace">'+xPoint(m,j,map.n+' ↗')+'<span>'+type+'　'+esc(p.n===o.n?'':p.n+' · ')+esc(shortpos(p))+'</span></div>')
 }
 if(!a.length)for(let [u,r,t,n]of bcLoot.get(i)||[]){
  let m=r.m,j=r.ps[0],map=maps[m],p=map.points[j];
  if(map.grp!==ch||m===53||!p||bcOff(p))continue;
  a.push('<div class="pgPlace">'+xPoint(m,j,map.n+' ↗')+'<span>击败并搜索 '+esc(p.n)+' · '+esc(shortpos(p))+'</span><span>'+esc(t)+' × '+n+' · 可能消耗或被剧情移除，非保证掉落</span></div>')
 }
 if(!a.length)for(let sale of o.buy||[]){
  let id=XA.vt[sale[0]].shop,v=XA.vendors[id],ms=xUnique(v.s.flatMap(s=>s[1].map(([m])=>maps[m].n)));
  a.push('<div class="pgPlace"><b>'+esc(v.short)+' · '+esc(v.f)+'</b><span>'+esc(ms.join(' / '))+'</span></div>'+catTradeLabel(sale))
 }
 return a.join('')
}
function pgWhere(z,rows){
 let route=pgRoute[z.i],known=fbKnown(z,pgLv(z),'',rows),h=aHero(z.i),body=pgBody(z),prolog=route.findIndex(l=>l.length),count=route.flat().length;
 let intro=fbH('分章装备',count+' 个换装目标 · 当前 '+pgLv(z)+' 级')+'<p>'+pgEquipGoal[z.i]+'</p><div class="fbHint">章次表示搜集窗口，允许提前为未入队者留货。地图按场景分组，分支、返场、队伍与 DLC 可能影响开放时间。商人须满足库存门槛。门槛标签按当前等级计算，装备也可能与队友竞争，未拿到时沿用上一章。</div>';
 let card=(j,ch)=>{
  let o=XA.i[j],effect=o.use||o.d||'',gate=FW[j]?.[1],s=pgSources(j,ch),ok=fbEval(gate,known,pgLv(z),pgForCheck(z,known,pgLv(z),rows,z.worn.indexOf(j)));
  return '<article class="pgLoot"><div class="fbLine">'+fbLinkGear(j)+(gate?fbMark(ok):fbTag('无专门门槛'))+'</div>'+s+'<p>'+fxText(pgNotes[j]||effect.slice(0,94)+(effect.length>94?'…':''),-1,j)+'</p><div class="fbWrap">'+fbButton('资料与来源 ↗',"xShow('i"+j+"')",'soft')+fbButton('试穿','pgTry('+j+')','teal')+'</div></article>'
 };
 return intro+(h?fbH('入队预设','仅列可放入通用栏位的物品')+'<div class="fbWrap">'+body.map((j,k)=>j==null?'':fbLinkGear(j,fbSlots[k])).join('')+fbButton('载入这套','pgPutBody()','teal')+'</div>':'')+'<div class="fbLvBar pgNav">'+route.map((l,ch)=>l.length?fbButton(pgCh[ch],"$('pgCh"+ch+"').scrollIntoView({block:'start'})",'ok'):'').join('')+'</div>'+
 (prolog>0?'<p class="fbHint">从'+pgCh[prolog]+'开始为此角色备货。实际招募前可由其他队员暂用。</p>':'')+
 route.map((list,ch)=>!list.length?'':'<section id="pgCh'+ch+'">'+fbH(pgCh[ch],['离开旗舰前','离开莱卡德星系前','航行与殖民地探索','科摩罗 · 先找回原装备','返回星区 · 进入终局前','终局 · 本章拿到后再换'][ch])+'<div class="pgGrid">'+list.map(j=>card(j,ch)).join('')+'</div></section>').join('')
}
function pgTry(j){
 let z=fbGet(aMode);
 let opts=fbSlots.flatMap((t,k)=>fbGearSlot(j,k)&&!(k<4&&k%2&&FW[z.worn[k-1]]?.[0])?[fbButton(t+(z.worn[k]!=null?' · 替换'+esc(XA.i[z.worn[k]].n):''),'fbClose();fbWear('+k+','+j+')','teal')]:[]);
 fbOverlay(fbGearInfo(j,z,fbKnown(z,pgLv(z)))+'<div class="fbWrap">'+opts.join('')+'</div><p>换装会更新草稿。当前面板只计算武器组 '+(pgSlot(z)?'Ⅱ':'Ⅰ')+'。未满足条件的试穿仍会计入模拟。</p>','试穿 · '+XA.i[j].n)
}


const srcAll=XA.authors.plans,srcLookup=new Map(srcAll.map(r=>[r.id,r])),srcFilter={hero:-1,side:'',q:'',view:'v0'};
const srcRecord=z=>srcLookup.get(z.src),srcName=r=>plans[r.i].n,srcBy=r=>r.author?'Neoseeker · '+r.author:'维维豆糕';
const srcVideo=(bv,t=0,p=1)=>'https://www.bilibili.com/video/'+bv+'/?'+(p===1?'':'p='+p+'&')+'t='+t;
const srcNeo=k=>'https://www.neoseeker.com/warhammer-40000-rogue-trader/builds/'+k;
const srcTime=t=>rtFmt(Math.floor(t/60))+':'+rtFmt(t%60);
const srcLabel=r=>r.bv?r.title:[r.c,r.d?aName(r.d):''].filter(Boolean).join(' → ');
const srcBadge=r=>'<span class="srcBadge '+(r.bv?'v':'n')+'">来自 '+esc(srcBy(r))+'</span>';
const srcOpt=x=>Array.isArray(x)?x:[x],srcPick=x=>typeof x==='number'?fbName(x):Array.isArray(x)?[...new Set(x.map(fbName))].join(' / '):x;
const srcIn=(r,l,j)=>(r?.rows[l]||[]).some(g=>g.some(x=>srcOpt(x).includes(j)));
function srcTag(z,r,sl){
 if(sl.v==null||sl.preset)return '';
 let a=srcRecord(z),is=a&&z.original?.[sl.key]===sl.v&&srcIn(a,r.l,sl.v);
 return a?' '+(is?fbTag(a.by,'teal'):fbTag('自选 / 本站补全')):''
}
function srcCreation(r){
 if(r.i>=3)return '';
 let a=[r.w!=null&&ae[XA.worlds[r.w]].n,r.o!=null&&ae[XA.origins[r.o]].n,r.imperial&&'人类精英 · '+fbName(r.imperial)];
 if(r.start)for(let j of new Set(r.start))a.push(fbName(j)+' +'+5*r.start.filter(x=>x===j).length);
 return a.filter(Boolean).join('　')
}
function srcDraft(r){
 let z=aFresh(r.i),h=aHero(r.i);
 z.src=r.id;z.c=r.c;z.original={};z.name=(r.by+' · '+srcName(r)+' · '+r.title).slice(0,100);
 z.items=r.gear.filter(j=>FW[j]).slice(0,12);z.panel={};z.worn=h?pgBody(z):Array(12).fill(null);
 if(r.w!=null)z.w=XA.worlds[r.w];if(r.o!=null)z.o=XA.origins[r.o];
 if(r.start)z.start=r.start.slice();if(r.imperial)z.imperial=r.imperial;
 let legal=aLegal(z.c,h?.p.join(' ')||z.o,z.i);
 z.d=[r.d,z.d,legal[0]].find(k=>legal.includes(k));
 z.level=Math.max(1,h?.l||1,...Object.keys(r.rows).map(Number));
 let rows=aSlots(z),used=new Set(),locked=new Set(),skips=[],taken=0;
 for(let [level,groups] of Object.entries(r.rows)){
  let l=+level,row=rows[l-1],source=groups.map(g=>g.flatMap(srcOpt).filter(Number.isInteger));
  let key=g=>l+'_'+g,sorted=row.slots.slice().sort((a,b)=>a.list.length-b.list.length);
  for(let [g,ids] of source.entries())if(ids.some(j=>row.f.includes(j)||row.slots.some(s=>s.preset&&s.v===j))||groups[g].some(x=>x==='行动点 +1'))locked.add(key(g));
  if(!row.preset&&!r.readonly&&!(l>15&&r.d&&r.d!==z.d)){
   for(let sl of sorted){
    let known=fbKnown(z,l,sl.key,rows),found=false;
    for(let [g,ids] of source.entries()){
     if(locked.has(key(g))||used.has(key(g)))continue;
     for(let j of ids){
      if(!sl.list.includes(j)||pgBlocked(row,sl,rows,j)||known.has(j)&&af[j][4]===1&&!FN[j].stat)continue;
      if(fbEval(FN[j].req,known,l,FN[j].req?pgForCheck(z,known,l,rows):z)!==1)continue;
      sl.v=z.pick[sl.key]=j;used.add(key(g));taken++;found=true;
      if(ae[FN[j].k]||XA.authors.train[j])rows=aSlots(z);
      break
     }
     if(found)break
    }
   }
  }
  for(let [g,vals]of groups.entries())if(!used.has(key(g))&&!locked.has(key(g))&&!vals.includes('自由选择')){
   let has=source[g].some(j=>row.slots.some(s=>s.list.includes(j)));
   skips.push([l,g,row.preset?'入队预置':!source[g].length?'名称待核':!has?'本级无匹配栏位':'需核对前置或次数'])
  }
 }
 let audit=fbAudit(z,rows);
 for(let a of audit.list){
  if(a.sl.preset)continue;
  let l=a.r.l,g=r.rows[l]?.findIndex(v=>v.some(x=>srcOpt(x).includes(a.j)));
  if(g>=0){used.delete(l+'_'+g);skips.push([l,g,'条件待核']);taken--}delete z.pick[a.sl.key]
 }
 z.original={...z.pick};
 return {z,used,locked,skips,taken}
}
function srcLoad(id){
 let r=srcLookup.get(id),{z}=srcDraft(r);
 if(!Object.keys(z.pick).length||r.readonly)return;
 fbLoad(0,z)
}
function srcLinks(r){
 let s=r.bv?r.tm.map(([t,label])=>aLink(srcVideo(r.bv,t),srcTime(t)+' '+label)).join(''):aLink(srcNeo(r.k),'Neoseeker 原文 · '+r.author);
 let refs={
 v3:[['BV1vq2tB9Ekm','流程 01 · 置顶图一']],
 v4:[['BV1vq2tB9Ekm','流程 01 · 置顶图三']],
 v5a:[[r.bv,'流程 01 · 置顶图二 · 旧版']],
 v13:[[r.bv,'流程 03 · 置顶加点图']],
 v10:[[r.bv,'流程 13 · 置顶两图'],['BV1SUPxzJEwf','流程 14 · 重贴与转引'],['BV1tM9BY8E7S','转引 · 鏡花こころ的赏金路线']],
 v7:[['BV1GykWBfEPn','流程 04 · 前 15 级']],
 v8:[[r.bv,'角色篇 · 置顶更正'],['BV1a9PYeSELu','转引 · 炎术行刑者火杖'],['BV1G26wBcEmw','流程 06 · 血色契约'],['BV1QDCFB8Epr','火杖战士 · 欧若拉实战'],['BV1w127BzE1r','无限行动'],['BV1q3w2zEE4c','流程 17 · 实战']],
 v5:[['BV1Ex9SYmEqW','转引 · 控心刺客'],['BV1a9PYeSELu','转引 · 炎术行刑者火杖']],
 v11:[['BV1ReoiYyEkw','置顶转引 · 五名同伴']]
 }[r.id]||[];
 s+=refs.map(([bv,label])=>aLink(srcVideo(bv),label)).join('');
 if(r.pin)s+=aLink(srcVideo(r.pin),'第 9 集置顶 · '+(r.i===0?'图二、三 · 进阶与典范':'图一 · 婕伊'));
 if(r.id==='v4')s+=aLink(srcVideo(r.bv,0,2),'第 2 分 P · 第三章实战')+aLink(srcVideo('BV17S1TBwETp'),'另篇 · 仇恨颂歌');
 if(r.id==='v7')s+=aLink(srcVideo('BV1tM9BY8E7S'),'视频转引 · 镜花的赏金帕斯卡');
 let extra='';if(r.movie?.length){let urls=r.movie.map(([key,name])=>{let url='https://www.youtube.com/watch?v='+key,cs=XA.authors.chap[key]||[];return '<div class="srcFilm">'+aLink(url,'Revan619 · '+name)+'<div class="fbWrap">'+cs.map(([t,label])=>aLink(url+'&t='+t+'s',srcTime(t)+' '+label)).join('')+'</div></div>'}).join('');extra='<details class="srcMovies" open><summary>Neoseeker 配套视频 · '+r.movie.length+' 部</summary><small>按原文所在页面关联，可能展示其他流派或旧版本。时间点按公开视频章节整理，加点按文章表格收录。</small>'+urls+'</details>'}
 return '<div class="fbWrap srcExt">'+s+'</div>'+extra
}
function srcCompare(i=-1,id=''){
 let hero=i<0?-1:i<3?0:i;
 Object.assign(srcFilter,{hero,q:'',side:'',view:id||srcAll.find(r=>hero<0||(r.i<3?0:r.i)===hero)?.id});fbGo('r16')
}
function srcIntro(z){
 let r=srcRecord(z);
 if(!r)return '<div class="srcMini"><b>本站方案</b><span>升级与装备由本站编排</span>'+fbButton('对照作者推荐 ↗','srcCompare('+z.i+')','teal')+'</div>';
 let all=Object.entries(z.original||{}).filter(([k,j])=>z.pick[k]===j&&srcIn(r,parseInt(k),j)).length;
 return '<div class="srcMini">'+srcBadge(r)+'<span>保留 '+all+' 项原选 · 解析和分章配装由本站整理。'+esc(srcWarn(r,z))+'</span>'+fbButton('查看原荐与未填项',"srcCompare("+z.i+",'"+r.id+"')",'teal')+'</div>'
}
function srcWarn(r,z){
 let a=[];
 if(r.i<3){if(r.w==null)a.push('母星');if(r.o==null)a.push('出身');if(!r.start)a.push('初始加点')}
 if(!r.d||z.d!==r.d)a.push('二阶（'+aName(z.d)+'）');
 return a.length?'编辑器暂用本站默认值的项目包括'+a.join('、')+'，可自行修改。':''
}
function srcDetail(r){
 let {z,used,locked,skips,taken}=srcDraft(r),levels=Object.keys(r.rows).map(Number);
 let text='<div class="srcHead">'+fbFace(r.i,'head')+'<div>'+srcBadge(r)+' '+fbTag(r.ver||(r.bv?'视频摘录':'版本未标'))+'<h2>'+esc(srcName(r)+' · '+srcLabel(r))+'</h2>'+(!r.bv?'<small>'+esc(r.title)+'</small>':'')+'</div></div>';
 if(srcCreation(r))text+='<div class="srcCreate">'+esc(srcCreation(r))+'</div>';
 if(r.note)text+='<p>'+fxText(r.note)+'</p>';
 text+=srcLinks(r);if(r.insight)text+='<div class="srcCreate"><b>本站解析</b>　'+fxText(r.insight)+'</div>';
 if(r.marks?.length)text+=fbH('视频补充建议','不自动替换表内选择')+'<div class="fbWrap">'+r.marks.map(([j,t])=>fbChip(j,t)).join('')+'</div>';
 if(levels.length){
  text+='<div class="srcApply"><div class="fbLine"><b>'+levels.length+' 个等级有记录</b>'+(taken&&fbValid(z)?fbButton('载入 '+taken+' 项原荐 →',"srcLoad('"+r.id+"')",'gold','id="srcLoad"'):'')+'</div><small>仅载入同级、同栏并通过前置检查的选项。备选取首个可用项，游戏预置不改，其他栏留空。'+(r.gear.length?'最多带入 12 件备选装备，不自动穿戴。':'')+esc(srcWarn(r,z))+'</small></div>';
  if(skips.length)text+='<details class="srcUn"><summary>'+skips.length+' 项未写入 · 查看等级与原因</summary>'+skips.map(([l,g,t])=>'<div>'+l+' 级　'+esc(r.rows[l][g].map(srcPick).join(' / '))+'　·　'+t+'</div>').join('')+'</details>'
 }
 if(r.gear.length)text+='<details class="srcEq" '+(r.bv?'open':'')+'><summary>来源装备 · '+r.gear.length+' 件　查看物品与取得位置</summary><div class="fbWrap">'+r.gear.map((j,i)=>fbLinkGear(j,r.gn?.[i]||'原文推荐')).join('')+'</div></details>';
 if(!levels.length)return text;
 text+='<div class="srcKey">按角色总等级排列　<span>● 可载入</span>　◇ 固定或预置　△ 对照项　/ 表示备选</div>';
 for(let [index,k] of [r.c,r.d||'进阶', '典范'].entries()){
  let ls=levels.filter(l=>(l<16?0:l<36?1:2)===index);if(!ls.length)continue;
  text+='<details class="srcStage" open><summary>'+esc(aName(k))+'　'+ls[0]+'–'+ls.at(-1)+' 级</summary>'+ls.map(l=>'<div class="srcRow"><b>'+rtFmt(l)+'</b><div class="fbWrap">'+r.rows[l].map((g,u)=>{
   let id=l+'_'+u,ok=used.has(id),pin=locked.has(id),items=g.map(x=>{
    let a=srcOpt(x),j=a.find(v=>Object.keys(z.pick).some(t=>parseInt(t)===l&&z.pick[t]===v))??a[0];
    return Number.isInteger(j)?fbChip(j,r.key?.includes(j)?'★ 原表重点':'',r.key?.includes(j)?'srcStar':''):fbTag(x)
   }).join(' / ');
   return '<span class="srcSlot '+(ok?'ok':pin?'fix':'hold')+'"><i>'+(ok?'●':pin?'◇':'△')+'</i>'+items+'</span>'
  }).join('')+'</div></div>').join('')+'</details>'
 }
 return text
}

function srcPinNote(i){
 let memo={
 0:'作者补充了散兵战靴的选用说明。另见第二分 P 的第三章实战。',
 1:'先看门外尸体，入内与两人交谈，再下楼检查哈伦·贾帕克的尸体，通过两项检定。问过族长和总督再审判。',
 2:'对照控心刺客和炎术行刑者时，注意区分角色篇的推荐与流程第 1 集的旧图。',
 3:'火杖玩法有后续版本更正，详见海因里希构筑的版本说明。',
 4:'流程第 4 集补充特工阶段。进阶赏金猎人部分含其他作者的方案。',
 5:'作者讨论入队与装备限制，置顶转引了其他作者的同伴构筑。',
 6:'「力量的代价」不与丑角和解时会直接开战。仇恨路线摧毁圣仪，其他两条路线保留。非仇恨路线累计 4 点真爱后可私奔，覆盖常规结局。',
 7:'置顶图一至图三依次是阿贝拉德、伊迪拉旧版、阿洁塔。舰长的进阶与典范表见流程 09。',
 9:'置顶图是绮贝菈的岩锯刺客路线。',
 10:'置顶图给出帕斯卡前 15 级的选择，后续可回看角色篇。',
 11:'作者建议先去 DLC 1 下层甲板清理集中的敌人，再去电驱修会。',
 12:'置顶给出血色契约的位置。作者建议教条达到 2 或牧师出身时，在拜死教仪式中争取战斗恍惚，用自伤清除负面效果并获得 1 AP。',
 14:'置顶附落脚港路线图。',
 15:'图一是婕伊，图二、三是舰长。作者建议优先提高机械教与国教的声望。',
 16:'置顶补充支线双成就的处理方式。',
 17:'活力项饰请对照海因里希角色篇。',
 19:'置顶两图是伊莉耶特的单发刺客路线。',
 20:'置顶重贴伊莉耶特的刺客表，另转引赏金猎人路线。',
 23:'「彻底调查」先通过发射器的逻辑与察觉检定，再到三个炮台后的冰壁找隐藏地堡。',
 24:'图一标出绮贝菈的恋爱点，图二对应扎卡里·威茨的解谜。',
 26:'图一是新任神父，图二、三说明绮贝菈的结局计数。恋爱线击败告解神父后直接坦白作答。',
 27:'卡西娅恋爱线回礼选图书馆。',
 31:'置顶附索罗蒙恋爱线的单独讲解。',
 32:'帕斯卡结局分支可回看角色篇。',
 33:'卡西娅相关选择可回看角色篇。',
 37:'00:50 基亚瓦伽马沉思者密钥　02:30 融化冰层前置　06:26 暗水星遇险的艾达灵族　08:00 暗水星镜子',
 38:'海因里希结局分支可回看角色篇。',
 44:'作者在本期置顶宣布流程系列停更。后续章节的路线由本站整理。'
 }[i];
 return memo?'<details class="srcMovies"><summary>维维豆糕 · 补充与置顶提示（含剧透）</summary><p>'+esc(memo)+'</p>'+(i===31?aLink(srcVideo('BV11ZKSzEEcB'),'索罗蒙恋爱线'):'')+'</details>':''
}
function srcClips(){
 let list=XA.videos.map(([bv,n,t,d],i)=>{
  let v=srcAll.find(a=>a.bv===bv),type=i<7?'角色篇':i===45?'陈列馆番外':'流程 '+rtFmt(i-6);
  return '<div class="srcClip"><b>'+esc(type+' · '+n)+'</b><span>'+esc(d)+'</span>'+srcPinNote(i)+'<div class="fbWrap">'+(i===7?['v3','v5a','v4'].map((key,k)=>fbButton(['阿贝拉德','伊迪拉旧版','阿洁塔'][k],"srcCompare("+srcLookup.get(key).i+",'"+key+"')",'teal')).join(''):'')+(v?fbButton(v.id==='v9'?'婕伊构筑':'查看构筑',"srcCompare("+v.i+",'"+v.id+"')",'teal'):'')+(i===15?fbButton('舰长进阶及典范',"srcCompare(0,'v0')",'teal'):'')+(i===0?aLink(srcVideo(bv,0,2),'第 2 分 P · 实战'):'')+[...new Set([...(v?.tm.map(x=>x[0])||[]),...t])].sort((a,b)=>a-b).map(x=>aLink(srcVideo(bv,x),srcTime(x))).join('')+'</div></div>'
 });
 list.splice(10,0,'<div class="srcClip"><b>流程番外 · 伊迪拉</b><span>战斗收尾的风险</span>'+aLink(srcVideo('BV1iGkFBYEAp',80),'01:20')+'</div>');
 list.splice(7,0,'<div class="srcClip"><b>工具篇 · 百宝袋</b><span>安装时一起解压完整文件夹。另有角色起源与中文设置分 P。</span><div class="fbWrap">'+aLink(srcVideo('BV1F8SqBwEyq',126),'02:06 安装')+aLink(srcVideo('BV1F8SqBwEyq',0,2),'更换起源')+aLink(srcVideo('BV1F8SqBwEyq',0,3),'中文设置')+'</div></div>');
 return '<div class="srcClips">'+list.join('')+'</div>'
}
function srcHome(){
 let f=srcFilter;
 return fbFrame(4,'<div class="srcLayout"><aside class="srcRail"><div class="srcFilters"><div class="fbLine"><h2>作者推荐</h2>'+fbButton('视频索引 · 48 + 21','srcIndex()','teal')+'</div><div class="fbWrap">'+['','维维豆糕','Neoseeker'].map(s=>fbButton(s||'全部',"srcFilter.side='"+s+"';srcDraw()",f.side===s?'active':'','data-side="'+s+'"')).join('')+'</div><div class="fbLine"><select id="srcHero" aria-label="角色" onchange="srcFilter.hero=+this.value;srcDraw()"><option value="-1">全部角色</option>'+plans.map((p,i)=>[1,2].includes(i)?'':'<option value="'+i+'" '+(i===f.hero?'selected':'')+'>'+esc(p.n)+'</option>').join('')+'</select><label class="fbSearch"><input id="srcSearch" aria-label="搜索作者路线" placeholder="职业、装备、天赋…" value="'+esc(f.q)+'" oninput="srcFilter.q=this.value;srcDraw()"></label></div><div class="fbLine"><small id="srcNum"></small>'+fbButton('重置','srcCompare()','soft')+'</div></div><div id="srcList"></div></aside><div id="srcPane"></div></div>')
}
const srcSearchData=new Map();
function srcDraw(){
 let f=srcFilter,ls=srcAll.filter(r=>{
  if(f.hero>=0&&(r.i<3?0:r.i)!==f.hero||f.side&&f.side!==r.by)return false;
  if(!srcSearchData.has(r.id))srcSearchData.set(r.id,fbNorm([r.i<3?'主角':'',srcName(r),r.title,srcCreation(r),srcBy(r),r.ver,r.note,r.c,r.d,...r.gear.map(j=>XA.i[j].n),...Object.values(r.rows).flat(2).map(srcPick)].join(' ')));
  return f.q.trim().split(/\s+/).every(q=>srcSearchData.get(r.id).includes(fbNorm(q)))
 });
 document.querySelectorAll('#fbFrame [data-side]').forEach(b=>b.classList.toggle('active',f.side===b.dataset.side));
 if(!ls.some(r=>r.id===f.view))f.view=ls[0]?.id;
 $('srcNum').textContent=ls.length+' 条记录 · 含不同流派与版本';
 $('srcList').innerHTML=ls.map(r=>fbButton('<div>'+srcBadge(r)+fbTag(r.ver||'')+'</div><b>'+esc(srcName(r)+' · '+srcLabel(r))+'</b><small>'+esc(r.bv?(r.id==='v0'?'流程 01 ＋ 09 · 建角至典范':r.id==='v9'?'流程 09 · 置顶图一':r.id==='v11'?'角色评价 · 无表':({v5a:'流程 01 · 置顶图二 · 旧版',v13:'流程 03 · 置顶图',v10:'流程 13 ＋ 14 · 置顶图'}[r.id]||'角色攻略')):r.title)+'</small>',"srcSelect('"+r.id+"',true)",'srcCard','data-src="'+r.id+'"')).join('')||'<p class="fbHint">未匹配，请尝试更换角色或重置。</p>';
 srcSelect(f.view)
}
function srcSelect(id,move=false){
 srcFilter.view=id;
 let pane=$('srcPane'),r=srcLookup.get(id);
 document.querySelectorAll('#srcList .srcCard').forEach(b=>b.classList.toggle('active',b.dataset.src===id));
 pane.innerHTML=r?'<article class="srcArticle">'+srcDetail(r)+'<p class="srcFoot">'+(r.bv?'依据可辨认的画面、字幕和作者置顶附图整理，未逐句核听音轨。':'只摘录可核对的加点与装备。原文可能另含其他分支，版本号沿用来源。未匹配的英文名保留作检索线索。')+' 游戏条件和中文名依本机数据。缺项不代表原作者没有建议。</p></article>':'<div class="fbEmpty">没有匹配的推荐</div>';
 pane.scrollTop=0;if(move&&matchMedia('(max-width:800px)').matches)pane.scrollIntoView({block:'start'})
}
function srcIndex(){
 let missing=XA.authors.index,films=new Map(srcAll.flatMap(r=>(r.movie||[]).map(([id,label])=>[id,[r,label]])));
 let neo=fbH('Neoseeker · Revan619 视频',films.size+' 部')+'<p>选择文章中的构筑查分段，或按片名打开原视频。视频与分支按文章关联，未逐句核听。</p>'+[...films].map(([id,[r,label]])=>'<div class="srcClip"><b>'+esc(srcName(r))+'</b><div class="fbWrap">'+aLink('https://www.youtube.com/watch?v='+id,label)+fbButton('查看原文加点与分段',"srcCompare("+r.i+",'"+r.id+"')",'teal')+'</div></div>').join('');
 fbOverlay('<div class="srcArticle"><h2>维维豆糕 · 合集索引</h2><p>7 期角色、38 期流程、工具篇与两期番外。按时间点打开 B 站，分 P 单列。索引覆盖条目，构筑仅录入已辨认的画面与字幕，未逐分钟核听音轨。</p>'+aLink('https://space.bilibili.com/3493130991045225/channel/collectiondetail?sid=6886683','维维豆糕 · 合集')+'<details open><summary>展开或收起 48 期目录</summary>'+srcClips()+'</details>'+neo+(missing.length?fbH('Neoseeker · 只收录原文入口')+missing.map(k=>aLink(srcNeo(k),k.replaceAll('_',' '))).join(''):'')+'</div>','来源索引')
}


/* Inline links are resolved by the current blueprint first. Effect and action may share a name. */
const FX=XA.fx,fxK=FX.key,fxBack=FN.map(()=>new Set()),fxGearBack=FN.map(()=>new Set());
const fxDict=new Map();
for(const [a,j]of Object.entries(FX.alias)){
 if(['痛苦','早醒','非生','不死','镇静','猛斫','压制','捕获','诱饵','好运','势能','声望','仆从','注入','劈砍','信念','致命加值','力量属性','无法行动','甲穿','治疗','恐慌','定身','灵舞','自由行动','非生物','力场','麻痹'].includes(a))continue;
 fxDict.set(a,j)
}
for(let a of ['好运','势能','定身','恐慌','自由行动','诱捕','医疗包','抗性检定','闪避','护甲','生命值','攻击次数','眩晕','精神创伤','倒地','属性加值','知识（亚空间）','知识（异形）','知识（帝国）']){
 let j=FN.findIndex(o=>!o.internal&&a===o.n);if(j>=0)fxDict.set(a,j)
}
const fxBucket=new Map(),fxSilent=new Set(['能力','天赋','属性','技能','效果','加值','减值','攻击','伤害','近战','远程','轮','回合','检定','命中','点数','攻击者','生命','使用','目标','开始','区域','选择','范围','额外','直接','高度','物品','升级','技能值','武器','中','手','手雷','普通','进入','击杀','减免','装备','影响','消耗']);
for(let [name,j]of fxDict)if(fbVisible(j)){
 let ch=name[0];if(!fxBucket.has(ch))fxBucket.set(ch,[]);fxBucket.get(ch).push(name)
}
for(let ar of fxBucket.values())ar.sort((a,b)=>b.length-a.length);
const fxShort=(j,s)=>'<button type="button" class="fxWord'+(fbGroup(FN[j])==='效果'?' buff':'')+'" data-fx="'+j+'" title="'+esc(FN[j].t+' · '+fbName(j)+'　'+fbText(j).slice(0,135))+'" onclick="fbInspect('+j+')">'+esc(s||fbName(j))+'</button>';
function fxScan(str,j,gear,hit,custom=null,bucket=fxBucket,dict=fxDict){
 let local=custom||(gear>=0?FX.gear[gear]:FX.local[j])||{},terms=Object.keys(local).sort((a,b)=>b.length-a.length);
 let seen=new Set();
 for(let p=0;p<str.length;){
  let c=str[p],w=terms.find(a=>a[0]===c&&str.startsWith(a,p)),t=bucket.get(c)?.find(a=>str.startsWith(a,p));
  if(t&&(!w||t.length>w.length))w=t;
  if(!w){p++;continue}
  let u=local[w]??dict.get(w);
  if((w==='MP'||w==='AP')&&/[a-zA-Z]/.test((str[p-1]||'')+(str[p+2]||''))){p++;continue}
  if(w==='抗性'&&str[p+2]==='检')u=fxDict.get('抗性检定');
  if(w==='排除万难！'&&j===1241)u=fxK.Commissar_InnateAbility_StatBuff;
  if(w==='排除万难！'&&j===fxK.Commissar_InnateAbility_StatBuff)u=1241;
  if(w==='医疗'&&str.startsWith('医疗包',p)&&!local[w])u=fxDict.get('医疗包');
  if((w==='运动'&&str[p-1]==='移')||(w==='护甲'&&str[p-1]==='防'&&str[p+2]==='板')||(w==='研究'&&str[p+2]==='员')||(w==='轮'&&str[p+1]==='廓')||(w==='行动点'&&str[p+3]==='数')){p++;continue}
  let mark=custom&&local[w]!=null?u+'|'+w:u;
  if(u!==j&&fbVisible(u)&&!seen.has(mark)&&!(j>=0&&w===fbName(j)&&fbName(u)!==w)){
   seen.add(mark);hit(p,w,u,fxSilent.has(w))
  }
  p+=w.length
 }
}
function fxText(s,j=-1,gear=-1){
 s=String(s||'');let out='',q=0;
 fxScan(s,j,gear,(p,w,u,quiet)=>{
  if(quiet)return;
  out+=esc(s.slice(q,p))+fxShort(u,w);q=p+w.length
 });return out+esc(s.slice(q))
}
const fxRelated=FN.map(()=>[]);
for(let [j,o]of FN.entries())if(fbVisible(j)){
 let refs=new Set();
 for(let v of [fbText(j),...(o.ab||[]).map(a=>a[4])])if(v)fxScan(v,j,-1,(p,w,u)=>refs.add(u));
 for(let v of [...(FX.lazy[j]||[]),...Object.values(FX.local[j]||{})])if(fbVisible(v)&&v!==j)refs.add(v);
 for(let v of refs)fxBack[v].add(j);
 fxRelated[j]=[...refs]
}
for(let i of Object.keys(FW)){
 let item=XA.i[i];
 for(let u of Object.values(FX.gear[i]||{}))if(fbVisible(u))fxGearBack[u].add(+i);
 fxScan([item.use,item.d].join(' '),-1,+i,(p,w,u,silent)=>{if(!silent)fxGearBack[u].add(+i)})
}
function fxGearRefs(i){
 let refs=xUnique(Object.values(FX.gear[i]||{})).filter(fbVisible);
 return refs.length?'<div class="fxStrip"><span>装备效果与规则</span>'+refs.map(u=>fxShort(u)).join('')+'</div>':''
}
function fxReverse(j){
 let back=[...fxBack[j]],gear=[...fxGearBack[j]],cls=FN[j].fx;
 function more(label,arr,render,n=8){
  if(!arr.length)return '';
  let sum=label+' · '+arr.length;
  let body='<div class="fbWrap">'+fbMore(arr.slice(0,36),render,n)+'</div>';
  if(arr.length>36)body+='<p class="fxSmall">显示前 36 项。用「'+esc(fbName(j))+'」在'+(label.includes('装备')?'资料库':'百科')+'中检索更多。</p>';
  return cls?fbH(label,arr.length)+body:'<details class="fxBack"><summary>'+sum+'</summary>'+body+'</details>'
 }
 return more('提及或关联此项的条目',back,v=>fbChip(v,FN[v].t))+more('相关装备与物品',gear,v=>fbLinkGear(v,XA.i[v].kind),5)
}
function fxFooter(j){
 return fxReverse(j)+'<div class="fbFoot">'+(FN[j].k.endsWith('Calc')?'机制说明 · 依据本机规则整理':'本机游戏配置与规则注释　'+esc(FN[j].k))+'</div>'
}
const fxFields=(ls,vs)=>'<div class="fxInputs">'+ls.map((v,i)=>'<label>'+esc(v)+'<input type="number" step="1" autocomplete="off" value="'+vs[i]+'" oninput="fxChange(this)"></label>').join('')+'</div>';
function fxChange(el){
 let card=el.closest('.fxDemo'),inputs=[...card.querySelectorAll('input')],a=inputs.map(q=>Math.trunc(Number(q.value)||0));
 for(let v of inputs)v.setAttribute('value',v.value);
 card.querySelector('output').innerHTML=fxResult(card.dataset.kind,a)
}
function fxResult(kind,[a,b,c,d]){
 let sign=v=>v<0?' − '+Math.abs(v):' + '+v;
 if(kind==='comm'){
  let x=Math.floor(a/10),y=Math.floor(b/10),p=x*y;
  return '弹道技能加值 '+x+' × 社交加值 '+y+' = <b>'+p+'</b><br>伤害 <b>+'+p+'%</b>　闪避、招架各 <b>+'+p+' 个百分点</b><br>九项属性各 <b>+'+Math.trunc(c/10)+'</b>　·　手枪射击按 <b>'+(100+c)+'%</b> 武器伤害结算<br>从后方触发即刻处决时，伤害 <b>+'+(2*p)+'%</b>，闪避和招架各 <b>+'+(2*p)+' 个百分点</b>，九项属性各 <b>+'+Math.trunc(c/5)+'</b>'
 }
 if(kind==='att')return '属性值 <b>'+a+'</b>　→　属性加值 <b>'+Math.floor(a/10)+'</b>　·　再加 5 点后为 <b>'+(a+5)+'</b>，加值为 <b>'+Math.floor((a+5)/10)+'</b>';
 let total=a+b+c,target=total+d,cap=Math.min(100,Math.max(0,target));
 return a+sign(b)+sign(c)+' = 技能 <b>'+total+'</b>　·　'+total+sign(d)+' = 检定目标 <b>'+target+'</b><br>1–100 掷骰，'+(cap===100?'任意点数通过':cap>0?'掷出 <b>'+cap+'</b> 或更低通过':'没有可通过的点数')+'。普通单次成功率 <b>'+cap+'%</b>'
}
function fxDemo(kind,ls,vs){
 return '<div class="fxDemo" data-kind="'+kind+'"><div class="fxSmall">可修改的例子 · 不改动存档或构筑</div>'+fxFields(ls,vs)+'<output aria-live="polite">'+fxResult(kind,vs)+'</output></div>'
}
function fxCommission(j){
 let buff=fxK.Commissar_InnateAbility_StatBuff;
 return '<section class="fxPanel"><div class="fxLine"><strong>盟友获得什么</strong>'+fbTag('持续 1 轮','gold')+(j===1241?fxShort(buff,'查看同名增益 ↗'):fxShort(1241,'查看射击条件 ↗'))+'</div><p>按政委的面板计算。伤害提高（弹道技能加值 × 社交加值）%，闪避与招架各增加相同数值的百分点。九项属性各增加胁迫 ÷ 10 的整数部分。</p><p>盟友未昏迷时由本人受益。若该盟友昏迷，其他盟友获得增益，政委本人除外。只有在这一分支，政委才会在下回合开始时重置该能力的冷却。</p>'+
 fxDemo('comm',['弹道技能','社交','胁迫'],[40,50,60])+
 '<p>'+fxShort(834)+' 需要从盟友后方射击。触发后伤害、闪避和招架的增益翻倍，九项属性改为各加胁迫 ÷ 5 的整数部分。'+fxShort(835)+' 另需受击盟友保持战斗状态并在效果期内击杀敌人，才获得本次政委射击伤害 30% 的临时生命值。</p><div class="fbWrap">'+[2,6,14,fxK.AttributeBonusCalc].map(u=>fbChip(u)).join('')+'</div></section>'
}
function fxSkill(j){
 let o=FN[j],sk=pgStatId(o.stat),base=o.scale[0],sn=o.n,bn=fbName(base),z=fbPreview(fbState.mode),c=pgCalc(z),v=c.stats[sk],u=v.attr,attr=c.panel[u],flat=v.val-attr;
 let alternatives=[];
 for(let [id,val]of Object.entries(XA.levels.feat))for(let [key,k,more]of val[1])if(key===o.stat&&fbVisible(+id)&&pgStatId(k)!==base){
  let a=pgStatId(k);alternatives.push(fxShort(+id)+'　'+(more?'当'+fbName(a)+'更高时改用该属性':'改用'+fbName(a))+(c.known.has(+id)?'（计划中已选）':''))
 }
 for(let [id,val]of Object.entries(XA.levels.gear))for(let [key,k,more]of val[1])if(key===o.stat)alternatives.push(fbButton(esc(XA.i[id].n),'fbItem('+id+')','pgJump')+'　改用'+fbName(pgStatId(k))+(c.gear.some(x=>x[1]===+id)?'（已装备）':''));
 let notes=[];
 if(sk===19)notes.push(fxShort(94)+' 额外增加医疗 ÷ 5 的整数部分。');
 if(sk===19||sk===23)notes.push(fxShort(636)+' 会让这项技能归零。'+(c.known.has(636)?'当前方案已生效。':''));
 if(sk===20)notes.push(fxShort(92)+' 会改用医疗计算生命值。'+fxShort(94)+' 还会把部分医疗计入知识（异形）。');
 if(sk===15)notes.push(fxShort(1227)+' 允许婕伊在商业检定失败时重掷一次。');
 if(sk===14)notes.push(fxShort(1241)+' 使用政委的胁迫计算射击伤害与盟友获得的属性增益。');
 let steps=[['技能底值',v.base-attr],['出身及建角',v.start],['升级',v.lvl],['天赋',v.pass],['装备',v.gear]].filter(t=>t[1]);
 return '<section class="fxPanel"><div class="fxLine"><strong>'+sn+'怎么算</strong>'+fxShort(base,'默认关联 · '+bn)+'</div><p><b>'+sn+' = '+bn+'当前值 + 技能自身底值 + 各项技能修正</b></p><p>'+bn+'每提高 1 点，'+sn+'就提高 1 点。一次'+bn+'升级 +5，一次直接提升'+sn+' +10。计算时取完整属性值，只有写明「'+bn+'加值」才除以 10 向下取整。</p>'+
 '<div class="fxLive"><small>当前方案 · '+esc(plans[z.i].n)+'　Lv.'+pgLv(z)+' · 静态面板</small><div>'+fxShort(u)+' '+attr+steps.map(([n,x])=>(x>0?' + ':' − ')+n+' '+Math.abs(x)).join('')+' = <b>'+sn+' '+v.val+'</b></div>'+(u!==base?'<small>本方案改用'+fbName(u)+'，替换了默认的'+bn+'。</small>':'')+'</div>'+
 fxDemo('skill',[bn+'全值','技能升级合计','底值与其他修正','检定难度修正'],[40,10,0,-10])+
 '<p class="fxSmall">面板可以超过 100。难度只影响本次检定。示例未计重掷、强制成功或失败。'+fxShort(fxK.Test,'查看检定规则')+'</p>'+
 (notes.length?'<div class="fxAlt">'+notes.map(x=>'<div>'+x+'</div>').join('')+'</div>':'')+(alternatives.length?'<div class="fxAlt"><b>可改变关联属性的项目</b>'+alternatives.map(x=>'<div>'+x+'</div>').join('')+'</div>':'')+'</section>'
}
function fxAttribute(j){
 let z=fbPreview(fbState.mode),a=pgCalc(z).panel[j],n=fbName(j),ls=pgSk.filter(u=>FN[u].scale[0]===j);
 let extra={2:'在有效射程内，远程攻击基础命中率为 30 + 弹道技能，之后再计入距离、掩体等修正。',3:'攻击者的闪避减免为零时，基础闪避率为（30 + 敏捷）%。先攻值按敏捷加值 + 感知加值 ÷ 2 + 1 至 10 的随机数计算。',4:'远程攻击的闪避减免取感知全值，近战还要加敏捷的一半。感知 40、敏捷 50 时，远程减免 40 个百分点，近战减免 65 个百分点。',5:'以力量 40 为例，力量加值为 4，单手近战伤害提高 20%，双手提高 40%。提高到 45 时，运动增加 5，力量加值依然是 4。',6:'例如指挥之声看社交加值，社交 45 时使目标的全部属性提高 14 点。',7:'以智力 40 为例，非连发远程范围攻击的伤害加成为 20%。',8:'坚韧加值每点提供 10% 的生命值加成。解剖专家与心胜于物会改变生命值计算依据。',9:'双方其他修正不变时，武器技能每加 1 点，常规招架率提高 1 个百分点，对方招架率降低 1 个百分点。死亡守望可让较高的武器技能代替智力计算医疗。',10:'除意志抗性检定外，还要看灵能能力引用意志全值、意志加值还是灵能等级。'};
 return '<section class="fxPanel"><div class="fxLine"><strong>全值与加值</strong>'+fxShort(fxK.AttributeBonusCalc,'查看取整规则')+'</div><p>'+fxText(extra[j],j)+'</p><div class="fxLive">'+esc(plans[z.i].n)+'　Lv.'+pgLv(z)+'　'+n+' <b>'+a+'</b>　'+n+'加值 <b>'+Math.floor(a/10)+'</b></div>'+fxDemo('att',[n+'全值'],[45])+
 (ls.length?'<p>默认每提高 1 点'+n+'，以下技能各提高 1 点。单独提高技能不会反向提高属性。</p><div class="fbWrap">'+ls.map(v=>fbChip(v,'全值 1∶1')).join('')+'</div>':'<p>没有默认以'+n+'为基础的技能。个别天赋可以改变技能的关联属性。</p>')+'</section>'
}

function fxBody(j){
 let o=FN[j],html='',key=fxK;
 if(o.t==='技能')html+=fxSkill(j);
 if(o.t==='属性')html+=fxAttribute(j);
 if(j===1241||j===key.Commissar_InnateAbility_StatBuff)html+=fxCommission(j);
 if(j===159)html+='<div class="fxLive">本机中文公式把弹道技能加值写成了「猎人加值」。按实际伤害计算项，弹道技能 45、感知 50 时，本次伤害为通常伤害的 4 ×（4 + 5）% = 36%。</div>';
 if(j===1241||j===key.Commissar_InnateAbility_StatBuff)html+='<div class="fxSmall">射击本身按武器结算。上方增益中的伤害项来自武器伤害修正，不能据此推算所有持续伤害。</div>';
 if(j===key.Test||j===key.SkillBaseCalc)html+=fxDemo('skill',['关联属性','升级合计','底值与其他修正','检定难度修正'],[40,10,0,-10]);
 if(j===key.AttributeBonusCalc)html+=fxDemo('att',['属性值'],[45]);
 let more={
  [key.Prey]:[155],[key.Overexerted]:[337],337:[key.Overexerted],
  [key.TurnCalc]:[FX.alias['额外回合'],fbId('Round'),fbId('Turn')],
  [key.SkillBaseCalc]:pgSk,[key.AttributeBonusCalc]:pgAtt,[key.GoodLuckCalc]:[754],
  [key.DotCalc]:[key.BleedingEffect,key.BurningEffect,key.ToxinEffect],
  [key.ControlCalc]:[key.Stunned_CommonBuff,key.ProneEffect,fbId('ImmobilisedEffect'),fbId('CantAttackEffect')],
  [key.FamiliarGlossary]:FN.flatMap((o,i)=>['生化猎鹰','生化獒犬','生化渡鸦','伺服头骨集群'].includes(o.n)&&fbVisible(i)?[i]:[]),
  [key.Vulnerable]:[314]
 }[j]||[];
 let refs=xUnique([...(FX.lazy[j]||[]),...more,...fxRelated[j],...(/(?:武器技能|弹道技能|力量|坚韧|感知|敏捷|智力|社交|意志)加值/.test(fbText(j))?[key.AttributeBonusCalc]:[])]).filter(v=>fbVisible(v)&&v!==j&&fbText(v)&&fbText(v)!==fbText(j));
 let priority=refs.filter(v=>['通用效果','状态效果'].includes(FN[v].t)||v===key.GoodLuckCalc||v===key.DotCalc);
 if(j!==1241&&!o.fx&&!o.stat&&priority.length){
  let lead=priority.filter(v=>fbName(v)===o.n||fbText(j).includes(fbName(v))||more.includes(v));
  if(lead.length)html+='<div class="fxCases">'+lead.map((v,k)=>{
   let same=o.n===fbName(v),d=fbText(v);
   return '<details class="fxCase"'+(same||k<2&&d.length<=145?' open':'')+'><summary>'+esc(fbName(v))+' <small>'+esc(same?'同名状态 · ':'')+esc(FN[v].t)+'</small></summary><div>'+fxText(d,v)+' '+fxShort(v,'详情 ↗')+'</div></details>'
  }).join('')+'</div>'
 }
 if(j===1241||j===key.Commissar_InnateAbility_StatBuff)refs=refs.filter(v=>![2,6,14,1241,key.AttributeBonusCalc,key.Commissar_InnateAbility_StatBuff].includes(v));
 if(refs.length)html+='<div class="fxStrip"><span>相关解释</span>'+refs.map(v=>fxShort(v)).join('')+'</div>';
 return html
}

/* Inline field guide. All references point into the same article array as the builder. */
const LX=XA.lex,lxDict=new Map(fxDict),lxBucket=new Map();
for(const [s,j]of Object.entries(LX.alias))if(s.length>=2&&fbVisible(j))lxDict.set(s,j);
for(const s of ['属性','技能','生命值','伤害','伤害减免','闪避','检定','命中','攻击','死亡','穿甲','偏转','感知','胁迫','近战优势','额外回合','抗性检定']){
 if(!lxDict.has(s)&&FX.alias[s]!=null)lxDict.set(s,FX.alias[s])
}
for(const [s,j]of lxDict)if(fbVisible(j)&&fbText(j)){
 if(!lxBucket.has(s[0]))lxBucket.set(s[0],[]);
 lxBucket.get(s[0]).push(s)
}
for(let arr of lxBucket.values())arr.sort((a,b)=>b.length-a.length);
function lxLink(j,word){
 if(!fbVisible(j)||!fbText(j))return esc(word||'');
 let n=fbName(j),tip=FN[j].t+' · '+n+'　'+fbText(j).slice(0,125);
 return '<button type="button" class="lxWord'+(fbGroup(FN[j])==='效果'?' buff':'')+'" data-lx="'+j+'" aria-haspopup="dialog" title="'+esc(tip)+'" onclick="lxOpen('+j+')">'+esc(word||n)+'</button>'
}
function lxText(s,local={},own=-1,story=false){
 s=String(s??'');if(!s)return '';
 let out='',q=0;
 fxScan(s,own,-1,(p,w,j,quiet)=>{
  if((story&&local[w]===undefined)||(quiet&&local[w]===undefined&&!['检定','命中'].includes(w))||w==='效果'||(w==='轮'&&s[p+1]==='流')||(w==='主动'&&s[p+2]==='权'))return;
  out+=esc(s.slice(q,p))+lxLink(j,w);q=p+w.length
 },local,lxBucket,lxDict);
 return out+esc(s.slice(q))
}
const lxNote=(s,local)=>'<div class="xnote">'+lxText(s,local)+'</div>';
const lxHint='<div class="lxHint">点选带下划线的词查看说明。<span>金色</span>为状态与效果，<em>青色</em>为属性、技能和规则。</div>';
function lxItemRefs(i){
 return {...FX.gear[i],...LX.iTags[i],...LX.perks[i],...(XA.i[i].t==='舰装'?LX.ship:{})}
}
function lxItemText(i,s){return lxText(s,lxItemRefs(i),-1,['文献','钥匙','货物','物品'].includes(XA.i[i].t)&&!XA.i[i].powers?.length)}
function lxEquip(i,n,t,a){
 let j=LX.pp[i]?.[a],d={...lxItemRefs(i),...FX.local[j]};
 return '<div class="power">'+lxLink(j,n)+(t?'<div>'+lxText(t,d,j)+'</div>':'')+'</div>'
}
function lxStats(o,i=-1,isShip=false,unit=false){
 let refs=isShip?LX.ship:LX.stat;
 let stats=o.f?.length?'<div class="xstats">'+o.f.map(([n,v])=>'<div>'+lxLink(refs[n]??LX.stat[n],n)+'<b>'+esc(v==='Common'?'普通':v)+'</b></div>').join('')+'</div>':'';
 let z=unit?o.ab:o.perks,terms=unit?LX.units[i]:LX.perks[i];
 if(o.d)stats+='<p>'+lxText(o.d,terms)+'</p>';
 if(z?.length)stats+=xH(unit?'配置能力':'使用与效果')+'<div class="xrow">'+z.map(t=>{
  let name=t.replace(/ · \d+ AP$/,'');
  return '<span class="xtag">'+lxLink(terms?.[name],name)+lxText(t.slice(name.length))+'</span>'
 }).join('')+'</div>';
 return stats
}
function lxStatLine(f,ship=false){
 return '<div class="xnote">'+f.map(([k,v])=>lxLink((ship?LX.ship:LX.stat)[k],k)+' '+esc(v)).join('　')+'</div>'
}
function lxRes(s,i){
 if(s.startsWith('免疫状态 · ')){
  let name=s.slice('免疫状态 · '.length);
  return lxLink(LX.alias['免疫状态'],'免疫状态')+' · '+lxLink(LX.imms[i]?.[name],name)
 }
 return lxText(s)+(s.startsWith('承受')?'　'+lxLink(LX.alias['伤害修正'],'修正说明'):'')
}
function lxPower(a,t,src,ap,n,d,guess){
 const j=LX.powers[a],terms=LX.scoped[a]||{},cases=LX.cases[a]||[];
 let m='<div class="bskill"><div class="bcap"><b>'+lxLink(j,n)+'</b><small>'+[lxText(t),esc(src||''),lxText(ap)].filter(Boolean).join(' · ')+'</small></div>';
 m+='<div class="beffect">'+(guess?'<span class="lxCfg">按配置整理</span>　':'')+lxText(d,terms,j)+'</div>';
 for(let z of cases){
  let desc=fbText(z);if(desc===d||z===j)continue;
  m+='<details class="lxCase"'+(d.length<25||d.startsWith('施加'+n)?' open':'')+'><summary>状态说明 · '+esc(fbName(z))+'</summary><div>'+lxText(desc,FX.local[z],z)+'　'+lxLink(z,'查看词条')+'</div></details>'
 }
 return m+'</div>'
}
const lxHistory=[];
function lxClose(){
 const dlg=$('lxDialog');if(!dlg)return;
 dlg.close();dlg.remove();lxHistory.length=0
}
function lxOpen(j,back=false,check=null,dc=null){
 if(!fbVisible(j))return;
 let dlg=$('lxDialog');
 if(!dlg){
  dlg=document.createElement('dialog');dlg.id='lxDialog';dlg.setAttribute('aria-labelledby','lxTitle');
  ($('xPanel').hidden?document.body:$('xPanel')).append(dlg);
  dlg.addEventListener('cancel',e=>{e.preventDefault();lxClose()});
  dlg.addEventListener('click',e=>{
   let r=dlg.getBoundingClientRect();
   if(e.target===dlg&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))lxClose()
  })
 }
 if(!back){
  if(lxHistory.at(-1)?.j===j)return;
  if(lxHistory.length){
   let current=lxHistory.at(-1);current.y=$('lxBody').scrollTop;current.values=[...$('lxBody').querySelectorAll('.fxDemo input')].map(el=>el.value)
  }
  lxHistory.push({j,y:0,check,dc});if(lxHistory.length>50)lxHistory.shift()
 }
 let o=FN[j],d=fbText(j),prev=lxHistory.at(-2);
 check=lxHistory.at(-1).check;dc=lxHistory.at(-1).dc;
 const attr=check!=null?FN[check].scale?.[0]:null;
 let explain=check==null?'':'<div class="gwCheck"><b>本处检定　</b>'+lxLink(check)+(attr!=null?'　·　默认关联 '+lxLink(attr):'　·　属性全值')+'<br>'+(j===1268?(attr!=null?'下方可试填'+esc(fbName(attr))+'、技能升级与其他修正。已有技能总值时，将总值填入第一格，技能升级和其他修正填 0。':'取当前属性全值。下方示例的技能升级填 0，其他加成只填写尚未计入面板的部分。')+'难度修正按实际检定界面填写。':'抗性检定按战斗规则结算。')+'</div>';
 dlg.innerHTML='<div class="lxToolbar">'+(prev?'<button type="button" class="lxBack" onclick="lxHistory.pop();lxOpen(lxHistory.at(-1).j,true)">‹ '+esc(fbName(prev.j))+'</button>':'<span>资料库　/　百科速查</span>')+'<a href="#guide-0!f'+j+'" target="_blank" rel="noopener">完整百科 ↗</a><button type="button" id="lxClose" autofocus onclick="lxClose()">关闭</button></div><div id="lxBody"><div class="lxHeading">'+fbIcon(j)+'<div><small>'+esc(o.t)+'</small><h2 id="lxTitle">'+esc(fbName(j))+'</h2></div></div>'+explain+'<div class="lxDef">'+lxText(d,FX.local[j],j)+'</div>'+fxBody(j)+'</div>';
 if(check!=null&&j===1268){
  let inp=$('lxBody').querySelectorAll('.fxDemo input');
  if(inp.length>=4){inp[1].value=0;fxChange(inp[1])}
 }
 if(back&&lxHistory.at(-1).values){
  $('lxBody').querySelectorAll('.fxDemo input').forEach((el,k)=>{el.value=lxHistory.at(-1).values[k];fxChange(el)})
 }
 if(dc!=null){
  let notice=document.createElement('div');notice.className='gwCheck';notice.textContent='点位或脚本中的原始难度值为 DC '+dc+'。试算只使用输入框中的数值。请按实战界面填写最终带正负号的难度修正。';
  $('lxBody').querySelector('.lxDef').before(notice)
 }
 if(!dlg.open)dlg.showModal();
 $('lxClose').focus({preventScroll:true});$('lxBody').scrollTop=lxHistory.at(-1).y
}

/* Resolve prose references against the reader's step, not a global first-name match. */
const gwWords=new Map(),gwBuckets=new Map(),gwScopes=new Map(),gwGroups=new Map();
const gwHero={阿贝拉德:202,阿洁塔:166,卡西娅:45,伊迪拉:216,帕斯卡:211,海因里希:155,婕伊:196,伊莉耶特:184,乌尔法:217,玛拉斋:178,绮贝菈:242,索罗蒙:172,伊奥贡:258,斯特拉:226,'残暴者乌拉隆':204,'卡里戈斯·温特斯凯尔':169,'因森蒂娅·库尔达':203};
const gwNick={
 昆拉德:'昆拉德·维特威尔',西奥多拉:'西奥多拉',丹罗克:'高阶顾问詹里斯·丹罗克',高阶顾问丹罗克:'高阶顾问詹里斯·丹罗克',威茨:'扎卡里·威茨',唱诗大师威茨:'扎卡里·威茨',
 艾维尼:'艾维尼·温特斯凯尔',费雷克:'费雷克·奥赛罗',西奥巴德:'西奥巴德·奥赛罗',菈克尔:'飞行员菈克尔',雷沃:'舵手长雷沃',维格迪斯:'音阵大师维格迪斯',
 希罗尼穆斯:'希罗尼穆斯·多罗洛索',弗拉迪姆:'弗拉迪姆·托卡拉总督',托卡拉总督:'弗拉迪姆·托卡拉总督',双重死神:'“双重死神”兰尼',米奇:'断腿米奇',达根:'大副达根',
 阿吉里亚斯:'阿吉里亚斯·斯卡兰德',维亚特总督:'维丝坦萨·维亚特',德曼兹:'德曼兹',血伶人:'首席解体大师特万提亚斯',特万提亚斯:'首席解体大师特万提亚斯',血伶人血伶人:'首席解体大师特万提亚斯',特万提亚斯:'首席解体大师特万提亚斯',温特斯凯尔:'卡里戈斯·温特斯凯尔',卡里戈斯:'卡里戈斯·温特斯凯尔',库尔达:'因森蒂娅·库尔达',因森蒂娅:'因森蒂娅·库尔达',乌拉隆:'残暴者乌拉隆',卡尔卡扎:'希维尔·卡尔卡扎',
 弗伦索:'埃多克·弗伦索',约卡斯塔:'约卡斯塔·苏尔贝克',沃尔图尔:'缮师·沃尔图尔行政官',沃尔图尔行政官:'缮师·沃尔图尔行政官',斯塔克斯:'格雷戈拉斯·斯塔克斯元帅',斯塔克斯元帅:'格雷戈拉斯·斯塔克斯元帅',萨戈纳:'萨戈纳舰长',闹闹:'宫廷小丑闹闹',
 伊西蒙德:'伊西蒙德·苏尔贝克',尤文娜:'尤文娜·冯·瓦兰修斯',菈丽雅:'菈丽雅·维特威尔',蕾吉娜:'蕾吉娜·苏尔贝克',阿伦托:'阿伦托摄政王',洛克:'卡斯伯特·洛克','德·卡斯特':'审判官德·卡斯特',塔拉辛:'无限者特拉金',特拉金:'无限者特拉金',西奥多拉的幻影:'“西奥多拉”'
};
const gwSpecific={
 菲迪奥:['u481'],萨莉安娜:['u2034'],假先知:['u1971'],总领:['u202'],尖钉:['u297'],'黎曼·鲁斯坦克':['u1614','u1621','u1856'],萨莉安娜的戒指:['i959'], '数据密存器 K-04-OH':['i2848'],'数据密存器 H-40-KO':['i2849'],'数据密存器 H-41-OK':['i2850'],灵能尖啸:['w271'],迷途援军:['w114'],等待征兆:['w124'],启程前往亡者行军:['w124'],终末黎明:['w32'],失踪税收:['w94'],蒙特格:['u193','u300','u1287','u1410','u1411','u1434','u1435'],韦尔森:['u765','u785'],极光:['u8','u107'],失控机仆:['u1903'],领主舰长:['g0'],主角:['g0'],
 '格洛克斯肉排':['i1212'],'回收站补给':['q9001'],告解神父:['u233','u1306'],维亚特:['u361','u372','u1236'],高阶顾问:['u199','u699','u1379','u1771','u2051'],音阵大师:['u201','u1014']
};
const gwSkill={'商贸':15,'强健':13,'射击':2,'学识·帝国':18,'学识·异形':19,'学识·亚空间':23,'信念':1533,'声望':1496,'教条':1371,'异端':1370,'自由':1372,'信仰路线':1371,'负面状态':1334,'正面状态':1345,'增益效果':1345,'减益效果':1334,'属性':1293,'负面效果':1334,'技能':1368,'伤害':1391,'击倒':1351,'灵能现象':1352,'破绽':1335,'力量加值':fxK.AttributeBonusCalc,'技术使用':22,'技术运用':22,'科技运用':22,'察觉':12,'警戒检定':12,'学识（帝国）':18,'学识（异形）':19,'学识（亚空间）':23,'帝国学识':18,'异形学识':19,'亚空间学识':23,'帝国知识':18,'异形知识':19,'亚空间知识':23,'武技':9,'交际':6,'说服':21,'威吓':14,'检定':1268,'检定修正':1268,'判定难度':1268,'重掷':1268,'重骰':1268,'受伤':1397,'受创':1397,'伤口':1321,'近战':1394,'远程攻击':LX.alias['远程攻击'],'临时生命':1377,'先攻':1400,'中毒':1380,'震荡':fbId('Concussion_Trauma'),'护甲穿透':LX.stat['穿甲'],'穿甲':LX.stat['穿甲'],'额外攻击':LX.alias['额外攻击'],'倒地':1351,'技术检定':22,'意志力':10,'强制移动':FX.alias['强制移动'],'学识检定':1268,'信念等级':1533};
for(let j=2;j<=23;j++)gwSkill[fbName(j)]=j;
const gwStop=new Set('瓦兰修斯 冯·瓦兰修斯 奥赛罗 身份 目标地点 伤害的 能量 进入 只有 选择 本人 状态 能力 领域 开始 普通 功能 变化 一次 无法行动 使用 完成 失败 核心 立场 目标区域 人类 其他 来源 友方 友军 尸体 开关 回收 敌方 起源 制造 路线 资源 交易 角色 道路 攻击者 敌人 额外 人物 队伍 任务 事件 角色等级 然后 当前 地面 提前 结束 成功 黑暗 逃离 左右 继续 成员'.split(' '));
const gwCommon=new Set('仆人 牧师 护卫 战斗修女 机械教 变种人 灵能者 军士 士兵 陷阱 船员 枪手 机仆 工人 职员 星语者 侦察兵 斥候 先知 老人 导航者 守卫 传教士 囚犯 审判官 法务官 侍从 贵族 幸存者 押运员 护卫队 行刑者 首席战士 卫兵 俘虏 难民 执法者 祭仪大师 叛乱分子 朝圣者 盲人 警卫 看守 守护者 大门 大副 观察员 领主 管理员 人员 附件 献祭 痛苦 关键任务 目标 裂隙 团聚 秘密 线索 仆从 追踪 冲锋 处罚 惩戒 猎物 精金 破绽 研究 压制 打击 身份 诱饵 激光枪 毁灭 热熔 暴徒 异端 先驱 警惕'.split(' '));
const gwBroad=new Set('燃烧 战斗修女 机仆 破绽 植入物 战术 收割 追踪 死亡世界 研究 信念 技能 属性 天赋 特性 能力 经验值 知识 攻击 生命 生命值 临时生命值 伤害 倒地 眩晕 毒素 定身 减速 重伤 疲劳 混沌腐化 致盲 闪避 招架 掩体 伤势 士气 先攻 先攻值 灵能等级 声望 利润因子 亚空间的威胁 舰船装甲 护甲 偏转 控制效果 强制移动 暴击 连发 借机攻击 近战攻击 负面效果 正面效果 技能检定 属性检定 抗性检定 护盾 虚空盾 过热 冷却时间 创伤 精神创伤 伤势与创伤 免疫 行动点数 移动点数 灵能异象 灵能能力 警觉 教条主义 自由主义 异端主义 坠落 伤害减免 失血 流血 额外回合 几率 临时生命 中毒 恐慌 震慑 战利品 爆炸 药剂 困惑 昏迷 战斗刺激剂 行动力 弹药 近战优势 怒火 力量加值 装备条件'.split(' '));
function gwAdd(w,code){
 if(!w||w.length<2||w.length>60||!/[一-龥]/.test(w)&&!['DC','AP','MP','K-04-OH','H-40-KO','H-41-OK'].includes(w)||gwStop.has(w)||!/^[iwqufgvd]\d+$/.test(code))return;
 if(code[0]==='f'&&(!fbVisible(+code.slice(1))||!fbText(+code.slice(1))))return;
 if(!gwWords.has(w)){gwWords.set(w,[]);xAdd(gwBuckets,w[0],w)}
 let arr=gwWords.get(w);if(!arr.includes(code))arr.push(code)
}
for(const [i,o]of Object.entries(rtQ))gwAdd(o.t,'w'+i);
for(const [i,o]of Object.entries(qExtra))gwAdd(o.name,'q'+i);
for(const [i,o]of XA.i.entries())gwAdd(o.n,'i'+i);
for(const [i,o]of XA.u.entries()){
 let n=o.n;if(!n||n==='行商浪人')continue;
 gwAdd(n,'u'+i);
 for(const a of n.split('·'))if(n!==a&&a.length>=3&&!/家族|护卫|执法者|大厅|教徒|侍卫|卫兵|级|皇家|躯壳|战士|机仆|手下|血脉/.test(a)&&!gwNick[a]&&!gwSpecific[a]&&!/的/.test(n))gwAdd(a,'u'+i);
 for(const [alias,v]of Object.entries(gwNick))if(v===n)gwAdd(alias,'u'+i)
}
for(const [s,a]of Object.entries(gwSpecific))for(const code of a)gwAdd(s,code);
for(const [s,id]of Object.entries(gwSkill))gwAdd(s,'f'+id);
for(const [s,j]of lxDict){
 const o=FN[j];if(!o||gwSkill[s]!=null)continue;
 if((s.length>2||gwBroad.has(s))&&(!o.lex||gwBroad.has(s)||o.t==='战场状态')&&!['亚空间','母星','职业','能力值','巢都世界','政治','圣迹士的道路'].includes(s))gwAdd(s,'f'+j)
}
for(const [j,o]of FN.entries())if(o.lex&&o.t==='战场状态'&&o.n.length>=2&&!gwWords.has(o.n))gwAdd(o.n,'f'+j);
for(const [i,v]of Object.entries(XA.vendors))gwAdd(v.short,'v'+i);
for(let a of gwBuckets.values())a.sort((a,b)=>b.length-a.length);
function gwScope(code){
 if(gwScopes.has(code))return gwScopes.get(code);
 const sc={id:code,values:new Map(),near:new Set(),steps:[],chapters:new Set(),actions:new Map()};
 gwScopes.set(code,sc);
 let id=+code.slice(1),type=code[0],put=(key,num)=>sc.values.set(key,Math.max(num,sc.values.get(key)||0));
 const addPoint=(m,j,n)=>{
  let pt=maps[m]?.points[j];if(!pt)return;
  if(xOk(pt.u))put('u'+pt.u,n);
  for(let a of pt.items||[])if(xOk(a[5]))put('i'+a[5],n)
 };
 const addMap=(m,n,ls)=>{
  if(!maps[m])return;sc.near.add(m);
  for(let j of [...xMapPeople[m],...xMapLoot[m]])addPoint(m,j,n+(ls?.includes(maps[m].points[j].l)?3:0))
 };
 function talk(d,n){
  let z=XA.d[d];if(!z)return;
  for(let q of z.qs)put((rtQ[q]?'w':'q')+q,n);
  for(let [a,j]of z.pins)addPoint(xMapNum.get(a),j,n);
  for(let r of z.rows)for(let a of r.a)if(xOk(a[4]))put('i'+a[4],n)
 }
 function step(k,n=0){
  if(!lMap.has(k))return;
  let z=xStep(k),m=mapFor(k);sc.steps.push(k);sc.chapters.add(Math.floor(k/100));
  put('w'+z.qid,n+64);for(let q of z.also)put('w'+q,n+60);
  for(let q of z.side||[])put('q'+q,n+59);
  addMap(m,n+15,z.ls);
  for(let j of z.focus)addPoint(m,j,n+82);
  for(let j of z.b)addPoint(m,j,n+76);
  for(let [j]of z.near)addPoint(m,j,n+58);
  for(let [slot,j]of z.p)addPoint(xMapNum.get(rtPg[Math.floor(k/100)].m[slot]),j,n+88);
  for(let i of z.i)put('i'+i,n+95);
  for(let d of z.d)talk(d,n+36)
 }
 if(type==='k'||type==='s'||type==='b')step(id);
 if(type==='h'&&rtPg[id]){rtPg[id].steps.forEach((s,j)=>step(id*100+j));for(let q of rtPg[id].q)put('w'+q,54)}
 if(type==='p'&&pzAll[id]){
  let o=pzAll[id];step(o.step);addMap(o.m,36);
  for(let i of o.items)put('i'+i,130);
  for(let j of [...o.loot,...o.foes])addPoint(o.m,j,120)
 }
 if(type==='d'){for(let k of xLines.get(id)||[])step(k);talk(id,120)}
 if(type==='q'&&qExtra[id]){
  let o=qExtra[id];for(let k of o.at)step(k);
  for(let j of o.items)put('i'+j,130);
  for(let j of o.foes)put('u'+j,92);
  for(let [m,j]of o.loc)if(j!=null)addPoint(m,j,115);
  for(let q of o.rel)put((rtQ[q]?'w':'q')+q,90);put(code,150)
 }
 if(type==='w'&&rtQ[id]){
  for(let k of seqAll)if(rQuests(k).includes(String(id)))step(k);
  for(let a of new Set(rtQ[id].o.flatMap(w=>w[1])))addMap(xMapNum.get(a),10);
  put(code,150)
 }
 if('tlng'.includes(type)){if(id>=10000)step(id-10000);else addMap(id,18)}
 for(let [key,rank]of sc.values)if(rank>=52){
  let a=+key.slice(1);
  if(key[0]==='i')for(let [w,j]of Object.entries({...LX.iTags[a],...LX.perks[a]}))if(w.length>=2)sc.actions.set(w,j);
  if(key[0]==='u'&&BC[a])for(let [j]of BC[a].sk)if(BPowers[j][0].length>=3)sc.actions.set(BPowers[j][0],LX.powers[j])
 }
 return sc
}


const gwObjectives=new Map();
const gwObjectiveKey=s=>s.replace(/[「」《》【】“”\[\]。！\s]/g,'');
for(let [q,o]of Object.entries(rtQ)){
 for(let [n]of o.o){
  let key=gwObjectiveKey(n);if(!key||key.length<4||key.length>42)continue;
  xAdd(gwObjectives,key,'w'+q)
 }
}
const gwPinned={
 'k0':{昆拉德:'u698',失控机仆:'u1903'},'k1':{西奥多拉:'u695',昆拉德:'u698',领主舰长:'u695'},'k2':{昆拉德:'u698',守卫:'u1904'},'k3':{阿贝拉德:'u1914'},
 'k102':{异端:'f1370',教条:'f1371',自由:'f1372'},'k203':{总领:'u202'},'k6100':{总领:'u202'},'k4201':{法务官:'u1622'},'k4202':{守望者:'u1665'},'k500':{精金:'i2836'},'k5702':{审判官:'u2034',数据板:'i2804'},'k6000':{审判官:'u2034',数据板:'i2804'},'k5602':{假先知:'u1971'},'k100':{导航者:'u1912',伊迪拉:'u1910'},'k101':{阿洁塔:'u1887'},'k103':{混沌魔物:'u1916'},'k401':{守卫手杖:'i2832'},'k600':{军士:'u93'},'k603':{军士:'u93'},'k803':{极光:'u8','“极光”':'u8'},'k901':{极光:'u107','“极光”':'u107',混沌星际战士:'u107'},
 'k1200':{菲迪奥:'u481'},'k1201':{大副:'u466',菲迪奥:'u481'},'k1500':{韦尔森:'u765'},'k1605':{德曼兹:'u670'},'k2903':{乌拉隆:'u610',大魔:'u621'},'k3302':{卡尔卡扎:'u1194'},'k4001':{总督:'u1555',项链:'i851'},'k4002':{项链:'i851'},'k6002':{戒指:'i959',织锦者:'u2045'},'k6003':{织锦者:'u2045'},'d1318':{机仆:'u481'},'d136':{导航者:'u1912'},'d572':{织锦者:'u2045'},'d309':{项链:'i851'},'d328':{项链:'i851'}
};
for(let [w,code]of Object.entries({'DC':'f1268','AP':'f'+LX.alias.AP,'MP':'f'+LX.alias.MP,'K-04-OH':'i2848','H-40-KO':'i2849','H-41-OK':'i2850'}))gwAdd(w,code);
const gwExtra={总督:[28,289,361,372,766,1236,1555],军士:[93],大副:[466],总管:[199,699,1379,1771,2051],大魔:[621],守卫手杖:[],塔拉辛:[1862,1863,1864],特拉金:[1862,1863,1864],安维尔帮:[449,493,573,587]};
for(let [w,a]of Object.entries(gwExtra))for(let i of a)gwAdd(w,'u'+i);
for(let map of Object.values(gwPinned))for(let [s,code]of Object.entries(map))if(!gwWords.has(s))gwAdd(s,code);
for(let [w,a]of [['叛军',/^叛军|叛乱分子/],['邪教徒',/邪教|教徒/],['死灵守卫',/太空死灵/],['巫灵',/巫灵/],['枪手',/枪手/],['老兵',/老兵/],['叛乱分子',/叛乱分子/],['机仆',/机仆/]]){
 XA.u.forEach((o,i)=>{if(BC[i]&&a.test(o.n))gwAdd(w,'u'+i)})
}
const gwScopedOnly=new Set('总督 总管 军士 护卫 大副 大魔 项链 戒指 叛军 邪教徒 老兵 枪手 死灵守卫 机仆'.split(' '));
for(let j of LX.powers)if(fbName(j).length>=3&&!gwWords.has(fbName(j)))gwAdd(fbName(j),'f'+j);
for(let a of gwBuckets.values())a.sort((a,b)=>b.length-a.length);
function gwCodes(s,p,w,sc){
 const before=s.slice(0,p),after=s.slice(p+w.length),near=before.slice(-9),right=after.slice(0,9),left=near.at(-1)||'';
 const pin=gwPinned[sc.id]?.[w],ch=n=>sc.chapters.has(n),inStep=k=>sc.steps.includes(k);
 const quoted='「“《【『'.includes(left)&&left&&/^[」”》】』]/.test(after);
 const quest=quoted||/(任务|传闻|目标|委托|进度|日志|接到|接取|开启|完成|推进|触发|结算|失败|推进到|开始|重开|放弃|追踪|更新)\s*[·「“《『]?\s*$/.test(near);
 const test=/^(?:属性|技能|抗性)?检定|^(?:测试|检测|数值|高的|较高|最高|不足|至少|加值|[ +＋−-]*\d)/.test(right)&&!!right;
 const item=/(装备|捡到|拿到|拿取|交出|收下|判定持有|消费|在背包中|移除|获得|需要|得到|拿走|物品|取出|交付|拾取|奖励|掉落|使用|带上|保留|交还|搜出|背包|携带)[ ·「“]*$/.test(near);
 if((w==='目标'&&!quoted&&!/任务\s*·\s*$/.test(near))||(w==='大门'&&!quoted&&!/任务\s*·\s*$/.test(near))||(w==='裂隙'&&(!quest||/亚空间$/.test(near)))||(w==='商业'&&/^(区|中心|街|伙伴|港|集团|契约|帝国|活动)/.test(after))||(w==='医疗'&&/^(包|站|设备|室|机仆|舱|营地|用品|区|列车|检查|物资)/.test(after))||(w==='运动'&&/移|转|行/.test(left))||(w==='爆破'&&/^(物|点|门|桶|位|装置)/.test(after))||(w==='力量'&&/^(的代价)/.test(after))||(w==='洛克'&&/格$/.test(near))||(w==='燃烧'&&/世界|甲板|中的/.test(right))||(w==='维亚特'&&/庄园|家族/.test(right))||(w==='昆拉德'&&/家族/.test(right))||(w==='主角'||w==='领主舰长')&&!pin||(w==='技能'&&/武器|弹道/.test(near))||(w==='守卫'&&after.startsWith('手杖')))return [];
 if(pin)return [pin];
 if(w==='灵能尖啸')return ['w271'];
 if(w==='数据密存器 K-04-OH'||w==='数据密存器 H-41-OK'||w==='数据密存器 H-40-KO')return gwWords.get(w);
 if(w==='DC')return /^\s*[+−-]?\d/.test(after)?['f1268']:[];
 const rating=/^\s*(?:·\s*(?:自定义|简单|普通|困难|不可能|未知)\s*·\s*)?DC\s*[+−-]?\d/.test(after);
 if((rating||s.trim()===w)&&gwSkill[w]!=null)return ['f'+gwSkill[w]];
 if(['射击','商贸','强健'].includes(w)&&!test)return [];
 if(w==='AP'||w==='MP')return /[A-Za-z_]/.test(left+after.slice(0,1))?[]:['f'+LX.alias[w]];
 if(w==='数据板'||w==='守望者'||w==='审判官'||w==='戒指'||w==='项链')return [];
 if(w==='萨莉安娜的戒指')return ['i959'];
 if(w==='萨莉安娜'&&(ch(60)||sc.id==='d572'))return ['u2034'];
 if(w==='自由'&&/航行|探索|港|贸易|行动|身|地|时间/.test(after.slice(0,2)))return [];
 if(w==='异端'&&/分子|袭击者|暴徒|信徒|灵能者/.test(after.slice(0,4)))return [];
 if(['异端','教条','自由'].includes(w)&&(/^(路线|选项|倾向|道路|分支|结局|派别|主义|信念|道途|点数|[ +＋−-]*\d)/.test(after)||/加 |信念|分别给|对应/.test(near)))return ['f'+gwSkill[w]];
 if(w==='强制移动')return ['f1276'];
 if(w==='机仆'&&(ch(12)||sc.id==='d1318'))return ['u481'];
 if(w==='精金'&&(ch(5)||item))return ['i2836'];
 if(w==='发现了破绽'||w==='破绽'&&near.includes('发现了'))return [];
 if(w==='爆破'&&after.startsWith('互动'))return ['f16'];
 if(w==='警觉'&&/敲响|保持$/.test(near)&&!test)return [];
 if((w==='戒指'||w==='项链')&&!item)return [];
 if(w==='菲迪奥'&&/冒充|假扮|自称/.test(near))return ['d1313'];
 if(w==='军士'&&ch(6))return ['u93'];
 if(['叛军','邪教徒','安维尔帮','死灵守卫','枪手','巫灵'].includes(w)){
  let a=xUnique(sc.steps.flatMap(k=>xStep(k).b.map(j=>'u'+maps[mapFor(k)].points[j].u))).filter(key=>gwWords.get(w)?.includes(key));
  if(a.length)return a
 }
 if(w==='极光'||w==='“极光”'||w==='混沌星际战士'&&ch(9))return ['u'+(ch(9)||w==='混沌星际战士'||/第二次|撤离|星港/.test(near)?107:8)];
 if(w==='导航者'&&(ch(1)||sc.id==='w29'))return ['u1912'];
 if(w==='总督'||w==='总管'){
  if(w==='总管'&&ch(25))return ['u199'];
  if(w==='总督'){
   if(ch(40))return ['u1555'];if(ch(14))return ['u361'];if(ch(15))return ['u766'];
   if([6,7,8,9].some(ch))return ['u28'];if(ch(10)||ch(26))return [ch(26)?'u527':'u289']
  }
 }
 if(w==='摄政王'&&ch(63))return ['u799'];
 if((w==='卢修斯'||w==='织锦者')&&/战|击杀|敌方|恶魔/.test(near+right)){
  let foes=gwWords.get(w).filter(c=>c[0]==='u'&&BC[+c.slice(1)]);if(foes.length===1)return foes
 }
 if(w==='混沌星际战士'&&inStep(803))return ['u107'];
 if(w==='出故障的机仆'&&ch(0))return ['u1903'];
 if(w==='领主舰长'||w==='主角')return [];
 if(w==='医疗'&&!test&&/治疗室|医疗兵|医疗记录/.test(near+w+right))return [];
 if(/^(自由|教条|异端)$/.test(w)&&!/^([+＋− -]*\d|路线|倾向|分支|选项|主义|信念)/.test(right))return [];
 if(['信念','声望','决心','强制移动','教条主义','自由主义','异端主义'].includes(w)&&lxDict.has(w))return ['f'+lxDict.get(w)];
 let ranked=[];
 for(let code of gwWords.get(w)||[]){
  let t=code[0],id=+code.slice(1),score=sc.values.get(code)||0,common=gwCommon.has(w),known=score>0;
  if(t==='f'){
   if(!fbText(id))continue;
   if(w==='力量'&&!test&&/(神秘|邪恶|黑暗|超自然|灵能|信仰|展现|掌握|可怕|未知|股|力的)$/.test(near))continue;
   let n=FN[id],specified=gwSkill[w]!=null,rule=specified||gwBroad.has(w)||['属性','技能','通用效果','战斗规则','计算与判定'].includes(n.t);
   if(sc.actions.has(w)&&!specified&&!rule)code='f'+sc.actions.get(w);
   else if(!rule&&n.t==='敌方技能')continue;
   if(['亚空间跳跃','死气沉沉','支离破碎','吟诵','静默','渴望复仇','四面受敌','怒火中烧','难逃一死','疲惫不堪','集结','辐射','战术'].includes(w)&&!sc.actions.has(w)&&!/^效[果用]|^状态|^技能/.test(after))continue;
   if(!rule&&!sc.actions.has(w)&&!quoted&&!/^(效果|状态|技能|天赋|能力|检定|加值|层数|影响|增益|减益)/.test(after)&&!/(施加|发动|使用|获得|受到|进入|移除|免疫|陷入|学会|激活|触发|失去|叠加|持续|解除|处于|层)[「“]?$/.test(near)&&!['状态效果','战场状态'].includes(n.t))continue;
   if(common&&!test&&!quoted&&!/^(效果|状态|技能|天赋|能力)/.test(after))continue;
   score=specified?88:rule?64:28;
   if(w==='爆破'&&!test&&!/需要|通过|擅长|进行|技能/.test(near))continue;
   if((w==='说服'||w==='威吓')&&!test&&!/技能|检定|选项|尝试/.test(near+right))continue
  }else if(t==='w'||t==='q'){
   if(w==='等待征兆'||w==='启程前往亡者行军')return ['w124'];
   if(!quest&&(w==='关键任务'||w==='团聚'||w==='致命一击'||w==='虚空之影'||w==='形同陌路'&&after.startsWith('的')))continue;
   if(!known&&!quest&&(w.length<=3||common))continue;
   if(w==='大审判'&&after.startsWith('官'))continue;
   if(code===sc.id&&/^[wq]/.test(sc.id))continue;
   score+=quest?170:known?43:29;
  }else if(t==='i'){
   if((common||w.length<3)&&!known&&!item&&!quoted)continue;
   if(['人员','献祭','痛苦','陷阱','执法者','行刑者','努恩修斯','毁灭','致命一击','警惕','热熔'].includes(w)&&!item&&!quoted&&score<85)continue;
   if(w==='人员'&&!item||['执法者','行刑者','陷阱','痛苦','毁灭','努恩修斯'].includes(w)&&score<85&&!item)continue;
   score+=item?95:22
  }else if(t==='u'){
   if(!XA.u[id]?.n)continue;
   if(['陷阱','海盗','仆人','技术神甫','导航者','传教士','船员','朝圣者','护卫','牧师','执法者','法务官','工人','职员','贵族','幸存者'].includes(w)&&!known&&!XA.d[sc.id[0]==='d'?+sc.id.slice(1):-1]?.who.includes(w))continue;
   if(gwScopedOnly.has(w)&&!known)continue;
   if(common&&!known&&!quoted&&!(sc.id[0]==='d'&&XA.d[+sc.id.slice(1)]?.who.includes(w)))continue;
   if(common&&!known&&['陷阱','人员','仆人'].includes(w))continue;
   if(['机仆','叛军','老兵','邪教徒','枪手','巫灵','死灵守卫'].includes(w)&&XA.u[id].n!==w&&score<70)continue;
   if(w==='机仆'&&ch(12))return ['u481'];
   if(w==='军士'&&id===93&&!ch(6))continue;
   let home=gwHero[gwNick[w]||w];
   if(home===id)score=Math.max(score,54);
   if(home!=null&&id!==home&&score<70&&/Fake|Dream|Alternative|Cutscene/i.test(XA.u[id].key||''))continue;
   if(!known&&/Fake|Dream|Alternative/.test(XA.u[id].key||''))continue;
   score+=20;
   if(BC[id]&&/(击杀|击败|战斗|开战|杀死|敌方|对阵|消灭|迎战|攻击|打倒|解决)/.test(near+right))score+=18;
   if(BC[id]&&/Cutscene|_Cutcsene|NonCombat/i.test(XA.u[id].key))score-=10
  }else if(t==='v')score=/交易|商人|商店|出售|购买|换取/.test(near+right)?140:7;
  else score=40;
  ranked.push([score,code])
 }
 if(!ranked.length)return [];
 ranked.sort((a,b)=>b[0]-a[0]);let best=ranked[0][0];
 return xUnique(ranked.filter(([n])=>n===best).map(r=>r[1]))
}


const gwLabels={i:'物品',u:'人物',d:'相关对白',q:'任务',w:'任务',v:'商人',f:'百科',g:'构筑'};
const gwName=code=>{let i=+code.slice(1);switch(code[0]){
 case 'i':return XA.i[i]?.n;case 'u':return XA.u[i]?.n;case 'w':return rtQ[i]?.t;case 'q':return i===9001?'回收站 · 三轮补给':qExtra[i]?.name;
 case 'f':return fbName(i);case 'd':return xAlias(i);case 'v':return XA.vendors[i]?.short;case 'g':return plans[i]?.n
}};
function gwCaption(code){
 let i=+code.slice(1),t=code[0],name=gwName(code);
 return (t==='u'&&BC[i]?'敌人':t==='f'?FN[i].t:gwLabels[t])+' · '+name
}
function gwButton(w,codes,skill=null){
 const code=codes[0],i=+code.slice(1),t=code[0],many=codes.length>1;
 if(!many&&t==='f'&&skill==null)return lxLink(i,w);
 const kind=many?'many':t==='u'&&BC[i]?'enemy':t,tip=many?'查看 '+codes.length+' 条相关记录':gwCaption(code)+(skill!=null?'　'+fbName(skill):'');
 return '<button type="button" class="gwRef gw-'+kind+'" data-gw="'+codes.join(',')+'"'+(skill!=null?' data-check="'+skill+'"':'')+' title="'+esc(tip)+'" aria-label="'+esc(w+'，'+tip)+'" aria-haspopup="dialog" onclick="gwOpen(this,event)">'+esc(w)+'</button>'
}
function gwOpen(el,e){
 e?.preventDefault();e?.stopPropagation();
 let a=el.dataset.gw.split(','),code=a[0];
 if(a.length===1){
  if(code[0]==='f')return lxOpen(+code.slice(1),false,el.dataset.check!=null?+el.dataset.check:null,el.textContent==='DC'?(el.nextSibling?.textContent||'').match(/^\s*([+−-]?\d+)/)?.[1]||null:null);
  return xShow(code)
 }
 let dlg=document.createElement('dialog');dlg.id='gwChooser';dlg.setAttribute('aria-labelledby','gwChoices');
 dlg.innerHTML='<div class="gwBar"><b id="gwChoices">'+esc(el.textContent)+' · '+a.length+' 条记录</b><button autofocus type="button" onclick="gwClose()">关闭</button></div><div class="gwList">'+a.map(c=>{
  let i=+c.slice(1),o=XA[c[0]]?.[i],desc='';
  if(c[0]==='u'||c[0]==='i'){
   let loc=xUnique(((c[0]==='u'?xUnits:xGoods).get(i)||[]).map(v=>maps[v[0]].n)).slice(0,3);
   desc=[c[0]==='i'?o.kind:BC[i]?.rank,BC[i]?.hp?'生命 '+BC[i].hp:'',loc.join(' / '),o.key].filter(Boolean).join('　·　')
  }else if(c[0]==='w')desc=rtQ[i].en+'　·　'+(rtQ[i].o[0]?.[0]||'');
  else if(c[0]==='q')desc=qExtra[i]?.start;
  else if(c[0]==='f')desc=fbText(i).slice(0,100);
  return '<button type="button" data-dest="'+c+'" onclick="gwClose();'+(c[0]==='f'?'lxOpen('+i+')':"xShow('"+c+"')")+'"><strong>'+esc(gwCaption(c))+' ↗</strong><small>'+esc(desc||'')+'</small></button>'
 }).join('')+'</div>';
 document.body.append(dlg);dlg.addEventListener('cancel',e=>{e.preventDefault();gwClose()});dlg.onclick=e=>{if(e.target===dlg)gwClose()};dlg.showModal()
}
function gwClose(){let d=$('gwChooser');if(d){d.close();d.remove()}}
function gwText(s,ctx,objective=true){
 s=String(s??'');if(!s)return '';
 const sc=typeof ctx==='string'?gwScope(ctx):ctx;
 if(objective&&/[「“]/.test(s)){
  let buf='',end=0;
  for(let m of s.matchAll(/[「“]([^\n」”]{4,45})[」”]/g)){
   let word=m[1],key=gwObjectiveKey(word),all=xUnique(gwObjectives.get(key)||[]);
   if(!all.length||all.includes(sc.id)||gwWords.get(word)?.some(v=>/^[qw]/.test(v)))continue;
   let local=all.filter(v=>sc.values.has(v)),targets=local.length?local:all;
   if(targets.length>1&&!local.length)continue;
   let content=gwText(word,sc,false),linked=content.includes('<button');
   buf+=gwText(s.slice(end,m.index),sc,false)+m[0][0]+(linked?content:gwButton(word,targets))+m[0].at(-1)+(linked?'<sup class="gwObj">'+gwButton('任务',targets)+'</sup>':'');
   end=m.index+m[0].length
  }
  if(end)return buf+gwText(s.slice(end),sc,false)
 }
 let out='',q=0,prev=-1,skill=null;
 for(let p=0;p<s.length;){
  let a=gwBuckets.get(s[p]),found=false;
  if(a)for(let w of a){
   if(!s.startsWith(w,p))continue;
   let codes=gwCodes(s,p,w,sc);
   if(!codes.length)continue;
   let check=/^(检定|属性检定|技能检定|抗性检定)$/.test(w)&&prev===p&&skill!=null;
   if(w==='DC'){
    if(skill!=null&&/^\s*(?:·\s*(?:自定义|简单|普通|困难|不可能)\s*·\s*)?$/.test(s.slice(prev,p)))check=true;
    else if(/察觉配置为\s*$/.test(s.slice(0,p))||(s.includes('察觉配置为')&&sc.chapters.has(6))){check=true;skill=12}
   }
   out+=esc(s.slice(q,p))+gwButton(w,codes,check?skill:null);
   q=prev=p+=w.length;
   let j=+codes[0].slice(1);skill=codes[0][0]==='f'&&j>=2&&j<=23?j:null;
   found=true;break
  }
  if(!found)p++
 }
 return out+esc(s.slice(q))
}
/* Process ordinary text nodes only. Never rewrite anchors, existing controls, code or player input. */
function gwWalk(root,ctx){
 if(!root)return;
 const nodes=[],walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  let node=walker.currentNode,parent=node.parentElement;
  if(!/[一-龥]|\b(?:DC|AP|MP)\b/.test(node.nodeValue)||!parent||parent.closest('#detail>details,#detail .mono,a,button,textarea,select,option,script,style,svg,label,input,code,pre,.acode,.xfind,.gwHint,.gwSkip,.qmark,.pzsrc,.xk,.xno,.xkind,.rtCrumb,.rtHint,.rtSources,.xnote.gwPlain,.libTrail,.xpart,.xwho>small,.rnext,.xops,.xmini,.rSwitch,.rtEnds'))continue;
  nodes.push(node)
 }
 for(let node of nodes){
  const host=node.parentElement.closest('[data-walk],.xstep,.qside'),code=host?.dataset.walk||(host?.classList.contains('xstep')?'k'+host.id.slice(5):host?.dataset.qstep?'k'+host.dataset.qstep:ctx);
  if(!code)continue;
  let s=gwText(node.nodeValue,code);
  if(s.includes('<button')){let r=document.createRange();r.selectNode(node);node.replaceWith(r.createContextualFragment(s))}
 }
}
function gwReader(p){
 for(let el of document.querySelectorAll('#rtText h1,#rtText .rtIntro,#rtText .rtSteps,#rtText #rtQuests'))gwWalk(el,'h'+p.id)
}
function gwPanel(el){
 if(/^(?:[wsqdpblnt]\d+|r[358])$/.test(xCurrent))gwWalk(el,xCurrent)
}
function gwPerson(i){
 let o=XA.u[i],name=o?.n;if(!name)return '';
 let hero=plans.findIndex(p=>p.n===name),links=[],alias=Object.keys(gwNick).filter(k=>gwNick[k]===name);
 if(i===481)alias.push('菲迪奥');if(i===1912)alias.push('导航者');
 let topics=xUnique([name,...alias]).filter(s=>!gwCommon.has(s)&&s.length>=2);
 let ds=XA.d.flatMap((d,j)=>d.who.includes(name)&&!['QA','Test'].includes(d.loc[0])&&d.rows.length?[j]:[]);
 if(i===2034)ds=[1069,1070,572,571];if(i===481)ds=[1318,1313];if(i===1912)ds=[136];
 if(hero>=0)links.push(xButton('g',hero,esc(name)+' · 推荐构筑与升级','xlead'));
 for(let [v,t]of Object.entries(XA.vendors))if(t.short===name)links.push(xButton('v',v,'查看商店库存'));
 let ks=seqAll.filter(k=>{let s=xStep(k),a=maps[mapFor(k)];return s.focus.some(j=>a.points[j].u===i)||topics.some(n=>[s.t,s.a,s.r,s.travel].some(t=>t?.includes(n)))});
 let h=links.length?'<div class="xrow">'+links.join('')+'</div>':'';
 if(ks.length)h+='<details class="gwBio"'+(ks.length<5?' open':'')+'><summary>相关流程与提及 · '+ks.length+'</summary><div class="xrow">'+ks.map(k=>rbtn(k,qRoute(k))).join('')+'</div></details>';
 if(ds.length&&(!gwCommon.has(name)||i===481))h+='<details class="gwBio"><summary>相关对白与后果 · '+ds.length+'</summary><div class="xrow">'+ds.map(j=>xButton('d',j,esc(xAlias(j))+' ↗')).join('')+'</div></details>';
 return h
}
function gwQuest(id){
 let o=rtQ[id],key=String(id),ks=seqAll.filter(k=>rQuests(k).includes(key)),more=rtPg.filter(p=>p.q.includes(key)&&!ks.some(k=>Math.floor(k/100)===p.id));
 let intro=xHead('任务 · '+qType(id),o.t,o.en);
 if(ks.length)intro+=xH('流程位置')+ks.map(k=>{
  let s=xStep(k);return '<details class="gwQuest" data-walk="k'+k+'" '+(Math.floor(k/100)===rtIdx?'open':'')+'><summary>'+esc(qRoute(k))+'</summary><div>'+esc(s.a)+'</div><div><b>后续　</b>'+esc(s.r)+'</div><div class="xrow">'+rbtn(k,'去这一步','xlead')+(s.d.length?xButton('s',k,'对白与后果'):'')+(s.b.length?xButton('b',k,'对阵与位置'):'')+'</div></details>'
 }).join('');
 if(more.length)intro+=xSection('相关章节',more.map(p=>rbtn(p.id*100,p.t)));
 return intro+xH('日志目标')+xN('按日志顺序列出。互斥分支可以有不同的目标。')+'<ol class="qpath">'+o.o.map(([t,ms])=>'<li>'+esc(t)+'<div class="xrow">'+ms.map(m=>qOpenMap(xMapNum.get(m))).join('')+'</div></li>').join('')+'</ol>'
}
const gwHint='<div class="gwHint">点选正文中的<span>人物与规则</span>、<b>物品与状态</b>、<em>敌人</em>或<i>任务</i>查看详情。点技能后的“检定”可试算成功率。</div>';


const xSnips={142:'西奥多拉之死 · 伊迪拉与现场调查',123:'阿贝拉德 · 接管带路',132:'昆拉德 · 初见',133:'昆拉德 · 背叛',134:'觐见西奥多拉',135:'叛乱开始',140:'火海幻象',762:'初抵怒焰星系',1313:'冒充菲迪奥',777:'丑陋的乞丐',1061:'收留斯特拉',571:'击败萨莉安娜后',1388:'德莱夫斯塔 · 判决',1391:'阿贝拉德 · 裁决之后',376:'伊奥贡 · 舰上交谈',2:'结局旁白'};
const xAlias=i=>xSnips[i]||xDName(i);
function xCheck(list){
 if(!list?.length)return '';
 return '<details class="xcheck"><summary>相关检查或后继事件 · '+list.length+'</summary>'+list.map(([k,t,d])=>{
  let hint=t.split('　条件　')[0].replace(/…$/,'');
  let j=xOk(d)&&XA.d[d]?.rows?.length?XA.d[d].rows.findIndex(r=>r.t.startsWith(hint)||r.s===hint):-2;
  let raw=t;t=plainScript(t);let jump=j>=0?'<button class="xb" onclick="xInspect('+d+','+j+')">'+esc(t)+' ↗</button>':j===-1?esc(t)+' '+xButton('d',d,'关联会话 ↗'):esc(t);
  return '<div><small>'+esc(k)+'</small> '+jump+(raw!==t?'<details class="acode"><summary>原始条件</summary><code>'+esc(raw)+'</code></details>':'')+'</div>'
 }).join('')+'</details>'
}
function xAction(a,r){
 let [t,cond,path,node,it,checks]=a;
 let next=node!==r.s;
 return '<div class="xact">'+(cond||path?'<div class="xreq">'+esc([path,cond].filter(Boolean).join(' → '))+'</div>':'')+
 '<div class="xres">'+(xOk(it)?xButton('i',it,esc(t)+' ↗','xgold'):esc(t))+' <small>'+esc(node)+'</small></div>'+xCheck(checks)+'</div>'
}
function xTrace(i,r,open=false){
 let d=XA.d[i],self=r.a.filter(a=>a[3]===r.s),follow=r.a.filter(a=>a[3]!==r.s);
 let groups=[...self,...follow].map(a=>a[0]).filter(t=>!t.startsWith('播放过场'));
 let who=xSnips[i]||d.who.slice(0,3).join('、')||xQuest(d)||d.n;
 let go=(actions,heading)=>actions.length?'<div class="xpart">'+heading+'</div>'+compactEffects(actions,r):'';
 return '<details class="xtrace" data-walk="d'+i+'" '+(open?'open':'')+'><summary><div class="xwho">'+esc(r.k)+'　·　'+esc(who)+' <small>'+esc(r.s)+'</small></div><strong>'+esc(r.t||d.n)+'</strong>'+
  '<div class="xpreview">'+esc((self.length?'直接　':'后续可能　')+aPreview(self.length?self:follow))+'</div></summary><div class="xfull">'+
  (r.c?xN('上文　'+r.c):'')+(r.req?'<div class="xreq">'+esc(plainScript(r.req))+'</div>':'')+
  go(self,r.k==='选项'?'选项直接改动':'本节点执行')+
  go(follow,'沿后继对白可触发 · 按分支核对')+
  (r.check?.length?'<div class="xpart">这条选择或对白还会被引用</div>'+xCheck(r.check):'')+
  '<div class="xrow">'+xButton('d',i,'会话全览 ↗')+'<small>'+esc(d.n)+'</small></div></div></details>'
}
function xExplanation(){
 return '<details class="xmore xhelp"><summary>怎样读脚本条件和后果</summary><p>点击一条回答展开。先看「显示」或「可选」条件，再看本节点直接写入的改动。后继效果跟踪到下一组选项前，最深追踪七层。不同回答、检定成败与分支可能互斥，同一效果在不同路径出现不代表多次执行。</p><p>相关检查列出其他对白、任务、剧情或场景使用该状态的示例。它们可能要求状态为假或同时满足其他条件，无法仅凭一行判断必然触发。会话事件可能在交谈开始或结束时执行。脚本检索只收录可识别的改动，省略部分台词、过场和没有直接结果的选项。</p></details>'
}
const xRowKey=(i,r)=>[xAlias(i),XA.d[i].n,...XA.d[i].who,xQuest(XA.d[i]),plainScript(r.a.map(a=>a[0]).join(' ')),JSON.stringify(r)].join(' ');
function xDialog(k,id){
 let s=k==='s'?xStep(id):null,ids=s?s.d:[id],d=XA.d[ids[0]];
 let q=xUnique(ids.flatMap(j=>XA.d[j].qs.map(q=>XA.q[q]).filter(Boolean)));
 let h=xHead(s?'步骤 '+rtFmt(id%100+1)+' · 对白与后果':'会话脚本',s?s.t:xAlias(id),(s?rtPg[Math.floor(id/100)].t+'　':d.n+'　')+q.slice(0,5).join('　/　'));
 if(!s){
  if(d.who.length)h+=xN('关联角色　'+d.who.join('、'));
  h+=xSection('流程位置',(xLines.get(id)||[]).map(xStepLink));
  if(d.pins.length)h+='<div class="xrow">'+d.pins.map(([m,j])=>xPoint(xMapNum.get(m),j,byId.get(m).n+' · '+byId.get(m).points[j].n)).join('')+'</div>'
 }
 if(ids.includes(96))h+=aNote('朝圣者的商业检定','先问燃素用途。由你支付 2 单位燃素。交易检定成功才能接到冰封世界和沉船两条传闻，失败时也会显示古地图。压价成功能多拿 1 利润因子，会使成交检定更难。')+'<div class="xrow">'+qJump(215)+qJump(234)+qJump(213)+'</div>';
 if(ids.includes(64))h+=aNote('补给冷却','口粮和纺织品二选一。前两轮各等两次亚空间航行再交货。拒收分支未见退货动作。')+xButton('q',9001,'回收站 · 三轮补给');
 let list=ids.flatMap(i=>XA.d[i].rows.map(r=>[i,r]));
 let prefs={123:'Answer_0017',571:'Answer_17',1061:'Answer_17',1388:'Cue_60',376:'Cue_33'};
 const rank=([i,r])=>prefs[i]&&(r.s===prefs[i]||r.a.some(a=>a[3]===prefs[i]))?-10:r.k==='选项'?0:1;
 list.sort((a,b)=>rank(a)-rank(b));
 h+=diagIntro(ids)+xExplanation()+xN('下列为相关会话中带脚本结果的记录。不同分支可以互斥，点击展开看条件，次序按相关性排列。');
 if(!list.length)return h+xN('没有解析到可展示的改动。');
 return h+xList(list.map(([i,r],n)=>[()=>xTrace(i,r,n===0),xRowKey(i,r),r.k==='选项'?1:2]),'搜索回答、任务、物品或剧情标记',['全部','回答','对白与会话'])
}
function xShelf(k){
 let mode=['物品','敌人','其他单位','对白与触发器','商人库存','解谜手册','角色构筑','战斗手册','章节路线'],h=xHead('王朝档案 · 游戏配置 1.7.2.2549','资料库')+'<div class="xrow">'+[0,4,1,2,3,5,6,7,8].map(i=>xButton('r',i,mode[i],k===i?'xlead':'')).join('')+'</div>';
 if(k===6)return aBuilds();if(k===7)return warManual();if(k===8)return rIndex();if(k===5)return h+puzzleShelf();
 if(k===1)return h+beastShelf();
 if(k===4)return h+vendorIndex();
 if(k===0)return h+catalogShelf();
 let entries=[];
 if(k===3){
  h+=xExplanation()+xButton('d',142,'示例 · 伊迪拉起身后发生了什么？');
  XA.d.forEach((d,i)=>{if(['QA','Test'].includes(d.loc[0]))return;d.rows.forEach(r=>entries.push([()=>xTrace(i,r),xRowKey(i,r),r.k==='选项'?1:2]))});
  return h+xList(entries,'例如 StellaIconoclast、卡西娅、乞丐、血脉之名',['全部','回答','对白与会话'])
 }
 let units=k!==0;
 let types=units?['全部','有固定位置','有流程记录']:['全部','武器','护甲','饰品','消耗品','植入物','其他'];
 let data=units?XA.u:XA.i;
 data.forEach((o,i)=>{
  if(!o.n)return;
  let occurrences=(units?xUnits:xGoods).get(i)||[],locs=xUnique(occurrences.map(([m])=>maps[m].n));
  if(units&&(xMeet.has(i)||occurrences.some(([m,j])=>maps[m].points[j].k==='enemy'))!==(k===1))return;
  let appearing=xMeet.has(i);
  let type=units?(appearing?[1,2]:occurrences.length?[1]:[]):types.includes(o.t)?types.indexOf(o.t):6;
  let meta=[o.t,o.en,locs.slice(0,2).join('、')].filter(Boolean).join('　·　');
  entries.push([()=>xButton(units?'u':'i',i,'<span>'+esc(o.n)+'</span><small>'+esc(meta)+'</small><small>'+esc(o.key)+'</small>','xline'),[o.n,o.en,o.t,o.key,...locs].join(' '),type,occurrences.length+(units?+(appearing)*1000:0)])
 });
 entries.sort((a,b)=>b[3]-a[3]);
 return h+xList(entries,'搜索名称、地图或配置名',types)
}
function xList(data,placeholder,filters=[]){
 xRecord=data.map(([render,t,f,rank,name])=>[render,t.toLowerCase(),f,typeof name==='string'?name.toLowerCase():'']);xFilter=0;xLimit=30;
 return '<div class="xfind"><div class="field">'+icon('search',16)+'<input id="xquery" type="search" oninput="xDraw(true)" placeholder="'+esc(placeholder)+'" aria-label="资料筛选"><small id="xcount"></small></div>'+
 (filters.length?'<div id="xfilters">'+filters.map((t,i)=>'<button onclick="xFilter='+i+';xDraw(true)">'+t+'</button>').join('')+'</div>':'')+'</div><div id="xresults"></div>'
}
function xDraw(reset=false){
 if(!$('xquery'))return;
 if(reset)xLimit=30;
 let tokens=$('xquery').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
 let list=xRecord.filter(([,s,f])=>(!xFilter||f===xFilter||Array.isArray(f)&&f.includes(xFilter))&&tokens.every(t=>/^(answer|cue)_\d+$/.test(t)&&s.includes('"s":')?s.includes('"s":"'+t+'"'):s.includes(t)));
 if(xCurrent==='r1'&&tokens.length){const relevance=r=>tokens.filter(t=>r[3].includes(t)).length;list.sort((a,b)=>relevance(b)-relevance(a))}
 $('xcount').textContent=list.length+' 条';
 if($('xfilters'))[...$('xfilters').children].forEach((el,i)=>el.classList.toggle('on',i===xFilter));
 let shown=list.slice(0,xLimit),box=$('xresults');
 box.innerHTML=shown.map(([v])=>typeof v==='function'?v():v).join('')+(shown.length<list.length?'<button class="xb xlead xnext" onclick="xLimit+=50;xDraw()">再看 '+Math.min(50,list.length-shown.length)+' 条</button>':'')+(!list.length?xN('无匹配记录。请更换关键词或清除筛选。'):'');
 gwPanel(box);if(tokens.length&&list.length<5)box.querySelectorAll('.xtrace').forEach(o=>o.open=true);
 if(reset&&$('xscroll').scrollTop>$('xquery').closest('.xfind').offsetTop)$('xquery').closest('.xfind').scrollIntoView({block:'start'})
}
function xRemember(){
 if(!xCurrent||$('xPanel').hidden)return;
 xTrail.set(xCurrent,{q:$('xquery')?.value||'',f:xFilter,l:xLimit,h:$('xscroll').scrollTop,op:[...$('xcontent').querySelectorAll('details')].map(e=>e.open)})
}
function xShow(code,write=true,restore=false){
 if($('gwChooser'))gwClose();if($('lxDialog')?.open)lxClose();
 if($('xPanel').classList.contains('fbMode'))fbOff();
 let hit=/^r(\d+)(?:\.([iuvqdpblnstw]\d+))?$/.exec(code);
 if(hit&&libNames[+hit[1]])return libEnter(+hit[1],hit[2]||'',write);
 if(libState.on&&!libRendering){if(/^[iuqdpvblnstw]\d+$/.test(code))return libPick(code,write);libLeave(false)}
 if(['r6','r14','r15','r16'].includes(code)||/^g\d+$/.test(code)&&plans[+code.slice(1)]||/^f\d+$/.test(code)&&fbVisible(+code.slice(1)))return fbRoute(code,write);
 if(!/^[wqgpvriudblnst]\d+$/.test(code))return;
 if(!$('xPanel').hidden)xRemember();else{xPreviousFocus=document.activeElement;xOrigin=location.hash.split('!')[0]}
 let k=code[0],id=Number(code.slice(1)),saved=restore?xTrail.get(code):null;
 if(k==='w'&&!rtQ[id]||k==='q'&&!XA.side[id]&&!XA.retired[id]&&id!==9001||k==='g'&&!plans[id]||k==='r'&&id>8||k==='p'&&!XA.puzzles[id]||k==='v'&&!XA.vendors[id]||k==='i'&&!XA.i[id]||k==='u'&&!XA.u[id]||k==='d'&&!XA.d[id]||'lnt'.includes(k)&&!maps[id]&&!lMap.has(id-10000)||'bs'.includes(k)&&!rtPg[Math.floor(id/100)]?.steps[id%100])return;
 if(write&&(!location.hash.endsWith('!'+code)||xCurrent!==code)){
  const parent=location.hash.includes('!')?location.hash.split('!')[1]:'';
  rtWrite((location.hash.slice(1).split('!')[0]||'guide-0')+'!'+code);
  try{history.replaceState({xparent:parent},'',location.href)}catch{}
 }
 xCurrent=code;$('xPanel').hidden=false;
 $('xcontent').innerHTML=k==='w'?libQPage(id):k==='q'?qPage(id):k==='g'?aEditor(id):k==='r'?xShelf(id):k==='p'?puzzlePage(id):k==='v'?vendorPage(id):k==='i'||k==='u'?xInfo(k,id):k==='d'||k==='s'?xDialog(k,id):xScene(k,id);
 gwPanel($('xcontent'));
 if(saved&&$('xquery')){$('xquery').value=saved.q;xFilter=saved.f;xLimit=saved.l}
 if(!libRendering&&'iuqdvpw'.includes(k))$('xcontent').insertAdjacentHTML('afterbegin',`<button class="xb" onclick="libFind('${code}')">在资料库中定位 ↗</button>`);
 xDraw();if(saved)[...$('xcontent').querySelectorAll('details')].forEach((el,i)=>el.open=!!saved.op[i]);
 $('xscroll').scrollTop=saved?.h||0;if(!libRendering)$('xquit').focus({preventScroll:true})
}
function xBack(){if(libState.on)return libBack();if(history.state?.xparent)history.back();else xHide()}
function xHide(replace=true){
 if($('gwChooser'))gwClose();if($('lxDialog')?.open)lxClose();
 fbOff();
 if(libState.on)return libLeave(replace);
 if(!$('xPanel').hidden)xRemember();$('xPanel').hidden=true;xCurrent='';
 if(replace&&location.hash.includes('!'))rtWrite(location.hash.slice(1).split('!')[0],true);
 xPreviousFocus?.focus?.({preventScroll:true})
}
function xDispatch(){
 let [base,code]=location.hash.slice(1).split('!');
 if(libState.on&&!/^r(?:[0-4]|9|1[0-3])(?:\.|$)/.test(code||''))libLeave(false);
 let same=document.body.classList.contains('reading')?base==='guide-'+rtIdx:area&&base===area.id+(selected!=null?'~'+selected:'');
 if(!same){if(!$('xPanel').hidden)xHide(false);rtDispatch()}
 if(code)xShow(code,false,true);else if(!$('xPanel').hidden)xHide(false)
}
document.addEventListener('keydown',e=>{
 if($('gwChooser')?.open){if(e.key==='Escape'){e.preventDefault();gwClose()}e.stopImmediatePropagation();return}
 if($('lxDialog')?.open){if(e.key==='Escape'){e.preventDefault();lxClose()}e.stopImmediatePropagation();return}
 if(libState.on){
  e.stopImmediatePropagation();if(e.isComposing)return;
  if(e.key==='Escape'){if($('libQuery').value&&e.target===$('libQuery'))$('libClear').click();else if(libBackStack.length)libBack();else if(libSmall()&&!$('xPanel').hidden)libUnpick();else libLeave(true)}
  if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();if(libSmall())libUnpick();$('libQuery').focus()}
  return
 }
 if($('xPanel').hidden)return;
 e.stopImmediatePropagation();
 if($('xPanel').classList.contains('fbMode')){
  if(e.isComposing)return;
  if(e.key==='Escape'){if($('fbOverlay'))fbPop();else if(innerWidth<=820&&$('fbFrame').classList.contains('focusDetail'))$('fbFrame').classList.remove('focusDetail');else xHide();return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&$('fbWork')){e.preventDefault();fbSave();return}
  if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(e.target.tagName)){
   let input=$('fbFind')||$('fbQ')||$('fbHeroQ')||$('srcSearch');if(input){e.preventDefault();$('fbFrame').classList.remove('focusDetail');input.focus()}
  }
  if(e.key==='Tab'&&$('fbOverlay')){
   let btns=Array.from($('fbOverlay').querySelectorAll('button,summary,input,textarea,select')).filter(b=>b.getClientRects().length);
   if(document.activeElement===(e.shiftKey?btns[0]:btns.at(-1))){e.preventDefault();(e.shiftKey?btns.at(-1):btns[0]).focus()}return
  }
 }
 if(e.key==='Escape'){if($('apick'))aClosePick();else xHide()}
 if(e.key==='/'&&$('xquery')&&document.activeElement!==$('xquery')){e.preventDefault();$('xquery').focus()}
 if(e.key==='Tab'){
  let all=[...$('xPanel').querySelectorAll('button,summary,input,textarea,select')].filter(e=>e.getClientRects().length);
  let edge=e.shiftKey?all[0]:all.at(-1);if(document.activeElement===edge){e.preventDefault();(e.shiftKey?all.at(-1):all[0]).focus()}
 }
},true);
$('xPanel').addEventListener('click',e=>{if(e.target===$('xPanel'))xHide()});
if(document.body.dataset.forgeHome&&!location.hash)rtWrite('guide-0!r6',true);
if(document.body.dataset.libraryHome&&!location.hash)rtWrite('guide-0!r0',true);
window.onhashchange=xDispatch;
xDispatch();



delete window.RT_PAYLOAD;
window.RT_READY=true;
