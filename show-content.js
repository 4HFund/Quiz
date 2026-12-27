(function (root) {
"use strict";
const facts=[
{title:"The first garden in Scripture.",body:"Genesis introduces the Garden of Eden as the place where God put the first man.",ref:"Genesis 2:8",motif:"garden"},
{title:"A psalm with 176 verses.",body:"Psalm 119 celebrates God's Word in 22 sections of eight verses each.",ref:"Psalm 119",motif:"word"},
{title:"A river through the wilderness.",body:"Isaiah records God's promise to make a way in the wilderness and rivers in the desert.",ref:"Isaiah 43:19",motif:"river"},
{title:"Five loaves. Two fish.",body:"Jesus fed a crowd of five thousand men, besides women and children, with a remarkably small meal.",ref:"Matthew 14:17–21",motif:"bread"},
{title:"A builder filled with God's Spirit.",body:"Bezalel was equipped with wisdom and craftsmanship for the work of the tabernacle.",ref:"Exodus 31:1–5",motif:"forge"},
{title:"Singers went ahead of an army.",body:"Jehoshaphat sent singers ahead of the army to praise the Lord.",ref:"2 Chronicles 20:21–22",motif:"music"},
{title:"A tax collector climbed a tree.",body:"Zacchaeus climbed a sycamore tree just to see Jesus passing by.",ref:"Luke 19:1–5",motif:"garden"},
{title:"A purple-cloth merchant opened her home.",body:"Lydia listened to Paul's message and welcomed his companions into her home.",ref:"Acts 16:14–15",motif:"home"},
{title:"A letter from prison became encouragement.",body:"Paul describes his imprisonment while explaining how it helped advance the Gospel.",ref:"Philippians 1:12–14",motif:"word"},
{title:"A mighty wall was rebuilt in 52 days.",body:"Nehemiah records that Jerusalem's wall was finished in fifty-two days.",ref:"Nehemiah 6:15",motif:"forge"},
{title:"The disciples were first called Christians in Antioch.",body:"Barnabas and Saul spent a year meeting with and teaching the church there.",ref:"Acts 11:26",motif:"home"},
{title:"Even a small seed can illustrate faith.",body:"Jesus compared the kingdom of heaven to a mustard seed that grows into something larger.",ref:"Matthew 13:31–32",motif:"garden"},
{title:"One body. Many parts.",body:"Paul describes believers as members of one body, each with an important role.",ref:"1 Corinthians 12:12–27",motif:"home"},
{title:"An entire night of fishing changed everything.",body:"Peter and his companions had caught nothing until Jesus told them to cast their nets again.",ref:"Luke 5:4–7",motif:"river"},
{title:"A young shepherd became king.",body:"Samuel found David caring for sheep before anointing him.",ref:"1 Samuel 16:11–13",motif:"garden"}
];
const verses=[
{quote:"The LORD is my shepherd; I shall not want.",ref:"Psalm 23:1",motif:"garden"},
{quote:"Be still, and know that I am God.",ref:"Psalm 46:10",motif:"river"},
{quote:"We love him, because he first loved us.",ref:"1 John 4:19",motif:"home"},
{quote:"God is our refuge and strength, a very present help in trouble.",ref:"Psalm 46:1",motif:"forge"},
{quote:"Let all your things be done with charity.",ref:"1 Corinthians 16:14",motif:"home"},
{quote:"I can do all things through Christ which strengtheneth me.",ref:"Philippians 4:13",motif:"forge"},
{quote:"Thy word is a lamp unto my feet, and a light unto my path.",ref:"Psalm 119:105",motif:"word"},
{quote:"Let us not be weary in well doing.",ref:"Galatians 6:9",motif:"garden"},
{quote:"The joy of the LORD is your strength.",ref:"Nehemiah 8:10",motif:"music"},
{quote:"Trust in the LORD with all thine heart.",ref:"Proverbs 3:5",motif:"river"},
{quote:"For with God nothing shall be impossible.",ref:"Luke 1:37",motif:"word"},
{quote:"Seek ye first the kingdom of God, and his righteousness.",ref:"Matthew 6:33",motif:"garden"},
{quote:"I am the way, the truth, and the life.",ref:"John 14:6",motif:"forge"},
{quote:"Blessed are the peacemakers.",ref:"Matthew 5:9",motif:"home"},
{quote:"Every good gift and every perfect gift is from above.",ref:"James 1:17",motif:"word"}
];
const prompts=[
{title:"Say hello to someone new.",body:"A simple hello can make someone's Sunday."},
{title:"What's one thing you're thankful for?",body:"Share it with someone sitting near you."},
{title:"Kids vs. grownups!",body:"Who will get the next trivia question right?"},
{title:"Who can you encourage today?",body:"Make a little room for someone else."},
{title:"Take a moment to pray.",body:"Pray for our church and the people around you."},
{title:"You're welcome here.",body:"Come as you are. We're glad you're with us."},
{title:"Who's ready for worship?",body:"Take a breath and prepare your heart."}
];
const announcements=[
{title:"Sunday Bible Study",detail:"Grow in the Word together.",when:"Sundays · 9:15 AM",image:""},
{title:"Wednesday at The Foundery",detail:"Adult Bible study, Adventure kids and youth.",when:"Wednesdays · 6:00 PM",image:""},
{title:"Early Sunday worship",detail:"Start the day with worship and community.",when:"Sundays · 8:00 AM",image:""},
{title:"We'd love to pray for you.",detail:"Share a prayer request through Church Center or connect with our church family.",when:"Prayer at The Foundery",image:""},
{title:"Stay connected",detail:"Find what is happening, explore ministries and stay connected through Church Center.",when:"The Foundery Church",image:""}
];
function shuffle(items,random=Math.random) { const a=items.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]} return a; }
function buildTimeline({questions,announcements:ann=[],randomize=true,random=Math.random}) {
 const choose=a=>randomize?shuffle(a,random):a.slice();
 const q=choose(questions); if(q.length<10)throw new Error("Choose a question pack with at least 10 questions.");
 const fs=choose(facts), vs=choose(verses), ps=choose(prompts);
 const schedule=[{type:"welcome",duration:15}];
 for(let i=0;i<5;i++){
   const addQuestion=(index)=>{let row=q[index];if(randomize){const options=shuffle(row.slice(1,5).map((a,k)=>({a,k})),random);row=[row[0],...options.map(o=>o.a),options.findIndex(o=>o.k===row[5]),row[6]]}schedule.push({type:"trivia",duration:22,question:row,number:index+1});};
   addQuestion(i*2);
   schedule.push({type:"fact",duration:18,...fs[i]});
   schedule.push(ann.length?{type:"announcement",duration:24,...ann[i%ann.length]}:{type:"prompt",duration:24,...ps[i]});
   addQuestion(i*2+1);
   schedule.push({type:"scripture",duration:18,...vs[i]});
   schedule.push({type:"prompt",duration:8,...ps[(i+2)%ps.length]});
 }
 schedule.push({type:"handoff",duration:25});
 let start=0;return schedule.map(s=>{const r={...s,start,end:start+s.duration};start=r.end;return r});
}
const content={facts,verses,prompts,announcements,shuffle,buildTimeline};
if(typeof module==="object"&&module.exports)module.exports=content;else root.SHOW_CONTENT=content;
})(typeof window==="undefined"?{}:window);
