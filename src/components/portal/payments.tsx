'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useMemberPortal, money, date } from './portal-context';
import { ArrowRight, CheckCircle2, CreditCard, Download, FilterX } from 'lucide-react';
import { ActionButton } from '@/components/action-feedback';
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
export default function PaymentsPage() {
    const { data, busy, startPayment, verifyPayment } = useMemberPortal();
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [types, setTypes] = useState<string[]>([]);
    const feePayment = data.payments.find(p => (!p.purpose || p.purpose === 'Membership fee') && p.status === 'Successful');
    const feePaid = !!feePayment;
    const payments = [...data.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const filtered = useMemo(() => payments.filter(payment => {
        const category = payment.purpose || 'Membership fee';
        const type = category === 'Membership fee' ? 'Application fee' : category;
        const day = payment.createdAt.slice(0, 10);
        return (!types.length || types.includes(type)) && (!fromDate || day >= fromDate) && (!toDate || day <= toDate);
    }), [payments, types, fromDate, toDate]);
    const clear = () => { setFromDate(''); setToDate(''); setTypes([]); };
    const generateStatement = () => {
        const rows = filtered.map(payment => `<tr><td>${escapeHtml(payment.contributionTitle || payment.purpose || 'Application fee')}</td><td>${escapeHtml(payment.reference)}</td><td>${escapeHtml(date(payment.createdAt))}</td><td>${escapeHtml(payment.reconciliationStatus === 'Needs review' ? 'Needs review' : payment.status)}</td><td>${escapeHtml(money(payment.amount))}</td></tr>`).join('');
        const win = window.open('', '_blank');
        if (!win) return;
        win.document.write(`<!doctype html><html><head><title>Payment statement</title><style>body{font:12px Arial,sans-serif;color:#20372e;padding:28px}h1{font-size:20px}p{color:#64756a}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{text-align:left;border:1px solid #dfe6df;padding:9px}th{background:#f2f6f0}.total{font-weight:bold;margin-top:16px}@media print{body{padding:0}}</style></head><body><h1>My payment statement</h1><p>Generated ${escapeHtml(date(new Date().toISOString()))} · ${filtered.length} payments</p><p>Date range: ${escapeHtml(fromDate || 'Any')} – ${escapeHtml(toDate || 'Any')}</p><table><thead><tr><th>Payment</th><th>Reference</th><th>Date</th><th>Status</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table><p class="total">Total: ${escapeHtml(money(filtered.reduce((sum, payment) => sum + payment.amount, 0)))}</p><script>window.onload=()=>window.print()</script></body></html>`);
        win.document.close();
    };
    return <div className="member-payments-page">
        <section className={'panel member-fee-card' + (feePaid ? ' is-paid' : '')}>
            <span className="member-fee-icon">{feePaid ? <CheckCircle2 size={24}/> : <CreditCard size={24}/>}</span>
            <div className="member-fee-copy"><h2>{feePaid ? 'Application fee paid' : 'Your profile is approved'}</h2><p>{feePaid ? 'Your application payment is complete. You can access your dashboard.' : 'Complete your application fee payment to access your dashboard.'}</p><strong>{money(feePayment?.amount ?? data.membershipFee)}<span> · Application fee</span></strong></div>
            {feePaid ? <Link className="button secondary" href="/portal">Go to dashboard <ArrowRight size={16}/></Link> : data.paymentsEnabled ? <ActionButton className="button primary" disabled={busy} onAction={startPayment}>Pay application fee <ArrowRight size={16}/></ActionButton> : <span className="badge">Collection unavailable</span>}
        </section>
        {!data.paymentsEnabled && !feePaid && <div className="member-payment-notice" role="status">Online payments are currently unavailable. Contact the cooperative to complete your application fee payment.</div>}
        <section className="panel member-payment-history"><header className="panel-heading"><div><h2>Payment history</h2><p>Application fees, savings, contributions and loan repayments.</p></div><span className="badge">{payments.length} payments</span></header>
            <div className="member-payment-filters"><div className="member-payment-date-range"><label>From<input aria-label="Payments from date" type="date" value={fromDate} onChange={event => setFromDate(event.target.value)}/></label><label>To<input aria-label="Payments through date" type="date" value={toDate} onChange={event => setToDate(event.target.value)}/></label></div><fieldset><legend>Payment types</legend>{['Savings', 'Loan repayment', 'Application fee', 'Contribution'].map(type => <label key={type}><input type="checkbox" checked={types.includes(type)} onChange={event => setTypes(current => event.target.checked ? [...current, type] : current.filter(item => item !== type))}/>{type}</label>)}</fieldset><button className="button secondary member-payment-statement" type="button" onClick={generateStatement}><Download size={14}/>Generate PDF statement</button>{(fromDate || toDate || types.length > 0) && <button type="button" className="member-payment-clear" onClick={clear}><FilterX size={14}/>Clear filters</button>}</div>
            {filtered.map(p => <div className="record" key={p.id}><div className="member-payment-identity"><strong>{p.contributionTitle || p.purpose || 'Application fee'}</strong>{p.contributionPeriod && <p>{p.contributionPeriod === 'once' ? 'One-time contribution' : 'Period: ' + p.contributionPeriod}</p>}<small className="member-payment-reference">{p.reference}</small><small>{date(p.createdAt)}</small>{p.reconciliationNote && <p role="status" className="member-payment-review">{p.reconciliationNote}</p>}</div><div className="member-payment-result"><strong>{money(p.amount)}</strong><span className={'payment-state ' + (p.reconciliationStatus === 'Needs review' ? 'review' : p.status.toLowerCase())}><i/>{p.reconciliationStatus === 'Needs review' ? 'Needs review' : p.status}</span>{(p.status !== 'Successful' || p.status === 'Successful' && (p.purpose === 'Savings' || p.purpose === 'Contribution') && !p.reconciliationStatus) && <ActionButton className="button secondary" disabled={busy} onAction={() => verifyPayment(p.reference)}>Verify payment</ActionButton>}</div></div>)}
            {!filtered.length && <div className="empty"><CreditCard size={25}/><h3>{payments.length ? 'No matching payments' : 'No payments yet'}</h3><p>{payments.length ? 'Try another date range or payment type.' : 'Your payment history will appear here after you start a payment.'}</p></div>}
        </section>
    </div>;
}
