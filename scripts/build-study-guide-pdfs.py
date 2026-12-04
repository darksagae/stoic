from pathlib import Path
import re,json,html
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
ROOT=Path(__file__).resolve().parents[1];books=json.loads((ROOT/'lib/home-books.json').read_text());out=ROOT/'public/ebooks/guides';out.mkdir(parents=True,exist_ok=True)
pdfmetrics.registerFont(TTFont('DejaVu','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('DejaVuBold','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
def text_only(s):return html.unescape(re.sub('<[^>]+>','',s)).strip()
def paragraph(c,text,y,size=16,color='#282e35',bold=False):
 st=ParagraphStyle('p',fontName='DejaVuBold' if bold else 'DejaVu',fontSize=size,leading=size*1.65,textColor=HexColor(color))
 p=Paragraph(html.escape(text),st);w,h=p.wrap(336,500);p.drawOn(c,42,y-h);return y-h
records={}
for book in books:
 raw=(ROOT/'public'/book['href'].lstrip('/')).read_text()
 concept=book['description'];example=text_only(re.search(r'<aside>(.*?)</aside>',raw,re.S).group(1));question=text_only(re.search(r'<h2>Try it yourself</h2><p>(.*?)</p>',raw,re.S).group(1));answer=text_only(re.search(r'<summary>Check your answer</summary><p>(.*?)</p>',raw,re.S).group(1))
 pages=[('Your next discovery',f"{book['title']}. An original {book['classLabel']} {book['subject'].lower()} study guide. Explore the idea, follow a worked example, then try a challenge. Select Listen and follow to hear your learning companions explain each page."),('Understand the idea',concept),('Let’s work it out',example),('Your turn',question),('Check your thinking',answer),('Make it stick','Explain the main idea in your own words. Make a second example and share it with a teacher or study partner. Tomorrow, try the question again without looking at the answer. Learning grows with small steps and regular practice.')]
 c=canvas.Canvas(str(out/(book['id']+'.pdf')),pagesize=(420,590));c.setTitle(book['title']);c.setAuthor('Stoic Labs')
 cues=[]
 for i,(heading,text) in enumerate(pages):
  cover=i==0;c.setFillColor(HexColor('#10252a' if cover else '#faf8f1'));c.rect(0,0,420,590,fill=1,stroke=0)
  c.setFillColor(HexColor('#ff533b'));c.rect(42,535,45,5,fill=1,stroke=0)
  c.setFillColor(HexColor('#d8ba7d' if cover else '#88704b'));c.setFont('DejaVuBold',9);c.drawString(42,555,'STOIC LABS  /  '+book['classLabel'].upper())
  if cover:
   y=paragraph(c,book['title'],485,32,'#ffffff',True)
   y=paragraph(c,book['subject']+' · Short study guide',y-22,13,'#d8ba7d')
   paragraph(c,'Read. Listen. Understand.',y-40,17,'#c4d4d4')
   c.setFillColor(HexColor('#d8ba7d'));c.setFont('DejaVu',10);c.drawString(42,80,'6 pages · Original supplementary material')
  else:
   y=paragraph(c,heading,493,27,'#143d40',True)
   y=paragraph(c,text,y-28,17)
   if i in (1,2):paragraph(c,'Pause and explain: what is the most important idea on this page?',min(y-38,190),12,'#8b5638')
   if i==3:paragraph(c,'Take a moment to think before turning the page.',min(y-38,210),13,'#8b5638')
  c.setStrokeColor(HexColor('#ffffff33' if cover else '#dedbd1'));c.line(42,48,378,48);c.setFillColor(HexColor('#a4b7b7' if cover else '#777777'));c.setFont('DejaVu',8);c.drawString(42,29,'STOIC LABS · '+book['subject'].upper());c.drawRightString(378,29,str(i+1));c.showPage()
  spoken=text
  if i==1:spoken='Let’s understand this together. '+text+' Think about what this means in your own words.'
  if i==2:spoken='Here is an example. '+text+' Notice how the example connects to the idea we just explored.'
  if i==3:spoken='Now it is your turn. '+text+' Pause the narration if you would like more time to think.'
  if i==4:spoken='Let’s check the answer together. '+text+' If your answer was different, return to the explanation and try another example.'
  cues.append(dict(id=f'p{i+1}',page=i+1,title=heading,text=spoken,highlight=[8,12,84,75],pauseMs=1600 if i==3 else 650,role=['teacher','teacher','student','host','teacher','host'][i],file=f'p{i+1}.mp3'))
 c.save()
 records[book['id']]=dict(id=book['id'],title=book['title'],classSlug=book['classSlug'],classLabel=book['classLabel'],fileId=book['id'],sourceFileUrl=f"/ebooks/guides/{book['id']}.pdf",readAlongBase=f"/ebooks/guide-audio/{book['id']}/",pageCount=6,settings=dict(background='#111316',pageTurnMs=750,hardCover=True,showDownload=True,showThumbnails=True,direction='ltr',fitToScreen=True,trackViews=False),overlays=[],contents=[dict(title=h,page=i+1) for i,(h,t) in enumerate(pages)])
 audio=ROOT/'public/ebooks/guide-audio'/book['id'];audio.mkdir(parents=True,exist_ok=True)
 (audio/'script.json').write_text(json.dumps(dict(title=book['title'],description='Original supplementary learning guide with Kokoro neural narration. Voices are AI generated. Page highlights follow the explanation, not individual words.',cues=cues),indent=2))
(ROOT/'lib/guide-readers.json').write_text(json.dumps(records,indent=2));print(f'Created {len(records)} six-page PDF books and narrated scripts.')
