import { Award, ExternalLink } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import type { Certificate } from '@/types';
import { StatusChip } from './StatusChip';
import { LogoMark } from './Brand';

function verifyUrl(id: string) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/verify/${id}`;
}

export function CertificateCard({ cert }: { cert: Certificate }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-4 rounded-card border border-line p-4">
      <QRCodeSVG
        value={verifyUrl(cert.id)}
        size={64}
        aria-label={`QR code to verify certificate ${cert.id}`}
        role="img"
        className="shrink-0"
      />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{cert.course}</p>
        <p className="text-[12.5px] text-muted">
          {cert.id} · issued {cert.issuedOn}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            View
          </Button>
          <Button size="sm" variant="ghost" asChild>
            <Link to={`/verify/${cert.id}`} target="_blank" rel="noopener">
              Verify page <ExternalLink />
            </Link>
          </Button>
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Certificate preview" className="max-w-[620px]">
          <div className="rounded-card border-[6px] border-double border-navy/30 bg-gradient-to-b from-white to-info-bg/50 p-6 text-center">
            <div className="flex justify-center">
              <LogoMark className="h-12 w-12" />
            </div>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">
              Certificate of completion
            </p>
            <p className="mt-3 text-sm text-muted">This certifies that</p>
            <p className="font-heading text-[26px] font-bold text-navy">{cert.studentName}</p>
            <p className="mt-1 text-sm text-muted">has completed the course</p>
            <p className="mt-1 flex items-center justify-center gap-2 font-heading text-[19px] font-semibold text-ink">
              <Award aria-hidden className="h-5 w-5 text-accent" /> {cert.course}
            </p>
            <div className="mt-5 flex items-end justify-between text-left text-[12px] text-muted">
              <div>
                <p>Issued {cert.issuedOn}</p>
                <p>{cert.id}</p>
                <p>Athena Learning Solutions</p>
              </div>
              <QRCodeSVG value={verifyUrl(cert.id)} size={72} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2">
            <StatusChip tone={cert.status === 'valid' ? 'success' : 'error'}>
              {cert.status === 'valid' ? 'Valid' : 'Revoked'}
            </StatusChip>
            <Button variant="secondary" disabled title="PDF download is unavailable in the demo">
              Download PDF (unavailable in demo)
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
