import GUIDES from './guide-readers.json';
import BOOKS from './home-books.json';
import CATALOGUE from './library/published-catalogue.json';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
export function bookIds() {return [...Object.keys(GUIDES),'biology-original'];}
export function findBook(id) {
  if (GUIDES[id]) return {...GUIDES[id],...BOOKS.find(b=>b.id===id),...GUIDES[id],progressId:id};
  if (id==='biology-original') {
    const original=CATALOGUE.ebooks[0];
    return {...original.published,id:original.id,progressId:id,title:CATALOGUE.resources[0].title,author:CATALOGUE.resources[0].author,description:CATALOGUE.resources[0].description,subject:'Biology',art:4,classSlug:'senior-1',classLabel:'Senior 1',sourceFileUrl:'/ebooks/senior-one-biology.pdf',readAlongBase:'/ebooks/biology-read-along/',settings:{...original.published.settings,trackViews:false}};
  }
  return null;
}
export async function narratedChapters(book) {
  const manifest=JSON.parse(await readFile(join(process.cwd(),'public',book.readAlongBase,'manifest.json'),'utf8'));
  return [...new Set(manifest.cues.map(c=>c.page))].map(page=>{
    const cues=manifest.cues.filter(c=>c.page===page);
    return {page,title:cues[0].title,duration:Math.round(cues.reduce((s,c)=>s+(c.duration||0),0)),cues:cues.map(c=>({id:c.id,page:c.page,duration:c.duration||0}))};
  });
}
