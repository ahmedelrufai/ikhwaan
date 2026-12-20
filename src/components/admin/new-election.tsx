'use client';
import { useAdminWorkspace } from './admin-context';
import Link from 'next/link';
import { useRouter } from 'nextjs-toploader/app';
import { ActionForm } from '@/components/action-feedback';
export default function NewElectionPage() {
    const { data, saveButton, submit } = useAdminWorkspace();
    const router = useRouter();
    return <><Link className="member-back" href="/admin/elections">← Back to elections</Link><section className="panel admin-form-panel"><h2>Open election</h2><p className="admin-helper">Members will see a nomination notice. Interested members submit their intentions, which an administrator reviews before voting begins.</p><ActionForm className="admin-form" onSubmit={async event => { await submit('election')(event); router.push('/admin/elections'); }}><label className="full-width">Cooperative position<select name="title" required defaultValue=""><option value="" disabled>Select position</option>{data.cooperativePositions.map(position => <option key={position} value={position}>{position}</option>)}</select></label><label>Nominations close<input name="nominationsCloseAt" type="datetime-local" required/></label><label>Voting starts<input name="startsAt" type="datetime-local" required/></label><label>Voting ends<input name="endsAt" type="datetime-local" required/></label>{saveButton}</ActionForm></section></>;
}
