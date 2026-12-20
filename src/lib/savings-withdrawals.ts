import { randomUUID } from 'node:crypto';
import { amountInKobo } from './rules.ts';
import { audit, type Member, type State } from './store.ts';
import { currentOffice, referenceInUse } from './loans.ts';

export function savingsBalance(state: State, memberId: string) {
    return state.transactions.filter(t => t.memberId === memberId && (t.type === 'Savings' || t.type === 'Savings withdrawal')).reduce((sum, t) => sum + t.amount, 0);
}
export function availableSavings(state: State, memberId: string) {
    const reserved = (state.savingsWithdrawals || []).filter(w => w.memberId === memberId && ['Pending', 'Approved'].includes(w.status)).reduce((sum, w) => sum + w.amount, 0);
    return savingsBalance(state, memberId) - reserved;
}
export function requestSavingsWithdrawal(state: State, member: Member, value: unknown, reason: unknown, now = new Date()) {
    if (member.role !== 'member' || member.status !== 'Active') throw new Error('Active membership required.');
    const amount = amountInKobo(value);
    if (amount > availableSavings(state, member.id)) throw new Error('Amount exceeds available savings.');
    const note = String(reason || '').trim();
    if (!note || note.length > 2000) throw new Error('Enter a reason (maximum 2,000 characters).');
    const request = { id: randomUUID(), memberId: member.id, amount, reason: note, status: 'Pending' as const, createdAt: now.toISOString() };
    (state.savingsWithdrawals ??= []).push(request);
    audit(state, member.id, `Savings withdrawal requested: ${amount} kobo`, { type: 'member', id: member.id });
    return request;
}
export function reviewSavingsWithdrawal(state: State, actor: Member, id: string, decision: string, note: string, now = new Date()) {
    if (decision !== 'Approved' && decision !== 'Rejected') throw new Error('Choose a valid decision.');
    const request = state.savingsWithdrawals?.find(w => w.id === id && w.status === 'Pending');
    if (!request) throw new Error('Pending savings withdrawal not found.');
    if (!note.trim() || note.length > 2000) throw new Error('Enter a review note.');
    if (decision === 'Approved' && savingsBalance(state, request.memberId) < request.amount) throw new Error('Savings balance is insufficient.');
    request.status = decision; request.reviewNote = note.trim(); request.reviewedAt = now.toISOString(); request.reviewedBy = actor.id;
    audit(state, actor.id, `Savings withdrawal ${decision.toLowerCase()}: ${request.amount} kobo for ${request.memberId}; ${note}`);
}
export function recordSavingsWithdrawalPayout(state: State, actor: Member, id: string, reference: string, paidAtValue: string, now = new Date()) {
    if (!['Treasurer', 'Financial Secretary'].includes(currentOffice(actor))) throw new Error('A Signatory-B official must record savings payouts.');
    const request = state.savingsWithdrawals?.find(w => w.id === id && w.status === 'Approved');
    if (!request) throw new Error('Approved savings withdrawal not found.');
    const paidAt = new Date(paidAtValue);
    if (!Number.isFinite(paidAt.getTime()) || paidAt > now) throw new Error('Enter a valid bank payout date that has passed.');
    const trimmedReference = reference.trim();
    if (!trimmedReference || trimmedReference.length > 100 || referenceInUse(state, trimmedReference)) throw new Error('Enter a unique bank reference.');
    if (savingsBalance(state, request.memberId) < request.amount) throw new Error('Savings balance is insufficient.');
    state.transactions.push({ id: randomUUID(), memberId: request.memberId, date: paidAt.toISOString(), description: 'Savings withdrawal', type: 'Savings withdrawal', amount: -request.amount, reference: trimmedReference, status: 'Completed' });
    request.status = 'Paid'; request.reference = trimmedReference; request.paidAt = paidAt.toISOString(); request.paidBy = actor.id;
    audit(state, actor.id, `Savings withdrawal paid: ${request.amount} kobo for ${request.memberId}; reference ${trimmedReference}`);
}
