import test from 'node:test';
import assert from 'node:assert/strict';
import {cardArtKey,cardFaceLayout} from '../engine/holdem/card-art.mjs';

test('each French-suited card maps to a distinct traditional vector card',()=>{
 const suits=['♠','♥','♣','♦'],ranks=['A','2','3','4','5','6','7','8','9','T','J','Q','K'];
 const keys=suits.flatMap(suit=>ranks.map(rank=>cardArtKey(rank+suit)));
 assert.equal(keys.length,52);
 assert.equal(new Set(keys).size,52);
 assert.deepEqual([cardArtKey('A♠'),cardArtKey('T♥'),cardArtKey('Q♦')],['Sa','H10','Dq']);
 assert.equal(cardArtKey('10♥'),cardArtKey('T♥'));
 assert.throws(()=>cardArtKey('0♣'),RangeError);
});

test('clean card artwork preserves rank, suit, colour and exact numeric pip counts',()=>{
 for(const suit of ['♠','♥','♣','♦'])for(let rank=2;rank<=10;rank++){
  const face=cardFaceLayout(rank+suit);assert.equal(face.pips.length,rank);assert.equal(face.rank,String(rank));
  assert.equal(face.red,suit==='♥'||suit==='♦');assert.equal(face.court,false);
 }
 assert.deepEqual(cardFaceLayout('T♥'),cardFaceLayout('10♥'));
 for(const rank of ['J','Q','K'])assert.equal(cardFaceLayout(rank+'♣').court,true);
 assert.equal(cardFaceLayout('A♠').pips.length,1);
});
