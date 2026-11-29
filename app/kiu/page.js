import { notFound, permanentRedirect } from 'next/navigation';
import KiuBrowser from '../components/university/KiuBrowser';
import { findKiuProgramme } from '@/lib/kiu-main';

export const metadata = {
  title: 'KIU Main Campus Programmes & Notes',
  description: 'Find manually uploaded KIU Main Campus notes by programme, year, semester, course and resource type.',
  alternates: { canonical: '/kiu' },
};

export default async function KiuPage({ searchParams }) {
  const params = await searchParams;
  const id = typeof params.programme === 'string' ? params.programme : '';
  if (id && !findKiuProgramme(id)) notFound();
  if (id) permanentRedirect(`/kiu/programmes/${id}`);
  return <KiuBrowser key={id} initialProgrammeId={id} />;
}
