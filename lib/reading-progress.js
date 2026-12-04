export const PROGRESS_PREFIX = 'stoic-listening-v1:';
export function readProgress(id, storage) {
  try {
    storage ||= globalThis.localStorage;
    const value = JSON.parse(storage?.getItem(PROGRESS_PREFIX + id) || 'null');
    if (!value || value.version !== 1) return null;
    return { version: 1, page: Number.isInteger(value.page) && value.page > 0 && value.page <= 300 ? value.page : 1, cueId: typeof value.cueId === 'string' ? value.cueId.slice(0,120) : null, seconds: Number.isFinite(value.seconds) ? Math.max(0,Math.min(36000,value.seconds)) : 0, completed: Array.isArray(value.completed) ? [...new Set(value.completed.filter(x=>typeof x==='string').map(x=>x.slice(0,120)))].slice(0,1000) : [], updatedAt: value.updatedAt || 0 };
  } catch { return null; }
}
export function writeProgress(id, patch, storage) {
  try {
    storage ||= globalThis.localStorage;
    if (!storage) return null;
    const previous = readProgress(id, storage) || { version:1, page:1, cueId:null, seconds:0, completed:[] };
    const value = { ...previous, ...patch, version:1, updatedAt:Date.now() };
    storage?.setItem(PROGRESS_PREFIX+id, JSON.stringify(value));
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('stoic-listening-progress'));
    return value;
  } catch { return null; }
}
export function recordCue(id, cue, seconds, complete = false, storage) {
  const old = readProgress(id,storage);
  return writeProgress(id,{ page:cue.page, cueId:cue.id, seconds:Math.max(0,Number(seconds)||0), completed:[...new Set([...(old?.completed || []),...(complete?[cue.id]:[])])] },storage);
}
export function resumeCue(cues, progress) {
  if (!cues.length) return null;
  if (!progress) return { ...cues[0], seconds:0 };
  const i = cues.findIndex(c=>c.id===progress.cueId);
  if (i >= 0 && !progress.completed.includes(cues[i].id)) return { ...cues[i], seconds:Math.min(progress.seconds, Math.max(0,(cues[i].duration||36000)-.25)) };
  if (i >= 0) return { ...(cues.slice(i+1).find(c=>!progress.completed.includes(c.id)) || cues.find(c=>!progress.completed.includes(c.id)) || cues[0]), seconds:0 };
  return { ...(cues.find(c=>c.page===progress.page) || cues[0]), seconds:0 };
}
