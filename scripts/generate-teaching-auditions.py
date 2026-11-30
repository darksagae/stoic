"""Generate the installed English cast as teaching auditions, with MP3s and offline gallery."""
import argparse,base64,hashlib,html,json,subprocess,sys,time,zipfile
from pathlib import Path
import numpy as np
import soundfile as sf
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'voice'))
from make_audio import load,english

LESSONS=[
 ('The cell detective',[
  'Hold on. A tiny cell has no brain. So, how does it know what to do? Take a guess before I tell you.',
  'Think of your school library. It keeps information safe, right? Inside a cell, the nucleus contains DNA. Those genetic instructions help control the cell’s activities. The nucleus is our instruction library.',
  'Now imagine the cell needs its genetic instructions. Would you send it to the membrane, or the nucleus? Pause here and choose. The nucleus! Tell me why in your own words.'
 ]),
 ('The gatekeeper challenge',[
  'Imagine your school gate is wide open, and absolutely anything can walk in. Would that work? Probably not! A cell needs a smarter boundary too.',
  'Meet the cell membrane. It regulates what enters and leaves the cell. We call it selectively permeable. Think selective, like choosing the right visitors. It is not just an open hole.',
  'Your challenge: the cell needs to control entry and exit. Which part gets the job? Yes, the membrane. Now explain what selectively permeable means to a friend.'
 ]),
 ('The plant surprise',[
  'Quick question. Do plant cells have mitochondria? Be honest. Did you nearly say no? Let’s untangle that!',
  'Mitochondria release usable energy from food during respiration. Typical animal and plant cells both have them. Chloroplasts have a different job. They absorb light for photosynthesis in green plant cells.',
  'So, a green leaf cell wants to absorb sunlight. Mitochondria, or chloroplasts? Chloroplasts! And remember, root cells generally do not have chloroplasts. A useful little twist.'
 ]),
 ('The water balloon experiment',[
  'Picture a water balloon inside a strong supporting frame. Strange combination? It can help us understand a plant cell!',
  'The large permanent vacuole contains cell sap. Water inside helps the cell stay firm. The cellulose cell wall provides support. They work together, but they are different structures with different jobs.',
  'Try this. Which contains cell sap: the wall, or the vacuole? The vacuole! Now draw both structures and label one job for each. That is understanding, not just memorising.'
 ])]
def main():
 p=argparse.ArgumentParser();p.add_argument('--out',default='/workspace/artifacts/teaching-voice-auditions');a=p.parse_args();out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
 model=load();rows=[];start=time.monotonic()
 for i,voice in enumerate(english(model)):
  title,parts=LESSONS[i%len(LESSONS)];speed=[.96,1.0,1.03,.98][i%4];wav=out/(voice+'.wav');mp3=out/(voice+'.mp3');began=time.monotonic();chunks=[]
  for j,text in enumerate(parts):
   sound,rate=model.create(text,voice=voice,speed=speed,lang='en-gb' if voice.startswith('b') else 'en-us')
   if not np.isfinite(sound).all() or len(sound)<rate:raise ValueError('Invalid waveform: '+voice)
   chunks.append(sound)
   # Leave the learner room to think, without reading stage directions aloud.
   if j<2:chunks.append(np.zeros(int(rate*(.9 if j==0 else .55)),dtype=np.float32))
  audio=np.concatenate(chunks);sf.write(str(wav),audio,rate)
  subprocess.run(['ffmpeg','-y','-v','error','-i',str(wav),'-af','loudnorm=I=-18:TP=-2:LRA=9','-ar','24000','-ac','1','-b:a','96k',str(mp3)],check=True)
  duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(mp3)],text=True));assert duration>15
  row={'voice':voice,'engine':'kokoro','lesson':title,'speech':parts,'speed':speed,'durationSeconds':round(duration,2),'generationSeconds':round(time.monotonic()-began,2),'mp3':mp3.name,'sha256':hashlib.sha256(mp3.read_bytes()).hexdigest()};rows.append(row)
  (out/'manifest.json').write_text(json.dumps({'synthetic':True,'voices':rows},indent=2));(out/(voice+'.txt')).write_text(title+'\n\n'+'\n\n'.join(parts)+'\n')
  print(f'{i+1}/28 {voice}: {duration:.1f}s, generated in {row["generationSeconds"]}s',flush=True)
 page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stoic Labs · Teaching voice auditions</title><style>body{max-width:940px;margin:35px auto;padding:20px;font:17px/1.65 system-ui;background:#fbf7ed;color:#192b37}h1{font-size:36px;line-height:1.15}article{border:1px solid #deded1;background:white;border-radius:18px;padding:22px;margin:20px 0}audio{width:100%;margin:10px 0}summary{cursor:pointer}a{color:#225e45}small{color:#526452}select,button{font:inherit;padding:8px}label{display:inline-block;margin:12px 8px 0 0}</style><h1>Meet your teaching cast</h1><p>28 English AI voices, each delivering a short Biology lesson with questions, examples, thinking pauses and a challenge. Four lesson scripts rotate across the cast. These are synthetic voices, not human recordings.</p><p>No background music is added, so you can judge the voice itself. Different wording and pacing affect comparisons. Kokoro supports preset voices and speed, rather than precise emotion instructions. Listen before deciding which voices suit your students.</p>'''
 for row in rows:
  uri='data:audio/mpeg;base64,'+base64.b64encode((out/row['mp3']).read_bytes()).decode();v=row['voice'];page+=f'<article><h2>{v.split('_',1)[1].replace('_',' ').title()}</h2><small>{'British English' if v.startswith('b') else 'American English'} · Voice ID: {v} · {html.escape(row["lesson"])} · {row["durationSeconds"]} seconds · Kokoro</small><audio controls preload="none" src="{uri}"></audio><a download="{v}-teaching.mp3" href="{uri}">Download this voice’s MP3</a><details><summary>Read the teaching script</summary>'+''.join('<p>'+html.escape(t)+'</p>' for t in row['speech'])+'</details></article>'
 page+="<script>document.querySelectorAll('audio').forEach(a=>a.addEventListener('play',()=>document.querySelectorAll('audio').forEach(b=>{if(a!==b)b.pause()})));</script></html>";(out/'listen.html').write_text(page)
 readme='28 English Kokoro teaching auditions. All speech is synthetic. Open listen.html to listen and download individual MP3s, or use the MP3 files directly. Matching TXT files contain exact scripts; manifest.json records voice IDs, speed, durations and hashes. Four scripts rotate across voices. Judge accent, warmth, pronunciation, pacing and engagement by listening; technical generation does not establish human-level quality.\n'
 (out/'README.txt').write_text(readme)
 archive=out.parent/'stoic-28-teaching-voices.zip'
 with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
  for f in sorted(out.iterdir()):
   if f.suffix in ['.mp3','.txt','.json'] or f.name=='listen.html':z.write(f,arcname='stoic-teaching-voices/'+f.name)
 print(json.dumps({'voices':len(rows),'audioMinutes':round(sum(r['durationSeconds'] for r in rows)/60,1),'elapsedSeconds':round(time.monotonic()-start,1),'gallery':str(out/'listen.html'),'zip':str(archive)}),flush=True)
if __name__=='__main__':main()
