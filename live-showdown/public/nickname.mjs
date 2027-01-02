// Shared safe picker: the server accepts only these public, non-identifying combinations.
export const FIRST = ["Bold","Bright","Kind","Swift","Calm","Clever","Happy","Lucky","Brave","Mighty","Sunny","Golden","Curious","Dazzling","Playful","Steady","Radiant","Cheerful","Fearless","Captain","Coach","Cosmic","Electric","Epic","Fast","Friendly","Glowing","Heroic","Jolly","Legendary","Little","Magic","Marvelous","Mystery","Quick","Rockin","Royal","Shining","Silly","Smiling","Star","Super","Turbo","Twinkling","Wonder","Wise"];
export const SECOND = ["Otter","Eagle","Fox","Bear","Tiger","Penguin","Falcon","Dolphin","Koala","Panda","Lion","Owl","Bison","Wolf","Gator","Rabbit","Acorn","Arrow","Badger","Basketball","Beacon","Bolt","Builder","Butterfly","Champion","Comet","Dino","Dragon","Firefly","Flame","Foundery Fan","Galaxy","Hawk","Honeybee","Hooper","Hummingbird","Jaguar","Kingfisher","Knight","Lightning","Lynx","Meteor","Mustang","Ninja","Orca","Packers Fan","Phoenix","Pioneer","Puzzle Pro","Racer","Raptor","Raven","Rocket","Scout","Shark","Sparrow","Spark","Starfish","Striker","Turtle","Unicorn","Warrior","Wildcat","Wizard","Woodpecker"];
export function validNickname(value){
 if(typeof value!=="string"||value.length>36)return false;
 return SECOND.some(second=>FIRST.some(first=>value===first+" "+second || (value.startsWith(first+" "+second+" ")&&/^(?:[0-9]|[1-9][0-9])$/.test(value.slice((first+" "+second+" ").length)))));
}
export function chooseNickname(value,players,randomName,exclude){
 if(value===undefined||value===null||value==="")return {name:randomName(players)};
 if(!validNickname(value))return {error:"Choose a nickname using the game nickname builder.",status:400};
 if(Object.entries(players).some(([id,p])=>id!==exclude&&p.name.toLowerCase()===value.toLowerCase()))return {error:"That nickname is taken. Try another number or combination.",status:409};
 return {name:value};
}
export function mountNicknamePicker(container,{random=true}={}){
 const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;};
 const choices=el("div");choices.className="nickname-choices";
 function select(label,items){let wrap=el("label",label),s=el("select");for(let v of items){let o=el("option",v);o.value=v;s.append(o);}wrap.append(s);choices.append(wrap);return s;}
 let first=select("First word",FIRST),second=select("Second word",SECOND),num=select("Number (optional)",["None",...Array.from({length:100},(_,i)=>String(i))]);
 let preview=el("p");preview.className="nickname-preview";preview.setAttribute("aria-live","polite");
 let toggle=el("label");toggle.className="nickname-toggle";let box=el("input");box.type="checkbox";box.checked=!random;toggle.append(box,document.createTextNode("Create my own nickname"));
 let shuffle=el("button","Surprise me");shuffle.type="button";shuffle.className="nickname-shuffle";
 function name(){return first.value+" "+second.value+(num.value==="None"?"":" "+num.value)}
 function draw(){choices.hidden=!box.checked;shuffle.hidden=!box.checked;preview.textContent=box.checked?name():"A fun random nickname will be assigned.";}
 box.onchange=draw;for(let select of [first,second,num])select.onchange=draw;
 function mix(){first.value=FIRST[Math.floor(Math.random()*FIRST.length)];second.value=SECOND[Math.floor(Math.random()*SECOND.length)];num.value=String(Math.floor(Math.random()*100));draw();}
 shuffle.onclick=mix;container.append(toggle,choices,preview,shuffle);if(!random){toggle.hidden=true;}mix();
 return {value:()=>box.checked?name():""};
}
