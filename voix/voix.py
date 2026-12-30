"""Fabrique les voix enregistrées de l'app avec VOICEVOX.
   python voix/voix.py <dossier VOICEVOX> <liste.json> [verifier]
   Le dossier contient : ort/ (moteur), dic/ (dictionnaire), et les modèles .vvm."""
import glob,hashlib,json,pathlib,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
D=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(D))
from lire import moras,norm
from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile
R=sys.argv[1]; L=json.load(open(sys.argv[2])); check=len(sys.argv)>3
VOICES={'Yumi':(14,8),'Ken':(11,6)}   # numéro de la voix, volume en dB
SPEEDS=(.95,.7)
FIX=json.load(open(D/'corrections.json'))   # texte -> lecture à imposer
ACCENTS=json.load(open(D/'accents.json'))     # texte -> mélodie à imposer (' = la voix descend)
so=[p for p in glob.glob(R+'/ort/**/*.so*',recursive=True)][0]
s=Synthesizer(Onnxruntime.load_once(filename=so),OpenJtalk(glob.glob(R+'/dic/*')[0]),cpu_num_threads=4)
for n in ('1','4'):
    with VoiceModelFile.open(f'{R}/{n}.vvm') as m: s.load_voice_model(m)
mo=lambda q:[m.text for a in q.accent_phrases for m in a.moras]
todo=[];bad=[];ACC=[]
for x in L:
    t=x['t']; sid,db=VOICES[x['who']]; exp=FIX.get(t) or x['r']
    if len(t)==1 and exp in(None,t) and '一'<=t<='龯' or t=='ャ': continue   # morceau de kanji, jamais lu seul
    if not exp and any('一'<=c<='龯' for c in t): bad.append(('sans lecture',t));continue
    exp=exp or t; q=s.create_audio_query_from_kana(ACCENTS[t],sid) if t in ACCENTS else s.create_audio_query(t,sid); want,got=norm(moras(exp)),norm(mo(q))
    same=len(want)==len(got) and all(a==b or (a,b) in(('ハ','ワ'),('ヘ','エ')) for a,b in zip(want,got))
    if not same:
        bad.append((t,exp,''.join(mo(q)))); q=s.create_audio_query(exp,sid); got=norm(mo(q))
        if len(want)!=len(got): bad.append(('LONGUEUR',t,''.join(got)));continue
    times=None
    if x['k'] and len(x['k'])>1:
        ends=[q.pre_phoneme_length];c=q.pre_phoneme_length
        for a in q.accent_phrases:
            for m in a.moras: c+=(m.consonant_length or 0)+m.vowel_length; ends.append(c)
            p=a.pause_mora
            if p: c+=p['vowel_length'] if isinstance(p,dict) else p.vowel_length
        n=0;times=[]
        for k in x['k']: times.append(round(ends[n]*1000/SPEEDS[0])); n+=len(moras(k))
        assert n==len(ends)-1,(t,n,len(ends)-1)
    todo.append((t,q,sid,db,times)); ACC.append(t+' '+q.kana if hasattr(q,'kana') and q.kana else t)
print(len(todo),'textes sûrs'); [print('  ',*b,sep=' | ') for b in bad]
if check: print('\n'.join(ACC)); sys.exit()
def mp3(wav,db): return subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-af',f'volume={db}dB,alimiter=limit=0.89:level=false','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','48k','-write_xing','0','-id3v2_version','0','-f','mp3','pipe:1'],input=wav,capture_output=True,check=True).stdout
jobs=[]
with ThreadPoolExecutor(3) as ex:
    for t,q,sid,db,times in todo:
        f=[]
        for v in SPEEDS: q.speed_scale=v; f.append(ex.submit(mp3,s.synthesis(q,sid),db))
        jobs.append((t,f,times))
    pack=b'';ix={}
    for t,f,times in jobs:
        a,b=(y.result() for y in f); ix[t]=[len(pack),len(a),len(b)]+([times] if times else []); pack+=a+b
for old in D.glob('voix-*.mp3'): old.unlink()
name='voix-'+hashlib.sha256(pack).hexdigest()[:10]+'.mp3'; (D/name).write_bytes(pack)
(D/'voix.json').write_text(json.dumps({'f':name,'lent':round(SPEEDS[0]/SPEEDS[1],4),'t':ix},ensure_ascii=False,separators=(',',':')))
print(name,round(len(pack)/1e6,1),'Mo')
