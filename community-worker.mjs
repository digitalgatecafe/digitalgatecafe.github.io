import { DurableObject } from 'cloudflare:workers';
import './catalogo-jogos.js';
import './jogos.js';

const GAMES=new Set([...globalThis.DGC_ORIGINAL_GAMES,...globalThis.DGC_TRANSLATED_GAMES].map(g=>g.id).concat('digimon-world-2'));
const TOPICS=new Set([...GAMES,'noticia-wonderswan']);
const ARTICLES=new Set(["noticia-digimon-rhapsody","noticia-digimon-world-legends","noticia-dmweb","noticia-tamer-odyssey","noticia-time-stranger","noticia-wonderswan-ptbr","noticia-vpet-beatbreak-color","noticia-digivice-revival-2026","noticia-tcg-malevolent-vii-ex14","noticia-digimon-world-mods"]);
const COOKIE='__Host-dgc-vote', HOUR=3600000, YEAR=31536000;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tokenRE=/^([0-9a-f-]{36})\.([0-9a-f]{64})$/;
const bytes=s=>new TextEncoder().encode(s);
const hex=a=>[...new Uint8Array(a)].map(n=>n.toString(16).padStart(2,'0')).join('');
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});

export function weekStart(now=Date.now()){
  const off=3*HOUR,date=new Date(now-off);
  date.setUTCHours(0,0,0,0);date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
  return date.getTime()+off;
}
const banned=/^(?:merdas?|merdinhas?|bostas?|bostinhas?|porras?|porrinhas?|caralh[oa]s?|caralhinhos?|cacetes?|cacetadas?|putas?|putos?|putarias?|putinhas?|fod[ae](?:s|se|sem|r|ndo|ram)?|fodid[oa]s?|fudid[oa]s?|fuder|fudendo|bucetas?|bocetas?|bucetinhas?|cus?|cuza[oa]s?|cuzao|arrombad[oa]s?|desgracad[oa]s?|babacas?|imbec(?:il|is)|idiotas?|otari[oa]s?|viad[oa]s?|vagabund[oa]s?|fdp|pqp|vsf|tnc|krl|crl|vtnc|fck|fuck(?:ing|er|ers|ed)?|shit|bitch(?:es)?|asshole(?:s)?)$/;
export function hasOffensiveLanguage(text){
  const plain=text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
  if(/(?:^|[^a-z0-9])(?:m[*#_?]rda|p[*#_?]t[ao]|b[*#_?]sta|p[*#_?]rr[ae*#_?]|c[*#_?]r[a*#_?]lho|f[*#_?]d(?:a|e|ido)|f[*#_?]{2,}-?se|b[*#_?]ceta|v[i*#_?][a*#_?]do)(?=$|[^a-z0-9])/.test(plain))return true;
  const leet=plain.replace(/[013457@$]/g,c=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a','$':'s'}[c]));
  const words=[...(plain.match(/[a-z]+/g)||[]),...(leet.match(/[a-z]+/g)||[]),...leet.split(/\s+/).map(p=>p.replace(/[^a-z]/g,''))];
  let run='';
  for(const token of leet.split(/[^a-z]+/)){if(token.length===1)run+=token;else{if(run.length>=3)words.push(run);run='';}}
  if(run.length>=3)words.push(run);
  return words.some(s=>banned.test(s)||banned.test(s.replace(/(.)\1{2,}/g,'$1$1'))||banned.test(s.replace(/(.)\1+/g,'$1')));
}
function validText(s,max,allowEmpty=false){return typeof s==='string'&&s.length<=max&&(allowEmpty||s.length>0)&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s);}
async function smallJSON(request){
  if(Number(request.headers.get('Content-Length')||0)>4096||!request.body)throw Error('invalid_request');
  const reader=request.body.getReader();const chunks=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>4096){await reader.cancel();throw Error('invalid_request');}chunks.push(value);}}
  finally{reader.releaseLock();}
  const content=new Uint8Array(total);let offset=0;
  for(const c of chunks){content.set(c,offset);offset+=c.byteLength;}
  return JSON.parse(new TextDecoder().decode(content));
}
function cookieToken(request){const part=(request.headers.get('Cookie')||'').split(';').find(c=>c.trim().startsWith(COOKIE+'='));return part?part.trim().slice(COOKIE.length+1):'';}
function cookieHeader(token){return COOKIE+'='+token+'; Path=/; Max-Age='+YEAR+'; Secure; HttpOnly; SameSite=Strict';}
export class Community extends DurableObject{
  constructor(ctx,env){
    super(ctx,env);this.storage=ctx.storage;this.sql=ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS community_meta (name TEXT PRIMARY KEY,value TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS overall_votes (game TEXT NOT NULL,voter TEXT NOT NULL,rating INTEGER NOT NULL CHECK(rating BETWEEN 0 AND 5),updated INTEGER NOT NULL,PRIMARY KEY(game,voter))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS weekly_votes (week INTEGER NOT NULL,game TEXT NOT NULL,voter TEXT NOT NULL,rating INTEGER NOT NULL CHECK(rating BETWEEN 0 AND 5),PRIMARY KEY(week,game,voter))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS limits (bucket TEXT PRIMARY KEY,expires INTEGER NOT NULL,hits INTEGER NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS limits_expiry ON limits(expires)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS comments (id TEXT PRIMARY KEY,topic TEXT NOT NULL,voter TEXT NOT NULL,nickname TEXT NOT NULL,message TEXT NOT NULL,created INTEGER NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS comments_topic_date ON comments(topic,created DESC)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS article_likes (article TEXT NOT NULL,voter TEXT NOT NULL,PRIMARY KEY(article,voter))');
    // Contagem diária por navegador, com identificadores HMAC que expiram semanalmente.
    this.sql.exec("CREATE TABLE IF NOT EXISTS activity (day INTEGER NOT NULL,game TEXT NOT NULL,kind TEXT NOT NULL,visitor TEXT NOT NULL,edition TEXT NOT NULL,PRIMARY KEY(day,game,kind,visitor))");
    this.sql.exec("CREATE INDEX IF NOT EXISTS activity_week ON activity(day,kind,game)");
    let secret=this.sql.exec("SELECT value FROM community_meta WHERE name='secret'").toArray()[0]?.value;
    if(!secret){secret=hex(crypto.getRandomValues(new Uint8Array(32)));this.sql.exec("INSERT INTO community_meta(name,value) VALUES('secret',?)",secret);}
    this.key=crypto.subtle.importKey('raw',bytes(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  }
  async sign(s){return hex(await crypto.subtle.sign('HMAC',await this.key,bytes(s)));}
  async voter(token){
    const parts=tokenRE.exec(token);
    if(!parts||!uuid.test(parts[1]))return null;
    const sig=Uint8Array.from(parts[2].match(/../g),s=>parseInt(s,16));
    return await crypto.subtle.verify('HMAC',await this.key,sig,bytes('voter:'+parts[1]))?parts[1]:null;
  }
  async issue(){const id=crypto.randomUUID();return {id,token:id+'.'+await this.sign('voter:'+id)};}
  async buckets(voter,network,hour,kind,game=''){
    const vote=kind==='vote',all=[{id:kind+':v:'+hour+':'+voter,max:vote?80:4}];
    if(network){all.push({id:kind+':n:'+await this.sign(kind+':'+hour+':'+network),max:vote?160:20});
      if(vote)all.push({id:'g:'+await this.sign('game:'+hour+':'+network+':'+game),max:20});}
    return all;
  }
  consume(buckets,now,hour){
    this.sql.exec('DELETE FROM limits WHERE expires<=?',now);
    for(const b of buckets){const row=this.sql.exec('SELECT hits FROM limits WHERE bucket=?',b.id).toArray()[0];if(row&&Number(row.hits)>=b.max)return false;}
    for(const b of buckets)this.sql.exec('INSERT INTO limits(bucket,expires,hits) VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1',b.id,(hour+1)*HOUR);
    return true;
  }
  summary(game,voter,week){
    const stats=this.sql.exec('SELECT COUNT(*) AS count,AVG(rating) AS avg FROM overall_votes WHERE game=?',game).one();
    const own=this.sql.exec('SELECT rating FROM overall_votes WHERE game=? AND voter=?',game,voter).toArray()[0];
    const weekly=this.sql.exec('SELECT rating FROM weekly_votes WHERE week=? AND game=? AND voter=?',week,game,voter).toArray()[0];
    return {game,count:Number(stats.count),avg:stats.avg===null?null:Number(stats.avg),myRating:own?Number(own.rating):null,votedThisWeek:!!weekly};
  }
  likeSummary(article,voter){
    const count=this.sql.exec('SELECT COUNT(*) AS count FROM article_likes WHERE article=?',article).one().count;
    const liked=!!this.sql.exec('SELECT 1 FROM article_likes WHERE article=? AND voter=?',article,voter).toArray().length;
    return {article,count:Number(count),liked};
  }
  commentList(topic,voter){
    const rows=this.sql.exec('SELECT id,nickname,message,created,voter FROM comments WHERE topic=? ORDER BY created DESC,id DESC LIMIT 30',topic).toArray();
    return {topic,comments:rows.map(r=>({id:r.id,nickname:r.nickname,message:r.message,createdAt:new Date(Number(r.created)).toISOString(),mine:r.voter===voter}))};
  }
  async fetch(request){
    const url=new URL(request.url),now=Date.now(),week=weekStart(now),hour=Math.floor(now/HOUR);
    if(url.pathname==='/weekly'&&request.method==='GET'){
      const rows=this.sql.exec('SELECT game AS id,COUNT(*) AS count,AVG(rating) AS avg FROM weekly_votes WHERE week=? GROUP BY game',week).toArray();
      return json({weekStart:new Date(week).toISOString(),games:rows.filter(r=>GAMES.has(r.id)).map(r=>({id:r.id,count:Number(r.count),avg:Number(r.avg)}))});
    }
    if(url.pathname==='/popular'){
      if(request.method==='GET'){
        const rows=this.sql.exec("SELECT game AS id,kind,COUNT(*) AS count,SUM(CASE WHEN edition='project' THEN 1 ELSE 0 END) AS projects FROM activity WHERE day>=? GROUP BY game,kind ORDER BY count DESC,game ASC",week).toArray();
        return json({weekStart:new Date(week).toISOString(),games:rows.filter(r=>GAMES.has(r.id)).map(r=>({id:r.id,kind:r.kind,count:Number(r.count),project:Number(r.projects)>Number(r.count)/2}))});
      }
      if(request.method!=='POST')return json({error:'method_not_allowed'},405);
      let data;try{data=await smallJSON(request);}catch{return json({error:'invalid_request'},400);}
      if(!data||typeof data!=='object')return json({error:'invalid_request'},400);
      const {game,kind,session,edition}=data;
      if(!GAMES.has(game)||!['view','download'].includes(kind)||typeof session!=='string'||!uuid.test(session))return json({error:'invalid_activity'},400);
      const project=edition==='project'&&(game==='digimon-world-2'||game==='digimon-world-4')?'project':'catalog';
      const day=Math.floor((now-3*HOUR)/(24*HOUR))*24*HOUR+3*HOUR;
      const visitor=await this.sign('activity:'+day+':'+session);
      const buckets=[{id:'activity:v:'+hour+':'+visitor,max:120}];
      const network=request.headers.get('X-DGC-Network')||'';
      if(network)buckets.push({id:'activity:n:'+await this.sign('activity:'+hour+':'+network),max:500});
      const result=this.storage.transactionSync(()=>{
        this.sql.exec('DELETE FROM activity WHERE day<?',week);
        if(this.sql.exec('SELECT 1 FROM activity WHERE day=? AND game=? AND kind=? AND visitor=?',day,game,kind,visitor).toArray().length)return {status:200,recorded:false};
        if(!this.consume(buckets,now,hour))return {status:429,recorded:false};
        this.sql.exec('INSERT INTO activity(day,game,kind,visitor,edition) VALUES(?,?,?,?,?)',day,game,kind,visitor,project);
        return {status:200,recorded:true};
      });
      return json(result.status===429?{error:'rate_limited'}:{recorded:result.recorded},result.status);
    }
    const likes=url.pathname==='/likes',comments=url.pathname==='/comments';
    if(!likes&&!comments&&url.pathname!=='/vote')return json({error:'not_found'},404);
    let voter=await this.voter(request.headers.get('X-DGC-Token')||'');
    if(request.method==='GET'){
      const id=url.searchParams.get(likes?'article':comments?'topic':'game');
      if(!(likes?ARTICLES:comments?TOPICS:GAMES).has(id))return json({error:'not_found'},404);
      let cookie;if(!voter){const issued=await this.issue();voter=issued.id;cookie=cookieHeader(issued.token);}
      return json(likes?this.likeSummary(id,voter):comments?this.commentList(id,voter):this.summary(id,voter,week),200,cookie?{'Set-Cookie':cookie}:{});
    }
    if(request.method!=='POST')return json({error:'method_not_allowed'},405);
    if(!voter)return json({error:'session_required'},401);
    let data;try{data=await smallJSON(request);}catch{return json({error:'invalid_request'},400);}
    if(!data||typeof data!=='object')return json({error:'invalid_request'},400);
    const network=request.headers.get('X-DGC-Network')||'';
    if(likes){
      const {article,liked}=data;
      if(!ARTICLES.has(article)||typeof liked!=='boolean')return json({error:'invalid_like'},400);
      const buckets=[{id:'like:v:'+hour+':'+voter,max:40}];
      if(network)buckets.push({id:'like:n:'+await this.sign('like:'+hour+':'+network),max:160});
      const result=this.storage.transactionSync(()=>{
        const prior=this.likeSummary(article,voter);
        if(prior.liked===liked)return {status:200,data:prior};
        if(!this.consume(buckets,now,hour))return {status:429,data:{error:'rate_limited'}};
        if(liked)this.sql.exec('INSERT OR IGNORE INTO article_likes(article,voter) VALUES(?,?)',article,voter);
        else this.sql.exec('DELETE FROM article_likes WHERE article=? AND voter=?',article,voter);
        return {status:200,data:this.likeSummary(article,voter)};
      });return json(result.data,result.status);
    }
    if(comments){
      const {topic,action}=data;if(!TOPICS.has(topic))return json({error:'not_found'},404);
      if(action==='delete'){
        if(typeof data.id!=='string'||!uuid.test(data.id))return json({error:'invalid_request'},400);
        if(!this.sql.exec('SELECT id FROM comments WHERE id=? AND topic=? AND voter=?',data.id,topic,voter).toArray().length)return json({error:'not_found'},404);
        this.sql.exec('DELETE FROM comments WHERE id=? AND topic=? AND voter=?',data.id,topic,voter);
        return json(this.commentList(topic,voter));
      }
      if(action!=='create'||typeof data.nickname!=='string'||typeof data.message!=='string')return json({error:'invalid_request'},400);
      const nickname=data.nickname.normalize('NFKC').trim().replace(/\s+/g,' ');
      const message=data.message.normalize('NFKC').trim().replace(/\r\n?/g,'\n');
      if(!validText(nickname,32,true)||!validText(message,450))return json({error:'invalid_comment'},400);
      if(hasOffensiveLanguage(nickname)||hasOffensiveLanguage(message))return json({error:'offensive_language'},422);
      if(/(?:https?:\/\/|www\.|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i.test(nickname+' '+message))return json({error:'links_not_allowed'},422);
      const buckets=await this.buckets(voter,network,hour,'comment');
      const result=this.storage.transactionSync(()=>{
        if(this.sql.exec('SELECT id FROM comments WHERE topic=? AND voter=? AND message=? AND created>=? LIMIT 1',topic,voter,message,now-60000).toArray().length)return {status:200,data:this.commentList(topic,voter)};
        if(!this.consume(buckets,now,hour))return {status:429,data:{error:'rate_limited'}};
        this.sql.exec('INSERT INTO comments(id,topic,voter,nickname,message,created) VALUES(?,?,?,?,?,?)',crypto.randomUUID(),topic,voter,nickname||'Domador anônimo',message,now);
        return {status:201,data:this.commentList(topic,voter)};
      });return json(result.data,result.status);
    }
    const {game,rating}=data;
    if(!GAMES.has(game)||!Number.isInteger(rating)||rating<0||rating>5)return json({error:'invalid_vote'},400);
    const buckets=await this.buckets(voter,network,hour,'vote',game);
    const result=this.storage.transactionSync(()=>{
      const prior=this.sql.exec('SELECT rating FROM weekly_votes WHERE week=? AND game=? AND voter=?',week,game,voter).toArray()[0];
      if(prior&&Number(prior.rating)===rating)return {status:200,data:{...this.summary(game,voter,week),changed:false}};
      if(!this.consume(buckets,now,hour))return {status:429,data:{error:'rate_limited'}};
      this.sql.exec('INSERT INTO overall_votes(game,voter,rating,updated) VALUES(?,?,?,?) ON CONFLICT(game,voter) DO UPDATE SET rating=excluded.rating,updated=excluded.updated',game,voter,rating,now);
      this.sql.exec('INSERT INTO weekly_votes(week,game,voter,rating) VALUES(?,?,?,?) ON CONFLICT(week,game,voter) DO UPDATE SET rating=excluded.rating',week,game,voter,rating);
      this.sql.exec('DELETE FROM weekly_votes WHERE week<?',week);
      return {status:200,data:{...this.summary(game,voter,week),changed:true}};
    });return json(result.data,result.status);
  }
}
export async function handleCommunity(request,env){
  const url=new URL(request.url),weekly=url.pathname==='/api/ratings/weekly',comments=url.pathname==='/api/comments',popular=url.pathname==='/api/popular',likes=url.pathname==='/api/article-likes';
  if(weekly&&request.method!=='GET')return json({error:'method_not_allowed'},405);
  if(!['GET','POST'].includes(request.method))return json({error:'method_not_allowed'},405);
  if(request.method==='POST'&&(request.headers.get('Origin')!==url.origin||!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||'')))return json({error:'forbidden'},403);
  const headers=new Headers(),token=cookieToken(request);if(token&&token.length<=128)headers.set('X-DGC-Token',token);
  let body;if(request.method==='POST'){
    try{body=JSON.stringify(await smallJSON(request));}catch{return json({error:'invalid_request'},400);}
    headers.set('Content-Type','application/json');
    // Endereços de rede são usados apenas para gerar hashes temporários de controle de abuso.
    const network=request.headers.get('CF-Connecting-IP');if(network)headers.set('X-DGC-Network',network.slice(0,128));
  }
  const internal=new URL(likes?'https://community.internal/likes':popular?'https://community.internal/popular':weekly?'https://community.internal/weekly':comments?'https://community.internal/comments':'https://community.internal/vote');
  if(!weekly&&!popular&&request.method==='GET'){const key=likes?'article':comments?'topic':'game';internal.searchParams.set(key,url.searchParams.get(key)||'');}
  try{return await env.COMMUNITY.get(env.COMMUNITY.idFromName('digital-gate-cafe-community')).fetch(new Request(internal,{method:request.method,headers,body}));}
  catch{return json({error:'community_unavailable'},503);}
}
