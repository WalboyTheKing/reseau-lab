import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { CertificateRecord } from '../types/lms.ts';

export function buildVerificationUrl(code: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://reseaulab.app';
  return `${origin}/certificats/verifier/${encodeURIComponent(code.toUpperCase())}`;
}

export function generateCertificateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(10);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let raw = '';
  for (let i = 0; i < bytes.length; i++) {
    raw += chars[bytes[i] % chars.length];
  }
  return `RL-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 10)}`;
}

export async function generateCertificatePdf(cert: CertificateRecord): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();

  // Deep technical navy background frame
  doc.setFillColor(8, 14, 26);
  doc.rect(0, 0, width, height, 'F');

  // Crisp inner white card
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(12, 12, width - 24, height - 24, 3, 3, 'F');

  // Border accent
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.9);
  doc.roundedRect(16, 16, width - 32, height - 32, 2, 2, 'S');

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(18.5, 18.5, width - 37, height - 37, 1.5, 1.5, 'S');

  // Top header
  doc.setTextColor(37, 99, 235);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('RESEAULAB  ·  ACADEMIE NUMERIQUE', width / 2, 34, { align: 'center' });

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Apprendre. Pratiquer. Maitriser.', width / 2, 40, { align: 'center' });

  // Title
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.text('ATTESTATION DE REUSSITE', width / 2, 60, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text('La presente attestation certifie que', width / 2, 74, { align: 'center' });

  // Recipient name
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.text(cert.recipientName, width / 2, 88, { align: 'center' });

  // Divider line under name
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.5);
  doc.line(width / 2 - 55, 92, width / 2 + 55, 92);

  // Training details
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.text('a valide avec succes l’evaluation finale de la formation :', width / 2, 104, {
    align: 'center',
  });

  doc.setTextColor(37, 99, 235);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(cert.trainingTitle, width / 2, 116, { align: 'center' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(
    `Specialite : ${cert.specialtyTitle}   |   Niveau : ${cert.levelTitle}   |   Score : ${cert.percentage} % (${cert.score}/${cert.maxScore} pts)`,
    width / 2,
    126,
    { align: 'center' }
  );

  // Footer info (left)
  const issuedDate = new Date(cert.issuedAtIso).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(cert.issuer, 30, 152);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Date d’emission : ${issuedDate}`, 30, 158);
  doc.text(`Identifiant unique : ${cert.code}`, 30, 164);
  doc.text(
    `Statut : ${cert.status === 'valid' ? 'Valide' : 'Revoque'}`,
    30,
    170
  );

  // Disclaimer line (important honesty rule)
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Note : Ce document est une attestation de reussite interne delivree par ReseauLab. Il ne constitue ni une certification officielle Cisco ni un diplome d’Etat.',
    width / 2,
    183,
    { align: 'center' }
  );

  // QR Code verification (right)
  const verifyUrl = buildVerificationUrl(cert.code);
  try {
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      margin: 1,
      width: 180,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    });
    doc.addImage(qrDataUrl, 'PNG', width - 58, 138, 30, 30);
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Verifier en ligne', width - 43, 173, { align: 'center' });
  } catch {
    doc.setFontSize(8);
    doc.text(`Verification : ${verifyUrl}`, width - 30, 162, { align: 'right' });
  }

  doc.save(`ReseauLab_Attestation_${cert.code}.pdf`);
}
