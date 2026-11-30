from common import model_dir
class Engine:
    def __init__(self):
        import onnxruntime as ort
        ort.disable_telemetry_events()
        from kokoro_onnx import Kokoro
        root=model_dir('kokoro');self.model=Kokoro(str(root/'kokoro-v1.0.onnx'),str(root/'voices-v1.0.bin'))
    def render(self,text,profile,output):
        import soundfile as sf
        voice=profile['voices']['kokoro'];speed=float(profile.get('speed',1.0))
        if not .7<=speed<=1.3:raise ValueError('Keep speaking speed between 0.7 and 1.3.')
        audio,rate=self.model.create(text,voice=voice,speed=speed,lang='en-gb' if voice.startswith('b') else 'en-us')
        sf.write(str(output),audio,rate)
