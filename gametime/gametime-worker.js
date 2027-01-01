// Foundery GameTime v1 — isolated extension for the existing GAME Durable Object.
// The existing worker supplies authorized(req, env). Do not store the host key here.
const GT_KINDS = ['where','picture','race','song','higher','leader','trivia'];
const GT_WORDS = ['Amazing','Brave','Bright','Cheerful','Clever','Cool','Faithful','Fearless','Friendly','Happy','Joyful','Kind','Mighty','Quick','Shining','Speedy','Super','Swift','Wonderful'];
const GT_TEAM = ['Bear','Bison','Builders','Deer','Dolphin','Eagle','Falcon','Fox','Gators','Hawk','Lion','Otter','Owl','Panda','Penguin','Rocket','Shark','Tiger','Wolf'];
const GT_COLORS=['#FFC857','#59D8FF','#FC829A','#87E6A1','#B6A2FF','#FF9E6D'];
const GT_JSON = (v,status=200) => new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json;charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const GT_ERR = (error,status=400) => GT_JSON({error},status);
const gtTrim=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const gtId=()=>crypto.randomUUID()+crypto.randomUUID();
const gtCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)), b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
function gtNormalize(rounds){
 if(!Array.isArray(rounds)||rounds.length<1||rounds.length>30)throw Error('Choose 1–30 rounds.');
 let total=3e3; const photos=[];
 const q=rounds.map((r,i)=>{
  if(!r||!GT_KINDS.includes(r.kind))throw Error('Invalid round.');
  const duration=r.kind==='race'?25:Math.max(10,Math.min(30,Number(r.duration)||18));
  total+=(duration+7)*1000;
  const base={kind:r.kind,duration,prompt:gtTrim(r.prompt,180),icon:gtTrim(r.icon,24),explain:gtTrim(r.explain,200)};
  if(r.kind==='race')return {...base,prompt:'Tap to boost your racer!',options:[],correct:-1};
  if(!base.prompt||!Array.isArray(r.options)||r.options.length<2||r.options.length>4||r.options.some(x=>!gtTrim(x,75))||!Number.isInteger(r.correct)||r.correct<0||r.correct>=r.options.length)throw Error('Each question needs a prompt, 2–4 choices and a correct answer.');
  let photo=r.photo;
  if(!photo&&r.photoPreset){
   if(typeof GT_PRESET_PHOTOS==='undefined'||typeof r.photoPreset!=='string'||!Object.prototype.hasOwnProperty.call(GT_PRESET_PHOTOS,r.photoPreset))throw Error('Saved photo unavailable. Remove or replace the preset photo.');
   photo=GT_PRESET_PHOTOS[r.photoPreset];
  }
  if(photo){
   if(typeof photo!=='string'||photo.length>105000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo))throw Error('Choose a smaller JPEG photo.');
   photos.push([i,photo]);base.photo=true;
  }
  return {...base,options:r.options.map(x=>gtTrim(x,75)),correct:r.correct};
 });
 if(total>600000)throw Error('This lineup exceeds ten minutes. Remove a round.');
 return {q,photos,total};
}
function gtTimeline(g,now){
 if(g.start===null)return {phase:'lobby',index:-1,endsAt:0,remaining:600000};
 if(now<g.start)return {phase:'ready',index:-1,endsAt:g.start,remaining:600000};
 let at=g.start;
 const remaining=Math.max(0,600000-(now-g.start));
 for(let i=0;i<g.q.length;i++){
  const end=at+g.q[i].duration*1000;
  if(now<end)return {phase:g.q[i].kind==='race'?'race':'question',index:i,startsAt:at,endsAt:end,remaining};
  if(now<end+7000)return {phase:'reveal',index:i,startsAt:end,endsAt:end+7000,remaining};
  at=end+7000;
 }
 return {phase:remaining?'podium':'finished',index:g.q.length,endsAt:g.start+600000,remaining};
}
function gtRace(g,index){
 return Object.entries(g.p).map(([id,p])=>({id,name:p.name,color:p.color,taps:p.r[index]?.taps||0,finish:p.r[index]?.finish||0}))
 .sort((a,b)=>b.taps-a.taps||((a.finish||Infinity)-(b.finish||Infinity))||a.name.localeCompare(b.name));
}
function gtBoard(g,t){
 const completed=t.phase==='question'||t.phase==='race'?t.index:t.phase==='reveal'?t.index+1:t.index;
 const ranks=Object.entries(g.p).map(([id,p])=>{
  let score=0,wins=0;
  for(let i=0;i<completed;i++){
   if(g.q[i].kind==='race'){const n=p.r[i]?.taps||0;score+=Math.round(Math.min(n,100)*10);if(n>=100)wins++;}
   else {score+=p.a[i]?.points||0;if(p.a[i]?.points)wins++;}
  }
  return {id,name:p.name,color:p.color,score,wins};
 }).sort((a,b)=>b.score-a.score||b.wins-a.wins||a.name.localeCompare(b.name));
 return ranks.map((x,i)=>({...x,rank:i+1}));
}
function gtPublic(g,now,token='',host=false){
 const t=gtTimeline(g,now),q=g.q[t.index],rank=gtBoard(g,t),p=g.p[token],me=rank.find(x=>x.id===token);
 const out={room:g.code,practice:g.practice,phase:t.phase,index:t.index,endsAt:t.endsAt,startsAt:t.startsAt,remaining:t.remaining,serverTime:now,players:Object.keys(g.p).length,rounds:g.q.length,route:g.q.map(r=>r.kind),
 leaderboard:rank.slice(0,12).map(({id,...v})=>v)};
 if(host)out.roster=rank.map(({id,...v})=>({...v,member:g.p[id].member}));
 if(q && ['question','race','reveal'].includes(t.phase)){
  const ballots=q.kind==='race'?[]:Object.values(g.p).map(person=>person.a[t.index]?.choice).filter(Number.isInteger);
  if(q.kind!=='race')out.answered=ballots.length;
  out.question={kind:q.kind,prompt:q.prompt,options:q.options,icon:q.icon,photo:q.photo?'/api/gametime/photo?room='+g.code+'&i='+t.index:null,duration:q.duration,
   ...(t.phase==='reveal'?{correct:q.correct,explain:q.explain,...(q.kind!=='race'?{votes:q.options.map((_,i)=>ballots.filter(x=>x===i).length)}:{})}:{})};
  if(q.kind==='race')out.race=gtRace(g,t.index).slice(0,12).map(({id,...v})=>({...v,progress:Math.min(100,v.taps)}));
 }
 if(p)out.me={name:p.name,color:p.color,score:me?.score||0,rank:me?.rank||0,answer:p.a[t.index]?.choice??null,progress:p.r[t.index]?.taps||0,...(t.phase==='reveal'&&q?.kind!=='race'?{roundPoints:p.a[t.index]?.points||0}:{})};
 return out;
}
async function gtFetch(req,storage,env){
 const url=new URL(req.url),route=url.pathname.slice('/api/gametime/'.length),now=Date.now();
 if(!['GET','POST'].includes(req.method))return GT_ERR('Method not allowed.',405);
 if(req.method==='POST'&&req.headers.get('origin')!==url.origin)return GT_ERR('Origin not allowed.',403);
 const host=route.startsWith('host/');
 if(host&&!authorized(req,env))return GT_ERR('Host key required.',401);
 let body={};
 if(req.method==='POST'){
  try{
   const max=route==='host/create'?1700000:4096;
   if(Number(req.headers.get('content-length')||0)>max)return GT_ERR('Request too large.',413);
   const s=await req.text();if(s.length>max)return GT_ERR('Request too large.',413);
   body=JSON.parse(s||'{}');if(!body||typeof body!=='object'||Array.isArray(body))return GT_ERR('Invalid request.');
  }catch{return GT_ERR('Invalid JSON.');}
 }
 let token=req.headers.get('x-player-token')||'';if(!/^[a-f0-9-]{72}$/.test(token))token='';
 return storage.transaction(async tx=>{
  let g=await tx.get('gametime-active');
  if(route==='host/create'&&req.method==='POST'){
   if(g && ['ready','question','race','reveal'].includes(gtTimeline(g,now).phase))return GT_ERR('A game is running. Finish or stop it first.',409);
   let n;try{n=gtNormalize(body.rounds);}catch(e){return GT_ERR(e.message);}
   if(g)for(let i=0;i<g.q.length;i++)if(g.q[i].photo)await tx.delete('gt-photo:'+g.code+':'+i);
   g={code:gtCode(),practice:body.practice!==false,start:null,q:n.q,p:{},created:now};
   for(const [i,data] of n.photos)await tx.put('gt-photo:'+g.code+':'+i,data);
   await tx.put('gametime-active',g);return GT_JSON(gtPublic(g,now,'',true));
  }
  if(!g)return GT_ERR('No GameTime room is open yet.',404);
  if(route==='host/state'&&req.method==='GET')return GT_JSON(gtPublic(g,now,'',true));
  if(route==='host/start'&&req.method==='POST'){
   if(g.start!==null)return GT_ERR('Already started.',409);
   g.start=now+3000;await tx.put('gametime-active',g);return GT_JSON(gtPublic(g,now,'',true));
  }
  if(route==='host/finish'&&req.method==='POST'){
   if(g.start===null)return GT_ERR('Start the room first.',409);
   // Finish safely without crediting unplayed rounds.
   const t=gtTimeline(g,now),keep=Math.max(0,t.phase==='reveal'?t.index+1:t.index);for(let i=keep;i<g.q.length;i++)if(g.q[i].photo)await tx.delete('gt-photo:'+g.code+':'+i);g.q=g.q.slice(0,keep);
   g.start=now-600000;await tx.put('gametime-active',g);return GT_JSON(gtPublic(g,now,'',true));
  }
  if(route==='host/kick'&&req.method==='POST'){
   let key=Object.keys(g.p).find(k=>g.p[k].member===body.member);
   if(key){delete g.p[key];await tx.put('gametime-active',g);}
   return GT_JSON(gtPublic(g,now,'',true));
  }
  if(route==='state'&&req.method==='GET'){
   if(url.searchParams.get('room')!==g.code)return GT_ERR('Room code does not match.',404);
   return GT_JSON(gtPublic(g,now,token));
  }
  if(route==='photo'&&req.method==='GET'){
   const i=Number(url.searchParams.get('i')),t=gtTimeline(g,now);
   if(url.searchParams.get('room')!==g.code||!Number.isInteger(i)||i!==t.index||!g.q[i]?.photo)return GT_ERR('Photo not available.',404);
   const data=await tx.get('gt-photo:'+g.code+':'+i);if(!data)return GT_ERR('Photo not available.',404);
   const bytes=Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0));
   return new Response(bytes,{headers:{'content-type':'image/jpeg','cache-control':'private, max-age=60','x-content-type-options':'nosniff'}});
  }
  if(body.room!==g.code)return GT_ERR('Room code does not match.',404);
  if(route==='join'&&req.method==='POST'){
   if(g.p[token])return GT_JSON({token,...gtPublic(g,now,token)});
   if(!['lobby','ready','question','race','reveal'].includes(gtTimeline(g,now).phase))return GT_ERR('GameTime has ended.',409);
   if(Object.keys(g.p).length>=120)return GT_ERR('Room full. Play along on the big screen.',429);
   const parts=typeof body.name==='string'?body.name.match(/^([A-Za-z]+) ([A-Za-z]+)(?: ([0-9]{1,2}))?$/):null;
   if(!parts||!GT_WORDS.includes(parts[1])||!GT_TEAM.includes(parts[2]))return GT_ERR('Pick a nickname from the builder.');
   const name=parts[1]+' '+parts[2]+(parts[3]?' '+Number(parts[3]):'');
   if(Object.values(g.p).some(p=>p.name.toLowerCase()===name.toLowerCase()))return GT_ERR('Name taken; try a different number.',409);
   const key=gtId(),color=GT_COLORS.includes(body.color)?body.color:GT_COLORS[0];
   g.p[key]={name,color,member:crypto.randomUUID(),a:{},r:{}};
   await tx.put('gametime-active',g);return GT_JSON({token:key,...gtPublic(g,now,key)});
  }
  const p=g.p[token];if(!p)return GT_ERR('Join first.',403);
  const t=gtTimeline(g,now);
  if(body.index!==t.index)return GT_ERR('Round closed.',409);
  if(route==='answer'&&req.method==='POST'){
   if(t.phase!=='question')return GT_ERR('Time is up.',409);
   if(p.a[t.index])return GT_ERR('Answer already locked.',409);
   const q=g.q[t.index];
   if(!Number.isInteger(body.choice)||body.choice<0||body.choice>=q.options.length)return GT_ERR('Choose an answer.');
   const points=body.choice===q.correct?Math.round(400+600*Math.max(0,t.endsAt-now)/(q.duration*1000)):0;
   p.a[t.index]={choice:body.choice,points};
   await tx.put('gametime-active',g);return GT_JSON({locked:true});
  }
  if(route==='boost'&&req.method==='POST'){
   if(t.phase!=='race')return GT_ERR('Race closed.',409);
   const r=p.r[t.index]||{taps:0,last:t.startsAt,finish:0};
   const elapsed=Math.max(0,now-r.last),allow=Math.min(8,Math.floor(elapsed/160));
   const requested=Number.isInteger(body.taps)?Math.max(0,Math.min(8,body.taps)):0;
   const count=Math.min(allow,requested,100-r.taps);
   if(count>0){r.taps+=count;r.last=now;if(r.taps>=100&&!r.finish)r.finish=now;p.r[t.index]=r;await tx.put('gametime-active',g);}
   return GT_JSON({progress:r.taps});
  }
  return GT_ERR('Not found.',404);
 });
}
