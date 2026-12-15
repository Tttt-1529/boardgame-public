export const BALLOT_TIMING={shuffle:1200,fan:800,flip:600,read:2000,pull:400,verdict:2000,total:7000,verdictAt:5000,pullAt:4600};
export const ballotStage=(elapsed)=>elapsed<1200?'shuffle':elapsed<2000?'fan':elapsed<2600?'flip':elapsed<4600?'read':elapsed<5000?'pull':'verdict';
