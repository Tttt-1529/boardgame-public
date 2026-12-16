"""Playground-scale original cast. Local +Z height and -Y front, exported Y-up."""
palette.update({'petrol':'135F6F','seafoam':'32B29A','vermilion':'F9424D','champagne':'FFEAB2','peach':'ECA477','umber':'A96C57','brownskin':'AC6145','darkskin':'794535','plum':'6C355A','hair':'273250','steel':'425974','pink':'F35D87','electric':'8C86FF','turquoise':'40D5D1','lilac':'BD9BF3','lime':'A8E461','sunshine':'FFC04B','lavender':'D6C0FF','flood':'56A5B2','shell':'FFF5E3','jade':'1E9B88','redbean':'8A3B60','softcloud':'EDF9F1','leaf':'5DBC62'})
def eyes(head,w,y,z,wide=.060,style='ink'):
 for i in (-1,1):
  sph('eye_white',(i*w,y,z),(wide+.024,.033,.080),'shell',head)
  sph('eye_pupil',(i*w+.013,y-.026,z+.008),(wide*.74,.015,.067),style,head)
  sph('eye_catchlight',(i*w+.004,y-.038,z+.033),(.018,.009,.021),'cream',head)
def rig_arms(torso,anchors,ends,thick,sleeve,hand):
 out=[]
 for i,(a,b) in enumerate(zip(anchors,ends)):
  arm=empty('pivot_arm_'+str(i),a,torso)
  end=Vector(b)
  link('fitted sleeve',(0,0,0),end*.76,thick,sleeve,arm,thick*.81)
  sph('expressive hand',end,(thick*.89,thick*.84,thick*.98),hand,arm)
  out.append(arm)
 return out
def limb_pair(parent,sep,start,z,rad,trouser,boot):
 legs=[]
 for s in (-1,1):
  a=empty('pivot_leg_'+str(s),(s*sep,0,start),parent)
  link('trouser',(.0,0,.04),(.0,0,-z+.08),rad,trouser,a,rad*.80)
  cube('shoe',(0,-rad*.55,-z),(rad*2.0,rad*2.9,rad*1.1),boot,a,.095)
  legs.append(a)
 return legs
def port(r,name,p):
 return empty('socket_'+name,p,r)
def swing(o,clip,axis,feel):
 v=[]
 for f in feel:
  k=list(o.rotation_euler);k[axis]+=f;v.append(tuple(k))
 action(o,clip,'rotation_euler',v)
def lift(o,clip,e):
 action(o,clip,'location',[(o.location.x,o.location.y,o.location.z+h) for h in e])
def sway_generic(torso,arms,head,mood):
 swing(head,'Idle',1,[0,.045,0,-.032,0])
 for i,a in enumerate(arms):
  swing(a,'Cast',i%2,[0,-.14,-.79-mood,-.42,0] if i==1 else [0,.23,.32,.2,0])
 swing(torso,'Cast',0,[0,-.10,-.20,.07,0])
 swing(torso,'Flinch',1,[0,-.28-mood*.12,.39,-.15,0])
 lift(torso,'Flinch',[0,.10,.04,0,0])
 for i,a in enumerate(arms):swing(a,'Flinch',1,[0,(-1 if i==0 else 1)*.44,.18,0,0])
 swing(head,'Celebrate',2,[0,-.14,.20,-.12,0])
 for i,a in enumerate(arms):swing(a,'Celebrate',1,[0,(1 if i==0 else -1)*.78,(1 if i==0 else -1)*1.16,(1 if i==0 else -1)*.61,0])
 lift(torso,'Celebrate',[0,.19,.31,.05,0])
def figure(slug,title,key):
 r=setup(slug,title);torso=empty('pivot_performance',(0,0,0),r)
 if key=='stride':
  # Long limbs, lean waist, pointed hat and oversize diagonal crossbag.
  head=empty('pivot_head',(0,-.025,2.05),torso)
  sph('long ovoid face',(0,0,0),(.32,.265,.364),'peach',head)
  sph('chin',(0,-.14,-.16),(.209,.163,.19),'peach',head)
  eyes(head,.128,-.236,.042,.041)
  for side in (-1,1):
   link('straight brow',(side*.19,-.232,.151),(side*.083,-.25,.168),.021,'hair',head)
   sph('ear',(side*.291,0,-.04),(.064,.09,.109),'peach',head)
  sph('small nose',(0,-.274,-.054),(.065,.057,.065),'peach',head)
  curve('calm grin',[(-.080,-.260,-.142),(0,-.286,-.167),(.096,-.251,-.137)],.010,'redbean',head)
  cube('ridged tall messenger cap',(0,.031,.329),(.63,.41,.28),'petrol',head,.09,(.14,-.12,0))
  sph('deep visor',(0,-.240,.273),(.365,.20,.046),'seafoam',head)
  sph('wing badge',(0,-.198,.375),(.12,.029,.047),'champagne',head)
  cyl('tailored coat',(0,0,1.197),.252,.78,'petrol',torso,18,.36)
  cube('coat pale placket',(0,-.262,1.235),(.063,.027,.58),'seafoam',torso,.013)
  for i in range(4):sph('brass stud',(.042,-.280,1.06+i*.13),(.023,.014,.022),'gold',torso)
  tor('tight collar',(0,0,1.605),.23,.052,'seafoam',torso)
  link('diagonal satchel harness',(-.22,-.305,1.55),(.33,-.252,1.017),.031,'wood',torso)
  cube('side postbag',(.376,-.054,1.011),(.31,.38,.38),'amber',torso,.073,(-.05,.21,.07))
  cube('leather bag flap',(.412,-.268,1.104),(.253,.045,.17),'champagne',torso,.031)
  cube('rear mail roll',(0,.233,1.42),(.42,.230,.31),'blue',torso,.075)
  arms=rig_arms(torso,[(-.315,0,1.49),(.315,0,1.49)],[(-.13,-.041,-.60),(.11,-.12,-.54)],.102,'seafoam','peach')
  legs=limb_pair(r,.159,.83,.765,.105,'night','cocoa')
  for i,l in enumerate(legs):swing(l,'Step',0,[.53*(-1)**i,0,-.53*(-1)**i,0,.53*(-1)**i])
  for i,a in enumerate(arms):swing(a,'Step',0,[-.40*(-1)**i,0,.40*(-1)**i,0,-.40*(-1)**i])
  lift(torso,'Step',[0,.038,0,.038,0]);swing(torso,'Step',2,[-.06,0,.06,0,-.06])
 elif key=='hop':
  # Short pear outline, geometric ears and offset cheek bangs. Large feet, spring rebound.
  head=empty('pivot_head',(0,-.062,1.34),torso)
  sph('cheek oval face',(0,0,-.055),(.438,.291,.333),'umber',head)
  sph('hood outer',(0,.111,.055),(.489,.275,.396),'coral',head)
  for s in (-1,1):
   ear=cyl('triangular hood ear',(s*.294,.037,.415),.165,.421,'vermilion',head,3,.015,(.12,s*.28,.08))
   cyl('pink inner ear',(s*.293,-.095,.417),.09,.269,'shell',head,3,.008,(.13,s*.28,.08))
   sph('sun freckles',(s*.274,-.268,-.123),(.073,.024,.039),'peach',head)
  for s in (-1,1):sph('asymmetric thick fringe',(s*.186,-.235,.192),(.232,.084,.072),'plum',head,(0,s*.33,-.07))
  eyes(head,.158,-.274,-.016,.065,'plum')
  sph('button nose',(0,-.307,-.126),(.072,.043,.047),'peach',head)
  curve('quick smile',[(-.083,-.28,-.19),(0,-.316,-.209),(.078,-.279,-.184)],.011,'plum',head)
  sph('pear torso',(0,.0,.59),(.40,.301,.391),'clay',torso)
  sph('front body panel',(0,-.235,.542),(.269,.146,.254),'champagne',torso)
  tor('scarf wrap',(0,-.02,.922),.286,.059,'pink',torso)
  cube('waving scarf',(-.29,.217,1.018),(.117,.54,.098),'pink',torso,.035,(.27,.02,.33))
  tail=empty('pivot scarf tail',(0,.22,.57),torso)
  curve('soft hood styling tail',[(0,0,0),(.17,.194,.07),(.44,.289,.16),(.56,.43,.41)],.104,'vermilion',tail)
  sph('white hood tail tip',(.55,.41,.40),(.14,.091,.15),'shell',tail,(0,-.27,0))
  arms=rig_arms(torso,[(-.361,0,.715),(.361,0,.715)],[(-.128,-.047,-.32),(.15,-.123,-.27)],.107,'clay','umber')
  legs=limb_pair(torso,.168,.31,.248,.117,'cream','cocoa')
  lift(torso,'Step',[0,.22,.09,0,0]);swing(torso,'Step',0,[.19,-.22,-.07,.24,.19])
  swing(tail,'Step',1,[.12,.47,.10,-.18,.12])
  for a in arms:swing(a,'Step',0,[.43,.17,-.36,.40,.43])
 elif key=='glide':
  # Wide trapezoid and a rectangular visor; two in-world wheel pods.
  head=empty('pivot_head',(0,.013,1.43),torso)
  cube('square face',(0,-.123,-.031),(.61,.44,.548),'peach',head,.143)
  cube('aviator fuselage cap',(0,.027,.225),(.815,.60,.421),'steel',head,.079)
  cube('front visor aluminum housing',(0,-.335,.079),(.717,.126,.227),'shell',head,.066)
  cube('single curved visor',(0,-.409,.079),(.647,.051,.153),'blue',head,.027)
  for s in (-1,1):
   cyl('ear radio disk',(s*.414,.032,.03),.138,.117,'vermilion',head,24,None,(0,PI/2,0))
   cube('visor reflections',(s*.169,-.438,.101),(.086,.02,.055),'turquoise',head,.017,(0,.42,0))
  sph('small nose',(0,-.372,-.080),(.079,.065,.059),'peach',head)
  curve('engineer mustache',[(-.15,-.34,-.117),(0,-.398,-.158),(.15,-.34,-.117)],.028,'hair',head)
  link('antenna',(.254,.136,.35),(.367,.18,.64),.024,'steel',head)
  sph('antenna cap',(.367,.18,.63),(.063,.06,.062),'vermilion',head)
  cube('wide boiler vest',(0,.024,.84),(.94,.65,.67),'iris',torso,.139)
  cube('harness console',(0,-.328,.88),(.49,.10,.256),'plum',torso,.042)
  for i,m in enumerate(('electric','lime','clay')):sph('vest panel stud',(-.14+i*.14,-.39,.898),(.037,.026,.036),m,torso)
  for s in (-1,1):
   cube('boiler pack',(s*.264,.446,.89),(.34,.233,.49),'steel',torso,.079)
   cube('machine shoulder',(s*.418,-.015,1.117),(.29,.32,.188),'shell',torso,.05)
   cube('short legs',(s*.205,0,.423),(.226,.42,.216),'night',torso,.056)
  arms=rig_arms(torso,[(-.47,0,1.05),(.47,0,1.05)],[(-.165,-.10,-.375),(.144,-.13,-.345)],.141,'steel','peach')
  carrier=empty('pivot trolley',(0,0,.21),r)
  cube('wheel pod deck',(0,0,0),(1.43,.79,.213),'steel',carrier,.08)
  cube('safety tread',(0,-.034,.109),(1.20,.63,.068),'violet',carrier,.019)
  for s in (-1,1):
   for y in (-.23,.23):
    rad=empty('pivot_motor_wheel',(s*.574,y,-.057),carrier)
    cyl('rubber wheel',(0,0,0),.15,.191,'night',rad,20,None,(0,PI/2,0))
    cube('wheel colored hub',(s*.103,0,0),(.02,.163,.163),'turquoise',rad,.017)
    swing(rad,'Step',0,[0,PI/2,PI,3*PI/2,2*PI])
    cube('radiator fin',(s*.697,y,.042),(.044,.137,.044),'vermilion',carrier,.011)
  swing(torso,'Step',0,[.09,.16,.10,.14,.09]);swing(carrier,'Step',2,[0,-.07,0,.072,0])
  lift(torso,'Step',[0,.031,.028,.031,0])
 else:
  # Broad petal silhouette; trumpet skirt, no long flyaway limbs, sunshade on lightweight hoop.
  head=empty('pivot_head',(0,-.035,1.42),torso)
  sph('warm face',(0,-.071,-.018),(.302,.245,.292),'brownskin',head)
  for i in range(8):
   a=i*PI/4;sph('rounded curls',(.302*math.cos(a),-.007,.305*math.sin(a)+.036),(.127,.142,.124),'darkskin',head)
  for s in (-1,1):tor('round ear pendant',(s*.27,-.138,-.112),.058,.016,'gold',head,(PI/2,0,0))
  eyes(head,.112,-.289,.019,.037,'plum')
  sph('tiny rolled nose',(0,-.319,-.061),(.059,.040,.052),'brownskin',head)
  curve('cheerful rounded smile',[(-.088,-.291,-.112),(0,-.325,-.159),(.092,-.279,-.100)],.020,'redbean',head)
  cyl('pot top hat',(0,0,.31),.282,.235,'gold',head,24,.22)
  tor('horizontal petal hat',(0,0,.244),.324,.037,'champagne',head)
  for i in range(7):
   a=i*2*PI/7;sph('petal brim',(math.cos(a)*.33,math.sin(a)*.33,.258),(.19,.085,.059),'sunshine',head,(0,.095,a))
  cyl('trumpet shaped skirt',(0,.02,.47),.52,.56,'jade',torso,24,.305)
  tor('dress edge',(0,.02,.220),.511,.052,'lime',torso)
  tor('belt',(0,.02,.745),.315,.040,'redbean',torso)
  sph('round torso',(0,.02,.883),(.316,.247,.297),'teal',torso)
  for a in (-.59,-.28,.05,.37,.63):
   link('embroidered skirt pleat',(.34*math.sin(a),-.30*math.cos(a),.708),(.51*math.sin(a),-.49*math.cos(a),.265),.016,'leaf',torso)
  for s in (-1,1):sph('dress shoe',(s*.17,-.096,.135),(.139,.206,.091),'plum',torso)
  arms=rig_arms(torso,[(-.294,0,.984),(.294,0,.984)],[(-.183,-.075,-.23),(.156,-.252,.01)],.107,'sunshine','brownskin')
  parasol=empty('pivot parasol',(.544,-.264,1.057),torso)
  link('parasol shaft',(0,0,-.31),(.15,.04,.86),.024,'wood',parasol)
  dome=cyl('scalloped fabric parasol',(.15,.04,.81),.436,.244,'pink',parasol,12,.081,(0,.12,0))
  for i in range(8):
   a=2*PI*i/8
   sph('cloth petals',(.15+math.cos(a)*.347,.04+math.sin(a)*.347,.705),(.123,.139,.032),'cream' if i%2 else 'coral',parasol,rot=(0,.13,a))
  swing(parasol,'Step',2,[0,PI/8,PI/4,PI/8,0]);swing(parasol,'Cast',1,[0,-.29,-.54,-.22,0])
  lift(torso,'Step',[0,.092,.15,.061,0]);swing(torso,'Step',1,[-.14,0,.14,0,-.14])
 sway_generic(torso,arms,head,{'stride':.04,'hop':.22,'glide':.02,'float':.16}[key])
 port(r,'ground',(0,0,0));port(arms[0],'hand_L',(0,0,-.29));port(arms[1],'hand_R',(0,0,-.27));port(head,'head',(0,0,.39));port(torso,'back',(0,.31,1.05));port(torso,'item',(0,-.26,1.14));port(torso,'effect',(0,-.22,1.19))
 export(slug,title,'character',{'articulation':'original keyed rigid parts','movement':key,'sockets':['socket_hand_L','socket_hand_R','socket_back','socket_item','socket_ground','socket_head','socket_effect'],'snap_origin':'feet-ground'},('Idle','Step','Celebrate','Cast','Flinch'))
def celestial(slug,title,key):
 r=setup(slug,title);body=empty('pivot_spirit',(0,0,0),r)
 if key=='sun':
  core=empty('pivot_sun_relief',(0,-.02,1.01),body)
  sph('flat eight-ray sun face',(0,0,0),(.442,.209,.45),'gold',core)
  for i in range(8):
   a=i*PI/4;x=.40*math.cos(a);z=.40*math.sin(a)
   link('long alternating sun ray',(x,.016,z),(.74*math.cos(a),.01,.74*math.sin(a)),.109,'sunshine' if i%2 else 'amber',core,.025,6)
  tor('round face frame',(0,-.158,0),.384,.039,'cream',core,(PI/2,0,0))
  eyes(core,.149,-.196,.064,.056)
  curve('ring smile',[(-.138,-.192,-.108),(0,-.217,-.164),(.129,-.197,-.105)],.020,'cocoa',core)
  tor('round long hanging brass orbit',(0,.088,.88),.75,.042,'gold',body,(1.22,.39,.27))
  for s in (-1,1):sph('dangling sun gem',(s*.56,.093,.43),(.078,.074,.095),'amber',body)
  swing(core,'Hover',1,[0,.13,0,-.13,0]);lift(body,'Hover',[0,.10,.17,.081,0])
  swing(core,'Bless',2,[0,.22,-.34,.16,0]);lift(body,'Bless',[0,.28,.43,.31,0])
 elif key=='fog':
  # Tall folded rain canopy with a narrow inverted comma body hanging below.
  cone=cyl('fluted rain umbrella',(0,0,1.35),.655,.62,'plum',body,10,.131,(0,.09,.16))
  for i in range(10):
   a=i*2*PI/10
   curve('umbrella stitched radial rib',[(.65*math.cos(a),.65*math.sin(a),1.056),(.44*math.cos(a),.44*math.sin(a),1.40),(.096*math.cos(a),.096*math.sin(a),1.67)],.020,'lilac',body)
   if i%2==0:sph('dripping tips',(.64*math.cos(a),.64*math.sin(a),1.025),(.036,.036,.094),'turquoise',body)
  curve('spectral comma body',[(0,.12,1.19),(.04,.053,.875),(-.11,.06,.51),(.02,.135,.29),(.24,.21,.185)],.117,'violet',body)
  sph('sleepy face',(0,-.051,.909),(.227,.173,.224),'lavender',body)
  for s in (-1,1):
   link('sleepy eyelid',(s*.058,-.220,.93),(s*.150,-.195,.918),.016,'plum',body)
   sph('glow eye',(s*.104,-.222,.905),(.025,.012,.027),'mint',body)
  curve('rain handle',[(0,0,1.23),(.07,0,1.0),(.045,.01,.73),(.24,.02,.58)],.029,'pink',body)
  lift(body,'Hover',[0,-.054,.083,.14,0]);swing(body,'Hover',1,[-.12,-.07,.125,.03,-.12])
  swing(body,'Bless',1,[0,.28,-.37,.15,0]);lift(body,'Bless',[0,.07,.37,.13,0])
 else:
  # Low, broad seed-crawler on a floating leaf. Views read as a sprout, not a person in a halo.
  leaf=sph('taper floating leaf base',(0,.044,.352),(.720,.436,.109),'jade',body,(0,.12,-.35))
  curve('bright leaf keel',[(-.65,.205,.36),(-.22,.08,.462),(.20,-.01,.464),(.64,-.175,.405)],.025,'lime',body)
  sph('seed body',(0,.0,.649),(.403,.326,.306),'sprout',body)
  sph('seed nose pad',(0,-.262,.644),(.253,.11,.144),'champagne',body)
  eyes(body,.152,-.329,.729,.042)
  for s in (-1,1):
   sph('sprout paw',(s*.245,-.223,.44),(.128,.171,.077),'pine',body)
   curve('sprout stalk',[(s*.024,0,.87),(s*.10,.053,1.045),(s*.28,.12,1.116)],.032,'jade',body)
   sph('blade leaf',(s*.285,.102,1.123),(.274,.099,.081),'leaf',body,(.17,-s*.22,s*.31))
  sph('berry crown',(0,.048,1.052),(.098,.092,.090),'clay',body)
  lift(body,'Hover',[0,.127,.16,.06,0]);swing(body,'Hover',0,[.078,0,-.078,0,.078])
  swing(body,'Bless',2,[0,PI/2,PI,3*PI/2,2*PI]);lift(body,'Bless',[0,.29,.50,.24,0])
 port(r,'ground',(0,0,0));port(body,'attachment',(0,0,.87));port(body,'aura',(0,0,.95));port(body,'head',(0,0,1.28))
 export(slug,title,'spirit',{'articulation':'original legend silhouettes','sockets':['socket_ground','socket_attachment','socket_aura','socket_head'],'snap_origin':'ground-projection'},('Hover','Bless'))
def island_asset(slug,title,key):
 r=setup(slug,title)
 if key=='wing':
  cyl('carved shell plinth',(0,0,.12),.58,.24,'jade',r,18,.54)
  cyl('split tide ring',(0,0,.287),.445,.145,'shell',r,18,.39)
  tor('gilded tide arch',(0,0,.90),.50,.071,'champagne',r,(PI/2,0,0))
  for s in (-1,1):
   for i in range(4):
    a=.86+.25*i
    sph('long wing tile',(s*(.53+i*.14),.012,1.10+i*.035),(.236,.081,.087),'shell' if i%2==0 else 'mint',r,(0,-s*a,0))
  sph('suspended pearl',(0,.01,.95),(.164,.164,.164),'turquoise',r)
 elif key=='wind':
  cyl('light sandstone skirt',(0,0,.468),.45,.936,'shell',r,12,.261)
  cyl('scalloped ocean roof',(0,0,1.079),.49,.44,'clay',r,12,.036)
  cyl('garden path base',(0,0,.072),.49,.13,'jade',r,20)
  cube('small foundry door',(0,-.421,.281),(.191,.081,.336),'wood',r,.043)
  cube('windmill hub',(0,-.439,.896),(.19,.195,.21),'amber',r,.04)
  for i in range(4):
   a=.53+i*PI/2;x=.41*math.sin(a);z=.896+.41*math.cos(a)
   cube('coastal sail',(x,-.496,z),(.169,.039,.66),'champagne',r,.023,rot=(0,a,0))
   link('sail spar',(0,-.516,.896),(x*1.78,-.516,.896+(z-.896)*1.78),.027,'wood',r)
 elif key=='shrine':
  for i in range(3):cyl('temple terraced steps',(0,0,.07+.115*i),.65-.092*i,.14,'shell' if i==1 else 'jade',r,16)
  for i in range(7):
   a=i*2*PI/7
   sph('shell fan',(math.sin(a)*.39,.13,.58+math.cos(a)*.17),(.17,.079,.32),'champagne',r,(0,a*.35,0))
  sph('mother of pearl',(0,-.11,.665),(.204,.168,.207),'pink',r)
  tor('shrine copper halo',(0,.115,.675),.37,.032,'amber',r,(PI/2,0,0))
 elif key=='palm':
  for i in range(7):cyl('curving palm segment',(.009*i*i,0,.11+i*.139),.108-i*.005,.17,'wood' if i%2==0 else 'paper',r,10,.103-i*.005,rot=(0,i*.064,0))
  for i in range(7):
   a=i*2*PI/7
   sph('tropical frond',(.325+.34*math.cos(a),.34*math.sin(a),1.005),(.427,.105,.063),'jade' if i%2 else 'leaf',r,(0,.29,a))
  for s in (-1,1):sph('coconut',(.34,.099*s,.92),(.098,.086,.106),'cocoa',r)
 else:
  for i in range(5):
   a=i*2*PI/5
   o=cyl('weathered sandstone spire',(.27*math.cos(a),.24*math.sin(a),.22+.04*i),.22+.026*i,.49+.09*i,'stone' if i%2 else 'cream',r,6,.11,(.10*i,-.12*i,i*.61))
   sph('coastal moss',(.34*math.cos(a),.30*math.sin(a),.089),(.181,.15,.072),'pine',r)
 export(slug,title,'map',{'family':'landmark','snap_origin':'centre-ground','footprint_m':[1.9,1.53]})
