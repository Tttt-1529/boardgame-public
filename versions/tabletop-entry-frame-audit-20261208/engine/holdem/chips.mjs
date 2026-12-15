// A visual bank: every displayed chip has a denomination, and the sum is exact.
export function chipBreakdown(amount){
 if(!Number.isSafeInteger(amount)||amount<0)throw new RangeError('筹码数量无效');
 const denominations=amount<1500?[100,25,5,1]:[500,100,25,5,1];
 let remaining=amount;
 const chips=[];
 for(const value of denominations){const count=Math.floor(remaining/value);for(let i=0;i<count;i++)chips.push(value);remaining%=value;}
 return chips;
}

export function chipStacks(amount){
 const chips=chipBreakdown(amount),stacks=[];
 for(const value of chips){
  const last=stacks.at(-1);
  if(last?.value===value)last.count++;
  else stacks.push({value,count:1});
 }
 return stacks;
}
