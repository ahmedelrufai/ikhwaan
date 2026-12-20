import { emailConfiguration, escapeHtml, sendEmail, type EmailTransport } from './email.ts';
import { withState, type State } from './store.ts';

type ElectionEmail = NonNullable<State['electionEmails']>[number];
type Election = NonNullable<State['elections']>[number];
export function electionEmailConfiguration() {
    const config = emailConfiguration();
    if (!config || !process.env.APP_URL) return;
    try {
        const url = new URL(process.env.APP_URL);
        if (url.pathname !== '/' || url.search || url.hash || url.username || url.password) return;
        if (url.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return;
        return { from: config.from, origin: url.origin };
    } catch { return; }
}
export function electionMessage(email: ElectionEmail, election: Election, origin: string) {
    const url = new URL('/portal/elections', origin).toString();
    const deadline = new Date(election.nominationsCloseAt!).toLocaleString('en-GB', { timeZone: 'Africa/Lagos' });
    const voting = new Date(election.startsAt).toLocaleString('en-GB', { timeZone: 'Africa/Lagos' });
    const subject = `Nominations open: ${election.title} · Ikhwaan Cooperative`;
    const text = `Hello ${email.name},\n\nAn election for ${election.title} is open. Tell us whether you intend to contest by ${deadline}. An administrator will review contest intentions. Voting begins ${voting}.\n\nOpen Elections: ${url}\n\nIkhwaan Cooperative`;
    const html = `<main style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px"><h1>${escapeHtml(subject)}</h1><p>Hello ${escapeHtml(email.name)},</p><p>An election for <strong>${escapeHtml(election.title)}</strong> is open. Tell us whether you intend to contest by ${escapeHtml(deadline)}. An administrator will review contest intentions. Voting begins ${escapeHtml(voting)}.</p><p><a href="${escapeHtml(url)}">Open Elections</a></p><p>Ikhwaan Cooperative</p></main>`;
    return { subject, text, html, url };
}
/** Claim one persisted item at a time; failed sends remain queued for a later worker run. */
export async function deliverElectionEmails(limit = 20, transport?: EmailTransport) {
    const config = electionEmailConfiguration();
    if (!config && !transport) return { configured: false, sent: 0, pending: 0 };
    let sent = 0;
    for (let i = 0; i < limit; i++) {
        const claim = await withState(state => {
            const now = new Date();
            for (const email of state.electionEmails || []) {
                if (email.status !== 'Pending' && email.status !== 'Sending') continue;
                if (email.status === 'Sending' && email.leaseUntil && new Date(email.leaseUntil) > now) continue;
                if (email.nextAttemptAt && new Date(email.nextAttemptAt) > now) continue;
                const election = state.elections?.find(e => e.id === email.electionId);
                if (!election || election.status !== 'Scheduled' || !election.nominationsCloseAt || now >= new Date(election.nominationsCloseAt)) { email.status = 'Cancelled'; continue; }
                email.status = 'Sending'; email.attempts++;
                email.leaseUntil = new Date(now.getTime() + 120000).toISOString();
                return { email: structuredClone(email), election: structuredClone(election) };
            }
        }, true);
        if (!claim) break;
        let failure = '';
        try {
            const message = electionMessage(claim.email, claim.election, config?.origin || 'http://localhost:3000');
            await sendEmail({ from: config?.from || 'test@example.test', to: claim.email.email, subject: message.subject, html: message.html, text: message.text, messageId: `<election-${claim.email.id}@ikhwaan.local>` }, transport);
        } catch { failure = 'Email delivery failed; retry scheduled.'; }
        await withState(state => {
            const item = state.electionEmails?.find(e => e.id === claim.email.id);
            if (!item || item.status !== 'Sending' || item.leaseUntil !== claim.email.leaseUntil) return;
            delete item.leaseUntil;
            if (failure) { item.status = 'Pending'; item.lastError = failure; item.nextAttemptAt = new Date(Date.now() + Math.min(3600000, 60000 * 2 ** Math.min(item.attempts - 1, 6))).toISOString(); }
            else { item.status = 'Sent'; item.sentAt = new Date().toISOString(); delete item.lastError; sent++; }
        }, true);
    }
    const pending = await withState(state => (state.electionEmails || []).filter(e => e.status === 'Pending' || e.status === 'Sending').length, false, ['electionEmails']);
    return { configured: true, sent, pending };
}
