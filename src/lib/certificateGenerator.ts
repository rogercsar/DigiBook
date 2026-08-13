export interface CertificateData {
  userName: string;
  bookTitle: string;
  author: string;
  category?: string;
  pagesCount?: number;
  completedDate?: string;
  certCode?: string;
}

export function drawCertificateCanvas(
  canvas: HTMLCanvasElement,
  data: CertificateData
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = 1200;
  const height = 850;
  canvas.width = width;
  canvas.height = height;

  // 1. BACKDROP GRADIENT (DARK LUXURY BLUE / BLACK)
  const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 100, width / 2, height / 2, 700);
  bgGrad.addColorStop(0, '#131826');
  bgGrad.addColorStop(1, '#090b12');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. OUTER GOLDEN BORDER & MARGIN
  const margin = 35;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);

  // Inner Subtle Golden Border
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(margin + 8, margin + 8, width - (margin + 8) * 2, height - (margin + 8) * 2);

  // Corner Accents
  const cornerSize = 25;
  const drawCorner = (x: number, y: number, angle: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, cornerSize);
    ctx.lineTo(0, 0);
    ctx.lineTo(cornerSize, 0);
    ctx.stroke();
    ctx.restore();
  };

  drawCorner(margin + 16, margin + 16, 0);
  drawCorner(width - (margin + 16), margin + 16, 90);
  drawCorner(width - (margin + 16), height - (margin + 16), 180);
  drawCorner(margin + 16, height - (margin + 16), 270);

  // 3. HEADER PLATFORM LOGO & SUBTITLE
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#fbbf24';
  ctx.letterSpacing = '4px';
  ctx.fillText('DIGIBOOK • PLATAFORMA DE LEITURA', width / 2, 115);

  // Certificate Title
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CERTIFICADO DE CONCLUSÃO', width / 2, 175);

  // Decorative Underline Line
  const lineGrad = ctx.createLinearGradient(width / 2 - 150, 0, width / 2 + 150, 0);
  lineGrad.addColorStop(0, 'transparent');
  lineGrad.addColorStop(0.5, '#f59e0b');
  lineGrad.addColorStop(1, 'transparent');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 180, 195);
  ctx.lineTo(width / 2 + 180, 195);
  ctx.stroke();

  // "Certificamos que"
  ctx.font = '300 18px sans-serif';
  ctx.fillStyle = '#9ca3af';
  ctx.fillText('Certificamos com honra que o(a) leitor(a)', width / 2, 250);

  // User Name (Highlight)
  ctx.font = 'bold 42px Georgia, serif';
  const textGrad = ctx.createLinearGradient(0, 270, 0, 310);
  textGrad.addColorStop(0, '#fef08a');
  textGrad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = textGrad;
  ctx.fillText(data.userName || 'Leitor Dedicado', width / 2, 305);

  // Underline User Name
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 220, 322);
  ctx.lineTo(width / 2 + 220, 322);
  ctx.stroke();

  // "concluiu com êxito a leitura completa do livro"
  ctx.font = '300 18px sans-serif';
  ctx.fillStyle = '#d1d5db';
  ctx.fillText('concluiu com êxito a leitura da obra literária:', width / 2, 370);

  // Book Title
  ctx.font = 'bold italic 34px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`"${data.bookTitle}"`, width / 2, 430);

  // Author & Category Subtext
  ctx.font = '400 18px sans-serif';
  ctx.fillStyle = '#fbbf24';
  const categoryText = data.category ? ` • Gênero: ${data.category}` : '';
  const pagesText = data.pagesCount ? ` (${data.pagesCount} págs.)` : '';
  ctx.fillText(`Autoria de ${data.author}${categoryText}${pagesText}`, width / 2, 475);

  // Motivational Quote
  ctx.font = 'italic 15px sans-serif';
  ctx.fillStyle = '#6b7280';
  ctx.fillText('"Ler é cultivar o intelecto e expandir horizontes."', width / 2, 530);

  // 4. GOLDEN OFFICIAL SEAL (STAMP AT BOTTOM LEFT)
  const sealX = 220;
  const sealY = 670;

  // Outer Seal Rays
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(sealX, sealY, 52, 0, Math.PI * 2);
  ctx.fill();

  // Inner Seal Gold Circle
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(sealX, sealY, 44, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 39, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#1e1b4b';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('100%', sealX, sealY - 8);
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('CONCLUÍDO', sealX, sealY + 8);
  ctx.fillText('LEITURA', sealX, sealY + 20);

  // 5. SIGNATURE & DATE (BOTTOM RIGHT & CENTER)
  // Date
  const dateStr =
    data.completedDate ||
    new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

  ctx.font = '400 15px sans-serif';
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText(`Emitido em: ${dateStr}`, width / 2, 640);

  // Verification Hash Code
  const code = data.certCode || `CERT-DBK-${Math.floor(100000 + Math.random() * 900000)}`;
  ctx.font = '12px monospace';
  ctx.fillStyle = '#9ca3af';
  ctx.fillText(`Código de Autenticidade: ${code}`, width / 2, 665);

  // Official Signature Right Side
  const sigX = width - 220;
  const sigY = 670;

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sigX - 100, sigY - 15);
  ctx.lineTo(sigX + 100, sigY - 15);
  ctx.stroke();

  ctx.font = 'italic bold 16px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Plataforma DigiBook', sigX, sigY + 8);
  ctx.font = '300 12px sans-serif';
  ctx.fillStyle = '#9ca3af';
  ctx.fillText('Certificação Digital de Leitura', sigX, sigY + 26);
}

export function downloadCertificatePNG(canvas: HTMLCanvasElement, fileName: string): void {
  const link = document.createElement('a');
  link.download = `${fileName.replace(/[^a-z0-9]/gi, '_')}_Certificado.png`;
  link.href = canvas.toDataURL('image/png', 1.0);
  link.click();
}

export function downloadCertificatePDF(canvas: HTMLCanvasElement, fileName: string): void {
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    downloadCertificatePNG(canvas, fileName);
    return;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Certificado de Leitura - ${fileName}</title>
        <style>
          @page { size: landscape; margin: 0; }
          body { margin: 0; background: #090b12; display: flex; align-items: center; justify-content: center; height: 100vh; }
          img { max-width: 100%; max-height: 100%; object-fit: contain; }
        </style>
      </head>
      <body>
        <img src="${dataUrl}" onload="window.print();window.close();" />
      </body>
    </html>
  `);
  printWindow.document.close();
}

export function getWhatsAppShareUrl(userName: string, bookTitle: string, author: string): string {
  const nameStr = userName && userName !== 'Leitor DigiBook' ? ` de ${userName}` : '';
  const text = `🏆 *Certificado de Conclusão de Leitura!* 📚✨\n\nEu${nameStr} acabei de concluir a leitura da obra *"${bookTitle}"* de _${author}_ na plataforma DigiBook!\n\n#DigiBook #LeituraConcluída #HabitoDeLeitura`;
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
}
