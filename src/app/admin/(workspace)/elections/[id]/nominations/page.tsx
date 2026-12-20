import { requireAdministrator } from '@/lib/admin-auth';
import Section from '@/components/admin/elections';
export const metadata = { title: 'Election nominations · Administration · Ikhwaan' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    await requireAdministrator('/admin/elections/' + encodeURIComponent(id) + '/nominations');
    return <Section/>;
}
