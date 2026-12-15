import { env } from 'cloudflare:workers';
import { D1RoomStore } from './storage.mjs';
export function roomStore(){const db=(env as unknown as {DB:D1Database}).DB;if(!db)throw new Error('缺少 DB 绑定，请先配置并迁移数据库');return new D1RoomStore(db);}
