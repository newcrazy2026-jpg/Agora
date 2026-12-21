import React, { useMemo, useState } from 'react';
import { Calendar, Download, Check } from 'lucide-react';
import { ArtistProfile, Song } from '../types';
import { MONTHS } from '../constants';

interface SpotifyStreamScreenshotCardProps {
  title: string;
  coverArt: string | null;
  songs: Song[];
  artist: ArtistProfile;
  topRightAction?: React.ReactNode;
}

interface TrackStreamRow {
  id: string;
  title: string;
  dailyStreams: number;
  change: number;
  pctChange: number;
  totalStreams: number;
}

function loadImageForCanvas(src?: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    const isRemoteHttp = /^https?:\/\//i.test(src) && !src.startsWith(window.location.origin);
    if (isRemoteHttp) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = async () => {
      if (isRemoteHttp) {
        try {
          const resp = await fetch(src, { mode: 'cors' });
          if (resp.ok) {
            const blob = await resp.blob();
            const objUrl = URL.createObjectURL(blob);
            const fallbackImg = new Image();
            fallbackImg.onload = () => {
              URL.revokeObjectURL(objUrl);
              resolve(fallbackImg);
            };
            fallbackImg.onerror = () => {
              URL.revokeObjectURL(objUrl);
              resolve(null);
            };
            fallbackImg.src = objUrl;
            return;
          }
        } catch {
          // Ignore CORS fetch error and fall back gracefully
        }
      }
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  focusTop = false
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = focusTop ? 0 : (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function truncateCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function wrapTitleLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [text];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(truncateCanvasText(ctx, word, maxWidth));
        current = '';
      }
      if (lines.length === maxLines - 1) break;
    }
  }
  if (lines.length < maxLines && current) {
    const remainingWords = words.slice(
      lines.join(' ').split(/\s+/).filter(Boolean).length
    );
    const tail = remainingWords.join(' ');
    lines.push(truncateCanvasText(ctx, tail || current, maxWidth));
  }
  return lines.slice(0, maxLines);
}

export const SpotifyStreamScreenshotCard: React.FC<SpotifyStreamScreenshotCardProps> = ({
  title,
  coverArt,
  songs,
  artist,
  topRightAction,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadedRecently, setDownloadedRecently] = useState(false);

  const formattedDate = useMemo(() => {
    const year = artist.currentYear || 2025;
    const month = typeof artist.currentMonth === 'number' ? artist.currentMonth : 0;
    const day = artist.currentDay || 1;
    const monthName = (MONTHS[month] || 'January').toUpperCase();
    const weekday = new Date(year, month, day)
      .toLocaleDateString('en-US', { weekday: 'long' })
      .toUpperCase();
    return `${monthName} ${day}, ${year} • ${weekday}`;
  }, [artist.currentYear, artist.currentMonth, artist.currentDay]);

  const { rows, totalDaily, totalPrev, totalChange, totalPct, totalAllTime, isAlbum } = useMemo(() => {
    const released = songs.filter((s) => s.status === 'Released');
    const sourceSongs = released.length > 0 ? released : songs;
    const sorted = [...sourceSongs].sort((a, b) => (a.trackNumber || 999) - (b.trackNumber || 999));

    let dailySum = 0;
    let prevSum = 0;
    let allTimeSum = 0;

    const computedRows: TrackStreamRow[] = sorted.map((s) => {
      const gains = s.dailyStreamGains || [];
      const daily = gains.length > 0 ? Math.max(0, gains[gains.length - 1] || 0) : 0;
      const prev = gains.length > 1 ? Math.max(0, gains[gains.length - 2] || 0) : 0;
      const diff = gains.length > 1 ? daily - prev : daily;
      const pct = prev > 0 ? ((daily - prev) / prev) * 100 : daily > 0 ? 100 : 0;
      const total = Math.max(0, s.streams || 0);

      dailySum += daily;
      prevSum += prev;
      allTimeSum += total;

      return {
        id: s.id,
        title: s.title,
        dailyStreams: daily,
        change: diff,
        pctChange: pct,
        totalStreams: total,
      };
    });

    const hasPrevDay = sorted.some((s) => (s.dailyStreamGains || []).length > 1);
    const aggChange = hasPrevDay ? dailySum - prevSum : dailySum;
    const aggPct =
      prevSum > 0 ? ((dailySum - prevSum) / prevSum) * 100 : dailySum > 0 ? 100 : 0;

    return {
      rows: computedRows,
      totalDaily: dailySum,
      totalPrev: prevSum,
      totalChange: aggChange,
      totalPct: aggPct,
      totalAllTime: allTimeSum,
      isAlbum: computedRows.length > 1,
    };
  }, [songs]);

  const formatSigned = (num: number) => {
    const rounded = Math.round(num);
    if (rounded > 0) return `+${rounded.toLocaleString('en-US')}`;
    if (rounded < 0) return rounded.toLocaleString('en-US');
    return '0';
  };

  const isPositive = totalPct >= 0;
  const heroArt = coverArt || artist.profilePic || '';
  const profileAvatar = artist.profilePic || coverArt || '';

  const handleDownloadPng = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const [heroImg, avatarImg] = await Promise.all([
        loadImageForCanvas(heroArt),
        loadImageForCanvas(profileAvatar),
      ]);

      const dpr = 2;
      const width = 980;
      const pad = 34;
      const posterW = 248;
      const rightX = pad + posterW + 28;
      const rightW = width - rightX - pad;

      const fontFamily =
        'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

      // Measure title lines to keep spacing tight
      const measureCanvas = document.createElement('canvas');
      const mCtx = measureCanvas.getContext('2d');
      let titleLines = [title];
      if (mCtx) {
        mCtx.font = `900 36px ${fontFamily}`;
        titleLines = wrapTitleLines(mCtx, title, rightW, 2);
      }

      const titleBlockH = titleLines.length * 42 + 42;
      const headerHeight = Math.max(296, titleBlockH + 196);
      const rowH = 44;
      const tableHeight = isAlbum ? 36 + 38 + rows.length * rowH + 50 : 0;
      const height = pad + headerHeight + tableHeight + pad;

      const canvas = document.createElement('canvas');
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.scale(dpr, dpr);

      // Outer rounded card background + emerald ambient glow
      drawRoundedRectPath(ctx, 0, 0, width, height, 24);
      ctx.fillStyle = '#0b0d0c';
      ctx.fill();
      ctx.save();
      ctx.clip();

      const glow1 = ctx.createRadialGradient(width * 0.62, height * 0.08, 10, width * 0.62, height * 0.08, width * 0.55);
      glow1.addColorStop(0, 'rgba(30,215,96,0.14)');
      glow1.addColorStop(1, 'rgba(30,215,96,0)');
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, width, height);

      const glow2 = ctx.createRadialGradient(width * 0.88, height * 0.34, 8, width * 0.88, height * 0.34, width * 0.38);
      glow2.addColorStop(0, 'rgba(30,215,96,0.10)');
      glow2.addColorStop(1, 'rgba(30,215,96,0)');
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, width, height);

      // Left vertical cover poster
      const posterY = pad;
      const posterH = headerHeight;
      ctx.save();
      drawRoundedRectPath(ctx, pad, posterY, posterW, posterH, 18);
      ctx.clip();
      ctx.fillStyle = '#18181b';
      ctx.fillRect(pad, posterY, posterW, posterH);
      if (heroImg) {
        drawCoverImage(ctx, heroImg, pad, posterY, posterW, posterH, false);
      }
      const vignette = ctx.createLinearGradient(0, posterY + posterH * 0.45, 0, posterY + posterH);
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(0,0,0,0.88)');
      ctx.fillStyle = vignette;
      ctx.fillRect(pad, posterY, posterW, posterH);

      // Artist name + green underline inside poster bottom-left
      ctx.font = `900 16px ${fontFamily}`;
      ctx.fillStyle = '#ffffff';
      const artistUpper = artist.name.toUpperCase();
      const artistText = truncateCanvasText(ctx, artistUpper, posterW - 32);
      const artistTextW = ctx.measureText(artistText).width;
      ctx.fillText(artistText, pad + 16, posterY + posterH - 22);
      ctx.fillStyle = '#1ed760';
      drawRoundedRectPath(ctx, pad + 16, posterY + posterH - 15, artistTextW, 3.5, 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      drawRoundedRectPath(ctx, pad, posterY, posterW, posterH, 18);
      ctx.stroke();

      // Right header title
      let curY = pad + 32;
      ctx.font = `900 36px ${fontFamily}`;
      ctx.fillStyle = '#ffffff';
      titleLines.forEach((line, i) => {
        ctx.fillText(line, rightX, curY + i * 42);
      });

      const underlineY = curY + (titleLines.length - 1) * 42 + 11;
      const titleLineGrad = ctx.createLinearGradient(rightX, 0, rightX + 190, 0);
      titleLineGrad.addColorStop(0, '#1ed760');
      titleLineGrad.addColorStop(1, 'rgba(30,215,96,0)');
      ctx.fillStyle = titleLineGrad;
      drawRoundedRectPath(ctx, rightX, underlineY, 190, 2.5, 2);
      ctx.fill();

      // Calendar icon + Date
      const dateY = underlineY + 24;
      ctx.strokeStyle = '#a1a1aa';
      ctx.lineWidth = 1.4;
      drawRoundedRectPath(ctx, rightX, dateY - 10, 12, 11, 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rightX, dateY - 6);
      ctx.lineTo(rightX + 12, dateY - 6);
      ctx.moveTo(rightX + 3.5, dateY - 12);
      ctx.lineTo(rightX + 3.5, dateY - 9.5);
      ctx.moveTo(rightX + 8.5, dateY - 12);
      ctx.lineTo(rightX + 8.5, dateY - 9.5);
      ctx.stroke();

      ctx.font = `600 12px ${fontFamily}`;
      ctx.fillStyle = '#a1a1aa';
      ctx.fillText(formattedDate, rightX + 19, dateY);

      // Metric Cards: Daily Streams + Change
      const cardsGap = 14;
      const topRowY = pad + headerHeight - 196;
      const topRowH = 92;
      const dailyCardW = Math.round((rightW - cardsGap) * 0.61);
      const changeCardX = rightX + dailyCardW + cardsGap;
      const changeCardW = rightW - dailyCardW - cardsGap;

      // Daily Streams Card
      drawRoundedRectPath(ctx, rightX, topRowY, dailyCardW, topRowH, 16);
      ctx.fillStyle = 'rgba(23,26,24,0.96)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `700 11px ${fontFamily}`;
      ctx.fillStyle = '#a1a1aa';
      ctx.fillText('DAILY STREAMS', rightX + 18, topRowY + 28);
      ctx.font = `900 36px ${fontFamily}`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(totalDaily.toLocaleString('en-US'), rightX + 18, topRowY + 70);

      // Change Card
      drawRoundedRectPath(ctx, changeCardX, topRowY, changeCardW, topRowH, 16);
      ctx.fillStyle = isPositive ? '#1ed760' : '#ef4444';
      ctx.fill();

      ctx.font = `700 11px ${fontFamily}`;
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fillText('CHANGE', changeCardX + 18, topRowY + 28);
      ctx.font = `900 28px ${fontFamily}`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(
        `${isPositive ? '↑' : '↓'} ${Math.abs(totalPct).toFixed(2)}%`,
        changeCardX + 18,
        topRowY + (isAlbum ? 66 : 61)
      );
      if (!isAlbum) {
        ctx.font = `700 12px ${fontFamily}`;
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.fillText(formatSigned(totalChange), changeCardX + 18, topRowY + 79);
      }

      // Total Streams Card
      const totalCardY = topRowY + topRowH + 14;
      const totalCardH = 90;
      ctx.save();
      drawRoundedRectPath(ctx, rightX, totalCardY, rightW, totalCardH, 16);
      ctx.fillStyle = 'rgba(23,26,24,0.96)';
      ctx.fill();
      ctx.clip();
      const totalGlow = ctx.createRadialGradient(
        rightX + rightW * 0.89,
        totalCardY + totalCardH / 2,
        6,
        rightX + rightW * 0.89,
        totalCardY + totalCardH / 2,
        150
      );
      totalGlow.addColorStop(0, 'rgba(30,215,96,0.22)');
      totalGlow.addColorStop(1, 'rgba(30,215,96,0)');
      ctx.fillStyle = totalGlow;
      ctx.fillRect(rightX, totalCardY, rightW, totalCardH);
      ctx.restore();

      drawRoundedRectPath(ctx, rightX, totalCardY, rightW, totalCardH, 16);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `700 11px ${fontFamily}`;
      ctx.fillStyle = '#a1a1aa';
      ctx.fillText('TOTAL STREAMS', rightX + 18, totalCardY + 28);
      ctx.font = `900 32px ${fontFamily}`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(totalAllTime.toLocaleString('en-US'), rightX + 18, totalCardY + 67);

      if (avatarImg) {
        const avR = 32;
        const avCx = rightX + rightW - 18 - avR;
        const avCy = totalCardY + totalCardH / 2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(avCx, avCy, avR, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        drawCoverImage(ctx, avatarImg, avCx - avR, avCy - avR, avR * 2, avR * 2, true);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(avCx, avCy, avR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(30,215,96,0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Multi-track Table for Albums/EPs
      if (isAlbum) {
        const tableTop = pad + headerHeight + 34;
        const colTrackX = pad + 34;
        const colDailyRight = width - pad - 335;
        const colChangeRight = width - pad - 235;
        const colPctRight = width - pad - 125;
        const colTotalRight = width - pad;

        ctx.font = `700 10.5px ${fontFamily}`;
        ctx.fillStyle = '#a1a1aa';
        ctx.textAlign = 'left';
        ctx.fillText('TRACK', colTrackX, tableTop);
        ctx.textAlign = 'right';
        ctx.fillText('DAILY STREAMS', colDailyRight, tableTop);
        ctx.fillText('CHANGE', colChangeRight, tableTop);
        ctx.fillText('% CHANGE', colPctRight, tableTop);
        ctx.fillText('TOTAL', colTotalRight, tableTop);

        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad, tableTop + 12);
        ctx.lineTo(width - pad, tableTop + 12);
        ctx.stroke();

        rows.forEach((row, idx) => {
          const rowTop = tableTop + 14 + idx * rowH;
          const rowMidY = rowTop + 26;
          const rowPos = row.pctChange >= 0;
          const hasPrev = totalPrev > 0 || row.change !== row.dailyStreams;

          ctx.textAlign = 'left';
          ctx.font = `500 12px ${fontFamily}`;
          ctx.fillStyle = '#71717a';
          ctx.fillText(String(idx + 1), pad + 4, rowMidY);

          ctx.font = `700 13.5px ${fontFamily}`;
          ctx.fillStyle = '#ffffff';
          const trackMaxW = colDailyRight - colTrackX - 90;
          ctx.fillText(truncateCanvasText(ctx, row.title, trackMaxW), colTrackX, rowMidY);

          ctx.textAlign = 'right';
          ctx.font = `600 13.5px ${fontFamily}`;
          ctx.fillStyle = '#f4f4f5';
          ctx.fillText(row.dailyStreams.toLocaleString('en-US'), colDailyRight, rowMidY);

          ctx.fillStyle =
            row.change > 0 ? '#1ed760' : row.change < 0 ? '#f87171' : '#a1a1aa';
          ctx.fillText(
            hasPrev || row.change > 0 ? formatSigned(row.change) : '0',
            colChangeRight,
            rowMidY
          );

          ctx.font = `700 12.5px ${fontFamily}`;
          ctx.fillStyle = rowPos ? '#1ed760' : '#f87171';
          ctx.fillText(
            `${rowPos ? '↑' : '↓'} ${Math.abs(row.pctChange).toFixed(2)}%`,
            colPctRight,
            rowMidY - 3
          );

          // Tiny dot & bar underneath % Change
          const barW = 54;
          const barX = colPctRight - barW;
          const barY = rowMidY + 5;
          ctx.fillStyle = 'rgba(255,255,255,0.1)';
          drawRoundedRectPath(ctx, barX, barY, barW, 2, 1);
          ctx.fill();
          const fillRatio = Math.min(1, Math.max(0.08, (Math.abs(row.pctChange) * 4) / 100));
          ctx.fillStyle = rowPos ? '#1ed760' : '#f87171';
          drawRoundedRectPath(ctx, barX, barY, barW * fillRatio, 2, 1);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(barX + 2.5, barY + 1, 2.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = `600 13.5px ${fontFamily}`;
          ctx.fillStyle = '#f4f4f5';
          ctx.fillText(row.totalStreams.toLocaleString('en-US'), colTotalRight, rowMidY);

          if (idx < rows.length - 1) {
            ctx.strokeStyle = 'rgba(255,255,255,0.05)';
            ctx.beginPath();
            ctx.moveTo(pad, rowTop + rowH);
            ctx.lineTo(width - pad, rowTop + rowH);
            ctx.stroke();
          }
        });

        // TOTAL Footer Row
        const footerTop = tableTop + 14 + rows.length * rowH + 6;
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.moveTo(pad, footerTop);
        ctx.lineTo(width - pad, footerTop);
        ctx.stroke();

        const footerMidY = footerTop + 26;
        ctx.textAlign = 'left';
        ctx.font = `700 12.5px ${fontFamily}`;
        ctx.fillStyle = '#e4e4e7';
        ctx.fillText('TOTAL', colTrackX, footerMidY);

        ctx.textAlign = 'right';
        ctx.font = `700 13.5px ${fontFamily}`;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(totalDaily.toLocaleString('en-US'), colDailyRight, footerMidY);

        ctx.fillStyle =
          totalChange > 0 ? '#1ed760' : totalChange < 0 ? '#f87171' : '#a1a1aa';
        ctx.fillText(formatSigned(totalChange), colChangeRight, footerMidY);

        ctx.font = `700 12.5px ${fontFamily}`;
        ctx.fillStyle = isPositive ? '#1ed760' : '#f87171';
        ctx.fillText(
          `${isPositive ? '↑' : '↓'} ${Math.abs(totalPct).toFixed(2)}%`,
          colPctRight,
          footerMidY - 3
        );
        const fBarW = 54;
        const fBarX = colPctRight - fBarW;
        const fBarY = footerMidY + 5;
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        drawRoundedRectPath(ctx, fBarX, fBarY, fBarW, 2, 1);
        ctx.fill();
        const fFill = Math.min(1, Math.max(0.08, (Math.abs(totalPct) * 4) / 100));
        ctx.fillStyle = isPositive ? '#1ed760' : '#f87171';
        drawRoundedRectPath(ctx, fBarX, fBarY, fBarW * fFill, 2, 1);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(fBarX + 2.5, fBarY + 1, 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = `700 13.5px ${fontFamily}`;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(totalAllTime.toLocaleString('en-US'), colTotalRight, footerMidY);
      }

      ctx.restore();

      // Subtle outer border
      drawRoundedRectPath(ctx, 0.5, 0.5, width - 1, height - 1, 24);
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      ctx.stroke();

      const safeFileBase =
        `${artist.name}-${title}`
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'spotify-streams';

      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeFileBase}-spotify-streams.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setDownloadedRecently(true);
        setTimeout(() => setDownloadedRecently(false), 2000);
      }
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="w-full space-y-2.5">
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={isDownloading}
          className="px-3.5 py-1.5 rounded-full bg-[#1ed760] hover:bg-[#22e067] active:scale-95 disabled:opacity-60 text-black text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg transition-all cursor-pointer"
        >
          {downloadedRecently ? <Check size={13} /> : <Download size={13} />}
          <span>{isDownloading ? 'Rendering...' : downloadedRecently ? 'Downloaded' : 'Download PNG'}</span>
        </button>
        {topRightAction}
      </div>

      <div
        className="w-full rounded-[22px] bg-[#0b0d0c] text-white border border-white/10 shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden relative select-none"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 45% at 62% 8%, rgba(30,215,96,0.13), transparent 70%), radial-gradient(ellipse 40% 35% at 88% 36%, rgba(30,215,96,0.10), transparent 70%)',
        }}
      >
        <div className="p-3.5">
          {/* Top Hero Layout */}
          <div className="flex flex-col items-stretch gap-3.5">
            {/* Vertical Cover Poster */}
            <div className="w-full shrink-0 rounded-2xl overflow-hidden bg-zinc-900 relative shadow-2xl border border-white/10 aspect-[4/3]">
              {heroArt ? (
                <img
                  src={heroArt}
                  alt={title}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full bg-zinc-800 flex items-center justify-center text-zinc-500 text-xs font-bold uppercase tracking-widest">
                  No Cover
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none" />
              <div className="absolute bottom-3 left-3.5 right-3.5">
                <div className="inline-block max-w-full">
                  <p className="text-sm font-black uppercase tracking-wide text-white truncate drop-shadow">
                    {artist.name}
                  </p>
                  <div className="h-[3px] w-full bg-[#1ed760] rounded-full mt-0.5 shadow-[0_0_8px_rgba(30,215,96,0.6)]" />
                </div>
              </div>
            </div>

            {/* Header + Metric Cards */}
            <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
              <div>
                <h2 className="text-xl font-black tracking-tight text-white leading-[1.1] break-words">
                  {title}
                </h2>
                <div className="h-[2px] w-32 bg-gradient-to-r from-[#1ed760] to-transparent mt-1.5 rounded-full" />
                <div className="flex items-center gap-1.5 mt-2 text-zinc-400">
                  <Calendar size={12} className="shrink-0 text-zinc-400" />
                  <span className="text-[10px] font-semibold tracking-wider uppercase truncate">
                    {formattedDate}
                  </span>
                </div>
              </div>

              {/* Daily Streams + Change Cards */}
              <div className="grid grid-cols-[1.4fr_1fr] gap-2.5">
                <div className="bg-[#171a18]/95 border border-white/[0.06] rounded-2xl px-3 py-2.5 flex flex-col justify-center">
                  <span className="text-[9px] font-bold tracking-[0.08em] uppercase text-zinc-400 mb-0.5">
                    DAILY STREAMS
                  </span>
                  <span className="text-xl font-black tracking-tight text-white tabular-nums leading-none">
                    {totalDaily.toLocaleString('en-US')}
                  </span>
                </div>

                <div
                  className={`rounded-2xl px-3 py-2.5 flex flex-col justify-center shadow-lg ${
                    isPositive
                      ? 'bg-[#1ed760] text-white shadow-[#1ed760]/20'
                      : 'bg-[#ef4444] text-white shadow-red-500/20'
                  }`}
                >
                  <span className="text-[9px] font-bold tracking-[0.08em] uppercase text-white/95 mb-0.5">
                    CHANGE
                  </span>
                  <div className="flex items-center gap-1 text-lg font-black tracking-tight tabular-nums leading-none">
                    <span>{isPositive ? '↑' : '↓'}</span>
                    <span>{Math.abs(totalPct).toFixed(2)}%</span>
                  </div>
                  {!isAlbum && (
                    <span className="text-[10px] font-bold text-white/95 tabular-nums mt-1 leading-none">
                      {formatSigned(totalChange)}
                    </span>
                  )}
                </div>
              </div>

              {/* Total Streams Card with Circular Artist Avatar */}
              <div
                className="bg-[#171a18]/95 border border-white/[0.06] rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5 relative overflow-hidden"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 89% 50%, rgba(30,215,96,0.22), transparent 52%)',
                }}
              >
                <div className="min-w-0">
                  <span className="text-[9px] font-bold tracking-[0.08em] uppercase text-zinc-400 block mb-0.5">
                    TOTAL STREAMS
                  </span>
                  <span className="text-xl font-black tracking-tight text-white tabular-nums leading-none block truncate">
                    {totalAllTime.toLocaleString('en-US')}
                  </span>
                </div>

                {profileAvatar && (
                  <div className="w-12 h-12 rounded-full overflow-hidden border border-[#1ed760]/40 shadow-[0_0_24px_rgba(30,215,96,0.3)] shrink-0 bg-zinc-800">
                    <img
                      src={profileAvatar}
                      alt={artist.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Album / EP Multi-Track Breakdown Table */}
          {isAlbum && (
            <div className="mt-4 overflow-x-auto no-scrollbar">
              <div className="min-w-[540px]">
                {/* Table Header */}
                <div className="grid grid-cols-[24px_minmax(150px,1.9fr)_105px_80px_90px_105px] items-center gap-2 pb-2 border-b border-white/[0.08] text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  <div />
                  <div>TRACK</div>
                  <div className="text-right">DAILY STREAMS</div>
                  <div className="text-right">CHANGE</div>
                  <div className="text-right">% CHANGE</div>
                  <div className="text-right">TOTAL</div>
                </div>

                {/* Track Rows */}
                <div className="divide-y divide-white/[0.05]">
                  {rows.map((row, idx) => {
                    const rowPos = row.pctChange >= 0;
                    const barPct = Math.min(100, Math.max(8, Math.abs(row.pctChange) * 4));
                    const hasPrev = totalPrev > 0 || row.change !== row.dailyStreams;
                    return (
                      <div
                        key={row.id}
                        className="grid grid-cols-[24px_minmax(150px,1.9fr)_105px_80px_90px_105px] items-center gap-2 py-2.5 text-xs sm:text-[13px]"
                      >
                        <div className="text-zinc-500 font-medium tabular-nums text-xs">
                          {idx + 1}
                        </div>
                        <div className="font-bold text-white truncate pr-2" title={row.title}>
                          {row.title}
                        </div>
                        <div className="text-right font-semibold text-zinc-100 tabular-nums">
                          {row.dailyStreams.toLocaleString('en-US')}
                        </div>
                        <div
                          className={`text-right font-semibold tabular-nums ${
                            row.change > 0
                              ? 'text-[#1ed760]'
                              : row.change < 0
                              ? 'text-red-400'
                              : 'text-zinc-400'
                          }`}
                        >
                          {hasPrev || row.change > 0 ? formatSigned(row.change) : '0'}
                        </div>
                        <div className="flex flex-col items-end">
                          <span
                            className={`font-bold text-xs tabular-nums leading-tight ${
                              rowPos ? 'text-[#1ed760]' : 'text-red-400'
                            }`}
                          >
                            {rowPos ? '↑' : '↓'} {Math.abs(row.pctChange).toFixed(2)}%
                          </span>
                          <div className="w-12 h-[2px] bg-white/10 rounded-full mt-1 relative">
                            <div
                              className={`h-full rounded-full ${
                                rowPos ? 'bg-[#1ed760]' : 'bg-red-400'
                              }`}
                              style={{ width: `${barPct}%` }}
                            />
                            <div
                              className={`w-1.5 h-1.5 rounded-full absolute top-1/2 -translate-y-1/2 left-0 ${
                                rowPos ? 'bg-[#1ed760]' : 'bg-red-400'
                              }`}
                            />
                          </div>
                        </div>
                        <div className="text-right font-semibold text-zinc-100 tabular-nums">
                          {row.totalStreams.toLocaleString('en-US')}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* TOTAL Footer Row */}
                <div className="grid grid-cols-[24px_minmax(150px,1.9fr)_105px_80px_90px_105px] items-center gap-2 pt-3 pb-1 border-t border-white/15 text-xs sm:text-[13px] font-bold">
                  <div />
                  <div className="uppercase tracking-wider text-zinc-200 text-xs">TOTAL</div>
                  <div className="text-right text-white tabular-nums">
                    {totalDaily.toLocaleString('en-US')}
                  </div>
                  <div
                    className={`text-right tabular-nums ${
                      totalChange > 0
                        ? 'text-[#1ed760]'
                        : totalChange < 0
                        ? 'text-red-400'
                        : 'text-zinc-400'
                    }`}
                  >
                    {formatSigned(totalChange)}
                  </div>
                  <div className="flex flex-col items-end">
                    <span
                      className={`font-bold text-xs tabular-nums leading-tight ${
                        isPositive ? 'text-[#1ed760]' : 'text-red-400'
                      }`}
                    >
                      {isPositive ? '↑' : '↓'} {Math.abs(totalPct).toFixed(2)}%
                    </span>
                    <div className="w-12 h-[2px] bg-white/10 rounded-full mt-1 relative">
                      <div
                        className={`h-full rounded-full ${
                          isPositive ? 'bg-[#1ed760]' : 'bg-red-400'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(8, Math.abs(totalPct) * 4))}%`,
                        }}
                      />
                      <div
                        className={`w-1.5 h-1.5 rounded-full absolute top-1/2 -translate-y-1/2 left-0 ${
                          isPositive ? 'bg-[#1ed760]' : 'bg-red-400'
                        }`}
                      />
                    </div>
                  </div>
                  <div className="text-right text-white tabular-nums">
                    {totalAllTime.toLocaleString('en-US')}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SpotifyStreamScreenshotCard;
