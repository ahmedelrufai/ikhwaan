'use client';
import { useEffect, useState } from 'react';
import { useMemberPortal, date } from './portal-context';
import { ActionForm } from '@/components/action-feedback';
export default function ElectionsPage() {
    const { data, member, busy, action } = useMemberPortal();
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 15000); return () => window.clearInterval(timer); }, []);
    return <><>{data.elections.map(e => {
        const startsAt = new Date(e.startsAt).getTime(), endsAt = new Date(e.endsAt).getTime();
        const open = e.status === 'Scheduled' && now >= startsAt && now < endsAt && (!e.nominationsCloseAt || e.candidates.length >= 2);
        const nominationsOpen = e.status === 'Scheduled' && !!e.nominationsCloseAt && now < new Date(e.nominationsCloseAt).getTime();
        const label = e.status === 'Cancelled' ? 'Cancelled' : e.status === 'Published' ? 'Results published' : e.hasVoted ? 'Vote recorded' : open ? 'Voting open' : nominationsOpen ? 'Nominations open' : now < startsAt ? 'Waiting for voting period' : e.candidates.length < 2 ? 'Insufficient contestants' : 'Awaiting results';
        return <section className="panel admin-form-panel" key={e.id}><h2>{e.title}</h2><p className="admin-helper">{e.nominationsCloseAt && `Express interest by ${date(e.nominationsCloseAt)} · `}Voting {date(e.startsAt)} – {date(e.endsAt)}</p><span className="badge">{label}</span>{e.myIntention && <p>Your intention: {e.myIntention}</p>}{nominationsOpen && !e.myIntention && <ActionForm onSubmit={async event => { event.preventDefault(); await action({ action: 'election-interest', electionId: e.id }, true); }}><button className="button primary" disabled={busy}>I want to contest</button><button type="button" className="button secondary" disabled={busy} onClick={() => void action({ action: 'election-interest', electionId: e.id, decision: 'Decline' })}>I will not contest</button></ActionForm>}{!nominationsOpen && e.status === 'Scheduled' && <p>Approved contestants: {e.candidates.map(c => c.name).join(' · ') || 'None yet'}</p>}{e.results.map(r => <div className="record" key={r.id}><strong>{r.name}</strong><span>{r.votes} votes</span></div>)}{open && !e.hasVoted && member.status === 'Active' && <ActionForm confirm="Submit your vote? It cannot be changed." onSubmit={async event => { event.preventDefault(); const candidateId = new FormData(event.currentTarget).get('candidateId'); await action({ action: 'vote', electionId: e.id, candidateId }, true); }}>{e.candidates.map(c => <label className="ballot-choice" key={c.id}><input type="radio" name="candidateId" value={c.id} required/>{c.name}</label>)}<button className="button primary" disabled={busy}>Submit vote</button></ActionForm>}</section>;
    })}{!data.elections.length && <section className="panel empty">No elections scheduled.</section>}</></>;
}
