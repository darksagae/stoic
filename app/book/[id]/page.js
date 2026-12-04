import { notFound } from 'next/navigation';
import { bookIds, findBook, narratedChapters } from '@/lib/book-catalogue';
import BookOverview from '@/app/components/library/BookOverview';
export function generateStaticParams() {return bookIds().map(id=>({id}));}
export async function generateMetadata({params}) {const b=findBook((await params).id);return {title:b?`${b.title} · Chapters & listening`:'Book not found'};}
export default async function BookPage({params}) {const b=findBook((await params).id);if(!b) notFound();return <BookOverview book={b} chapters={await narratedChapters(b)}/>;}
