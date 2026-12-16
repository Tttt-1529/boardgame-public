import {sideBoardEnabled} from './side-board-scope.mjs';
import {ground,groundXY} from './movement.mjs';
export const BOARD_UNIT=.031;
export const LEGACY_PITCH=Math.atan2(29,19)*180/Math.PI;
export const ANGEL_TRACK_PITCH=44;
export const ANGEL_ROUTE_PITCH=53;
const sine=d=>Math.sin(d*Math.PI/180);
const cosine=d=>Math.cos(d*Math.PI/180);
const BASE_SIN=sine(LEGACY_PITCH);
export const cameraIntent=(game,reduced=false,overhead=false)=>sideBoardEnabled(game?.mapId)
 ?overhead||!reduced&&['route','robot'].includes(game.pending?.kind)?ANGEL_ROUTE_PITCH:ANGEL_TRACK_PITCH:LEGACY_PITCH;
export function framing(pitch){
 return {sin:sine(pitch),cos:cosine(pitch),down:pitch>=ANGEL_TRACK_PITCH&&pitch<=ANGEL_ROUTE_PITCH?12*(ANGEL_ROUTE_PITCH-pitch)/(ANGEL_ROUTE_PITCH-ANGEL_TRACK_PITCH):0};
}
// The legacy authored world is kept in place. Only the camera and screen tracing change.
// Ortho axes: camera is placed above +Z, with zero azimuth, and uses full 1100×740 board frame.
export function worldTile(t){
 const [x,y]=groundXY(t);return [(x-550)*BOARD_UNIT,(y-370)*BOARD_UNIT/BASE_SIN];
}
export function projectFlat(x,y,elevation=0,pitch=LEGACY_PITCH){
 const f=framing(pitch);
 return [x,370+f.down+(y-370)*f.sin/BASE_SIN-elevation*f.cos/BOARD_UNIT];
}
export function projectTile(t,pitch=LEGACY_PITCH,above=0){
 const [x,y]=groundXY(t);return projectFlat(x,y,ground(t)+above,pitch);
}
