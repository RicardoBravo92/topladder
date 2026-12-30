import { cache } from 'react';
import { getReunionDetails, ensureUserInReunion } from '@/lib/actions/reunion.actions';
import { syncUser } from '@/lib/actions/user.actions';
import { buildClerkPayload } from '@/lib/auth';
import { ReunionDashboard } from '@/components/reunion-dashboard';
import { currentUser } from '@clerk/nextjs/server';
import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';

const getCachedReunionDetails = cache((id: string) => getReunionDetails(id));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const reunion = await getCachedReunionDetails(id);
  if (!reunion) {
    return { title: 'Reunion Not Found' };
  }
  return {
    title: `${reunion.reunion.name} | Topladder`,
    description: `Join ${reunion.reunion.name} on Topladder`,
  };
}

export default async function ReunionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect('/');

  const syncedUser = await syncUser(buildClerkPayload(user));

  const existing = await getCachedReunionDetails(id);
  if (!existing) {
    notFound();
  }

  // Ensure the user is added to the bench if they are entering via direct link
  await ensureUserInReunion(id);

  const initialData = await getReunionDetails(id);
  if (!initialData) {
    notFound();
  }

  return (
    <ReunionDashboard initialData={initialData} currentUser={syncedUser} />
  );
}
