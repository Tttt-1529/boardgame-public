"""Original v1.2 look development. Loaded with the base Blender mesh helpers."""
def stitch(n,a,b,color,root,steps=5):
 a,b=Vector(a),Vector(b)
 for i in range(steps):link(n,a.lerp(b,(i+.11)/steps),a.lerp(b,(i+.65)/steps),.013,color,root,vertices=8)
def sparkle(n,p,r,mat_,root):
 x,y,z=p
 for a in (0,PI/2,PI/4,-PI/4):
  length=r if a in (0,PI/2) else r*.48
  dx,dz=math.sin(a)*length,math.cos(a)*length
  link(n,(x-dx,y,z-dz),(x+dx,y,z+dz),length*.13,mat_,root,vertices=8)
def polish_character(hat,head,body,coat,trim,arms):
 iris={'captain':'deep','hood':'wood','pilot':'blue','bloom':'pine'}[hat]
 for sign in (-1,1):
  x=sign*.14
  curve('expressive brow',[(x-.066,-.301,.422),(x,-.330,.459+sign*.009),(x+.066,-.299,.426)],.020,'ink',head)
  curve('upper eyelid',[(x-.060,-.330,.316),(x,-.347,.378),(x+.060,-.33,.327)],.010,'cocoa',head)
  sph('iris lacquer',(x,-.36,.29),(.026,.011,.042),iris,head,detail=14)
  sph('white magazine glint',(x-.013,-.371,.317),(.016,.009,.017),'cream',head,detail=12)
  sph('small glint',(x+.010,-.371,.274),(.008,.006,.009),'cream',head,detail=12)
  for i in range(3):sph('freckle',(sign*(.167+i*.024),-.322+i*.009,.175-.012*(i%2)),(.011,.007,.011),'amber',head,detail=10)
  if hat!='hood':
   sph('outer ear',(sign*.391,-.05,.265),(.102,.075,.118),'skin',head,detail=16)
   sph('inner ear',(sign*.434,-.089,.263),(.051,.021,.070),'clay',head,detail=14)
  x=sign*.191
  curve('painted boot line',[(x-.134,-.089,.125),(x,-.275,.125),(x+.134,-.083,.125)],.019,'paper',body)
  for yp in (-.210,-.159):link('boot lace',(x-.061,yp,.218),(x+.065,yp,.221),.015,trim,body,vertices=8)
 stitch('jacket zip stitching',(0,-.281,1.081),(0,-.287,.615),'cream',body,8)
 for z in (.71,.82,.94):cyl('brass button',(.062,-.293,z),.033,.023,'gold',body,12,rot=(PI/2,0,0))
 for i,arm in enumerate(arms):
  sign=1 if i else -1
  cube('cuff patch',(sign*.137,-.143,-.253),(.119,.038,.064),'paper',arm,.012)
  sph('thumb crease',(sign*.164,-.165,-.328),(.058,.032,.071),'cream',arm,detail=12)
 if hat=='captain':
  for sign in (-1,1):curve('cap seam',[(sign*.28,-.145,.523),(sign*.20,-.161,.652),(sign*.040,-.021,.759)],.014,'cream',head)
  cube('mail jacket pocket',(-.201,-.254,.922),(.182,.071,.159),'deep',body,.036)
  stitch('bag strap',(-.27,-.241,1.106),(.172,-.250,.618),'wood',body,10)
  cube('satchel clasp',(0,.448,.919),(.166,.032,.114),'gold',body,.024)
 elif hat=='hood':
  for sign in (-1,1):
   sph('fox muzzle',(sign*.066,-.334,.144),(.098,.041,.069),'cream',head,detail=17)
   curve('hood stitching',[(sign*.32,-.137,.546),(sign*.372,-.179,.380),(sign*.311,-.193,.159)],.013,'paper',head)
  sph('velvet fox nose',(0,-.382,.196),(.052,.031,.034),'cocoa',head,detail=17)
  sph('violet neck charm',(0,-.290,1.101),(.081,.034,.075),'violet',body,detail=14)
 elif hat=='pilot':
  curve('air goggle bridge',[(-.069,-.36,.504),(0,-.42,.513),(.069,-.36,.504)],.032,'gold',head)
  for x in (-.14,.14):link('goggle gloss',(x-.056,-.393,.479),(x+.038,-.387,.549),.014,'cream',head,vertices=9)
  for sign in (-1,1):curve('aviator wing emblem',[(sign*.126,-.284,.831),(sign*.172,-.287,.901),(sign*.255,-.231,.923)],.023,'gold',body)
 else:
  for i in range(9):
   a=2*PI*i/9
   sph('petal embroidered point',(math.sin(a)*.403,-.086,.33+math.cos(a)*.409),(.033,.022,.091),'paper',head,(0,a,0),12)
  for x in (-.12,.12):link('apron suspender',(x,-.298,.869),(x*1.63,-.204,1.098),.031,'deep',body,vertices=10)
  cube('seed pouch',(.212,-.278,.714),(.137,.093,.151),'teal',body,.027)
 action(body,'Cast','location',[(0,0,z) for z in (0,.073,.135,.045,0)])
 action(body,'Flinch','rotation_euler',[(x,0,z) for x,z in [(0,0),(-.17,.081),(.117,-.092),(-.046,.039),(0,0)]])
 for i,arm in enumerate(arms):
  sign=1 if i else -1
  action(arm,'Cast','rotation_euler',[(x,sign*y,0) for x,y in [(0,0),(-.47,-.33),(-1.12,-.58),(-.61,-.26),(0,0)]])
def polish_spirit(mark,root,accent):
 tone={'sun':'amber','fog':'sky','sprout':'cream'}[mark]
 for j in range(7):
  a=j*2*PI/7
  tor('cloud curls',(math.sin(a)*.355,.084+math.cos(a)*.133,.572),.080,.020,'cream' if j%2 else 'sky',root)
 for x in (-.102,.102):sph('starry pupil',(x-.010,-.319,.998),(.016,.009,.019),'cream',root,detail=12)
 cyl('collar bell',(0,-.281,.647),.075,.098,tone,root,14,.033)
 sph('bell bead',(0,-.285,.577),(.035,.036,.038),'gold',root,detail=12)
 if mark=='sun':
  for x in (-.47,.47):sparkle('halo star',(x,-.025,1.235),.119,tone,accent)
  tor('warm aura',(0,0,.427),.438,.024,'gold',root)
 elif mark=='fog':
  for j in range(5):
   a=j*PI*.4;link('umbrella rib',(0,-.023,1.42),(.369*math.sin(a),.369*math.cos(a),1.324),.017,'cream',root,vertices=10)
  curve('loop of sea fog',[(-.458,-.103,.647),(-.581,-.141,.521),(-.383,-.07,.440),(-.213,.10,.439)],.043,'sky',root)
 else:
  for j in range(4):
   a=j*PI*.5;sph('loose flying seed',(.455*math.sin(a),.143*math.cos(a),1.091+j*.059),(.052,.050,.065),tone,accent,detail=12)
def polish_building(kind,root):
 for side in (-1,1):
  cube('ceramic corner base',(side*.716,-.390,.103),(.175,.41,.153),'paper',root,.041)
  cube('moulded lamp',(side*.237,-.604,.553),(.108,.101,.181),'gold',root,.040)
 if kind in ('home','shop','mall'):
  for side in (-1,1):
   x=side*.688;cube('planter',(x,-.694,.102),(.228,.222,.192),'clay',root,.036)
   for n in range(3):sph('planter foliage',(x+(n-1)*.064,-.718,.192+[.025,.09,.042][n]),(.056,.057,.071),'sprout' if n==1 else 'pine',root,detail=12)
 if kind=='home':
  for z in range(4):
   for j in range(5-z):
    x=(j-(4-z)*.5)*.203
    cube('colored roof slate',(x,-.486+.10*z,1.047+z*.113),(.189,.113,.036),'clay',root,.010,(.50,0,0))
 if kind in ('bank','tower'):
  for j in range(5):cube('brass bead',(-.49+j*.245,-.53,1.055 if kind=='bank' else 1.50),(.091,.054,.049),'gold' if j%2 else 'paper',root,.012)
 if kind in ('shop','lotto','news','magic'):
  cube('sign trim',(0,-.528,1.009),(1.66,.076,.064),'paper',root,.021)
  sparkle('gold sign symbol',(0,-.565,.876),.085,'gold',root)
def polish_tile(kind,root):
 if kind in ('plot','large','park','switch','supply','hazard','start'):
  rim={'plot':'gold','large':'clay','park':'sprout','switch':'gold','supply':'cream','hazard':'coral','start':'cream'}[kind]
  for y in (-.745,.745):cube('striped glaze tile edge',(0,y,.217),(1.59,.044,.072),rim,root,.013)
 if kind=='lighthouse':
  for i in range(5):
   z=.42+i*.133;tor('masonry trims',(0,0,z),.392+(1.06-z)*.09,.012,'paper' if i%2 else 'clay',root)
 if kind=='station':
  for x in (-.83,.83):
   cube('bollard foot',(x,-.706,.258),(.196,.170,.101),'gold',root,.032)
   cyl('tapered glass lamp',(x,-.705,.370),.06,.218,'sky',root,12,.034)
 if kind=='bridge':
  for y in (-.746,-.377,0,.377,.746):cube('cut foot-board',(0,y,.524),(1.35,.041,.024),'paper',root,.009)
 if kind=='pine':
  for j in range(7):
   a=j*PI*.63;sph('slope cobble',(.58*math.cos(a),.45*math.sin(a),.119),(.122,.071,.074),'stone',root,detail=12)
def prop(slug,title,kind):
 setup(slug,title)
 if kind=='die':
  cube('porcelain die',(0,0,.46),(.79,.79,.79),'cream',ROOT,.13)
  positions={1:[(0,0)],2:[(-1,-1),(1,1)],3:[(-1,-1),(0,0),(1,1)],4:[(-1,-1),(-1,1),(1,-1),(1,1)],5:[(-1,-1),(-1,1),(0,0),(1,-1),(1,1)],6:[(-1,-1),(-1,0),(-1,1),(1,-1),(1,0),(1,1)]}
  for side,n in [('-Y',1),('+Y',6),('-X',3),('+X',4),('+Z',5),('-Z',2)]:
   for u,v in positions[n]:
    a,b=u*.198,v*.198;r=.397
    p=(-r,a,.46+b) if side=='-X' else (r,a,.46+b) if side=='+X' else (a,-r,.46+b) if side=='-Y' else (a,r,.46+b) if side=='+Y' else (a,b,.46+(r if side=='+Z' else -r))
    sc=(.014,.059,.059) if 'X' in side else (.059,.014,.059) if 'Y' in side else (.059,.059,.014)
    sph('die pips',p,sc,'coral' if n==1 else 'ink',ROOT,detail=12)
 elif kind=='remote':
  cube('rubber radio',(0,0,.43),(.61,.24,.77),'teal',ROOT,.132)
  cube('digit display',(0,-.130,.599),(.399,.042,.239),'ink',ROOT,.055)
  for x in (-.113,0,.113):cyl('display LED',(x,-.161,.601),.036,.025,'mint',ROOT,12,rot=(PI/2,0,0))
  for x in (-.124,.124):cyl('selector dial',(x,-.155,.35),.078,.060,'gold',ROOT,16,rot=(PI/2,0,0))
  link('radio aerial',(.167,0,.78),(.286,.013,1.025),.031,'gold',ROOT);sph('aerial red cap',(.286,.013,1.026),(.053,.055,.056),'coral',ROOT,detail=12)
 elif kind=='hammer':
  link('toy mallet handle',(0,0,.076),(0,0,.727),.088,'wood',ROOT)
  for i in range(5):tor('grip bands',(0,0,.154+i*.062),.084,.015,'gold',ROOT)
  cube('candy mallet',(0,0,.727),(.665,.317,.321),'clay',ROOT,.082)
  for x in (-.301,.301):cube('mallet bumpers',(x,0,.728),(.136,.322,.321),'cream',ROOT,.066)
 elif kind=='compass':
  for mat_,r,d,y in [('violet',.35,.095,.02),('gold',.315,.074,-.035),('iris',.277,.05,-.071)]:cyl('direction medallion',(0,y,.405),r,d,mat_,ROOT,24,rot=(PI/2,0,0))
  link('roundabout pointer',(-.163,-.113,.408),(.083,-.113,.408),.064,'cream',ROOT,vertices=10)
  cyl('pointer tip',(.136,-.117,.407),.133,.190,'cream',ROOT,3,.014,(0,PI/2,0))
 elif kind=='shield':
  sph('gold shield shell',(0,0,.481),(.356,.106,.431),'gold',ROOT)
  sph('shield enamel',(0,-.07,.483),(.29,.084,.344),'sky',ROOT)
  sph('varnish highlight',(-.066,-.149,.535),(.14,.018,.191),'cream',ROOT,detail=16)
  sparkle('guard star',(0,-.163,.488),.159,'blue',ROOT)
  tor('rear handle',(0,.086,.488),.127,.043,'cocoa',ROOT,(PI/2,0,0))
 elif kind=='burst':
  sph('toy rebound orb',(0,0,.401),(.288,.282,.29),'coral',ROOT)
  tor('cheer seam',(0,0,.40),.286,.031,'cream',ROOT,(.31,.41,.30))
  tor('energy seam',(0,0,.4),.285,.022,'gold',ROOT,(1.52,.64,.72))
  sparkle('toy insignia',(0,-.296,.405),.134,'paper',ROOT)
  for i in range(4):
   a=i*PI/2;sph('rubber bumpers',(.257*math.cos(a),.257*math.sin(a),.39),(.075,.075,.075),'amber',ROOT,detail=12)
 elif kind=='trap':
  cyl('trick pad body',(0,0,.131),.398,.231,'violet',ROOT,18)
  tor('warning rim',(0,0,.244),.341,.04,'gold',ROOT)
  cyl('push button',(0,0,.263),.186,.122,'coral',ROOT,16,.157)
  for i in range(8):
   a=i*PI/4;cube('light stripes',(.283*math.cos(a),.283*math.sin(a),.249),(.1,.068,.044),'ink',ROOT,.013,(0,0,a))
  sparkle('trap cross',(0,-.157,.324),.082,'cream',ROOT)
 elif kind=='charm':
  tor('thread loop',(0,0,.850),.128,.025,'gold',ROOT,(PI/2,0,0))
  sph('lucky disc',(0,0,.465),(.322,.104,.273),'gold',ROOT)
  tor('brass frame',(0,-.107,.465),.218,.025,'amber',ROOT,(PI/2,0,0))
  sparkle('luck engraving',(0,-.131,.459),.172,'cream',ROOT)
  for x,z in [(-.09,.117),(0,.083),(.09,.120)]:link('silk tassel',(x,0,.241),(x,0,z),.026,'coral',ROOT,.017,10)
 elif kind=='coin':
  for j in range(3):
   cyl('city token',(-.04+j*.04,0,.085+j*.115),.30,.11,'gold' if j%2 else 'amber',ROOT,28)
   tor('mint rim',(-.04+j*.04,0,.138+j*.115),.26,.015,'paper',ROOT)
  cyl('mint stamp',(.04,0,.376),.102,.018,'gold',ROOT,5)
 elif kind in ('card','ticket'):
  c=kind=='card';main='violet' if c else 'clay';w=.55 if c else .76
  cube('card core',(0,0,.389),(w,.047,.771 if c else .46),'paper',ROOT,.068)
  cube('color face',(0,-.042,.389),(w-.077,.025,.655 if c else .35),main,ROOT,.058)
  sparkle('embossed star',(0,-.060,.390),.155,'gold',ROOT)
 elif kind=='gift':
  cube('decorated gift',(0,0,.323),(.643,.583,.581),'teal',ROOT,.075)
  cube('gift lid',(0,0,.598),(.700,.640,.149),'mint',ROOT,.049)
  cube('satin gift strap',(0,-.300,.325),(.112,.051,.582),'gold',ROOT,.020)
  cube('top gift strap',(0,0,.684),(.113,.642,.037),'gold',ROOT,.017)
  for x in (-.131,.131):
   o=tor('fabric bow',(x,0,.748),.112,.031,'gold',ROOT,(PI/2,0,0));o.scale=(1.22,1,.68)
 elif kind=='trophy':
  cube('cup base',(0,0,.093),(.46,.4,.172),'deep',ROOT,.051)
  cyl('cup stem',(0,0,.268),.077,.330,'gold',ROOT,16,.104)
  cyl('trophy cup',(0,0,.550),.180,.31,'gold',ROOT,24,.296)
  tor('cup lip',(0,0,.716),.282,.041,'paper',ROOT)
  for x in (-.263,.263):tor('cup handles',(x,0,.565),.116,.037,'amber',ROOT,(PI/2,0,0))
  sparkle('trophy badge',(0,-.253,.553),.101,'cream',ROOT)
 empty('socket_preview',(0,0,.45),ROOT)
 export(slug,title,'prop',{'family':'props-and-rewards','origin':'centre-ground','sockets':['socket_preview']})
def seasonal_set(slug,title,kind):
 setup(slug,title)
 if kind=='cart':
  cube('street-cart shell',(0,0,.428),(1.24,.70,.53),'clay',ROOT,.064)
  cube('cart counter',(0,0,.726),(1.47,.82,.117),'paper',ROOT,.043)
  for x in (-.51,.51):
   for side in (-1,1):link('cart canopy poles',(x,side*.25,.65),(x,side*.253,1.18),.034,'wood',ROOT)
   cyl('cart wheel',(x,.344,.191),.203,.12,'ink',ROOT,20,rot=(PI/2,0,0))
   cyl('cart gold hub',(x,.415,.191),.091,.036,'gold',ROOT,16,rot=(PI/2,0,0))
  for i in range(7):cube('striped roof',(-.63+i*.21,0,1.232),(.212,.924,.105),'cream' if i%2 else 'coral',ROOT,.033)
  for x in (-.36,0,.35):sph('tray of fruit',(x,-.125,.804),(.105,.10,.087),'sprout' if x>0 else 'amber',ROOT,detail=14)
 elif kind=='flowers':
  cube('garden lip',(0,0,.087),(1.57,1.03,.186),'paper',ROOT,.14)
  cube('garden tray',(0,0,.181),(1.43,.9,.084),'pine',ROOT,.088)
  for i in range(13):
   a=i*2.399;R=.10+i*.039;x=math.cos(a)*R;y=math.sin(a)*R*.63;z=.271+(i%5)*.064
   link('garden stems',(x,y,.221),(x,y,z-.031),.022,'mint',ROOT,vertices=8)
   for j in range(5):
    t=j*2*PI/5
    sph('rainbow petals',(x+.040*math.cos(t),y+.040*math.sin(t),z),(.047,.047,.029),['clay','gold','iris'][i%3],ROOT,detail=10)
   sph('flower heart',(x,y,z+.022),(.033,.033,.014),'cream',ROOT,detail=10)
 else:
  cyl('harbor floater',(0,0,.118),.402,.224,'water',ROOT,20,.427)
  cyl('signal harbor buoy',(0,0,.38),.271,.490,'coral',ROOT,18,.199)
  for z in (.430,.55):tor('painted band',(0,0,z),.222,.035,'cream',ROOT)
  cyl('lantern mount',(0,0,.654),.137,.231,'ink',ROOT,14,.126)
  sph('gloss lantern bulb',(0,0,.788),(.145,.145,.134),'gold',ROOT,detail=18)
 export(slug,title,'map',{'footprint_m':[1.57,1.10],'family':'decor','snap_origin':'centre-ground'})
