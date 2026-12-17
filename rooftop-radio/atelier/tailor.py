"""Blender-native character masters. Run with blender -b --factory-startup -P tailor.py -- OUTPUT [rose|ruby].
Coordinates in this file are (horizontal, vertical, towards audience) in metres.
All source curves, clothing panels, cufflinks and prop sockets stay editable.
"""
import bpy, math, sys, os, json
from mathutils import Vector,Quaternion
from math import cos,sin,sqrt,pi,atan2
from pathlib import Path
argv=sys.argv[sys.argv.index('--')+1:]
out=Path(argv[0]).resolve()
out.mkdir(parents=True,exist_ok=True)
def vec(p): return Vector((p[0],-p[2],p[1]))
def mat(name,color,metal=0,rough=.56):
 m=bpy.data.materials.new(name)
 srgb=[int(color[i:i+2],16)/255 for i in [0,2,4]]
 m.diffuse_color=(*[c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in srgb],1)
 m.use_nodes=True
 shader=m.node_tree.nodes.get('Principled BSDF')
 for key,value in [('Base Color',m.diffuse_color),('Metallic',metal),('Roughness',rough),('Specular IOR Level',.26)]:
  shader.inputs[key].default_value=value
 return m

def materials():
 global black,grey,pearl,ivory,silk,coal,shoe,steel,chrome,dark,cream,gold,scarlet,wine,velvet,skin,curls,rose,blush,leaf,amber
 black=mat('01 • Carbon ink','191522')
 grey=mat('02 • Graphite','665967')
 pearl=mat('03 • Paper','fff9ef')
 ivory=mat('04 • Ivory barathea','f6efe2')
 silk=mat('05 • Satin facing','e2d9cd',.15,.29)
 coal=mat('06 • Silk bow','24212d',.09,.29)
 shoe=mat('07 • Patent Oxford','1c1925',.18,.21)
 steel=mat('08 • Sterling silver','ced7df',.69,.25)
 chrome=mat('09 • Polished edge','f6f9fc',.5,.14)
 dark=mat('10 • Engraved','292235',.12,.55)
 gold=mat('11 • Antique gilt','ffbf66',.46,.31)
 cream=mat('12 • Champagne','fff2ce')
 scarlet=mat('13 • Carmine wool','c32440')
 velvet=mat('14 • Velvet','8b1532')
 wine=mat('15 • Oxblood leather','71122c',.12,.28)
 skin=mat('16 • Warm ochre','e79869')
 curls=mat('17 • Mahogany','41202c')
 rose=mat('18 • Rosebud','ef1946')
 blush=mat('19 • Petal edge','ff5262')
 leaf=mat('20 • Leaf','32665a')
 amber=mat('21 • Saffron','ffae21')

def node(parent,name,pos=(0,0,0),data=None,material=None,rot=(0,0,0)):
 obj=bpy.data.objects.new(name,data)
 actors.objects.link(obj)
 obj.parent=parent
 obj.location=vec(pos)
 obj.rotation_mode='QUATERNION'
 obj.rotation_quaternion=Quaternion((0,0,1),rot[1])@Quaternion((0,1,0),-rot[2])@Quaternion((1,0,0),rot[0])
 if material:data.materials.append(material)
 if data is None:
  obj.empty_display_type='PLAIN_AXES';obj.empty_display_size=.025
 return obj

def mesh(parent,name,pts,faces,material,pos=(0,0,0),rot=(0,0,0),smooth=True):
 data=bpy.data.meshes.new(name)
 data.from_pydata([vec(p) for p in pts],[],faces)
 data.update()
 if smooth:
  for f in data.polygons:f.use_smooth=True
 return node(parent,name,pos,data,material,rot)
def mod(obj,kind,**props):
 m=obj.modifiers.new(kind.title(),kind)
 for key,v in props.items():setattr(m,key,v)
 return obj

def form(g,name,rings,material,at=(0,0,0),rot=(0,0,0),n=32,sub=0,pleat=0):
 pts=[];faces=[]
 for j,row in enumerate(rings):
  y,w,d,z,x=(*row,0,0)[:5]
  for i in range(n):
   a=2*pi*i/n;q=1+pleat*(1-j/(len(rings)-1))**2*cos(16*a)
   pts.append((x+w*sin(a)*q,y,z+d*cos(a)*q))
   if j:
    b=n*(j-1)+i;c=n*(j-1)+(i+1)%n
    faces.append((b,c,c+n,b+n))
 faces.append(tuple(range(n-1,-1,-1)))
 faces.append(tuple(range(len(pts)-n,len(pts))))
 obj=mesh(g,name,pts,faces,material,at,rot)
 if sub:mod(obj,'SUBSURF',levels=sub,render_levels=sub)
 return obj

def oval(g,name,pos,r,material,rot=(0,0,0),n=20):
 w,h,d=r
 return form(g,name,[(h*sin(a),w*cos(a),d*cos(a)) for a in [pi*(i/12-.4999) for i in range(13)]],material,pos,rot,n)
def cube(g,name,at,size,material,bevel,rot=(0,0,0)):
 x,y,z=[a/2 for a in size]
 v=[(x*k,y*j,z*i) for i in (-1,1) for j in (-1,1) for k in (-1,1)]
 o=mesh(g,name,v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(1,3,7,5),(0,4,6,2)],material,at,rot,False)
 return mod(o,'BEVEL',width=bevel,segments=3)

def line(g,name,pts,r,material=None,taper=True,sharp=False):
 data=bpy.data.curves.new(name,'CURVE')
 data.dimensions='3D';data.resolution_u=5
 data.bevel_depth=r;data.bevel_resolution=2;data.use_fill_caps=True
 spline=data.splines.new('BEZIER')
 spline.bezier_points.add(len(pts)-1)
 for i,(v,p) in enumerate(zip(spline.bezier_points,pts)):
  v.co=vec(p)
  v.handle_left_type=v.handle_right_type='VECTOR' if sharp else 'AUTO'
  v.radius=.13+.87*sin(i*pi/(len(pts)-1))**.45 if taper and len(pts)>2 else 1
 return node(g,name,data=data,material=material or black)

def panel(g,name,p,material,edge=None):
 o=mesh(g,name,p,[tuple(range(len(p)))],material,smooth=False)
 mod(o,'SOLIDIFY',thickness=.002)
 if edge:line(g,name+'.edge',p+[p[0]],.00155,edge,False,True)
 return o
def face(g,man):
 skinmat=pearl if man else skin
 profile=[(-.122,.004,.01,.062),(-.116,.026,.041,.036),(-.096,.049,.056,.023),(-.064,.073,.071,.013),(-.028,.087,.082,.005),(.007,.09,.085,.003),(.054,.091,.085,0),(.091,.08,.073,0),(.121,.046,.049),(.137,.004,.008)]
 if not man:profile=[(h*.94,w*1.04,d,z) for h,w,d,z in [(*row,0)[:4] for row in profile]]
 form(g,'Sculpt • cheek and jaw',profile,skinmat,n=56,sub=1)
 def surface(x,y):
  for a,b in zip(profile,profile[1:]):
   if a[0]<=y<=b[0]:
    t=(y-a[0])/(b[0]-a[0]);w,d,z=[a[i]+(b[i]-a[i])*t for i in (1,2,3)]
    return z+d*sqrt(max(0,1-(x/w)**2))
  return .07
 def stroke(name,p,r,m=None):
  line(g,name,[(x,y,surface(x,y)+.0017) for x,y in p],r,m)
 for k in (-1,1):
  oval(g,'Auricle',(k*.086,-.027,.001),(.019,.031,.015),skinmat)
  line(g,'Ear ink',[(k*.09,-.016,.016),(k*.098,-.013,.013),(k*.091,-.034,.015),(k*.087,-.04,.014)],.0016,black if man else wine)
  if man:
   line(g,'Jaw taper',[(k*.086,-.037,.016),(k*.067,-.073,.037),(k*.03,-.108,.061),(0,-.122,.069)],.0013)
   brow=[(.012,.021),(.026,.026),(.046,.029),(.068,.027)]
  else:
   brow=[(.014,.017),(.028,.026),(.047,.029),(.065,.021)]
   oval(g,'Earring',(k*.09,-.057,.012),(.007,.013,.009),gold)
   oval(g,'Pearl drop',(k*.091,-.073,.014),(.008,.011,.008),cream)
  stroke('Brow',[(x*k,y+(.005 if k==-1 else 0)) for x,y in brow],.0057 if man else .0033)
  if man:
   stroke('Upper eyelid',[(k*x,y) for x,y in [(.016,-.008),(.03,-.01),(.052,-.01),(.068,-.002)]],.002)
   stroke('Lower eyelid',[(k*x,y) for x,y in [(.018,-.017),(.028,-.024),(.045,-.024),(.058,-.019)]],.002)
   x=k*.037-.005;y=-.018
  else:
   x=k*.038+.003;y=-.013
   oval(g,'Sclera',(k*.038,y,surface(k*.038,y)),(.021,.011,.004),cream,(0,k*.43,0))
   stroke('Lashes',[(k*x,y) for x,y in [(.015,-.012),(.03,-.002),(.049,-.002),(.061,-.008),(.072,-.003)]],.0032)
   stroke('Lower lid',[(k*x,y) for x,y in [(.019,-.017),(.036,-.024),(.057,-.017)]],.0013,wine)
   for i in range(3):
    u=k*(.044+.006*i)
    oval(g,'Freckle',(u,-.036+i%2*.003,surface(u,-.036)+.001),(.0011,.0011,.001),wine,n=8)
  z=surface(x,y)+.003
  oval(g,'Pupil',(x,y,z),(.0068,.0067 if man else .01,.004),black,(0,k*.37,0))
  oval(g,'Catch light',(x-.002,y+.002,z+.004),(.0015,.0014,.001),pearl,n=10)
 if man:
  # A real nose in profile with a single drawn bridge.
  form(g,'Bridge',[(-.063,.002,.004,.085),(-.058,.011,.01,.091),(-.053,.011,.012,.093),(-.021,.008,.007,.087),(.006,.003,.002,.083)],pearl,sub=1)
  line(g,'Nose nib',[(-.009,-.007,.09),(-.007,-.026,.096),(-.012,-.054,.103),(-.011,-.058,.101),(.007,-.061,.093)],.0019)
  stroke('Half smile',[(-.011,-.082),(.003,-.08),(.013,-.075),(.024,-.067)],.0024)
  stroke('Chin',[(-.006,-.093),(.002,-.094),(.012,-.092)],.0012,grey)
 else:
  oval(g,'Nose',(0,-.039,.086),(.008,.009,.007),skinmat)
  stroke('Smile',[(-.03,-.059),(-.01,-.069),(.013,-.068),(.032,-.053)],.004,wine)
  stroke('Lower lip',[(-.015,-.072),(.001,-.076),(.017,-.069)],.0027,scarlet)
  stroke('Teeth',[(-.018,-.062),(0,-.066),(.018,-.06)],.0017,cream)
 hair(g,man)

def hair(g,man):
 material=pearl if man else curls
 form(g,'Hair • crown',[(-.065,.048,.051,-.033),(-.021,.092,.076,-.028),(.042,.102,.089,-.014),(.095,.11,.094,-.012),(.142,.09,.072),(.168,.048,.037),(.17,.008,.011)],material,sub=2)
 if man:
  oval(g,'Part',(-.076,.07,.047),(.038,.066,.044),pearl,(0,0,-.39),36)
  # Each lock has a distinct silhouette seen from the side.
  for j in range(3):
   oval(g,'Swept lock',(.042-j*.004,.081+.024*j,.069-.009*j),(.105+j*.005,.034,.04),pearl,(-.1,.07,-.49+j*.084),36)
  for points in [
   [(-.063,.109,.078),(-.018,.145,.092),(.055,.145,.093),(.115,.118,.085),(.144,.087,.076)],
   [(-.051,.102,.096),(-.007,.115,.108),(.068,.099,.115),(.117,.073,.096),(.141,.046,.076)],
   [(-.029,.101,.111),(.024,.081,.115),(.089,.049,.115),(.134,.035,.085)],
   [(.007,.068,.109),(.044,.047,.105),(.089,.021,.093),(.115,.019,.078)],
   [(-.011,.133,.095),(.045,.12,.105),(.091,.103,.102)],
   [(-.047,.13,.072),(-.081,.106,.084),(-.092,.062,.096),(-.086,.027,.081)],
   [(-.047,.105,.095),(-.06,.08,.101),(-.056,.048,.089)],
   [(-.036,.101,.109),(-.034,.08,.108),(-.027,.06,.099)],
   [(-.055,.146,.053),(.011,.167,.063),(.09,.152,.064),(.143,.098,.06)]
  ]:line(g,'Calligraphic lock',points,.00225)
  for i in range(-4,5):
   x=i*.021
   line(g,'Comb detail',[(x*.56,.15,-.043),(x,.095,-.106+abs(x)*.37),(x*.89,.027,-.11+abs(x)*.39),(x*.66,-.049,-.081+abs(x)*.21)],.0013,grey)
 else:
  for k in (-1,1):
   for j in range(10):
    x=k*(.081+.022*sin(j*.91));y=.045-.016*j;z=.037-.014*j
    oval(g,'Curl',(x,y,z),(.036,.047,.042),curls,(.2,0,k*.32))
    line(g,'Copper glint',[(x-.021,y+.024,z+.019),(x-.015,y+.01,z+.038),(x+.012,y-.011,z+.04)],.0012,wine)
   oval(g,'Fringe',(k*.049,.061,.065),(.067,.026,.029),curls,(0,0,.41*k))
  beret=node(g,'Béret',(0,.081,-.009),rot=(.02,.11,.17))
  form(beret,'Wool',[(-.025,.105,.103),(0,.108,.105),(.022,.137,.127),(.058,.142,.123,0,.014),(.086,.109,.116,0,.024),(.109,.046,.05,0,.025),(.108,.005,.007,0,.031)],scarlet,sub=2)
  form(beret,'Velvet ribbon',[(-.026,.108,.107),(-.008,.11,.109)],velvet)
  oval(beret,'Stem',(.026,.111,0),(.009,.013,.009),velvet)
  blossom(beret,(-.071,.012,.096),.019)

def blossom(g,p,r):
 for j in range(5):
  a=2*pi*j/5
  oval(g,'Sakura inlay',(p[0]+r*.54*sin(a),p[1]+r*.54*cos(a),p[2]),(r*.276,r*.49,.0015),gold,(0,0,-a),10)
 oval(g,'Pollen',p,(r*.23,r*.23,.002),cream,n=10)

def link(cuff):
 g=node(cuff,'Lee • rectangular cufflink',(0,-.036,.052))
 cube(g,'Sterling back',(0,0,0),(.061,.037,.008),dark,.003)
 cube(g,'Polished bezel',(0,0,.004),(.059,.035,.006),chrome,.0025)
 cube(g,'Inset rim',(0,0,.007),(.054,.03,.003),grey,.0014)
 cube(g,'Brushed silver',(0,0,.008),(.052,.028,.003),steel,.0014)
 def script(points):
  for dz,dy,c in [(0,-.00068,chrome),(.00032,0,dark)]:
   line(g,'Lee • engraving',[(x*.00037,y*.00037+dy,.0096+dz) for x,y in points],.00108,c)
 script([(-56,20),(-46,21),(-34,22),(-27,22)])
 script([(-42,22),(-43,9),(-46,-6),(-48,-18)])
 script([(-57,-18),(-47,-18),(-28,-18),(-21,-11)])
 for x in [-12,20]:
  script([(x-6,-7),(x+7,0),(x+13,8),(x+7,11),(x-3,6),(x-7,-6),(x-3,-15),(x+8,-16),(x+23,-6)])
 script([(38,-9),(47,-5),(55,2)])

def bud(g):
 flower=node(g,'Prop • red rose',(0,-.055,.021))
 line(flower,'Stem',[(.006,-.119,0),(0,0,0),(-.004,.125,0),(-.022,.268,.003)],.0037,leaf,False)
 for k in (-1,1):
  y=.131+k*.032
  oval(flower,'Leaf',(.018*k-.009,y,.001),(.017,.036,.006),leaf,(0,0,-k*.91))
  line(flower,'Midrib',[(-.01,y-.018,.006),(.018*k-.009,y,.008),(.042*k-.009,y+.018,.006)],.0009,black)
 top=node(flower,'Rose corolla',(-.022,.264,.002),rot=(.64,0,.18))
 for j in range(4):
  for i in range(6):
   a=i*pi/3+j*1.3;r=.042-.010*j
   oval(top,'Petal',(r*sin(a),j*.008,r*cos(a)),(.039-.005*j,.044-.004*j,.009),[velvet,scarlet,rose,blush][j],(.62-.11*j,a,0))
 return flower

def torso(chest,man):
 cloth=ivory if man else scarlet
 rings=[(-.232,.157,.102),(-.194,.148,.094),(-.12,.125,.084),(-.052,.126,.092),(.067,.155,.112),(.156,.181,.114),(.221,.194,.091),(.246,.155,.085),(.264,.073,.068)]
 form(chest,'Tailored coat',rings,cloth,sub=2)
 def depth(x,y):
  for u,v in zip(rings,rings[1:]):
   if u[0]<=y<=v[0]:
    t=(y-u[0])/(v[0]-u[0]);w=u[1]*(1-t)+v[1]*t;d=u[2]*(1-t)+v[2]*t
    return d*sqrt(max(0,1-(x/w)**2))+.003
  return .063
 def front(k,path,off=.002):return [(k*x,y,depth(x,y)+off) for x,y in path]
 if man:
  panel(chest,'Shirt bib',front(1,[(-.066,.239),(.066,.239),(.051,.149),(0,.009),(-.051,.149)],.006),pearl)
  for k in [-1,1]:
   # Two tailored lapel facets avoid a flat decal at oblique angles.
   for j,path in enumerate([[(.013,.033),(.073,.21),(.093,.233),(.142,.215),(.1,.165)],[(.013,.033),(.1,.165),(.143,.187),(.103,.101),(0,-.057)]]):
    panel(chest,'Peak lapel',front(k,path,.008),silk,black)
   line(chest,'Rolled edge',front(k,[(.009,-.039),(.08,.069),(.111,.122),(.132,.169)],.014),.00085,grey)
   panel(chest,'Wing collar',front(k,[(.009,.235),(.06,.252),(.083,.215),(.05,.179)],.011),pearl,black)
   for i in range(6):
    line(chest,'Lapel hatching',front(k,[(.064+i*.004,.136+i*.004),(.079+i*.004,.125+i*.004)],.014),.00057,grey)
   line(chest,'Waistcoat',front(k,[(0,-.054),(.043,-.122),(.091,-.19),(.129,-.163)]),.0016)
   line(chest,'Pick stitch',front(k,[(.014,-.063),(.047,-.118),(.092,-.184),(.124,-.163)]),.00076,grey)
   line(chest,'Side seam',[(.162*k,.172,-.055),(.145*k,.07,-.058),(.112*k,-.091,-.049),(.136*k,-.21,-.054)],.00115)
   # Bow tie is a separate prop anchored at the collar.
   tie=node(chest,'Bow wing',(.015*k,.22,.121),rot=(0,.19*k,.11*k))
   form(tie,'Folded satin',[(-.033,.009,.005,0,.049*k),(-.022,.019,.012,0,.046*k),(0,.036,.014,0,.025*k),(.025,.022,.012,0,.045*k),(.033,.008,.005,0,.049*k)],coal,sub=1)
   for j in [-1,0,1]:
    line(tie,'Bow pleat',[(.001*k,0,.014),(.024*k,.005*j,.016),(.051*k,.018*j,.012)],.0011,grey if j else silk)
  cube(chest,'Bow knot',(0,.22,.13),(.039,.039,.033),black,.011)
  for j in range(5):
   y=.155-.068*j
   oval(chest,'Dress stud',(0,y,depth(0,y)+.009),(.006,.006,.004),black)
  panel(chest,'Pocket square',front(1,[(.093,.103),(.103,.131),(.117,.117),(.136,.143),(.142,.116)],.019),pearl,black)
  line(chest,'Welt',front(1,[(.083,.101),(.109,.108),(.15,.116)],.021),.003,black,False)
  pts=front(-1,[(.008,-.078),(.025,-.113),(.058,-.132),(.087,-.105),(.109,-.065)],.008)
  line(chest,'Pocket chain',pts,.0011,grey,False)
  for j in range(26):
   t=j/26;x=-.008-.101*t;y=-.078+.013*t-.057*sin(pi*t)
   oval(chest,'Chain link',(x,y,depth(x,y)+.012),(.0029,.0031,.002),steel if j%2 else black,n=8)
  line(chest,'Back vent',[(0,.244,-.086),(0,.122,-.116),(0,-.107,-.09),(0,-.227,-.104)],.0013)
 else:
  for k in [-1,1]:
   line(chest,'Gold braid',front(k,[(.056,.21),(.081,.098),(.048,-.077)]),.003,gold,False)
   for j in range(4):
    y=.145-j*.052
    oval(chest,'Brass button',(k*.035,y,depth(.035,y)+.004),(.008,.008,.004),gold)
  form(chest,'Belt',[(-.111,.131,.09),(-.069,.13,.096)],velvet)
  cube(chest,'Buckle',(0,-.09,.092),(.072,.039,.013),gold,.004)
  cube(chest,'Buckle inset',(0,-.09,.099),(.056,.024,.008),velvet,.003)
  oval(chest,'Cashmere wrap',(0,.259,0),(.135,.059,.126),amber)
  oval(chest,'Scarf fold',(0,.284,.005),(.128,.038,.104),gold,(0,0,-.135))

def lower(hips,man):
 cloth=ivory if man else mat('22 • Indigo twill','322337')
 boot=shoe if man else wine
 form(hips,'Waist',[(-.072,.079,.066),(-.055,.135,.088),(-.018,.153,.097),(.064,.145,.092)],cloth,sub=1)
 for k in (-1,1):
  side='L' if k>0 else 'R'
  if man:
   tail=node(hips,'Tail.'+side,(k*.069,.029,-.074),rot=(.12,k*.052,k*.058))
   form(tail,'Vented tails',[(-.504,.005,.007,-.049,k*.038),(-.421,.038,.014,-.047,k*.029),(-.251,.072,.026,-.039,k*.013),(-.067,.082,.042,-.018),(0,.075,.047)],ivory,sub=1)
   for d in [-1,1]:
    line(tail,'Tail piping',[(d*.067,-.023,-.009),(k*.015+d*.071,-.264,-.039),(k*.032+d*.027,-.444,-.047),(k*.038,-.5,-.05)],.0015,black)
  thigh=node(hips,'Thigh.'+side,(k*.076,0,0),rot=(-.045 if k==1 else -.1,k*.1,k*(.1 if k==1 else .23)))
  knee=node(thigh,'Shin.'+side,(0,-.437,0),rot=(.09 if k==1 else .21,0,0))
  ankle=node(knee,'Ankle.'+side,(0,-.44,0),rot=(-.045 if k==1 else -.11,k*.07,-k*(.10 if k==1 else .23)))
  form(thigh,'Trouser leg',[(-.472,.046,.046),(-.438,.057,.063),(-.395,.054,.065),(-.264,.066,.073),(-.118,.081,.084),(.023,.077,.091),(.044,.052,.058)],cloth,sub=1)
  form(knee,'Tapered trouser',[(-.46,.055,.059),(-.421,.057,.06),(-.38,.049,.053),(-.217,.046,.054,-.012),(-.117,.057,.066,-.009),(-.025,.054,.063),(.016,.052,.059)],cloth,sub=1)
  if man:
   line(thigh,'Pressed crease',[(.019*k,-.064,.085),(.011*k,-.258,.074),(.004*k,-.408,.067)],.00145)
   line(knee,'Pressed crease',[(0,-.019,.065),(.007*k,-.19,.047),(0,-.4,.057)],.0011)
   for y,z in [(-.027,.064),(-.381,.055),(-.408,.06)]:
    line(knee,'Fold',[(-k*.041,y,.046),(0,y-.025,z),(k*.039,y-.029,.042)],.00125)
  oval(ankle,'Oxford heel',(0,-.015,.005),(.056,.062,.09),boot)
  oval(ankle,'Oxford vamp',(0,-.037,.067),(.057,.043,.115),boot,(.085,0,0))
  oval(ankle,'Leather sole',(0,-.065,.058),(.058,.013,.125),black)
  cube(ankle,'Stack heel',(0,-.064,-.02),(.084,.039,.08),black,.011)
  for j in range(3):
   line(ankle,'Lacing',[(-.028,.019-.007*j,.045+.019*j),(0,.028-.007*j,.046+.019*j),(.028,.019-.007*j,.045+.019*j)],.0022,grey if man else gold,False)
 if not man:
  skirt=node(hips,'Skirt',(0,.066,0))
  form(skirt,'Pleated wool',[(-.296,.301,.226),(-.294,.305,.227),(-.272,.301,.225),(-.142,.233,.156),(-.036,.154,.104),(0,.129,.092)],scarlet,n=128,sub=1,pleat=.053)
  for j in range(16):
   a=j*pi/8
   trim=node(skirt,'Embroidered panel',rot=(0,a,0))
   line(trim,'Ivy',[(-.013,-.272,.24),(.002,-.246,.223),(-.009,-.221,.211)],.0018,gold)
   blossom(trim,(0,-.259,.238),.014)
  for y,w,d in [(-.279,.302,.227),(-.29,.306,.228)]:
   line(skirt,'Gold hem',[(w*sin(a)*(1+.051*cos(16*a)),y,d*cos(a)*(1+.051*cos(16*a))) for a in [i*pi/64 for i in range(129)]],.0024,gold,False)

def sleeve(chest,man,k):
 cloth=ivory if man else scarlet
 side='L' if k>0 else 'R'
 holding=k<0 and man
 clav=node(chest,'Clavicle.'+side,(k*.086,.19,0))
 shoulder=node(clav,'UpperArm.'+side,(k*.09,0,0),rot=(-.20 if holding else .04,0,k*(.50 if holding else (.27 if man else .57))))
 elbow=node(shoulder,'Forearm.'+side,(0,-.258,0),rot=(-1.83 if holding else -.39,-.12*k,k*(.27 if holding else (-.19 if man else -.29))))
 oval(shoulder,'Sleeve head',(0,0,0),(.065,.059,.068),cloth)
 form(shoulder,'Sleeve',[(-.275,.049,.047),(-.25,.051,.053),(-.069,.064,.066),(-.018,.068,.071),(.017,.064,.066),(.051,.034,.034),(.062,.007,.008)],cloth,sub=1)
 oval(elbow,'Elbow',(0,0,0),(.051,.051,.052),cloth)
 form(elbow,'Sleeve vent',[(-.201,.053,.053),(-.19,.054,.053),(-.077,.054,.057),(-.037,.058,.056),(.013,.047,.045)],cloth,sub=1)
 for j in range(3):
  oval(elbow,'Sleeve button',(k*.05,-.128-.025*j,.018),(.008,.007,.008),black if man else gold)
 if man:
  for i in range(3):
   line(elbow,'Sleeve fold',[(-.047,-.022-i*.011,.027),(.005,-.039-i*.013,.06),(.038,-.058-i*.016,.043)],.00115,grey)
 cuff=node(elbow,'FrenchCuff.'+side,(0,-.198,0),rot=(0,.31*k,0))
 form(cuff,'Double cuff',[(-.069,.049,.048),(-.066,.052,.051),(-.006,.051,.05),(.001,.048,.048)],pearl if man else velvet)
 for j in [-.063,-.006]:
  form(cuff,'Turnback edging',[(j-.001,.0525,.052),(j+.001,.0525,.052)],black if man else gold)
 if man:link(cuff)
 hand=node(elbow,'Hand.'+side,(0,-.26,0))
 palm=pearl if man else skin
 oval(hand,'Palm',(0,-.039,0),(.037,.052,.023),palm)
 for j in range(5):
  thumb=j==4
  w=[.032,.038,.035,.027,.029][j]
  finger=node(hand,['Index','Middle','Ring','Little','Thumb'][j]+'.'+side,(k*(-.031 if thumb else (j-1.5)*.015),-.027 if thumb else -.072,.013 if thumb else 0),rot=(-.88 if holding else -.16,.23*k if thumb else 0,k*(-.58 if thumb else (j-1.5)*.088)))
  oval(finger,'Phalanx',(0,-w*.43,0),(.011 if thumb else .0082,w*.64,.009),palm,n=14)
  tip=node(finger,'Distal.'+side,(0,-w,0),rot=(-1.69 if holding else -.25,0,.61*k if thumb else 0))
  oval(tip,'Fingertip',(0,-w*.38,0),(.008,w*.57,.0082),palm,n=14)
 socket=node(hand,'Grip.'+side)
 if holding:
  flower=bud(socket)
  flower.rotation_quaternion=hand.matrix_basis.to_quaternion().inverted()@elbow.rotation_quaternion.inverted()@shoulder.rotation_quaternion.inverted()@Quaternion((0,1,0),-.18)

def character(man):
 root=node(None,'Rose.v2' if man else 'Ruby.v2')
 hips=node(root,'Pelvis',(0,.954,0))
 lower(hips,man)
 chest=node(hips,'Spine',(0,.187,0),rot=(0,-.09 if man else .13,0))
 torso(chest,man)
 neck=node(chest,'Neck',(0,.253,0))
 form(neck,'Neck profile',[(-.019,.054,.05),(.056,.044,.043),(.14,.051,.049)],pearl if man else skin)
 head=node(neck,'Head',(0,.146,.011),rot=(.053 if man else -.042,-.15 if man else .184,-.083 if man else .107))
 face(head,man)
 for k in [-1,1]:sleeve(chest,man,k)
 if not man:
  scarf=node(chest,'Saffron scarf',(-.064,.28,-.038))
  pts=[];faces=[]
  for i in range(33):
   t=i/32
   for k in (-1,1):
    pts.append((-.51*t-.003*k,.069*sin(7.7*t)-.077*t+k*(.039+.009*cos(8*t)),-.256*t+k*.016*sin(9*t)))
   if i:faces.append((2*i-2,2*i-1,2*i+1,2*i))
  mod(mesh(scarf,'Silk ribbon',pts,faces,amber),'SOLIDIFY',thickness=.006)
  for i in range(8):
   x,y,z=pts[-2]
   line(scarf,'Fringe',[(x,y+i*.012,z),(x-.039,y+i*.012+.006,z-.009),(x-.066,y+i*.012-.001,z-.03)],.003,amber,False)
 return root

def studio(root,slug):
 global actors
 scene=bpy.context.scene
 collection=actors
 actors=bpy.data.collections.new('Studio • cameras and lighting')
 scene.collection.children.link(actors)
 scene.render.engine='CYCLES'
 scene.cycles.samples=6
 scene.cycles.max_bounces=3
 scene.cycles.use_denoising=True
 scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG'
 scene.view_settings.view_transform='AgX'
 scene.world=bpy.data.worlds.new('Blue hour')
 scene.world.use_nodes=True
 scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.028,.039,.075,1)
 for name,point,power,size,color in [('Window',(-2.3,3.35,3.12),235,3,(1,.91,.8)),('Softbox',(2,1.4,3.4),84,2.8,(.7,.8,1)),('Edge',(1.1,2.3,-2.3),310,1.8,(1,.86,.67))]:
  lamp=bpy.data.lights.new(name,'AREA');lamp.energy=power;lamp.size=size;lamp.color=color
  light=node(None,name,point,lamp)
  light.rotation_quaternion=(vec((0,1,0))-light.location).to_track_quat('-Z','Y')
 bpy.context.view_layer.update()
 fast=os.getenv('FAST')
 def camera(name,focus,offset,width):
  c=bpy.data.cameras.new(name);c.type='ORTHO';c.ortho_scale=width
  ob=node(None,name,data=c)
  ob.location=focus+vec(offset)
  ob.rotation_quaternion=(focus-ob.location).to_track_quat('-Z','Y')
  return ob
 main=camera('01 • Silhouette',vec((0,.875,0)),(.2,.4,5),2)
 portrait=camera('02 • Expression',vec((-.02,1.503,.011)),(-.49,.24,4),.768)
 back=camera('03 • Tailoring',vec((0,.875,0)),(-2.1,.54,-5),2)
 cameras=[('front',main,720,960),('portrait',portrait,900,820),('back',back,720,960)]
 if slug=='rose':
  obj=next(o for o in collection.objects if o.name.startswith('Lee • rectangular') and o.parent.name=='FrenchCuff.L')
  q=obj.matrix_world.to_quaternion()
  cam=camera('04 • Lee',obj.matrix_world.translation,(0,0,1),.131)
  cam.location=obj.matrix_world.translation+q@vec((0,0,1))
  cam.rotation_quaternion=q@Quaternion((1,0,0),pi/2)
  cameras.append(('lee',cam,840,600))
 scene.camera=main
 scene.render.resolution_x=900;scene.render.resolution_y=1200
 scene.render.film_transparent=False
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(out/(slug+'.blend')),compress=True)
 if not fast:
  bpy.ops.object.select_all(action='DESELECT')
  for obj in collection.objects:obj.select_set(True)
  bpy.context.view_layer.objects.active=root
  # glTF has no Bezier primitive. Tessellate only after saving the native source.
  bpy.ops.object.convert(target='MESH')
  bpy.ops.object.select_all(action='DESELECT')
  for obj in collection.objects:obj.select_set(True)
  bpy.ops.export_scene.gltf(filepath=str(out/(slug+'.glb')),export_format='GLB',use_selection=True,export_animations=False,export_apply=True,export_yup=True)
 for name,cam,w,h in cameras:
  if fast and name=='back':continue
  scene.camera=cam
  scene.render.resolution_x=w;scene.render.resolution_y=h
  scene.render.filepath=str(out/(slug+'-'+name+'.png'))
  bpy.ops.render.render(write_still=True)

for slug in argv[1:] or ['rose','ruby']:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 actors=bpy.data.collections.new('Lee • Rose' if slug=='rose' else 'Ruby • Beret')
 bpy.context.scene.collection.children.link(actors)
 materials()
 studio(character(slug=='rose'),slug)
