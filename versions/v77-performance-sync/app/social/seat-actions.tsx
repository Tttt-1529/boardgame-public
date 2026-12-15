import type {ReactNode} from 'react';

export function SeatActionBadge({action,label,number}: {action:'claw'|'poison'|'target';label:string;number?:ReactNode}){
 return <span className={'seat-action-badge '+(action==='claw'?'wolf-claw':'seat-badge-'+action)} role="img" aria-label={label} title={label}>
  <svg viewBox="0 0 24 24" aria-hidden="true">
   {action==='claw'?<path d="M3 18c3-3 4-9 8-13-1 6-1 12-6 15Zm7 1c3-3 3-10 8-16-1 7-1 14-6 18Zm7 0c2-3 3-8 6-12-1 6-1 11-4 14Z"/>:
    action==='poison'?<><path d="M9 3h6m-5 0v6l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M7 14h10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><circle cx="11" cy="17" r="1" fill="currentColor"/></>:
    <path d="m6 12 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>}
  </svg>
  {number!==undefined&&<b>{number}</b>}
 </span>;
}
