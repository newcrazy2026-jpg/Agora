import { Song, ReleaseType } from '../../types';

/**
 * Checks whether an album project has officially been released as of a given date (targetYear, targetMonth, targetDay).
 * 
 * Rules:
 * 1. An album project must have tracks associated with it in songs.
 * 2. It must have at least one released album track (EP/Album/Deluxe/Mixtape/etc.). A lead single
 *    released before the album does not count as the album drop.
 * 3. The official drop date must be on or before the target date.
 * 4. For weekly Friday album charts, at least 7 full tracking days must have elapsed since release.
 */
export function isAlbumReleased(
  songs: Song[],
  projectTitle: string,
  targetYear: number,
  targetMonth: number,
  targetDay: number,
  requireFullTrackingWeek: boolean = false
): boolean {
  if (!projectTitle || !songs || songs.length === 0) return false;

  const canonicalTitle = projectTitle.replace(' (Deluxe)', '').replace(' (Re-Up)', '').trim().toLowerCase();

  const allProjectTracks = songs.filter(s => {
    if (!s.projectTitle) return false;
    const p = s.projectTitle.replace(' (Deluxe)', '').replace(' (Re-Up)', '').trim().toLowerCase();
    return p === canonicalTitle;
  });

  if (allProjectTracks.length === 0) return false;

  // Look for album tracks (not just pre-release standalone singles)
  const albumTracks = allProjectTracks.filter(s => 
    !s.wasSingle &&
    s.releaseType !== ReleaseType.SINGLE &&
    s.releaseType !== ReleaseType.ALBUM_SINGLE &&
    (s.releaseType === ReleaseType.EP || 
    s.releaseType === ReleaseType.ALBUM || 
    s.releaseType === ReleaseType.DELUXE || 
    s.releaseType === ReleaseType.RE_UP || 
    s.releaseType === ReleaseType.MIXTAPE || 
    s.releaseType === ReleaseType.LIVE_ALBUM || 
    s.releaseType === ReleaseType.COMPILATION || 
    s.releaseType === ReleaseType.COLLAB_ALBUM)
  );

  // A project must have multiple tracks and at least one official album track to drop as an album
  if (albumTracks.length === 0 || allProjectTracks.length <= 1) return false;

  const releasedTracks = albumTracks.filter(s => s.status === 'Released' && s.releaseDate);

  // If no album tracks have officially released yet, the album has not dropped
  if (releasedTracks.length === 0) return false;

  // The album drop date is the earliest release date among the released album tracks
  const sortedByDate = [...releasedTracks].sort((a, b) => {
    const aVal = (a.releaseDate!.year * 10000) + (a.releaseDate!.month * 100) + a.releaseDate!.day;
    const bVal = (b.releaseDate!.year * 10000) + (b.releaseDate!.month * 100) + b.releaseDate!.day;
    return aVal - bVal;
  });

  const albumReleaseDate = sortedByDate[0].releaseDate!;
  const albumRelVal = (albumReleaseDate.year * 10000) + (albumReleaseDate.month * 100) + albumReleaseDate.day;
  const targetDateVal = (targetYear * 10000) + (targetMonth * 100) + targetDay;

  // Target date must be on or after the album release date
  if (targetDateVal < albumRelVal) return false;

  if (requireFullTrackingWeek) {
    const relTotal = (albumReleaseDate.year * 365) + (albumReleaseDate.month * 30) + albumReleaseDate.day;
    const targetTotal = (targetYear * 365) + (targetMonth * 30) + targetDay;
    const daysOut = Math.max(0, targetTotal - relTotal);
    if (daysOut < 7) return false;
  }

  return true;
}
