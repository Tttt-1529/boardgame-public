import {T,C} from './anatomy.mjs';
const textures=new Map(),materials=new Map();
const fract=x=>x-Math.floor(x);
function maps(type){
 if(textures.has(type))return textures.get(type);
 const n=128,height=new Float32Array(n*n),data=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const noise=fract(Math.sin(x*127.1+y*311.7)*43758.5453);
  height[x+y*n]=type==='cloth'?(Math.sin(x*Math.PI/2)*.4+Math.sin(y*Math.PI/2)*.4+noise*.2):type==='fur'?Math.sin(x*.35+Math.sin(y*.12))*Math.sin(y*.07)*.25+noise*.25:type==='stone'?noise*.8+Math.sin(x*.19)*Math.cos(y*.16)*.5:noise*.3;
 }
 const strength=({cloth:.24,fur:.18,stone:.70,skin:.10,shell:.13,wet:.05,metal:.05,ceramic:.035,leather:.20})[type]??.035;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=height[(x+1)%n+y*n]-height[(x+n-1)%n+y*n],dy=height[x+(y+1)%n*n]-height[x+(y+n-1)%n*n],normal=new T.Vector3(-dx*strength,-dy*strength,1).normalize(),i=(x+y*n)*4;
  data[i]=Math.round((normal.x*.5+.5)*255);data[i+1]=Math.round((normal.y*.5+.5)*255);data[i+2]=Math.round((normal.z*.5+.5)*255);data[i+3]=255;
  rough[i]=255;rough[i+1]=Math.round(225+height[x+y*n]*22);rough[i+2]=255;rough[i+3]=255;
 }
 const normal=new T.DataTexture(data,n,n),roughness=new T.DataTexture(rough,n,n);
 for(const map of [normal,roughness]){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(type==='cloth'?3:2,type==='cloth'?5:3);map.needsUpdate=true;map.name='内置'+type+'微表面';}
 const result={normal,roughness};textures.set(type,result);return result;
}
export function surface(type,color,vertexColors=false){
 color=C[color]??color;const key=type+color+vertexColors;if(materials.has(key))return materials.get(key);
 const settings={skin:{roughness:.66,clearcoat:.025},cloth:{roughness:.92,sheen:.48,sheenRoughness:.9},fur:{roughness:.94,sheen:.7,sheenRoughness:.8},wet:{roughness:.24,clearcoat:.65,clearcoatRoughness:.16},shell:{roughness:.40,clearcoat:.30},metal:{roughness:.28,metalness:.70},ceramic:{roughness:.28,clearcoat:.50},leather:{roughness:.58,clearcoat:.10},eye:{roughness:.18,clearcoat:.8},enamel:{roughness:.29,clearcoat:.25},glass:{roughness:.16,clearcoat:.9},stone:{roughness:.96},paper:{roughness:.92}}[type]??{roughness:.64};
 const m=new T.MeshPhysicalMaterial({color,metalness:0,...settings,vertexColors});m.name=type+' / '+color;
 if(['skin','cloth','fur','wet','shell','metal','ceramic','leather','stone'].includes(type)){const tex=maps(type);m.normalMap=tex.normal;m.roughnessMap=tex.roughness;}
 if(settings.sheen)m.sheenColor=new T.Color(color).lerp(new T.Color('#fff5e1'),.25);
 materials.set(key,m);return m;
}
export function ensureUV(g){
 if(g.attributes.uv)return;g.computeBoundingBox();const box=g.boundingBox,size=box.getSize(new T.Vector3()),p=g.attributes.position,uv=[];
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);uv.push(Math.atan2(x,z)/(Math.PI*2)+.5,(y-box.min.y)/(size.y||1));}
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
}
export function classify(name,id){
 if(/眼白|瞳孔|虹膜|眼球|眼部高光|长瞳/.test(name))return 'eye';
 if(/牙齿|牙弓|门牙|牙根|尖牙/.test(name))return 'enamel';
 if(/镜片/.test(name))return 'glass';
 if(/剑刃|金属|黄铜|镜框|轮轴|曲柄|铜扣|钟摆|钢/.test(name))return 'metal';
 if(/坩埚|锅口|花盆/.test(name))return 'ceramic';
 if(/药液|入液|吸附唇|吸盘|黏液|胶体|滴流|舌体|舌头|嘴唇|口角/.test(name))return 'wet';
 if(/毛|胡须|发丝|白鬃|鬃|须纹/.test(name))return 'fur';
 if(/纸|页块|页上|封面|书脊/.test(name))return 'paper';
 if(/螺壳|壳沟|蛋壳|厚壳|上壳|下壳/.test(name))return 'shell';
 if(/岩石|石块|岩纹/.test(name))return 'stone';
 if(/鞋|靴|蹄|脚跟|前掌|鞋面/.test(name)&&!['hare','scoocher','hugebaby','sisyphus','copycat'].includes(id))return 'leather';
 if(/衣服|翻领|袍|布褶|裤|背心|袖|蝶结|领带|尿布|补丁|帽体|帽冠|帽檐|兜帽|帽带|帽舌|衣襟|衣扣|裁片|针脚|帆布|坐垫/.test(name))return 'cloth';
 if(/胸廓与背部肌肉|骨盆与腰腹|上臂与三角肌|前臂|大腿|小腿与踝/.test(name)&&['alchemist','coach','dicemonger','duelist','genius','lackey','legs','magician','mastermind','party','rocket','romantic','skipper','thirdwheel','twin'].includes(id))return 'cloth';
 if(/巨人上臂|巨人前臂|完整腹腰/.test(name))return 'cloth';
 if(['cheerleader','copycat','hare','heckler','scoocher','party'].includes(id)&&!/花球|护目|完整轮|衣|翻领|鞋|书|牙|眼/.test(name))return 'fur';
 if(id==='gunk')return 'wet';return 'skin';
}
