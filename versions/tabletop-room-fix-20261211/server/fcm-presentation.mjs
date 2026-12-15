const json = (data, status = 200) => Response.json(data, {
  status,
  headers: {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'},
});

export async function readFcmPresentation(request, store, room, seat) {
  if (request.method !== 'GET') return json({error: '此入口仅供读取'}, 405);
  if (!room || room.closed || room.kind) return json({error: '房间不存在或已解散'}, 404);
  if (!seat || seat.away) return json({error: '请使用本桌在席玩家的凭据'}, 403);
  if (!room.game) return json({error: '对局尚未开始'}, 409);

  const raw = new URL(request.url).searchParams.get('after');
  const after = raw === null ? NaN : Number(raw);
  if (!raw || !/^\d+$/.test(raw) || !Number.isSafeInteger(after)) {
    return json({error: '演出进度无效'}, 400);
  }

  const through = room.replay?.seq ?? 0;
  if (after > through || through - after > 128) {
    return json({reset: true, through, events: []});
  }

  const frames = await store.readReplayEvents(room.code, after, 32, through);
  if ((after < through && frames.length === 0) || frames.some((row, i) => row.seq !== after + i + 1)) {
    return json({reset: true, through, events: []});
  }

  return json({through, events: frames.map(({seq, actor, actorName, action, changes}) => ({
    seq, actor, actorName, action, changes,
  }))});
}
