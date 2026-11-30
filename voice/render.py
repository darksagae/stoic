"""Render a reviewable project with one explicitly selected engine. Never falls back."""
import argparse,hashlib,importlib,json,os,subprocess,time
from pathlib import Path
from common import ROOT,ENGINES,model_dir,validate_project,fingerprint

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--engine',required=True,choices=ENGINES);parser.add_argument('--project',required=True);parser.add_argument('--out',required=True);parser.add_argument('--roles');parser.add_argument('--max-characters',type=int,default=20000);args=parser.parse_args()
    project=json.loads(Path(args.project).read_text());segments=validate_project(project,args.engine,set(args.roles.split(','))if args.roles else None,args.max_characters)
    out=Path(args.out).resolve();out.mkdir(parents=True,exist_ok=True);root=model_dir(args.engine)
    missing=[file for file in ENGINES[args.engine]['requiredFiles'] if not(root/file).is_file()]
    if missing:raise ValueError('Model files are missing. No other provider was substituted.')
    # Inference must use locally provisioned weights; setup/download is a separate step.
    os.environ['HF_HUB_OFFLINE']='1';os.environ['TRANSFORMERS_OFFLINE']='1';os.environ.setdefault('HF_HOME',str(ROOT/'.local/voice-models/hf-cache'))
    signature=json.dumps({file:((root/file).stat().st_size,(root/file).stat().st_mtime_ns) for file in ENGINES[args.engine]['requiredFiles']},sort_keys=True)
    previous={}
    if(out/'manifest.json').exists():previous=json.loads((out/'manifest.json').read_text()).get('cues',{})
    engine=None;cues={};start=time.monotonic()
    for i,segment in enumerate(segments):
        profile={**project['cast'][segment['role']],'id':segment['role']};voice=profile['voices'][args.engine]
        key=fingerprint(args.engine,voice,profile.get('style','')+str(profile.get('speed',1)),segment['text'],signature)
        target=out/f"{segment['id']}-{key[:10]}.mp3"
        if target.exists() and previous.get(segment['id'],{}).get('fingerprint')==key:
            cues[segment['id']]=previous[segment['id']];print(f'Cached {segment["id"]}',flush=True);continue
        if engine is None:engine=importlib.import_module('providers.'+args.engine).Engine()
        wav=out/f"{segment['id']}.wav";engine.render(segment['text'],profile,wav)
        subprocess.run(['ffmpeg','-y','-i',str(wav),'-af','loudnorm=I=-18:TP=-2:LRA=9','-ar','24000','-ac','1','-b:a','96k',str(target),'-loglevel','error'],check=True)
        duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(target)],text=True))
        if duration<.15:raise ValueError('An engine returned empty or implausibly short audio.')
        cues[segment['id']]={'text':segment['text'],'role':segment['role'],'engine':args.engine,'voice':voice,'file':target.name,'duration':round(duration,3),'fingerprint':key,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
        print(f'[{i+1}/{len(segments)}] {segment["id"]}: {duration:.1f}s ({args.engine}/{voice})',flush=True)
    manifest={'id':project['id'],'engine':args.engine,'cast':project['cast'],'dialogues':project.get('dialogues',{}),'cues':cues,'renderedSeconds':round(sum(c['duration'] for c in cues.values()),2),'generationSeconds':round(time.monotonic()-start,2)}
    (out/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n');print(json.dumps({'complete':True,'engine':args.engine,'segments':len(cues),'audioSeconds':manifest['renderedSeconds'],'generationSeconds':manifest['generationSeconds']}),flush=True)
if __name__=='__main__':main()
