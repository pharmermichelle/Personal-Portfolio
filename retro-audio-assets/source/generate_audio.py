"""Original procedural arcade music and SFX. Python 3 + numpy + scipy + ffmpeg.
Run from any directory; outputs next to this source in ../music and ../sfx.
No external samples or melodies. Deterministic seed. MIT code; audio CC0 dedication in README.
"""
import numpy as np
from scipy.signal import butter, sosfilt
import pathlib, subprocess, wave, json
SR=44100
ROOT=pathlib.Path(__file__).resolve().parent.parent
rng=np.random.default_rng(241129)
TAU=2*np.pi

def midi(n): return 440*2**((n-69)/12)
def env(t,d,a=.008,r=.07): return np.minimum(1,t/a)*np.minimum(1,np.maximum(0,(d-t)/r))
def osc(p,kind):
    if kind=='square': return sum(np.sin(p*k)/k for k in (1,3,5,7,9))*1.05
    if kind=='tri': return sum((-1)**((k-1)//2)*np.sin(p*k)/(k*k) for k in (1,3,5,7))*0.94
    if kind=='saw': return sum((-1)**(k+1)*np.sin(p*k)/k for k in range(1,8))*.75
    return np.sin(p)
def filt(x, cutoff, mode='lowpass'):
    return sosfilt(butter(2, cutoff, fs=SR, btype=mode, output='sos'),x)
def voice(n,d,kind):
    t=np.arange(max(1,round(d*SR)))/SR; f=midi(n); p=TAU*f*t
    if kind=='banjo':
        x=(np.sin(p)+.64*np.sin(2*p)+.38*np.sin(3*p)+.19*np.sin(5*p))*np.exp(-t*9)+.12*filt(rng.normal(size=len(t)),4000,'highpass')*np.exp(-t*80)
        return x*env(t,d,.003,.04)*.62
    if kind=='steel':
        p=p+.20*np.sin(TAU*5*t)*(1-np.exp(-t*7)); return (.8*osc(p,'tri')+.25*osc(p*2,'sine'))*env(t,d,.025,.12)*np.exp(-t*.65)
    if kind=='bass': return (.75*np.sin(p)+.22*osc(p,'square'))*env(t,d,.006,.05)*np.exp(-t*1.5)
    if kind=='techbass': return (.65*osc(p,'saw')+.5*np.sin(p/2))*env(t,d,.005,.045)*np.exp(-t*4)
    if kind=='techlead': return (.48*osc(p,'saw')+.35*osc(p*1.004,'square')+.2*np.sin(p*2))*env(t,d,.012,.08)*np.exp(-t*1.2)
    if kind=='pad': return (.55*osc(p,'tri')+.25*osc(p*1.003,'saw'))*env(t,d,.09,.19)
    if kind=='guitar':
        raw=.7*osc(p,'saw')+.3*osc(p*1.007,'square')+.18*np.sin(p/2)
        return filt(np.tanh(raw*3.1),3900)*env(t,d,.004,.045)*np.exp(-t*2.8)
    if kind=='metalLead': return (.7*osc(p+.13*np.sin(TAU*6*t),'square')+.25*osc(p*2,'saw'))*env(t,d,.009,.055)*np.exp(-t*1.4)
    if kind=='chip': return (.8*osc(p,'square')+.17*osc(p*2,'tri'))*env(t,d,.003,.025)*np.exp(-t*.9)
    return osc(p,'tri')*env(t,d,.006,.035)
def drum(kind):
    d={'kick':.28,'snare':.19,'hat':.065,'open':.21,'clap':.18,'tom':.25,'chipnoise':.13}[kind]; t=np.arange(round(d*SR))/SR
    z=rng.normal(size=len(t)); a=env(t,d,.001,.018)
    if kind=='kick': x=np.sin(TAU*(48*t+65*(1-np.exp(-t*42))/42))*np.exp(-t*17)+.13*filt(z,3000,'highpass')*np.exp(-t*90)
    elif kind=='snare': x=.65*filt(z,1250,'highpass')*np.exp(-t*24)+.34*np.sin(TAU*180*t)*np.exp(-t*30)
    elif kind=='clap': x=filt(z,1050,'highpass')*(np.exp(-t*28)+.45*np.exp(-np.maximum(0,t-.025)*35)*(t>.025))*.72
    elif kind in ('hat','open'): x=filt(z,6200,'highpass')*np.exp(-t*(65 if kind=='hat' else 19))*.55
    elif kind=='tom': x=np.sin(TAU*(90*t+60*(1-np.exp(-t*25))/25))*np.exp(-t*16)
    else: x=filt(z,2800,'highpass')*np.exp(-t*30)*.6
    return x*a

def add(buf,x,at,gain=1,pan=0):
    start=round(at*SR)%len(buf); g=np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])*gain
    y=x[:,None]*g; k=min(len(y),len(buf)-start); buf[start:start+k]+=y[:k];
    if k<len(y): buf[:len(y)-k]+=y[k:]

def write_wav(path,x):
    path.parent.mkdir(exist_ok=True,parents=True)
    with wave.open(str(path),'wb') as w:
        w.setnchannels(2 if x.ndim==2 else 1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.int16(np.clip(x,-1,1)*32767).tobytes())
def master(x,target=.70):
    # DC removal and peak-safe soft limiting, preserving continuous circular mix.
    x=x-x.mean(axis=0); x=np.tanh(x*1.15); return (x*target/max(np.max(np.abs(x)),1e-9)).astype(np.float32)

TRACKS=[
 ('pixel-rodeo','Pixel Rodeo',128,32,'country'),
 ('neon-overdrive','Neon Overdrive',150,40,'techno'),
 ('heavy-pixel','Heavy Pixel',160,40,'metal'),
 ('arcade-origins','Arcade Origins',132,36,'classic')]

def compose(slug,bpm,bars,style):
    beat=60/bpm; buf=np.zeros((round(bars*4*beat*SR),2),dtype=np.float32)
    kits={k:[drum(k) for _ in range(3)] for k in ['kick','snare','hat','open','clap','tom','chipnoise']}
    def hit(k,b,v,pan=0): add(buf,kits[k][int(b*4)%3],b*beat,v,pan)
    def note(n,b,d,k,v,pan=0,echo=False):
        x=voice(n,d*beat,k); add(buf,x,b*beat,v,pan)
        if echo: add(buf,x,(b+.75)*beat,v*.17,-pan*.8)
    # Each progression entry: root MIDI and chord intervals, one bar each.
    maj=[0,4,7]; minor=[0,3,7]
    progs={
      'country':[(43,maj),(48,maj),(43,maj),(50,maj),(43,maj),(48,maj),(50,maj),(43,maj)],
      'techno':[(45,minor),(41,maj),(48,maj),(43,maj),(45,minor),(41,maj),(43,maj),(43,maj)],
      'metal':[(40,minor),(40,minor),(43,maj),(38,maj),(40,minor),(45,minor),(43,maj),(38,maj)],
      'classic':[(48,maj),(43,maj),(45,minor),(41,maj),(48,maj),(45,minor),(41,maj),(43,maj)]}
    for i in range(bars):
        b=i*4; root,ch=progs[style][i%8]; sec=i//8; phrase=i%8
        if style=='country':
            for q in (0,2): hit('kick',b+q,.49)
            for q in (1,3): hit('snare',b+q,.31)
            for j in range(8):
                q=j*.5+(.075 if j%2 else 0); hit('hat',b+q,.10 if j%2 else .16,.24)
                n=root+[0,7,12,7,0,7,12,7][j]; note(n,b+q,.37,'bass',.28,-.1)
                if sec!=2 or j%2==1: note(root+24+ch[(j+(i%2))%3],b+q,.40,'banjo',.15,-.36)
            for q in (1,3):
                for a in ch: note(root+12+a,b+q,.32,'banjo',.10,.35)
            motif=[[0,2,4,7,9,7,4,2],[7,4,2,0,2,4,7,9],[0,4,7,12,9,7,4,2],[4,2,0,7,4,2,0,0]][i%4]
            for j,n in enumerate(motif):
                if sec==1 or j not in (3,7):
                    # major/minor resolved against chord on strong beats
                    note(root+24+n,b+j*.5+(.075 if j%2 else 0),.43 if j%2==0 else .30,'steel' if sec==2 else 'banjo',.20,.19,sec==2)
        elif style=='techno':
            for q in range(4):
                hit('kick',b+q,.58); hit('hat',b+q+.5,.16,.25)
                if q%2: hit('clap',b+q,.34)
            for j in range(8):
                if sec!=2 or j%2: note(root+([0,0,12,0,7,0,12,7][j]),b+j*.5+.10,.32,'techbass',.31,-.04)
            for a in ch: note(root+12+a,b,3.9,'pad',.11,(-.45 if a==ch[0] else .4))
            arp=[0,1,2,1,0,2,1,2,0,1,2,1,2,1,0,2]
            for j in range(16):
                if (sec==0 and j%2==0) or (sec in (1,3,4) and j not in (5,13)) or (sec==2 and j in (0,3,6,10,14)):
                    n=root+24+ch[arp[(j+phrase)%16]]+(12 if j in (6,14) and sec in (1,4) else 0)
                    note(n,b+j*.25,.21,'techlead',.17,(-.24 if j%2 else .24),True)
            if phrase==7: hit('open',b+3.5,.22,.35)
        elif style=='metal':
            for j in range(8):
                q=j*.5
                if j in (0,1,3,4,6,7) or sec==3: hit('kick',b+q,.48)
                hit('hat',b+q,.11,.32)
            for q in (1,3): hit('snare',b+q,.34)
            riff=[0,0,0,7,0,0,12,7] if phrase%2==0 else [0,0,3 if ch==minor else 4,0,7,0,0,7]
            for j,a in enumerate(riff):
                if sec==2 and j%2: continue
                d=.40 if j not in (3,7) else .46
                for p in (-.63,.63):
                    note(root+a,b+j*.5,d,'guitar',.18,p); note(root+a+7,b+j*.5,d,'guitar',.10,p)
                note(root+a-12,b+j*.5,d,'bass',.30)
            if sec in (1,2,4):
                seq=[0,7,12,7, ch[1],7,12, ch[1]] if phrase%2==0 else [12,7, ch[1],0,7, ch[1],0,0]
                for j,a in enumerate(seq):
                    if j!=6 or sec==4: note(root+24+a,b+j*.5,.43,'metalLead',.19,.05,True)
            if phrase==7: hit('tom',b+3.5,.28,-.2)
        else:
            for q in (0,2): hit('kick',b+q,.44)
            for q in (1,3): hit('chipnoise',b+q,.34)
            for j in range(8):
                hit('hat',b+j*.5,.10,.27)
                note(root+[0,0,7,0,12,0,7,0][j],b+j*.5,.41,'bass',.26,-.14)
            for j in range(16):
                if sec!=2 or j%2==0: note(root+12+ch[(j+phrase)%3]+(12 if j%6==4 else 0),b+j*.25,.17,'chip',.095,-.45)
            # Motif alternates octave and rhythmic rests, mostly chord tones with passing notes.
            pattern=[(0,0,.68),( .75,2,.20),(1,ch[1],.43),(1.5,7,.43),(2,12,.68),(2.75,7,.20),(3,ch[1],.43),(3.5,2,.43)]
            if phrase%2: pattern=[(0,7,.46),(.5,ch[1],.46),(1,0,.65),(1.75,2,.20),(2,7,.46),(2.5,12,.46),(3,7,.75)]
            for q,a,d in pattern:
                note(root+24+a+(12 if sec==3 and q>=2 else 0),b+q,d,'chip' if sec!=2 else 'tri',.20,.24,True)
    return master(buf,.70)

SFX={
 'ui-click':([84],.045,'tri'),
 'xp-earned':([72,76,79],.085,'chip'),
 'level-up':([60,64,67,72,76,79,84],.105,'chip'),
 'daily-record':([67,71,74,78,79],.105,'techlead'),
 'wearable-unlocked':([76,79,83,88],.11,'tri'),
 'game-over':([72,69,65,60],.15,'chip'),
 'achievement-unlocked':([67,67,72,76,79,84],.105,'chip'),
 'leaderboard-first':([60,67,72,76,79,84,79,84],.125,'techlead'),
 'game-start':([60,60,60,72],.13,'chip'),
 'success':([76,83],.09,'tri'),
 'error':([55,49],.105,'tri'),
 'countdown-tick':([72],.075,'tri'),
}
def sfx(name,notes,step,kind):
    end=step*(len(notes)-1)+max(.11,step*1.5)+.08
    b=np.zeros((round(end*SR),2),dtype=np.float32)
    for j,n in enumerate(notes):
        d=min(.42,max(.045,step*(1.7 if j==len(notes)-1 else .92)))
        if name=='ui-click': d=.045
        add(b,voice(n,d,kind),j*step,.6,0)
        if name in ('level-up','leaderboard-first','achievement-unlocked') and j==len(notes)-1:
            add(b,voice(n-12,d,'tri'),j*step,.24,-.2)
            add(b,voice(n-5,d,'tri'),j*step,.18,.2)
    return master(b,.60 if name!='ui-click' else .32)

if __name__=='__main__':
    manifest={'version':'1.0.0','sampleRate':SR,'music':[],'sfx':[]}
    for slug,title,bpm,bars,style in TRACKS:
        x=compose(slug,bpm,bars,style); tmp=ROOT/'music'/f'{slug}.wav'; write_wav(tmp,x)
        for ext,args in [('ogg',['-c:a','libvorbis','-q:a','4']),('mp3',['-c:a','libmp3lame','-b:a','128k'])]:
            subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(tmp),*args,str(tmp.with_suffix('.'+ext))],check=True)
        tmp.unlink()
        manifest['music'].append({'id':slug,'title':title,'genre':style,'bpm':bpm,'bars':bars,'durationSeconds':round(len(x)/SR,6),'loopStartSeconds':0,'loopEndSeconds':round(len(x)/SR,6),'sources':[f'music/{slug}.ogg',f'music/{slug}.mp3']})
        print('music',slug,round(len(x)/SR,2),flush=True)
    for name,(notes,step,kind) in SFX.items():
        x=sfx(name,notes,step,kind); path=ROOT/'sfx'/f'{name}.wav'; write_wav(path,x)
        manifest['sfx'].append({'id':name,'source':f'sfx/{name}.wav','durationSeconds':round(len(x)/SR,6)})
    (ROOT/'audio-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
