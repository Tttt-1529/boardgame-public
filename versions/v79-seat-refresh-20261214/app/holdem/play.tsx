import {gameRoomCode} from '../../public/room-entry-code.mjs';
import{useGameAwards}from'../game-awards';
import RoomMembership, { RoomSeatActions, TableReplayControls } from '../room-membership';
'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Coins, Spade } from 'lucide-react';
import { usePlayerProfile, rememberSession } from '../player-profile';
import { bestFive } from '../../engine/holdem/game.mjs';
import { holdemSettlement } from '../../engine/holdem/settlement.mjs';
import { DEFAULT_TABLE_OPTIONS } from '../../engine/holdem/table-options.mjs';
import { Card } from './table-art';
import { HoldemLobby } from './table-lobby';
import { WagerControls } from './wager-controls';
import { ALL_IN_LABEL, holdemHandName } from './presentation.mjs';
import {PresenceTable} from './presence-table';
import {holdemPresence} from '../../engine/holdem/presence.mjs';
import { ActionClock } from './table-motion';
import './table.css';
import './real-table.css';
import './tabletop.css';
import './choreography.css';
import './presence.css';
import './club.css';
type Any = any;
const phases: Record<string, string> = { preflop: '底牌轮', flop: '翻牌圈', turn: '转牌圈', river: '河牌圈', showdown: '摊牌比牌', between: '本手结算', finished: '对局结束' };
const roundMotion: Record<string, string> = {
    deal: '正在发底牌', burn: '准备发公共牌', board: '正在翻公共牌',
    showdown: '公开底牌', winner: '确认牌型', settle: '正在分配筹码',
};
function SettlementResults({ game }: {
    game: Any;
}) {
    const showdown = game.lastShowdown && game.board.length === 5;
    const { winners, refunds } = holdemSettlement(game);
    return <div className="th-settlement">
  {winners.map((winner: Any) => {
            const player = game.players.find((p: Any) => p.id === winner.id);
            const hand = showdown && player?.hole.length === 2 ? bestFive([...player.hole, ...game.board]) : null;
            return <div className="th-winning-hand" key={winner.id}>
    <div className="th-winning-heading"><strong>{player?.name ?? '玩家'}</strong><span>赢得底池 {winner.amount}</span></div>
    {hand ? <><b className="th-hand-name">{holdemHandName(hand.score)}</b><div className="th-winning-cards" aria-label={`${holdemHandName(hand.score)}：${hand.cards.join('、')}`}>{hand.cards.map((card: string, i: number) => <Card key={`${card}-${i}`} value={card}/>)}</div></> : <span className="th-no-showdown">无需亮牌</span>}
   </div>;
        })}
  {refunds.length > 0 && <div className="th-refunds" aria-label="退回未跟注筹码"><b>未跟注退款</b>{refunds.map((refund: Any) => <div key={refund.id}><span>{game.players.find((p: Any) => p.id === refund.id)?.name ?? '玩家'}</span><strong>退回 {refund.amount}</strong></div>)}</div>}
 </div>;
}
export default function HoldemPlay() {
    const { name } = usePlayerProfile(), [room, setRoom] = useState<Any>(null), [session, setSession] = useState<Any>(null), [code, setCode] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [ready, setReady] = useState(false), ref = useRef<Any>(null);
    const [settings, setSettings] = useState<Any>({ ...DEFAULT_TABLE_OPTIONS,cinematic:true }), [buyIn, setBuyIn] = useState(1000), [rebuy, setRebuy] = useState(1000), [now, setNow] = useState(Date.now()), offset = useRef(0);
    const game = room?.game, animating=now<(game?.motionUntil??0), mine = game?.players.find((p: Any) => p.id === room?.myId), turn = game?.turn === game?.players.findIndex((p: Any) => p.id === room?.myId), call = Math.max(0, (game?.currentBet ?? 0) - (mine?.streetBet ?? 0)), minRaise = (game?.currentBet ?? 0) + (game?.minRaise ?? 10), maximum = (mine?.streetBet ?? 0) + (mine?.stack ?? 0);
 useGameAwards('holdem',game,String(room?.code)+':'+game?.hand,!animating);
    function accept(data: Any, s: Any) { if (ref.current?.code !== s.code)
        return; if (data.serverNow)
        offset.current = data.serverNow - Date.now(); setRoom((old: Any) => !old || data.version >= old.version ? data : old); }
    const hasGame = !!game;
    useEffect(() => {
        if (!hasGame) return;
        const update = () => setNow(Date.now() + offset.current);
        update();
        const timer = setInterval(update, 50);
        return () => clearInterval(timer);
    }, [hasGame]);
    useEffect(() => { if (room?.settings)
        setSettings({...room.settings,cinematic:room.settings.cinematic!==false}); const seat = room?.seats.find((p: Any) => p.id === room.myId); if (seat)
        setBuyIn(seat.buyIn ?? 1000); }, [room?.code]);
    async function load(s: Any) { const res = await fetch('/api/holdem/' + s.code, { headers: { Authorization: 'Bearer ' + s.token } }), data: Any = await res.json(); if (!res.ok)
        throw new Error(data.error ?? '同步失败'); accept(data, s); }
    useEffect(() => { const params = new URLSearchParams(location.search); if (params.has('new')) {
        setReady(true);
        return;
    } try {
        const wanted = params.get('room')?.toUpperCase(), all = JSON.parse(localStorage.getItem('th-sessions') ?? '{}'), s = wanted ? all[wanted] : null;
        if (wanted)
            setCode(wanted);
        if (s?.token) {
            ref.current = s;
            setSession(s);
        }
    }
    catch { } setReady(true); return () => { ref.current = null; }; }, []);
    useEffect(() => { if (!session)
        return; let alive = true; const poll = async () => { try {
        await load(session);
    }
    catch (e: Any) {
        if (alive)
            setError(e.message);
    } }; void poll(); const timer = setInterval(poll, 400); window.addEventListener('board-room-seat-refresh',poll);return () => { alive = false; window.removeEventListener('board-room-seat-refresh',poll);clearInterval(timer); }; }, [session]);
    useEffect(() => { if (!game?.players[game.turn]?.ai || !session || busy)
        return; const timer = setTimeout(() => void api('tick'), Math.max(0,(game?.motionUntil??0)-(Date.now()+offset.current))+500); return () => clearTimeout(timer); }, [room?.version, session, busy]);
    async function api(op: string, body: Any = {}, isNew = false) {if(room?.membership?.away&&['action','tick','next','undo','rebuy','message'].includes(op))return; if (busy || (['action','tick','next'].includes(op)&&Date.now()+offset.current<(game?.motionUntil??0)))
        return; setBusy(true); setError(''); const s = ref.current; try {
        const target = isNew && op === 'join' ? await gameRoomCode(code,'holdem') : '';
        if (isNew && op === 'join') {
            const found = JSON.parse(localStorage.getItem('th-sessions') ?? '{}')[target];
            if (found) {
                ref.current = found;
                setSession(found);
                localStorage.setItem('th-session', JSON.stringify(found));
                history.replaceState(null, '', '/holdem?room=' + found.code);
                await load(found);
                return;
            }
        }
        const path = isNew ? (op === 'join' ? '/' + target + '/join' : '') : '/' + s.code + '/' + op, res = await fetch('/api/holdem' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(!isNew ? { Authorization: 'Bearer ' + s.token } : {}) }, body: JSON.stringify(isNew ? { ...body, name } : { ...body, version: room.version, requestId: crypto.randomUUID() }) }), data: Any = await res.json();
        if (!res.ok) {
            if (res.status === 409 && s) {
                await load(s);
                if (op === 'tick')
                    return;
            }
            throw new Error(data.error ?? '操作失败');
        }
        if (isNew) {
            const next = { code: data.code, token: data.token };
            ref.current = next;
            setSession(next);
            localStorage.setItem('th-session', JSON.stringify(next));
            rememberSession('holdem', next);
            history.replaceState(null, '', '/holdem?room=' + data.code);
            setRoom(data);
        }
        else
            accept(data, s);
    }
    catch (e: Any) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }
    const visual=game?holdemPresence(game,now):null;
    const act = (action: Any) => api('action', { action });
    const pot = holdemSettlement(game).pot;
    const settled = visual?.phase === 'between' || visual?.phase === 'finished';
    const nextSeconds=settled&&game?.nextHandAt?Math.max(0,Math.ceil((game.nextHandAt-now)/1000)):null;
    const minimumLegal = Math.min(maximum, Math.max((game?.currentBet ?? 0) + 1, minRaise));
    const canRaise = !!turn && maximum > (game?.currentBet ?? 0) && !game?.raiseLocked?.includes(mine?.id);
    const canAct = !!game && !!mine && !!turn && !animating && !room?.membership?.away && !settled;
    const motion = visual?.active.find((event: Any) => event.startedAt <= now);
    const actor = game?.players[game.turn];
    const turnCopy = animating ? roundMotion[motion?.kind] ?? '动作进行中' : canAct ? '轮到你' : actor ? '等待 ' + actor.name : '等待行动';
    function leaveRoom() {
        ref.current = null;
        setSession(null);
        setRoom(null);
        localStorage.removeItem('th-session');
        history.replaceState(null, '', '/holdem?new=1');
    }
    return <main className="th-page th-club">
      <RoomMembership room={room} session={session} endpoint="/api/holdem" onRoom={setRoom} onLeave={leaveRoom}/>
      {error && <p className="th-error" role="alert">{error}</p>}
      {!game ? <HoldemLobby room={room} session={session} settings={settings} buyIn={buyIn} code={code}
        busy={busy} restoring={!ready || (!!session && !room && !error)} onRoom={setRoom} onSettings={setSettings}
        onBuyIn={setBuyIn} onCode={setCode} onCommand={api}/>
      : <>
        <section className="th-round-strip" aria-label="当前牌局">
          <div className="th-round-title"><span>第 {game.hand} 手</span><strong>{phases[visual?.phase ?? game.phase]}</strong></div>
          <div><span>盲注</span><strong>{game.smallBlind} / {game.bigBlind}</strong></div>
          <div><span>本轮下注</span><strong>{visual?.currentBet ?? game.currentBet}</strong></div>
        </section>
        <div className="th-play-area">
          <PresenceTable game={game} myId={room.myId} now={now}/>
          {settled ? <section className="th-actions th-hand-result" aria-label="本手结算">
            <div className="th-action-heading"><Spade size={18}/><h2>{visual?.phase === 'finished' ? '对局结束' : '本手结算'}</h2></div>
            <SettlementResults game={game}/>
            {nextSeconds!==null && <p className="th-next-countdown">{nextSeconds > 0 ? `${nextSeconds} 秒后发牌` : '正在发牌…'}</p>}
            {game.phase==='finished'&&<TableReplayControls room={room} session={session} endpoint="/api/holdem" onRoom={setRoom} onStart={()=>void api('rematch')} starting={busy||animating}/>} {game.phase === 'between' && <button className="th-main-button" disabled={busy || animating || room?.membership?.away} onClick={() => api('next')}>发下一手牌 <ArrowRight size={16}/></button>}
            {visual?.phase === 'finished' && <RoomSeatActions room={room} seat={room.seats.find((seat: Any) => seat.id === room.myId)}
              session={session} endpoint="/api/holdem" onRoom={setRoom} disabled={busy || animating}/>}
          </section> : <section className="th-actions th-decision" data-acting={canAct || undefined} aria-label="本轮操作">
            <div className="th-action-heading" aria-live="polite"><Spade size={18}/><h2>{turnCopy}</h2></div>
            {canAct && <WagerControls key={game.hand + ':' + game.currentBet + ':' + maximum} toCall={call}
              stack={mine.stack} currentBet={game.currentBet} minimum={minimumLegal} maximum={maximum}
              bigBlind={game.bigBlind} pot={pot} canRaise={canRaise} busy={busy} onAction={act}/>}
          </section>}
        </div>
      </>}
 {game && <details className="th-bankroll-panel"><summary><Coins size={16}/>筹码与时间牌</summary><div className="th-bankroll-controls">{mine && <ActionClock game={game} player={mine} now={now} large/>}<label>补入虚拟筹码<input type="number" min="1" max="10000000" value={rebuy} onChange={e => setRebuy(Number(e.target.value))}/></label><button disabled={busy || animating || !Number.isSafeInteger(rebuy) || rebuy < 1} onClick={() => api('rebuy', { amount: rebuy })}>{settled ? '确认补码' : '申请补码 · 下手到账'}</button></div><details><summary>全桌筹码账本</summary><table><thead><tr><th>玩家</th><th>累计带入</th><th>手边</th><th>待入</th><th>{settled ? '本桌净变化' : '账面变化（含本手投入）'}</th></tr></thead><tbody>{game.players.map((p: Any) => { const presented=visual?.players.find((q:Any)=>q.id===p.id)??p; const net = presented.stack + (p.pendingBuyIn ?? 0) + (settled ? 0 : presented.contribution) - (p.totalBuyIn ?? 1000); return <tr key={p.id}><th>{p.name}</th><td>{p.totalBuyIn ?? 1000}</td><td>{presented.stack}</td><td>{p.pendingBuyIn ?? 0}</td><td className={net >= 0 ? 'positive' : 'negative'}>{net > 0 ? '+' : ''}{net}</td></tr>; })}</tbody></table></details></details>}
 {game && <details className="th-log game-history"><summary>牌局记录</summary><div>{[...game.log].filter((x:Any)=>settled||x.hand!==game.hand||!x.text.startsWith('本手结算：')).reverse().map((x: Any, i: number) => <p key={i}><small>第 {x.hand} 手</small> {x.text.replace(/（(短额)?全下）(?=。$)/, (_label: string, short: string | undefined) => '（' + ALL_IN_LABEL + (short ? ' · 短额' : '') + '）')}</p>)}</div></details>}</main>;
}
