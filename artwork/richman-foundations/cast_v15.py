"""Coastal Spotlight: editable rigid-joint v1.5 cast, original art.
From repository root:
blender -b -t 4 -P artwork/richman-foundations/cast_v15.py -- public/richman/next/angel-cast artwork/richman-foundations/angel-cast-v15.blend
"""
from pathlib import Path
here=Path(__file__).resolve().parent
base=here/'build_foundations.py'
exec(compile(base.read_text().split('addon=Path(__file__)')[0],str(base),'exec'),globals())
v13=here/'cast_v13.py'
exec(compile(v13.read_text(),str(v13),'exec'),globals())
base_export=export
palette.update({'ice':'9FFFF2','oceanNight':'063341','creamMetal':'FFD078','aquamarine':'24D2BF',
 'coralPop':'FF6175','berry':'350E36','hotOrange':'FF8B45','deepPurple':'282B61','brightPurple':'B59EFF',
 'wheat':'FFF0B3','honey':'F2A346','leafNight':'073933','warmLip':'D54E74','lipShadow':'3D1A39',
 'tooth':'FFF7E8','irisTeal':'349F9C','irisRose':'DC826D','irisGold':'D99A49','lens':'192648'})
def move_track(obj,name,prop,offsets):
 old=getattr(obj,prop).copy()
 for f,delta in zip([1,4,8,12,16,21,25,29,33],offsets):
  v=tuple((old[i]+delta[i] if prop!='scale' else old[i]*delta[i]) for i in range(3))
  setattr(obj,prop,v);obj.keyframe_insert(data_path=prop,frame=f,group=name)
 anim=obj.animation_data;act=anim.action;act.name=name+' / '+obj.name
 tr=anim.nla_tracks.new();tr.name=name;strip=tr.strips.new(name,1,act);strip.action_frame_start=1;strip.action_frame_end=33
 anim.action=None;setattr(obj,prop,old);tr.mute=True
def one(v,axis):return [tuple(x if i==axis else 0 for i in range(3)) for x in v]
def smear(v,axis):return [tuple(x if i==axis else 1 for i in range(3)) for x in v]
def ribbon(n,positions,width,mat,parent):
 # Material-faced leaf strips, hand-shaped ribbon rather than a cylinder.
 verts=[];faces=[]
 for i,p in enumerate(positions):
  taper=width*(.90 if i==0 else .21 if i==len(positions)-1 else 1.0)
  for k in (-1,1):verts.append((p[0],p[1],p[2]+k*taper))
 for i in range(len(positions)-1):faces.append((i*2,i*2+1,i*2+3,i*2+2))
 g=bpy.data.meshes.new(n);g.from_pydata(verts,[],faces);g.update()
 o=bpy.data.objects.new(n,g);C.objects.link(o);o.parent=parent;o.data.materials.append(material(mat))
 subdivision=o.modifiers.new('Satin surface','SUBSURF');subdivision.levels=2
 cloth=o.modifiers.new('Cloth thickness','SOLIDIFY');cloth.thickness=.010
 return o
def enamel(n,par,pos,outer,inner,major=.075):
 e=sph(n+' outer metal',pos,(major,.020,major),outer,par,detail=12)
 sph(n+' face',(pos[0],pos[1]-.018,pos[2]),(major*.7,.012,major*.7),inner,par,detail=10)
 return e
def lit_line(n,par,seq,r,mat):
 return curve(n,seq,r,mat,par)
def find(prefix):return next(o for o in C.objects if o.name.startswith(prefix))
def remove_prefix(prefixes):
 for o in list(C.objects):
  if o.parent and o.name.startswith(prefixes):bpy.data.objects.remove(o,do_unlink=True)
def face_system(head,role):
 # Measured in head space. All faces are modeled, not screen decals.
 data={
  'stride':(.129,-.269,.049,.076,.103,'irisTeal',-.310,-.174,.096,.041),
  'hop':(.162,-.302,-.007,.085,.102,'irisRose',-.353,-.184,.114,.059),
  'glide':(.163,-.478,.082,.097,.059,'ice',-.393,-.206,.131,.053),
  'float':(.117,-.314,.024,.077,.105,'irisGold',-.348,-.141,.099,.049)}
 x,y,z,w,h,iris,my,mz,mw,mh=data[role]
 remove_prefix(('eye_white','eye_pupil','eye_catchlight','straight brow','calm grin','quick smile','cheerful rounded smile','visor reflections'))
 for s in (-1,1):
  blink=empty('actuated_eye_'+str(s),(s*x,y,z),head)
  top=(.014 if s>0 else -.001)
  sph('clean expressive eye',(0,0,0),(w,.027,h),'oceanNight',blink,detail=14)
  sph('illuminated sclera',(0,-.012,-.001),(w*.89,.021,h*.87),'tooth' if role!='glide' else 'deepPurple',blink,detail=14)
  gaze=empty('gaze_'+str(s),(-.004,-.033,.006),blink)
  sph('jewel iris',(0,0,0),(w*.60,.016,h*.72),iris,gaze,detail=14)
  sph('iris ink',(0,-.014,-.003),(w*.32,.009,h*.43),'ink' if role!='glide' else 'aquamarine',gaze,detail=12)
  sph('primary eye light',(-w*.17,-.021,h*.23),(w*.20,.008,h*.21),'tooth',gaze,detail=10)
  sph('secondary eye light',(w*.21,-.019,-h*.24),(w*.089,.006,h*.098),'ice',gaze,detail=8)
  if role in ('hop','float'):
   for offs in (0,.026):
    link('sculpted lash',(s*(w*.70+offs),-.011,h*.56),(s*(w*.94+offs),-.009,h*.82),.009,'berry',blink,.005,vertices=8)
  if role!='glide':
   brow=empty('hinged brow_'+str(s),(s*x,y-.009,z+h+.040),head)
   lit_line('eyebrow',brow,[(-w*.92,0,-.011),(0,-.006,.011+top),(w*.88,0,.001)],.016,'berry' if role in ('hop','float') else 'oceanNight')
   move_track(brow,'Cast','location',one([0,.008,.021,.039,.042,.020,0,-.004,0],2))
   move_track(brow,'Flinch','rotation_euler',one([0,-.14*s,-.31*s,-.27*s,.25*s,.12*s,0,.03*s,0],1))
  move_track(blink,'Idle','scale',smear([1,1,1,.10,.94,1,1,1,1],2))
  move_track(blink,'Cast','scale',smear([1,.96,.63,.88,1.18,1.10,1,.95,1],2))
  move_track(blink,'Flinch','scale',smear([1,1.15,1.30,.12,.13,.81,.98,1.15,1],2))
  move_track(blink,'Celebrate','scale',smear([1,.96,1.18,.81,.35,.38,1.18,.94,1],2))
  move_track(gaze,'Step','location',one([0,.004*s,.009*s,0,-.006*s,-.006*s,0,.004*s,0],0))
 mouth=empty('expression_mouth',(0,my,mz),head)
 sph('mouth aperture',(0,0,0),(mw,.016,mh),'lipShadow',mouth,detail=16)
 sph('small visible smile teeth',(0,-.011,mh*.24),(mw*.70,.009,mh*.29),'tooth',mouth,detail=14)
 sph('shaded tongue',(.013,-.012,-mh*.38),(mw*.56,.008,mh*.22),'warmLip',mouth,detail=12)
 move_track(mouth,'Idle','scale',smear([1,1,1,1,.88,1,1,1,1],2))
 move_track(mouth,'Cast','scale',smear([1,.88,1.15,1.55,1.64,1.18,.84,1,1],2))
 move_track(mouth,'Flinch','scale',[(sx,1,sz) for sx,sz in [(1,1),(.9,1.3),(.69,1.86),(.72,1.51),(.68,1.19),(.88,.92),(.90,.96),(1,1),(1,1)]])
 move_track(mouth,'Celebrate','scale',smear([1,1.23,1.55,1.79,1.56,1.27,1,1.04,1],2))
 for s in (-1,1):
  if role in ('hop','float'):
   skinGlow='coralPop' if role=='hop' else 'honey'
   for i in range(3):sph('hand-placed beauty speck',(s*(x+.067+i*.016),y+.001+i*.013,z-.11+i*.018),(.011,.009,.010),skinGlow,head,detail=8)
def wardrobe(key,head,torso):
 if key=='stride':
  for i in range(3):
   lit_line('hat ceramic gold bands',head,[(-.28,.015,.397+i*.030),(0,-.185,.427+i*.030),(.27,-.004,.401+i*.030)],.010,'creamMetal')
  enamel('brass courier button',head,(-.174,-.207,.377),'creamMetal','aquamarine')
  for s in (-1,1):
   lit_line('lapel seafoam border',torso,[(s*.13,-.300,1.55),(s*.23,-.29,1.35),(s*.14,-.301,1.21)],.020,'ice')
   for i in range(2):sph('sideburn',(s*(.288+i*.011),-.041-i*.039,.10-i*.056),(.049,.063,.063),'oceanNight',head,detail=10)
  p=empty('snap messenger silk',(.13,.21,1.49),torso)
  ribbon('wide flying cyan sash',[(0,0,0),(.21,.21,.015),(.44,.37,.09),(.62,.41,-.027),(.76,.44,.04)],.065,'aquamarine',p)
  ribbon('sash pale selvedge',[(0,-.006,.039),(.21,.204,.054),(.44,.364,.132),(.62,.404,.015),(.76,.434,.047)],.012,'ice',p)
  move_track(p,'Step','rotation_euler',one([0,.10,.20,.04,-.13,-.22,-.08,.05,0],1))
  move_track(p,'Cast','rotation_euler',one([0,.10,.24,.54,.60,.32,.05,-.08,0],1))
  cube('mail satchel envelope seal',(.415,-.30,1.145),(.19,.029,.113),'wheat',torso,.018,rot=(0,-.16,.10))
 elif key=='hop':
  for s in (-1,1):
   lit_line('ear white piping',head,[(s*.24,-.119,.38),(s*.30,-.113,.573),(s*.40,-.096,.37)],.013,'wheat')
   enamel('floral ear stud',head,(s*.39,-.134,-.098),'creamMetal','coralPop',.046)
   lit_line('jacket shoulder racing stripe',torso,[(s*.15,-.244,.805),(s*.29,-.21,.74),(s*.383,-.15,.66)],.022,'wheat')
  p=empty('flex scout neck scarf',(-.19,.203,.957),torso)
  ribbon('wavy contrast scout scarf',[(0,0,0),(-.22,.18,.08),(-.43,.34,.12),(-.57,.48,-.019),(-.66,.50,.062)],.083,'hotOrange',p)
  ribbon('cream orange scarf edge',[(0,-.006,.047),(-.22,.17,.127),(-.43,.33,.165),(-.57,.472,.033),(-.66,.492,.069)],.018,'wheat',p)
  move_track(p,'Step','rotation_euler',one([.03,.18,-.22,-.41,-.15,.27,.43,.22,.03],1))
  move_track(p,'Celebrate','rotation_euler',one([0,.24,.43,.52,.13,-.44,-.36,-.15,0],1))
  cube('scout mini camera',(.043,-.359,.645),(.21,.112,.153),'berry',torso,.030,rot=(0,.08,0))
  enamel('scout camera lens',torso,(.043,-.432,.647),'creamMetal','ice',.061)
 elif key=='glide':
  for s in (-1,1):
   enamel('vent gear cap',head,(s*.338,-.28,.274),'creamMetal','hotOrange',.064)
   cube('fan shoulder pinstriped cap',(s*.42,-.084,1.185),(.27,.28,.080),'brightPurple',torso,.019)
   lit_line('shoulder diagnostic LED',torso,[(s*.40,-.256,1.14),(s*.45,-.263,1.11),(s*.49,-.268,1.08)],.016,'ice')
  lit_line('gloss rolled neon visor edge',head,[(-.331,-.455,.155),(0,-.484,.169),(.331,-.455,.155)],.014,'aquamarine')
  cart=find('pivot trolley')
  cube('lift trolley arc nose',(0,-.391,.021),(1.33,.131,.084),'brightPurple',cart,.036)
  for i in range(5):cube('trolley floodlight diode',(-.40+i*.2,-.463,.031),(.093,.018,.041),'ice',cart,.009)
  p=empty('swing aerial',(0,0,0),head)
  for o in C.objects:
   if o.name.startswith(('antenna','antenna cap')):o.parent=p
  move_track(p,'Step','rotation_euler',one([0,.04,.13,.08,0,-.07,-.11,-.04,0],1))
  move_track(p,'Flinch','rotation_euler',one([0,.10,.42,-.33,.28,-.17,.08,-.03,0],1))
 else:
  # Petal markings, broad botanical cuff and a legible flower above the hat.
  for s in (-1,1):
   lit_line('temple curled lock',head,[(s*.242,-.215,.17),(s*.335,-.201,.096),(s*.326,-.222,.017),(s*.294,-.240,-.031)],.036,'darkskin')
   enamel('swing-flower earring',head,(s*.271,-.21,-.14),'creamMetal','coralPop',.045)
  for i in range(6):
   a=PI*i/5
   sph('gold bud hairline',(.14+.105*math.cos(a),-.052,.448+.085*math.sin(a)),(.073,.055,.031),'wheat',head,(.20,0,a),detail=10)
  for j in range(9):
   a=2*PI*j/9
   sph('leaf petticoat border',(.502*math.cos(a),.02+.5*math.sin(a),.237),(.096,.052,.023),'ice',torso,(0,.12,a),detail=10)
  p=find('pivot parasol')
  for i in range(8):
   a=2*PI*i/8
   lit_line('embroidered porcelain seam',p,[(.17,.035,.92),(.17+.245*math.cos(a),.035+.245*math.sin(a),.828),(.17+.435*math.cos(a),.035+.435*math.sin(a),.723)],.011,'wheat')
  e=empty('dangling canopy bead',(.54,.054,.68),p)
  link('shade bead wire',(0,0,0),(0,0,-.12),.009,'creamMetal',e,vertices=8)
  sph('shade drop',(0,0,-.151),(.033,.027,.045),'ice',e,detail=10)
  move_track(e,'Step','rotation_euler',one([0,.31,.30,.03,-.29,-.31,-.13,.10,0],0))
  move_track(e,'Cast','rotation_euler',one([0,.24,.38,.63,.87,.55,.36,.15,0],1))
def action(obj,name,attr,values):
 # v1.3 used one strip per property. Consolidate per-object clips so
 # simultaneous authored bob, lean and tilt export without repeated channels.
 prior=getattr(obj,attr).copy()
 anim=obj.animation_data_create()
 tr=anim.nla_tracks.get(name)
 if tr:anim.action=tr.strips[0].action
 for at,val in zip((1,9,17,25,33),values):
  setattr(obj,attr,val);obj.keyframe_insert(data_path=attr,frame=at,group=name)
 if not tr:
  act=anim.action;act.name=name+' · '+obj.name
  tr=anim.nla_tracks.new();tr.name=name
  strip=tr.strips.new(name,1,act);strip.action_frame_start=1;strip.action_frame_end=33;tr.mute=True
 anim.action=None;setattr(obj,attr,prior)
def export(name,title,kind,spec,clips):
 torso=find('pivot_performance');head=find('pivot_head');key=spec['movement']
 face_system(head,key);wardrobe(key,head,torso);ROOT['version']='1.5'
 ROOT['look']='Coastal Spotlight: sculpted gaze, controlled expressions, secondary motion'
 base_export(name,title,kind,{**spec,'expressions':['blink','gaze','smile','cast','recoil'],'style':'coastal-spotlight'},clips)
for slug,title,motion in [
 ('char-courier','岚舟 · 潮汐信使','stride'),('char-fox','绒团 · 赤尾向导','hop'),
 ('char-pilot','阿墨 · 轨舵技师','glide'),('char-garden','蒲公英 · 花伞园艺师','float')]:figure(slug,title,motion)
for i,x in enumerate(MODELS):
 co=bpy.data.collections[x['collection']];r=next(o for o in co.objects if o.parent is None);r.location=((i-1.5)*2.15,0,0)
 for o in co.objects:
  for tr in o.animation_data.nla_tracks if o.animation_data else ():tr.mute=True
bpy.context.scene['project']='雾港赛季 | Angel Cast v1.5'
bpy.context.scene['animation']='Edit original rigs via named NLA tracks. In the running game clips keep v1.3 names and timing.'
bpy.ops.wm.save_as_mainfile(filepath=str(source.absolute()),compress=True)
for m in MODELS:m.pop('objects',None)
manifest={'schema':1,'id':'angel-cast-v15','axis':'Y-up glTF, front +Z, metres, ground pivot','license':'Original project assets','models':MODELS}
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
