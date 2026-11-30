"""CPU illustrated lesson renderer. Uses approved finished audio; no generative video API."""
import argparse,json,subprocess,tempfile,textwrap,wave,os
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont

def run(args):subprocess.run(args,check=True)
def font(size):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',size)
def draw_scene(path,title,name,text,index,cell=False):
 im=Image.new('RGB',(960,540),'#fbf7ed');d=ImageDraw.Draw(im);d.rectangle((0,0,960,65),fill='#203e32');d.text((30,20),'STOIC LABS  /  '+title[:48],font=font(20),fill='white');d.rounded_rectangle((30,100,445,485),radius=25,fill='#e5eee0')
 if cell:
  d.ellipse((65,170,410,425),fill='#c7e3d1',outline='#447a5c',width=9);d.ellipse((185,230,285,330),fill='#b8a2ce',outline='#735b8b',width=4);d.text((194,263),'DNA',font=font(22),fill='#352842');d.text((95,445),'Cell membrane = boundary',font=font(18),fill='#264d39')
  if 'nucleus' in text.lower():d.text((90,118),'Different parts. Different jobs.',font=font(18),fill='#264d39')
  else:d.text((90,118),'What gets in? What gets out?',font=font(18),fill='#264d39')
 else:
  d.text((100,180),'THINK',font=font(45),fill='#447a5c');d.text((100,250),'EXPLAIN',font=font(40),fill='#735b8b');d.text((100,320),'TRY IT',font=font(45),fill='#a26b26')
 d.text((480,105),name,font=font(26),fill='#447a5c');first=text.split('?')[0]+'?' if '?' in text else text.split('.')[0]+'.';wrapped=textwrap.wrap(first,31)[:7]
 for j,line in enumerate(wrapped):d.text((480,160+j*38),line,font=font(24),fill='#20382f')
 d.text((480,460),f'PART {index+1}  /  Listen · think · explain',font=font(16),fill='#65786c');im.save(path)
def timestamp(seconds):
 ms=int(seconds*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
def main():
 os.environ.setdefault('XDG_CACHE_HOME',str(Path.cwd()/'.local/font-cache'));Path(os.environ['XDG_CACHE_HOME']).mkdir(parents=True,exist_ok=True)
 p=argparse.ArgumentParser();p.add_argument('--input',required=True);p.add_argument('--output',required=True);a=p.parse_args();project=json.loads(Path(a.input).read_text());target=Path(a.output).resolve();target.parent.mkdir(parents=True,exist_ok=True);entries=project['scenes'];assert 1<=len(entries)<=12;subs=[];elapsed=0
 if sum(float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',s['audio']],text=True))+s.get('pauseMs',500)/1000 for s in entries)>360:raise ValueError('Keep videos under six minutes.')
 with tempfile.TemporaryDirectory(prefix='stoic-video-') as folder:
  root=Path(folder);segments=[]
  for i,scene in enumerate(entries):
   image=root/f'{i}.png';draw_scene(image,project['title'],scene['name'],scene['text'],i,project.get('visual')=='cell');seconds=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',scene['audio']],text=True));pause=scene.get('pauseMs',500)/1000;duration=seconds+pause;out=root/f'{i}.mp4'
   run(['ffmpeg','-y','-v','error','-loop','1','-i',str(image),'-i',scene['audio'],'-vf',"scale=980:552,crop=960:540:x='10+5*sin(t)':y=6",'-af',f'apad=pad_dur={pause}','-t',str(duration),'-r','15','-c:v','libx264','-threads','4','-preset','veryfast','-crf','24','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k',str(out)])
   parts=textwrap.wrap(scene['text'],80);unit=seconds/len(parts)
   for j,text in enumerate(parts):subs.append(f'{len(subs)+1}\n{timestamp(elapsed+j*unit)} --> {timestamp(elapsed+(j+1)*unit)}\n{scene["name"]}: {text}\n')
   elapsed+=duration;segments.append(out);print(f'Video scene {i+1}/{len(entries)} ready',flush=True)
  if elapsed>360:raise ValueError('Keep videos under six minutes; split long lessons into sections.')
  concat=root/'concat.txt';concat.write_text(''.join("file '"+str(f)+"'\n" for f in segments));captions=target.with_suffix('.srt');captions.write_text('\n'.join(subs));assembled=root/'assembled.mp4';run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',str(concat),'-c','copy',str(assembled)])
  # Subtitle file is generated in our temporary directory: no user-controlled filter expressions.
  sub=root/'captions.srt';sub.write_text(captions.read_text());run(['ffmpeg','-y','-v','error','-i',str(assembled),'-vf',f"subtitles={sub}:force_style='Fontsize=17,MarginV=20'",'-c:v','libx264','-threads','4','-preset','veryfast','-crf','24','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',str(target)])
 print(json.dumps({'output':str(target),'seconds':round(elapsed,2),'scenes':len(entries)}))
if __name__=='__main__':main()
