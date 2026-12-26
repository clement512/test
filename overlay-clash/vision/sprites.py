import json,urllib.parse,urllib.request,os,concurrent.futures as cf
T=[f"Town Hall{i}" for i in range(1,20)]+["Town Hall19 Archer","Town Hall19 Barbarian","Town Hall19 Wizard"]+[f"Air Defense{i}" for i in range(1,18)]
T+=[f"Inferno Tower{i} {m}" for i in range(1,14) for m in("Multi","Single")]+[f"Eagle Artillery{i}{s}" for i in range(1,8) for s in("",' Head Down',' Unloaded')]
T+=[f"Scattershot{i}" for i in range(1,8)]+[f"Monolith{i}" for i in range(1,6)]+[f"X-Bow{i} {m}" for i in range(1,15) for m in("Air","Ground")]
T+=[f"Air Sweeper{i}" for i in range(1,8)]+[f"Clan Castle{i}" for i in range(1,16)]
T+=[f"{n}{i}" for n in("Wizard Tower","Archer Tower","Cannon","Mortar","Bomb Tower","Hidden Tesla","Elixir Storage","Gold Storage","Laboratory","Spell Tower1 Rage Spell Tower","Firespitter","Spiky Tower","Firecracker Tower","Ricochet Cannon","Multi-Archer Tower") for i in (1,2,3,5,7,8,9,10,11,12,13,14,15,16,17,18)]
def g(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read()
U={}
for i in range(0,len(T),45):
    q=urllib.parse.urlencode(dict(action='query',titles='|'.join('File:'+t+'.png' for t in T[i:i+45]),prop='imageinfo',iiprop='url|size',format='json'))
    for p in json.loads(g('https://clashofclans.fandom.com/api.php?'+q))['query']['pages'].values():
        if 'imageinfo' in p: U[p['title'][5:]]=p['imageinfo'][0]['url']
def d(kv):
    f='dl/spr/'+kv[0].replace('/','_')
    try:
        if not os.path.exists(f): b=g(kv[1]); open(f,'wb').write(b)
    except Exception as e: print(kv[0],e)
with cf.ThreadPoolExecutor(6) as ex: list(ex.map(d,U.items()))
print(len(T),len(U),[t for t in T[:140] if t+'.png' not in U])
