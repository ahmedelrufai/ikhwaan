'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAdminWorkspace } from './admin-context';
export default function NewDividendPage() {
    const { submit, saveButton } = useAdminWorkspace();
    const router = useRouter();
    return <><Link className="member-back" href="/admin/dividends">← Back to dividends</Link><section className="panel admin-form-panel"><h2>Create dividend period</h2><p className="admin-helper">Enter the committee-approved distributable amount and explain the allocation basis. Add each member’s share on the next screen before approval.</p><form className="admin-form" onSubmit={async event => { await submit('dividend-period-create')(event); router.push('/admin/dividends'); }}><label>Period<input name="name" required maxLength={80} placeholder="FY2026"/></label><label>Distributable amount (NGN)<input name="distributableAmount" type="number" min="0.01" step="0.01" required/></label><label>Allocation basis and eligibility cutoff<textarea name="allocationBasis" required maxLength={2000} rows={4}/></label>{saveButton}</form></section></>;
}
