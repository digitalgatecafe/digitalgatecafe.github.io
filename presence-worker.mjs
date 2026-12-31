import { DurableObject } from 'cloudflare:workers';
import { handleCommunity } from './community-worker.mjs';
export { Community } from './community-worker.mjs';

const TTL = 150_000;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (data, status = 200) => Response.json(data, {status, headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});

export class Presence extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS visitors (id TEXT PRIMARY KEY, expires INTEGER NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS visitors_expiry ON visitors(expires)');
  }
  purge(now) { this.sql.exec('DELETE FROM visitors WHERE expires <= ?', now); }
  async fetch(request) {
    if (request.method !== 'POST') return json({error:'method_not_allowed'},405);
    let id;
    try { id = (await request.text()).trim(); } catch { return json({error:'invalid_request'},400); }
    if (!uuid.test(id)) return json({error:'invalid_session'},400);
    const now = Date.now();
    this.purge(now);
    this.sql.exec('INSERT INTO visitors (id,expires) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET expires=excluded.expires',id,now+TTL);
    const result = this.sql.exec('SELECT COUNT(*) AS count FROM visitors').one();
    if (await this.storage.getAlarm() === null) await this.storage.setAlarm(now+TTL);
    return json({online:Number(result.count),windowSeconds:TTL/1000});
  }
  async alarm() {
    this.purge(Date.now());
    const row=this.sql.exec('SELECT MIN(expires) AS next_expiry FROM visitors').one();
    if(row.next_expiry!==null) await this.storage.setAlarm(Math.max(Date.now()+1000, Number(row.next_expiry)));
  }
}

export default {
  async fetch(request, env) {
    const url=new URL(request.url);
    if(['/api/ratings','/api/ratings/weekly','/api/comments','/api/popular','/api/article-likes'].includes(url.pathname))return handleCommunity(request,env);
    if(url.pathname !== '/api/presence') return env.ASSETS.fetch(request);
    if(request.method !== 'POST') return json({error:'method_not_allowed'},405);
    const origin=request.headers.get('Origin');
    if(origin && origin!==url.origin) return json({error:'forbidden'},403);
    const declared=Number(request.headers.get('Content-Length') || 0);
    if(declared>128) return json({error:'invalid_request'},400);
    try {
      const body=await request.text();
      if(body.length>128||!uuid.test(body.trim()))return json({error:'invalid_session'},400);
      const stub=env.PRESENCE.get(env.PRESENCE.idFromName('digital-gate-cafe-presence'));
      return await stub.fetch(new Request('https://presence.internal/heartbeat',{method:'POST',body:body.trim()}));
    } catch { return json({error:'presence_unavailable'},503); }
  }
};
