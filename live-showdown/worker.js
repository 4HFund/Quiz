import {BANK} from "./bank.js";
import {League,leagueDate} from "./league.js";
import {chooseNickname} from "./public/nickname.mjs";
export {League};
const LIMIT=250, TOTAL=600_000, LOBBY=60_000, QUESTION=35_000, REVEAL=10_000, BREAK=30_000;
const additions=["Bold","Bright","Kind","Swift","Calm","Clever","Happy","Lucky","Brave","Mighty","Sunny","Golden","Curious","Dazzling","Playful","Steady"], animals=["Otter","Eagle","Fox","Bear","Tiger","Penguin","Falcon","Dolphin","Koala","Panda","Lion","Owl","Bison","Wolf","Gator","Rabbit"];
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
const error=(message,status=400)=>json({error:message},status);
const rand=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
const pick=a=>a[rand(a.length)];
export function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
export function makeQuestions(bank,used=[]){let usedSet=new Set(used),selected=[],chosen=new Set();
  for(const category of shuffle([...new Set(bank.map(q=>q[0]))])){
    let pool=bank.map((q,id)=>({q,id})).filter(x=>x.q[0]===category&&!usedSet.has(x.id));
    if(!pool.length){const candidates=bank.map((q,id)=>({q,id})).filter(x=>x.q[0]===category);pool=candidates.sort((a,b)=>used.indexOf(a.id)-used.indexOf(b.id)).slice(0,Math.max(1,Math.ceil(candidates.length/3)));}
    let v=pick(pool);selected.push(v);chosen.add(v.id);
  }
  let extras=bank.map((q,id)=>({q,id})).filter(x=>!chosen.has(x.id)&&!usedSet.has(x.id));
  if(!extras.length)extras=bank.map((q,id)=>({q,id})).filter(x=>!chosen.has(x.id)).sort((a,b)=>used.indexOf(a.id)-used.indexOf(b.id)).slice(0,10);
  selected.push(pick(extras));
  return shuffle(selected).map(({q,id})=>{let opts=shuffle(q.slice(2,6));return {id,category:q[0],prompt:q[1],options:opts,correct:opts.indexOf(q[2]),why:q[6]};});
}
export function timeline(start,now){
 if(start===null)return {phase:"waiting",index:-1,endsAt:null,remaining:TOTAL};
 const e=Math.max(0,now-start),remaining=Math.max(0,TOTAL-e);
 if(e<LOBBY)return {phase:"lobby",index:-1,endsAt:start+LOBBY,remaining};
 let t=LOBBY;
 for(let i=0;i<10;i++){
  if(e<t+QUESTION)return {phase:"question",index:i,endsAt:start+t+QUESTION,remaining};
  t+=QUESTION;
  if(e<t+REVEAL)return {phase:"reveal",index:i,endsAt:start+t+REVEAL,remaining};
  t+=REVEAL;
  if([2,6].includes(i)){if(e<t+BREAK)return {phase:"break",index:i,endsAt:start+t+BREAK,remaining};t+=BREAK;}
 }
 if(e<TOTAL)return {phase:"podium",index:9,endsAt:start+TOTAL,remaining};
 return {phase:"finished",index:9,endsAt:start+TOTAL,remaining:0};
}
export function points(msLeft,streak,last){let base=1000+Math.floor(Math.max(0,Math.min(QUESTION,msLeft))/QUESTION*250);return (base+Math.min(3,streak)*50)*(last?2:1);}
export function board(players){return Object.values(players).sort((a,b)=>b.score-a.score||b.correct-a.correct||a.name.localeCompare(b.name)).map(({name,score,correct},i)=>({rank:i+1,name,score,correct}));}
function publicState(game,now,token,archive){const t=timeline(game.start,now),q=game.questions[t.index],p=game.players[token];let ranked=board(game.players);
 if(t.phase==="question"){ranked=board(Object.fromEntries(Object.entries(game.players).map(([key,v])=>[key,{...v,score:v.score-(v.deltas?.[t.index]||0),correct:v.correct-(v.answers[t.index]===q.correct?1:0)}])));} 
 let out={room:game.code,title:game.title,practice:game.practice,phase:t.phase,index:t.index,endsAt:t.endsAt,remaining:t.remaining,serverTime:now,players:Object.keys(game.players).length,leaderboard:ranked.slice(0,10),archive:archive.slice(0,8)};
 if(q&&["question","reveal"].includes(t.phase))out.question={category:q.category,prompt:q.prompt,options:q.options,...(t.phase==="reveal"?{correct:q.correct,why:q.why}:{})};
 if(p)out.me={name:p.name,score:ranked.find(x=>x.name===p.name)?.score??0,correct:ranked.find(x=>x.name===p.name)?.correct??0,streak:t.phase==="question"?null:p.streak,rank:ranked.find(x=>x.name===p.name)?.rank,answer:p.answers[t.index]??null};
 return out;
}
function alias(players){let taken=new Set(Object.values(players).map(p=>p.name));for(let i=0;i<30;i++){let n=pick(additions)+" "+pick(animals)+" "+(rand(90)+10);if(!taken.has(n))return n;}return "Foundery Fan "+(Object.keys(players).length+1);}
function dateKey(){const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const v=Object.fromEntries(parts.map(x=>[x.type,x.value]));return v.year+"-"+v.month+"-"+v.day;}
function code(){return Array.from({length:6},()=> "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[rand(32)]).join("");}
function token(){return crypto.randomUUID()+crypto.randomUUID();}
function authorized(req,env){const supplied=req.headers.get("authorization")||"";return typeof env.HOST_KEY==="string"&&env.HOST_KEY.length>=16&&supplied==="Bearer "+env.HOST_KEY;}
export default {async fetch(req,env){const url=new URL(req.url);if(!url.pathname.startsWith("/api/"))return env.ASSETS.fetch(req);
 if(req.method!=="GET"&&req.method!=="POST")return error("Method not allowed",405);
 if(req.method==="POST"&&req.headers.get("origin")!==url.origin)return error("Origin not allowed",403);
 if(url.pathname.startsWith("/api/host/")&&!authorized(req,env))return error("Host access required",401);
 if(url.pathname.startsWith("/api/league/")){const date=leagueDate(),week=url.pathname==="/api/league/previous"?date.prev:date.week;return env.LEAGUE.get(env.LEAGUE.idFromName("league:"+week)).fetch(req);}
 const id=env.GAME.idFromName("foundery-season-2027");return env.GAME.get(id).fetch(req);
}};
export class Game {
 constructor(ctx,env){this.ctx=ctx;this.env=env;}
 async fetch(req){
  const url=new URL(req.url),route=url.pathname,now=Date.now(),rawAuth=req.headers.get("x-player-token")||"",auth=/^[a-f0-9-]{72}$/.test(rawAuth)?rawAuth:"";
  let body={};
  if(req.method==="POST"){try{if(Number(req.headers.get("content-length")||0)>2048)return error("Request too large",413);const raw=await req.text();if(raw.length>2048)return error("Request too large",413);body=JSON.parse(raw||"{}");if(!body||typeof body!=="object"||Array.isArray(body))return error("Invalid request");}catch{return error("Invalid request");}}
  if(route.startsWith("/api/host/")&&!authorized(req,this.env))return error("Host access required",401);
  return this.ctx.storage.transaction(async tx=>{
    let game=await tx.get("active")||null,archive=await tx.get("archive")||[],used=await tx.get("used")||[];
    if(game&&game.start!==null&&!game.saved&&now>=game.start+TOTAL){game.saved=true;
      if(!game.practice){archive=[{date:game.date,title:game.title,players:Object.keys(game.players).length,leaders:board(game.players).filter(p=>p.correct>0).slice(0,10)},...archive].slice(0,52);await tx.put("archive",archive);await tx.put("used",[...used.filter(id=>!game.questions.some(q=>q.id===id)),...game.questions.map(q=>q.id)].slice(-BANK.length));}
      await tx.put("active",game);
    }
    if(route==="/api/host/create"&&req.method==="POST"){
      if(game&&game.start!==null&&now<game.start+TOTAL)return error("A game is running. Finish or stop that game first.",409);
      let practice=body.practice===true;
      if(!practice&&archive.some(a=>a.date===dateKey()))return error("Today's official game already finished. Use rehearsal mode.",409);
      game={code:code(),title:practice?"Rehearsal":"Foundery Sunday Showdown",date:dateKey(),practice,start:null,questions:makeQuestions(BANK,used),players:{},saved:false};
      await tx.put("active",game);return json(publicState(game,now,"",archive));
    }
    if(route==="/api/archive"&&req.method==="GET")return json({archive});
    if(!game)return error("No room is open yet",404);
    if(route==="/api/host/start"&&req.method==="POST"){if(game.start!==null)return error("Already started",409);game.start=now+3000;await tx.put("active",game);return json(publicState(game,now,"",archive));}
    if(route==="/api/host/stop"&&req.method==="POST"){await tx.delete("active");return json({ok:true});}
    if(route==="/api/host/state"&&req.method==="GET")return json(publicState(game,now,"",archive));
    if(route==="/api/state"&&req.method==="GET"){if(url.searchParams.get("room")!==game.code)return error("Room code doesn't match",404);return json(publicState(game,now,auth,archive));}
    if(route==="/api/join"&&req.method==="POST"){
      if(body.room!==game.code)return error("Room code doesn't match",404);
      if(game.players[auth])return json({token:auth,...publicState(game,now,auth,archive)});
      if(["podium","finished"].includes(timeline(game.start,now).phase))return error("This round is over. See you next time!",409);
      if(Object.keys(game.players).length>=LIMIT)return error("This room is full. Play along on the big screen!",429);
      const picked=chooseNickname(body.nickname,game.players,alias);if(picked.error)return error(picked.error,picked.status);
      const key=token();game.players[key]={name:picked.name,score:0,correct:0,streak:0,answers:Array(10).fill(null),deltas:Array(10).fill(0)};
      await tx.put("active",game);return json({token:key,...publicState(game,now,key,archive)});
    }
    if(route==="/api/answer"&&req.method==="POST"){
      if(body.room!==game.code||!game.players[auth])return error("Join the room first",403);
      const t=timeline(game.start,now),p=game.players[auth];
      if(t.phase!=="question"||body.index!==t.index)return error("That question is closed",409);
      if(!Number.isInteger(body.choice)||body.choice<0||body.choice>3)return error("Choose an answer");
      if(p.answers[t.index]!==null)return error("Answer already locked",409);
      if(t.index>0&&p.answers[t.index-1]===null)p.streak=0;
      p.answers[t.index]=body.choice;
      if(body.choice===game.questions[t.index].correct){p.deltas[t.index]=points(t.endsAt-now,p.streak,t.index===9);p.score+=p.deltas[t.index];p.correct++;p.streak++;}else p.streak=0;
      await tx.put("active",game);return json({locked:true});
    }
    return error("Not found",404);
  });
 }
}
