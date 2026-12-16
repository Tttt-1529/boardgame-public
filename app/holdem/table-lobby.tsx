'use client';
import { useEffect, useRef, type FormEvent } from 'react';
import { ArrowRight, ChevronDown, Coins, Plus, Settings2, Users } from 'lucide-react';
import {WaitingRoom} from '../room-waiting';
import { Card, Chips } from './table-art';
import { ALL_IN_LABEL } from './presentation.mjs';

const blindFields = [
  { key: 'smallBlind', label: '小盲', min: 1, max: 1000000 },
  { key: 'bigBlind', label: '大盲', min: 1, max: 1000000 },
] as const;
const clockFields = [
  { key: 'thinkSeconds', label: '行动时限（秒）', min: 5, max: 3600 },
  { key: 'timeCards', label: '时间牌（张）', min: 0, max: 100 },
  { key: 'timeCardSeconds', label: '每张延时（秒）', min: 5, max: 600 },
] as const;
type Settings = Record<(typeof blindFields | typeof clockFields)[number]['key'], number>;
type Props = {
  room: any;
  session: any;
  settings: Settings;
  buyIn: number;
  code: string;
  busy: boolean;
  restoring: boolean;
  onRoom: (room: any) => void;
  onSettings: (settings: Settings) => void;
  onBuyIn: (amount: number) => void;
  onCode: (code: string) => void;
  onCommand: (operation: string, body?: object, newRoom?: boolean) => void;
};
export const holdemRoomCode = /^(?:TH[A-F0-9]{6}|[0-9]{6,9})$/;

export function HoldemLobby({
  room, session, settings, buyIn, code, busy, restoring,
  onRoom, onSettings, onBuyIn, onCode, onCommand,
}: Props) {
  const host = room?.host === room?.myId;
  const join=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    const target=new URLSearchParams(location.search).get('room')?.toUpperCase()??'';
    if(holdemRoomCode.test(target)&&join.current)join.current.open=true;
  },[]);
  const blocked = busy || restoring;
  const validBuyIn = Number.isSafeInteger(buyIn) && buyIn >= 1 && buyIn <= 10000000;
  const validSettings = settings.smallBlind <= settings.bigBlind && [...blindFields, ...clockFields].every(field => {
    const value = settings[field.key];
    return Number.isSafeInteger(value) && value >= field.min && value <= field.max;
  });
  const buyInField = (label: string) => (
    <label className="th-field">{label}
      <input type="number" min="1" max="10000000" value={buyIn || ''} onChange={e => onBuyIn(Number(e.target.value))} required/>
    </label>
  );
  const settingFields = (fields: typeof blindFields | typeof clockFields) => fields.map(field => (
    <label className="th-field" key={field.key}>{field.label}
      <input type="number" min={field.min} max={field.max} value={settings[field.key]}
        onChange={e => onSettings({...settings, [field.key]: Number(e.target.value)})} required/>
    </label>
  ));
  const invalidBlinds = settings.smallBlind > settings.bigBlind;
  const blindHint = invalidBlinds && <p className="th-settings-hint" role="status">小盲不能大于大盲</p>;
  const options = (
    <details className="th-clock-settings">
      <summary><Settings2 size={16}/>计时设置 <ChevronDown size={15}/></summary>
      <div className="th-form-fields">{settingFields(clockFields)}</div>
    </details>
  );
  const submit = (fn: () => void) => (event: FormEvent) => {event.preventDefault(); fn();};
  return <section className="th-room-lobby" aria-label={room ? '等候室' : '创房或加入'}>
    {!room ? <>
      <header className="th-lobby-hero">
        <div>
          <span className="th-lobby-format"><Users size={15}/>2–8 人 <i/> 无限注 <i/> 虚拟筹码</span>
          <h1>德州扑克</h1>
        </div>
        <div className="th-lobby-props" aria-hidden="true">
          <Card value="A♠"/><Card value="K♥"/><Card back/><Chips amount={180} compact/>
        </div>
      </header>
      <div className="th-lobby-columns">
        <form className="th-lobby-panel" onSubmit={submit(() => {
          if (!blocked && validBuyIn && validSettings) onCommand('create', {settings, buyIn}, true);
        })}>
          <h2>开桌</h2>
          <div className="th-form-fields">{buyInField('初始带入')}{settingFields(blindFields)}</div>{blindHint}
          {options}
          <button className="th-main-button" disabled={blocked || !validBuyIn || !validSettings}>创建房间 <ArrowRight size={17}/></button>
        </form>
        <details className="th-lobby-panel room-join" ref={join}><summary>加入房间</summary><form className="th-join-panel" onSubmit={submit(() => {
          if (!blocked && validBuyIn && holdemRoomCode.test(code)) onCommand('join', {buyIn}, true);
        })}>
          <label className="th-field">房间号
            <input aria-label="房间号" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="六位数字房号" maxLength={10} value={code} onChange={e => onCode(e.target.value.trim().toUpperCase())} required/>
          </label>
          <div className="th-join-footer"><span><Coins size={15}/>带入 {buyIn || '—'}</span><button disabled={blocked || !validBuyIn || !holdemRoomCode.test(code)}>确认加入</button></div>
        </form></details>
      </div>
      <details className="th-lobby-rules">
        <summary>玩法</summary>
        <p>从两张底牌和五张公共牌中选出最佳五张。{ALL_IN_LABEL} 时按投入分配主池与边池，无人跟注的部分原数退回。</p>
        <p>行动超时会自动使用时间牌。时间牌用尽后，能过牌则过牌，否则弃牌。</p>
      </details>
    </> : <WaitingRoom game="holdem" room={room} session={session} endpoint="/api/holdem" onRoom={onRoom} busy={busy} heading="牌桌设置" detail={seat=>"带入 "+(seat.buyIn??1000)}>
        {host ? <form onSubmit={submit(() => {
          if (!busy && validSettings) onCommand('configure', {settings});
        })}>
          <div className="th-form-fields">{settingFields(blindFields)}</div>{blindHint}
          {options}
          <button disabled={busy || !validSettings}>保存设置</button>
        </form> : <dl className="th-table-summary">
          <div><dt>盲注</dt><dd>{room.settings?.smallBlind ?? 10} / {room.settings?.bigBlind ?? 20}</dd></div>
          <div><dt>行动时限</dt><dd>{room.settings?.thinkSeconds ?? 60} 秒</dd></div>
          <div><dt>时间牌</dt><dd>{room.settings?.timeCards ?? 10} 张 × {room.settings?.timeCardSeconds ?? 30} 秒</dd></div>
        </dl>}
        <form className="th-own-buy-in" onSubmit={submit(() => {
          if (!busy && validBuyIn) onCommand('buy-in', {amount: buyIn});
        })}>{buyInField('我的带入')}<button disabled={busy || !validBuyIn}>确认带入</button></form>
{host && <div className="th-lobby-start">
          <button type="button" disabled={busy || room.seats.length >= 8} onClick={() => onCommand('configure', {addAI: 'professional'})}><Plus size={16}/>添加职业电脑</button>
          <button className="th-main-button" type="button" disabled={busy || !validSettings || room.membership?.canStart === false || room.seats.length < 2} onClick={() => onCommand('start', {settings})}>开始对局 <ArrowRight size={17}/></button>
        </div>}
    </WaitingRoom>}
  </section>;
}
