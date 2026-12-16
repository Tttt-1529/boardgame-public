"""Original 雾港赛季 models. Blender 4.3+, no add-ons, no source-game assets.
blender -b -t 4 -P artwork/richman-foundations/build_foundations.py -- \
  public/richman/next/models artwork/richman-foundations/richman-foundations.blend
"""
import bpy,sys,math,json,struct,hashlib
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
if len(args)<2: raise SystemExit("Supply output directory and .blend path.")
out,source=map(Path,args[:2]);out.mkdir(parents=True,exist_ok=True);source.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version=0
bpy.context.scene.unit_settings.system='METRIC'
bpy.context.scene.unit_settings.length_unit='METERS'
PI=math.pi
palette={
 'ink':'162948','cream':'FFF4CE','paper':'FFDF9B','gold':'FFC341','amber':'F27F32',
 'clay':'FF806C','coral':'E94863','teal':'29CDB4','deep':'186C86','mint':'83E7BD',
 'pine':'2D9B76','sprout':'B7E960','iris':'A991F6','violet':'6953BD',
 'sky':'9BD9E7','water':'4C9DB2','blue':'476E9C','skin':'F7C49C',
 'cocoa':'85534A','wood':'A67D58','stone':'657888','plaster':'EAEDD8','night':'293950'
}
def linear(n):
 x=n/255;return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def material(k,metal=0):
 name='雾港_'+k
 if name in bpy.data.materials:return bpy.data.materials[name]
 h=palette[k];rgba=tuple(linear(int(h[i:i+2],16)) for i in (0,2,4))+(1,)
 m=bpy.data.materials.new(name);m.diffuse_color=rgba;m.use_nodes=True
 node=m.node_tree.nodes.get('Principled BSDF')
 node.inputs['Base Color'].default_value=rgba;node.inputs['Roughness'].default_value={'sky':.22,'gold':.31,'ink':.36,'coral':.39,'teal':.39,'mint':.43,'iris':.44,'clay':.45,'skin':.55,'paper':.51,'wood':.69,'stone':.76}.get(k,.56);node.inputs['Metallic'].default_value={'gold':.22,'sky':.10,'stone':.13}.get(k,metal);node.inputs['Coat Weight'].default_value=.23 if k in ('gold','teal','sky','coral','iris','ink','mint') else .05
 return m
C=None;ROOT=None;MODELS=[];WORLD=bpy.context.scene.collection
def move(obj,parent):
 for col in list(obj.users_collection):col.objects.unlink(obj)
 C.objects.link(obj)
 if parent:obj.parent=parent
 return obj
def empty(name,p=(0,0,0),parent=None):
 o=bpy.data.objects.new(name,None);C.objects.link(o);o.empty_display_size=.13;o.location=p;o.parent=parent
 if name.startswith('socket_'):o['socket_id']=name
 return o
def setup(slug,title):
 global C,ROOT
 C=bpy.data.collections.new(slug+' · '+title);WORLD.children.link(C);ROOT=empty(slug)
 ROOT['unit']='metre';ROOT['forward']='Blender -Y';ROOT['version']='1.3'
 return ROOT
def mesh_result(o,n,scale,mat,parent,smooth=True):
 o.name=n;o.scale=scale
 if smooth:
  for p in o.data.polygons:p.use_smooth=True
 o.data.materials.append(material(mat));return move(o,parent)
def sph(n,p,s,mat,parent,rot=None,detail=20):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=detail,ring_count=max(8,detail//2),radius=1,location=p)
 o=mesh_result(bpy.context.object,n,s,mat,parent)
 if rot:o.rotation_euler=rot
 return o
def cube(n,p,s,mat,parent,b=.075,rot=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p)
 o=bpy.context.object;o.dimensions=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o=mesh_result(o,n,(1,1,1),mat,parent,False)
 if b:
  mod=o.modifiers.new('Micro bevel','BEVEL');mod.width=min(b,min(s)*.32);mod.segments=2
  mod=o.modifiers.new('Face normals','WEIGHTED_NORMAL')
 if rot:o.rotation_euler=rot
 return o
def cyl(n,p,r,d,mat,parent,vertices=20,r2=None,rot=None):
 if r2 is None:bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=d,location=p)
 else:bpy.ops.mesh.primitive_cone_add(vertices=vertices,radius1=r,radius2=r2,depth=d,location=p)
 o=mesh_result(bpy.context.object,n,(1,1,1),mat,parent)
 for f in o.data.polygons:
  if len(f.vertices)>4:f.use_smooth=False
 if rot:o.rotation_euler=rot
 return o
def tor(n,p,r,minor,mat,parent,rot=None):
 bpy.ops.mesh.primitive_torus_add(major_segments=24,minor_segments=8,major_radius=r,minor_radius=minor,location=p)
 o=mesh_result(bpy.context.object,n,(1,1,1),mat,parent)
 if rot:o.rotation_euler=rot
 return o
def link(n,p,q,r,mat,parent,r2=None,vertices=14):
 a,b=Vector(p),Vector(q);v=b-a
 o=cyl(n,(a+b)/2,r,v.length,mat,parent,vertices,r2)
 o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
def curve(n,coords,r,mat,parent):
 c=bpy.data.curves.new(n,'CURVE');c.dimensions='3D';c.resolution_u=8;c.bevel_depth=r;c.bevel_resolution=2
 s=c.splines.new('BEZIER');s.bezier_points.add(len(coords)-1)
 for point,pos in zip(s.bezier_points,coords):point.co=pos;point.handle_left_type=point.handle_right_type='AUTO'
 o=bpy.data.objects.new(n,c);C.objects.link(o);o.parent=parent;o.data.materials.append(material(mat));return o
def action(obj,name,attr,values):
 original=getattr(obj,attr).copy()
 for at,val in zip((1,9,17,25,33),values):
  setattr(obj,attr,val);obj.keyframe_insert(data_path=attr,frame=at,group=name)
 anim=obj.animation_data;act=anim.action;act.name=name+' · '+obj.name;track=anim.nla_tracks.new();track.name=name
 strip=track.strips.new(name,1,act);strip.action_frame_start=1;strip.action_frame_end=33
 anim.action=None;setattr(obj,attr,original);track.mute=True
def export(name,title,kind,spec,clips=()):
 bpy.context.scene.frame_set(1)
 bpy.ops.object.select_all(action='DESELECT')
 for o in C.objects:o.select_set(True)
 bpy.context.view_layer.objects.active=ROOT
 tracks=[t for o in C.objects if o.animation_data for t in o.animation_data.nla_tracks]
 for t in tracks:t.mute=False
 file=out/(name+'.glb')
 bpy.ops.export_scene.gltf(filepath=str(file),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,
    export_animations=bool(clips),export_animation_mode='NLA_TRACKS',export_frame_range=False,export_extras=True,export_cameras=False,export_lights=False)
 for t in tracks:t.mute=True
 raw=file.read_bytes();_,_,_,length,typ=struct.unpack_from('<5I',raw)
 assert typ==0x4E4F534A;g=json.loads(raw[20:20+length])
 # Blender requires globally unique object names across the authoring library.
 # Each exported GLB may use the canonical socket names; animations target node indices.
 for node in g['nodes']:
  socket=node.get('extras',{}).get('socket_id')
  if socket:node['name']=socket
 data=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode()
 data+=b' '*((-len(data))%4)
 tail=raw[20+length:];raw=struct.pack('<5I',0x46546C67,2,20+len(data)+len(tail),len(data),0x4E4F534A)+data+tail
 file.write_bytes(raw)
 a=[x['name'] for x in g.get('animations',[])];mesh=sum(sum(g['accessors'][p['indices']]['count']//3 for p in m['primitives']) for m in g.get('meshes',[]))
 MODELS.append({'id':name,'label':title,'category':kind,'url':name+'.glb','bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),
   'triangles':mesh,'nodes':len(g['nodes']),'clips':a,'spec':spec,'collection':C.name,'objects':[o.name for o in C.objects]})
 print('ASSET',name,len(raw),mesh,a,flush=True)
def character(slug,title,coat,trim,hat,face='skin'):
 setup(slug,title)
 body=empty('rig_body',(0,0,0),ROOT); head=empty('rig_head',(0,0,1.29),body)
 chest=empty('socket_back',(0,.29,1.09),body);hand=empty('socket_item',(0,-.30,1.02),body)
 sph('jacket',(0,0,.85),(.43,.28,.45),coat,body)
 cube('hem',(0,-.02,.58),(.64,.44,.14),trim,body)
 tor('collar',(0,0,1.19),.189,.051,trim,body)
 for x in (-.19,.19):
  link('trouser',(x,0,.28),(x,0,.61),.132,'night',body,.156)
  sph('boot',(x,-.084,.135),(.185,.26,.135),'ink',body)
  cube('sole',(x,-.095,.07),(.32,.43,.07),trim,body,.02)
 arm_roots=[]
 for sign in (-1,1):
  arm=empty('rig_arm_'+('L' if sign<0 else 'R'),(sign*.36,0,1.09),body);arm_roots.append(arm)
  link('sleeve',(0,0,0),(sign*.15,-.05,-.31),.112,coat,arm,.128)
  sph('glove',(sign*.15,-.052,-.33),(.121,.121,.128),'cream',arm)
  cube('cuff',(sign*.135,-.047,-.255),(.19,.2,.10),trim,arm)
  empty('socket_hand_'+('L' if sign<0 else 'R'),(sign*.15,-.056,-.38),arm)
 sph('head',(0,0,.275),(.417,.353,.395),face,head)
 if hat!='bloom':sph('hair',(0,.083,.39),(.4,.325,.35),'cocoa' if hat!='captain' else 'night',head)
 # Front face details float just above the ellipsoid surface; all originals.
 for x in (-.138,.138):
  sph('eye-white',(x,-.320,.298),(.074,.032,.096),'cream',head,detail=16)
  sph('iris',(x,-.347,.293),(.038,.019,.064),'ink',head,detail=16)
  sph('sparkle',(x-.011,-.364,.321),(.015,.008,.021),'cream',head,detail=12)
  sph('cheek',(x*1.52,-.295,.173),(.082,.019,.042),'clay',head,detail=16)
 sph('nose',(0,-.347,.200),(.060,.039,.047),face,head)
 curve('smile',[(-.073,-.333,.145),(0,-.348,.112),(.073,-.333,.145)],.02,'cocoa',head)
 if hat=='captain':
  sph('cap-crown',(0,.008,.57),(.427,.362,.208),coat,head)
  sph('cap-brim',(0,-.226,.48),(.34,.261,.063),trim,head)
  cyl('round-cap-badge',(0,-.355,.58),.064,.024,'gold',head,16,rot=(PI/2,0,0))
  cube('delivery-satchel',(0,.347,.87),(.40,.18,.37),trim,body)
 elif hat=='hood':
  tor('hood-ring',(0,-.016,.28),.405,.083,coat,head,(PI/2,0,0))
  for sign in (-1,1):
   cyl('hood-ear',(sign*.267,.032,.665),.131,.32,coat,head,14,.018,(0,sign*.29,0))
   cyl('inner-ear',(sign*.269,-.077,.661),.064,.19,trim,head,14,.006,(0,sign*.29,0))
  curve('tail',[(0,.22,.65),(.22,.56,.65),(.486,.58,.83),(.607,.51,1.025)],.092,coat,body)
 elif hat=='pilot':
  sph('pilot-helmet',(0,.048,.52),(.443,.36,.263),coat,head)
  for x in (-.14,.14):
   cyl('goggle-rim',(x,-.318,.509),.102,.052,trim,head,18,rot=(PI/2,0,0))
   cyl('goggle-glass',(x,-.357,.509),.079,.034,'sky',head,18,rot=(PI/2,0,0))
  curve('scarf',[(.20,0,1.16),(.48,.02,1.10),(.60,.17,.94)],.066,'clay',body)
 else:
  for i in range(9):
   a=2*PI*i/9
   sph('petal',(math.sin(a)*.374,.023,.33+math.cos(a)*.383),(.139,.105,.211),trim,head,(0,a,0),14)
  sph('flower-cap',(0,.034,.455),(.38,.315,.247),coat,head)
  cube('garden-apron',(0,-.251,.778),(.42,.09,.44),'paper',body)
  sphere=sph('sprout-patch',(0,-.301,.804),(.105,.02,.12),'pine',body,detail=12)
 # Rigid part hierarchy allows replaceable meshes and authored clips without a skin.
 z=lambda vals:[(0,0,v) for v in vals]
 action(body,'Idle','location',z([0,.033,.012,.038,0]))
 action(body,'Step','location',z([0,.11,0,.11,0]))
 action(body,'Celebrate','location',z([0,.19,.09,.145,0]))
 for i,o in enumerate(arm_roots):
  sign=1 if i else -1
  action(o,'Step','rotation_euler',[(sign*r,0,0) for r in (0,.61,0,-.61,0)])
  action(o,'Celebrate','rotation_euler',[(0,sign*r,0) for r in (0,-1.28,-1.6,-1.1,0)])
 polish_character(hat,head,body,coat,trim,arm_roots)
 export(slug,title,'character',{'height_m':2.0,'rig':'joint empty hierarchy / rigid meshes','sockets':['socket_hand_L','socket_hand_R','socket_back','socket_item']},('Idle','Step','Celebrate','Cast','Flinch'))
def spirit(slug,title,bodymat,mark):
 setup(slug,title)
 floaty=empty('rig_hover',(0,0,0),ROOT)
 empty('socket_attachment',(0,0,.84),floaty)
 for i in range(5):
  x=(i-2)*.17
  sph('cloud-puff',(x,.07,.58+.025*(i%2)),(.258,.218,.188),'paper' if mark=='sun' else 'sky',floaty,detail=16)
 sph('orb',(0,0,.96),(.38,.33,.38),bodymat,floaty)
 tor('crown-halo',(0,0,1.412),.268,.035,'gold' if mark=='sun' else 'sky',floaty)
 for x in (-.105,.105):
  sph('eye',(x,-.297,.993),(.042,.022,.064),'ink',floaty,detail=12)
  sph('cheek',(x*1.65,-.268,.908),(.059,.025,.034),'clay',floaty,detail=12)
 curve('mouth',[(-.056,-.304,.902),(0,-.332,.878),(.056,-.304,.901)],.015,'ink',floaty)
 sig=empty('rig_accents',(0,0,.98),floaty)
 if mark=='sun':
  for i in range(10):
   a=i*2*PI/10;u=Vector((math.sin(a),0,math.cos(a)))
   link('sun-ray',u*.371,u*.536,.065,'gold',sig,.011,8)
 elif mark=='fog':
  cyl('parasol',(0,0,1.35),.42,.14,'iris',floaty,20,.05)
  link('parasol-handle',(0,-.08,1.3),(0,-.101,.77),.021,'cream',floaty)
  for i in (-1,1):sph('rain-drop',(i*.327,-.04,.46),(.063,.052,.123),'water',floaty,detail=14)
 else:
  for i in range(5):
   a=i*2*PI/5;u=Vector((math.sin(a),0,math.cos(a)))
   sph('leaf',u*.42,(.083,.060,.17),'sprout',sig,(0,a,0),14)
 action(floaty,'Hover','location',[(0,0,z) for z in (0,.10,.04,.13,0)])
 action(floaty,'Bless','location',[(0,0,z) for z in (0,.22,.11,.19,0)])
 action(sig,'Bless','rotation_euler',[(0,a,0) for a in (0,.2,.45,.72,1.0)])
 polish_spirit(mark,floaty,sig)
 export(slug,title,'spirit',{'height_m':1.6,'rig':'floating rigid meshes','sockets':['socket_attachment']},('Hover','Bless'))
def window(x,y,z,root,mat='sky'):
 cube('window_frame',(x,y,z),(.276,.075,.289),'cream',root,.027)
 cube('window_glass',(x,y-.047,z),(.221,.026,.231),mat,root,.011)
 cube('window_divide',(x,y-.064,z),(.020,.025,.23),'cream',root,.005)
def frontdoor(y,z,root,mat='deep'):
 cube('threshold',(0,y-.09,.09),(.37,.26,.11),'stone',root)
 cube('door',(0,y,z),(.309,.082,.46),mat,root,.045)
 sph('door_knob',(.092,y-.048,z),(.024,.02,.024),'gold',root,detail=10)
def tile(base,top):
 cube('corner_cut_base',(0,0,.09),(1.9,1.62,.18),base,ROOT,.12)
 cube('tile_insert',(0,0,.208),(1.77,1.49,.092),top,ROOT,.065)
 for x in (-.72,.72):
  for y in (-.56,.56):cyl('corner_pin',(x,y,.267),.048,.017,'cream',ROOT,10)
def building(slug,title,typ):
 setup(slug,title)
 if typ=='home':
  cube('home_body',(0,0,.54),(1.44,1.00,1.02),'cream',ROOT,.10)
  r=cyl('roof',(0,0,1.09),.91,.65,'coral',ROOT,4,.03);r.rotation_euler.z=PI/4
  cube('chimney',(.39,.17,1.235),(.205,.25,.43),'wood',ROOT,.045)
  for x in (-.43,.43):window(x,-.51,.68,ROOT)
  frontdoor(-.522,.34,ROOT,'teal')
 elif typ=='tower':
  cube('tower_base',(0,0,.20),(1.57,1.05,.37),'stone',ROOT)
  cube('tower_body',(0,0,.74),(1.26,.80,1.31),'mint',ROOT,.11)
  for z in (.46,.79,1.12):
   for x in (-.35,0,.35):window(x,-.41,z,ROOT,'blue')
   cube('cornice',(0,0,z-.18),(1.37,.89,.057),'cream',ROOT,.025)
  cube('tower_top',(0,0,1.47),(1.38,.91,.16),'deep',ROOT)
  cyl('mast',(0,0,1.72),.025,.44,'gold',ROOT,10)
  cube('flag',(.135,0,1.82),(.25,.04,.17),'clay',ROOT,.017)
 elif typ=='mall':
  cube('mall_lower',(0,0,.46),(1.75,1.19,.83),'clay',ROOT,.125)
  cube('mall_band',(0,0,.92),(1.89,1.28,.17),'cream',ROOT,.065)
  cube('mall_attic',(0,0,1.14),(1.50,.87,.37),'violet',ROOT)
  for x in (-.49,-.16,.16,.49):window(x,-.446,1.14,ROOT,'iris')
  for x in (-.45,.45):window(x,-.61,.46,ROOT)
  frontdoor(-.625,.32,ROOT,'violet')
  for i in range(7):cube('striped_awning',(-.72+.24*i,-.70,.727),(.241,.30,.08),'cream' if i%2 else 'coral',ROOT,.023,(.22,0,0))
 elif typ=='bank':
  cube('stone_plinth',(0,0,.11),(1.78,1.16,.17),'stone',ROOT)
  cube('bank_body',(0,.068,.57),(1.4,.85,.92),'plaster',ROOT)
  cube('bank_roof',(0,0,1.08),(1.66,1.02,.16),'deep',ROOT)
  for x in (-.53,.53):
   cyl('colonnade',(x,-.46,.55),.097,.85,'paper',ROOT)
   cyl('column_cap',(x,-.46,.98),.146,.115,'cream',ROOT)
  frontdoor(-.383,.35,ROOT,'blue')
  cyl('civic_medallion',(0,-.43,.90),.147,.07,'gold',ROOT,20,rot=(PI/2,0,0))
  cyl('dome',(0,.02,1.25),.38,.3,'teal',ROOT,16,.13)
  sph('dome_finial',(0,.02,1.42),(.064,.064,.11),'gold',ROOT,detail=12)
 elif typ in ('shop','lotto','news','magic'):
  color={'shop':'clay','lotto':'gold','news':'water','magic':'violet'}[typ]
  cube('building_body',(0,0,.47),(1.47,.92,.87),'cream',ROOT,.13)
  cube('color_base',(0,0,.15),(1.47,.96,.15),color,ROOT,.06)
  cube('sign_band',(0,-.415,.84),(1.57,.16,.20),color,ROOT,.065)
  frontdoor(-.466,.33,ROOT,color);window(-.46,-.472,.54,ROOT);window(.46,-.472,.54,ROOT)
  if typ=='magic':
   cyl('observatory',(0,0,1.14),.58,.50,color,ROOT,12,.27)
   tor('planet_ring',(0,0,1.4),.215,.033,'gold',ROOT,(.55,.40,0))
   sph('planet',(0,0,1.43),(.185,.185,.185),'iris',ROOT)
  elif typ=='news':
   cube('roof',(0,0,1.02),(1.55,1.01,.20),color,ROOT,.10)
   cube('news_board',(0,-.53,.85),(.65,.067,.21),'night',ROOT,.036)
   for i in range(3):cube('print_line',(0,-.57,.79+.048*i),(.43-.025*i,.027,.018),'paper',ROOT,.005)
   link('aerial',(0,0,1.08),(0,0,1.47),.028,'stone',ROOT)
   link('aerial_crossarm',(-.26,0,1.39),(.26,0,1.39),.025,'stone',ROOT)
  else:
   cube('roof',(0,0,1.02),(1.55,1.02,.20),color,ROOT,.09)
   for i in range(7):cube('striped_awning',(-.66+.22*i,-.592,.754),(.22,.32,.075),'cream' if i%2 else color,ROOT,.022,(.19,0,0))
   if typ=='lotto':
    for x in (-.16,.16):sph('lotto_ball',(x,-.15,1.21),(.165,.15,.164),'amber' if x<0 else 'sky',ROOT,detail=16)
   else:cube('crate',(.5,-.52,.16),(.24,.27,.22),'wood',ROOT)
 polish_building(typ,ROOT)
 export(slug,title,'map',{'footprint_m':[1.9,1.35],'family':'construction','snap_origin':'centre-ground'})
def tree(x,y,s,root):
 cyl('trunk',(x,y,s*.27),s*.087,s*.52,'wood',root,12)
 for i,(dx,dy,dz) in enumerate(((0,0,.79),(.17,.01,.64),(-.14,-.04,.66))):
  sph('foliage',(x+dx*s,y+dy*s,dz*s),(.31*s,.28*s,.36*s),'sprout' if i==0 else 'pine',root,detail=16)
def scenery(slug,title,kind):
 setup(slug,title)
 if kind in ('plot','large'):
  tile('stone' if kind=='plot' else 'deep','cream' if kind=='plot' else 'paper')
  for y in (-.4,0,.4):
   for x in (-.51,0,.51):cube('paver',(x,y,.264),(.35,.23,.025),'paper' if kind=='plot' else 'amber',ROOT,.009)
 elif kind=='park':
  tile('deep','mint')
  for x,y in ((-.51,.36),(.51,.31),(.49,-.37)):tree(x,y,.64,ROOT)
  for x in (-.22,.22):link('bench_leg',(x,-.44,.26),(x,-.44,.48),.036,'ink',ROOT)
  cube('bench',(.0,-.45,.47),(.63,.29,.085),'wood',ROOT)
  curve('garden_path',[(-.75,-.4,.265),(-.353,-.12,.266),(.28,.0,.266),(.75,-.24,.266)],.066,'cream',ROOT)
 elif kind in ('switch','supply','hazard'):
  remap={'switch':('wood','paper','coral'),'supply':('deep','mint','gold'),'hazard':('coral','amber','night')}
  base,top,accent=remap[kind];tile(base,top)
  if kind=='switch':
   cyl('pivot_base',(0,0,.38),.256,.20,'ink',ROOT,18)
   link('throw_lever',(0,0,.47),(0,-.26,.93),.057,'stone',ROOT)
   sph('handle',(0,-.26,.94),(.15,.12,.12),accent,ROOT,detail=16)
  elif kind=='supply':
   cube('crate',(-.1,-.05,.46),(.64,.52,.44),'wood',ROOT)
   for x in (-.24,.04):cube('strap',(x,-.327,.47),(.058,.051,.41),accent,ROOT)
   cube('plusH',(-.1,-.328,.48),(.20,.035,.062),'cream',ROOT,.016)
   cube('plusV',(-.1,-.331,.48),(.063,.035,.21),'cream',ROOT,.016)
  else:
   cyl('warning_drum',(0,0,.39),.32,.27,accent,ROOT,16)
   cyl('warning_badge',(0,0,.56),.159,.075,'cream',ROOT,3)
   for x in (-.53,.53):cube('danger_stripe',(x,0,.275),(.11,1.03,.05),accent,ROOT,.012,(0,0,-.34))
 elif kind=='start':
  tile('deep','gold')
  for x in (-.60,.60):cube('gate_pillar',(x,.43,.77),(.19,.23,1.04),'cream',ROOT)
  cube('gate_arch',(0,.43,1.30),(1.52,.30,.27),'clay',ROOT)
  for i in range(7):cube('start_checkers',(-.64+i*.212,-.44,.28),(.184,.14,.033),'night' if i%2 else 'cream',ROOT,.007)
  cyl('sun_emblem',(0,.25,1.3),.14,.043,'gold',ROOT,16,rot=(PI/2,0,0))
 elif kind=='lighthouse':
  cyl('light_plinth',(0,0,.14),.63,.28,'stone',ROOT,20)
  cyl('light_tower',(0,0,.83),.44,1.16,'cream',ROOT,24,.28)
  cyl('middle_band',(0,0,.87),.389,.22,'coral',ROOT,24,.36)
  tor('watch_walk',(0,0,1.39),.363,.066,'deep',ROOT)
  cyl('lamp_window',(0,0,1.6),.278,.36,'gold',ROOT,20)
  for i in range(8):
   a=i*PI/4;link('lamp_strut',(.276*math.sin(a),.276*math.cos(a),1.414),(.276*math.sin(a),.276*math.cos(a),1.78),.021,'deep',ROOT)
  cyl('light_roof',(0,0,1.9),.365,.27,'deep',ROOT,22,.052)
  sph('light_tip',(0,0,2.075),(.06,.06,.075),'gold',ROOT,detail=12)
 elif kind=='station':
  cube('station_platform',(0,0,.17),(2.2,1.50,.30),'stone',ROOT)
  cube('terminal_body',(0,.108,.69),(1.82,.88,1.03),'plaster',ROOT,.145)
  cube('terminal_glass',(0,-.344,.76),(1.57,.09,.35),'sky',ROOT,.09)
  for x in (-.57,-.19,.19,.57):cube('counter_frame',(x,-.409,.76),(.042,.052,.371),'cream',ROOT)
  cube('station_canopy',(0,.03,1.235),(2.08,1.14,.21),'deep',ROOT,.12)
  for x in (-.95,.95):link('canopy_post',(x,-.39,.28),(x,-.39,1.18),.041,'gold',ROOT)
  cube('clock_plate',(0,-.564,1.23),(.38,.065,.28),'blue',ROOT,.055)
  cyl('clock_face',(0,-.613,1.23),.093,.042,'cream',ROOT,18,rot=(PI/2,0,0))
  curve('hands',[(0,-.643,1.287),(0,-.643,1.23),(.051,-.643,1.229)],.011,'ink',ROOT)
 elif kind=='bridge':
  for y in (-.53,.53):
   cube('river_bridge_pier',(0,y,.26),(1.27,.31,.5),'stone',ROOT,.06)
   for x in (-.57,.57):link('bridge_red_post',(x,y,.40),(x,y,1.03),.075,'coral',ROOT)
  cube('bridge_deck',(0,0,.46),(1.42,1.91,.12),'wood',ROOT)
  for x in (-.61,.61):
   curve('arch',[ (x,-.88,.53),(x,-.51,1.04),(x,0,1.28),(x,.51,1.04),(x,.88,.53) ],.067,'coral',ROOT)
   for i in (-.42,0,.42):
    link('hanger',(x,i,.52),(x,i,1.25-abs(i)*.49),.021,'cream',ROOT)
 elif kind=='pine':
  cube('vegetation_base',(0,0,.07),(1.52,1.2,.14),'pine',ROOT,.12)
  for p in ((-.48,.24,.92),(.37,.27,.79),(.03,-.31,.6)):tree(*p,ROOT)
 polish_tile(kind,ROOT)
 export(slug,title,'map',{'footprint_m':[2.2,1.95] if kind in ('station','bridge') else [1.90,1.62],'family':'tile' if kind in ('plot','large','start','switch','supply','hazard','park') else 'landmark','snap_origin':'centre-ground'})
addon=Path(__file__).resolve().with_name('lookdev.py')
exec(compile(addon.read_text(encoding='utf8'),str(addon),'exec'),globals())
cast=Path(__file__).resolve().with_name('cast_v13.py')
exec(compile(cast.read_text(encoding='utf8'),str(cast),'exec'),globals())
figure('char-courier','岚舟 · 长腿邮差','stride')
figure('char-fox','绒团 · 弹跳向导','hop')
figure('char-pilot','阿墨 · 涡轮机械师','glide')
figure('char-garden','蒲公英 · 旋伞园艺师','float')
celestial('spirit-sun','晴铃 · 日轮之神','sun')
celestial('spirit-fog','雾伞 · 雨夜之神','fog')
celestial('spirit-sprout','芽芽 · 掌叶之神','sprout')
for n,t,k in [('landmark-wing-gate','双翼潮门','wing'),('landmark-island-windmill','海风彩帆风塔','wind'),('landmark-pearl-shrine','浮珠神殿','shrine'),('landmark-palm','风弯椰林','palm'),('landmark-island-rock','蚀刻砂岩','rock')]:island_asset(n,t,k)
for n,t,k in [('build-house','暖瓦住宅','home'),('build-tower','租赁公寓','tower'),('build-mall','橙帆商场','mall'),('build-bank','海街银行','bank'),('build-shop','卡牌商店','shop'),('build-lotto','彩壳售票所','lotto'),('build-news','灯塔新闻亭','news'),('build-magic','星砂魔法屋','magic')]:building(n,t,k)
for n,t,k in [('tile-plot','普通地产格','plot'),('tile-large','大型地产格','large'),('tile-park','街心公园','park'),('tile-start','出发拱门','start'),('tile-switch','岔路机关','switch'),('tile-supply','热斗补给格','supply'),('tile-hazard','热斗冲击格','hazard'),('landmark-lighthouse','港口灯塔','lighthouse'),('landmark-station','水城车站','station'),('landmark-bridge','双拱渡桥','bridge'),('landmark-pine','三株坡林','pine')]:scenery(n,t,k)
for n,t,k in [('landmark-cart','港湾甜点推车','cart'),('landmark-flowerbed','彩虹街角花圃','flowers'),('landmark-buoy','岛湾信标浮标','buoy')]:seasonal_set(n,t,k)
for n,t,k in [('prop-die','彩釉骰子','die'),('prop-remote','定点遥控器','remote'),('prop-hammer','施工糖果锤','hammer'),('prop-compass','调头罗盘','compass'),('prop-shield','青瓷护盾','shield'),('prop-burst','冲击玩具弹','burst'),('prop-trap','弹簧陷阱垫','trap'),('prop-charm','好运流苏坠','charm'),('prop-coin','港币筹码','coin'),('prop-card','通用法术卡','card'),('prop-ticket','城市兑奖券','ticket'),('prop-gift','补给礼盒','gift'),('prop-trophy','赛季奖杯','trophy')]:prop(n,t,k)
# Separate, editable source collections placed on a contact-sheet grid. Exported assets remain at the origin.
for i,m in enumerate(MODELS):
 co=bpy.data.collections[m['collection']];o=next(x for x in co.objects if x.parent is None);o.location=((i%6)*3.4, -(i//6)*3.1, 0)
 for x in co.objects:
  if x.animation_data:
   # Muting all tracks keeps the source grid stable. Artists can unmute one named clip for preview.
   for t in x.animation_data.nla_tracks:t.mute=True
bpy.context.scene['author']='雾港赛季 · 原创资源包';bpy.context.scene['axis']='Blender Z-up | glTF Y-up | scale 1 metre';bpy.context.scene['editing']='Each collection is editable; transparent materials not required.'
bpy.ops.wm.save_as_mainfile(filepath=str(source.absolute()),compress=True)
for m in MODELS:m.pop('objects',None)
manifest={'schema':1,'id':'harbor-foundations-v1.3','axis':'Y-up glTF, front +Z, 1 metre, ground pivot at origin','license':'Original assets for this boardgame project; see project handoff notes. Three.js library is separately MIT licensed.','models':MODELS}
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('TOTAL',len(MODELS),sum(a['bytes'] for a in MODELS),flush=True)
