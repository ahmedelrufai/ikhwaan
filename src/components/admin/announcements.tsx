'use client';
import { useState } from 'react';
import { useAdminWorkspace, date, Empty } from './admin-context';
import Link from 'next/link';
import { ActionButton, ActionForm } from '@/components/action-feedback';
export default function AnnouncementsPage() {
    const { data, busy, mutate, submit } = useAdminWorkspace();
    const [editing, setEditing] = useState<string | null>(null);
    return <><><div className="admin-page-actions"><Link className="button primary" href="/admin/announcements/new">Publish announcement</Link></div><section className="panel">{data.announcements.map(a => <article className="record" key={a.id}><div className="announcement-admin-copy">{editing === a.id ? <ActionForm onSubmit={async event => { await submit('announcement-edit')(event); setEditing(null); }}><input type="hidden" name="id" value={a.id}/><label>Title<input name="title" required maxLength={150} defaultValue={a.title}/></label><label>Message<textarea name="body" required rows={5} maxLength={5000} defaultValue={a.body}/></label><div className="admin-actions"><button className="button primary" disabled={busy}>Save changes</button><button className="button secondary" type="button" disabled={busy} onClick={() => setEditing(null)}>Cancel</button></div></ActionForm> : <><strong>{a.title}</strong><p style={{ whiteSpace: 'pre-wrap' }}>{a.body}</p><small>{date(a.createdAt)}</small></>}</div>{editing !== a.id && <div className="admin-actions"><button className="button secondary" disabled={busy} onClick={() => setEditing(a.id)}>Edit</button><ActionButton className="button danger" disabled={busy} onAction={() => mutate({ action: 'announcement-delete', id: a.id })} confirm="Remove this announcement?">Remove</ActionButton></div>}</article>)}{!data.announcements.length && <Empty/>}</section></></>;
}
