import sys,json,pathlib,subprocess
sys.path.insert(0,'voice');from make_audio import load
import soundfile as sf
p=json.load(open('voice/projects/membrane-example.json'));folder=pathlib.Path('.local/membrane-example');folder.mkdir(exist_ok=True);model=load();scenes=[]
for i,line in enumerate(p['lines']):
 c=p['cast'][line['role']];wav=folder/f'{i}.wav';audio,rate=model.create(line['text'],voice=c['voice'],speed=c['speed'],lang='en-gb' if c['voice'].startswith('b') else 'en-us');sf.write(str(wav),audio,rate);scenes.append({**line,'name':c['name'],'audio':str(wav.resolve())});print('Narration',i+1,flush=True)
project=folder/'video.json';project.write_text(json.dumps({'title':p['title'],'visual':'cell','scenes':scenes}));subprocess.run([sys.executable,'scripts/render-teaching-video.py','--input',str(project),'--output','public/lessons/cell-membrane/teaching-example.mp4'],check=True)
