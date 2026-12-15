import {env} from 'cloudflare:workers';
import {D1TableRoomStore} from './table-rooms.mjs';
export function tableRoomStore(){const db=(env as unknown as {DB:D1Database}).DB;if(!db)throw new Error('D1 binding unavailable');return new D1TableRoomStore(db);}
