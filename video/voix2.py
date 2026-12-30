"""Voix françaises de la vidéo, avec Supertonic 3 : plusieurs prises par phrase, la plus claire et la plus vivante est gardée.
   python video/voix2.py <dossier supertonic> <dossier whisper> <sortie> <voix,voix…>"""
import sys,json,re,difflib,unicodedata,wave,pathlib,numpy as np,sherpa_onnx as so
M,Wh,O,V=sys.argv[1:5]; f=lambda n:f'{M}/{n}.int8.onnx'
tts=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=f('duration_predictor'),text_encoder=f('text_encoder'),vector_estimator=f('vector_estimator'),vocoder=f('vocoder'),tts_json=M+'/tts.json',unicode_indexer=M+'/unicode_indexer.bin',voice_style=M+'/voice.bin'),num_threads=1)))
A=so.OfflineRecognizer.from_whisper(encoder=Wh+'/small-encoder.int8.onnx',decoder=Wh+'/small-decoder.int8.onnx',tokens=Wh+'/small-tokens.txt',language='fr',task='transcribe',num_threads=1)
T=["Tu veux parler japonais ? Voici Hanasso !","Écoute une phrase, touche un mot : tu découvres son sens !","Des leçons courtes, et de vraies conversations.","La lecture est facilitée, pour les personnes dyslexiques.","Et tu choisis la voix de ton professeur !","Hanasso, sur iPhone et Android. À toi de parler !"]
PLACE=[3.6,3.55,3.7,3.9,3.2,3.45]; COUPE=[None,.40,.42,.40,None,.62]
N=lambda t:re.sub(r'[^a-z]+','',unicodedata.normalize('NFD',t.lower()).encode('ascii','ignore').decode())
def ecoute(x,r):
    y=np.interp(np.arange(0,len(x)/r,1/16000),np.arange(len(x))/r,x); e=A.create_stream(); e.accept_waveform(16000,np.r_[y,np.zeros(24000)].astype('f4')); A.decode_stream(e); return e.result.text
def ton(x,r): # écart de hauteur, en demi-tons : une voix plate en a peu
    o=[]
    for a in range(0,len(x)-2048,1024):
        w=x[a:a+2048]*np.hanning(2048)
        if np.sqrt((w**2).mean())<.02: continue
        c=np.fft.irfft(abs(np.fft.rfft(w,4096))**2); lo,hi=int(r/400),int(r/75); i=lo+c[lo:hi].argmax()
        if c[i]>.45*c[0]: o.append(12*np.log2(r/i/100))
    return float(np.percentile(o,90)-np.percentile(o,10)) if len(o)>5 else 0
for sid in V.split(','):
    d=pathlib.Path(O)/f'voix{sid}'; d.mkdir(parents=True,exist_ok=True); bilan=[]
    for i,t in enumerate(T):
        best=None
        for prise in range(3):
            v=(1.0,1.05,1.05)[prise]; g=so.GenerationConfig(); g.sid=int(sid); g.num_steps=8; g.speed=v; g.extra['lang']='fr'; a=tts.generate(t,g); x=np.array(a.samples); r=a.sample_rate
            k=np.where(abs(x)>.012)[0]; x=x[max(0,k[0]-r//50):k[-1]+r//8]; L=len(x)/r
            lu=ecoute(x,r); s=difflib.SequenceMatcher(None,N(t).replace('hanasso','anasso'),N(lu)).ratio(); h=ton(x,r); q=min(s,.96)*10+min(h,9)*.15-max(0,L-PLACE[i])*8
            if best is None or q>best[0]: best=(q,x,r,L,s,h,lu)
        q,x,r,L,s,h,lu=best; print(sid,i,lu,flush=True); u=x[abs(x)>.02]; x=x*.16/np.sqrt((u**2).mean()); x=np.where(abs(x)>.7,np.sign(x)*(.7+.25*np.tanh((abs(x)-.7)/.25)),x); w=wave.open(str(d/f'v{i}.wav'),'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(r); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
        c=None
        if COUPE[i]: # le sous-titre change au silence le plus proche
            n=r//50; e=np.array([np.sqrt((x[a:a+n]**2).mean()) for a in range(0,len(x)-n,n)]); e=np.convolve(e,np.ones(5)/5,'same'); z=np.arange(len(e))/len(e); c=round(float(np.argmin(e+(abs(z-COUPE[i])>.17)*9)*n/r),2)
        bilan.append({'duree':round(L,2),'coupe':c,'clair':round(s,2),'ton':round(h,1)})
    (d/'temps.json').write_text(json.dumps(bilan)); print(sid,'clair',round(np.mean([b['clair'] for b in bilan]),3),'min',min(b['clair'] for b in bilan),'ton',round(np.mean([b['ton'] for b in bilan]),1),'durées',[b['duree'] for b in bilan],flush=True)
