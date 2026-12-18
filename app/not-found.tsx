import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="form centered">
      <h1>Not found</h1>
      <p className="mute">That page doesn&apos;t exist, or it isn&apos;t yours.</p>
      <p><Link href="/browse">Browse products</Link></p>
    </div>
  );
}
