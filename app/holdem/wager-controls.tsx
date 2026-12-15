'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Minus, Plus, X } from 'lucide-react';
import { ALL_IN_LABEL } from './presentation.mjs';

const potSizes = [
  { label: '1/3 池', fraction: 1 / 3 },
  { label: '半池', fraction: 1 / 2 },
  { label: '满池', fraction: 1 },
  { label: '1.5 倍池', fraction: 1.5 },
];

type Props = {
  toCall: number;
  stack: number;
  currentBet: number;
  minimum: number;
  maximum: number;
  bigBlind: number;
  pot: number;
  canRaise: boolean;
  busy: boolean;
  onAction: (action: {type: 'fold' | 'check' | 'call' | 'raise'; to?: number}) => void;
};

export function WagerControls({
  toCall, stack, currentBet, minimum, maximum, bigBlind, pot, canRaise, busy, onAction,
}: Props) {
  const composer = useId();
  const allInButton = useRef<HTMLButtonElement>(null);
  const confirmPanel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [confirmAllIn, setConfirmAllIn] = useState(false);
  useEffect(() => {
    if (confirmAllIn) confirmPanel.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [confirmAllIn]);
  const call = Math.min(toCall, stack);
  const allInCall = toCall > 0 && stack <= toCall;
  const amount = draft === null ? minimum : Number(draft);
  const valid = draft !== '' && Number.isSafeInteger(amount) && amount >= minimum && amount <= maximum;
  const canSubmitRaise = valid && amount < maximum && !confirmAllIn;
  const exactOnly = minimum === maximum;
  const clamp = (value: number) => Math.max(minimum, Math.min(maximum, value));
  const setAmount = (value: number) => {
    setDraft(String(clamp(value)));
    setConfirmAllIn(false);
  };
  const stepFrom = draft === '' ? minimum : clamp(amount);
  const changeSize = (direction: number) => setAmount(stepFrom + direction * bigBlind);
  const callLabel = toCall === 0 ? '过牌' : '跟注';

  return <>
    <div className="th-primary-actions" role="group" aria-label="下注操作">
      <button type="button" className="th-fold" disabled={busy || toCall === 0}
        onClick={() => onAction({type: 'fold'})}><X size={15} aria-hidden="true"/>弃牌</button>
      <button type="button" className="th-main-button th-match" disabled={busy}
        onClick={() => onAction({type: toCall === 0 ? 'check' : 'call'})}>
        <Check size={15} aria-hidden="true"/><span>{callLabel}</span>{toCall > 0 && <strong>{call}</strong>}{allInCall && <small className="th-all-in-call">{ALL_IN_LABEL}</small>}
      </button>
      <button type="button" className="th-open-wager" disabled={busy || !canRaise}
        aria-expanded={canRaise && open} aria-controls={canRaise ? composer : undefined} onClick={() => {
          setOpen(!open);
          setConfirmAllIn(false);
        }}>
        加注 <ChevronDown size={14} aria-hidden="true"/>
      </button>
    </div>
    {canRaise && <form id={composer} className="th-raise-panel" hidden={!open} onSubmit={event => {
      event.preventDefault();
      if (canSubmitRaise && !busy) onAction({type: 'raise', to: amount});
    }}>
      {exactOnly ? <div className="th-wager-only"><span>{ALL_IN_LABEL}</span><strong>{maximum}</strong></div> : <>
        <div className="th-wager-heading">
          <label htmlFor={composer + '-amount'}>加注至</label>
          <small id={composer + '-range'}>{minimum}–{maximum}</small>
        </div>
        <div className="th-wager-stepper">
          <button type="button" aria-label={'减 ' + bigBlind} disabled={busy || stepFrom <= minimum} onClick={() => changeSize(-1)}><Minus size={19}/></button>
          <input id={composer + '-amount'} name="raiseTo" inputMode="numeric" type="text" autoComplete="off"
            aria-describedby={composer + '-range'} aria-invalid={draft !== '' && !valid || undefined}
            value={draft ?? minimum} disabled={busy} onChange={event => {
              if (/^\d*$/.test(event.target.value)) {
                setDraft(event.target.value);
                setConfirmAllIn(false);
              }
            }} onFocus={event => event.target.select()}/>
          <button type="button" aria-label={'加 ' + bigBlind} disabled={busy || stepFrom >= maximum} onClick={() => changeSize(1)}><Plus size={19}/></button>
        </div>
        <div className="th-pot-presets" role="group" aria-label="按底池加注">
          {potSizes.map(size => <button type="button" key={size.label}
            disabled={busy} onClick={() => setAmount(currentBet + Math.round((pot + toCall) * size.fraction))}>{size.label}</button>)}
        </div>
      </>}
      <div className="th-raise-footer" data-only={exactOnly || undefined}>
        {!exactOnly && <button type="submit" className="th-main-button" disabled={busy || !canSubmitRaise}>确认加注</button>}
        <button type="button" ref={allInButton} className="th-all-in" aria-expanded={confirmAllIn} aria-controls={composer + '-all-in'}
          disabled={busy} onClick={() => setConfirmAllIn(!confirmAllIn)}>{ALL_IN_LABEL}</button>
      </div>
      <div ref={confirmPanel} id={composer + '-all-in'} className="th-all-in-confirm" hidden={!confirmAllIn} role="group" aria-label={'确认 ' + ALL_IN_LABEL}>
        {!exactOnly && <div className="th-wager-only"><span>{ALL_IN_LABEL}</span><strong>{maximum}</strong></div>}
        <div className="th-all-in-actions">
          <button type="button" disabled={busy} onClick={() => {
            setConfirmAllIn(false);
            allInButton.current?.focus();
          }}>取消</button>
          <button type="button" className="th-all-in" disabled={busy}
            onClick={() => onAction({type: 'raise', to: maximum})}>确认 {ALL_IN_LABEL}</button>
        </div>
      </div>
    </form>}
  </>;
}
