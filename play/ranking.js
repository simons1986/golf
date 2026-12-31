(()=>{
'use strict';
const R=id=>document.getElementById(id);
const bgm=R('bgm'),musicSelect=R('musicSelect'),tracks=['band','band-hiphop','band-trap','auto','snow-lounge','clubhouse-groove','northern-lights','snow-slide','sky-drift','star-orbit','summit-drive','pinpoint-lagoon','off'];
let musicStarted=false,musicMuted=false,rankingOpen=false,savedRank=null,rankLoading=false;
let selected='auto',worldTrack='snow-lounge';
// 'band' follows the world; 'band-hiphop' and 'band-trap' keep one style for the whole round
const isBand=v=>v==='band'||v==='band-hiphop'||v==='band-trap',bandMode=v=>v==='band-hiphop'?'hiphop':v==='band-trap'?'trap':'auto';
const GB=()=>window.GolfBand;
let myList=[],myIndex=0;const isMy=v=>typeof v==='string'&&v.startsWith('my:');
// file to play for the current choice: recorded world music, one named track, or the user's own music (public/music/my)
function srcFor(v){if(isMy(v)){if(v!=='my:all')myIndex=Math.max(0,Math.min(myList.length-1,(+v.slice(3)||1)-1));return songSrc(myList[myIndex])}return recording(v==='auto'?worldTrack:v)}
// the eight recorded pieces (public/music/studio, same names as before plus two new ones). Should one not load, the older short recording plays
const recording=key=>'./music/studio/'+key+'.mp3',older={'summit-drive':'snow-slide','pinpoint-lagoon':'northern-lights'};
bgm.addEventListener('error',()=>{const m=/studio\/([\w-]+)\.mp3/.exec(bgm.getAttribute('src')||'');if(!m)return;bgm.src='./music/'+(older[m[1]]||m[1])+'.mp3';if(musicStarted)startMusic()});
const songSrc=m=>!m?'':m.url||'./music/my/'+m.file;
// volume from the sound settings. iPhones ignore audio.volume, so there the sound goes through a WebAudio gain instead
let volMul=1,iosGain=null;const baseVol=()=>isMy(selected)?.45:.22;
function applyVol(){const v=Math.max(0,Math.min(1,baseVol()*volMul));bgm.volume=v;if(iosGain)iosGain.gain.value=v;else if(Math.abs(bgm.volume-v)>.02)routeIOS()}
function routeIOS(){const c=GB()?.sfx?.ctx;if(iosGain||!c||c.state!=='running')return;try{const s=c.createMediaElementSource(bgm);iosGain=c.createGain();iosGain.gain.value=Math.min(1,baseVol()*volMul);s.connect(iosGain);iosGain.connect(GB().sfx.master)}catch{}}
function setMusicVolume(m){volMul=m;applyVol()}
function setSrc(){const u=srcFor(selected);bgm.loop=selected!=='my:all'||myList.length<2;applyVol();if(u)bgm.src=u;else bgm.removeAttribute('src')}
try{let pref=localStorage.getItem('golfAdvMusic');if(pref==='band'&&!localStorage.getItem('golfStudioV1')){pref='auto';localStorage.setItem('golfAdvMusic',pref)}localStorage.setItem('golfStudioV1','1');if(tracks.includes(pref)||isMy(pref))selected=pref;musicMuted=localStorage.getItem('winterPuttMute')==='1'}catch{}
musicSelect.value=selected;
applyVol();
if(selected!=='off'&&!isBand(selected)&&!isMy(selected))setSrc();
let failed=0;function nextSong(){if(selected!=='my:all'||!myList.length)return;myIndex=(myIndex+1)%myList.length;bgm.src=songSrc(myList[myIndex]);if(musicStarted&&!musicMuted)bgm.play()?.catch(()=>{})}
bgm.addEventListener('ended',nextSong);bgm.addEventListener('playing',()=>{failed=0});bgm.addEventListener('error',()=>{if(isMy(selected)&&++failed<myList.length)nextSong()}); // a song that cannot be read is passed over
// the user's own music: listed by the build from public/music/my; shown first in the menu when there is any
// ---- songs the player picks from this phone or PC. They stay in this browser (IndexedDB) and are never sent anywhere
const MAX_SONGS=20,MAX_BYTES=60e6;let db=null,deviceSongs=[];
const openDb=()=>db??=new Promise((ok,no)=>{const q=indexedDB.open('golfMyMusic',1);q.onupgradeneeded=()=>q.result.createObjectStore('songs',{keyPath:'id',autoIncrement:true});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);q.onblocked=()=>no(new Error('blocked'))});
const inDb=async(mode,f)=>{const d=await openDb();return new Promise((ok,no)=>{const x=d.transaction('songs',mode),q=f(x.objectStore('songs'));x.oncomplete=()=>ok(q.result);x.onerror=x.onabort=()=>no(x.error||new Error('storage'))})};
const toSong=r=>({id:r.id,title:r.title,url:URL.createObjectURL(r.blob),device:true});
function songMenu(){for(const o of [...musicSelect.options])if(isMy(o.value))o.remove();if(!myList.length)return;const first=musicSelect.querySelector('option:not([value=add])'),add=(v,t)=>{const o=document.createElement('option');o.value=v;o.textContent=t;musicSelect.insertBefore(o,first)};
 add('my:all','🎵 내 음악 · 전체 이어 듣기');myList.forEach((m,i)=>add('my:'+(i+1),(m.device?'📱 ':'🎵 ')+m.title));musicSelect.value=selected}
function choose(v){const was=selected;selected=v;try{localStorage.setItem('golfAdvMusic',v)}catch{}musicSelect.value=v;if(isBand(v)){bgm.pause();bgm.removeAttribute('src');if(musicStarted)startMusic();return}if(isBand(was))GB()?.stop(.1);setSrc();if(musicStarted)startMusic()}
// can this browser play it? wma, for example, cannot be played on a phone
const playable=url=>new Promise(ok=>{const a=new Audio(),end=v=>{clearTimeout(t);a.onloadedmetadata=a.onerror=null;a.removeAttribute('src');ok(v)},t=setTimeout(()=>end(false),8000);a.preload='metadata';a.onloadedmetadata=()=>end(true);a.onerror=()=>end(false);a.src=url});
async function addSongs(files){const bad=[],n0=myList.length;let kept=true,n=0;for(const f of files){const title=f.name.replace(/\.[^.]*$/,'').trim().slice(0,60)||'음악';if(deviceSongs.length>=MAX_SONGS){bad.push(title+': '+MAX_SONGS+'곡까지만 넣을 수 있어요');break}if(f.size>MAX_BYTES){bad.push(title+': 파일이 너무 커요');continue}
  let r;try{r={title,blob:new Blob([await f.arrayBuffer()],{type:f.type})}}catch{bad.push(title+': 파일을 읽지 못했어요');continue}const s=toSong(r);if(!await playable(s.url)){URL.revokeObjectURL(s.url);bad.push(title+': 이 기기에서 틀 수 없는 파일이에요 (mp3나 m4a로 넣어 주세요)');continue}
  try{s.id=await inDb('readwrite',o=>o.add(r))}catch{kept=false}deviceSongs.push(s);myList.push(s);n++}
 if(n){songMenu();choose('my:all');myIndex=n0;setSrc();if(musicStarted)startMusic()}return{added:n,bad,kept}}
async function removeSong(s){const i=myList.indexOf(s);if(i<0)return;const was=isMy(selected)?selected:'';myList.splice(i,1);deviceSongs=deviceSongs.filter(x=>x!==s);try{if(s.id!=null)await inDb('readwrite',o=>o.delete(s.id))}catch{}if(was){myIndex=0;songMenu();choose(myList.length?'my:all':'auto')}else songMenu();URL.revokeObjectURL(s.url)}
// the songs the build found in public/music/my come first in the list, then the ones from this device
Promise.all([fetch('./music/my/list.json',{cache:'no-store'}).then(r=>r.ok?r.json():[]).catch(()=>[]),inDb('readonly',o=>o.getAll()).catch(()=>[])]).then(([list,own])=>{deviceSongs=[...own.map(toSong),...deviceSongs];myList=[...(Array.isArray(list)?list:[]),...deviceSongs];
 if(!myList.length){if(isMy(selected)){selected='auto';musicSelect.value=selected;setSrc();if(musicStarted)startMusic()}return}
 let stored=null;try{stored=localStorage.getItem('golfAdvMusic')}catch{}songMenu();
 if(!stored||(isMy(stored)&&(stored==='my:all'||+stored.slice(3)<=myList.length))){selected=stored||'my:all';musicSelect.value=selected;GB()?.stop(.1);setSrc();if(musicStarted)startMusic()}else if(isMy(selected)){selected='auto';musicSelect.value=selected;setSrc()}
}).catch(()=>{});
function startMusic(){musicStarted=true;applyVol();if(musicMuted||selected==='off'||document.hidden)return;if(isBand(selected)){GB()?.setMode(bandMode(selected));GB()?.start();return}try{const playing=bgm.play();playing?.catch(()=>{});}catch{}}
function setMusicMuted(value){musicMuted=!!value;if(musicMuted){bgm.pause();GB()?.stop(.15)}else if(musicStarted)startMusic()}
musicSelect.addEventListener('change',()=>{if(musicSelect.value==='add'){musicSelect.value=selected;window.GolfMyMusic?.();return}const was=selected;selected=musicSelect.value;try{localStorage.setItem('golfAdvMusic',selected)}catch{}bgm.pause();if(isBand(selected)){bgm.removeAttribute('src');if(isBand(was)&&GB()?.on){GB().setMode(bandMode(selected));return}startMusic();return}GB()?.stop(.15);if(selected==='off'){bgm.removeAttribute('src');return}setSrc();startMusic()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){bgm.pause();GB()?.suspend()}else if(musicStarted)startMusic()});
function selectWorldMusic(track){if(worldTrack===track)return;worldTrack=track;if(selected==='auto'){bgm.pause();bgm.src=recording(worldTrack);if(musicStarted)startMusic()}}
function isRankingOpen(){return rankingOpen}
function setRankOpen(value){rankingOpen=value;if(value){R('rankDialog').showModal();refreshLeaderboard()}else if(R('rankDialog').open){R('rankDialog').close()}}
R('rankButton').onclick=()=>{if(typeof phase!=='undefined'&&phase==='rolling')return;if(ARCADE[tab])setTab('adventure');setRankOpen(true)};
R('rankClose').onclick=()=>setRankOpen(false);R('rankDone').onclick=()=>setRankOpen(false);R('rankDialog').addEventListener('close',()=>{rankingOpen=false});
R('rankRefresh').onclick=refreshLeaderboard;
// three boards, never mixed: ADVENTURE (the first 18 holes, as before), CITY, and 36 holes in one go
let tab='adventure';const TABS=[...document.querySelectorAll('#courseTabs button')];
// the games of the arcade: the title of the board, how it is ordered, where this device keeps what it has sent, how one record is written (wide: a longer record needs more room than the name) and what stands small under the name
const CARS={compact:'지각이',sport:'스포츠카',truck:'각진트럭',tiller:'경운기',kick:'전동킥보드',yogurt:'요구르트카트',golf:'골프카트',wheel:'전동휠'};
const ARCADE={stick:{title:'🏆 한 홀만 더!',order:'멀리 간 순서, 같은 홀이면 점수 순서',sent:'stick.sent.v2',wide:true,text:e=>e.best+'홀 · '+e.pts.toLocaleString()+'점',worth:e=>e.best*1e8+e.pts},long:{title:'🏆 톡톡 장타왕',order:'멀리 간 순서',sent:'long.sent.v1',text:e=>e.best.toLocaleString()+'m',worth:e=>e.best},tee:{title:'🏆 늦었다! 티오프',order:'점수 높은 순서',sent:'tee.sent.v1',wide:true,under:e=>CARS[e.car],text:e=>e.best.toLocaleString()+'점',worth:e=>e.best}};
function setTab(id){tab=id;const one=ARCADE[id];R('courseTabs').hidden=one;R('rankNote').textContent=one?'새 최고 기록이 나오면 저절로 올라갑니다':'닉네임별 기기 최고 기록 · 시간 초과 시에도 등록 가능';R('rankTitle').textContent=one?one.title:'🏆 코스별 순위';for(const b of TABS)b.setAttribute('aria-selected',b.dataset.course===id)}
for(const b of TABS)b.onclick=()=>{setTab(b.dataset.course);refreshLeaderboard()};
// the one-finger game has a window of its own: its board never stands among the course tabs
function openRanking(id){if(id)setTab(id);setRankOpen(true)}
async function board(id){const res=await golfApi('/api/leaderboard'+(id==='adventure'?'':'?course='+id),{cache:'no-store'}),data=await res.json();if(!res.ok)throw new Error(data.error||'순위를 불러오지 못했습니다.');return data}
const clockText=ms=>{if(!Number.isFinite(ms)||ms<=0)return '–';const s=Math.round(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
// strokes over par on the holes that were finished ('–' for records from before this was sent)
function overText(id,e){const p=window.GolfPars?.[id],st=id==='adventure'?e.strokes:e.total;if(!p||!Number.isFinite(st)||!e.cleared)return '–';const d=st-p.slice(0,e.cleared).reduce((a,b)=>a+b,0);return d===0?'E':d>0?'+'+d:String(d)}
function rowCell(parent,tag,text,css){const e=document.createElement(tag);e.textContent=text;if(css)e.className=css;parent.appendChild(e);return e}
// the board of «붙이면 계속»: place, name, how many in a row
function stickRows(list,data,id){const A=ARCADE[id],wide=A.wide?' pts':'';R('rankSummary').textContent=A.order+' · '+data.count+'명';
 if(!data.entries.length){rowCell(list,'div','아직 등록된 기록이 없습니다. 첫 번째 챔피언에 도전하세요!','rankEmpty');return}
 let sent={};try{sent=JSON.parse(localStorage.getItem(A.sent)||'{}')||{}}catch{}const me=getNickname(),head=rowCell(list,'div','','rankRow three head'+wide);['순위','닉네임','기록'].forEach(t=>rowCell(head,'span',t));
 for(const e of data.entries){const row=rowCell(list,'div','','rankRow three'+wide+(e.rank<=3?' podium':'')+(me&&e.nickname===me&&A.worth(e)===sent[me]?' me':''));rowCell(row,'b',e.rank<=3?['🥇','🥈','🥉'][e.rank-1]:String(e.rank));const nm=rowCell(row,'span',e.nickname,'name');if(A.under?.(e))rowCell(nm,'small',A.under(e));rowCell(row,'span',A.text(e),'total')}}
// a run is sent by itself when it is this name's longest so far; nothing is asked and nothing waits for it
async function sendStick(nickname,best,playMs,course='stick',pts=0,extra={}){const res=await golfApi('/api/leaderboard',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nickname,deviceId:getDeviceId(),course,best,playMs,...(course==='stick'?{pts}:extra)})}),data=await res.json();if(!res.ok)throw Object.assign(new Error(data.error||'저장되지 않았습니다.'),{status:res.status});return data}
async function refreshLeaderboard(){if(rankLoading)return;rankLoading=true;const id=tab,list=R('rankList');list.replaceChildren();R('rankSummary').textContent='';R('rankMe').hidden=true;rowCell(list,'div','순위를 불러오는 중…','rankEmpty');
 {const m=window.GolfMine?.(id)||'';R('rankMine').hidden=!m;R('rankMine').innerHTML=m}
 try{const data=await board(id);if(id!==tab)return;
  if(ARCADE[id]){list.replaceChildren();stickRows(list,data,id);return}
  R('rankSummary').textContent=(id==='full'?'36홀을 이어서 친 기록만 · ':'')+'통과 홀 수, 타수'+(id==='adventure'?'':', 플레이 시간')+' 순 · '+data.count+'개 기록';
  list.replaceChildren();
  if(!data.entries.length){rowCell(list,'div','아직 등록된 기록이 없습니다. 첫 번째 챔피언에 도전하세요!','rankEmpty')}
  else{const head=rowCell(list,'div','','rankRow six head');['순위','닉네임','홀','타수','스코어','시간'].forEach(t=>rowCell(head,'span',t));
   for(const entry of data.entries){const row=rowCell(list,'div','','rankRow six'+(entry.rank<=3?' podium':''));rowCell(row,'b',entry.rank<=3?['🥇','🥈','🥉'][entry.rank-1]:String(entry.rank));rowCell(row,'span',entry.nickname,'name');rowCell(row,'span',entry.cleared+'홀','total');rowCell(row,'span',entry.total+'타','aces');rowCell(row,'span',overText(id,entry));rowCell(row,'span',clockText(entry.play_ms))}}
  if(savedRank&&savedRank.course===id){R('rankMe').hidden=false;R('rankMe').textContent=savedRank.best.nickname+'님 · 기록 등록 당시 '+savedRank.rank+'위 · '+savedRank.best.cleared+'홀 · '+savedRank.best.total+'타'}else R('rankMe').hidden=true;
 }catch(e){list.replaceChildren();rowCell(list,'div',e.message||'순위를 불러오지 못했습니다. 새로고침을 눌러주세요.','rankEmpty')}
 finally{rankLoading=false;if(id!==tab)refreshLeaderboard()}
}
let deviceId;
// crypto.randomUUID exists only on https and localhost; players on the same Wi-Fi come in over plain http, so build the same kind of id by hand there
function newId(){if(crypto.randomUUID)return crypto.randomUUID();const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}
function getDeviceId(){if(deviceId)return deviceId;try{deviceId=localStorage.getItem('winterPuttPlayerId')}catch{}if(!deviceId){deviceId=newId();try{localStorage.setItem('winterPuttPlayerId',deviceId)}catch{}}return deviceId}
// one nickname for the whole game: asked on the opening screen, used for the leaderboard
const NICK_KEY='winterPuttNickname',NICK_BAD='닉네임은 한글·영문·숫자 등 1~20자로 입력하세요.';
function cleanNickname(v){const n=String(v??'').normalize('NFKC').trim().replace(/ +/g,' ');return /^[\p{L}\p{N}\p{M} _.-]{1,20}$/u.test(n)?n:null}
function getNickname(){try{return cleanNickname(localStorage.getItem(NICK_KEY))||''}catch{return ''}}
function saveNickname(v){const n=cleanNickname(v);if(n)try{localStorage.setItem(NICK_KEY,n)}catch{}return n}
function attachRoundForm(record){
 const form=R('scoreForm'),input=R('nickname'),msg=R('formMessage'),button=R('registerScore');try{input.value=localStorage.getItem('winterPuttNickname')||''}catch{}
 setTab(record.course||'adventure');R('viewRanking').onclick=()=>openRanking(record.course||'adventure');
 form.onsubmit=async e=>{
  e.preventDefault();if(button.disabled)return;
  const nickname=cleanNickname(input.value);if(!nickname){msg.textContent=NICK_BAD;return}
  button.disabled=true;button.textContent='저장 중…';msg.textContent='';
  try{const res=await golfApi('/api/leaderboard',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nickname,deviceId:getDeviceId(),holes:record.holes,failedShots:record.failedShots,playMs:record.playMs,...(record.course&&record.course!=='adventure'?{course:record.course}:{})})}),data=await res.json();if(!res.ok)throw new Error(data.error||'저장되지 않았습니다.');
   savedRank={...data,course:record.course||'adventure'};record.saved?.(data);try{localStorage.setItem('winterPuttNickname',nickname)}catch{}
   input.disabled=true;button.textContent='✓ 등록 완료';msg.textContent='최고 기록 '+data.best.cleared+'홀 · '+data.best.total+'타 · 전체 '+data.rank+'위';openRanking(record.course||'adventure')
  }catch(e){msg.textContent=e.message||'기록 저장에 실패했습니다. 다시 시도하세요.';button.disabled=false;button.textContent='🏆 기록 등록'}
 };
}

window.WinterExtras = Object.freeze({startMusic,setMusicMuted,isRankingOpen,attachRoundForm,selectWorldMusic,setMusicVolume,getNickname,saveNickname,cleanNickname,NICK_BAD,board,openRanking,sendStick,mySongs:()=>deviceSongs.slice(),addSongs,removeSong});
})();
