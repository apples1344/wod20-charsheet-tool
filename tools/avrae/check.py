"""Checks the Avrae module without Avrae: python3 tools/avrae/check.py (needs Python 3.9 and Node).
Runs it with only the functions Avrae documents, and copies two of its habits: no `sorted`, and a
comprehension's variable hides the same name inside any function called from it.
"""
import ast,json,random,shlex,re,sys,builtins,subprocess,pathlib
HERE=pathlib.Path(__file__).resolve().parent
class Q(ast.NodeTransformer):
    def __init__(s): s.f=0
    def visit_FunctionDef(s,n): s.f+=1; n.body=[s.visit(b) for b in n.body]; s.f-=1; return n
    def visit_Name(s,n):
        if s.f and isinstance(n.ctx,ast.Load): return ast.Call(ast.Name('_n',ast.Load()),[ast.Constant(n.id),ast.Lambda(ast.arguments([],[],None,[],[],None,[]),n)],[])
        return n
    def visit_comprehension(s,n):
        t=n.target; n=s.generic_visit(n); n.iter=ast.Call(ast.Name('_c',ast.Load()),[ast.Constant(t.id),n.iter],[]); n.target=t; return n
STACK=[]
def _n(k,get):
    for a,b in reversed(STACK):
        if a==k: return b
    return get()
def _c(k,it):
    for v in it:
        STACK.append((k,v))
        try: yield v
        finally: STACK.pop()
def build(src): return ast.fix_missing_locations(Q().visit(ast.parse(src)))
src=open(HERE/'wod20-module.txt',encoding='utf8').read()
tree=ast.parse(src)
ok={'Module','Expr','Constant','Assign','Name','Store','Load','Dict','List','Tuple','FunctionDef','arguments','arg','Return','Call','Attribute','If','IfExp','Compare','Eq','NotEq','Lt','LtE','Gt','GtE','In','NotIn','Is','IsNot','BoolOp','And','Or','UnaryOp','Not','USub','BinOp','Add','Sub','Mult','Div','FloorDiv','Pow','For','Break','Continue','ListComp','comprehension','JoinedStr','FormattedValue','Subscript','Slice','AugAssign'}
used={type(n).__name__ for n in ast.walk(tree)};print('unusual syntax:',used-ok)
print('methods:',sorted({n.func.attr for n in ast.walk(tree) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute)}))
doc='abs all any ceil enumerate float floor int len max min range round sqrt str sum time'.split()
defs={n.name for n in tree.body if isinstance(n,ast.FunctionDef)}
print('calls not known:',{n.func.id for n in ast.walk(tree) if isinstance(n,ast.Call) and isinstance(n.func,ast.Name)}-defs-set(doc)-{'R','get_u','set_u','pack','unpack'})
print('functions:',len(defs),'chars',len(src))
L=[0]
class T(ast.NodeTransformer):
    def visit_For(s,n): s.generic_visit(n); n.iter=ast.Call(ast.Name('_it',ast.Load()),[n.iter],[]); return n
    def visit_comprehension(s,n): s.generic_visit(n); n.iter=ast.Call(ast.Name('_it',ast.Load()),[n.iter],[]); return n
def _it(x):
    for v in x: L[0]+=1; yield v
t2=ast.fix_missing_locations(T().visit(build(src)))
ns={'__builtins__':{k:getattr(builtins,k) for k in doc if hasattr(builtins,k)},'_it':_it,'_n':_n,'_c':_c};exec(compile(t2,'mod','exec'),ns)
store={}
worst=[0,'']
def go(cmd,seq=None,who='apples'):
    it=iter(seq) if seq else None
    args=shlex.split(cmd.replace("'","’"))[1:]
    L[0]=0
    out=ns['main'](args,who,(lambda a,b:next(it)) if seq else (lambda a,b:random.randrange(a,b)),lambda k,d=None:store.get(who+k,d),lambda k,v:store.__setitem__(who+k,v),json.loads,lambda o:json.dumps(o))
    if L[0]>worst[0]: worst[0]=L[0];worst[1]=cmd
    p=shlex.split(out); 
    assert p[0]=='-title' and p[2]=='-desc' and p[4]=='-color' and len(p) in(6,8),out
    assert len(p[1])<=256 and len(p[3])<=4000,(len(p[3]),cmd)
    return p
def show(cmd,seq=None):
    p=go(cmd,seq);print('>',cmd[:90]);print('  ['+p[1]+']',p[5]);print('   '+p[3].replace('\n','\n   '))
sheets=json.loads(subprocess.run(['node','--input-type=module','-e',"""import {avraeSheet} from './assets/js/avrae.js';import {SAMPLE_CHARACTERS as S} from './assets/js/sampleCharacters.js';
console.log(JSON.stringify(Object.fromEntries(Object.entries(S).map(([k,c])=>[k,avraeSheet(c).text]))))"""],cwd=HERE.parent.parent,capture_output=True,text=True,check=True).stdout)

# ---- names
t=ast.parse(src);L_=src.split('\n')
fns={n.name:n for n in t.body if isinstance(n,ast.FunctionDef)}
bad=0
for f in fns.values():
    for c in ast.walk(f):
        if isinstance(c,ast.ListComp):
            for n in ast.walk(c):
                if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id in fns: bad+=1;print(f.name,n.lineno,n.func.id,'|',L_[n.lineno-1].strip()[:230])
print('own functions called inside a comprehension:',bad)
# a comprehension's own variable must not also be a name of the function around it
n=0
for f in fns.values():
    loc={a.arg for a in f.args.args}|{x.id for x in ast.walk(f) if isinstance(x,ast.Name) and isinstance(x.ctx,ast.Store) and not any(x in ast.walk(g.target) for c in ast.walk(f) if isinstance(c,ast.ListComp) for g in c.generators)}
    for c in ast.walk(f):
        if isinstance(c,ast.ListComp):
            for g in c.generators:
                if g.target.id in loc: n+=1;print('  shares a name:',f.name,c.lineno,g.target.id)
print('shared names:',n)

# ---- runs
# every sample, every ready roll, attack, special, help page
bad=0;n=0
for k,l in sheets.items():
    store.clear(); go(l); g=l.split('|')[1]
    for r in ns['ready'](g):
        for c in(f'!wod {r[0].lower()}',f'!wod {r[0].lower()} 7 spec wp Test it'):
            p=go(c);n+=1
            if "can't" in p[1]: print(k,c,p[1],p[3]);bad+=1
            if g in l and p[3] and r[0] not in p[3]+p[1]: print('WRONG',k,c,p[1],p[3][:80]);bad+=1
        go('!wod willpower +9')
    for t in l.split('|')[3].split(','):
        nm=t.split('=')[0]
        p=go(f'!wod "{nm}" 6');n+=1
        if "can't" in p[1]: print('TRAIT',k,nm,p[3]);bad+=1
    for a in l.split('|')[5].split(';'):
        if a: 
            for c in('attack','damage'): 
                p=go(f'!wod {c} {a.split("~")[0].lower()}');n+=1
                if 'Which attack' in p[1]:print(k,a,p[1]);bad+=1
    for a in l.split('|')[6].split(';'):
        if a:
            p=go('!wod '+a.split('~')[0].lower());n+=1
            if "can't" in p[1] or a.split('~')[0] not in p[3]:print('SAVED',k,a,p[1],p[3][:90]);bad+=1
    for w in 'frenzy fear wake hunt degeneration rage shift sideways meditate cast backlash cantrip unleash trigger path psychic faith soak sheet status rolls list init'.split():
        for x in ('',' 6',' x 9 9',' c 2 x10',' crinos'): go(f'!wod {w}{x}');n+=1
for h in list(ns['HELP'])+['zzz']: go('!wod help '+h)
for c in ['!wod -','!wod +','!wod 5+','!wod x3','!wod vs 4','!wod 5 vs','!wod 0 6','!wod 999 6','!wod 50 6 x10','!wod 5 99','!wod 5 6+9','!wod load','!wod load zz','!wod use','!wod hurt','!wod 5 x3','!wod --3 6','!wod 5 6 need','!wod spec','!wod wp','!wod blood','!wod blood =zz','!wod " "','!wod dex + brawl 6','!wod damage','!wod 5 6 "a "" b"']: go(c)
print(n,'bad',bad,'most loops',worst,'biggest store',max(len(v) for v in store.values()))
# numbers against an independent count
N=0;w=0
for _ in range(60000):
    store.clear();c=random.randint(1,12);d=random.randint(2,10);sp,wp,dm=[random.random()<.5 for _ in 'abc'];x=random.choice([1,1,2,3]);au=random.choice([0,0,1,2]);need=random.choice([0,0,2,5]);nm=random.choice([0,2])
    r=[random.randint(1,10) for _ in range(c*x)];tot=0;b=[];ng=0
    for j in range(x):
        q=r[j*c:j*c+c];raw=sum(2 if sp and v==10 else 1 for v in q if v>=d);o=q.count(1);pl=au+(wp and j==0)
        bt=raw==0 and pl==0 and o>0 and not dm;b.append(bt)
        if bt and need: tot=0
        tot+=max(0,raw-o)+pl
    G=['','marginal','moderate','complete','exceptional','phenomenal']
    S=lambda t:f'{t} success'+('' if t==1 else 'es')
    if x==1 and b[0]:e='BOTCH'
    elif need:e=f'{tot} of {need} needed: '+(('done'+(f', {tot-need} extra' if tot>need else '')) if tot>=need and tot else f'{need-tot} short')
    elif x>1:e=f'{x} rolls, {S(tot)} in all'
    else:e=(S(tot)+', '+G[min(tot,5)]) if tot else 'Failure'
    p=go(f'!wod {c} {d}'+' spec'*sp+' wp'*wp+' dmg'*dm+f' x{x}'*(x>1)+f' auto{au}'*(au>0)+f' need{need}'*(need>0)+f' nm{nm}'*(nm>0),r)
    N+=1
    if p[1]!=e or p[3].count('**BOTCH**')!=sum(b): w+=1; print(e,p) if w<4 else 0
print(N,'wrong',w)
# odds against simulation
for a,b2 in((5,6),(8,9),(3,4),(12,8)):
    s=[0,0]
    for _ in range(60000):
        q=[random.randint(1,10) for _ in range(a)];h=sum(v>=b2 for v in q);s[0]+=h>q.count(1);s[1]+=h==0 and 1 in q
    print(a,b2,ns['odds'](a,b2),[round(v/600,1) for v in s])
