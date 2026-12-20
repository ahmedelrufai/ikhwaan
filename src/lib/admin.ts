import { saveContributionPlan } from './contributions.ts';
import { administrativeAccess } from './access.ts';
import { loanAdminAction, recordRepayment, currentOffice, loanBalance, referenceInUse } from './loans.ts';
import { randomUUID } from 'node:crypto';
import * as yup from 'yup';
import { audit, COOPERATIVE_POSITIONS, type Member, type State } from './store.ts';
import { amountInKobo } from './rules.ts';
import { reviewSavingsWithdrawal, recordSavingsWithdrawalPayout } from './savings-withdrawals.ts';

const text = (max = 500) => yup.string().trim().required().max(max);
const schemas = {
    'payment-settings': yup.object({ amount: text(), enabled: yup.boolean().required(), contributionAmount: yup.string().trim().optional() }),
    'member-review': yup.object({ id: text(), status: text().oneOf(['Active', 'Suspended', 'Rejected']) }),
    transaction: yup.object({ memberId: text(), type: text().oneOf(['Savings', 'Contribution', 'Loan repayment']), amount: text(), description: text(), reference: text(100) }),
    'withdrawal-review': yup.object({ id: text(), decision: text().oneOf(['Approved', 'Rejected']), note: text(2000) }),
    'savings-withdrawal-review': yup.object({ id: text(), decision: text().oneOf(['Approved', 'Rejected']), note: text(2000) }),
    'savings-withdrawal-payout': yup.object({ id: text(), reference: text(100), paidAt: text() }),
    announcement: yup.object({ title: text(150), body: text(5000) }),
    'announcement-edit': yup.object({ id: text(), title: text(150), body: text(5000) }),
    'announcement-delete': yup.object({ id: text() }),
    'dividend-period-create': yup.object({ name: text(80), distributableAmount: text(), allocationBasis: text(2000) }),
    'dividend-period-allocation': yup.object({ periodId: text(), memberId: text(), amount: text() }),
    'dividend-period-approve': yup.object({ periodId: text() }),
    'dividend-payout': yup.object({ dividendId: text(), amount: text(), reference: text(100), paidAt: text() }),
    'dividend-adjustment': yup.object({ dividendId: text(), amount: text(), direction: text().oneOf(['Increase', 'Decrease']), reason: text(2000) }),
    election: yup.object({ titles: yup.array().of(text(150)).min(1).required(), nominationsCloseAt: text(), startsAt: text(), endsAt: text() }),
    'election-intention-review': yup.object({ id: text(), memberId: text(), decision: text().oneOf(['Approved', 'Rejected']), note: yup.string().trim().max(2000).when('decision', { is: 'Rejected', then: schema => schema.required('Give a reason for rejecting this nomination.'), otherwise: schema => schema.optional().default('') }) }),
    'election-publish': yup.object({ id: text() }),
    'election-cancel': yup.object({ id: text() }),
};
export function adminAction(state: State, actor: Member, input: Record<string, unknown>, now = new Date()) {
    if (!administrativeAccess(actor)) throw new Error('Administrator access required.');
    if (input.action === 'contribution-save') { saveContributionPlan(state, actor, input, now); return; }
    if (typeof input.action === 'string' && input.action.startsWith('loan-')) { loanAdminAction(state, actor, input, now); return; }
    if (input.action === 'transaction' && input.type === 'Loan repayment') { recordRepayment(state, actor, input, now); return; }
    const action = input.action as keyof typeof schemas;
    if (typeof action !== 'string' || !Object.hasOwn(schemas, action)) throw new Error('Invalid action.');
    const parse = <K extends keyof typeof schemas>(key: K) => schemas[key].validateSync(input, { stripUnknown: true }) as yup.InferType<(typeof schemas)[K]>;
    const timestamp = now.toISOString();
    const memberFor = (id: string) => {
        const member = state.members.find(m => m.id === id && m.role === 'member');
        if (!member) throw new Error('Member not found.');
        return member;
    };
    const uniqueReference = (reference: string) => {
        if (referenceInUse(state, reference)) throw new Error('Reference already recorded.');
    };
    switch (action) {
        case 'savings-withdrawal-review': {
            const body = parse('savings-withdrawal-review');
            reviewSavingsWithdrawal(state, actor, body.id, body.decision, body.note, now);
            break;
        }
        case 'savings-withdrawal-payout': {
            const body = parse('savings-withdrawal-payout');
            recordSavingsWithdrawalPayout(state, actor, body.id, body.reference, body.paidAt, now);
            break;
        }
        case 'dividend-period-create': {
            const body = parse('dividend-period-create');
            if (state.dividendPeriods?.some(p => p.name.toLowerCase() === body.name.toLowerCase()) || state.dividends?.some(d => d.period.toLowerCase() === body.name.toLowerCase())) throw new Error('Dividend period already exists.');
            (state.dividendPeriods ??= []).push({ id: randomUUID(), name: body.name, distributableAmount: amountInKobo(body.distributableAmount), allocationBasis: body.allocationBasis, status: 'Draft', createdAt: timestamp, allocations: [] });
            audit(state, actor.id, `Dividend period created: ${body.name}`);
            break;
        }
        case 'dividend-period-allocation': {
            const body = parse('dividend-period-allocation');
            const period = state.dividendPeriods?.find(p => p.id === body.periodId && p.status === 'Draft');
            if (!period) throw new Error('Draft dividend period not found.');
            const member = memberFor(body.memberId);
            if (member.status !== 'Active') throw new Error('Active membership required.');
            const amount = amountInKobo(body.amount);
            const existing = period.allocations.find(row => row.memberId === member.id);
            const total = period.allocations.reduce((sum, row) => sum + row.amount, 0) - (existing?.amount || 0) + amount;
            if (total > period.distributableAmount) throw new Error('Allocations exceed the approved distributable amount.');
            if (existing) existing.amount = amount;
            else period.allocations.push({ memberId: member.id, amount });
            audit(state, actor.id, `Dividend draft allocation: ${amount} kobo for ${member.number}, ${period.name}`);
            break;
        }
        case 'dividend-period-approve': {
            const body = parse('dividend-period-approve');
            const period = state.dividendPeriods?.find(p => p.id === body.periodId && p.status === 'Draft');
            if (!period) throw new Error('Draft dividend period not found.');
            if (!period.allocations.length) throw new Error('Add allocations before approval.');
            const total = period.allocations.reduce((sum, row) => sum + row.amount, 0);
            if (total !== period.distributableAmount) throw new Error('Allocations must equal the distributable amount.');
            if (period.allocations.some(row => memberFor(row.memberId).status !== 'Active')) throw new Error('All allocated members must still be active.');
            if (state.dividends?.some(d => d.period.toLowerCase() === period.name.toLowerCase())) throw new Error('Dividend allocations already exist for this period.');
            for (const row of period.allocations) (state.dividends ??= []).push({ id: randomUUID(), memberId: row.memberId, amount: row.amount, period: period.name, periodId: period.id, createdAt: timestamp });
            period.status = 'Approved'; period.approvedAt = timestamp; period.approvedBy = actor.id;
            audit(state, actor.id, `Dividend period approved: ${period.name}; ${total} kobo; ${period.allocations.length} members`);
            break;
        }
        case 'dividend-payout': {
            const body = parse('dividend-payout');
            if (!['Treasurer', 'Financial Secretary'].includes(currentOffice(actor))) throw new Error('A Signatory-B official must record dividend payouts.');
            const dividend = state.dividends?.find(d => d.id === body.dividendId);
            if (!dividend) throw new Error('Dividend allocation not found.');
            const amount = amountInKobo(body.amount);
            const entitlement = dividend.amount + (dividend.adjustments || []).reduce((sum, row) => sum + row.amount, 0);
            if ((dividend.payouts || []).reduce((sum, row) => sum + row.amount, 0) + amount > entitlement) throw new Error('Payout exceeds the outstanding dividend.');
            if (state.dividends?.some(d => d.payouts?.some(p => p.reference.toLowerCase() === body.reference.toLowerCase())) || referenceInUse(state, body.reference)) throw new Error('Reference already recorded.');
            const paidAt = new Date(body.paidAt);
            if (!Number.isFinite(paidAt.getTime()) || paidAt > now) throw new Error('Enter a valid payout date that has passed.');
            (dividend.payouts ??= []).push({ id: randomUUID(), amount, reference: body.reference, paidAt: paidAt.toISOString(), actorId: actor.id, createdAt: timestamp });
            audit(state, actor.id, `Dividend payout: ${amount} kobo for ${memberFor(dividend.memberId).number}; reference ${body.reference}`);
            break;
        }
        case 'dividend-adjustment': {
            const body = parse('dividend-adjustment');
            const dividend = state.dividends?.find(d => d.id === body.dividendId);
            if (!dividend) throw new Error('Dividend allocation not found.');
            const amount = amountInKobo(body.amount) * (body.direction === 'Decrease' ? -1 : 1);
            const entitlement = dividend.amount + (dividend.adjustments || []).reduce((sum, row) => sum + row.amount, 0) + amount;
            if (entitlement < (dividend.payouts || []).reduce((sum, row) => sum + row.amount, 0)) throw new Error('Adjustment would reduce entitlement below payouts.');
            (dividend.adjustments ??= []).push({ id: randomUUID(), amount, reason: body.reason, actorId: actor.id, createdAt: timestamp });
            audit(state, actor.id, `Dividend adjustment: ${amount} kobo for ${memberFor(dividend.memberId).number}, ${dividend.period}; ${body.reason}`);
            break;
        }
        case 'payment-settings': {
            const body = parse('payment-settings');
            state.paymentSettings = { enabled: body.enabled, membershipFee: amountInKobo(body.amount), contributionAmount: body.contributionAmount === undefined ? state.paymentSettings?.contributionAmount || 0 : body.contributionAmount ? amountInKobo(body.contributionAmount) : 0 };
            audit(state, actor.id, `Membership fee: ${state.paymentSettings.membershipFee} kobo; contribution ${state.paymentSettings.contributionAmount} kobo; payments ${body.enabled ? 'enabled' : 'disabled'}`);
            break;
        }
        case 'member-review': {
            const body = parse('member-review');
            const member = memberFor(body.id);
            if (member.profileStatus === 'Incomplete') throw new Error('The member must submit their complete profile before review.');
            if (member.status === 'Withdrawn') throw new Error('Withdrawn membership cannot be reactivated.');
            if (member.status === body.status) throw new Error('Status is unchanged.');
            member.status = body.status;
            audit(state, actor.id, `Member ${member.number}: ${body.status}`, { type: 'member', id: member.id });
            break;
        }
        case 'transaction': {
            const body = parse('transaction');
            if (!['Treasurer', 'Financial Secretary'].includes(currentOffice(actor))) throw new Error('A Signatory-B official must record financial transactions.');
            const member = memberFor(body.memberId);
            if (member.status !== 'Active') throw new Error('Active membership required.');
            const amount = amountInKobo(body.amount);
            uniqueReference(body.reference);
            state.transactions.push({ id: randomUUID(), memberId: member.id, date: timestamp, type: body.type, amount, description: body.description, reference: body.reference, status: 'Completed' });
            audit(state, actor.id, `${body.type}: ${amount} kobo for ${member.number}; reference ${body.reference}`);
            break;
        }
        case 'withdrawal-review': {
            const body = parse('withdrawal-review');
            const withdrawal = state.withdrawals.find(w => w.id === body.id);
            if (!withdrawal || withdrawal.status !== 'Pending') throw new Error('Only pending withdrawals can be reviewed.');
            const member = memberFor(withdrawal.memberId);
            if (body.decision === 'Approved') {
                if (new Date(withdrawal.eligibleAt) > now) throw new Error('Notice period has not ended.');
                if (member.outstanding > 0 || state.loans.some(l => l.memberId === member.id && ['Pending', 'Under Review', 'Approved', 'Awaiting Disbursement'].includes(l.status) || l.memberId === member.id && loanBalance(l) > 0)) throw new Error('Resolve outstanding loans and applications first.');
                member.status = 'Withdrawn';
            }
            withdrawal.status = body.decision;
            audit(state, actor.id, `Withdrawal ${withdrawal.id}: ${body.decision}; ${body.note}`);
            break;
        }
        case 'announcement': {
            const body = parse('announcement');
            state.announcements.unshift({ id: randomUUID(), title: body.title, body: body.body, category: 'Cooperative update', createdAt: timestamp });
            audit(state, actor.id, `Announcement published: ${body.title}`);
            break;
        }
        case 'announcement-edit': {
            const body = parse('announcement-edit');
            const announcement = state.announcements.find(item => item.id === body.id);
            if (!announcement) throw new Error('Announcement not found.');
            announcement.title = body.title;
            announcement.body = body.body;
            audit(state, actor.id, `Announcement updated: ${body.title}`);
            break;
        }
        case 'announcement-delete': {
            const body = parse('announcement-delete');
            const index = state.announcements.findIndex(a => a.id === body.id);
            if (index < 0) throw new Error('Announcement not found.');
            const [removed] = state.announcements.splice(index, 1);
            audit(state, actor.id, `Announcement removed: ${removed.title}`);
            break;
        }
        case 'election': {
            const body = parse('election');
            const positions = state.cooperativePositions?.length ? state.cooperativePositions : [...COOPERATIVE_POSITIONS];
            const titles = [...new Set(body.titles)];
            if (titles.length !== body.titles.length || titles.some(title => !positions.includes(title))) throw new Error('Choose valid cooperative positions.');
            const close = new Date(body.nominationsCloseAt), start = new Date(body.startsAt), end = new Date(body.endsAt);
            if (![close, start, end].every(date => Number.isFinite(date.getTime())) || close <= now || close >= start || start >= end) throw new Error('Choose a future nomination deadline before voting starts, with voting end after start.');
            if (state.elections?.some(e => titles.includes(e.title) && e.status === 'Scheduled' && new Date(e.endsAt) > now)) throw new Error('An election for one or more selected positions is already open.');
            for (const title of titles) {
                const election = { id: randomUUID(), title, nominationsCloseAt: close.toISOString(), startsAt: start.toISOString(), endsAt: end.toISOString(), intentions: [], candidates: [], votes: [], status: 'Scheduled' as const };
                (state.elections ??= []).push(election);
                for (const member of state.members.filter(m => m.role === 'member' && m.status === 'Active' && m.email)) (state.electionEmails ??= []).push({ id: randomUUID(), electionId: election.id, memberId: member.id, email: member.email, name: member.name, status: 'Pending', createdAt: timestamp, attempts: 0 });
                state.announcements.unshift({ id: randomUUID(), title: `Nominations open: ${title}`, body: `Active members may express interest in contesting for ${title} until ${close.toLocaleString('en-GB', { timeZone: 'Africa/Lagos' })}. Voting begins ${start.toLocaleString('en-GB', { timeZone: 'Africa/Lagos' })}. Open Elections in your portal to respond.`, category: 'Election', createdAt: timestamp });
                audit(state, actor.id, `Election nominations opened: ${title}`);
            }
            break;
        }
        case 'election-intention-review': {
            const body = parse('election-intention-review');
            const election = state.elections?.find(e => e.id === body.id && e.status === 'Scheduled');
            if (!election || !election.nominationsCloseAt || now >= new Date(election.startsAt)) throw new Error('Election nominations cannot be reviewed now.');
            const intention = election.intentions?.find(i => i.memberId === body.memberId && i.status === 'Pending');
            if (!intention) throw new Error('Pending intention not found.');
            if (body.decision !== 'Approved' && body.decision !== 'Rejected') throw new Error('Choose a valid decision.');
            if (body.decision === 'Approved' && memberFor(body.memberId).status !== 'Active') throw new Error('Only active members can contest.');
            intention.status = body.decision; intention.reviewedAt = timestamp; intention.reviewedBy = actor.id; intention.reviewNote = body.note;
            if (body.decision === 'Approved') election.candidates.push({ id: body.memberId, name: intention.name });
            audit(state, actor.id, `Election intention ${body.decision.toLowerCase()}: ${intention.name} for ${election.title}; ${body.note}`);
            break;
        }
        case 'election-publish':
        case 'election-cancel': {
            const body = parse('election-cancel');
            const election = state.elections?.find(e => e.id === body.id);
            if (!election || election.status !== 'Scheduled') throw new Error('Election cannot be changed.');
            if (action === 'election-publish' && now < new Date(election.endsAt)) throw new Error('Voting has not ended.');
            election.status = action === 'election-publish' ? 'Published' : 'Cancelled';
            if (election.status === 'Cancelled') for (const email of state.electionEmails || []) if (email.electionId === election.id && email.status === 'Pending') email.status = 'Cancelled';
            audit(state, actor.id, `Election ${election.title}: ${election.status}`);
            break;
        }
    }
}
export function castVote(state: State, member: Member, electionId: string, candidateId: string, now = new Date()) {
    if (member.role !== 'member' || member.status !== 'Active') throw new Error('Active membership required.');
    const election = state.elections?.find(e => e.id === electionId);
    if (!election || election.status !== 'Scheduled' || now < new Date(election.startsAt) || now >= new Date(election.endsAt) || election.nominationsCloseAt && election.candidates.length < 2) throw new Error('Voting is closed.');
    if (!election.candidates.some(c => c.id === candidateId)) throw new Error('Invalid candidate.');
    if (election.votes.some(v => v.memberId === member.id)) throw new Error('You have already voted.');
    election.votes.push({ memberId: member.id, candidateId });
    audit(state, member.id, `Vote cast in election ${election.id}`);
}
export function expressElectionInterest(state: State, member: Member, electionId: string, now = new Date(), decision: 'Contest' | 'Decline' = 'Contest') {
    if (member.role !== 'member' || member.status !== 'Active') throw new Error('Active membership required.');
    const election = state.elections?.find(e => e.id === electionId && e.status === 'Scheduled');
    if (!election || !election.nominationsCloseAt || now >= new Date(election.nominationsCloseAt)) throw new Error('Nominations are closed.');
    if (election.intentions?.some(i => i.memberId === member.id)) throw new Error('You have already expressed interest.');
    (election.intentions ??= []).push({ memberId: member.id, name: member.name, status: decision === 'Decline' ? 'Declined' : 'Pending', createdAt: now.toISOString() });
    audit(state, member.id, `Election intention ${decision.toLowerCase()} for ${election.title}`);
}
export function electionView(election: NonNullable<State['elections']>[number], memberId?: string, admin = false) {
    const { votes, intentions, ...safe } = election;
    return { ...safe, intentions: admin ? intentions || [] : undefined, myIntention: memberId ? intentions?.find(i => i.memberId === memberId)?.status : undefined, hasVoted: votes.some(v => v.memberId === memberId), turnout: votes.length,
        results: election.status === 'Published' ? election.candidates.map(c => ({ ...c, votes: votes.filter(v => v.candidateId === c.id).length })) : [] };
}
