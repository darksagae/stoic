import os,subprocess,sys,tempfile
from pathlib import Path
from common import model_dir,ROOT
class Engine:
    def render(self,text,profile,output):
        # The official CLI handles prefix transcription, codec loading and generation.
        with tempfile.TemporaryDirectory(prefix='stoic-dia2-') as tmp:
            script=Path(tmp)/'dialogue.txt';script.write_text(f"[{profile['voices']['dia2']}] {text}")
            args=[sys.executable,'-m','dia2.cli','--config',str(model_dir('dia2')/'config.json'),'--weights',str(model_dir('dia2')/'model.safetensors'),'--input',str(script),'--device','cuda','--dtype','bfloat16']
            for number,name in [(1,'teacher'),(2,'student')]:
                reference=Path(os.environ.get(f'STOIC_DIA2_PREFIX_{number}',str(ROOT/'.local/voice-references'/f'{name}.wav')))
                if not reference.is_file():raise ValueError('Dia2 needs approved/generated speaker prefix WAVs to keep voices consistent.')
                args.extend([f'--prefix-speaker-{number}',str(reference)])
            subprocess.run([*args,str(output)],check=True)
