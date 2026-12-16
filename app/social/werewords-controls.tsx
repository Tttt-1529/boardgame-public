import {useEffect,useState} from 'react';
import {RoleArt} from './role-art-v6';
import './werewords-controls.css';

const ANSWERS = [
  ['yes','✓','是'], ['no','✕','否'], ['maybe','?','不确定'],
  ['close','≈','接近'], ['far','!','离大谱'], ['correct','★','猜对了'],
] as const;

export function JudgmentChips({game,id,editIndex,onEdit}:any) {
  const rows = game.answers?.filter((row:any)=>row.id===id) ?? [];
  if (!rows.length) return null;
  return <div className="words-judgment-chips" aria-label="这位玩家收到的判词">
    {rows.map((row:any)=>{
      const mark = ANSWERS.find(([key])=>key===row.answer);
      if (!mark) return null;
      const label = '第'+row.round+'轮 · '+mark[2];
      const className = 'words-judgment '+row.answer;
      return onEdit && row.round===game.questionRound
        ? <button type="button" key={row.index} className={className} title={label+'，点击改判'} aria-label={label+'，点击改判'} aria-pressed={editIndex===row.index} onClick={()=>onEdit(row.index)}>{mark[1]}</button>
        : <span key={row.index} className={className} role="img" aria-label={label} title={label}>{mark[1]}</span>;
    })}
  </div>;
}

export default function WerewordsControls({game,id,busy,act,pn,seatNo,clock,editIndex,onEdit,selected}:any) {
  const [custom,setCustom] = useState('');
  const [word,setWord] = useState('');
  // In a fast same-room replay React can keep this component alive across deals.
  // The next mayor must never inherit an editable word from the preceding deal.
  useEffect(()=>{setCustom('');setWord('');},[game.createdAt,game.mayor]);

  const mayor = id === game.mayor;
  const timed = game.wordsVersion>=32;
  const stage = 'words-controls'+(timed?' words-table-stage':'');
  const seconds = game.deadline ? Math.max(0,Math.ceil((game.deadline-clock)/1000)) : null;
  const button = (label:string,action:any,disabled=false) => <button type="button" disabled={busy||disabled} onClick={()=>void act(action)}>{label}</button>;
  switch (game.phase) {
    case 'mayor-setup':
      return <section className={stage}><strong>{seatNo(game.mayor)}号 {pn(game.mayor)} 翻开市长牌</strong>{timed&&<div className="words-mayor-card"><RoleArt kind="werewords" role="mayor"/></div>}{mayor&&<div className="social-buttons">{button('担任市长',{type:'keep-mayor'})}{button('征询交换身份',{type:'offer-mayor'})}</div>}</section>;
    case 'mayor-offer':
      return <section className={stage}><strong>愿意与市长交换身份吗？</strong><p>多人报名时，最高点数者接任；并列最高者重掷。{seconds}秒</p>{!mayor&&!game.volunteered&&<div className="social-buttons">{button('报名',{type:'volunteer-mayor',yes:true})}{button('不报名',{type:'volunteer-mayor',yes:false})}</div>}<small>已报名：{game.volunteers.map(pn).join('、')||'暂无'}</small></section>;
    case 'mayor-dice':
      return <section className={stage}><strong>掷骰决定市长</strong><div className="words-mayor-dice" key={game.eventSeq}>{game.mayorDice?.map((row:any)=><div key={row.id}><b aria-label={row.value+'点'}>{'⚀⚁⚂⚃⚄⚅'[row.value-1]}</b><span>{pn(row.id)} · {row.value}点</span></div>)}</div></section>;
    case 'choose-word':
      if (!mayor) return <section className={stage}><strong>市长正在选择魔法词</strong>{seconds!==null&&<time>{seconds} 秒</time>}</section>;
      return <section className={stage}>
        <strong>选择魔法词</strong>{seconds!==null&&<time>{seconds} 秒</time>}
        <div className="social-buttons">{game.wordOptions.map((choice:string)=><button type="button" key={choice} disabled={busy||seconds===0} onClick={()=>void act({type:'word',word:choice})}>{choice}</button>)}</div>
        {game.wordBank&&<div className="social-buttons"><select aria-label="词库" value={word} onChange={e=>setWord(e.target.value)}><option value="">查看词库</option>{game.wordBank.map((entry:string)=><option value={entry} key={entry}>{entry}</option>)}</select>{button('使用词库选词',{type:'word',word},!word)}</div>}
        <form className="words-custom-word" onSubmit={e=>{e.preventDefault();if(!busy&&seconds!==0&&custom.trim())void act({type:'word',word:custom.trim()});}}>
          <input aria-label="自定义词语" maxLength={32} value={custom} onChange={e=>setCustom(e.target.value)} placeholder="输入自定义魔法词"/>
          <button type="submit" disabled={busy||seconds===0||!custom.trim()}>确认选词</button>
        </form>
      </section>;
    case 'guess':
    case 'question-review': {
      const checking = game.phase==='question-review';
      const editing = !!editIndex && game.answers.some((row:any)=>row.index===editIndex&&row.round===game.questionRound);
      const guessed = game.answers.some((row:any)=>row.round===game.questionRound&&row.answer==='correct');
      const remaining = Object.values(game.questionLeft as Record<string,number>).reduce((sum,n)=>sum+n,0);
      return <section className={stage}>
        <strong>{checking?'本轮判词复核':seatNo(game.questioner)+'号 '+pn(game.questioner)+' 提问'}</strong>
        <small>{timed&&'逆时针 · '}第{game.questionRound}轮 · 全桌剩余{remaining}次{mayor?'':' · 你剩余'+game.questionLeft[id]+'次'} · {seconds}秒</small>
        {mayor&&<><p>{editing?'为选中的判词改判':'魔法词：'+game.word}</p>
          {(!checking||editing)&&<div className="words-answer-palette">{ANSWERS.map(([answer,glyph,label])=><button type="button" key={answer} className={'words-answer '+answer} disabled={busy} onClick={()=>void act(editing?{type:'revise-answer',index:editIndex,answer}:{type:'answer',answer}).then((result:any)=>{if(result)onEdit(null);})}><b>{glyph}</b>{label}</button>)}</div>}
          <small>点击玩家牌前本轮的判词可改判。</small>
          <div className="social-buttons">{editing&&<button type="button" onClick={()=>onEdit(null)}>取消改判</button>}{checking&&button(guessed?'确认猜对，开始发言':remaining?'继续问答':'结束问答',{type:'next-questions'})}</div>
        </>}
      </section>;
    }
    case 'find-seer':
      return <section className={stage}><strong>狼人亮牌 · 刺杀先知</strong><small>{seconds}秒</small>
        {game.canAccuse&&<><p>{game.killMismatch?'请统一目标，否则刺杀无效。':'点选头像标记刀口，至少两名狼人须选中同一目标。'}</p>{game.hasAccused?<small>已确认，等待结算</small>:<div className="social-buttons">{button('确认刀口',{type:'confirm-target'},!game.wolfChoices?.[id])}{button('弃刀',{type:'confirm-target',skip:true})}</div>}</>}
      </section>;
    case 'word-vote':
      return <section className={stage}><strong>指认狼人</strong><small>已投 {game.votedCount}/{game.players.length-1} · {seconds}秒</small>{!mayor&&!game.hasVoted&&<div className="social-buttons"><span>{selected?pn(selected):'点头像选择'}</span>{button('确认指认',{type:'target',target:selected},!selected)}{button('弃票',{type:'target',target:null})}</div>}</section>;
    default:
      return null;
  }
}
