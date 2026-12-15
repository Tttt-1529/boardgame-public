import * as T from './vendor/three.module.min.js';

const materials = new Map();
const sphere = new T.SphereGeometry(1, 16, 12);
const box = new T.BoxGeometry(1,1,1);
const cylinder = new T.CylinderGeometry(1,1,1,14);
const cone = new T.ConeGeometry(1,1,12);
const ring = new T.TorusGeometry(1,.045,6,32);
function surface(color){
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({color,roughness:.78}));
  return materials.get(color);
}
export function group(parent,x=0,y=0,z=0){
  const node = new T.Group();
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}
function mesh(geometry,parent,color,x,y,z,sx,sy,sz){
  const node = new T.Mesh(geometry,surface(color));
  node.position.set(x,y,z);
  node.scale.set(sx,sy,sz);
  parent.add(node);
  return node;
}
export const ball = (...args) => mesh(sphere,...args);
export const block = (...args) => mesh(box,...args);
export const tube = (...args) => mesh(cylinder,...args);
export const spike = (...args) => mesh(cone,...args);
export const hoop = (...args) => mesh(ring,...args);
