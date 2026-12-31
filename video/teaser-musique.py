"""Musique du teaser : trap et instruments japonais, entièrement calculée (aucun extrait, aucun droit à payer).
   144 à la minute, 9 mesures = 15 s. Gamme miyako-bushi : ré mi♭ sol la si♭.   python video/teaser-musique.py"""
import wave,sys,numpy as np
LONG='suivre' in sys.argv; FIN=10 if LONG else 8   # « suivre » : deux mesures de plus, 18,3 s
r=44100; bat=60/144; pas=bat/4; mes=4*bat; N=round((FIN+1)*mes*r); rng=np.random.default_rng(3)
T=lambda d:np.arange(int(d*r))/r
H=lambda s:440*2**((s-69)/12)
def filtre(x,bas=0,haut=99999):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/r); g=1/(1+(f/haut)**4)
    if bas: g=g*(1-1/(1+(f/bas)**4))
    return np.fft.irfft(X*g,len(x))
P={k:np.zeros((2,N+4*r)) for k in ('basse','bat','mel','air')}
def met(p,x,t,g=1,pan=0):
    a=int(t*r); a=max(a,0); x=x[:P[p].shape[1]-a]
    for c,q in ((0,1-max(0,pan)),(1,1+min(0,pan))): P[p][c,a:a+len(x)]+=x*g*q
B=rng.uniform(-1,1,3*r); HP=filtre(B,7000); MP=filtre(B,900,5200); AIR=filtre(B,1500,7000)
def basse(f,d,glisse=None):
    t=T(d); h=np.full(len(t),f); h=h*(1+1.6*np.exp(-t*55))
    if glisse: h=np.where(t>d*.55,f+(glisse-f)*np.clip((t-d*.55)/.09,0,1),h)
    x=np.sin(2*np.pi*np.cumsum(h)/r); x=np.tanh(2.4*x*np.exp(-t*2.4)+.12)-.119; return x*np.minimum(1,t/.002)*np.minimum(1,(d-t)/.03)
def grosse():
    t=T(.32); return np.tanh(2.2*np.sin(2*np.pi*(48*t+ (150/38)*(1-np.exp(-t*38)))))*np.exp(-t*11)+.35*MP[:len(t)]*np.exp(-t*190)
def clap():
    t=T(.36); e=sum(np.where(t>=q,np.exp(-(t-q)*(90 if q<.03 else 15)),0) for q in (0,.012,.024,.036)); return MP[5000:5000+len(t)]*e*1.5+.4*np.sin(2*np.pi*190*t)*np.exp(-t*30)
def charley(d=.05): t=T(d*2.2); k=int(rng.integers(0,r)); return HP[k:k+len(t)]*np.exp(-t/d*3.2)
def taiko(f=62,d=1.1):
    t=T(d); return np.sin(2*np.pi*(f*t+f*.018*(1-np.exp(-t*30))*1.2))*np.exp(-t*4.6)+.5*np.sin(2*np.pi*f*1.59*t)*np.exp(-t*9)+.5*filtre(B[:len(t)],80,900)*np.exp(-t*28)
def bois(g=1): t=T(.16); return g*(np.sin(2*np.pi*2150*t)+.6*np.sin(2*np.pi*3390*t)+.3*np.sin(2*np.pi*5120*t))*np.exp(-t*44)
def koto(s,d=1.5,tire=0):
    f=H(s); p=int(r/f); n=int(d*r); b=rng.uniform(-1,1,p); b=np.convolve(np.r_[b,b],np.ones(3)/3,'same')[:p]; o=np.empty(n+p); o[:p]=b
    for a in range(p,n+p,p): q=o[a-p:a]; z=min(p,n+p-a); o[a:a+z]=(.4982*(q+np.roll(q,1)))[:z]
    x=np.interp(np.arange(n)*(p+.5)*f/r,np.arange(n+p),o)   # accord exact
    if tire: t=np.arange(n)/r; i=np.cumsum(2**(tire*np.exp(-t*9)*np.where(t<.4,1,0)/12)); x=np.interp(np.minimum(i,n-1),np.arange(n),x)
    return x*np.minimum(1,(n-np.arange(n))/2500)
def flute(s,d,de=-1.5):
    t=T(d); v=np.clip((t-.25)/.35,0,1); h=H(s)*2**((de*np.exp(-t*16)+.35*v*np.sin(2*np.pi*5.4*t))/12); w=2*np.pi*np.cumsum(h)/r
    e=np.minimum(1,t/.06)*np.minimum(1,(d-t)/.14); return e*(np.sin(w)+.28*np.sin(2*w)+.1*np.sin(3*w)+.35*AIR[:len(t)]*(.35+np.exp(-t*14)))
def cloche(): t=T(1.4); return sum(np.sin(2*np.pi*f*t)*np.exp(-t*q) for f,q in ((2093,3),(5211,5),(3140,4)))/3
at=lambda m,s=0:m*mes+s*pas
# --- mesures 0 et 1 : le calme, les trois coups, puis les bois qui accélèrent
for s in (0,4,8): met('bat',taiko(58),at(0,s),.95); met('mel',koto((62,69,74)[s//4],2.4),at(0,s),.6)
for i,s in enumerate((12,13,14,15)): met('mel',koto((75,74,70,69)[i],1.2),at(0,s),.34,.3)
met('bat',taiko(58),at(1),.95); met('mel',flute(74,1.25),at(1),.34)
q,e=at(1,3),.24
while q<at(2)-.17: met('bat',bois(),q,.2+.2*(q-at(1))/mes,.25); q+=e; e=max(.045,e*.86)
t=T(mes*.94); met('air',filtre(B[:len(t)],600,9000)*(t/t[-1])**2.6,at(1),.34)
# --- mesures 2 à 7 : la chute
G=grosse(); C=clap(); D1,E1,G1,A1=H(26),H(27),H(31),H(33)
LIGNE=[[(0,7,D1,0),(7,3,D1,0),(10,6,D1,E1)],[(0,6,D1,0),(6,4,D1,0),(11,5,E1,D1)],[(0,7,G1,0),(7,3,G1,0),(10,6,G1,A1)],[(0,6,A1,0),(6,4,A1,0),(11,5,A1,E1)],[(0,7,D1,0),(7,3,D1,0),(10,6,D1,E1)],[(0,6,D1,0),(6,4,E1,0),(10,3,G1,0)]]
RIFF=[[(0,69),(3,70),(6,69),(8,67),(10,63),(12,62),(14,63)],[(0,67),(3,69),(6,74),(8,75),(10,74),(12,70),(14,69)]]
frappes=[]
for m0 in range(FIN-2):
    M=m0+2; m=m0%6
    for s,l,f,g in LIGNE[m]: met('basse',basse(f*2 if f<30 else f,l*pas*.98,(g*2 if g and g<30 else g) or None),at(M,s),.62); met('bat',G,at(M,s),.75); frappes.append(at(M,s))
    met('bat',C,at(M,8),.62); met('bat',taiko(92,.5),at(M,8),.3)
    for s in range(0,16,2): met('bat',charley(.05 if s%4 else .03),at(M,s),.3 if s%4 else .22,.15)
    for s,k,n in ([(6,.5,4)],[(12,1/3,9),(4,.5,2)],[(14,.25,8)],[(10,.5,4),(13,1/3,9)],[(6,1/3,6)],[(2,.5,4),(12,.25,14)])[m]:
        for i in range(n): met('bat',charley(.022),at(M,s+i*k),.12+.16*i/n,-.5+i/n)
    met('bat',charley(.3),at(M,14 if m%2 else 4),.17,-.3)
    for s,n in RIFF[m%2]: met('mel',koto(n,1.1,-2 if s in (0,8) else 0),at(M,s),.62,-.15); met('mel',koto(n+12,.8),at(M,s),.2,.4)
    if m in (0,2,4): met('mel',flute((81,79,81)[m//2],mes*.8),at(M,4),.2,.35); met('air',cloche(),at(M),.16)
    if m in (3,): [met('bat',taiko(74+8*i,.5),at(M,12+i),.4,(-.4,.4)[i%2]) for i in range(4)]
met('bat',taiko(50,1.6),at(2),1)
for i in range(6): met('bat',taiko(66+7*i,.45),at(FIN-1,13+i*.5),.34+.05*i,(-.4,.4)[i%2])
# --- mesure 8 : le dernier coup, le nom de l'app
met('basse',basse(D1*2,1.6),at(FIN),.7); met('bat',G,at(FIN),.9); met('bat',taiko(50,1.6),at(FIN),1); met('air',cloche(),at(FIN),.3)
if LONG: met('bat',taiko(50,1.6),at(8),.8)
for i,n in enumerate((62,69,74,75,81,86)): met('mel',koto(n,1.6),at(FIN)+i*.035,.42,-.4+i*.16)
met('bat',bois(1.2),at(FIN,8),.34); met('bat',bois(1.2),at(FIN,10),.4)
# --- la batterie fait respirer la mélodie, puis un écho et une salle
t=np.arange(N+4*r)/r; creux=np.ones(len(t))
for f in frappes: a=int(f*r); z=T(.2); creux[a:a+len(z)]=np.minimum(creux[a:a+len(z)],.4+.6*z/.2)
mel=P['mel']*creux; ec=int(3*pas*r); echo=np.zeros_like(mel); echo[0,ec:]+=.3*mel[1,:-ec]; echo[1,2*ec:]+=.2*mel[0,:-2*ec]; mel=mel+echo
def salle(x,d,g):
    n=int(d*r); L=x.shape[1]+n; o=[]
    for c in (0,1): im=filtre(rng.normal(size=n),250,6500)*np.exp(-np.arange(n)/r*(6/d)); im/=np.sqrt((im**2).sum()); o.append(np.fft.irfft(np.fft.rfft(x[c],L)*np.fft.rfft(im,L),L)[:x.shape[1]]*g)
    return np.array(o)
V=dict(basse=.8,bat=1.05,mel=1.5,air=1)
for k in P: P[k]=P[k]*V[k]
mel=mel*V['mel']
if len(sys.argv)>1 and not LONG:
    for k,x in (*P.items(),('mel',mel)): w=wave.open(f'{sys.argv[1]}/{k}.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(r); w.writeframes((np.clip(x[:,:N].T/4,-1,1)*32767).astype('<i2').tobytes()); w.close()
mix=P['basse']+P['bat']+mel+P['air']+salle(mel,1.6,.32)+salle(P['bat'],1.1,.1)
a=int((at(2)-.13)*r); mix[:,a:int(at(2)*r)]*=np.linspace(1,0,int(at(2)*r)-a)**2   # un souffle de silence avant la chute
mix=mix[:,:N]; mix[:,:int(at(2)*r)]*=.72   # le début reste doux, la chute frappe
mix=np.tanh(mix*.8/np.percentile(abs(mix),99.7)); z=int(.35*r); mix[:,-z:]*=np.linspace(1,0,z)
w=wave.open('video/sons/teaser-suivre.wav' if LONG else 'video/sons/teaser.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(r); w.writeframes((mix.T/abs(mix).max()*.93*32767).astype('<i2').tobytes()); w.close(); print('teaser.wav',mix.shape[1]/r,'s')
