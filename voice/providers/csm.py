import os,sys
from pathlib import Path
from common import model_dir,ROOT
class Engine:
    def __init__(self):
        import torch
        source=Path(os.environ.get('STOIC_CSM_SOURCE',str(ROOT/'.local/voice-sources/csm')))
        if not (source/'generator.py').is_file():raise ValueError('Install the official CSM source in .local/voice-sources/csm.')
        sys.path.insert(0,str(source))
        from models import Model
        from generator import Generator,Segment
        self.Segment=Segment;self.torch=torch
        device=os.environ.get('STOIC_VOICE_DEVICE','cuda')
        if not torch.cuda.is_available():raise ValueError('CSM generation needs the configured CUDA worker.')
        model=Model.from_pretrained(str(model_dir('csm')),local_files_only=True).to(device=device,dtype=torch.bfloat16)
        self.generator=Generator(model)
    def render(self,text,profile,output):
        import torchaudio
        reference=Path(profile.get('referenceAudio',str(ROOT/'.local/voice-references'/f"{profile['id']}.wav")))
        if not reference.is_file() or not profile.get('referenceText'):raise ValueError('CSM needs a voice reference WAV and matching transcript for a consistent character.')
        audio,rate=torchaudio.load(str(reference));audio=torchaudio.functional.resample(audio.mean(dim=0),rate,self.generator.sample_rate)
        speaker=int(profile['voices']['csm'])
        context=[self.Segment(text=profile['referenceText'],speaker=speaker,audio=audio)]
        result=self.generator.generate(text=text,speaker=speaker,context=context,max_audio_length_ms=30000)
        torchaudio.save(str(output),result.unsqueeze(0).cpu(),self.generator.sample_rate)
