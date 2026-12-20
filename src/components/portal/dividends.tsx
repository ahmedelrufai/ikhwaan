'use client';
import { useMemberPortal, money, date } from './portal-context';
export default function DividendsPage() {
    const { data, dividendTotal } = useMemberPortal();
    const paidTotal = data.dividends.reduce((sum, d) => sum + (d.payouts || []).reduce((paid, row) => paid + row.amount, 0), 0);
    return <section className="panel"><div className="panel-heading"><h2>Your dividends</h2></div><p>Allocated: {money(dividendTotal)} · Paid: {money(paidTotal)} · Outstanding: {money(dividendTotal - paidTotal)}</p>{data.dividends.map(d => { const entitlement = d.amount + (d.adjustments || []).reduce((sum, row) => sum + row.amount, 0); const paid = (d.payouts || []).reduce((sum, row) => sum + row.amount, 0); return <div className="record" key={d.id}><div><strong>{d.period}</strong><small>Approved {date(d.createdAt)} · Paid {money(paid)} · Outstanding {money(entitlement - paid)}</small>{d.adjustments?.map(row => <small key={row.id}>Adjustment {money(row.amount)}: {row.reason}</small>)}{d.payouts?.map(row => <small key={row.id}>Paid {money(row.amount)} on {date(row.paidAt)} · {row.reference}</small>)}</div><strong>{money(entitlement)}</strong></div>; })}{!data.dividends.length && <div className="empty">No dividends declared yet.</div>}</section>;
}
