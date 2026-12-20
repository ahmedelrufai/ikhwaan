import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { adminAction } from '../src/lib/admin.ts';
import { deliverElectionEmails, electionMessage } from '../src/lib/election-email-delivery.ts';
import { withState, type Member } from '../src/lib/store.ts';

test('opening an election queues one email per active member and the worker sends each once', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'ikhwaan-election-email-'));
    const previous = process.env.PORTAL_DATA_DIR;
    process.env.PORTAL_DATA_DIR = directory;
    try {
        const now = new Date();
        const admin = { id: 'admin', role: 'admin', status: 'Active', name: 'Admin', email: 'admin@example.test' } as Member;
        const member = { id: 'member', role: 'member', status: 'Active', name: '<Member>', email: 'member@example.test' } as Member;
        const inactive = { ...member, id: 'inactive', status: 'Suspended', email: 'inactive@example.test' };
        await withState(state => {
            state.members.push(admin, member, inactive);
            adminAction(state, admin, { action: 'election', title: 'President', nominationsCloseAt: new Date(now.getTime() + 3600000).toISOString(), startsAt: new Date(now.getTime() + 7200000).toISOString(), endsAt: new Date(now.getTime() + 10800000).toISOString() }, now);
            assert.equal(state.electionEmails?.length, 1);
            assert.equal(state.announcements[0].category, 'Election');
            const rendered = electionMessage(state.electionEmails![0], state.elections![0], 'https://example.test');
            assert.ok(rendered.html.includes('&lt;Member&gt;'));
            assert.ok(rendered.url.endsWith('/portal/elections'));
        }, true);
        const sent: string[] = [];
        const transport = { sendMail: async (message: { to: string }) => { sent.push(message.to); return { accepted: [message.to], rejected: [] }; } };
        assert.equal((await deliverElectionEmails(10, transport)).sent, 1);
        assert.equal((await deliverElectionEmails(10, transport)).sent, 0);
        assert.deepEqual(sent, ['member@example.test']);
        assert.equal(await withState(state => state.electionEmails?.[0].status), 'Sent');
    } finally {
        if (previous === undefined) delete process.env.PORTAL_DATA_DIR;
        else process.env.PORTAL_DATA_DIR = previous;
        await rm(directory, { recursive: true, force: true });
    }
});
