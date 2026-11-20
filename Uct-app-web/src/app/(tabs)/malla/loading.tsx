import Image from 'next/image';

export default function Loading() {
  return (
    <div role="status" className="flex min-h-[50dvh] flex-col items-center justify-center gap-4 text-center">
      <Image
        src="/images/uct_animated_logo.gif"
        alt=""
        width={160}
        height={160}
        unoptimized
        className="h-auto max-w-full motion-reduce:hidden"
      />
      <p className="font-heading font-semibold">Cargando la malla…</p>
    </div>
  );
}
