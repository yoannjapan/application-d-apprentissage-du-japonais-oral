"""Lecture attendue contre lecture de VOICEVOX : mêmes sons, écrits de la même façon."""
import re
SM='ァィゥェォャュョヮ'
V={}
for v,row in {'ア':'アカサタナハマヤラワガザダバパァャヮ','イ':'イキシチニヒミリギジヂビピィ','ウ':'ウクスツヌフムユルグズヅブプゥュ','エ':'エケセテネヘメレゲゼデベペェ','オ':'オコソトノホモヨロヲゴゾドボポォョ'}.items():
    for c in row: V[c]=v
def moras(x):
    x=''.join(chr(ord(c)+96) if 'ぁ'<=c<='ゖ' else c for c in x)
    x=re.sub(r'[^ァ-ヶー]','',x); o=[]
    for c in x:
        if c in SM and o: o[-1]+=c
        else: o.append(c)
    return o
def norm(m):
    o=[];p=''
    for c in m:
        c={'ヲ':'オ','ヂ':'ジ','ヅ':'ズ'}.get(c,c)
        if c=='ー' or (c=='ウ' and p=='オ') or (c=='イ' and p=='エ'): c=p or c
        o.append(c); p=V.get(c[-1],'')
    return o
