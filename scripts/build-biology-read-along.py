"""Build original-PDF passage highlights, diagram closeups and recorded multi-voice teaching cues."""
import sys,json,pathlib,hashlib,subprocess,time
import fitz,numpy as np,soundfile as sf
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'voice'))
from make_audio import load
ROOT=pathlib.Path(__file__).resolve().parents[1];out=ROOT/'public/ebooks/biology-read-along';out.mkdir(parents=True,exist_ok=True)
source=ROOT/'public/ebooks/senior-one-biology.pdf';before=hashlib.sha256(source.read_bytes()).hexdigest();doc=fitz.open(source);project=json.loads((ROOT/'voice/projects/biology-guide.json').read_text());model=load();cues=[];cast={'teacher':('Teacher','af_heart',.98),'student':('Curious learner','am_puck',1.03),'host':('Quiz host','bf_emma',1.02)};started=time.monotonic()
for entry in project['pages']:
 page=doc[entry['page']-1];W,H=page.rect.width,page.rect.height;hits=page.search_for(entry['anchor']);box=hits[0] if hits else fitz.Rect(72,75,540,180);rect=fitz.Rect(max(0,box.x0-5),max(0,box.y0-5),min(W,540),min(H-60,box.y1+70));focus=None
 images=[fitz.Rect(x['bbox']) for x in page.get_image_info() if fitz.Rect(x['bbox']).get_area()>5000 and x['bbox'][1]<720]
 if entry['page']==2:images=[r for r in images if r.y0>340]
 if images:
  region=max(images,key=lambda r:r.get_area())
  if entry['page']==2:
   for r in images:region|=r
  if region.height>region.width*3:region.y1=min(region.y1,region.y0+150)
  region=fitz.Rect(max(0,region.x0-8),max(0,region.y0-8),min(W,region.x1+8),min(H,region.y1+8));filename=f'page-{entry["page"]}-diagram.png';page.get_pixmap(matrix=fitz.Matrix(2,2),clip=region,alpha=False).save(out/filename);focus={'file':filename,'rect':[round(region.x0/W*100,2),round(region.y0/H*100,2),round(region.width/W*100,2),round(region.height/H*100,2)]}
 for index,(role,text) in enumerate([('teacher',entry['teacher']),(entry['secondRole'],entry['second'])]):
  name,voice,speed=cast[role];key=hashlib.sha256(json.dumps([text,voice,speed]).encode()).hexdigest()[:12];filename=f'p{entry["page"]}-{index}-{key}.mp3';target=out/filename
  if not target.exists():
   audio,rate=model.create(text,voice=voice,speed=speed,lang='en-gb' if voice.startswith('b') else 'en-us');assert np.isfinite(audio).all();wav=out/'working.wav';sf.write(wav,audio,rate);subprocess.run(['ffmpeg','-y','-v','error','-i',str(wav),'-af','loudnorm=I=-18:TP=-2:LRA=9','-b:a','96k',str(target)],check=True);wav.unlink()
  duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(target)],text=True));cues.append({'id':f'p{entry["page"]}-{index}','page':entry['page'],'title':entry['title'],'role':role,'name':name,'voice':voice,'text':text,'file':filename,'duration':round(duration,2),'pauseMs':1700 if role=='host' else 450,'highlight':focus['rect'] if index==1 and focus else [round(rect.x0/W*100,2),round(rect.y0/H*100,2),round(rect.width/W*100,2),round(rect.height/H*100,2)],'focus':focus if index==1 else None});print(f'{len(cues)}/52 {name}, page {entry["page"]}: {duration:.1f}s',flush=True)
manifest={**{k:v for k,v in project.items() if k!='pages'},'sourceSha256':before,'pageCount':len(doc),'cues':cues,'audioSeconds':round(sum(c['duration'] for c in cues),2),'generatedSeconds':round(time.monotonic()-started,2)};(out/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False));assert hashlib.sha256(source.read_bytes()).hexdigest()==before;print(json.dumps({'complete':True,'cues':len(cues),'minutes':round(manifest['audioSeconds']/60,1),'secondsToGenerate':manifest['generatedSeconds']}),flush=True)
