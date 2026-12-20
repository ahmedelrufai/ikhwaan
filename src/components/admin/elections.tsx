'use client';
import { useEffect, useState } from 'react';
import { useAdminWorkspace, date, Empty } from './admin-context';
import Link from 'next/link';
import { ActionButton, ActionForm } from '@/components/action-feedback';
export default function ElectionsPage() {
    const { data, busy, mutate, submit, saveButton } = useAdminWorkspace();
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 15000); return () => window.clearInterval(timer); }, []);
    return <><><div className="admin-page-actions"><Link className="button primary" href="/admin/elections/new">Open election</Link></div><section className="panel">{data.elections.map(e => {
        const startsAt = new Date(e.startsAt).getTime(), endsAt = new Date(e.endsAt).getTime();
        const status = e.status !== 'Scheduled' ? e.status : e.nominationsCloseAt && now < new Date(e.nominationsCloseAt).getTime() ? 'Nominations open' : now < startsAt ? 'Awaiting vote' : now < endsAt ? e.candidates.length >= 2 ? 'Voting open' : 'Insufficient contestants' : 'Awaiting publication';
        const emails = data.electionEmailStatus.filter(item => item.electionId === e.id);
        return <article className="record admin-record" key={e.id}><div><strong>{e.title}</strong><small>{e.nominationsCloseAt && `Nominations close ${date(e.nominationsCloseAt)} · `}Voting {date(e.startsAt)} – {date(e.endsAt)}</small><p>Approved contestants: {e.candidates.map(c => c.name).join(' · ') || 'None yet'}</p><span className="badge">{status}</span><small>Email notices: {emails.filter(item => item.status === 'Sent').length} sent · {emails.filter(item => item.status === 'Pending' || item.status === 'Sending').length} queued · {emails.filter(item => item.failed).length} retrying</small><small>{e.turnout} votes{e.status === 'Published' ? ' · results published' : ''}</small>{e.intentions?.map(i => <div key={i.memberId}><p>{i.name} · {i.status}</p>{i.status === 'Pending' && e.status === 'Scheduled' && now < startsAt && <ActionForm className="admin-inline-form" onSubmit={submit('election-intention-review')}><input type="hidden" name="id" value={e.id}/><input type="hidden" name="memberId" value={i.memberId}/><label>Decision<select name="decision"><option>Approved</option><option>Rejected</option></select></label><label>Review note<input name="note" required maxLength={2000}/></label>{saveButton}</ActionForm>}</div>)}{e.results.map(r => <p key={r.id}>{r.name}: {r.votes}</p>)}</div>{e.status === 'Scheduled' && <div className="admin-actions"><ActionButton className="button secondary" disabled={busy || now < endsAt} onAction={() => mutate({ action: 'election-publish', id: e.id })} confirm="Publish the final results for this ballot?">Publish results</ActionButton><ActionButton className="button danger" disabled={busy} onAction={() => mutate({ action: 'election-cancel', id: e.id })} confirm="Cancel this ballot?">Cancel ballot</ActionButton></div>}</article>;
    })}{!data.elections.length && <Empty/>}</section></></>;
}
