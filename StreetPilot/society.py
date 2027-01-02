"""Compile just the existing Shukhobrishti level from the pinned game.
Anchors, not byte offsets: any change to the input must be reviewed first.
"""
import re

def society(game):
    def edit(before, after, count=1):
        nonlocal game
        assert game.count(before)==count, (before, game.count(before))
        game=game.replace(before,after)

    def span(first, until, replacement=''):
        nonlocal game
        assert game.count(first)==1, (first, game.count(first))
        a=game.index(first)
        b=game.index(until,a+len(first))
        game=game[:a]+replacement+game[b:]

    # Strip regional datasets and renderers, not shared materials, vehicles or avatars.
    span('var $9={dates:{overture:', 'var Pr={skinmale:')
    span('var Q7={origin:[-2984.', 'var $r={yellow_taxi:')
    span('var y4={...A7,roads:', 'function it(w,A,B,e,Q,C){', '''
var p4={minX:32,maxX:1352,minZ:38,maxZ:1035};
function inSociety(x,z){
    if(!Number.isFinite(x)||!Number.isFinite(z)||x<p4.minX||x>p4.maxX||z<p4.minZ||z>p4.maxZ)return false;
    let inside=false;
    for(let i=0,j=Y4.length-1;i<Y4.length;j=i++){
        const [a,b]=Y4[i],[c,d]=Y4[j];
        if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
    }
    return inside;
}
function localTarget(x,z,origin){
    return inSociety(x,z)?{x,z}:{x:origin.x,z:origin.z};
}
''')
    span('for(let w of l6)g0(', 'var $t=[["Maya"', '''
// Keep the original local waypoint indexes. Fail closed on incompatible layouts.
if(r4.some(p=>!inSociety(p.x,p.z)))throw Error("Invalid society waypoint");
''')
    edit('if(!A){let B=nt(w);if(B)return B}return A}function KQ','return A}function KQ')
    span('function u0(w,A,B,e=.65){','function HM(', 'function u0(w,A,B,e=.65){return inSociety(w,A)&&!HM(w,A,B,e,!1)}')
    edit('xI(w,C,B,HE)','xI(w,C,B,(x,z)=>!inSociety(x,z))')
    edit('jr(w,I,B,y.concat(L),Mt,Dt)','jr(w,I,B,y.concat(L),()=>[],()=>[])')
    span('aA=Lt(w,A,B,A?{}:', 'vA=(k,q,AA=0)=>')
    edit(',aA.update(k,q,AA)','')
    edit(',setAudit:aA.setAudit','')
    edit('c(-3200,-.248,-1400,12200,.45,10600,"#86ac60"),','')
    edit('??f7(o1,x1)','')
    edit('??f7(H.x,H.z)','')
    edit('T8(c.x,c.z)?f7(c.x,c.z)??.06:0','0')
    span('r=B?[]:Array.from({length:14},(D,I)=>','t=Array.from({length:7},(D,I)=>','r=[],')
    span('if(r.length)if(D.x<20||D.x>1365','}function O(D){let I=L0(D.kind)')
    # Local player creator, saved address, entrance and garden respawns.
    span('tO=[{label:"Biswa Bangla Gate"', 'function tI()', '''
tO=["Garden walk","Island bridge","Pond garden","Spandan","Sparsh","Spriha","Main Entry Gate","C-Gate Market","Football field"].map(match=>({match,label:match,sub:"Shukhobrishti"}));''')
    span('for(let w of[...r4.slice(13,15)', 'II(x4,Q1,', 'for(let w of r4)if(w.kind!=="game"&&u0(w.x,w.z,C4.obstacles))gA("start").add(new Option(w.name,w.id));')
    span('w.id!==0&&J5(w.heroKind===', ',Q1.root.rotation.y=c4+Math.PI,_7.call', 'J5(w)')
    # No old city trail ledger, stamp triggers, GIS overlay or campus checklists.
    span('var uI="nt.passport.2"', 'var L7=1.5,')
    span('var MC=Ft(r4,','function VM()')
    span('let e=K5.nearby()', 'let C=f=>f.d-')
    span('if(L4.clear(),e1.type==="sketch"){T7=', 'if(e1.type==="game"){rU', 'L4.clear();')
    span('var L5=!1;gA("rbxAudit")','q0=Rt({scene:')
    edit('Da.show(A8.guideTo),T7.show(A8.guideTo,A8.locateTo),','')
    span('s=I(b)>(b.isHero?120:24)', 'Q4.reduce((o,M)=>I(o)<I(M)?o:M).name:b.name;', 's=I(b)>24||f4(H.x,H.z,1)?')
    # Sole route solver is the society grid. Include the eastern edge without row wrap.
    edit('L7=1.5,U2=900','L7=1.5,U2=910')
    span('let a=n=>n.x>=15&&n.x<=1340','let v=C(g),c=C(E);','if(!inSociety(g.x,g.z)||!inSociety(E.x,E.z))return[];')
    # Atlas + radar use only society layers. At minimum zoom, centre on the entire site.
    edit('P=.11,H=-3200,d=-1400','P=.91,H=692,d=536.5',5)
    edit('P=Math.max(.11,P/1.6),P<=.15','P=Math.max(.91,P/1.6),P<=.91')
    edit('P=Math.max(.11,Math.min(12,P*x)),m()', 'P=Math.max(.91,Math.min(12,P*x)),P<=.91&&(H=692,d=536.5),m()')
    edit('if(!n)return;let x=Math.max(v.width/v.clientWidth','if(!n||P<=.91)return;let x=Math.max(v.width/v.clientWidth')
    edit('P.toFixed(1)+"\\xD7"', '(P/.91).toFixed(1)+"\\xD7"')
    span('h=()=>["campus","city","home","work"]', 'l.kind==="game"||["Ludo Club"', 'u=l=>')
    edit('||s==="campus"&&G(l)','')
    edit('O.isCity&&!B6(O)?" \\xB7 Press E or tap Stamp":','')
    edit('Ut(X,T,S,vA,bA,BA/2/vA+240,aA/2/vA+240),','')
    span('for(let _ of r4)if(_.isCity)', 'for(let _ of r4)u(_).key==="games"')
    span('if(h()&&W!==O&&!L(W,mA))','if(W.kind==="street")','''let oA=O?.name===W.name;
if(!oA){
 if(!L(W,mA))continue;
 if(s==="all"&&P<3.5&&![1,2,3,4,6,8].includes(W.id))continue;
 if(s==="all"&&W.kind==="ride"&&P<7)continue;
 if(MA&&P<1.5&&s==="all"&&![1,4,6].includes(W.id))continue;
}''')
    span('DA(W.x,W.z,oA?6:W.showcase?', 'let uA=X.measureText', 'DA(W.x,W.z,oA?6:4,oA?"#ff6b57":mA.dot,"#101418");')
    # Keep the bridge label clear of the player arrow at the garden spawn.
    edit('YA=W.z+(W.kind==="game"?1.22:-1.22)*hA','YA=W.z+(Math.abs(wA.x-W.x)<uA/2+HA+12/vA&&Math.abs(wA.z-W.z)<3*hA?(wA.z<=W.z?1.55:-1.55):W.kind==="game"?1.22:-1.22)*hA')
    span('W.kind!=="game"&&!W.isHero&&!W.showcase&&!oA&&t.some', '(t.push({l:W,ly:YA', '!oA&&t.some(N=>Math.abs(N.l.x-W.x)<(N.rw+zA)/2&&Math.abs(N.ly-YA)<(N.rh+V)/2)||')
    span('l.isCity&&(E("addressDetail")','l.kind==="game"&&(E("addressDetail")')
    edit('h()&&(P=.91,H=692,d=536.5,O&&u(O).key!==s&&!I.length&&R()),','')
    span('QA=[...r4.filter(BA=>BA.showcase)', 'let $=0,X=BA=>','QA=[...r4,...Q4];')
    span('BA.description||"",BA.showcase?', 'BA.garden||""')
    edit('BA.isCity?O===BA:O&&O.name===BA.name','O&&O.name===BA.name')
    span('vA.querySelector(".wp-name").textContent=BA.showcase?', 'BA.cluster?BA.name+', 'vA.querySelector(".wp-name").textContent=')
    edit('BA.gameName?8:BA.showcase?1.8:BA.isHero?1.2:','BA.gameName?8:')
    span('if(aA&&!h())return i(aA);','let vA=r4.filter(', 'if(!inSociety($,X))return B("Choose a spot inside Shukhobrishti");if(aA)return i(aA);')
    edit('bA=>!h()||u(bA).key===s','bA=>L(bA,u(bA))')
    edit('New Town Pin','Society pin')
    edit('Pick an open road or plaza in New Town','Choose an open path inside Shukhobrishti')
    # The aerial target and land action cannot take the player outside the estate.
    edit('w?(S0.x=w.x,S0.z=w.z):(S0.x=Q1.root.position.x,S0.z=Q1.root.position.z)', 'Object.assign(S0,localTarget(w?.x,w?.z,Q1.root.position))')
    span('S0.x=v4.clamp(S0.x+(e*Math.cos(c4)', '}C=0}V6=', '''let tx=S0.x+(e*Math.cos(c4)+Q*Math.sin(c4))*n*B,tz=S0.z+(-e*Math.sin(c4)+Q*Math.cos(c4))*n*B;
if(inSociety(tx,S0.z))S0.x=tx;if(inSociety(S0.x,tz))S0.z=tz;''')
    for anchor in ['Biswa Bangla','New Town','Amity University','Eco Park','Xavier','newtownData','Hero_Adventz','campusTab','cityTrail','isCity','isHero','rbxAudit']:
        assert anchor not in game,anchor
    return game

def page_only(page):
    page=re.sub(r' <section id="(?:campusTrail|cityTrail)">.*?</section>', '',page, flags=re.S)
    page=re.sub(r' *<button type="button" data-filter="(?:campus|home|work|city)">.*?</button>\n','',page)
    page=re.sub(r' *<(?:button|div) id="(?:rbxAudit|auditKey)".*?</(?:button|div)>\n','',page)
    page=page.replace('New Town · Action Area I–III','Shukhobrishti')
    page=page.replace('Full New Town view','Fit society map').replace('>City</button>','>Fit</button>')
    page=page.replace('World map','Shukhobrishti map').replace('3D City Explorer','Aerial view of Shukhobrishti')
    page=page.replace('School, café, hospital, block…','Search blocks, gardens, shops…')
    page=page.replace('<span>New Town</span>', '<span>Shapoorji Pallonji</span>')
    page=page.replace('New Town','Shukhobrishti').replace('NEW TOWN','SHUKHOBRISHTI').replace('Back to Town','Back to society')
    page=page.replace('Loading the city…','Loading the society…').replace('Selected building in township','Selected building in Shukhobrishti')
    page=page.replace('<b>Map</b>\n   <span class="atlas-sep">','<b>Shukhobrishti</b>\n   <span class="atlas-sep">')
    return page
