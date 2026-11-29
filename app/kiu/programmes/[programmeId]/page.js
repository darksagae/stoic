import { notFound } from 'next/navigation';
import KiuBrowser from '../../../components/university/KiuBrowser';
import { findKiuProgramme } from '@/lib/kiu-main';
export async function generateMetadata({ params }) {
  const { programmeId } = await params; const programme = findKiuProgramme(programmeId); if (!programme) notFound();
  return { title: `${programme.name} | KIU Main Campus`, alternates: { canonical: `/kiu/programmes/${programmeId}` } };
}
export default async function ProgrammePage({ params }) {
  const { programmeId } = await params; if (!findKiuProgramme(programmeId)) notFound();
  return <KiuBrowser initialProgrammeId={programmeId} key={programmeId} />;
}
