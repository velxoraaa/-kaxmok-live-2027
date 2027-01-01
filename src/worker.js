import { ChatReader } from "./chat_reader.js";
export { ChatReader };

const WORDS = ["MALAYALAM","CINEMA","MUSIC","KAXMOK","PREMALU","AVESHAM","DRISHYAM","PREMAM","LUCIFER","ROMANCHAM","HRIDAYAM","THALLUMAALA","NERU","MANJUMMEL","BANGALORE","KUMBALANGI","USTADHOTEL","SPADIKAM","DEVADOOTHAN","PULIMURUGAN"];
const MOVIES = [
  "Manjummel Boys",
  "Aavesham",
  "Premalu",
  "Drishyam",
  "Bangalore Days",
  "Premam",
  "Kumbalangi Nights",
  "2018",
  "Lucifer",
  "Pulimurugan",
  "Ustad Hotel",
  "CID Moosa",
  "Spadikam",
  "Devadoothan",
  "Thallumaala",
  "Hridayam",
  "RDX",
  "Romancham",
  "Neru",
  "Bheeshma Parvam",
  "Classmates",
  "Traffic",
  "Mumbai Police",
  "Memories",
  "Anjaam Pathiraa",
  "Forensic",
  "Joseph",
  "Uyare",
  "Take Off",
  "Home",
  "Android Kunjappan",
  "Jaya Jaya Jaya Jaya Hey",
  "Nna Thaan Case Kodu",
  "Jan.E.Man",
  "Maheshinte Prathikaaram",
  "Ee.Ma.Yau",
  "Angamaly Diaries",
  "Kammattipaadam",
  "Charlie",
  "Ennu Ninte Moideen",
  "Action Hero Biju",
  "Jacobinte Swargarajyam",
  "Ohm Shanthi Oshaana",
  "Vellimoonga",
  "Two Countries",
  "Ayyappanum Koshiyum",
  "Driving Licence",
  "Kurup",
  "Kannur Squad",
  "Minnal Murali",
  "Thanneer Mathan Dinangal",
  "Super Sharanya",
  "Joji",
  "Nayattu",
  "Ishq",
  "Virus",
  "Aadu",
  "Aadu 2",
  "Neelakasham Pachakadal Chuvanna Bhoomi",
  "Kali",
  "Koode",
  "Vaarikkuzhiyile Kolapathakam",
  "Anuraga Karikkin Vellam",
  "Manichitrathazhu",
  "Rajamanikyam",
  "Kilukkam",
  "In Harihar Nagar",
  "Godfather",
  "Nadodikattu",
  "Ramji Rao Speaking",
  "Vikram",
  "Kaithi",
  "Jailer",
  "Master",
  "Leo",
  "96",
  "Soorarai Pottru",
  "Jai Bhim",
  "Vinnaithaandi Varuvaayaa",
  "Sita Ramam",
  "RRR",
  "Pushpa",
  "Arjun Reddy",
  "Mahanati",
  "Eega",
  "Baahubali",
  "Kantara",
  "Kirik Party",
  "KGF",
  "Charlie 777",
  "3 Idiots",
  "Dangal",
  "Andhadhun",
  "Zindagi Na Milegi Dobara",
  "Chhichhore",
  "Queen",
  "Taare Zameen Par",
  "Lagaan",
  "PK",
  "Barfi!"
];

const pick = a => a[Math.floor(Math.random()*a.length)];
const clean = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g,"");
function newRound(game) {
  if (game === "cinema") {
    const answer = pick(MOVIES);
    return { game, answer, display: answer.replace(/[A-Za-z]/g,"_"), clueLevel:0, seconds:45, startedAt:Date.now(), round:Date.now() };
  }
  const answer = pick(WORDS);
  return { game:"anagram", answer, display:answer.split("").sort(()=>Math.random()-.5).join(""), clueLevel:0, seconds:45, startedAt:Date.now(), round:Date.now() };
}
function publicState(s) {
  const {answer,...safe}=s.roundState;
  const elapsed=Math.floor((Date.now()-(safe.startedAt||Date.now()))/1000);
  const secondsRemaining=Math.max(0,(safe.seconds||45)-elapsed);
  let clue = "";
  if (safe.game === "cinema") {
    const words=answer.split(/\s+/);
    const revealCount=safe.clueLevel===0?0:safe.clueLevel===1?Math.ceil(answer.length*.18):safe.clueLevel===2?Math.ceil(answer.length*.38):Math.ceil(answer.length*.62);
    let seen=0;
    const pattern=answer.split("").map(ch=>{
      if(ch===" ") return " / ";
      seen++;
      return ch==="-"||ch===":"?ch:(seen<=revealCount?ch.toUpperCase():"_");
    }).join("");
    const clueLines=[
      `${answer.length} characters · ${words.length} word(s)`,
      `Word lengths: ${words.map(w=>w.length).join(" - ")}`,
      `Letter reveal: ${pattern}`,
      `Final hint: starts with “${answer[0]}”`
    ];
    clue=clueLines[Math.min(safe.clueLevel||0,3)];
    safe.display=pattern;
  } else {
    clue = safe.clueLevel ? `Starts with ${answer[0]} · ${answer.length} letters` : "Unscramble the letters";
  }
  return {...s,roundState:{...safe,clue,secondsRemaining},scores:(s.scores&&s.scores[s.activeGame])||{}};
}
export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/chat-reader/")) {
   const write = request.method !== "GET";
   if (write && (!env.INGEST_TOKEN || request.headers.get("x-ingest-token") !== env.INGEST_TOKEN))
    return Response.json({error:"unauthorized"}, {status:401});
   const id = env.CHAT_READER.idFromName("kaxmok-youtube-chat");
   return env.CHAT_READER.get(id).fetch(request);
  }
  if (url.pathname.startsWith("/api/")) {
   const write = request.method !== "GET";
   if (write && (!env.INGEST_TOKEN || request.headers.get("x-ingest-token") !== env.INGEST_TOKEN))
    return Response.json({error:"unauthorized"}, {status:401});
   const id = env.GAME_ROOM.idFromName("kaxmok-main");
   return env.GAME_ROOM.get(id).fetch(request);
  }
  if (url.pathname === "/health") return Response.json({ok:true,service:"KAXMOK live game"});
  return env.ASSETS.fetch(request);
 }
};

export class GameRoom {
 constructor(ctx) { this.ctx=ctx; this.state=null; }
 async load() {
  if (!this.state) this.state = await this.ctx.storage.get("state") || {
   activeGame:"anagram", roundState:newRound("anagram"), scores:{anagram:{},cinema:{}}, spotlight:null, updatedAt:Date.now()
  };
  // Upgrade the earlier shared score object without losing existing totals.
  if (!this.state.scores || Array.isArray(this.state.scores) || !("anagram" in this.state.scores)) {
   const previous=this.state.scores||{};
   this.state.scores={anagram:previous,cinema:{}};
  }
  if (!this.state.scores.cinema) this.state.scores.cinema={};
  return this.state;
 }
 async save() { this.state.updatedAt=Date.now(); await this.ctx.storage.put("state",this.state); }
 async fetch(request) {
  const u=new URL(request.url), s=await this.load();
  // Rounds advance lazily on requests, so no always-running Worker alarm is needed.
  if (s.activeGame!=="off" && s.roundState && Date.now()-(s.roundState.startedAt||0) >= (s.roundState.seconds||45)*1000) {
   s.roundState=newRound(s.activeGame);
   await this.save();
  }
  if (u.pathname==="/api/state") return Response.json(publicState(s));
  if (request.method!=="POST") return Response.json({error:"method not allowed"},{status:405});
  let body={}; try { body=await request.json(); } catch {}
  if (u.pathname==="/api/game") {
   const game=String(body.game||"").toLowerCase();
   if (!["anagram","cinema","off"].includes(game)) return Response.json({error:"unknown game"},{status:400});
   s.activeGame=game;
   if (game!=="off") s.roundState=newRound(game);
   await this.save(); return Response.json({ok:true,state:publicState(s)});
  }
  if (u.pathname==="/api/round") {
   if (s.activeGame==="off") return Response.json({error:"games are off"},{status:409});
   s.roundState=newRound(s.activeGame); await this.save(); return Response.json({ok:true,state:publicState(s)});
  }
  if (u.pathname==="/api/hint") {
   s.roundState.clueLevel=Math.min(3,(s.roundState.clueLevel||0)+1);
   await this.save(); return Response.json({ok:true,state:publicState(s)});
  }
  if (u.pathname==="/api/chat") {
   const name=String(body.name||body.username||"Viewer").replace(/^@/,"").slice(0,32);
   const message=String(body.message||body.text||"").trim();
   if (!message) return Response.json({ignored:true});
   const command=message.toLowerCase().split(/\s+/)[0];
   const aliases={anagram:"anagram",cinema:"cinema",cinemafinder:"cinema"};
   if (command==="!game") {
    const requested=String(message.split(/\s+/)[1]||"").toLowerCase();
    const game=aliases[requested]||(["off"].includes(requested)?requested:null);
    if (!game) return Response.json({handled:false,reason:"unknown game"});
    s.activeGame=game;
    if (game==="anagram"||game==="cinema") s.roundState=newRound(game);
    await this.save(); return Response.json({handled:true,action:"switch",game});
   }
   if (command==="!hint" && s.activeGame!=="off") {
    s.roundState.clueLevel=Math.min(3,(s.roundState.clueLevel||0)+1);
    await this.save(); return Response.json({handled:true,action:"hint",state:publicState(s)});
   }
   if (command==="!next" && s.activeGame!=="off") {
    s.roundState=newRound(s.activeGame); await this.save();
    return Response.json({handled:true,action:"next",state:publicState(s)});
   }
   if (["anagram","cinema"].includes(s.activeGame)) {
    const answer=String(s.roundState.answer||"");
    if (clean(message)!==clean(answer)) return Response.json({handled:false,correct:false});
    const board=s.scores[s.activeGame]||(s.scores[s.activeGame]={});
    board[name]=(board[name]||0)+10;
    s.spotlight={name,points:board[name],game:s.activeGame};
    s.roundState=newRound(s.activeGame);
    await this.save();
    return Response.json({handled:true,correct:true,name,points:10,state:publicState(s)});
   }
   return Response.json({handled:false,reason:"game has no chat handler yet"});
  }
  if (u.pathname==="/api/guess") {
   const name=String(body.name||"Viewer").slice(0,32);
   const answer=String(body.answer||"");
   if (s.activeGame==="off") return Response.json({correct:false,reason:"off"});
   if (clean(answer)!==clean(s.roundState.answer)) return Response.json({correct:false});
   const board=s.scores[s.activeGame]||(s.scores[s.activeGame]={});
   board[name]=(board[name]||0)+10;
   s.spotlight={name,points:board[name],game:s.activeGame};
   s.roundState=newRound(s.activeGame);
   await this.save();
   return Response.json({correct:true,points:10,state:publicState(s)});
  }
  return Response.json({error:"not found"},{status:404});
 }
}
