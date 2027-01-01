"""Son de la vidéo « Le mot du jour » : voix VOICEVOX de l'app, koto et taiko calculés (aucun extrait).
   python video/mot-son.py <dossier VOICEVOX> <dossier de travail> <mot>   ->   mot.wav, temps.json"""
import glob,io,json,pathlib,sys,wave
import numpy as np
from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile
D=pathlib.Path(__file__).resolve().parent; RV,O,MOT=sys.argv[1:4]; C=json.load(open(D/'mots'/(MOT+'.json'))); DUREE=17
sys.argv=['x']; code=(D/'teaser-musique.py').read_text().split('# --- mesures 0 et 1')[0]; exec(code)   # les instruments du teaser
s=Synthesizer(Onnxruntime.load_once(filename=glob.glob(RV+'/ort/**/*.so*',recursive=True)[0]),OpenJtalk(glob.glob(RV+'/dic/*')[0]))
for n in ('1','4'):
    with VoiceModelFile.open(f'{RV}/{n}.vvm') as m: s.load_voice_model(m)
n=DUREE*r; voix=np.zeros(n)
def dit(t,sid,quand,vite):
    q=s.create_audio_query_from_kana(C['melodie'][t],sid) if t in C.get('melodie',{}) else s.create_audio_query(t,sid); print(t,getattr(q,'kana','')); q.speed_scale=vite; q.intonation_scale=1.15; q.pre_phoneme_length=.02; q.post_phoneme_length=.08
    w=wave.open(io.BytesIO(s.synthesis(q,sid))); x=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768; x=np.interp(np.arange(0,len(x),w.getframerate()/r),np.arange(len(x)),x)
    x=x/np.percentile(abs(x),99.5)*.8; a=int(quand*r); voix[a:a+len(x)]+=x
    c=.02/vite; z=[c+quand]
    for p in q.accent_phrases:
        for m in p.moras: c+=((m.consonant_length or 0)+m.vowel_length)/vite; z.append(c+quand)
        if p.pause_mora: c+=(p.pause_mora['vowel_length'] if isinstance(p.pause_mora,dict) else p.pause_mora.vowel_length)/vite
    return [round(float(k),3) for k in z]
TE=dict(un=dit(C['mot'],14,3.1,.95),lent=dit(C['mot'],14,4.7,.5),phrase=dit(C['phrase'],14,7.4,.9),fin=dit(C['mot'],11,12.55,.95))
assert all(len(TE[x])==len(C['syll'])+1 for x in('un','lent')) and TE['lent'][-1]<6.75 and TE['phrase'][-1]<9.9 and TE['fin'][-1]<13.3,TE
json.dump(TE,open(O+'/temps.json','w')); print(TE)
# --- musique douce, 90 à la minute, gamme yo : ré mi sol la si
b=60/90; GR=[[62,69,74,71],[67,74,79,76],[64,71,76,74],[69,76,74,71]]; GR=[[x+C.get('ton',0) for x in g] for g in GR]
k=0
while k*b<DUREE-1.6:
    t0=k*b; a=GR[(k//4)%4]
    met('mel',koto(a[k%4],1.5),t0,.5,-.2)
    if k%4 in(1,3): met('mel',koto(a[(k+2)%4]+12,1),t0+b/2,.24,.35)
    if k%4==0: met('bat',taiko(62,.9),t0,.5); met('basse',basse(H(a[0]-24),1.2),t0,.16)
    if k%4==2: met('bat',bois(),t0,.14,.3)
    k+=1
for t0 in (0,2.7,6.9,10,12.5,13.3): met('bat',taiko(54,1.1),t0,.75); met('air',cloche(),t0,.12)   # changements de plan
for i in range(3): met('bat',bois(),10.55+i*.33,.22)
for i,f in enumerate((74,79,83,86)): met('mel',koto(f+C.get('ton',0),1.6),13.3+i*.06,.45,-.3+i*.2)
mus=(P['basse']+P['bat']+P['mel']*1.3+P['air'])[:,:n] if P['mel'].shape[1]>=n else np.pad(P['basse']+P['bat']+P['mel']*1.3+P['air'],((0,0),(0,n-P['mel'].shape[1])))
mus=mus/np.percentile(abs(mus),99.8)*.5
e=np.convolve(abs(voix),np.ones(r//6)/(r//6),'same'); mus*=1-.72*np.clip(e/.05,0,1)   # la musique s'efface sous la voix
y=np.tanh(mus+voix*1.05); z=int(.8*r); y[:,-z:]*=np.linspace(1,0,z)
w=wave.open(O+'/mot.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(r); w.writeframes((y.T/abs(y).max()*.93*32767).astype('<i2').tobytes()); w.close()
v=np.sqrt((voix[voix!=0]**2).mean()); print('voix / musique dessous',round(float(20*np.log10(v/np.sqrt((mus[:,voix!=0]**2).mean()))),1),'dB')
