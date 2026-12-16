"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { QRCodeSVG } from "qrcode.react";
import { MdQrCode2 } from "react-icons/md";

export function ProfileQr({ value }: { value: string }) {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button className="h-auto min-h-11 w-full cursor-pointer whitespace-normal rounded-xl bg-uct-navy px-4 py-2 font-semibold text-primary-foreground hover:bg-uct-navy/90 dark:border-uct-primary/70 md:min-h-12 md:w-auto md:min-w-40 lg:min-w-44" />
        }
        disabled={!value}
      >
        <MdQrCode2 aria-hidden="true" />
        Mostrar QR
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        overlayClassName="data-open:duration-240 data-closed:duration-180 motion-reduce:data-open:animate-none motion-reduce:data-closed:animate-none"
        className="w-[min(20rem,calc(100dvh-2rem))] bg-uct-card ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-w-80 data-open:duration-300 data-closed:duration-180 motion-reduce:data-open:animate-none motion-reduce:data-closed:animate-none"
      >
        <DialogTitle className="sr-only">QR de mi perfil</DialogTitle>
        <QRCodeSVG
          value={value}
          size={288}
          marginSize={4}
          level="M"
          role="img"
          title="Código QR de mi perfil"
          className="mx-auto block h-auto w-full max-w-72"
        />
      </DialogContent>
    </Dialog>
  );
}
