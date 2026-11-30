"""CPU voice maker: terminal or a local browser form. No paid API or GPU."""
import argparse,json,re,sys,time,wave
from pathlib import Path
from common import model_dir

def load():
    from kokoro_onnx import Kokoro
    root=model_dir('kokoro')
    return Kokoro(str(root/'kokoro-v1.0.onnx'),str(root/'voices-v1.0.bin'))
def english(model):return sorted(v for v in model.get_voices() if v.startswith(('af_','am_','bf_','bm_')))
def render(model,text,voice,speed,output):
    import numpy as np
    if voice not in english(model):raise ValueError('Select an installed English voice.')
    if not .7<=speed<=1.3:raise ValueError('Speed must be 0.7–1.3.')
    if not text.strip():raise ValueError('Enter some text.')
    # Short chunks limit peak memory. Write incrementally for long chapters.
    words=text.split();chunks=[];current=''
    for word in words:
        if len(word)>500:raise ValueError('A word is too long; check the input.')
        if len(current)+len(word)>350:chunks.append(current);current=''
        current+=((' ' if current else '')+word)
    if current:chunks.append(current)
    seconds=0;started=time.monotonic()
    with wave.open(str(output),'wb') as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(24000)
        for i,chunk in enumerate(chunks):
            audio,rate=model.create(chunk,voice=voice,speed=speed,lang='en-gb' if voice.startswith('b') else 'en-us')
            if rate!=24000 or not np.isfinite(audio).all():raise ValueError('Unexpected audio output.')
            f.writeframes((np.clip(audio,-1,1)*32767).astype('<i2').tobytes());seconds+=len(audio)/rate
            print(f'Chunk {i+1}/{len(chunks)} complete',flush=True)
    return {'voice':voice,'audioSeconds':round(seconds,2),'generationSeconds':round(time.monotonic()-started,2)}

def serve(model,port):
    from http.server import BaseHTTPRequestHandler,HTTPServer
    import tempfile
    voices=english(model)
    page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stoic CPU Voice Maker</title><style>body{max-width:780px;margin:40px auto;padding:20px;font:17px/1.6 system-ui;background:#fbf7ed;color:#192b37}textarea,select,input,button{font:inherit;padding:12px}textarea{width:95%;height:240px}button{background:#213e32;color:white;border:0;border-radius:9px;margin:20px 0}audio{display:block;width:100%}</style><h1>Your CPU voice maker</h1><p>Paste a script, choose a character and create downloadable speech. Runs locally using Kokoro. No API credits or GPU required. These are synthetic voices.</p><label>Voice <select id="voice">OPTIONS</select></label><label> Speed <input id="speed" type="number" min="0.7" max="1.3" step="0.05" value="1"></label><p><textarea id="text" maxlength="12000">Welcome to Cell City! Who keeps the instructions? The nucleus does. Now it is your turn to solve the mystery.</textarea></p><button id="make">Create audio</button><p id="status" role="status"></p><audio id="audio" controls></audio><a id="download" hidden download="stoic-voice.wav">Download WAV</a><script>let url;document.querySelector('#make').onclick=async()=>{const b=document.querySelector('#make'),s=document.querySelector('#status');b.disabled=true;s.textContent='Generating on CPU. Longer scripts take longer. Keep this window open.';try{const r=await fetch('/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:document.querySelector('#text').value,voice:document.querySelector('#voice').value,speed:Number(document.querySelector('#speed').value)})});if(!r.ok)throw Error(await r.text());if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(await r.blob());document.querySelector('#audio').src=url;const d=document.querySelector('#download');d.href=url;d.hidden=false;s.textContent='Ready. Listen, then download your recording.';}catch(e){s.textContent=e.message;}finally{b.disabled=false;}};</script></html>'''.replace('OPTIONS',''.join(f'<option>{v}</option>' for v in voices))
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path!='/':self.send_error(404);return
            data=page.encode();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
        def do_POST(self):
            # Local-only UI: block foreign origins and arbitrary output paths.
            expected=f'http://127.0.0.1:{port}'
            if self.path!='/generate' or self.headers.get('Origin')!=expected or self.headers.get('Content-Type')!='application/json':self.send_error(403);return
            try:
                size=int(self.headers.get('Content-Length','0'))
                if not 0<size<=60000:raise ValueError('Request too large.')
                body=json.loads(self.rfile.read(size));text=body['text']
                if not isinstance(text,str) or len(text)>12000:raise ValueError('Use at most 12,000 characters per browser recording. Use the terminal for longer chapters.')
                with tempfile.TemporaryDirectory(prefix='stoic-speech-') as tmp:
                    target=Path(tmp)/'speech.wav';render(model,text,body['voice'],float(body.get('speed',1)),target);data=target.read_bytes()
                self.send_response(200);self.send_header('Content-Type','audio/wav');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
            except (ValueError,KeyError,TypeError) as e:self.send_error(400,str(e))
            except Exception:self.send_error(500,'Generation failed; check terminal output. No alternative engine was used.');raise
    print(f'Voice maker ready: open http://127.0.0.1:{port} on the machine running this command. Ctrl+C stops it.',flush=True)
    HTTPServer(('127.0.0.1',port),Handler).serve_forever()
def main():
    p=argparse.ArgumentParser();p.add_argument('--list',action='store_true');p.add_argument('--serve',action='store_true');p.add_argument('--port',type=int,default=8765);p.add_argument('--text-file');p.add_argument('--voice',default='af_heart');p.add_argument('--speed',type=float,default=1);p.add_argument('--output',default='speech.wav');a=p.parse_args();model=load()
    if a.list:print(json.dumps(english(model),indent=2))
    elif a.serve:serve(model,a.port)
    elif a.text_file:print(json.dumps(render(model,Path(a.text_file).read_text(encoding='utf-8'),a.voice,a.speed,Path(a.output))))
    else:p.error('Choose --list, --serve or --text-file.')
if __name__=='__main__':main()
