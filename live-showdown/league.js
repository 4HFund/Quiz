import {LEAGUE_BANK} from "./league-bank.js";
import {chooseNickname} from "./public/nickname.mjs";
const DAY=86400000, EPOCH=Date.UTC(2027,0,4), LIMIT=400;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
const err=(message,status=400)=>json({error:message},status);
const mod=(n,m)=>((n%m)+m)%m;
const cats=[...new Set(LEAGUE_BANK.map(q=>q[0]))];
const adjectives=["Brave","Bright","Bold","Clever","Kind","Swift","Sunny","Curious","Happy","Steady","Golden","Mighty","Playful","Radiant","Cheerful","Fearless"];
const creatures=["Otter","Eagle","Fox","Bear","Tiger","Penguin","Falcon","Dolphin","Koala","Panda","Lion","Owl","Bison","Wolf","Gator","Rabbit"];
const random=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
function shuffled(a,rand=random){a=[...a];for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a;}
function seeded(seed){let x=2166136261;for(let c of seed)x=Math.imul(x^c.charCodeAt(0),16777619);return n=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%n;};}
export function leagueDate(now=new Date()){
 const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const p=Object.fromEntries(parts.map(v=>[v.type,v.value])),current=Date.UTC(+p.year,+p.month-1,+p.day),day=(new Date(current).getUTCDay()+6)%7,weekUTC=current-day*DAY;
 return {date:new Date(current).toISOString().slice(0,10),week:new Date(weekUTC).toISOString().slice(0,10),prev:new Date(weekUTC-7*DAY).toISOString().slice(0,10),weekUTC,index:Math.round((weekUTC-EPOCH)/(7*DAY)),day};
}
function categoryIndices(day){return Array.from({length:5},(_,i)=>(day+i)%7);}
export function dailySet(info){
 const picks=categoryIndices(info.day).map(ci=>{const pool=LEAGUE_BANK.map((q,id)=>({q,id})).filter(x=>x.q[0]===cats[ci]);let prior=0;for(let d=0;d<info.day;d++)if(categoryIndices(d).includes(ci))prior++;
  return pool[mod(info.index*5+prior,pool.length)].id;
 });
 const rand=seeded(info.date);return shuffled(picks,rand).map(id=>makeQuestion(id,rand));
}
function makeQuestion(id,rand=random){let q=LEAGUE_BANK[id],options=shuffled(q.slice(2,6),rand);return {id,category:q[0],prompt:q[1],options,correct:options.indexOf(q[2]),why:q[6]};}
function duelSet(){let picked=shuffled(cats).slice(0,5).map(cat=>{let ids=LEAGUE_BANK.map((q,id)=>({q,id})).filter(x=>x.q[0]===cat);return ids[random(ids.length)].id;});return shuffled(picked).map(id=>makeQuestion(id));}
const publicQ=(set,index)=>{let v=set[index];return v?{category:v.category,prompt:v.prompt,options:v.options}:null;};
const score=(set,answers)=>answers.reduce((sum,a,i)=>sum+(a===set[i].correct?100:0),0);
function nickname(standings){let names=new Set(Object.values(standings).map(p=>p.name));for(let i=0;i<30;i++){let n=adjectives[random(adjectives.length)]+" "+creatures[random(creatures.length)]+" "+(random(90)+10);if(!names.has(n))return n;}return "Foundery Fan "+(Object.keys(standings).length+1);}
function token(){return crypto.randomUUID()+crypto.randomUUID();}
function publicId(){return crypto.randomUUID().replace(/-/g,"").slice(0,12);}
function duelCode(){return Array.from({length:10},()=> "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[random(32)]).join("");}
export function weeklyBoard(standings){let rows=Object.entries(standings).map(([id,p])=>({id,name:p.name,score:Object.values(p.scores).reduce((a,b)=>a+b,0),played:Object.keys(p.scores).length})).filter(p=>p.played>0).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));let rank=0,last=-1;return rows.map((p,i)=>{if(p.score!==last){rank=i+1;last=p.score;}return {...p,rank};});}
function dailyView(info,p,standings){const set=dailySet(info),answers=p?.daily?.[info.date]||[],board=weeklyBoard(standings);
 return {date:info.date,week:info.week,day:info.day,questionCount:5,joined:!!p,me:p?{publicId:p.id,name:p.name,canCustomize:!p.customized,rank:board.find(r=>r.id===p.id)?.rank||null,total:board.find(r=>r.id===p.id)?.score||0,played:board.find(r=>r.id===p.id)?.played||0,dailyScores:standings[p.id]?.scores||{},duels:p.duels||[]}:null,board:board.slice(0,30),today:{started:!!p&&Object.hasOwn(p.daily,info.date),index:answers.length,finished:answers.length===5,score:score(set,answers),question:answers.length<5&&p&&Object.hasOwn(p.daily,info.date)?publicQ(set,answers.length):null}};
}
function duelView(d,p){let mine=p&&d.members[p.id],members=Object.values(d.members).map(x=>({name:x.name,id:x.id,finished:x.answers.length===5,score:x.answers.length===5?score(d.questions,x.answers):null,answered:x.answers.length}));return {code:d.code,owner:d.owner,joined:!!mine,members,questionCount:5,me:mine?{id:p.id,index:mine.answers.length,finished:mine.answers.length===5,score:score(d.questions,mine.answers),question:publicQ(d.questions,mine.answers.length)}:null};}
export class League{
 constructor(ctx){this.ctx=ctx;}
 async alarm(){await this.ctx.storage.deleteAll();}
 async fetch(req){const url=new URL(req.url),route=url.pathname,info=leagueDate(),auth=req.headers.get("x-league-token")||"";
  const valid=/^[a-f0-9-]{72}$/.test(auth)?auth:"";
  let body={};if(req.method==="POST"){try{let raw=await req.text();if(raw.length>2048)return err("Request too large",413);body=JSON.parse(raw||"{}");if(!body||typeof body!=="object"||Array.isArray(body))return err("Invalid request");}catch{return err("Invalid request");}}
  const response=await this.ctx.storage.transaction(async tx=>{
   let standings=await tx.get("standings")||{},p=valid?await tx.get("p:"+valid):null;
   if(route==="/api/league/previous"&&req.method==="GET")return json({week:info.prev,board:weeklyBoard(standings).slice(0,30)});
   if(route==="/api/league/state"&&req.method==="GET")return json(dailyView(info,p,standings));
   if(route==="/api/league/join"&&req.method==="POST"){
     if(!p){if(Object.keys(standings).length>=LIMIT)return err("This week's league is full",429);
       let picked=chooseNickname(body.nickname,standings,nickname);if(picked.error)return err(picked.error,picked.status);
       let id=publicId();while(standings[id])id=publicId();let name=picked.name,key=token();p={id,name,daily:{},duels:[],createdDuels:0,customized:!!body.nickname};standings[id]={name,scores:{}};await tx.put("p:"+key,p);await tx.put("standings",standings);return json({token:key,...dailyView(info,p,standings)});}
     return json({token:valid,...dailyView(info,p,standings)});
   }
   if(!p)return err("Create your anonymous nickname for this week first",401);
   if(route==="/api/league/nickname"&&req.method==="POST"){
     if(p.customized)return err("You already chose your nickname for this week",409);
     if(!body.nickname)return err("Choose a nickname first");
     let picked=chooseNickname(body.nickname,standings,nickname,p.id);if(picked.error)return err(picked.error,picked.status);
     p.name=picked.name;p.customized=true;standings[p.id].name=p.name;
     for(let code of p.duels){let d=await tx.get("d:"+code);if(d?.members[p.id]){d.members[p.id].name=p.name;await tx.put("d:"+code,d);}}
     await tx.put("p:"+valid,p);await tx.put("standings",standings);return json(dailyView(info,p,standings));
   }
   if(route==="/api/league/start"&&req.method==="POST"){if(!Object.hasOwn(p.daily,info.date)){p.daily[info.date]=[];await tx.put("p:"+valid,p);}return json(dailyView(info,p,standings));}
   if(route==="/api/league/answer"&&req.method==="POST"){
     if(body.date!==info.date)return err("A new day's challenge is available. Refresh to start.",409);
     let answers=p.daily[info.date],set=dailySet(info);
     if(!answers)return err("Start today's round first",409);
     if(answers.length>=5||body.index!==answers.length)return err("That question has already been answered. Refresh to continue.",409);
     if(!Number.isInteger(body.choice)||body.choice<0||body.choice>3)return err("Choose an answer");
     let q=set[answers.length],correct=body.choice===q.correct;answers.push(body.choice);await tx.put("p:"+valid,p);
     if(answers.length===5){standings[p.id].scores[info.date]=score(set,answers);await tx.put("standings",standings);}
     return json({...dailyView(info,p,standings),last:{correct,answer:q.options[q.correct],why:q.why,points:correct?100:0}});
   }
   if(route==="/api/league/duel/create"&&req.method==="POST"){
     if(p.createdDuels>=12)return err("You've created 12 friend challenges this week. You can still play challenges from friends.",429);
     let code=duelCode();while(await tx.get("d:"+code))code=duelCode();
     let d={code,owner:p.id,questions:duelSet(),members:{[p.id]:{id:p.id,name:p.name,answers:[]}}};
     p.createdDuels++;p.duels.unshift(code);await tx.put("p:"+valid,p);await tx.put("d:"+code,d);return json({duel:duelView(d,p),...dailyView(info,p,standings)});
   }
   const code=req.method==="GET"?url.searchParams.get("code"):body.code;
   if(!/^[A-Z2-9]{10}$/.test(code||""))return err("Invalid challenge code",400);
   let d=await tx.get("d:"+code);if(!d)return err("This challenge is not available this week. Ask your friend for a new link.",404);
   if(route==="/api/league/duel/state"&&req.method==="GET")return json({duel:duelView(d,p)});
   if(route==="/api/league/duel/join"&&req.method==="POST"){
      if(!d.members[p.id]){if(Object.keys(d.members).length>=2)return err("This challenge already has two players. Create a new one to play again.",409);if(p.duels.length>=30)return err("You've reached the weekly friendly match limit.",429);d.members[p.id]={id:p.id,name:p.name,answers:[]};p.duels.unshift(code);await tx.put("p:"+valid,p);await tx.put("d:"+code,d);}return json({duel:duelView(d,p),...dailyView(info,p,standings)});
   }
   if(route==="/api/league/duel/answer"&&req.method==="POST"){
     let mine=d.members[p.id];if(!mine)return err("Join this challenge first",403);
     if(mine.answers.length>=5||body.index!==mine.answers.length)return err("That question has already been answered. Refresh to continue.",409);
     if(!Number.isInteger(body.choice)||body.choice<0||body.choice>3)return err("Choose an answer");
     let q=d.questions[mine.answers.length],correct=body.choice===q.correct;mine.answers.push(body.choice);await tx.put("d:"+code,d);
     return json({duel:duelView(d,p),last:{correct,answer:q.options[q.correct],why:q.why,points:correct?100:0}});
   }
   return err("Not found",404);
  });
  if(route==="/api/league/join"&&response.ok&&await this.ctx.storage.getAlarm()===null)await this.ctx.storage.setAlarm(info.weekUTC+56*DAY);
  return response;
 }
}