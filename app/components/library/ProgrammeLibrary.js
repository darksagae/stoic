'use client';
import { useState } from 'react';
import Link from 'next/link';
import LibraryExplorer from './LibraryExplorer';
export default function ProgrammeLibrary({ programme }) {
  const [notice, setNotice] = useState('');
  function remember() { try { localStorage.setItem('stoic-kiu-main-selection-v1', JSON.stringify({ programmeId: programme.id })); setNotice('Your programme is remembered on this device.'); } catch { setNotice('Your browser could not save this programme.'); } }
  return <>
    <div className="lib-nav"><button className="lib-button light" onClick={remember}>Remember my programme</button><Link className="lib-button light" href={`/library/request?context=kiu&programmeId=${programme.id}`}>Request course or research material</Link><Link className="lib-button light" href="/library">Search all course codes</Link></div>
    {notice && <p role="status" className="lib-notice">{notice}</p>}
    <p className="lib-notice">Filter uploaded notes by year, semester, course and resource type. Notes are added manually.</p>
    <LibraryExplorer programmeId={programme.id} specializationOptions={programme.specializations} heading="Find your notes" />
  </>;
}
