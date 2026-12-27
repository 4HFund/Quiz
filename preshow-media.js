"use strict";
const $=id=>document.getElementById(id),ABC="ABCD",PACKS={mixed:"Bible IQ",build:"A Time to Build",family:"Kids vs. Grownups",deep:"The Impossible Round",custom:"Custom Challenge"};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const text=(id,value)=>{$(id).textContent=value};
const hide=(id,value)=>{$(id).hidden=value};
const format=s=>{s=Math.ceil(Math.max(0,s));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")};
const ANN_KEY="foundery-preshow-announcements-v1",OPTIONS_KEY="foundery-preshow-options-v1";
const safeImage=value=>{if(!value)return "";try{const u=new URL(value);return u.protocol==="https:"?u.href:""}catch{return ""}};
const safePhoto=value=>typeof value==="string"&&value.length<=3500000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)?value:"";
const LAYOUTS={split:"Photo + message",poster:"Full-screen graphic",backdrop:"Photo behind message"};
const photoSource=a=>safePhoto(a.photo)||safeImage(a.image);
function validateAnnouncements(raw){
 if(!Array.isArray(raw))throw Error("Import must contain a list of announcements.");
 if(raw.length>30)throw Error("Maximum 30 message slides.");
 return raw.map((a,i)=>{
   if(!a||typeof a.title!=="string"||!a.title.trim())throw Error("Message "+(i+1)+" needs a title.");
   const title=a.title.trim(),detail=String(a.detail??"").trim(),when=String(a.when??"").trim(),image=String(a.image??"").trim(),photo=String(a.photo??""),layout=Object.hasOwn(LAYOUTS,a.layout)?a.layout:"split";
   if(title.length>100||detail.length>240||when.length>90)throw Error("Message "+(i+1)+" is too long for the screen.");
   if(image&&!safeImage(image))throw Error("Message "+(i+1)+" image must be an HTTPS URL.");
   if(photo&&!safePhoto(photo))throw Error("Message "+(i+1)+" has an unsupported or oversized image.");
   if(layout==="poster"&&!photo&&!image)throw Error("Message "+(i+1)+" requires a photo for the full-screen graphic layout.");
   return {title,detail,when,image:safeImage(image),photo:safePhoto(photo),layout,photoName:String(a.photoName??"").slice(0,160)};
 })
}
function openMediaDB(){return new Promise((resolve,reject)=>{
 if(typeof indexedDB==="undefined"){reject(Error("Local photo storage is unavailable."));return}
 const req=indexedDB.open("FounderyBeforeWorship",1);
 req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("show"))req.result.createObjectStore("show")};
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Close other pre-show tabs and try again."));
})}
async function loadMedia(){const db=await openMediaDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction("show","readonly"),r=tx.objectStore("show").get(ANN_KEY);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}finally{db.close()}}
async function writeMedia(rows){const db=await openMediaDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction("show","readwrite");tx.objectStore("show").put(rows,ANN_KEY);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error("Photo storage interrupted."))})}finally{db.close()}}
let announcements,loadingMedia=true,mediaBusy=false,saveRevision=0;
try{announcements=validateAnnouncements(read(ANN_KEY,SHOW_CONTENT.announcements))}catch{announcements=validateAnnouncements(SHOW_CONTENT.announcements)}
async function hydrateMedia(){
 try{const stored=await loadMedia();if(stored!==undefined)announcements=validateAnnouncements(stored)}catch{}
 finally{loadingMedia=false;renderAnnouncements();updateSetup()}
}
async function persistMedia(rows,revision){
 try{await writeMedia(rows);save(ANN_KEY,rows.map(a=>({...a,photo:"",layout:a.layout==="poster"&&!a.image?"split":a.layout})));if(revision===saveRevision)text("annStatus","Saved with photos on this browser.")}
 catch{const stored=save(ANN_KEY,rows);if(revision===saveRevision)text("annStatus",stored?"Saved on this browser.":"Photo storage unavailable. Export your show graphics before leaving this page.")}
}
async function encodePhoto(file){
 if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type))throw Error("Choose a JPG, PNG or WebP image.");
 if(file.size>25*1024*1024)throw Error("Please choose an image under 25 MB.");
 const url=URL.createObjectURL(file);
 try{
  const image=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error("This image could not be opened."));im.src=url});
  if(!image.naturalWidth||!image.naturalHeight)throw Error("Empty image.");
  if(file.size<=2500000&&Math.max(image.naturalWidth,image.naturalHeight)<=2560){const original=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(file)});if(safePhoto(original))return original;}
  const scale=Math.min(1,2560/Math.max(image.naturalWidth,image.naturalHeight));const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx=canvas.getContext("2d");ctx.drawImage(image,0,0,canvas.width,canvas.height);
  let data=canvas.toDataURL("image/webp",.89);
  if(data.length>3500000)data=canvas.toDataURL("image/jpeg",.78);
  if(!safePhoto(data))throw Error("Image is too large to store. Try a smaller picture.");
  return data;
 }finally{URL.revokeObjectURL(url)}
}
let options=read(OPTIONS_KEY,{});
if(Object.hasOwn(PACKS,options.pack))$("questionPack").value=options.pack;
if(typeof options.randomize==="boolean")$("randomize").checked=options.randomize;
if(typeof options.fullscreen==="boolean")$("showFullscreen").checked=options.fullscreen;
function customQuestions(){let raw="";try{raw=localStorage.getItem("foundery-trivia-custom-v1")||""}catch{}return raw.split(/\r?\n/).map(line=>line.split("|").map(s=>s.trim())).filter(parts=>parts.length===7&&parts.every(Boolean)&&/^[A-D]$/i.test(parts[5])&&parts[0].length<=180&&parts.slice(1,5).every(a=>a.length<=75)&&parts[6].length<=100).map(p=>[...p.slice(0,5),ABC.indexOf(p[5].toUpperCase()),p[6]])}
function questions(){return $("questionPack").value==="custom"?customQuestions():BANK[$("questionPack").value]}
function updateSetup(){const n=questions().length;text("packStatus",n<10?"Add at least 10 custom questions in Trivia-only mode.":n+" available questions · 10 used per show.");$("startShow").disabled=n<10||loadingMedia||mediaBusy;save(OPTIONS_KEY,{pack:$("questionPack").value,randomize:$("randomize").checked,fullscreen:$("showFullscreen").checked})}
for(const id of ["questionPack","randomize","showFullscreen"])$(id).onchange=updateSetup;
function thumbnail(a){const src=photoSource(a);if(!src)return el("div","ann-thumb ann-thumb-empty","＋");const img=el("img","ann-thumb");img.src=src;img.alt="";img.referrerPolicy="no-referrer";return img}
function renderAnnouncements(openIndex=-1){
 const list=$("announcementList");list.replaceChildren();
 if(loadingMedia){list.append(el("p","muted","Loading your saved graphics…"));return}
 if(!announcements.length){list.append(el("p","muted","No messages yet. The five announcement slots will become connection prompts."));return}
 announcements.forEach((a,i)=>{
   const card=el("details","announcement-card"),summary=el("summary"),summaryCopy=el("div","ann-summary-copy"),summaryTitle=el("strong",null,a.title||"Untitled message"),summaryMeta=el("small",null,LAYOUTS[a.layout]||LAYOUTS.split);
   summaryCopy.append(summaryTitle,summaryMeta);summary.append(thumbnail(a),summaryCopy);card.append(summary);card.open=i===openIndex;
   const body=el("div","ann-editor-body"),preview=el("div"),src=photoSource(a);
   if(src){const img=el("img","ann-photo-large");img.src=src;img.alt="Message photo preview";img.referrerPolicy="no-referrer";img.onerror=()=>{preview.replaceChildren(el("p","ann-help","Photo preview unavailable. Replace the image or check the URL."))};preview.append(img)}
   if(src)body.append(preview);
   const chooser=el("button","ann-upload-choice"),file=el("input");file.type="file";file.accept="image/png,image/jpeg,image/webp";file.hidden=true;file.id="ann-photo-"+i;chooser.type="button";chooser.onclick=()=>file.click();chooser.append(document.createTextNode(src?"Replace photo":"Upload a photo"),el("span",null,"JPG, PNG or WebP"));body.append(chooser,file);
   file.onchange=async()=>{const f=file.files[0];if(!f||mediaBusy)return;mediaBusy=true;updateSetup();try{text("annStatus","Preparing photo…");const data=await encodePhoto(f);a.photo=data;a.photoName=f.name;a.image="";if(!a.title.trim())a.title=f.name.replace(/\.[^.]+$/,"").slice(0,100)||"Message graphic";renderAnnouncements(i);saveAnnouncements(true)}catch(e){text("annStatus",e.message)}finally{mediaBusy=false;updateSetup();file.value=""}};
   const fields=el("div","ann-fields");
   const layoutLabel=el("label",null,"Display layout"),layoutSelect=el("select");layoutSelect.id="ann-layout-"+i;layoutLabel.htmlFor=layoutSelect.id;
   for(const [key,label] of Object.entries(LAYOUTS)){const opt=el("option",null,label);opt.value=key;layoutSelect.append(opt)}layoutSelect.value=a.layout||"split";
   layoutSelect.onchange=()=>{a.layout=layoutSelect.value;summaryMeta.textContent=LAYOUTS[a.layout];text("annStatus","Unsaved edits");};
   const layoutGroup=el("div");layoutGroup.append(layoutLabel,layoutSelect,el("p","ann-help","Full-screen graphic displays the uploaded design without cropping or extra message text."));
   fields.append(layoutGroup);
   for(const [key,label,max] of [["title","Message title",100],["detail","Message / details",240],["when","Date, time or call to action",90],["image","Optional external photo URL",1000]]){
     const group=el("div"),l=el("label",null,label),input=el(key==="detail"?"textarea":"input");input.id="ann-"+i+"-"+key;l.htmlFor=input.id;input.maxLength=max;input.value=a[key]||"";if(key==="image"){input.type="url";input.placeholder="https://… (or upload a file above)"}if(key==="title")input.placeholder="Announcement title";
     input.oninput=()=>{a[key]=input.value;if(key==="title")summaryTitle.textContent=a.title||"Untitled message";if(key==="image"&&input.value.trim()){a.photo="";a.photoName=""}text("annStatus","Unsaved edits")};group.append(l,input);fields.append(group);
   }
   body.append(fields);
   const actions=el("div","ann-actions");
   if(src){const clear=el("button","small-btn remove-photo","Remove photo");clear.type="button";clear.onclick=()=>{a.photo="";a.image="";a.photoName="";if(a.layout==="poster")a.layout="split";renderAnnouncements(i);saveAnnouncements(true)};actions.append(clear)}
   const remove=el("button","small-btn ann-delete","Delete message");remove.type="button";remove.onclick=()=>{announcements.splice(i,1);renderAnnouncements();saveAnnouncements(true)};actions.append(remove);
   body.append(actions);card.append(body);list.append(card)
 })
}
function saveAnnouncements(silent=false){
 if(loadingMedia)return false;
 try{const rows=validateAnnouncements(announcements);const rev=++saveRevision;text("annStatus","Saving show graphics…");void persistMedia(rows,rev);return true}catch(e){text("annStatus",e.message);if(!silent)$("annStatus").scrollIntoView({block:"nearest"});return false}
}
$("saveAnnouncements").onclick=()=>{if(saveAnnouncements())renderAnnouncements()};
$("addAnnouncement").onclick=()=>{if(loadingMedia)return;if(announcements.length>=30){text("annStatus","Maximum 30 messages.");return}announcements.push({title:"",detail:"",when:"",image:"",photo:"",photoName:"",layout:"split"});renderAnnouncements(announcements.length-1);$("ann-"+(announcements.length-1)+"-title")?.focus()};
$("bulkChoose").onclick=()=>{$("bulkGraphics").click()};
$("bulkGraphics").onchange=async e=>{if(loadingMedia||mediaBusy)return;const files=Array.from(e.target.files||[]);if(!files.length)return;if(announcements.length+files.length>30){text("annStatus","Maximum 30 messages. Remove some first.");e.target.value="";return}mediaBusy=true;updateSetup();let added=0;const errors=[];for(const f of files){try{text("annStatus","Preparing graphic "+(added+errors.length+1)+" of "+files.length+"…");const photo=await encodePhoto(f);announcements.push({title:f.name.replace(/\.[^.]+$/,"").slice(0,100)||"Uploaded graphic",detail:"",when:"",image:"",photo,photoName:f.name,layout:"poster"});added++}catch(err){errors.push(f.name+": "+err.message)}}e.target.value="";mediaBusy=false;updateSetup();renderAnnouncements();if(added)saveAnnouncements(true);if(errors.length)text("annStatus",added+" uploaded. "+errors.join(" · "))};
$("exportAnnouncements").onclick=()=>{if(!saveAnnouncements())return;let rows;try{rows=validateAnnouncements(announcements)}catch{return}const url=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:"application/json"}));const a=el("a");a.href=url;a.download="foundery-show-graphics.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$("importAnnouncements").onchange=async e=>{try{const f=e.target.files[0];if(!f||loadingMedia)return;if(f.size>100*1024*1024)throw Error("Import exceeds 100 MB.");announcements=validateAnnouncements(JSON.parse(await f.text()));renderAnnouncements();saveAnnouncements()}catch(e){text("annStatus","Unable to import: "+e.message)}finally{e.target.value=""}};
renderAnnouncements();updateSetup();void hydrateMedia();
let music=null,musicURL="";
function clearMusic(){if(music){music.pause();music=null}if(musicURL){URL.revokeObjectURL(musicURL);musicURL=""}text("musicName","Choose an audio file");hide("clearMusic",true);hide("musicVolumeRow",true);$("musicFile").value=""}
$("musicFile").onchange=e=>{const f=e.target.files[0];if(!f)return;if(music)music.pause();if(musicURL)URL.revokeObjectURL(musicURL);musicURL=URL.createObjectURL(f);music=new Audio(musicURL);music.loop=true;music.volume=+$("musicVolume").value/100;music.onerror=()=>text("musicName","Unable to play this file");text("musicName",f.name);hide("clearMusic",false);hide("musicVolumeRow",false)};
$("clearMusic").onclick=clearMusic;$("musicVolume").oninput=()=>{if(music)music.volume=+$("musicVolume").value/100};
let timeline=[],live=false,paused=false,pauseAt=0,startAt=0,raf=0,lastIndex=-1,lastReveal=false,currentIndex=-1,controlsTimeout=0;
const elapsed=()=>Math.max(0,((paused?pauseAt:performance.now())-startAt)/1000);
const textCard=(category,title,body,reference,classes="")=>{const d=el("div","pre-card "+classes);d.append(el("span","pre-category",category),el("h1","display-heading",title));if(body)d.append(el("p","display-body",body));if(reference)d.append(el("span","display-ref",reference));return d};
function createSlide(s){
 if(s.type==="welcome"){const d=el("div","pre-card center");d.append(el("div","pre-category","WELCOME TO THE FOUNDERY"));const h=el("h1","display-heading");h.append(document.createTextNode("Good "),el("em",null,"morning."));d.append(h,el("p","display-body","Play along, get connected, and make yourself at home."));return d}
 if(s.type==="trivia"){const q=s.question,d=el("div","question-block"),line=el("div","round-line");line.append(el("span",null,PACKS[$("questionPack").value]),el("span","question-index","QUESTION "+s.number+" / 10"));d.append(line,el("h1","question",q[0]));const a=el("div","answers");q.slice(1,5).forEach((v,i)=>{const option=el("div","answer");option.append(el("span","letter",ABC[i]),el("span",null,v));a.append(option)});d.append(a,el("div","scripture"));return d}
 if(s.type==="fact")return textCard("DID YOU KNOW?",s.title,s.body,s.ref);
 if(s.type==="scripture"){const d=el("div","pre-card scripture-card center");d.append(el("span","pre-category","A MOMENT IN THE WORD"),el("div","verse-mark","“"),el("h1","display-heading",s.quote),el("span","display-ref",s.ref+" · KJV"));return d}
 if(s.type==="announcement"){
    const source=photoSource(s),layout=s.layout||"split";
    if(layout==="poster"&&source){const d=el("div","pre-card poster-card"),img=el("img");img.src=source;img.alt=s.title;img.referrerPolicy="no-referrer";img.onerror=()=>{d.replaceWith(textCard("HAPPENING AT THE FOUNDERY",s.title,s.detail,s.when,"center"))};d.append(img);return d}
    if(layout==="backdrop"&&source){const d=el("div","pre-card backdrop-card"),img=el("img","backdrop-photo");img.src=source;img.alt="";img.referrerPolicy="no-referrer";img.onerror=()=>{img.remove();d.classList.add("no-photo")};d.append(img,el("span","pre-category","HAPPENING AT THE FOUNDERY"),el("h1","display-heading announce-title",s.title));if(s.detail)d.append(el("p","display-body",s.detail));if(s.when)d.append(el("span","announce-tag",s.when));return d}
    const d=el("div","pre-card announcement-stage "+(source?"":"without-photo")),copy=el("div");copy.append(el("span","pre-category","HAPPENING AT THE FOUNDERY"),el("h1","display-heading announce-title",s.title));if(s.detail)copy.append(el("p","display-body",s.detail));if(s.when)copy.append(el("span","announce-tag",s.when));d.append(copy);if(source){const img=el("img","announce-photo");img.src=source;img.alt="Announcement photograph";img.referrerPolicy="no-referrer";img.onerror=()=>{img.remove();d.classList.add("without-photo")};d.append(img)}return d
 }
 if(s.type==="prompt")return textCard("BETTER TOGETHER",s.title,s.body,"","center");
 if(s.type==="handoff")return textCard("GET READY FOR WORSHIP","We're glad you're here.","Our five-minute countdown begins soon.","","center handoff-card");
 return textCard("THE FOUNDERY CHURCH","Welcome home.","Worship begins soon.","","center handoff-card")
}
const footerLabels={welcome:["WELCOME","It's good to see you."],trivia:["LOCK IN YOUR ANSWER","Play along from your seat."],fact:["BIBLE FACT","Discover something new."],scripture:["SCRIPTURE","Take this with you today."],announcement:["ANNOUNCEMENTS","Get connected."],prompt:["COMMUNITY","Make the most of these moments."],handoff:["WORSHIP BEGINS SOON","Prepare your heart."],done:["WELCOME","Worship begins in five minutes."]};
function showControls(){if(!live)return;$("preStage").classList.add("controls-shown");$("preStage").classList.remove("hide-cursor");clearTimeout(controlsTimeout);controlsTimeout=setTimeout(()=>{if(!paused&&!document.activeElement?.closest(".controls")){$("preStage").classList.remove("controls-shown");$("preStage").classList.add("hide-cursor")}},2800)}
$("preStage").addEventListener("pointermove",showControls);$("preStage").addEventListener("pointerdown",showControls);
function full(){try{if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});else $("preStage").requestFullscreen?.().catch(()=>{})}catch{}}
function startShow(){if(!saveAnnouncements(true)){text("setupMsg","Please finish or remove incomplete announcements before starting.");return}try{const ready=validateAnnouncements(announcements);const ann=$("randomize").checked?SHOW_CONTENT.shuffle(ready):ready;timeline=SHOW_CONTENT.buildTimeline({questions:questions(),announcements:ann,randomize:$("randomize").checked});if(timeline.at(-1).end!==600)throw Error("Invalid show duration.");}catch(e){text("setupMsg",e.message);return}live=true;paused=false;lastIndex=-1;lastReveal=false;startAt=performance.now();hide("showSetup",true);hide("preStage",false);hide("prePaused",true);document.body.style.overflow="hidden";text("prePause","Pause");$("prePause").disabled=false;$("preNext").disabled=false;if(music){music.currentTime=0;music.volume=+$("musicVolume").value/100;music.play().catch(()=>{})}if($("showFullscreen").checked)full();showControls();cancelAnimationFrame(raf);tick()}
$("startShow").onclick=startShow;
function tick(){if(!live)return;const t=Math.min(600,elapsed());text("preClock",format(900-t));currentIndex=t>=600?timeline.length:timeline.findIndex(s=>t<s.end);const s=currentIndex===timeline.length?{type:"done",start:600,end:600}:timeline[currentIndex];if(!s)return;
const qReveal=s.type==="trivia"&&t-s.start>=16;
if(currentIndex!==lastIndex){$("preStage").dataset.type=s.type;$("preContent").replaceChildren(createSlide(s));lastIndex=currentIndex;lastReveal=false}
if(qReveal&&!lastReveal){const q=s.question;$("preContent").querySelectorAll(".answer").forEach((a,i)=>{a.classList.toggle("correct",i===q[5]);a.classList.toggle("wrong",i!==q[5])});const ref=$("preContent").querySelector(".scripture");ref.replaceChildren(el("span",null,"CORRECT ANSWER"),document.createTextNode(" · "+q[6]));lastReveal=true}
let left=s.type==="done"?0:s.end-t,total=s.end-s.start||1;
if(s.type==="trivia"&&!qReveal){left=s.start+16-t;total=16}else if(qReveal){total=6}
const labels=qReveal?["ANSWER REVEAL","Check the Scripture reference."]:footerLabels[s.type];text("preLabel",labels[0]);text("preHint",labels[1]);text("preSeconds",s.type==="done"?"":Math.ceil(Math.max(0,left))+"s");$("preProgress").style.width=Math.max(0,Math.min(100,left/total*100))+"%";$("preProgress").style.background=qReveal?"var(--green)":"var(--slide-accent)";
if(music){music.volume=(+$("musicVolume").value/100)*Math.min(1,(600-t)/10)}
if(s.type==="done"){if(music)music.pause();$("prePause").disabled=true;$("preNext").disabled=true;hide("prePaused",true);paused=false;return}
if(!paused)raf=requestAnimationFrame(tick)}
function pause(){if(!live||elapsed()>=600)return;if(paused){startAt+=performance.now()-pauseAt;paused=false;text("prePause","Pause");hide("prePaused",true);if(music)music.play().catch(()=>{});cancelAnimationFrame(raf);tick()}else{pauseAt=performance.now();paused=true;cancelAnimationFrame(raf);text("prePause","Resume");hide("prePaused",false);if(music)music.pause()}showControls()}
function next(){if(!live||currentIndex>=timeline.length)return;const end=timeline[currentIndex].end;startAt=(paused?pauseAt:performance.now())-end*1000-.01;cancelAnimationFrame(raf);tick();showControls()}
function end(){live=false;cancelAnimationFrame(raf);clearTimeout(controlsTimeout);if(music){music.pause();music.currentTime=0}if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});hide("preStage",true);hide("showSetup",false);document.body.style.overflow="";$("preStage").classList.remove("hide-cursor","controls-shown");$("startShow").focus()}
$("prePause").onclick=()=>{$("prePause").blur();pause()};$("preNext").onclick=()=>{$("preNext").blur();next()};$("preFull").onclick=()=>{$("preFull").blur();full();showControls()};$("preEnd").onclick=end;
document.addEventListener("keydown",e=>{if(!live||e.repeat||e.target.matches("button,input,textarea,select"))return;if(e.code==="Space"){e.preventDefault();pause()}else if(e.key.toLowerCase()==="n"){e.preventDefault();next()}else if(e.key.toLowerCase()==="f"){e.preventDefault();full();showControls()}});

