import test from "node:test";
import assert from "node:assert/strict";
import {BANK} from "./bank.js";
import {timeline,makeQuestions,points,board} from "./worker.js";
test("exact ten-minute show timing",()=>{let counts={};for(let i=0;i<600;i++){let t=timeline(0,i*1000);counts[t.phase]=(counts[t.phase]||0)+1;assert.equal(t.remaining,600000-i*1000);}assert.deepEqual(counts,{lobby:60,question:350,reveal:100,break:60,podium:30});assert.equal(timeline(0,600000).phase,"finished");assert.equal(timeline(null,0).phase,"waiting");});
test("balanced unique questions and valid shuffled answers",()=>{for(let i=0;i<50;i++){let q=makeQuestions(BANK,[]);assert.equal(q.length,10);assert.equal(new Set(q.map(x=>x.id)).size,10);assert.equal(new Set(q.map(x=>x.category)).size,9);for(let x of q)assert.equal(x.options[x.correct],BANK[x.id][2]);}});
test("unused questions preferred",()=>{let first=makeQuestions(BANK,[]);let next=makeQuestions(BANK,first.map(q=>q.id));assert.equal(next.some(q=>first.some(f=>f.id===q.id)),false);});
test("points, bounded speed bonus, streak, final",()=>{assert.equal(points(0,0,false),1000);assert.equal(points(35000,0,false),1250);assert.equal(points(0,3,true),2300);assert.equal(points(0,20,true),2300);});
test("board privacy and ranking",()=>{let b=board({SECRET_A:{name:"Fox",score:1000,correct:1,answers:[]},SECRET_B:{name:"Otter",score:2000,correct:2,answers:[]}});assert.deepEqual(b,[{rank:1,name:"Otter",score:2000,correct:2},{rank:2,name:"Fox",score:1000,correct:1}]);});

import handler,{Game} from "./worker.js";
test("mock durable storage, room lifecycle, score privacy and archive",async()=>{
 const data=new Map(),storage={transaction:async fn=>fn({get:async k=>structuredClone(data.get(k)),put:async(k,v)=>{data.set(k,structuredClone(v));},delete:async k=>data.delete(k)})};
 const env={HOST_KEY:"this-is-a-test-key-long-enough"};
 const game=new Game({storage},env);
 const call=async(path,body,headers={})=>{let req=new Request("https://test.example/api/"+path,{method:body===undefined?"GET":"POST",headers:{"content-type":"application/json",origin:"https://test.example",...headers},body:body===undefined?undefined:JSON.stringify(body)});let r=await game.fetch(req);return {status:r.status,data:await r.json()}};
 const host={authorization:"Bearer "+env.HOST_KEY};
 assert.equal((await call("host/create",{},{})).status,401);
 let create=await call("host/create",{practice:false},host);assert.equal(create.status,200);
 const room=create.data.room;
 assert.equal((await call("join",{room:"XXXXXX"})).status,404);
 assert.equal((await call("join",{room,nickname:"bad<script>"})).status,400);
 let joined=await call("join",{room,nickname:"Turbo Rocket 7"});assert.equal(joined.status,200);assert.equal(joined.data.me.name,"Turbo Rocket 7");assert.equal((await call("join",{room,nickname:"Turbo Rocket 7"})).status,409);let player={"x-player-token":joined.data.token};
 let joined2=await call("join",{room},player);assert.equal(joined2.data.token,joined.data.token);assert.equal(joined2.data.players,1);
 assert.equal((await call("answer",{room,index:0,choice:1},player)).status,409);
 assert.equal((await call("host/start",{},host)).status,200);
 let active=data.get("active");active.start=Date.now()-61000;data.set("active",active);
 let ready=await call("state?room="+room,undefined,player);assert.equal(ready.data.phase,"question");assert.equal(ready.data.question.correct,undefined);
 assert.equal((await call("answer",{room,index:0,choice:active.questions[0].correct},player)).status,200);
 assert.equal((await call("answer",{room,index:0,choice:active.questions[0].correct},player)).status,409);
 let locked=await call("state?room="+room,undefined,player);assert.equal(locked.data.me.score,0);assert.equal(locked.data.leaderboard[0].score,0);
 active=data.get("active");active.start=Date.now()-96000;data.set("active",active);
 let revealed=await call("state?room="+room,undefined,player);assert.equal(revealed.data.phase,"reveal");assert.equal(revealed.data.question.correct,active.questions[0].correct);assert(revealed.data.me.score>0);
 active=data.get("active");active.start=Date.now()-601000;data.set("active",active);
 let finish=await call("state?room="+room,undefined,player);assert.equal(finish.data.phase,"finished");assert.equal(finish.data.archive.length,1);assert.equal(finish.data.archive[0].leaders[0].name,joined.data.me.name);
 let newer=await call("host/create",{practice:true},host);assert.equal(newer.status,200);assert.equal(newer.data.archive.length,1);
 active=data.get("active");active.start=Date.now()-601000;data.set("active",active);
 let archive=await call("archive",undefined);assert.equal(archive.data.archive.length,1);
});
test("worker rejects cross-origin posts and unauthenticated host",async()=>{
 const env={HOST_KEY:"this-is-a-test-key-long-enough",GAME:{idFromName:()=>0,get:()=>({fetch:()=>new Response("ok")})}};
 const bad=new Request("https://test.example/api/join",{method:"POST",headers:{origin:"https://wrong.example"}});
 assert.equal((await handler.fetch(bad,env)).status,403);
 const noAuth=new Request("https://test.example/api/host/create",{method:"POST",headers:{origin:"https://test.example"}});
 assert.equal((await handler.fetch(noAuth,env)).status,401);
});

import {roomQr} from "./public/qr-join.mjs";
test("room QR contains the correct join URL and generates a valid data image",()=>{const q=roomQr("https://example.test","ABC234");assert.equal(q.url,"https://example.test/?room=ABC234");assert.match(q.image,/^data:image\/gif;base64,/);assert.throws(()=>roomQr("https://example.test","invalid"));});

test("16-character minimum host key accepted, shorter and incorrect rejected",async()=>{const make=key=>({HOST_KEY:key,GAME:{idFromName:()=>0,get:()=>({fetch:()=>new Response("ok")})}});for(const [key,supplied,expected] of [["1234567890123456","1234567890123456",200],["123456789012345","123456789012345",401],["1234567890123456","wrong",401]]){let req=new Request("https://test.example/api/host/state",{headers:{authorization:"Bearer "+supplied}});assert.equal((await handler.fetch(req,make(key))).status,expected);}});
