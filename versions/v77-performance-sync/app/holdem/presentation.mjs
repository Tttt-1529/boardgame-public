import {ease, lerp} from '../../engine/holdem/presence.mjs';

export const ALL_IN_LABEL = 'ALL in';

const rankNames = ['高牌', '一对', '两对', '三条', '顺子', '同花', '葫芦', '四条', '同花顺'];

export function holdemHandName(score) {
  return score[0] === 8 && score[1] === 14 ? '皇家同花顺' : rankNames[score[0]] ?? '最佳五张';
}

export function cardFlightPose(from, to, t, spin) {
  const mix = (a, b) => a + (b - a) * t;
  // Brisk release, a short lift, then a straight slide into the slot.
  const travel = 1 - (1 - t) ** 2.15;
  const lift = Math.sin(Math.PI * t) * Math.min(23, Math.hypot(to.x - from.x, to.y - from.y) * .13);
  return {
    x: from.x + (to.x - from.x) * travel,
    y: from.y + (to.y - from.y) * travel - lift,
    w: mix(from.w, to.w),
    h: mix(from.h, to.h),
    angle: spin * (1 - travel),
  };
}

export function dealerDockPosition({width, height}, dock, obstacles) {
  const left = 8 - dock.left;
  const right = width - 8 - dock.right;
  const top = 8 - dock.top;
  const bottom = height - 8 - dock.bottom;
  const preferredX = width / 2;
  const preferredY = height * .34;
  const xs = [preferredX, left, right];
  const ys = [preferredY, top, bottom];
  for (const obstacle of obstacles) {
    xs.push(obstacle.left - dock.right, obstacle.right - dock.left);
    ys.push(obstacle.top - dock.bottom, obstacle.bottom - dock.top);
  }
  let nearest = null;
  let distance = Infinity;
  for (const x of xs) for (const y of ys) {
    if (x < left || x > right || y < top || y > bottom) continue;
    if (obstacles.some(o => x + dock.right > o.left && x + dock.left < o.right &&
      y + dock.bottom > o.top && y + dock.top < o.bottom)) continue;
    const candidate = (x - preferredX) ** 2 + (y - preferredY) ** 2;
    if (candidate < distance) {
      nearest = {x, y};
      distance = candidate;
    }
  }
  return nearest;
}

export function foldCardPose(source, center, muck, pose, f, index) {
  const gather = ease((f - .24) / .16);
  const slide = ease((f - .48) / .28);
  const turn = ((pose.angle + 540) % 360) - 180;
  const angle = lerp((turn + index * 5) * gather, 6 + (index ? 5 : -4), slide);
  const radians = angle * Math.PI / 180;
  const spread = (index - .5) * Math.min(8, source.w * .16);
  const fanX = Math.cos(radians) * spread;
  const fanY = Math.sin(radians) * spread;
  return {
    x: pose.card.x + lerp(lerp(source.x - center.x, fanX, gather), index * 2 - 1, slide),
    y: pose.card.y + lerp(lerp(source.y - center.y, fanY, gather), -index * 1.6, slide) - Math.sin(slide * Math.PI) * 7,
    w: lerp(source.w, muck.cardWidth || muck.w, slide),
    h: lerp(source.h, muck.cardHeight || muck.h, slide),
    angle,
  };
}
