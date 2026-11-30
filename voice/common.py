"""Shared, dependency-light validation for offline speech workers."""
from pathlib import Path
import hashlib,json,os,re
ROOT=Path(__file__).resolve().parents[1]
ENGINES=json.loads((Path(__file__).parent/'engines.json').read_text())
ID=re.compile(r'^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,79}$')
def model_dir(engine):
    return Path(os.environ.get(f'STOIC_{engine.upper()}_MODEL_DIR',str(ROOT/'.local/voice-models'/engine))).resolve()
def validate_project(project,engine,roles=None,max_characters=20000):
    if engine not in ENGINES:raise ValueError('Choose one of the registered engines.')
    if not isinstance(project,dict) or not ID.fullmatch(str(project.get('id',''))):raise ValueError('Project needs a safe ID.')
    cast=project.get('cast');segments=project.get('segments')
    if not isinstance(cast,dict) or not isinstance(segments,list) or not segments:raise ValueError('Project needs a cast and spoken segments.')
    chosen=[];seen=set()
    for segment in segments:
        if not isinstance(segment,dict) or not ID.fullmatch(str(segment.get('id',''))):raise ValueError('Each segment needs a safe ID.')
        if segment['id'] in seen:raise ValueError('Segment IDs must be unique.')
        seen.add(segment['id']);role=segment.get('role');text=segment.get('text')
        if role not in cast:raise ValueError('Unknown cast role.')
        if not isinstance(text,str) or not text.strip() or len(text)>4000:raise ValueError('Each segment needs 1–4000 characters.')
        if roles and role not in roles:continue
        voice=cast[role].get('voices',{}).get(engine)
        if voice is None:raise ValueError(f'{engine} has no voice configured for {role}. Select supported roles explicitly.')
        chosen.append(segment)
    if not chosen:raise ValueError('No segments match those roles.')
    if sum(len(s['text']) for s in chosen)>max_characters:raise ValueError('Project exceeds the character cap.')
    if ENGINES[engine]['maxSpeakers'] and len({s['role'] for s in chosen})>ENGINES[engine]['maxSpeakers']:raise ValueError('This engine supports at most two roles in one dialogue project.')
    return chosen

def fingerprint(engine,voice,style,text,model_signature):
    return hashlib.sha256(json.dumps([engine,voice,style,text,model_signature],ensure_ascii=False).encode()).hexdigest()
