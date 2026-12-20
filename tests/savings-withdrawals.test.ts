import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableSavings, requestSavingsWithdrawal, reviewSavingsWithdrawal, recordSavingsWithdrawalPayout, savingsBalance } from '../src/lib/savings-withdrawals.ts';
import type { Member, State } from '../src/lib/store.ts';
const now = new Date('2026-12-20T12:00:00Z');
function fixture() {
    const member = { id: 'member', role: 'member', status: 'Active', number: '100', name: 'Member' } as Member;
    const admin = { ...member, id: 'admin', role: 'admin', office: 'Treasurer' } as Member;
    const state: State = { members: [member, admin], transactions: [{ id: 'deposit', memberId: member.id, type: 'Savings', amount: 10000, description: 'Deposit', date: now.toISOString(), status: 'Completed', reference: 'deposit-1' }], withdrawals: [], loans: [], audit: [], announcements: [] };
    return { state, member, admin };
}
test('partial and full savings requests reserve only available savings', () => {
    const { state, member } = fixture();
    requestSavingsWithdrawal(state, member, '40', 'Expenses', now);
    assert.equal(availableSavings(state, member.id), 6000);
    requestSavingsWithdrawal(state, member, '60', 'Remaining balance', now);
    assert.equal(availableSavings(state, member.id), 0);
    assert.throws(() => requestSavingsWithdrawal(state, member, '0.01', 'Extra', now), /exceeds/);
    assert.equal(savingsBalance(state, member.id), 10000);
});
test('review and one bank payout reduce savings once and release a rejected reservation', () => {
    const { state, member, admin } = fixture();
    const first = requestSavingsWithdrawal(state, member, '40', 'Expenses', now);
    const second = requestSavingsWithdrawal(state, member, '60', 'Other expenses', now);
    reviewSavingsWithdrawal(state, admin, second.id, 'Rejected', 'Insufficient documents', now);
    assert.equal(availableSavings(state, member.id), 6000);
    reviewSavingsWithdrawal(state, admin, first.id, 'Approved', 'Approved', now);
    recordSavingsWithdrawalPayout(state, admin, first.id, 'bank-1', '2026-12-19', now);
    assert.equal(savingsBalance(state, member.id), 6000);
    assert.equal(availableSavings(state, member.id), 6000);
    assert.throws(() => recordSavingsWithdrawalPayout(state, admin, first.id, 'bank-2', '2026-12-19', now), /Approved/);
    assert.equal(state.transactions.filter(t => t.type === 'Savings withdrawal').length, 1);
    const next = requestSavingsWithdrawal(state, member, '60', 'Full remaining balance', now);
    reviewSavingsWithdrawal(state, admin, next.id, 'Approved', 'Approved', now);
    assert.throws(() => recordSavingsWithdrawalPayout(state, admin, next.id, 'bank-1', '2026-12-19', now), /unique/);
});
