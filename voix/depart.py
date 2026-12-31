"""Fabrique le son de démarrage : taiko, koto, et « レッツゴー！ » par Yumi et Ken (VOICEVOX).
   python voix/depart.py <dossier VOICEVOX>   ->   voix/depart.mp3 (glissé dans index.html, constante DEPART)"""
import glob,io,pathlib,subprocess,sys,wave
import numpy as np
from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile
D=pathlib.Path(__file__).resolve().parent; R=sys.argv[1]; HZ=24000; y=np.zeros(int(HZ*1.75)); rng=np.random.default_rng(3)
s=Synthesizer(Onnxruntime.load_once(filename=glob.glob(R+'/ort/**/*.so*',recursive=True)[0]),OpenJtalk(glob.glob(R+'/dic/*')[0]))
for n in ('1','4'):
    with VoiceModelFile.open(f'{R}/{n}.vvm') as m: s.load_voice_model(m)
def pose(x,t,g):
    i=int(t*HZ); n=min(len(x),len(y)-i); y[i:i+n]+=g*x[:n]
def taiko(f,d):
    u=np.arange(int(d*1.3*HZ))/HZ; p=np.cumsum(2*np.pi*f*(1+1.1*np.exp(-u*32))/HZ); return (np.sin(p)+.35*np.sin(1.6*p))*np.exp(-4.5*u/d)+rng.uniform(-1,1,len(u))*.35*np.exp(-u*130)
def koto(f,d):
    L=round(HZ/f); c=rng.uniform(-1,1,L)
    for _ in range(2): c=(c+np.roll(c,-1))/2
    o=np.empty(int(d*HZ))
    for i in range(len(o)): o[i]=c[i%L]; c[i%L]=.497*(c[i%L]+c[(i+1)%L])
    o[-600:]*=np.linspace(1,0,600); return o*1.6
def voix(sid,hauteur):
    q=s.create_audio_query_from_kana("レッツゴ'オ",sid); q.speed_scale=1.12; q.pitch_scale=hauteur; q.intonation_scale=1.5; q.pre_phoneme_length=0; q.post_phoneme_length=.05; q.accent_phrases=s.replace_mora_data(q.accent_phrases,sid)
    w=wave.open(io.BytesIO(s.synthesis(q,sid))); x=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768; print(sid,w.getframerate(),round(len(x)/HZ,2),'s'); return x/abs(x).max()
for t,g in((0,.75),(.17,.6),(.34,.7),(.425,.6),(.6,1)): pose(taiko(92 if t==.6 else 120,.42),t,g)
for i,f in enumerate((392,440,523,587,698,784)): pose(koto(f,.7),.06+i*.085,.55)
a,b=voix(14,.05),voix(11,.03); pose(a,.62,.95); pose(b,.63,.6)
fin=.62+max(len(a),len(b))/HZ
for f in(784,1047,1175): pose(koto(f,.6),fin-.12,.4)
pose(taiko(110,.35),fin-.12,.8)
e=y.copy()                                  # petite salle
for t,g in((.043,.22),(.071,.16),(.109,.1)): i=int(t*HZ); e[i:]+=g*y[:-i]
e=np.tanh(1.1*e/abs(e).max()*1.3); e/=abs(e).max(); e[-1500:]*=np.linspace(1,0,1500)
b=io.BytesIO(); w=wave.open(b,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(HZ); w.writeframes((e*.8*32767).astype('<i2').tobytes()); w.close()
m=subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-c:a','libmp3lame','-b:a','56k','-write_xing','0','-id3v2_version','0','-f','mp3','pipe:1'],input=b.getvalue(),capture_output=True,check=True).stdout
(D/'depart.mp3').write_bytes(m); print(len(m),'octets, voix jusqu’à',round(fin,2))
print('force :',[round(float(np.sqrt((e[k:k+2400]**2).mean())),2) for k in range(0,len(e),2400)])
