import { Song } from '../../types';

/**
 * Shared single source of truth for real-world RIAA (USA) & BPI (UK) certification math.
 *
 * RIAA official rules (US territory):
 *  - Digital Single Award: 1 pure download/sale = 1 unit, 150 on-demand audio/video streams = 1 unit
 *  - Album Award: 1 pure album sale = 1 unit, 10 track sales = 1 unit (TEA), 1,500 on-demand streams = 1 unit (SEA)
 *  - Tiers: Gold (500K), Platinum (1M), Multi-Platinum (2M+), Diamond (10M+)
 *
 * BPI official rules (UK territory):
 *  - Singles: Silver (200K), Gold (400K), Platinum (600K), Multi-Platinum (1.2M+)
 *  - Albums: Silver (60K), Gold (100K), Platinum (300K), Multi-Platinum (600K+)
 */

export const US_STREAM_SHARE = 0.27;
export const UK_STREAM_SHARE = 0.14;

export const RIAA_SINGLE_STREAMS_PER_UNIT = 150;
export const RIAA_ALBUM_STREAMS_PER_UNIT = 1500;
export const RIAA_ALBUM_TEA_TRACKS_PER_UNIT = 10;

export const BPI_SINGLE_STREAMS_PER_UNIT = 100;
export const BPI_ALBUM_STREAMS_PER_UNIT = 1000;

export interface CertTierResult {
  type: 'Silver' | 'Gold' | 'Platinum' | 'Multi-Platinum' | 'Diamond';
  multiplicity: number;
  label: string;
}

export function getSongTotalOnDemandStreams(song: Song): number {
  return (
    (song.streams || 0) +
    (song.appleMusicStreams || 0) +
    (song.youtubeMusicStreams || 0) +
    (song.soundCloudStreams || 0)
  );
}

export function getSongUSSales(song: Song): number {
  const dailyUsSum = Array.isArray(song.dailyUsaSalesGains)
    ? song.dailyUsaSalesGains.reduce((a, b) => a + (b || 0), 0)
    : 0;
  const basePure = dailyUsSum > 0 ? dailyUsSum : Math.floor((song.sales || 0) * US_STREAM_SHARE);
  const itunesUs = Math.floor((song.itunesSales || 0) * US_STREAM_SHARE);
  return Math.max(0, Math.floor(basePure + itunesUs));
}

export function getSongUKSales(song: Song): number {
  const dailyUkSum = Array.isArray(song.dailyUkSalesGains)
    ? song.dailyUkSalesGains.reduce((a, b) => a + (b || 0), 0)
    : 0;
  const basePure = dailyUkSum > 0 ? dailyUkSum : Math.floor((song.sales || 0) * UK_STREAM_SHARE);
  const itunesUk = Math.floor((song.itunesSales || 0) * UK_STREAM_SHARE);
  return Math.max(0, Math.floor(basePure + itunesUk));
}

/** Real-world RIAA Digital Single units (US territory: 1 sale = 1 unit, 150 streams = 1 unit) */
export function getRIAASingleUnits(song: Song): number {
  const usStreams = Math.floor(getSongTotalOnDemandStreams(song) * US_STREAM_SHARE);
  const usSales = getSongUSSales(song);
  return usSales + Math.floor(usStreams / RIAA_SINGLE_STREAMS_PER_UNIT);
}

/** Real-world RIAA Album units (US territory: 10 track sales = 1 unit TEA, 1,500 streams = 1 unit SEA) */
export function getRIAAAlbumUnits(songs: Song[]): number {
  if (!songs || songs.length === 0) return 0;
  const totalUsStreams = songs.reduce(
    (sum, s) => sum + Math.floor(getSongTotalOnDemandStreams(s) * US_STREAM_SHARE),
    0
  );
  const totalUsTrackSales = songs.reduce((sum, s) => sum + getSongUSSales(s), 0);
  // 10 track downloads = 1 album unit (TEA); pure album bundles/vinyl/CDs counted directly when tracked
  const teaUnits = Math.floor(totalUsTrackSales / RIAA_ALBUM_TEA_TRACKS_PER_UNIT);
  const seaUnits = Math.floor(totalUsStreams / RIAA_ALBUM_STREAMS_PER_UNIT);
  return teaUnits + seaUnits;
}

/** Real-world BPI Single units (UK territory: 1 sale = 1 unit, 100 audio streams = 1 unit) */
export function getBPISingleUnits(song: Song): number {
  const ukStreams = Math.floor(getSongTotalOnDemandStreams(song) * UK_STREAM_SHARE);
  const ukSales = getSongUKSales(song);
  return ukSales + Math.floor(ukStreams / BPI_SINGLE_STREAMS_PER_UNIT);
}

/** Real-world BPI Album units (UK territory: 10 track sales = 1 unit, 1,000 streams = 1 unit) */
export function getBPIAlbumUnits(songs: Song[]): number {
  if (!songs || songs.length === 0) return 0;
  const totalUkStreams = songs.reduce(
    (sum, s) => sum + Math.floor(getSongTotalOnDemandStreams(s) * UK_STREAM_SHARE),
    0
  );
  const totalUkTrackSales = songs.reduce((sum, s) => sum + getSongUKSales(s), 0);
  return Math.floor(totalUkTrackSales / 10) + Math.floor(totalUkStreams / BPI_ALBUM_STREAMS_PER_UNIT);
}

export function getRIAACertTier(units: number): CertTierResult | null {
  if (units >= 10_000_000) {
    const mult = Math.floor(units / 10_000_000);
    return {
      type: 'Diamond',
      multiplicity: mult,
      label: mult > 1 ? `${mult}x Diamond` : 'Diamond',
    };
  }
  if (units >= 1_000_000) {
    const mult = Math.floor(units / 1_000_000);
    return {
      type: mult > 1 ? 'Multi-Platinum' : 'Platinum',
      multiplicity: mult,
      label: mult > 1 ? `${mult}x Platinum` : 'Platinum',
    };
  }
  if (units >= 500_000) {
    return { type: 'Gold', multiplicity: 1, label: 'Gold' };
  }
  return null;
}

export function getBPICertTier(
  units: number,
  format: 'SINGLE' | 'ALBUM' | 'EP'
): CertTierResult | null {
  const isAlbum = format === 'ALBUM' || format === 'EP';
  if (isAlbum) {
    // BPI Album thresholds: Silver 60K, Gold 100K, Platinum 300K
    if (units >= 300_000) {
      const mult = Math.floor(units / 300_000);
      return {
        type: mult > 1 ? 'Multi-Platinum' : 'Platinum',
        multiplicity: mult,
        label: mult > 1 ? `${mult}x Platinum` : 'Platinum',
      };
    }
    if (units >= 100_000) return { type: 'Gold', multiplicity: 1, label: 'Gold' };
    if (units >= 60_000) return { type: 'Silver', multiplicity: 1, label: 'Silver' };
    return null;
  }

  // BPI Single thresholds: Silver 200K, Gold 400K, Platinum 600K
  if (units >= 600_000) {
    const mult = Math.floor(units / 600_000);
    return {
      type: mult > 1 ? 'Multi-Platinum' : 'Platinum',
      multiplicity: mult,
      label: mult > 1 ? `${mult}x Platinum` : 'Platinum',
    };
  }
  if (units >= 400_000) return { type: 'Gold', multiplicity: 1, label: 'Gold' };
  if (units >= 200_000) return { type: 'Silver', multiplicity: 1, label: 'Silver' };
  return null;
}
