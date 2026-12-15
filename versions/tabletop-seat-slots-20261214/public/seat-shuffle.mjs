// Independent uniform draws; identity and controller fields move with each seat.
export function shuffleSeats(seats){const result=[...seats];for(let i=result.length-1;i>0;i--){const bound=Math.floor(4294967296/(i+1))*(i+1);let n;do{n=crypto.getRandomValues(new Uint32Array(1))[0];}while(n>=bound);const j=n%(i+1);[result[i],result[j]]=[result[j],result[i]];}return result;}
