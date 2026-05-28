'use client';

import dynamic from 'next/dynamic';

const QuantumInterface = dynamic(
  () => import('@/components/quantum-interface').then((module) => module.QuantumInterface),
  { ssr: false }
);

export default function Page() {
  return <QuantumInterface />;
}