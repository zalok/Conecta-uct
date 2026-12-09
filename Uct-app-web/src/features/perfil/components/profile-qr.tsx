"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { QRCodeSVG } from "qrcode.react";
import { MdQrCode2 } from "react-icons/md";

const qrButtonClass = "h-auto min-h-11 rounded-xl bg-uct-navy px-4 py-2 font-semibold text-primary-foreground hover:bg-uct-navy/90 dark:border-uct-primary/70 motion-reduce:transition-none cursor-pointer";

export function ProfileQr({ value }: { value: string }) {
  return (
    <Dialog>
      <DialogTrigger render={<Button className={`w-full sm:w-auto ${qrButtonClass}`} />} disabled={!value}>
        <MdQrCode2 aria-hidden="true" />
        Generar QR
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        overlayClassName="data-open:duration-240 data-closed:duration-180 motion-reduce:data-open:animate-none motion-reduce:data-closed:animate-none"
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto bg-uct-card text-uct-base-text ease-[cubic-bezier(0.22,1,0.36,1)] data-open:duration-300 data-closed:duration-180 motion-reduce:data-open:animate-none motion-reduce:data-closed:animate-none"
      >
        <DialogTitle className="text-center">QR de mi perfil</DialogTitle>
        <QRCodeSVG
          value={value}
          size={256}
          marginSize={4}
          level="M"
          role="img"
          title="Código QR del correo institucional"
          className="mx-auto block h-auto w-full max-w-[min(16rem,55dvh)] rounded-sm"
        />
        <DialogClose render={<Button className={qrButtonClass} />}>
          Cerrar
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
