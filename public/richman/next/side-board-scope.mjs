export const atlasEnabled=id=>['cloud','knight','water','deepsea','candy','toys'].includes(id);
// Only maps with a verified separate mesh and hit projection may opt in.
export const sideBoardEnabled=id=>id==='angel'||id==='harbor'||id==='ridge'||id==='snow'||id==='mountain'||id==='mechanic'||id==='desert'||id==='sleepless'||atlasEnabled(id);
