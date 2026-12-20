'use client';
import { useState } from 'react';
import { useMemberPortal, date } from './portal-context';
import { Megaphone, X } from 'lucide-react';
export default function AnnouncementsPage() {
    const { data, busy, action } = useMemberPortal();
    const [selectedElectionId, setSelectedElectionId] = useState<string | null>(null);
    const selected = data.elections.find(election => election.id === selectedElectionId);
    const now = Date.now();
    const nominationsOpen = !!selected && selected.status === 'Scheduled' && !!selected.nominationsCloseAt && now < new Date(selected.nominationsCloseAt).getTime();
    return <><div className="announcements-list">{data.announcements.map(a => {
        const election = a.category === 'Election' ? data.elections.find(item => a.title === `Nominations open: ${item.title}`) : undefined;
        const content = <><span className="stat-icon green"><Megaphone size={22}/></span><div><span className="eyebrow">{a.category} · {date(a.createdAt)}</span><h2>{a.title}</h2><p>{a.body}</p>{a.category === 'Election' && <span className="announcement-election-link">{election ? 'Respond to nomination →' : 'View election →'}</span>}</div></>;
        return election ? <button type="button" className="panel announcement-full announcement-election announcement-election-button" key={a.id} onClick={() => setSelectedElectionId(election.id)}>{content}</button> : <article className="panel announcement-full" key={a.id}>{content}</article>;
    })}{!data.announcements.length && <section className="panel empty"><Megaphone size={25}/><h2>No announcements yet</h2><p>Updates from the cooperative will appear here.</p></section>}</div>
    {selected && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSelectedElectionId(null); }}><section className="modal election-response-modal" role="dialog" aria-modal="true" aria-labelledby="election-response-title"><button className="modal-close" type="button" aria-label="Close" onClick={() => setSelectedElectionId(null)}><X size={19}/></button><span className="eyebrow">Election nomination</span><h2 id="election-response-title">{selected.title}</h2><p>{selected.nominationsCloseAt ? `Express your interest by ${date(selected.nominationsCloseAt)}.` : 'Respond to this election nomination.'} Voting {date(selected.startsAt)} – {date(selected.endsAt)}.</p>{selected.myIntention ? <div className="election-response-status">Your response: <strong>{selected.myIntention}</strong></div> : nominationsOpen ? <div className="election-response-actions"><button className="button primary" type="button" disabled={busy} onClick={async () => { const saved = await action({ action: 'election-interest', electionId: selected.id }, true); if (saved) setSelectedElectionId(null); }}>I want to contest</button><button className="button secondary" type="button" disabled={busy} onClick={async () => { const saved = await action({ action: 'election-interest', electionId: selected.id, decision: 'Decline' }, true); if (saved) setSelectedElectionId(null); }}>I will not contest</button></div> : <div className="election-response-status">Nominations are closed.</div>}</section></div>}</>;
}
