import{readFile,mkdir,writeFile}from'node:fs/promises';
import{resolve,join}from'node:path';
import{spawn}from'node:child_process';
const args=process.argv.slice(2),value=(name,fallback)=>{const i=args.indexOf(name);return i<0?fallback:args[i+1];};
const run=(exe,argv,capture=false)=>new Promise((resolve,reject)=>{const p=spawn(exe,argv,{cwd:process.cwd(),stdio:capture?['ignore','pipe','inherit']:'inherit',env:{...process.env,UV_CACHE_DIR:'/tmp/uv-cache'}});let output='';if(capture)p.stdout.on('data',b=>output+=b);p.on('error',reject);p.on('close',code=>code===0?resolve(output):reject(new Error(`Voice worker exited ${code}. No fallback engine was used.`)));});
const statuses=JSON.parse(await run('python',['voice/doctor.py'],true));
if(args.includes('--status')){console.log(JSON.stringify(statuses,null,2));process.exit(0);}
const engine=value('--engine','kokoro'),project=value('--project','voice/projects/cell-city.json'),out=resolve(value('--out','.local/voice-output'));
if(!['all',...statuses.map(e=>e.id)].includes(engine))throw new Error('Choose a registered engine.');
const results=[];for(const item of statuses.filter(e=>engine==='all'||e.id===engine)){
 if(!item.ready){results.push({engine:item.id,state:'blocked',reasons:item.reasons});if(engine!=='all')throw new Error(item.name+': '+item.reasons.join(' '));continue;}
 const output=engine==='all'?join(out,item.id):out;const argv=['voice/render.py','--engine',item.id,'--project',project,'--out',output,'--max-characters',value('--max-characters','20000')];const roles=value('--roles');if(roles)argv.push('--roles',roles);
 await run(item.python,argv);results.push({engine:item.id,state:'rendered',manifest:join(output,'manifest.json')});
}
await mkdir(out,{recursive:true});await writeFile(join(out,'engine-results.json'),JSON.stringify({complete:results.every(r=>r.state==='rendered'),results},null,2));console.log(JSON.stringify(results,null,2));if(args.includes('--require-all')&&results.some(r=>r.state!=='rendered'))process.exitCode=2;
