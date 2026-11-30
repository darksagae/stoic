from common import model_dir
class Engine:
    def __init__(self):
        import os,torch
        from parler_tts import ParlerTTSForConditionalGeneration
        from transformers import AutoTokenizer
        self.device=os.environ.get('STOIC_VOICE_DEVICE','cuda:0' if torch.cuda.is_available() else 'cpu');root=str(model_dir('parler'))
        self.model=ParlerTTSForConditionalGeneration.from_pretrained(root,local_files_only=True).to(self.device)
        self.tokenizer=AutoTokenizer.from_pretrained(root,local_files_only=True)
    def render(self,text,profile,output):
        import soundfile as sf
        description=f"{profile['voices']['parler']} speaks in clear English. {profile.get('style','Warm, lively and conversational.')} The recording is clear, close and free of background noise."
        d=self.tokenizer(description,return_tensors='pt').to(self.device);p=self.tokenizer(text,return_tensors='pt').to(self.device)
        audio=self.model.generate(input_ids=d.input_ids,attention_mask=d.attention_mask,prompt_input_ids=p.input_ids,prompt_attention_mask=p.attention_mask)
        sf.write(str(output),audio.detach().cpu().numpy().squeeze(),self.model.config.sampling_rate)
