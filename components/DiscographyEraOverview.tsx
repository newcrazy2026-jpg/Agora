import React, { useMemo, useState } from 'react';
import { ArtistProfile, ReleaseType, Song } from '../types';
import { MONTHS } from '../constants';
import {
  Download,
  Check,
  Award,
  Disc3,
  Music2,
  Sparkles,
  TrendingUp,
  Palette,
} from 'lucide-react';

export interface EraOverviewProps {
  artist: ArtistProfile;
}

type EraMode = 'projects' | 'singles';
type PosterThemeId = 'auto' | 'cotton_candy' | 'prism_cream' | 'obsidian_gold' | 'midnight_chrome';

interface PosterPalette {
  id: PosterThemeId;
  name: string;
  bg: string;
  bgGradient: string;
  surface: string;
  borderOuter: string;
  borderInner: string;
  accent: string;
  accentSoft: string;
  titleColor: string;
  headingColor: string;
  textColor: string;
  mutedColor: string;
  winColor: string;
  isDark: boolean;
}

const POSTER_THEMES: Record<Exclude<PosterThemeId, 'auto'>, PosterPalette> = {
  cotton_candy: {
    id: 'cotton_candy',
    name: 'Dream Pop',
    bg: '#B89AA8',
    bgGradient: 'linear-gradient(155deg, #C7A4B5 0%, #9E8AA8 52%, #8C8BB5 100%)',
    surface: 'rgba(255, 255, 255, 0.14)',
    borderOuter: '#2563EB',
    borderInner: 'rgba(255, 255, 255, 0.45)',
    accent: '#F472B6',
    accentSoft: 'rgba(244, 114, 182, 0.22)',
    titleColor: '#FFFFFF',
    headingColor: '#FFFFFF',
    textColor: '#F8FAFC',
    mutedColor: 'rgba(255, 255, 255, 0.78)',
    winColor: '#FEF08A',
    isDark: true,
  },
  prism_cream: {
    id: 'prism_cream',
    name: 'Prism Cream',
    bg: '#C9BEA4',
    bgGradient: 'linear-gradient(160deg, #D5CAB1 0%, #C2B59B 55%, #B5A78A 100%)',
    surface: 'rgba(255, 255, 255, 0.24)',
    borderOuter: '#8B7D5B',
    borderInner: 'rgba(255, 255, 255, 0.55)',
    accent: '#7C683E',
    accentSoft: 'rgba(124, 104, 62, 0.16)',
    titleColor: '#231F16',
    headingColor: '#1E1B13',
    textColor: '#2E281C',
    mutedColor: '#5B513D',
    winColor: '#7C4D00',
    isDark: false,
  },
  obsidian_gold: {
    id: 'obsidian_gold',
    name: 'Obsidian Gold',
    bg: '#121316',
    bgGradient: 'linear-gradient(155deg, #1A1B20 0%, #101114 55%, #17140E 100%)',
    surface: 'rgba(255, 255, 255, 0.04)',
    borderOuter: '#D4AF37',
    borderInner: 'rgba(212, 175, 55, 0.35)',
    accent: '#E5C158',
    accentSoft: 'rgba(212, 175, 55, 0.16)',
    titleColor: '#FFFFFF',
    headingColor: '#E5C158',
    textColor: '#E4E4E7',
    mutedColor: '#A1A1AA',
    winColor: '#FDE047',
    isDark: true,
  },
  midnight_chrome: {
    id: 'midnight_chrome',
    name: 'Chrome Editorial',
    bg: '#151923',
    bgGradient: 'linear-gradient(155deg, #1E2538 0%, #131824 55%, #0F172A 100%)',
    surface: 'rgba(255, 255, 255, 0.06)',
    borderOuter: '#38BDF8',
    borderInner: 'rgba(148, 163, 184, 0.35)',
    accent: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.18)',
    titleColor: '#F8FAFC',
    headingColor: '#7DD3FC',
    textColor: '#E2E8F0',
    mutedColor: '#94A3B8',
    winColor: '#FDE68A',
    isDark: true,
  },
};

const deterministicHash = (seed: string): number => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
};

const normalizeTitle = (s: string | undefined | null): string =>
  (s || '').trim().toLowerCase();

const stripDeluxeSuffix = (title: string): string =>
  title
    .replace(/\s*[\(\[-]\s*(deluxe|re-?up|expanded|complete|platinum|super deluxe).*$/i, '')
    .replace(/\s+(deluxe|re-?up)\s*(edition|version)?$/i, '')
    .trim();

const formatCompact = (num: number): string => {
  if (!num || num < 0) return '0';
  if (num >= 1000000000) return `${(num / 1000000000).toFixed(1).replace(/\.0$/, '')}B`;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return Math.floor(num).toLocaleString();
};

const getRiaaLabel = (units: number): string | null => {
  if (units >= 10000000) return 'Diamond';
  if (units >= 2000000) return `${Math.floor(units / 1000000)}x Multi-Platinum`;
  if (units >= 1000000) return 'Platinum';
  if (units >= 500000) return 'Gold';
  return null;
};

interface SingleRunEntry {
  songId: string;
  title: string;
  peak: number | null;
  woc: number;
  ukPeak: number | null;
  isPromo: boolean;
  cert: string | null;
}

interface AwardSummaryLine {
  show: string;
  category: string;
  workTitle: string;
  year: number;
  isWinner: boolean;
}

interface EraAlbumOverview {
  id: string;
  title: string;
  releaseType: 'Album' | 'EP';
  coverArt: string | null;
  releaseDateLabel: string;
  releaseYear: number;
  sortVal: number;
  genre: string;
  standardTracks: Song[];
  deluxeTracks: Song[];
  singlesRun: SingleRunEntry[];
  bb200Peak: number | null;
  bb200Woc: number;
  ukAlbumsPeak: number | null;
  ukAlbumsWoc: number;
  totalStreams: number;
  totalUnits: number;
  certification: string | null;
  grammys: AwardSummaryLine[];
  otherAwards: AwardSummaryLine[];
}

interface EraSingleOverview {
  id: string;
  song: Song;
  title: string;
  coverArt: string | null;
  releaseDateLabel: string;
  sortVal: number;
  genre: string;
  parentAlbum: string | null;
  hot100Peak: number | null;
  hot100Woc: number;
  hot100Debut: number | null;
  ukPeak: number | null;
  ukWoc: number;
  globalPeak: number | null;
  canadianPeak: number | null;
  totalStreams: number;
  totalUnits: number;
  pureSales: number;
  certification: string | null;
  versions: string[];
  grammys: AwardSummaryLine[];
  otherAwards: AwardSummaryLine[];
}

// Canvas helpers (matching SpotifyStreamScreenshotCard pattern for CORS safety)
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
          // ignore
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
  h: number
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
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapCanvasText(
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
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        let cut = word;
        while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
          cut = cut.slice(0, -1);
        }
        lines.push(`${cut}…`);
        current = '';
      }
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && current) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

export const DiscographyEraOverview: React.FC<EraOverviewProps> = ({ artist }) => {
  const [mode, setMode] = useState<EraMode>('projects');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedSingleId, setSelectedSingleId] = useState<string>('');
  const [themeChoice, setThemeChoice] = useState<PosterThemeId>('auto');
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadedRecently, setDownloadedRecently] = useState(false);

  // Chart lookup helpers across entire career history (live-updating!)
  const chartStats = useMemo(() => {
    const songHot100 = new Map<string, { peak: number; woc: number; debut: number }>();
    const songUk = new Map<string, { peak: number; woc: number }>();
    const songGlobal = new Map<string, { peak: number }>();
    const songCanada = new Map<string, { peak: number }>();

    const scanSongHistory = (
      history: ArtistProfile['billboardHistory'] | undefined,
      target: Map<string, { peak: number; woc: number; debut: number }>
    ) => {
      (history || []).forEach((wk) => {
        (wk.entries || []).forEach((entry) => {
          if (!entry.isPlayer) return;
          const keys = [entry.songId, normalizeTitle(entry.title)].filter(Boolean);
          keys.forEach((k) => {
            const cur = target.get(k);
            const entryPeak = entry.peak || entry.rank;
            const entryWoc = entry.weeksOnChart || 1;
            const entryDebut = entry.debutPosition || entry.rank;
            if (!cur) {
              target.set(k, { peak: entryPeak, woc: entryWoc, debut: entryDebut });
            } else {
              target.set(k, {
                peak: Math.min(cur.peak, entryPeak, entry.rank),
                woc: Math.max(cur.woc, entryWoc),
                debut: cur.debut,
              });
            }
          });
        });
      });
    };

    scanSongHistory(artist.billboardHistory, songHot100);

    (artist.ukSinglesHistory || []).forEach((wk) => {
      (wk.entries || []).forEach((entry) => {
        if (!entry.isPlayer) return;
        const keys = [entry.songId, normalizeTitle(entry.title)].filter(Boolean);
        keys.forEach((k) => {
          const cur = songUk.get(k);
          const entryPeak = entry.peak || entry.rank;
          const entryWoc = entry.weeksOnChart || 1;
          if (!cur) songUk.set(k, { peak: entryPeak, woc: entryWoc });
          else songUk.set(k, { peak: Math.min(cur.peak, entryPeak, entry.rank), woc: Math.max(cur.woc, entryWoc) });
        });
      });
    });

    (artist.billboardGlobalHistory || []).forEach((wk) => {
      (wk.entries || []).forEach((entry) => {
        if (!entry.isPlayer) return;
        [entry.songId, normalizeTitle(entry.title)].filter(Boolean).forEach((k) => {
          const cur = songGlobal.get(k);
          const p = entry.peak || entry.rank;
          if (!cur || p < cur.peak) songGlobal.set(k, { peak: p });
        });
      });
    });

    (artist.canadianHot100History || []).forEach((wk) => {
      (wk.entries || []).forEach((entry) => {
        if (!entry.isPlayer) return;
        [entry.songId, normalizeTitle(entry.title)].filter(Boolean).forEach((k) => {
          const cur = songCanada.get(k);
          const p = entry.peak || entry.rank;
          if (!cur || p < cur.peak) songCanada.set(k, { peak: p });
        });
      });
    });

    const albumBb200 = new Map<string, { peak: number; woc: number }>();
    (artist.billboard200History || []).forEach((wk) => {
      (wk.entries || []).forEach((entry) => {
        if (!entry.isPlayer) return;
        const k = normalizeTitle(entry.title);
        if (!k) return;
        const cur = albumBb200.get(k);
        const p = entry.peak || entry.rank;
        const w = entry.weeksOnChart || 1;
        if (!cur) albumBb200.set(k, { peak: p, woc: w });
        else albumBb200.set(k, { peak: Math.min(cur.peak, p, entry.rank), woc: Math.max(cur.woc, w) });
      });
    });

    const albumUk = new Map<string, { peak: number; woc: number }>();
    (artist.ukAlbumsHistory || []).forEach((wk) => {
      (wk.entries || []).forEach((entry) => {
        if (!entry.isPlayer) return;
        const k = normalizeTitle(entry.title);
        if (!k) return;
        const cur = albumUk.get(k);
        const p = entry.peak || entry.rank;
        const w = entry.weeksOnChart || 1;
        if (!cur) albumUk.set(k, { peak: p, woc: w });
        else albumUk.set(k, { peak: Math.min(cur.peak, p, entry.rank), woc: Math.max(cur.woc, w) });
      });
    });

    return { songHot100, songUk, songGlobal, songCanada, albumBb200, albumUk };
  }, [
    artist.billboardHistory,
    artist.ukSinglesHistory,
    artist.billboardGlobalHistory,
    artist.canadianHot100History,
    artist.billboard200History,
    artist.ukAlbumsHistory,
  ]);

  // Build live Albums & EPs Era Overviews
  const albumOverviews: EraAlbumOverview[] = useMemo(() => {
    const songs = (artist.songs || []).filter((s) => s.status === 'Released');
    const grouped = new Map<string, Song[]>();

    // First count how many tracks per projectTitle
    const countByProj = new Map<string, number>();
    songs.forEach((s) => {
      if (s.projectTitle) {
        const key = normalizeTitle(s.projectTitle);
        countByProj.set(key, (countByProj.get(key) || 0) + 1);
      }
    });

    songs.forEach((s) => {
      if (!s.projectTitle) return;
      const rawKey = normalizeTitle(s.projectTitle);
      const isProjectType =
        s.releaseType === ReleaseType.ALBUM ||
        s.releaseType === ReleaseType.EP ||
        s.releaseType === ReleaseType.DELUXE ||
        s.releaseType === ReleaseType.RE_UP ||
        s.releaseType === ReleaseType.MIXTAPE ||
        s.releaseType === ReleaseType.COLLAB_ALBUM ||
        s.releaseType === ReleaseType.LIVE_ALBUM ||
        s.releaseType === ReleaseType.COMPILATION ||
        (countByProj.get(rawKey) || 0) > 1;

      if (!isProjectType) return;
      const baseNormalized = normalizeTitle(stripDeluxeSuffix(s.projectTitle));
      const existing = grouped.get(baseNormalized) || [];
      existing.push(s);
      grouped.set(baseNormalized, existing);
    });

    const list: EraAlbumOverview[] = [];

    grouped.forEach((projSongs, baseKey) => {
      if (projSongs.length <= 1) return;

      // Pick canonical non-deluxe title if available
      const primarySong =
        projSongs.find(
          (s) =>
            s.releaseType !== ReleaseType.DELUXE &&
            s.releaseType !== ReleaseType.RE_UP &&
            !s.isBonusTrack
        ) || projSongs[0];

      const displayTitle = stripDeluxeSuffix(primarySong.projectTitle || primarySong.title);
      const isEp =
        projSongs.every((s) => s.releaseType === ReleaseType.EP) ||
        (primarySong.releaseType === ReleaseType.EP && projSongs.length <= 7);

      const standardTracks: Song[] = [];
      const deluxeTracks: Song[] = [];

      const baseDateVal = primarySong.releaseDate
        ? primarySong.releaseDate.year * 10000 +
          primarySong.releaseDate.month * 100 +
          primarySong.releaseDate.day
        : 0;

      projSongs
        .slice()
        .sort((a, b) => (a.trackNumber || 999) - (b.trackNumber || 999))
        .forEach((s) => {
          const isDel =
            s.isBonusTrack ||
            s.releaseType === ReleaseType.DELUXE ||
            s.releaseType === ReleaseType.RE_UP ||
            normalizeTitle(s.projectTitle) !== baseKey;
          if (isDel) deluxeTracks.push(s);
          else standardTracks.push(s);
        });

      // Singles Run: songs marked wasSingle, SINGLE, ALBUM_SINGLE, or postReleaseSingleDate
      const singleTracks = projSongs.filter(
        (s) =>
          s.wasSingle ||
          s.releaseType === ReleaseType.SINGLE ||
          s.releaseType === ReleaseType.ALBUM_SINGLE ||
          !!s.postReleaseSingleDate
      );

      const singlesRun: SingleRunEntry[] = singleTracks
        .slice()
        .sort((a, b) => {
          const dA = a.postReleaseSingleDate || a.originalReleaseDate || a.releaseDate;
          const dB = b.postReleaseSingleDate || b.originalReleaseDate || b.releaseDate;
          const vA = dA ? dA.year * 10000 + dA.month * 100 + dA.day : 0;
          const vB = dB ? dB.year * 10000 + dB.month * 100 + dB.day : 0;
          return vA - vB;
        })
        .map((s) => {
          const h100 =
            chartStats.songHot100.get(s.id) ||
            chartStats.songHot100.get(normalizeTitle(s.title));
          const uk =
            chartStats.songUk.get(s.id) ||
            chartStats.songUk.get(normalizeTitle(s.title));
          const sUnits =
            (s.sales || 0) +
            (s.itunesSales || 0) +
            Math.floor((s.streams || 0) / 1500);
          return {
            songId: s.id,
            title: s.title,
            peak: h100?.peak ?? null,
            woc: h100?.woc ?? 0,
            ukPeak: uk?.peak ?? null,
            isPromo: !!s.isBonusTrack && !s.wasSingle,
            cert: getRiaaLabel(sUnits),
          };
        });

      // Billboard 200 & UK Albums stats (checking both base and deluxe titles)
      const possibleAlbumKeys = Array.from(
        new Set(projSongs.map((s) => normalizeTitle(s.projectTitle)).concat([baseKey]))
      );
      let bb200Peak: number | null = null;
      let bb200Woc = 0;
      let ukAlbumsPeak: number | null = null;
      let ukAlbumsWoc = 0;

      possibleAlbumKeys.forEach((ak) => {
        const b = chartStats.albumBb200.get(ak);
        if (b) {
          bb200Peak = bb200Peak === null ? b.peak : Math.min(bb200Peak, b.peak);
          bb200Woc = Math.max(bb200Woc, b.woc);
        }
        const u = chartStats.albumUk.get(ak);
        if (u) {
          ukAlbumsPeak = ukAlbumsPeak === null ? u.peak : Math.min(ukAlbumsPeak, u.peak);
          ukAlbumsWoc = Math.max(ukAlbumsWoc, u.woc);
        }
      });

      const totalStreams = projSongs.reduce(
        (sum, s) =>
          sum +
          (s.streams || 0) +
          (s.appleMusicStreams || 0) +
          (s.youtubeMusicStreams || 0) +
          (s.amazonMusicStreams || 0) +
          (s.soundCloudStreams || 0),
        0
      );
      const totalUnits = projSongs.reduce(
        (sum, s) =>
          sum +
          (s.sales || 0) +
          (s.itunesSales || 0) +
          Math.floor((s.streams || 0) / 1500),
        0
      );

      // Grammys & Awards tied to the album OR any track on the album
      const eraTitleSet = new Set<string>([
        baseKey,
        normalizeTitle(displayTitle),
        ...possibleAlbumKeys,
        ...projSongs.map((s) => normalizeTitle(s.title)),
      ]);

      const grammys: AwardSummaryLine[] = [];
      const seenGrammy = new Set<string>();
      (artist.grammyHistory || []).forEach((g) => {
        const wNorm = normalizeTitle(g.workTitle);
        if (eraTitleSet.has(wNorm) || possibleAlbumKeys.some((ak) => ak && wNorm.includes(ak))) {
          const uniq = `${g.year}-${g.category}-${g.workTitle}`;
          if (seenGrammy.has(uniq)) return;
          seenGrammy.add(uniq);
          grammys.push({
            show: 'Grammys',
            category: g.category,
            workTitle: g.workTitle,
            year: g.year,
            isWinner: g.isWinner,
          });
        }
      });

      const otherAwards: AwardSummaryLine[] = [];
      const collectOther = (
        arr: { year: number; category: string; workTitle: string; isWinner: boolean }[] | undefined,
        showName: string
      ) => {
        (arr || []).forEach((a) => {
          const wNorm = normalizeTitle(a.workTitle);
          if (eraTitleSet.has(wNorm) || possibleAlbumKeys.some((ak) => ak && wNorm.includes(ak))) {
            otherAwards.push({
              show: showName,
              category: a.category,
              workTitle: a.workTitle,
              year: a.year,
              isWinner: a.isWinner,
            });
          }
        });
      };
      collectOther(artist.vmaHistory, 'VMAs');
      collectOther(artist.bbmaHistory, 'BBMAs');
      collectOther(artist.amaHistory, 'AMAs');
      collectOther(artist.britHistory, 'BRITs');
      collectOther(artist.mamaHistory, 'MAMA');

      const relDate = primarySong.releaseDate;
      const releaseDateLabel = relDate
        ? `${MONTHS[relDate.month]} ${relDate.day}, ${relDate.year}`
        : 'Released';

      list.push({
        id: `era-${baseKey}`,
        title: displayTitle,
        releaseType: isEp ? 'EP' : 'Album',
        coverArt: primarySong.coverArt || primarySong.originalCoverArt || null,
        releaseDateLabel,
        releaseYear: relDate?.year || artist.currentYear,
        sortVal: baseDateVal,
        genre: primarySong.genre,
        standardTracks,
        deluxeTracks,
        singlesRun,
        bb200Peak,
        bb200Woc,
        ukAlbumsPeak,
        ukAlbumsWoc,
        totalStreams,
        totalUnits,
        certification: getRiaaLabel(totalUnits),
        grammys: grammys.sort((a, b) => Number(b.isWinner) - Number(a.isWinner) || a.year - b.year),
        otherAwards: otherAwards.sort((a, b) => Number(b.isWinner) - Number(a.isWinner) || a.year - b.year),
      });
    });

    return list.sort((a, b) => b.sortVal - a.sortVal);
  }, [artist, chartStats]);

  // Build live Singles Overview list
  const singleOverviews: EraSingleOverview[] = useMemo(() => {
    const released = (artist.songs || []).filter((s) => s.status === 'Released');
    const items: EraSingleOverview[] = [];

    released.forEach((s) => {
      if (!s.wasSingle && s.releaseType !== ReleaseType.SINGLE && s.releaseType !== ReleaseType.ALBUM_SINGLE) {
        return;
      }
      const relDate = s.originalReleaseDate || s.releaseDate;
      const sortVal = relDate ? relDate.year * 10000 + relDate.month * 100 + relDate.day : 0;
      const h100 = chartStats.songHot100.get(s.id) || chartStats.songHot100.get(normalizeTitle(s.title));
      const uk = chartStats.songUk.get(s.id) || chartStats.songUk.get(normalizeTitle(s.title));
      const global = chartStats.songGlobal.get(s.id) || chartStats.songGlobal.get(normalizeTitle(s.title));
      const can = chartStats.songCanada.get(s.id) || chartStats.songCanada.get(normalizeTitle(s.title));

      const totalStreams =
        (s.streams || 0) +
        (s.appleMusicStreams || 0) +
        (s.youtubeMusicStreams || 0) +
        (s.amazonMusicStreams || 0) +
        (s.soundCloudStreams || 0);
      const pureSales = (s.sales || 0) + (s.itunesSales || 0);
      const totalUnits = pureSales + Math.floor((s.streams || 0) / 1500);

      const versions = ['Original Version'];
      (s.remixVersions || []).forEach((rv) => {
        versions.push(`${rv.versionType}${rv.featuredArtist ? ` (feat. ${rv.featuredArtist})` : ''}`);
      });

      const titleNorm = normalizeTitle(s.title);
      const grammys: AwardSummaryLine[] = (artist.grammyHistory || [])
        .filter((g) => normalizeTitle(g.workTitle) === titleNorm)
        .map((g) => ({
          show: 'Grammys',
          category: g.category,
          workTitle: g.workTitle,
          year: g.year,
          isWinner: g.isWinner,
        }))
        .sort((a, b) => Number(b.isWinner) - Number(a.isWinner));

      const otherAwards: AwardSummaryLine[] = [];
      const addOther = (
        arr: { year: number; category: string; workTitle: string; isWinner: boolean }[] | undefined,
        showName: string
      ) => {
        (arr || []).forEach((a) => {
          if (normalizeTitle(a.workTitle) === titleNorm) {
            otherAwards.push({
              show: showName,
              category: a.category,
              workTitle: a.workTitle,
              year: a.year,
              isWinner: a.isWinner,
            });
          }
        });
      };
      addOther(artist.vmaHistory, 'VMAs');
      addOther(artist.bbmaHistory, 'BBMAs');
      addOther(artist.amaHistory, 'AMAs');
      addOther(artist.britHistory, 'BRITs');
      addOther(artist.mamaHistory, 'MAMA');

      items.push({
        id: s.id,
        song: s,
        title: s.title,
        coverArt: s.originalCoverArt || s.coverArt || null,
        releaseDateLabel: relDate ? `${MONTHS[relDate.month]} ${relDate.day}, ${relDate.year}` : 'Released',
        sortVal,
        genre: s.genre,
        parentAlbum: s.projectTitle ? stripDeluxeSuffix(s.projectTitle) : null,
        hot100Peak: h100?.peak ?? null,
        hot100Woc: h100?.woc ?? 0,
        hot100Debut: h100?.debut ?? null,
        ukPeak: uk?.peak ?? null,
        ukWoc: uk?.woc ?? 0,
        globalPeak: global?.peak ?? null,
        canadianPeak: can?.peak ?? null,
        totalStreams,
        totalUnits,
        pureSales,
        certification: getRiaaLabel(totalUnits),
        versions,
        grammys,
        otherAwards,
      });
    });

    return items.sort((a, b) => b.sortVal - a.sortVal);
  }, [artist, chartStats]);

  const activeAlbum =
    albumOverviews.find((a) => a.id === selectedProjectId) || albumOverviews[0] || null;
  const activeSingle =
    singleOverviews.find((s) => s.id === selectedSingleId) || singleOverviews[0] || null;

  const activeTitleForTheme =
    mode === 'projects' ? activeAlbum?.title || 'Era' : activeSingle?.title || 'Single';

  const palette: PosterPalette = useMemo(() => {
    if (themeChoice !== 'auto') return POSTER_THEMES[themeChoice];
    const keys = Object.keys(POSTER_THEMES) as Exclude<PosterThemeId, 'auto'>[];
    const pick = keys[deterministicHash(activeTitleForTheme) % keys.length];
    return POSTER_THEMES[pick];
  }, [themeChoice, activeTitleForTheme]);

  // High-Res PNG Download Renderer (updates live with exact current data!)
  const handleDownloadPoster = async () => {
    if (isDownloading) return;
    if (mode === 'projects' && !activeAlbum) return;
    if (mode === 'singles' && !activeSingle) return;

    setIsDownloading(true);
    try {
      const coverSrc = mode === 'projects' ? activeAlbum?.coverArt : activeSingle?.coverArt;
      const coverImg = await loadImageForCanvas(coverSrc);

      const dpr = 2;
      const width = 920;
      const outerMargin = 28;
      const innerPad = 42;
      const colGap = 38;
      const leftX = outerMargin + innerPad;
      const colW = Math.floor((width - (outerMargin + innerPad) * 2 - colGap) / 2);
      const rightX = leftX + colW + colGap;

      const fontSans =
        '"Plus Jakarta Sans", Inter, ui-sans-serif, system-ui, -apple-system, sans-serif';
      const fontSerif = '"Playfair Display", Georgia, serif';

      // Build left & right structured sections dynamically so height is exact
      type LineItem = { text: string; color?: string; bold?: boolean; indent?: number };
      type Block = { heading: string; lines: LineItem[] };

      const leftBlocks: Block[] = [];
      const rightBlocks: Block[] = [];

      if (mode === 'projects' && activeAlbum) {
        leftBlocks.push({
          heading: 'Tracklist',
          lines:
            activeAlbum.standardTracks.length > 0
              ? activeAlbum.standardTracks.map((tr, i) => ({
                  text: `${String(i + 1).padStart(2, '0')}. ${tr.title}`,
                }))
              : [{ text: 'No standard tracks found', color: palette.mutedColor }],
        });

        if (activeAlbum.deluxeTracks.length > 0) {
          leftBlocks.push({
            heading: 'Deluxe',
            lines: activeAlbum.deluxeTracks.map((tr, i) => ({
              text: `${String(activeAlbum.standardTracks.length + i + 1).padStart(2, '0')}. ${tr.title}`,
            })),
          });
        }

        leftBlocks.push({
          heading: 'Era Totals',
          lines: [
            { text: `Global Streams: ${formatCompact(activeAlbum.totalStreams)}`, bold: true },
            { text: `Total Units: ${formatCompact(activeAlbum.totalUnits)}` },
            ...(activeAlbum.certification
              ? [{ text: `RIAA: ${activeAlbum.certification}`, color: palette.winColor, bold: true }]
              : []),
          ],
        });

        rightBlocks.push({
          heading: 'Singles Run',
          lines:
            activeAlbum.singlesRun.length > 0
              ? activeAlbum.singlesRun.map((sr) => ({
                  text: `${sr.peak ? `#${sr.peak}` : '—'} ${sr.title}${sr.isPromo ? ' (promo)' : ''}${sr.cert ? ` · ${sr.cert}` : ''}`,
                  bold: sr.peak === 1,
                }))
              : [{ text: 'No official singles charted yet', color: palette.mutedColor }],
        });

        const chartLines: LineItem[] = [];
        chartLines.push({
          text: activeAlbum.bb200Peak
            ? `Billboard 200: #${activeAlbum.bb200Peak} (${activeAlbum.bb200Woc} woc)`
            : 'Billboard 200: Not Charted Yet',
          bold: activeAlbum.bb200Peak === 1,
        });
        if (activeAlbum.ukAlbumsPeak) {
          chartLines.push({
            text: `UK Official Albums: #${activeAlbum.ukAlbumsPeak} (${activeAlbum.ukAlbumsWoc} woc)`,
          });
        }
        rightBlocks.push({ heading: 'Album Charts', lines: chartLines });

        const grammyLines: LineItem[] = [];
        const wins = activeAlbum.grammys.filter((g) => g.isWinner);
        const noms = activeAlbum.grammys.filter((g) => !g.isWinner);
        wins.forEach((w) =>
          grammyLines.push({
            text: `WIN: ${w.category} (${w.workTitle}, ${w.year})`,
            color: palette.winColor,
            bold: true,
          })
        );
        noms.forEach((n) =>
          grammyLines.push({
            text: `Nom: ${n.category} (${n.workTitle}, ${n.year})`,
            color: palette.mutedColor,
          })
        );
        if (grammyLines.length === 0) {
          grammyLines.push({
            text: 'No Grammy nominations recorded yet',
            color: palette.mutedColor,
          });
        }
        rightBlocks.push({ heading: 'Grammys', lines: grammyLines });

        if (activeAlbum.otherAwards.length > 0) {
          rightBlocks.push({
            heading: 'Major Awards',
            lines: activeAlbum.otherAwards.slice(0, 6).map((a) => ({
              text: `${a.isWinner ? 'WIN' : 'Nom'}: ${a.show} · ${a.category} (${a.year})`,
              color: a.isWinner ? palette.winColor : palette.mutedColor,
              bold: a.isWinner,
            })),
          });
        }
      } else if (mode === 'singles' && activeSingle) {
        leftBlocks.push({
          heading: 'Versions & Credits',
          lines: [
            ...activeSingle.versions.map((v, i) => ({
              text: `${String(i + 1).padStart(2, '0')}. ${v}`,
              bold: i === 0,
            })),
            ...(activeSingle.song.featuredArtists && activeSingle.song.featuredArtists.length > 0
              ? [{ text: `Featuring: ${activeSingle.song.featuredArtists.join(', ')}` }]
              : []),
            { text: `Duration: ${activeSingle.song.duration || '3:00'} · ${activeSingle.genre}` },
          ],
        });

        leftBlocks.push({
          heading: 'Commercial Totals',
          lines: [
            { text: `Global Streams: ${formatCompact(activeSingle.totalStreams)}`, bold: true },
            { text: `Total Units: ${formatCompact(activeSingle.totalUnits)}` },
            { text: `Pure / iTunes Sales: ${formatCompact(activeSingle.pureSales)}` },
            ...(activeSingle.certification
              ? [{ text: `RIAA: ${activeSingle.certification}`, color: palette.winColor, bold: true }]
              : []),
          ],
        });

        const chartLines: LineItem[] = [
          {
            text: activeSingle.hot100Peak
              ? `Billboard Hot 100: #${activeSingle.hot100Peak} (${activeSingle.hot100Woc} woc${activeSingle.hot100Debut ? `, debut #${activeSingle.hot100Debut}` : ''})`
              : 'Billboard Hot 100: Not Charted Yet',
            bold: activeSingle.hot100Peak === 1,
          },
        ];
        if (activeSingle.ukPeak) {
          chartLines.push({
            text: `UK Official Singles: #${activeSingle.ukPeak} (${activeSingle.ukWoc} woc)`,
          });
        }
        if (activeSingle.globalPeak) {
          chartLines.push({ text: `Billboard Global 200: #${activeSingle.globalPeak}` });
        }
        if (activeSingle.canadianPeak) {
          chartLines.push({ text: `Canadian Hot 100: #${activeSingle.canadianPeak}` });
        }
        rightBlocks.push({ heading: 'Chart Run', lines: chartLines });

        const grammyLines: LineItem[] = [];
        activeSingle.grammys.forEach((g) =>
          grammyLines.push({
            text: `${g.isWinner ? 'WIN' : 'Nom'}: ${g.category} (${g.year})`,
            color: g.isWinner ? palette.winColor : palette.mutedColor,
            bold: g.isWinner,
          })
        );
        if (grammyLines.length === 0) {
          grammyLines.push({
            text: 'No Grammy nominations recorded yet',
            color: palette.mutedColor,
          });
        }
        rightBlocks.push({ heading: 'Grammys', lines: grammyLines });

        if (activeSingle.otherAwards.length > 0) {
          rightBlocks.push({
            heading: 'Major Awards',
            lines: activeSingle.otherAwards.slice(0, 6).map((a) => ({
              text: `${a.isWinner ? 'WIN' : 'Nom'}: ${a.show} · ${a.category} (${a.year})`,
              color: a.isWinner ? palette.winColor : palette.mutedColor,
              bold: a.isWinner,
            })),
          });
        }
      }

      // Measure required height
      const mCanvas = document.createElement('canvas');
      const mCtx = mCanvas.getContext('2d')!;
      mCtx.font = `500 17px ${fontSans}`;

      const calcBlockHeight = (blocks: Block[]) => {
        let total = 0;
        blocks.forEach((blk) => {
          total += 40; // heading
          blk.lines.forEach((ln) => {
            const wrapped = wrapCanvasText(mCtx, ln.text, colW - 8, 3);
            total += wrapped.length * 25 + 4;
          });
          total += 22;
        });
        return total;
      };

      const heroH = 265;
      const bodyStartY = outerMargin + innerPad + heroH + 34;
      const leftH = calcBlockHeight(leftBlocks);
      const rightH = calcBlockHeight(rightBlocks);
      const contentBottom = bodyStartY + Math.max(leftH, rightH) + 52;
      const height = Math.max(960, contentBottom + outerMargin + innerPad);

      const canvas = document.createElement('canvas');
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);

      // Background
      const bgGrad = ctx.createLinearGradient(0, 0, width * 0.7, height);
      if (palette.id === 'cotton_candy') {
        bgGrad.addColorStop(0, '#C7A4B5');
        bgGrad.addColorStop(0.55, '#9E8AA8');
        bgGrad.addColorStop(1, '#8C8BB5');
      } else if (palette.id === 'prism_cream') {
        bgGrad.addColorStop(0, '#D5CAB1');
        bgGrad.addColorStop(0.55, '#C2B59B');
        bgGrad.addColorStop(1, '#B5A78A');
      } else if (palette.id === 'obsidian_gold') {
        bgGrad.addColorStop(0, '#1A1B20');
        bgGrad.addColorStop(0.55, '#101114');
        bgGrad.addColorStop(1, '#19150E');
      } else {
        bgGrad.addColorStop(0, '#1E2538');
        bgGrad.addColorStop(0.55, '#131824');
        bgGrad.addColorStop(1, '#0F172A');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Refined double-rule archival border + corner accents (elevated upgrade!)
      ctx.strokeStyle = palette.borderOuter;
      ctx.lineWidth = 4;
      drawRoundedRectPath(ctx, outerMargin, outerMargin, width - outerMargin * 2, height - outerMargin * 2, 16);
      ctx.stroke();

      ctx.strokeStyle = palette.borderInner;
      ctx.lineWidth = 1.25;
      drawRoundedRectPath(
        ctx,
        outerMargin + 10,
        outerMargin + 10,
        width - (outerMargin + 10) * 2,
        height - (outerMargin + 10) * 2,
        10
      );
      ctx.stroke();

      // Hero Cover Artwork
      const artSize = 240;
      const artX = leftX;
      const artY = outerMargin + innerPad;
      ctx.save();
      drawRoundedRectPath(ctx, artX, artY, artSize, artSize, 10);
      ctx.clip();
      ctx.fillStyle = palette.isDark ? '#27272A' : '#E5E7EB';
      ctx.fillRect(artX, artY, artSize, artSize);
      if (coverImg) {
        drawCoverImage(ctx, coverImg, artX, artY, artSize, artSize);
      }
      ctx.restore();

      ctx.strokeStyle = palette.borderInner;
      ctx.lineWidth = 1.5;
      drawRoundedRectPath(ctx, artX, artY, artSize, artSize, 10);
      ctx.stroke();

      // Hero Right Title & Era Emblem
      const heroRightX = rightX;
      const heroTitle = mode === 'projects' ? activeAlbum!.title : activeSingle!.title;
      const heroSub =
        mode === 'projects'
          ? `${artist.name} · ${activeAlbum!.releaseType} · ${activeAlbum!.releaseDateLabel}`
          : `${artist.name} · Single · ${activeSingle!.releaseDateLabel}`;

      ctx.font = `800 13px ${fontSans}`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(
        mode === 'projects' ? 'OFFICIAL ERA OVERVIEW' : 'OFFICIAL SINGLE RUN',
        heroRightX,
        artY + 34
      );

      ctx.font = `900 44px ${fontSerif}`;
      ctx.fillStyle = palette.titleColor;
      const titleLines = wrapCanvasText(ctx, heroTitle, colW, 3);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, heroRightX, artY + 86 + idx * 48);
      });

      const subY = artY + 96 + (titleLines.length - 1) * 48 + 20;
      ctx.font = `600 15px ${fontSans}`;
      ctx.fillStyle = palette.mutedColor;
      const subLines = wrapCanvasText(ctx, heroSub, colW, 2);
      subLines.forEach((line, idx) => {
        ctx.fillText(line, heroRightX, subY + idx * 21);
      });

      const certVal = mode === 'projects' ? activeAlbum!.certification : activeSingle!.certification;
      if (certVal) {
        const badgeY = subY + subLines.length * 21 + 14;
        ctx.fillStyle = palette.accentSoft;
        drawRoundedRectPath(ctx, heroRightX, badgeY, 210, 30, 6);
        ctx.fill();
        ctx.font = `800 12px ${fontSans}`;
        ctx.fillStyle = palette.winColor;
        ctx.fillText(`RIAA ${certVal.toUpperCase()}`, heroRightX + 12, badgeY + 19);
      }

      // Horizontal Divider below Hero
      ctx.strokeStyle = palette.borderInner;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(leftX, bodyStartY - 18);
      ctx.lineTo(width - outerMargin - innerPad, bodyStartY - 18);
      ctx.stroke();

      // Render Two Columns
      const renderColumn = (blocks: Block[], x: number) => {
        let curY = bodyStartY + 10;
        blocks.forEach((blk) => {
          ctx.font = `800 20px ${fontSans}`;
          ctx.fillStyle = palette.headingColor;
          ctx.fillText(blk.heading, x, curY);
          const headingW = Math.min(colW, ctx.measureText(blk.heading).width);
          ctx.fillStyle = palette.accent;
          ctx.fillRect(x, curY + 6, headingW, 2.5);
          curY += 36;

          blk.lines.forEach((ln) => {
            ctx.font = `${ln.bold ? 700 : 500} 16.5px ${fontSans}`;
            ctx.fillStyle = ln.color || palette.textColor;
            const wrapped = wrapCanvasText(ctx, ln.text, colW - 8, 3);
            wrapped.forEach((wLine) => {
              ctx.fillText(wLine, x, curY);
              curY += 24;
            });
            curY += 3;
          });
          curY += 20;
        });
      };

      renderColumn(leftBlocks, leftX);
      renderColumn(rightBlocks, rightX);

      // Bottom Archive Stamp
      ctx.font = `700 11px ${fontSans}`;
      ctx.fillStyle = palette.mutedColor;
      ctx.fillText(
        `${artist.name.toUpperCase()} DISCOGRAPHY ARCHIVE · UPDATED ${MONTHS[artist.currentMonth].toUpperCase()} ${artist.currentDay}, ${artist.currentYear}`,
        leftX,
        height - outerMargin - 24
      );

      const safeFile = `${artist.name}-${heroTitle}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeFile || 'era'}-overview.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setDownloadedRecently(true);
        setTimeout(() => setDownloadedRecently(false), 2200);
      }
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-4 pb-12 animate-in fade-in duration-300">
      {/* Sub-navigation: Albums & EPs vs Singles + Theme & Download */}
      <div className="bg-zinc-950/80 border border-white/10 rounded-2xl p-3 space-y-3">
        <div className="grid grid-cols-2 gap-1.5 bg-black/60 p-1 rounded-xl border border-white/10">
          <button
            type="button"
            onClick={() => setMode('projects')}
            className={`py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
              mode === 'projects'
                ? 'bg-white text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Albums &amp; EPs ({albumOverviews.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('singles')}
            className={`py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
              mode === 'singles'
                ? 'bg-white text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Singles ({singleOverviews.length})
          </button>
        </div>

        {/* Selector & Actions */}
        <div className="flex flex-col gap-2">
          {mode === 'projects' && albumOverviews.length > 0 && (
            <select
              value={activeAlbum?.id || ''}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              aria-label="Select Album or EP"
              className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:border-white/40 cursor-pointer"
            >
              {albumOverviews.map((alb) => (
                <option key={alb.id} value={alb.id}>
                  {alb.title} ({alb.releaseType} · {alb.releaseYear})
                </option>
              ))}
            </select>
          )}

          {mode === 'singles' && singleOverviews.length > 0 && (
            <select
              value={activeSingle?.id || ''}
              onChange={(e) => setSelectedSingleId(e.target.value)}
              aria-label="Select Single"
              className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:border-white/40 cursor-pointer"
            >
              {singleOverviews.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} {s.parentAlbum ? `(${s.parentAlbum})` : '(Standalone)'}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Palette size={13} className="text-zinc-400 shrink-0" />
              <select
                value={themeChoice}
                onChange={(e) => setThemeChoice(e.target.value as PosterThemeId)}
                aria-label="Poster color theme"
                className="bg-zinc-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-zinc-200 outline-none cursor-pointer"
              >
                <option value="auto">Theme: Auto-Match</option>
                <option value="cotton_candy">Theme: Dream Pop</option>
                <option value="prism_cream">Theme: Prism Cream</option>
                <option value="obsidian_gold">Theme: Obsidian Gold</option>
                <option value="midnight_chrome">Theme: Chrome Editorial</option>
              </select>
            </div>

            {((mode === 'projects' && activeAlbum) || (mode === 'singles' && activeSingle)) && (
              <button
                type="button"
                onClick={handleDownloadPoster}
                disabled={isDownloading}
                className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-zinc-200 active:scale-95 disabled:opacity-60 text-black text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg transition-all cursor-pointer shrink-0"
              >
                {downloadedRecently ? <Check size={13} /> : <Download size={13} />}
                <span>
                  {isDownloading
                    ? 'Exporting...'
                    : downloadedRecently
                    ? 'Saved PNG'
                    : 'Download PNG'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty States */}
      {mode === 'projects' && !activeAlbum && (
        <div className="py-16 px-5 text-center border border-dashed border-white/15 rounded-2xl bg-zinc-950/60 space-y-2">
          <Disc3 size={28} className="mx-auto text-zinc-600" />
          <p className="text-xs font-black uppercase tracking-widest text-zinc-400">
            No Released Albums or EPs Yet
          </p>
          <p className="text-[11px] text-zinc-500">
            Release an Album or EP to generate its live Era Overview poster.
          </p>
        </div>
      )}

      {mode === 'singles' && !activeSingle && (
        <div className="py-16 px-5 text-center border border-dashed border-white/15 rounded-2xl bg-zinc-950/60 space-y-2">
          <Music2 size={28} className="mx-auto text-zinc-600" />
          <p className="text-xs font-black uppercase tracking-widest text-zinc-400">
            No Released Singles Yet
          </p>
          <p className="text-[11px] text-zinc-500">
            Release a single to generate its live Single Run overview poster.
          </p>
        </div>
      )}

      {/* ==================== ELEVATED ERA POSTER (ALBUMS & EPS) ==================== */}
      {mode === 'projects' && activeAlbum && (
        <div
          className="rounded-2xl p-2.5 shadow-2xl transition-all"
          style={{
            background: palette.bgGradient,
            border: `3px solid ${palette.borderOuter}`,
          }}
        >
          <div
            className="rounded-xl p-4 space-y-5"
            style={{
              border: `1px solid ${palette.borderInner}`,
              color: palette.textColor,
            }}
          >
            {/* Top Hero */}
            <div className="flex items-center gap-3.5 pb-4" style={{ borderBottom: `1px solid ${palette.borderInner}` }}>
              <div
                className="w-24 h-24 rounded-lg overflow-hidden shrink-0 shadow-xl bg-zinc-900"
                style={{ border: `1.5px solid ${palette.borderInner}` }}
              >
                {activeAlbum.coverArt ? (
                  <img
                    src={activeAlbum.coverArt}
                    alt={activeAlbum.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center opacity-40">
                    <Disc3 size={28} />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <p
                  className="text-[9px] font-black uppercase tracking-[0.2em]"
                  style={{ color: palette.accent }}
                >
                  Official Era Overview
                </p>
                <h2
                  className="text-2xl font-serif font-black tracking-tight leading-[1.08] break-words"
                  style={{ color: palette.titleColor }}
                >
                  {activeAlbum.title}
                </h2>
                <p className="text-[11px] font-semibold truncate" style={{ color: palette.mutedColor }}>
                  {artist.name} · {activeAlbum.releaseType} · {activeAlbum.releaseDateLabel}
                </p>
                {activeAlbum.certification && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider mt-1"
                    style={{
                      backgroundColor: palette.accentSoft,
                      color: palette.winColor,
                    }}
                  >
                    <Award size={10} /> RIAA {activeAlbum.certification}
                  </span>
                )}
              </div>
            </div>

            {/* Two-Column Era Breakdown (Mirrors & Elevates the Reference Pic) */}
            <div className="grid grid-cols-2 gap-4 items-start">
              {/* LEFT COLUMN: Tracklist + Deluxe + Totals */}
              <div className="space-y-4 min-w-0">
                <div className="space-y-1.5">
                  <h3
                    className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                    style={{
                      color: palette.headingColor,
                      borderBottom: `2px solid ${palette.accent}`,
                    }}
                  >
                    Tracklist
                  </h3>
                  <div className="space-y-1">
                    {activeAlbum.standardTracks.map((tr, i) => (
                      <p
                        key={tr.id}
                        className="text-[11.5px] leading-snug font-medium truncate"
                        title={tr.title}
                      >
                        <span className="opacity-60 font-mono text-[10px] mr-1">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        {tr.title}
                      </p>
                    ))}
                  </div>
                </div>

                {activeAlbum.deluxeTracks.length > 0 && (
                  <div className="space-y-1.5">
                    <h3
                      className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                      style={{
                        color: palette.headingColor,
                        borderBottom: `2px solid ${palette.accent}`,
                      }}
                    >
                      Deluxe
                    </h3>
                    <div className="space-y-1">
                      {activeAlbum.deluxeTracks.map((tr, i) => (
                        <p
                          key={tr.id}
                          className="text-[11.5px] leading-snug font-medium truncate"
                          title={tr.title}
                        >
                          <span className="opacity-60 font-mono text-[10px] mr-1">
                            {String(activeAlbum.standardTracks.length + i + 1).padStart(2, '0')}
                          </span>
                          {tr.title}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                <div
                  className="rounded-lg p-2.5 space-y-1"
                  style={{ backgroundColor: palette.surface }}
                >
                  <p
                    className="text-[9px] font-black uppercase tracking-wider"
                    style={{ color: palette.mutedColor }}
                  >
                    Era Commercials
                  </p>
                  <p className="text-[11px] font-bold tabular-nums">
                    {formatCompact(activeAlbum.totalStreams)} Streams
                  </p>
                  <p className="text-[11px] font-semibold tabular-nums" style={{ color: palette.mutedColor }}>
                    {formatCompact(activeAlbum.totalUnits)} Total Units
                  </p>
                </div>
              </div>

              {/* RIGHT COLUMN: Singles Run + Billboard 200 + Grammys */}
              <div className="space-y-4 min-w-0">
                <div className="space-y-1.5">
                  <h3
                    className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                    style={{
                      color: palette.headingColor,
                      borderBottom: `2px solid ${palette.accent}`,
                    }}
                  >
                    Singles Run
                  </h3>
                  {activeAlbum.singlesRun.length > 0 ? (
                    <div className="space-y-1">
                      {activeAlbum.singlesRun.map((sr) => (
                        <p key={sr.songId} className="text-[11.5px] leading-snug break-words">
                          <span
                            className="font-extrabold tabular-nums mr-1"
                            style={{ color: sr.peak === 1 ? palette.winColor : palette.headingColor }}
                          >
                            {sr.peak ? `#${sr.peak}` : '—'}
                          </span>
                          <span className="font-medium">{sr.title}</span>
                          {sr.isPromo && (
                            <span className="text-[10px] opacity-75"> (promo)</span>
                          )}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] italic" style={{ color: palette.mutedColor }}>
                      No singles charted yet
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <h3
                    className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                    style={{
                      color: palette.headingColor,
                      borderBottom: `2px solid ${palette.accent}`,
                    }}
                  >
                    Billboard 200
                  </h3>
                  <p className="text-[12px] font-extrabold tabular-nums">
                    {activeAlbum.bb200Peak
                      ? `#${activeAlbum.bb200Peak} (${activeAlbum.bb200Woc} woc)`
                      : 'Not charted yet'}
                  </p>
                  {activeAlbum.ukAlbumsPeak && (
                    <p className="text-[11px] font-semibold tabular-nums" style={{ color: palette.mutedColor }}>
                      UK Albums: #{activeAlbum.ukAlbumsPeak} ({activeAlbum.ukAlbumsWoc} woc)
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <h3
                    className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                    style={{
                      color: palette.headingColor,
                      borderBottom: `2px solid ${palette.accent}`,
                    }}
                  >
                    Grammys
                  </h3>
                  {activeAlbum.grammys.length > 0 ? (
                    <div className="space-y-1.5">
                      {activeAlbum.grammys.map((g, idx) => (
                        <p
                          key={`${g.category}-${idx}`}
                          className="text-[11px] leading-snug"
                          style={{
                            color: g.isWinner ? palette.winColor : palette.mutedColor,
                            fontWeight: g.isWinner ? 700 : 500,
                          }}
                        >
                          {g.isWinner ? 'WIN' : 'Nom'}: {g.category} ({g.workTitle}, {g.year})
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] italic" style={{ color: palette.mutedColor }}>
                      No nominations yet
                    </p>
                  )}
                </div>

                {activeAlbum.otherAwards.length > 0 && (
                  <div className="space-y-1">
                    <h3
                      className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                      style={{
                        color: palette.headingColor,
                        borderBottom: `2px solid ${palette.accent}`,
                      }}
                    >
                      Awards
                    </h3>
                    {activeAlbum.otherAwards.slice(0, 5).map((a, idx) => (
                      <p
                        key={`${a.show}-${idx}`}
                        className="text-[10.5px] leading-snug"
                        style={{
                          color: a.isWinner ? palette.winColor : palette.mutedColor,
                          fontWeight: a.isWinner ? 700 : 500,
                        }}
                      >
                        {a.isWinner ? 'WIN' : 'Nom'}: {a.show} · {a.category} ({a.year})
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div
              className="pt-3 flex items-center justify-between text-[9px] font-bold uppercase tracking-widest"
              style={{
                borderTop: `1px solid ${palette.borderInner}`,
                color: palette.mutedColor,
              }}
            >
              <span>Live Era Archive · {artist.name}</span>
              <span className="tabular-nums">
                {MONTHS[artist.currentMonth].slice(0, 3)} {artist.currentDay}, {artist.currentYear}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ELEVATED SINGLE RUN POSTER (SINGLES VERSION) ==================== */}
      {mode === 'singles' && activeSingle && (
        <div
          className="rounded-2xl p-2.5 shadow-2xl transition-all"
          style={{
            background: palette.bgGradient,
            border: `3px solid ${palette.borderOuter}`,
          }}
        >
          <div
            className="rounded-xl p-4 space-y-5"
            style={{
              border: `1px solid ${palette.borderInner}`,
              color: palette.textColor,
            }}
          >
            {/* Top Hero */}
            <div className="flex items-center gap-3.5 pb-4" style={{ borderBottom: `1px solid ${palette.borderInner}` }}>
              <div
                className="w-24 h-24 rounded-lg overflow-hidden shrink-0 shadow-xl bg-zinc-900"
                style={{ border: `1.5px solid ${palette.borderInner}` }}
              >
                {activeSingle.coverArt ? (
                  <img
                    src={activeSingle.coverArt}
                    alt={activeSingle.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center opacity-40">
                    <Music2 size={28} />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <p
                  className="text-[9px] font-black uppercase tracking-[0.2em]"
                  style={{ color: palette.accent }}
                >
                  Official Single Overview
                </p>
                <h2
                  className="text-2xl font-serif font-black tracking-tight leading-[1.08] break-words"
                  style={{ color: palette.titleColor }}
                >
                  {activeSingle.title}
                </h2>
                <p className="text-[11px] font-semibold truncate" style={{ color: palette.mutedColor }}>
                  {artist.name} · {activeSingle.parentAlbum ? `From "${activeSingle.parentAlbum}"` : 'Standalone Single'}
                </p>
                <p className="text-[10px] font-medium" style={{ color: palette.mutedColor }}>
                  {activeSingle.releaseDateLabel} · {activeSingle.genre}
                </p>
                {activeSingle.certification && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider mt-1"
                    style={{
                      backgroundColor: palette.accentSoft,
                      color: palette.winColor,
                    }}
                  >
                    <Award size={10} /> RIAA {activeSingle.certification}
                  </span>
                )}
              </div>
            </div>

            {/* Two-Column Single Breakdown */}
            <div className="grid grid-cols-2 gap-4 items-start">
              {/* LEFT COLUMN: Versions + Commercial Totals */}
              <div className="space-y-4 min-w-0">
                <div className="space-y-1.5">
                  <h3
                    className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                    style={{
                      color: palette.headingColor,
                      borderBottom: `2px solid ${palette.accent}`,
                    }}
                  >
                    Versions
                  </h3>
                  <div className="space-y-1">
                    {activeSingle.versions.map((ver, i) => (
                      <p key={ver + i} className="text-[11.5px] leading-snug font-medium break-words">
                        <span className="opacity-60 font-mono text-[10px] mr-1">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        {ver}
                      </p>
                    ))}
                  </div>
                </div>

                {activeSingle.song.featuredArtists && activeSingle.song.featuredArtists.length > 0 && (
                  <div className="space-y-1">
                    <h3
                      className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                      style={{
                        color: palette.headingColor,
                        borderBottom: `2px solid ${palette.accent}`,
                      }}
                    >
                      Featuring
                    </h3>
                    <p className="text-[11.5px] font-medium">
                      {activeSingle.song.featuredArtists.join(', ')}
                    </p>
                  </div>
                )}

                <div
                  className="rounded-lg p-2.5 space-y-1"
                  style={{ backgroundColor: palette.surface }}
                >
                  <p
                    className="text-[9px] font-black uppercase tracking-wider"
                    style={{ color: palette.mutedColor }}
                  >
                    Single Impact
                  </p>
                  <p className="text-[11px] font-bold tabular-nums">
                    {formatCompact(activeSingle.totalStreams)} Streams
                  </p>
                  <p className="text-[11px] font-semibold tabular-nums" style={{ color: palette.mutedColor }}>
                    {formatCompact(activeSingle.totalUnits)} Units · {formatCompact(activeSingle.pureSales)} Sales
                  </p>
                </div>
              </div>

              {/* RIGHT COLUMN: Chart Run + Grammys */}
              <div className="space-y-4 min-w-0">
                <div className="space-y-1.5">
                  <h3
                    className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                    style={{
                      color: palette.headingColor,
                      borderBottom: `2px solid ${palette.accent}`,
                    }}
                  >
                    Billboard Hot 100
                  </h3>
                  <p
                    className="text-[12px] font-extrabold tabular-nums"
                    style={{ color: activeSingle.hot100Peak === 1 ? palette.winColor : palette.textColor }}
                  >
                    {activeSingle.hot100Peak
                      ? `#${activeSingle.hot100Peak} (${activeSingle.hot100Woc} woc)`
                      : 'Not charted yet'}
                  </p>
                  {activeSingle.hot100Debut && (
                    <p className="text-[10.5px] tabular-nums" style={{ color: palette.mutedColor }}>
                      Debuted at #{activeSingle.hot100Debut}
                    </p>
                  )}
                </div>

                {(activeSingle.ukPeak || activeSingle.globalPeak || activeSingle.canadianPeak) && (
                  <div className="space-y-1">
                    <h3
                      className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                      style={{
                        color: palette.headingColor,
                        borderBottom: `2px solid ${palette.accent}`,
                      }}
                    >
                      Other Charts
                    </h3>
                    {activeSingle.ukPeak && (
                      <p className="text-[11px] font-semibold tabular-nums">
                        UK Singles: #{activeSingle.ukPeak} ({activeSingle.ukWoc} woc)
                      </p>
                    )}
                    {activeSingle.globalPeak && (
                      <p className="text-[11px] font-semibold tabular-nums">
                        Global 200: #{activeSingle.globalPeak}
                      </p>
                    )}
                    {activeSingle.canadianPeak && (
                      <p className="text-[11px] font-semibold tabular-nums">
                        Canada Hot 100: #{activeSingle.canadianPeak}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <h3
                    className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                    style={{
                      color: palette.headingColor,
                      borderBottom: `2px solid ${palette.accent}`,
                    }}
                  >
                    Grammys
                  </h3>
                  {activeSingle.grammys.length > 0 ? (
                    <div className="space-y-1">
                      {activeSingle.grammys.map((g, idx) => (
                        <p
                          key={`${g.category}-${idx}`}
                          className="text-[11px] leading-snug"
                          style={{
                            color: g.isWinner ? palette.winColor : palette.mutedColor,
                            fontWeight: g.isWinner ? 700 : 500,
                          }}
                        >
                          {g.isWinner ? 'WIN' : 'Nom'}: {g.category} ({g.year})
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] italic" style={{ color: palette.mutedColor }}>
                      No nominations yet
                    </p>
                  )}
                </div>

                {activeSingle.otherAwards.length > 0 && (
                  <div className="space-y-1">
                    <h3
                      className="text-xs font-black uppercase tracking-wider pb-1 inline-block"
                      style={{
                        color: palette.headingColor,
                        borderBottom: `2px solid ${palette.accent}`,
                      }}
                    >
                      Awards
                    </h3>
                    {activeSingle.otherAwards.slice(0, 4).map((a, idx) => (
                      <p
                        key={`${a.show}-${idx}`}
                        className="text-[10.5px] leading-snug"
                        style={{
                          color: a.isWinner ? palette.winColor : palette.mutedColor,
                          fontWeight: a.isWinner ? 700 : 500,
                        }}
                      >
                        {a.isWinner ? 'WIN' : 'Nom'}: {a.show} · {a.category} ({a.year})
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div
              className="pt-3 flex items-center justify-between text-[9px] font-bold uppercase tracking-widest"
              style={{
                borderTop: `1px solid ${palette.borderInner}`,
                color: palette.mutedColor,
              }}
            >
              <span>Live Single Archive · {artist.name}</span>
              <span className="tabular-nums">
                {MONTHS[artist.currentMonth].slice(0, 3)} {artist.currentDay}, {artist.currentYear}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DiscographyEraOverview;
