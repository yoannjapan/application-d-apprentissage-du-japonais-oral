"""Fabrique les sons de la vidéo : voix de Siwis (Kokoro), puis musique pincée jouée par calcul.
   python video/voix.py <dossier contenant ko/>"""
import re,sys,wave,numpy as np
from kokoro_onnx import Kokoro
R=sys.argv[1]; k=Kokoro(R+'/ko/kokoro.onnx',R+'/ko/voices.bin')
T=["Tu as envie de parler japonais ? Voici Hanassô !","Écoute une phrase, puis touche un mot : tu découvres son sens.","Des leçons courtes, et de vraies conversations.","La lecture est facilitée, pour les personnes dyslexiques.","Et tu choisis la voix de ton professeur.","Hanassô, sur iPhone et Android. À toi de parler !"]
def put(n,x,r):
    w=wave.open(f'video/sons/{n}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(r); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()); w.close(); print(n,round(len(x)/r,2))
for i,t in enumerate(T):
    x,r=k.create(re.sub(r'\([a-z-]+\)','',k.tokenizer.phonemize(t,'fr-fr')),voice='ff_siwis',speed=.92,is_phonemes=True); put(f'v{i}',x/abs(x).max()*.8,r)
# musique : cordes pincées (Karplus-Strong), gamme pentatonique ré mi sol la si, 96 à la minute
r=44100; N=30*r; m=np.zeros(N+3*r); rng=np.random.default_rng(7)
def corde(f,d,g):
    p=int(r/f); b=rng.uniform(-1,1,p); b=np.convolve(np.r_[b,b],np.ones(5)/5,'same')[:p]; n=int(d*r); o=np.empty(n+p); o[:p]=b
    for a in range(p,n+p,p): q=o[a-p:a]; z=min(p,n+p-a); o[a:a+z]=(.4985*(q+np.roll(q,1)))[:z]
    return o[:n]*g*np.minimum(1,np.arange(n)/60)*np.minimum(1,(n-np.arange(n))/3000)
H=lambda s:440*2**((s-69)/12); P=[62,64,67,69,71,74,76,79,81,83,86]; bat=60/96
M=[5,7,8,7, 6,5,3,-1, 4,5,7,5, 4,3,2,-1, 5,7,9,8, 7,5,6,-1, 8,7,5,4, 3,4,5,-1]; B=[43,50,52,50,43,47,50,43]
for i in range(int(28/(bat))):
    j=M[i%32]; t=int(i*bat*r)
    for f,d,g in ([(H(P[j]),2.2,.5)] if j>=0 else [])+([(H(B[(i//4)%8]),2.8,.55),(H(B[(i//4)%8]+7),2.6,.3)] if i%4==0 else [])+([(H(P[(j+3)%11]),1.4,.18)] if i%2 and j>=0 else []):
        c=corde(f,d,g); m[t:t+len(c)]+=c
m=m[:N]; m[-int(1.6*r):]*=np.linspace(1,0,int(1.6*r)); put('musique',m/abs(m).max()*.8,r)
