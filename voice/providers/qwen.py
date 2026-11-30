from common import model_dir
class Engine:
    def __init__(self):
        import os,torch
        from qwen_tts import Qwen3TTSModel
        self.device=os.environ.get('STOIC_VOICE_DEVICE','cuda:0' if torch.cuda.is_available() else 'cpu')
        self.model=Qwen3TTSModel.from_pretrained(str(model_dir('qwen')),device_map=self.device,dtype=torch.bfloat16 if self.device.startswith('cuda') else torch.float32,local_files_only=True)
    def render(self,text,profile,output):
        import soundfile as sf
        audio,rate=self.model.generate_custom_voice(text=text,language='English',speaker=profile['voices']['qwen'],instruct=profile.get('style','Speak clearly and conversationally.'))
        sf.write(str(output),audio[0],rate)
