'use client';
import { useEffect, useState } from 'react';
import { useAdminWorkspace, date, Empty } from './admin-context';
import Link from 'next/link';
import { ActionButton } from '@/components/action-feedback';
export default function ElectionsPage() {
    const { data, busy, mutate } = useAdminWorkspace();
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 15000); return () => window.clearInterval(timer); }, []);
    return <><><div className="admin-page-actions"><Link className="button primary" href="/admin/elections/new">Schedule ballot</Link></div><section className="panel">{data.elections.map(e => {
        const startsAt = new Date(e.startsAt).getTime(), endsAt = new Date(e.endsAt).getTime();
        const status = e.status !== 'Scheduled' ? e.status : now < startsAt ? 'Upcoming' : now < endsAt ? 'Voting open' : 'Awaiting publication';
        return <article className="record admin-record" key={e.id}><div><strong>{e.title}</strong><small>{date(e.startsAt)} – {date(e.endsAt)}</small><p>{e.candidates.map(c => c.name).join(' · ')}</p><span className="badge">{status}</span><small>{e.turnout} votes{e.status === 'Published' ? ' · results published' : ''}</small>{e.results.map(r => <p key={r.id}>{r.name}: {r.votes}</p>)}</div>{e.status === 'Scheduled' && <div className="admin-actions"><ActionButton className="button secondary" disabled={busy || now < endsAt} onAction={() => mutate({ action: 'election-publish', id: e.id })} confirm="Publish the final results for this ballot?">Publish results</ActionButton><ActionButton className="button danger" disabled={busy} onAction={() => mutate({ action: 'election-cancel', id: e.id })} confirm="Cancel this ballot?">Cancel ballot</ActionButton></div>}</article>;
    })}{!data.elections.length && <Empty/>}</section></></>;
}
