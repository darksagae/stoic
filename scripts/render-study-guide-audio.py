from pathlib import Path
import json,random,time,hashlib,html,re,multiprocessing as mp,os
ROOT=Path(__file__).resolve().parents[1];AUDIO=ROOT/'public/ebooks/guide-audio';CACHE=AUDIO/'_shared';CACHE.mkdir(exist_ok=True)
MODEL=None
VOICES=['am_eric','af_kore','af_nova','bm_daniel','am_onyx','af_jessica','bf_isabella','bf_lily','af_alloy','bm_fable','bm_george','am_echo','bf_emma','af_river','am_michael','af_aoede','am_fenrir','am_adam','af_sarah','af_heart','am_santa','af_nicole','bm_lewis','bf_alice','am_puck','am_liam','af_bella','af_sky']
def initialize():
 global MODEL
 import onnxruntime as ort
 from kokoro_onnx import Kokoro
 opt=ort.SessionOptions();opt.intra_op_num_threads=1;opt.inter_op_num_threads=1
 model_dir=Path(os.environ.get('STOIC_KOKORO_MODEL_DIR', str(ROOT/'.local/voice-models/kokoro')))
 quantized=model_dir/'kokoro-v1.0-q8.onnx'
 session=ort.InferenceSession(str(quantized if quantized.exists() else model_dir/'kokoro-v1.0.onnx'),sess_options=opt,providers=['CPUExecutionProvider']);MODEL=Kokoro.from_session(session,str(model_dir/'voices-v1.0.bin'))
def render_job(job):
 import numpy as np,lameenc
 title,index,paths=job;cast={r:VOICES[(index*3+i)%len(VOICES)] for i,r in enumerate(['teacher','student','host'])}
 for pathstr in paths:
  path=Path(pathstr);data=json.loads(path.read_text());destmanifest=path.parent/'manifest.json'
  if destmanifest.exists():continue
  raw=(ROOT/'public/books'/(path.parent.name+'.html')).read_text()
  clean=lambda s:html.unescape(re.sub('<[^>]+>','',s)).strip()
  concept=clean(re.search(r'<h2>Understand the idea</h2><p>(.*?)</p>',raw,re.S).group(1));example=clean(re.search(r'<aside>(.*?)</aside>',raw,re.S).group(1));question=clean(re.search(r'<h2>Try it yourself</h2><p>(.*?)</p>',raw,re.S).group(1));answer=clean(re.search(r'<summary>Check your answer</summary><p>(.*?)</p>',raw,re.S).group(1))
  texts=[f"Welcome. {title}. Let's learn together.","Let's understand the idea. "+concept,"Here is a worked example. "+example,question+' Pause if you need more time to think.',"Let's check your answer. "+answer,'Explain the idea in your own words. Try a new example, and come back tomorrow to practise.']
  data['engine']='kokoro';data['cast']=cast
  for cue,text in zip(data['cues'],texts):
   voice=cast[cue['role']];cue['text']=text;cue['voice']=voice;cue['name']=f"{voice.split('_')[1].title()} · {cue['role'].title()}"
   fp=hashlib.sha256((text+voice).encode()).hexdigest();dst=CACHE/(fp+'.mp3');meta=CACHE/(fp+'.json')
   if dst.exists() and meta.exists():info=json.loads(meta.read_text())
   else:
    spoken=text
    for a,b in {'×':' times ','÷':' divided by ','²':' squared ','³':' cubed ','−':' minus ','→':' leads to ','=':' equals ','%':' percent ','₂':' two ','°':' degrees '}.items():spoken=spoken.replace(a,b)
    a,r=MODEL.create(spoken,voice=voice,speed=1,lang='en-gb' if voice.startswith('b') else 'en-us');assert r==24000 and len(a)>100 and np.isfinite(a).all()
    pcm=(np.clip(a,-1,1)*32767).astype('<i2').tobytes();enc=lameenc.Encoder();enc.set_bit_rate(96);enc.set_in_sample_rate(24000);enc.set_channels(1);enc.set_quality(2);blob=enc.encode(pcm)+enc.flush();tmp=dst.with_suffix(f'.{os.getpid()}.tmp');tmp.write_bytes(blob);tmp.replace(dst);info=dict(duration=round(len(a)/24000,2),sha256=hashlib.sha256(blob).hexdigest());meta.write_text(json.dumps(info))
   cue['file']='../_shared/'+dst.name;cue.update(info)
  destmanifest.write_text(json.dumps(data,indent=2))
 return title,len(paths)
if __name__=='__main__':
 started=time.monotonic();paths=sorted(AUDIO.glob('*/script.json'));groups={}
 for p in paths:
  if not (p.parent/'manifest.json').exists():groups.setdefault(json.loads(p.read_text())['title'],[]).append(str(p))
 print('Rendering',sum(map(len,groups.values())),'remaining books in',len(groups),'distinct lesson groups with 3 CPU workers.',flush=True)
 with mp.get_context('spawn').Pool(3,initializer=initialize) as pool:
  for title,n in pool.imap_unordered(render_job,[(title,i,paths) for i,(title,paths) in enumerate(groups.items())]):
   done=len(list(AUDIO.glob('*/manifest.json')));print(f'{done}/51 books ready · {title} · elapsed {round(time.monotonic()-started)}s',flush=True)
 manifests=[json.loads(p.read_text()) for p in AUDIO.glob('*/manifest.json')];used=sorted({c['voice'] for m in manifests for c in m['cues']});(AUDIO/'voice-library.json').write_text(json.dumps(dict(engine='kokoro',voices=used,books=len(manifests),recordings=sum(len(m['cues']) for m in manifests)),indent=2));print('COMPLETE',len(manifests),'books;',len(used),'English voices;',round(time.monotonic()-started),'seconds',flush=True)
