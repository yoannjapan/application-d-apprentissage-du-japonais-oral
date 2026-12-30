"""Fabrique les voix des trois professeurs français.
   python voix/profs.py <dossier> <liste-fr.json> [siwis|jessica|pierre|assembler] [contrôle : secondes]
   Le dossier contient : ko/kokoro.onnx, ko/voices.bin (Kokoro) et upmc/ (Piper, fr_FR-upmc-medium)."""
import hashlib,io,json,pathlib,re,subprocess,sys,wave
D=pathlib.Path(__file__).resolve().parent; R=pathlib.Path(sys.argv[1]); L=json.load(open(sys.argv[2])); W=sys.argv[3]
NOMS={'siwis':'Siwis','jessica':'Jessica','pierre':'Pierre'}
# mots étrangers ou japonais, écrits comme un Français les dit
DIRE=[(r'\b[Cc]ool\b','coule'),(r'\bhobby\b','obi'),(r'\bwa\b','oua'),(r'\bō long','o long'),(r'\boun\b','oune'),(r'\bKen\b','Kène'),(r'\bneko\b','néko'),(r'\bnaïfu\b','naïfou'),(r'\bU-boot\b','you-boute'),(r'\bkey\b','qui'),(r'\btoe\b','tau'),(r'\bmore\b','mor'),(r'\bCheese\b','tchize'),(r'\bcheerleader\b','tchir-lideur'),(r'\bré-bond\b','rébond'),(r'\bdèss\b','dèsse'),(r'\byunique\b','younique'),(r'\bAaah\b','Ah'),(r'\bUn n\b','Un enne'),(r'\bFuji\b','Fouji'),(r'\btsunami\b','tsounami'),(r'\bYumi\b','Youmi'),(r'\bjaponais\b','japonais')]
def dire(t):
    t=t.replace('’',"'").replace('(e)','').replace(' / ',', ').replace('…','...')
    t=re.sub(r'^\s*=\s*','signifie ',t); t=re.sub(r'\s=\s',' égale ',t); t=re.sub(r'\s*\(\s*$','',t); t=re.sub(r'\s*\(\s*([^)]*)\)',r', \1,',t); t=t.replace(')','').replace('(','')
    t=re.sub(r'\s+([.,])',r'\1',t); t=re.sub(r'([!?])\s*\.',r'\1',t); t=re.sub(r'\.\.\.\.+','...',t); t=re.sub(r',\s*([.,:!?])',r'\1',t); t=re.sub(r'^[\s.,:]+','',t)
    for a,b in DIRE: t=re.sub(a,b,t)
    return t.strip(' ,')
def mp3(wav): return subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-af','loudnorm=I=-18:TP=-1.5' if W=='x' else 'volume=%sdB,alimiter=limit=0.89:level=false'%{'siwis':6,'jessica':0,'pierre':0}[W],'-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','48k','-write_xing','0','-id3v2_version','0','-f','mp3','pipe:1'],input=wav,capture_output=True,check=True).stdout
def wav(samples,rate):
    import numpy as np
    b=io.BytesIO(); w=wave.open(b,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes((np.clip(samples,-1,1)*32767).astype('<i2').tobytes()); w.close(); return b.getvalue()
T=R/'brut'; T.mkdir(exist_ok=True)
if W!='assembler':
    if W=='siwis':
        from kokoro_onnx import Kokoro
        k=Kokoro(str(R/'ko/kokoro.onnx'),str(R/'ko/voices.bin'))
        def lire(t,v=.95): return wav(*k.create(re.sub(r'\([a-z-]+\)','',k.tokenizer.phonemize(t,'fr-fr')),voice='ff_siwis',speed=v,is_phonemes=True))
    else:
        from piper import PiperVoice,SynthesisConfig
        p=PiperVoice.load(str(R/'upmc/fr_FR-upmc-medium.onnx')); c=SynthesisConfig(speaker_id={'jessica':0,'pierre':1}[W],length_scale=1.08)
        def lire(t):
            b=io.BytesIO(); w=wave.open(b,'wb'); p.synthesize_wav(t,w,syn_config=c); w.close(); return b.getvalue()
    d=T/W; d.mkdir(exist_ok=True)
    if len(sys.argv)>4:
        # Contrôle : Whisper écoute chaque son ; les phrases mal comprises sont refaites, la meilleure version est gardée.
        import difflib,time,unicodedata,numpy as np,sherpa_onnx as so
        q=str(R/'wh/small-'); A=so.OfflineRecognizer.from_whisper(encoder=q+'encoder.int8.onnx',decoder=q+'decoder.int8.onnx',tokens=q+'tokens.txt',language='fr',task='transcribe',num_threads=2)
        N=lambda t:re.sub(r'[^a-z0-9]+','',unicodedata.normalize('NFD',t.lower().replace('œ','oe')).encode('ascii','ignore').decode())
        def note(b,t):
            x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-af','apad=pad_dur=1.5','-f','f32le','-ac','1','-ar','16000','pipe:1'],input=b,capture_output=True).stdout,dtype='<f4')
            e=A.create_stream(); e.accept_waveform(16000,x); A.decode_stream(e); return max(difflib.SequenceMatcher(None,N(z),N(e.result.text)).ratio() for z in (t,dire(t))),e.result.text
        J=T/f'{W}.notes.json'; H=json.loads(J.read_text()) if J.exists() else {}; t0=time.time()
        for i,t in enumerate(L):
            if str(i) in H or len(t.split())<3: continue
            if time.time()-t0>int(sys.argv[4]): break
            f=d/f'{i+1:03d}.mp3'; best=note(f.read_bytes(),t); first=best[0]
            for essai in range(6 if W!='siwis' else 3):
                if best[0]>=.9: break
                if W!='siwis': c.length_scale=(1.08,1.15,1.22)[essai%3]; b=mp3(lire(dire(t)))
                else: v=(1.0,.9,.85)[essai]; b=mp3(lire(dire(t),v))
                z=note(b,t)
                if z[0]>best[0]: best=z; f.write_bytes(b)
            H[i]=[round(first,2),round(best[0],2),best[1]]; J.write_text(json.dumps(H,ensure_ascii=False))
        print(W,len(H),'notées, reste',sum(1 for i,t in enumerate(L) if len(t.split())>2 and str(i) not in H and i not in H)); sys.exit()
    for i,t in enumerate([f"Bonjour ! Je m'appelle {NOMS[W]}. On apprend le japonais ensemble ?"]+L):
        if not (d/f'{i:03d}.mp3').exists(): (d/f'{i:03d}.mp3').write_bytes(mp3(lire(dire(t))))
    print(W,len(L),'textes'); sys.exit()
out={'textes':L}; es=b''
for w in NOMS:
    f=[(T/w/f'{i:03d}.mp3').read_bytes() for i in range(len(L)+1)]; pack=b''.join(f[1:])
    for o in D.glob(f'prof-{w}-*.mp3'): o.unlink()
    n=f'prof-{w}-{hashlib.sha256(pack).hexdigest()[:10]}.mp3'; (D/n).write_bytes(pack); out[w]={'f':n,'n':[len(x) for x in f[1:]],'e':[len(es),len(f[0])]}; es+=f[0]; print(n,round(len(pack)/1e6,1),'Mo')
for o in D.glob('essai-*.mp3'): o.unlink()
out['essai']=f'essai-{hashlib.sha256(es).hexdigest()[:10]}.mp3'; (D/out['essai']).write_bytes(es)
(D/'profs.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
