"""Provision one isolated engine. No paid service calls; models are opt-in downloads."""
import argparse,hashlib,json,os,subprocess,urllib.request
from pathlib import Path
from common import ROOT,ENGINES,model_dir

def run(argv,**kwargs):subprocess.run([str(x)for x in argv],check=True,**kwargs)
def download_verified(item,directory):
    target=directory/item['file'];directory.mkdir(parents=True,exist_ok=True)
    if target.exists() and hashlib.sha256(target.read_bytes()).hexdigest()==item['sha256']:print('Verified cached '+item['file'],flush=True);return
    part=target.with_suffix(target.suffix+'.partial')
    try:
        with urllib.request.urlopen(item['url'],timeout=30) as response,part.open('wb') as out:
            while chunk:=response.read(1024*1024):out.write(chunk)
        if hashlib.sha256(part.read_bytes()).hexdigest()!=item['sha256']:raise ValueError('Model checksum mismatch. The unverified file will not be used.')
        part.replace(target)
    finally:part.unlink(missing_ok=True)

def main():
    p=argparse.ArgumentParser();p.add_argument('--engine',choices=ENGINES,required=True);p.add_argument('--download-models',action='store_true');p.add_argument('--device',choices=['cpu','cuda'],default='cpu');a=p.parse_args();info=ENGINES[a.engine]
    if info['gpuRequired'] and a.device!='cuda':raise ValueError('Select a CUDA worker for this engine. No GPU is provisioned automatically.')
    env={**os.environ,'UV_CACHE_DIR':'/tmp/uv-cache','UV_PYTHON_INSTALL_DIR':str(ROOT/'.local/voice-python'),'HF_HOME':str(ROOT/'.local/voice-models/hf-cache')}
    folder=ROOT/'.local/voice-envs'/a.engine;python=folder/'bin/python'
    if not python.exists():run(['uv','venv','--python',info['python'],str(folder)],env=env)
    if a.engine in ['kokoro','qwen','parler']:
        if a.engine!='kokoro':run(['uv','pip','install','--python',python,'torch==2.8.0','torchaudio==2.8.0','--index-url','https://download.pytorch.org/whl/'+('cpu' if a.device=='cpu' else 'cu128')],env=env)
        run(['uv','pip','install','--python',python,'-r',ROOT/'voice/requirements'/f'{a.engine}.txt'],env=env)
    else:
        source=ROOT/'.local/voice-sources'/a.engine
        if not source.exists():run(['git','clone','--depth','1',info['source']+'.git',source],env=env)
        if a.engine=='dia2':run(['uv','pip','install','--python',python,str(source)],env=env)
        else:run(['uv','pip','install','--python',python,'-r',source/'requirements.txt'],env=env)
    if a.download_models:
        manifests=json.loads((ROOT/'voice/models.json').read_text());item=manifests[a.engine]
        if a.engine=='kokoro':
            for asset in item:download_verified(asset,model_dir(a.engine))
        else:
            if item.get('gated') and not(env.get('HF_TOKEN')or env.get('HUGGING_FACE_HUB_TOKEN')):raise ValueError('CSM needs authorized Hugging Face access and accepted checkpoint terms. Add HF_TOKEN securely; do not paste it into chat.')
            run([python,'-c','from huggingface_hub import snapshot_download; import sys; snapshot_download(repo_id=sys.argv[1],local_dir=sys.argv[2])',item['repo'],model_dir(a.engine)],env=env)
            if a.engine=='csm':
                for dependency in ['meta-llama/Llama-3.2-1B','kyutai/mimi']:
                    run([python,'-c','from huggingface_hub import snapshot_download; import sys; snapshot_download(repo_id=sys.argv[1])',dependency],env=env)
            if a.engine=='dia2':print('Also provision the tokenizer/Mimi/Whisper caches required by the official Dia2 CLI before running offline. See VOICE_PRODUCTION.md.',flush=True)
    print('Setup finished. Run node scripts/render-voice-pack.mjs --status; installation is not a completed synthesis test.',flush=True)
if __name__=='__main__':main()
