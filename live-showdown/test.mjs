import test from "node:test";
import assert from "node:assert/strict";
import {BANK} from "./bank.js";
import {timeline,makeQuestions,points,board} from "./worker.js";
test("exact ten-minute show timing",()=>{let counts={};for(let i=0;i<600;i++){let t=timeline(0,i*1000);counts[t.phase]=(counts[t.phase]||0)+1;assert.equal(t.remaining,600000-i*1000);}assert.deepEqual(counts,{lobby:60,question:350,reveal:100,break:60,podium:30});assert.equal(timeline(0,600000).phase,"finished");assert.equal(timeline(null,0).phase,"waiting");});
test("balanced unique questions and valid shuffled answers",()=>{for(let i=0;i<50;i++){let q=makeQuestions(BANK,[]);assert.equal(q.length,10);assert.equal(new Set(q.map(x=>x.id)).size,10);assert.equal(new Set(q.map(x=>x.category)).size,9);for(let x of q)assert.equal(x.options[x.correct],BANK[x.id][2]);}});
test("unused questions preferred",()=>{let first=makeQuestions(BANK,[]);let next=makeQuestions(BANK,first.map(q=>q.id));assert.equal(next.some(q=>first.some(f=>f.id===q.id)),false);});
test("points, bounded speed bonus, streak, final",()=>{assert.equal(points(0,0,false),1000);assert.equal(points(35000,0,false),1250);assert.equal(points(0,3,true),2300);assert.equal(points(0,20,true),2300);});
test("board privacy and ranking",()=>{let b=board({SECRET_A:{name:"Fox",score:1000,correct:1,answers:[]},SECRET_B:{name:"Otter",score:2000,correct:2,answers:[]}});assert.deepEqual(b,[{rank:1,name:"Otter",score:2000,correct:2},{rank:2,name:"Fox",score:1000,correct:1}]);});
