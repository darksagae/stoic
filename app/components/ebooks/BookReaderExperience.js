'use client';
import { useEffect,useState } from 'react';
import EbookReader from './EbookReader';
import { readProgress } from '@/lib/reading-progress';
export default function BookReaderExperience({book}) {
 const [start,setStart]=useState(null);
 useEffect(()=>{const q=new URLSearchParams(window.location.search);const saved=readProgress(book.progressId);const requested=Number(q.get('page'));const page=Number.isInteger(requested)&&requested>0&&requested<=book.pageCount?requested:saved?.page||1;setStart({page,cueId:q.get('cue')||saved?.cueId||null,seconds:q.has('time')?Math.max(0,Math.min(36000,Number(q.get('time'))||0)):saved?.seconds||0,listen:q.get('listen')==='1'});},[book.progressId,book.pageCount]);
 if(!start)return <p role="status">Opening your saved reading position…</p>;
 return <EbookReader key={`${book.id}-${start.page}-${start.cueId}`} book={book} initialPage={start.page} initialNarration={start.listen?start:null}/>;
}
