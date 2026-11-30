import json,os,shutil,subprocess
from pathlib import Path
from common import ENGINES,ROOT,model_dir

def check_engines():
    gpu=False
    if shutil.which('nvidia-smi'):
        gpu=subprocess.run(['nvidia-smi','--query-gpu=name','--format=csv,noheader'],capture_output=True).returncode==0
    result=[]
    for engine,info in ENGINES.items():
        executable=Path(os.environ.get(f'STOIC_{engine.upper()}_PYTHON',str(ROOT/'.local/voice-envs'/engine/'bin/python')))
        reasons=[];runtime=False
        if not executable.is_file():reasons.append('Isolated Python runtime is not installed.')
        else:
            module = 'torch' if engine == 'csm' else info['package']
            check=subprocess.run([str(executable),'-c',f'import importlib.util; print(bool(importlib.util.find_spec({module!r})))'],capture_output=True,text=True)
            runtime=check.returncode==0 and check.stdout.strip()=='True'
            if engine=='csm' and not (ROOT/'.local/voice-sources/csm/generator.py').is_file():runtime=False
            if not runtime:reasons.append('Engine package/source is not installed in its isolated runtime.')
        missing=[name for name in info['requiredFiles'] if not(model_dir(engine)/name).is_file()]
        if engine!='kokoro' and not any(model_dir(engine).glob('*.safetensors')) and not any(model_dir(engine).glob('pytorch_model*.bin')):missing.append('model weights')
        if missing:reasons.append('Model files are missing: '+', '.join(missing))
        if info['gpuRequired'] and not gpu:reasons.append('This adapter requires a CUDA worker; no usable NVIDIA GPU was found.')
        if engine=='csm' and missing:reasons.append('CSM and Llama downloads require the owner to accept their access terms.')
        result.append({'id':engine,'name':info['name'],'ready':not reasons,'reasons':reasons,'python':str(executable),'modelDir':str(model_dir(engine)),'gpu':gpu,'runtimeInstalled':runtime})
    return result
if __name__=='__main__':print(json.dumps(check_engines(),indent=2))
