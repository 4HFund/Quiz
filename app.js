"use strict";
const $ = id => document.getElementById(id);
const ABC = "ABCD";
const names={mixed:"Bible IQ",build:"A Time to Build",family:"Kids vs. Grownups",deep:"The Impossible Round",custom:"Custom Challenge"};
const storageKey="foundery-trivia-custom-v1",settingsKey="foundery-trivia-settings-v1";
const readLocal=(key,fallback)=>{try{return localStorage.getItem(key)||fallback}catch{return fallback}};
const writeLocal=(key,value)=>{try{localStorage.setItem(key,value);return true}catch{return false}};
const text=(id,value)=>{$(id).textContent=value};
const hidden=(id,value)=>{$(id).hidden=value};
const fmt=s=>{s=Math.max(0,Math.ceil(s));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")};
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
function shuffled(a){const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r}
function shuffleChoices(q){const opts=shuffled(q.slice(1,5).map((a,i)=>({a,i})));return [q[0],...opts.map(o=>o.a),opts.findIndex(o=>o.i===q[5]),q[6]]}
function parseCustom(s){return s.split(/\r?\n/).map((line,i)=>({line,i})).filter(x=>x.line.trim()).map(({line,i})=>{const p=line.split("|").map(v=>v.trim());if(p.length!==7||p.some(v=>!v)||! /^[ABCD]$/i.test(p[5]))throw Error("Line "+(i+1)+": use 7 fields separated by |, with correct choice A–D.");if(p[0].length>180||p.slice(1,5).some(v=>v.length>75)||p[6].length>100)throw Error("Line "+(i+1)+": shorten the question, answers or reference.");return [...p.slice(0,5),ABC.indexOf(p[5].toUpperCase()),p[6]]})}
let custom=[];
try{custom=parseCustom(readLocal(storageKey,""))}catch{}
$("customInput").value=readLocal(storageKey,"");
text("customCount",custom.length+" questions");
let settings={};
try{settings=JSON.parse(readLocal(settingsKey,"{}"))}catch{}
if(Object.hasOwn(names,settings.pack))$("pack").value=settings.pack;
if(["180","300","420","600"].includes(settings.duration))$("duration").value=settings.duration;
if(typeof settings.shuffle==="boolean")$("shuffle").checked=settings.shuffle;
if(typeof settings.autofull==="boolean")$("autofull").checked=settings.autofull;
const packRows=()=> $("pack").value==="custom"?custom:BANK[$("pack").value];
function plan(total,poolCount){const intro=15,outro=15,active=total-intro-outro,count=Math.min(poolCount,Math.floor(active/18));if(!count)return {intro,outro,count:0,question:0,reveal:5};const cycle=active/count;return {intro,outro,count,question:cycle-5,reveal:5,cycle,active}}
function updateSetup(){const p=plan(+ $("duration").value,packRows().length);text("launchTime",fmt(+$("duration").value));text("roundInfo",p.count?p.count+" questions · "+Math.round(p.question)+" seconds to answer · 5 seconds to reveal"+(p.question>30?" · Add more questions for a faster pace.":""):"Add at least one custom question to begin.");$("launch").disabled=!p.count;text("customCount",custom.length+" questions");const q=packRows()[0];if(q){text("previewQuestion",q[0]);const children=$("previewAnswers");children.replaceChildren(...q.slice(1,5).map((a,i)=>{const item=el("span");item.append(el("b",null,ABC[i]),document.createTextNode(" "+a));return item}))}document.querySelector(".mini-round").textContent=names[$("pack").value].toUpperCase();document.querySelector(".mini-count").firstChild.textContent=fmt(+$("duration").value);writeLocal(settingsKey,JSON.stringify({pack:$("pack").value,duration:$("duration").value,shuffle:$("shuffle").checked,autofull:$("autofull").checked}));hidden("setupError",true)}
for(const id of ["pack","duration","shuffle","autofull"])$(id).addEventListener("change",updateSetup);
$("saveCustom").onclick=()=>{try{const rows=parseCustom($("customInput").value);if(rows.length<1)throw Error("Add at least one question.");const saved=writeLocal(storageKey,$("customInput").value);custom=rows;$("pack").value="custom";text("customStatus",saved?"Saved "+rows.length+" questions on this browser.":"Loaded for this session; browser storage is unavailable.");updateSetup()}catch(e){text("customStatus",e.message)}};
$("downloadCustom").onclick=()=>{const blob=new Blob([$("customInput").value],{type:"text/plain"}),url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="foundery-trivia-questions.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$("importCustom").onchange=async e=>{try{const file=e.target.files[0];if(!file)return;$("customInput").value=await file.text();$("saveCustom").click()}catch{text("customStatus","Unable to read the selected file.")}e.target.value=""};
let audio=null,audioUrl="";
$("soundtrack").onchange=e=>{const f=e.target.files[0];if(!f)return;clearAudio();audioUrl=URL.createObjectURL(f);audio=new Audio(audioUrl);audio.loop=true;audio.volume=+$("volume").value/100;audio.onerror=()=>{text("soundName","Unable to play this file");};text("soundName",f.name);hidden("removeAudio",false);hidden("volumeRow",false)};
function clearAudio(){if(audio){audio.pause();audio=null}if(audioUrl){URL.revokeObjectURL(audioUrl);audioUrl=""}text("soundName","Choose your audio file");hidden("removeAudio",true);hidden("volumeRow",true)}
$("removeAudio").onclick=()=>{clearAudio();$("soundtrack").value=""};
$("volume").oninput=()=>{if(audio)audio.volume=+$("volume").value/100};
let live=false,run=null,raf=0,controlsTimer=0,lastKey="",paused=false,pauseAt=0,started=0;
const elapsed=()=>Math.max(0,((paused?pauseAt:performance.now())-started)/1000);
function revealControls(){if(!live)return;$("stage").classList.add("controls-shown");$("stage").classList.remove("hide-cursor");clearTimeout(controlsTimer);controlsTimer=setTimeout(()=>{if(paused||document.activeElement?.closest(".controls"))return;$("stage").classList.remove("controls-shown");$("stage").classList.add("hide-cursor")},3000)}
$("stage").addEventListener("pointermove",revealControls);$("stage").addEventListener("pointerdown",revealControls);
function fullscreen(){try{if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});else $("stage").requestFullscreen?.().catch(()=>{})}catch{}}
function start(){const total=+$("duration").value,pool=packRows();if(!pool.length)return;const p=plan(total,pool.length);const rows=($("shuffle").checked?shuffled(pool).map(shuffleChoices):pool).slice(0,p.count);run={...p,total,rows,title:names[$("pack").value]};live=true;paused=false;lastKey="";started=performance.now();hidden("stage",false);hidden("setup",true);hidden("pausedBadge",true);document.body.style.overflow="hidden";$("pause").textContent="Pause";if(audio){audio.currentTime=0;audio.play().catch(()=>{})}if($("autofull").checked)fullscreen();revealControls();cancelAnimationFrame(raf);tick()}
$("launch").onclick=start;
function splash(type){const d=el("div","splash");if(type==="intro"){d.append(el("div","small","Play along from your seat"));const h=el("h1");h.append(document.createTextNode("Bible "),el("em",null,"Challenge."));d.append(h,el("p",null,"How well do you know the Word?"))}else if(type==="outro"){d.append(el("div","small","The Foundery Church"),el("div","final-time","00:15"),el("p",null,"Service is about to begin."))}else{d.append(el("div","small","Welcome to"),el("h1",null,"The Foundery."),el("p",null,"Let's worship together."))}return d}
function buildQuestion(index){const q=run.rows[index],block=el("div","question-block"),row=el("div","round-line");row.append(el("span",null,run.title),el("span","question-index","QUESTION "+(index+1)+" / "+run.count));block.append(row,el("h1","question",q[0]));const options=el("div","answers");for(let i=0;i<4;i++){const a=el("div","answer");a.append(el("span","letter",ABC[i]),el("span",null,q[i+1]));options.append(a)}block.append(options,el("div","scripture"));return block}
function tick(){if(!live)return;const t=Math.min(run.total,elapsed());text("clock",fmt(run.total-t));let key,phaseLeft,phaseTotal,type,index=-1;
if(t>=run.total){type="done";key="done";phaseLeft=0;phaseTotal=1}
else if(t<run.intro){type="intro";key="intro";phaseLeft=run.intro-t;phaseTotal=run.intro}
else if(t>=run.total-run.outro){type="outro";key="outro";phaseLeft=run.total-t;phaseTotal=run.outro}
else {index=Math.min(run.count-1,Math.floor((t-run.intro)/run.cycle));const qtime=t-run.intro-index*run.cycle;type=qtime<run.question?"question":"reveal";key=index+":"+type;phaseLeft=(type==="question"?run.question:run.cycle)-qtime;phaseTotal=type==="question"?run.question:run.reveal}
if(lastKey!==key){if(type==="question"||type==="reveal"){if(lastKey.split(":")[0]!==String(index)||!$("stageContent").querySelector(".question-block"))$("stageContent").replaceChildren(buildQuestion(index));if(type==="reveal"){const q=run.rows[index],answers=$("stageContent").querySelectorAll(".answer");answers.forEach((a,i)=>{a.classList.toggle("correct",i===q[5]);a.classList.toggle("wrong",i!==q[5]);});const ref=$("stageContent").querySelector(".scripture");ref.replaceChildren(el("span",null,"CORRECT ANSWER"),document.createTextNode(" · "+q[6]))}}else $("stageContent").replaceChildren(splash(type));lastKey=key}
if(type==="outro")$("stageContent").querySelector(".final-time").textContent=fmt(phaseLeft);
const labels={intro:["GET READY","15 seconds until the first question."],question:["LOCK IN YOUR ANSWER","Think you know?"],reveal:["ANSWER REVEAL","Check the Scripture reference."],outro:["WORSHIP BEGINS SOON","Find your seat."],done:["WELCOME","We're glad you're here."]};text("stageLabel",labels[type][0]);text("stageHint",type==="intro"?Math.ceil(phaseLeft)+" seconds until the first question.":labels[type][1]);text("stageSeconds",type==="done"?"":Math.ceil(Math.max(0,phaseLeft))+"s");$("progressFill").style.width=Math.max(0,Math.min(100,100*phaseLeft/phaseTotal))+"%";$("progressFill").style.background=type==="reveal"?"var(--green)":"var(--gold)";if(type==="done"){if(audio)audio.pause();$("pause").disabled=true;$("next").disabled=true;paused=false;hidden("pausedBadge",true);return}if(!paused)raf=requestAnimationFrame(tick)}
function togglePause(){if(!live||elapsed()>=run.total)return;if(paused){started+=performance.now()-pauseAt;paused=false;hidden("pausedBadge",true);$("pause").textContent="Pause";if(audio)audio.play().catch(()=>{});cancelAnimationFrame(raf);tick()}else{pauseAt=performance.now();paused=true;cancelAnimationFrame(raf);hidden("pausedBadge",false);$("pause").textContent="Resume";if(audio)audio.pause()}revealControls()}
function nextQuestion(){if(!live)return;const t=elapsed();if(t>=run.total-run.outro)return;let next=t<run.intro?run.intro:Math.min(run.total-run.outro,run.intro+(Math.floor((t-run.intro)/run.cycle)+1)*run.cycle+.001);started=(paused?pauseAt:performance.now())-next*1000;cancelAnimationFrame(raf);tick();revealControls()}
function exitRun(){live=false;cancelAnimationFrame(raf);clearTimeout(controlsTimer);if(audio){audio.pause();audio.currentTime=0}if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});hidden("stage",true);hidden("setup",false);document.body.style.overflow="";$("pause").disabled=false;$("next").disabled=false;$("stage").classList.remove("hide-cursor","controls-shown");$("launch").focus()}
$("pause").onclick=()=>{$("pause").blur();togglePause()};$("next").onclick=()=>{$("next").blur();nextQuestion()};$("full").onclick=()=>{$("full").blur();fullscreen();revealControls()};$("exit").onclick=exitRun;
document.addEventListener("keydown",e=>{if(!live||e.repeat||e.target.matches("button,input,textarea,select"))return;if(e.code==="Space"){e.preventDefault();togglePause()}else if(e.key.toLowerCase()==="n"){e.preventDefault();nextQuestion()}else if(e.key.toLowerCase()==="f"){e.preventDefault();fullscreen();revealControls()}});
updateSetup();
