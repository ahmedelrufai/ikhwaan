'use client';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useAdminWorkspace, money, Empty } from './admin-context';

export default function DividendsPage() {
    const { data, memberName, mutate, busy } = useAdminWorkspace();
    const [error, setError] = useState('');
    async function run(payload: Record<string, unknown>, form?: HTMLFormElement) {
        setError('');
        try { await mutate(payload, form); }
        catch (e) { setError(e instanceof Error ? e.message : 'Unable to save.'); }
    }
    function formAction(action: string, extra: Record<string, unknown>) {
        return (event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const form = event.currentTarget;
            void run({ action, ...extra, ...Object.fromEntries(new FormData(form)) }, form);
        };
    }
    return <>
        <div className="admin-page-actions"><Link className="button primary" href="/admin/dividends/new">Create dividend period</Link></div>
        {error && <p className="error" role="alert">{error}</p>}
        {[...data.dividendPeriods].reverse().map(period => {
            const total = period.allocations.reduce((sum, row) => sum + row.amount, 0);
            return <section className="panel" key={period.id}>
                <div className="panel-heading"><h2>{period.name} · {period.status}</h2><strong>{money(total)} / {money(period.distributableAmount)}</strong></div>
                <p>{period.allocationBasis}</p>
                {period.status === 'Draft' && <>
                    <form className="admin-form" onSubmit={formAction('dividend-period-allocation', { periodId: period.id })}>
                        <label>Member<select name="memberId" required defaultValue=""><option value="" disabled>Select member</option>{data.members.filter(m => m.status === 'Active').map(m => <option key={m.id} value={m.id}>{m.name} · {m.number}</option>)}</select></label>
                        <label>Allocation (NGN)<input name="amount" type="number" min="0.01" step="0.01" required/></label>
                        <button className="button secondary" disabled={busy}>Add or update allocation</button>
                    </form>
                    {period.allocations.map(row => <div className="record" key={row.memberId}><strong>{memberName(row.memberId)}</strong><strong>{money(row.amount)}</strong></div>)}
                    <button className="button primary" disabled={busy || total !== period.distributableAmount} onClick={() => { if (window.confirm(`Approve ${period.name} allocations for ${period.allocations.length} members?`)) void run({ action: 'dividend-period-approve', periodId: period.id }); }}>Approve and publish allocations</button>
                </>}
            </section>;
        })}
        <section className="panel"><div className="panel-heading"><h2>Approved allocations and payouts</h2></div>
            {data.dividends.map(d => {
                const entitlement = d.amount + (d.adjustments || []).reduce((sum, row) => sum + row.amount, 0);
                const paid = (d.payouts || []).reduce((sum, row) => sum + row.amount, 0);
                return <div key={d.id}>
                    <div className="record"><div><strong>{memberName(d.memberId)}</strong><small>{d.period} · Paid {money(paid)} · Outstanding {money(entitlement - paid)}</small>{d.adjustments?.map(row => <small key={row.id}>Adjustment {money(row.amount)}: {row.reason}</small>)}{d.payouts?.map(row => <small key={row.id}>Payout {money(row.amount)} · {row.reference}</small>)}</div><strong>{money(entitlement)}</strong></div>
                    <form className="admin-form" onSubmit={formAction('dividend-payout', { dividendId: d.id })}>
                        <label>Payout amount (NGN)<input name="amount" type="number" min="0.01" max={(entitlement - paid) / 100} step="0.01" required/></label>
                        <label>Bank reference<input name="reference" required maxLength={100}/></label>
                        <label>Bank payout date<input name="paidAt" type="date" required/></label>
                        <button className="button secondary" disabled={busy || paid >= entitlement}>Record bank payout</button>
                    </form>
                    <form className="admin-form" onSubmit={formAction('dividend-adjustment', { dividendId: d.id })}>
                        <label>Correction<select name="direction"><option>Increase</option><option>Decrease</option></select></label>
                        <label>Amount (NGN)<input name="amount" type="number" min="0.01" step="0.01" required/></label>
                        <label>Reason<input name="reason" required maxLength={2000}/></label>
                        <button className="button secondary" disabled={busy}>Record adjustment</button>
                    </form>
                </div>;
            })}
            {!data.dividends.length && <Empty>No allocations approved yet.</Empty>}
        </section>
    </>;
}
