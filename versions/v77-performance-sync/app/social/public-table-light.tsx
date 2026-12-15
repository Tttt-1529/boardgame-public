const publicTableBeats:Record<string,Record<string,string>>={
 werewolf:{speech:'council','day-vote':'vote','election-vote':'vote'},
 avalon:{propose:'quest','team-vote':'vote','quest-vote':'quest'},
 'cheese-thief':{discussion:'council',accuse:'vote'},
 werewords:{guess:'riddle','word-discussion':'council','word-vote':'vote'},
};

export function PublicTableLight({kind,mood,phase}:{kind:string;mood:string;phase:string}){
 const beat=publicTableBeats[kind]?.[phase]??mood;
 return <div className="public-table-light" key={beat} data-mood={mood} data-beat={beat} aria-hidden="true"><i/><i/><i/></div>;
}
