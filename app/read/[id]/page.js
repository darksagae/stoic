import Link from 'next/link';
import { notFound } from 'next/navigation';
import BookReaderExperience from '@/app/components/ebooks/BookReaderExperience';
import { bookIds, findBook } from '@/lib/book-catalogue';
import './reader-route.css';

export function generateStaticParams() {return bookIds().map(id=>({id}));}
export async function generateMetadata({params}) {const book=findBook((await params).id);return {title:book?`${book.title} · Interactive reader`:'Book not found'};}
export default async function ReaderPage({params}) {
  const book=findBook((await params).id);if(!book) notFound();
  return <main className="stoic-book-route"><nav><Link href={`/book/${book.progressId}`}>Back to chapters</Link><Link href="/">Home</Link></nav><h1>{book.title}</h1><p>Turn the pages, or choose <strong>Listen & follow</strong> for narrated explanations and automatic page turns.</p><BookReaderExperience book={book}/></main>;
}
