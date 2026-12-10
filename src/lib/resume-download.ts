import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';

export interface DownloadableExecProfile {
  headline: string;
  currentRoleTitle: string;
  currentOrg: string;
  currentPeriod: string;
  aboutParagraphs: string[];
  profileOverview: string;
  topSkills: string[];
  education: Array<{ institution: string; degree: string; detail: string; badge: string }>;
  companies?: Array<{ name: string; subtitle: string; badge: string }>;
  experience: Array<{
    period: string;
    duration: string;
    title: string;
    company: string;
    employmentType: string;
    location: string;
    bullets: string[];
    skillsTag: string;
  }>;
}

export interface ResumeDownloadInput {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  primaryHex: string;
  filePrefix: string;
  exec?: DownloadableExecProfile;
  fallbackMarkdown?: string;
}

function safeWinAnsi(text: string): string {
  return String(text || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '|')
    .replace(/\u2713|\u2714/g, '*')
    .replace(/\u25C6/g, '-')
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 6 ? clean : '0b2c54', 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return rgb(r, g, b);
}

function parseSkills(skillsTag?: string): string[] {
  if (!skillsTag) return [];
  return skillsTag
    .replace(/\band\s*\+\d+\s*skills?/gi, '')
    .replace(/\+\d+\s*skills?/gi, '')
    .split(/[•,|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function wrapText(text: string, maxChars: number): string[] {
  const words = safeWinAnsi(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur ? `${cur} ${w}` : w).length > maxChars) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = cur ? `${cur} ${w}` : w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadResumePdf(input: ResumeDownloadInput): Promise<void> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 42;
  const primary = hexToRgb(input.primaryHex || '#0b2c54');
  const darkText = rgb(0.08, 0.12, 0.18);
  const mutedText = rgb(0.32, 0.38, 0.46);

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  // Coloured Executive Banner
  const bannerHeight = 86;
  page.drawRectangle({
    x: 0,
    y: pageHeight - bannerHeight,
    width: pageWidth,
    height: bannerHeight,
    color: primary,
  });

  page.drawText(safeWinAnsi(input.fullName || 'Candidate').toUpperCase(), {
    x: margin,
    y: pageHeight - 36,
    size: 19,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  const headline = input.exec?.headline || 'Professional Resume';
  page.drawText(safeWinAnsi(headline).slice(0, 82), {
    x: margin,
    y: pageHeight - 54,
    size: 10.5,
    font: fontRegular,
    color: rgb(0.85, 0.92, 1),
  });

  const contactLine = [input.location, input.phone, input.email].filter(Boolean).join('  |  ');
  page.drawText(safeWinAnsi(contactLine).slice(0, 95), {
    x: margin,
    y: pageHeight - 70,
    size: 9,
    font: fontRegular,
    color: rgb(0.78, 0.88, 0.98),
  });

  y = pageHeight - bannerHeight - 24;

  const drawSectionHeading = (title: string) => {
    ensureSpace(30);
    y -= 6;
    page.drawRectangle({
      x: margin,
      y: y - 3,
      width: pageWidth - margin * 2,
      height: 18,
      color: rgb(0.94, 0.96, 0.99),
    });
    page.drawRectangle({
      x: margin,
      y: y - 3,
      width: 4,
      height: 18,
      color: primary,
    });
    page.drawText(safeWinAnsi(title).toUpperCase(), {
      x: margin + 10,
      y: y + 2,
      size: 9.5,
      font: fontBold,
      color: primary,
    });
    y -= 18;
  };

  const drawWrapped = (text: string, opts?: { bold?: boolean; size?: number; indent?: number; color?: typeof darkText; maxChars?: number }) => {
    const size = opts?.size ?? 9.5;
    const indent = opts?.indent ?? 0;
    const maxChars = opts?.maxChars ?? 92;
    const lines = wrapText(text, maxChars);
    for (const line of lines) {
      ensureSpace(size + 5);
      page.drawText(line, {
        x: margin + indent,
        y,
        size,
        font: opts?.bold ? fontBold : fontRegular,
        color: opts?.color ?? darkText,
      });
      y -= size + 4;
    }
  };

  if (input.exec) {
    const exec = input.exec;

    drawSectionHeading('About & Profile Overview');
    for (const p of exec.aboutParagraphs || []) {
      drawWrapped(p, { size: 9.5, maxChars: 94 });
      y -= 2;
    }
    if (exec.profileOverview) {
      drawWrapped(exec.profileOverview, { size: 9.5, color: mutedText, maxChars: 94 });
    }

    drawSectionHeading('Top Skills & Expertise');
    const skillsLine = (exec.topSkills || []).join('  |  ');
    drawWrapped(skillsLine, { size: 9.2, bold: true, color: primary, maxChars: 92 });

    drawSectionHeading(`Professional Experience (${(exec.experience || []).length})`);
    for (const ex of exec.experience || []) {
      ensureSpace(58);
      drawWrapped(`${ex.title}  -  ${ex.company}`, { bold: true, size: 10.5, maxChars: 86 });
      drawWrapped(`${ex.period} (${ex.duration})  |  ${ex.employmentType}  |  ${ex.location}`, {
        size: 8.8,
        color: mutedText,
        maxChars: 96,
      });
      for (const b of ex.bullets || []) {
        drawWrapped(`- ${b}`, { size: 9.2, indent: 8, maxChars: 90 });
      }
      const roleSkills = parseSkills(ex.skillsTag);
      if (roleSkills.length > 0) {
        drawWrapped(`Skills: ${roleSkills.join('  |  ')}`, {
          size: 8.5,
          bold: true,
          indent: 8,
          color: primary,
          maxChars: 92,
        });
      }
      y -= 6;
    }

    if (exec.education && exec.education.length > 0) {
      drawSectionHeading('Education');
      for (const ed of exec.education) {
        ensureSpace(34);
        drawWrapped(`${ed.institution}  -  ${ed.degree}`, { bold: true, size: 9.8, maxChars: 88 });
        if (ed.detail) {
          drawWrapped(ed.detail, { size: 8.8, color: mutedText, indent: 8, maxChars: 92 });
        }
        y -= 3;
      }
    }
  } else if (input.fallbackMarkdown) {
    for (const rawLine of input.fallbackMarkdown.split('\n')) {
      const t = rawLine.trim();
      if (!t) {
        y -= 5;
        continue;
      }
      if (t.startsWith('## ') || t.startsWith('### ')) {
        drawSectionHeading(t.replace(/^#{2,3}\s+/, ''));
      } else if (t.startsWith('# ')) {
        drawWrapped(t.slice(2), { bold: true, size: 12, color: primary, maxChars: 80 });
      } else {
        drawWrapped(t.replace(/\*\*/g, ''), { size: 9.5, maxChars: 94 });
      }
    }
  }

  const pdfBytes = await pdfDoc.save();
  const safeName = (input.fullName || 'Candidate').replace(/[^a-zA-Z0-9]+/g, '_');
  triggerBlobDownload(
    new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }),
    `${safeName}_${input.filePrefix}.pdf`
  );
}

export async function downloadResumeDocx(input: ResumeDownloadInput): Promise<void> {
  const colorHex = (input.primaryHex || '#0b2c54').replace('#', '').toUpperCase();
  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: (input.fullName || 'Candidate').toUpperCase(),
          bold: true,
          size: 36,
          color: colorHex,
        }),
      ],
      spacing: { after: 80 },
    })
  );

  if (input.exec?.headline) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: input.exec.headline, bold: true, size: 22, color: '334155' })],
        spacing: { after: 60 },
      })
    );
  }

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: [input.location, input.phone, input.email].filter(Boolean).join(' • '),
          size: 19,
          color: '64748B',
        }),
      ],
      spacing: { after: 200 },
    })
  );

  const addHeading = (title: string) => {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 22, color: colorHex })],
        spacing: { before: 180, after: 80 },
      })
    );
  };

  if (input.exec) {
    const exec = input.exec;
    addHeading('About & Profile Overview');
    for (const p of exec.aboutParagraphs || []) {
      children.push(new Paragraph({ children: [new TextRun({ text: p, size: 20 })], spacing: { after: 80 } }));
    }
    if (exec.profileOverview) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: exec.profileOverview, italics: true, size: 20, color: '334155' })],
          spacing: { after: 100 },
        })
      );
    }

    addHeading('Top Skills & Expertise');
    children.push(
      new Paragraph({
        children: [new TextRun({ text: (exec.topSkills || []).join(' • '), bold: true, size: 20, color: colorHex })],
        spacing: { after: 100 },
      })
    );

    addHeading(`Professional Experience (${(exec.experience || []).length})`);
    for (const ex of exec.experience || []) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${ex.title} — ${ex.company}`, bold: true, size: 22 }),
          ],
          spacing: { before: 120, after: 40 },
        })
      );
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `${ex.period} (${ex.duration}) • ${ex.employmentType} • ${ex.location}`,
              size: 18,
              color: '64748B',
            }),
          ],
          spacing: { after: 60 },
        })
      );
      for (const b of ex.bullets || []) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [new TextRun({ text: b, size: 20 })],
            spacing: { after: 40 },
          })
        );
      }
      const roleSkills = parseSkills(ex.skillsTag);
      if (roleSkills.length > 0) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: 'Highlighted Skills: ', bold: true, size: 18, color: colorHex }),
              new TextRun({ text: roleSkills.join(' • '), size: 18, color: colorHex }),
            ],
            spacing: { after: 80 },
          })
        );
      }
    }

    if (exec.education && exec.education.length > 0) {
      addHeading('Education');
      for (const ed of exec.education) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${ed.institution} — ${ed.degree}`, bold: true, size: 20 }),
            ],
            spacing: { after: 30 },
          })
        );
        if (ed.detail) {
          children.push(
            new Paragraph({
              children: [new TextRun({ text: ed.detail, size: 18, color: '64748B' })],
              spacing: { after: 80 },
            })
          );
        }
      }
    }
  } else if (input.fallbackMarkdown) {
    for (const rawLine of input.fallbackMarkdown.split('\n')) {
      const t = rawLine.trim();
      if (!t) continue;
      if (t.startsWith('## ') || t.startsWith('### ')) {
        addHeading(t.replace(/^#{2,3}\s+/, ''));
      } else {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: t.replace(/\*\*/g, ''), size: 20 })],
            spacing: { after: 60 },
          })
        );
      }
    }
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });
  const blob = await Packer.toBlob(doc);
  const safeName = (input.fullName || 'Candidate').replace(/[^a-zA-Z0-9]+/g, '_');
  triggerBlobDownload(blob, `${safeName}_${input.filePrefix}.docx`);
}
