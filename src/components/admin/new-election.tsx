'use client';
import { useAdminWorkspace } from './admin-context';
import Link from 'next/link';
import { useRouter } from 'nextjs-toploader/app';
import { ActionForm } from '@/components/action-feedback';
export default function NewElectionPage() {
    const { data, saveButton, submit } = useAdminWorkspace();
    const router = useRouter();
    return <><Link className="member-back" href="/admin/elections">← Back to elections</Link><section className="panel admin-form-panel"><h2>Schedule ballot</h2><p className="admin-helper">Active members get one vote per ballot. Results publish after closing. Ties remain tied.</p><ActionForm className="admin-form" onSubmit={async event => { await submit('election')(event); router.push('/admin/elections'); }}><label className="full-width">Cooperative position<select name="title" required defaultValue=""><option value="" disabled>Select position</option>{data.cooperativePositions.map(position => <option key={position} value={position}>{position}</option>)}</select></label><label>Starts<input name="startsAt" type="datetime-local" required/></label><label>Ends<input name="endsAt" type="datetime-local" required/></label><fieldset className="candidate-picker full-width"><legend>Candidates</legend><p>Select two or more active members.</p><div>{data.members.filter(member => member.role === 'member' && member.status === 'Active').map(member => <label className="candidate-option" key={member.id}><input type="checkbox" name="candidateIds" value={member.id}/><span><strong>{member.name}</strong><small>{member.number}</small></span></label>)}</div></fieldset>{saveButton}</ActionForm></section></>;
}
