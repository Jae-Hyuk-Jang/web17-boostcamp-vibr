import { Profile } from '@/components/profile';

export default async function ProfilePage({ params }: { params: { id: string } }) {
  const { id } = await Promise.resolve(params);
  return <Profile userId={id} />;
}
