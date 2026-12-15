import {buildCreature as previous} from './creatures-v51.mjs';import {polishFirstGroup} from './group-one-polish.mjs';
export function buildCreature(id,revision=9){const m=previous(id,8);return revision>=9?polishFirstGroup(m):m;}
