import { CircleDetail } from '@/components/circles/CircleDetail';
import type { Metadata } from 'next';

interface Props {
  params: Promise<{ address: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { address } = await params;
  return {
    title: `Circle ${address.slice(0, 10)}...`,
  };
}

export default async function CircleDetailPage({ params }: Props) {
  const { address } = await params;
  return <CircleDetail contractAddress={address} />;
}
