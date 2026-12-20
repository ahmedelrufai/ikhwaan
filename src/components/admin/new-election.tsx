'use client';
import { useAdminWorkspace } from './admin-context';
import Link from 'next/link';
import { useRouter } from 'nextjs-toploader/app';
import { ActionForm } from '@/components/action-feedback';
export default function NewElectionPage() {
    const { data, saveButton, submit } = useAdminWorkspace();
    const router = useRouter();
    return <><Link className="member-back" href="/admin/elections">← Back to elections</Link><section className="panel admin-form-panel"><h2>Open election</h2><p className="admin-helper">Members will see a nomination notice. Interested members submit their intentions, which an administrator reviews before voting begins.</p><ActionForm className="admin-form" onSubmit={async event => { await submit('election')(event); router.push('/admin/elections'); }}><fieldset className="full-width election-position-fieldset"><legend>Cooperative positions</legend><div className="election-position-options">{data.cooperativePositions.map(position => <label className="election-position-option" key={position}><input type="checkbox" name="titles" value={position}/><span>{position}</span></label>)}</div><small className="admin-helper">Select one or more positions.</small></fieldset><label>Nominations close<input name="nominationsCloseAt" type="datetime-local" required/></label><label>Voting starts<input name="startsAt" type="datetime-local" required/></label><label>Voting ends<input name="endsAt" type="datetime-local" required/></label>{saveButton}</ActionForm></section></>;
}
