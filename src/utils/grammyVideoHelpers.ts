import { ArtistProfile, GrammyNomination, Song, Tweet } from '../../types';
import {
  getAlbumCoverArt,
  getSongCoverArt,
  GRAMMY_CATEGORIES,
  POP_BASE_AVATAR,
  REAL_ARTISTS,
} from '../../constants';
import { getHighestChartingSong } from './chartAudioUtils';
import { isSameArtistName } from './aiChartEngine';

export const STUNNA_SANDY_ARTIST = 'Stunna Sandy';
export const STUNNA_SANDY_SONG = 'Make It Look Sexy';
export const STUNNA_SANDY_VIDEO_URL = './assets/aistudio/525DCD51-BAE6-429E-A24F-A238F1E63BE1_50897245.mp4';

export const CARDI_B_ARTIST = 'Cardi B';
export const CARDI_B_SONG = 'Up';
export const CARDI_B_VIDEO_URL = './assets/aistudio/1DE563F9-7281-4354-8307-893D5D173ABB_c92affa4.mp4';

export const YUNG_MIAMI_ARTIST = 'Yung Miami';
export const YUNG_MIAMI_SONG = 'Spend Dat';
export const YUNG_MIAMI_VIDEO_URL = './assets/aistudio/35FE125F-BB93-4C52-99B8-DC8DB68A2A03_34b99899.mp4';

export const DRAKE_ARTIST = 'Drake';
export const DRAKE_SONG = 'Janice STFU';
export const DRAKE_VIDEO_URL = './assets/aistudio/8475AAE6-CFB7-49C3-B2F3-F31C64D86D08_57650d03.mp4';

export const LIL_BABY_ARTIST = 'Lil Baby';
export const LIL_BABY_SONG = 'Dead Fresh';
export const LIL_BABY_VIDEO_URL = './assets/aistudio/CB05D516-0DD5-4378-9805-DA0906F6DBA3__1__8a6bd719.mp4';

export const JT_ARTIST = 'JT';
export const JT_SONG = 'Ran Out';
export const JT_VIDEO_URL = './assets/aistudio/521F506C-DE65-455A-A851-0E10759E5343_fb778f44.mp4';

export const CHARLI_GUESS_ARTIST = 'Charli xcx feat. Billie Eilish';
export const CHARLI_GUESS_SONG = 'Guess remix';
export const CHARLI_GUESS_VIDEO_URL = './assets/aistudio/f49acb23-4150-4d77-b4a5-0099051820c5_92a31fe4.mp4';

export const KATSEYE_HOOTIE_ARTIST = 'KATSEYE';
export const KATSEYE_HOOTIE_SONG = 'Hootie Frutti';
export const KATSEYE_HOOTIE_VIDEO_URL = './assets/aistudio/44D6A5C1-DAD9-4F7D-9A1E-BCF95E9B3670_0e36d2d4.mp4';

export const ROSE_APT_ARTIST = 'ROSÉ feat. Bruno Mars';
export const ROSE_APT_SONG = 'APT.';
export const ROSE_APT_VIDEO_URL = './assets/aistudio/AAC51066-7C84-48CE-B66E-3CDF404DB728_5520ba5c.mp4';

export const CHXRRY_BOTTLES_ARTIST = 'Chxrry feat. Mariah the Scientist';
export const CHXRRY_BOTTLES_SONG = 'Bottles and Lights';
export const CHXRRY_BOTTLES_VIDEO_URL = './assets/aistudio/36BCBDBD-AB3A-4B79-8888-F5AFE15D244B_5bfebd37.mp4';

export const TAME_DRACULA_ARTIST = 'Tame Impala feat. JENNIE';
export const TAME_DRACULA_SONG = 'Dracula';
export const TAME_DRACULA_VIDEO_URL = './assets/aistudio/555F1F7D-241C-40D0-945C-6264B4B4BE3A_0c9e8361.mp4';

export const TIESTO_1035_ARTIST = 'Tiësto feat. Tate McRae';
export const TIESTO_1035_SONG = '10:35';
export const TIESTO_1035_VIDEO_URL = './assets/aistudio/6294166c-917e-431e-8f74-c744345596c1_623219b2.mp4';

export interface NomineeDisplayItem {
  title: string;
  artist: string;
  featuredArtists?: string[];
  isPlayer: boolean;
  cover?: string | null;
  videoUrl?: string | null;
  audioUrl?: string | null;
  creditsLine1: string;
  creditsLine2: string;
  audioSongTitle: string;
  isAlbumNom?: boolean;
}

export interface CategoryReelBundle {
  nom: GrammyNomination;
  nominees: NomineeDisplayItem[];
  isPlayerNominated: boolean;
  resolvedPlayerSong: Song | null;
  playerSongReason: string;
  defaultPlayerVisual: string | null;
  visualOptions: Array<{ label: string; url: string }>;
}

export function getGrammyEditionLabel(year: number): string {
  const n = 67 + Math.max(0, (year || 2025) - 2025);
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}TH`;
  switch (n % 10) {
    case 1:
      return `${n}ST`;
    case 2:
      return `${n}ND`;
    case 3:
      return `${n}RD`;
    default:
      return `${n}TH`;
  }
}

export function getSongTotalStreams(song: Song): number {
  return (
    (song.streams || 0) +
    (song.appleMusicStreams || 0) +
    (song.youtubeMusicStreams || 0) +
    (song.amazonMusicStreams || 0) +
    (song.soundCloudStreams || 0)
  );
}

/**
 * Resolves which player song plays during the reel:
 * - Best New Artist: player's biggest song overall
 * - Album category: that nominated album's biggest song
 * - Song / Record / Video / Performance: that nominated song
 */
export function resolvePlayerSongForCategory(
  artist: ArtistProfile,
  nom: GrammyNomination
): { song: Song | null; reasonLabel: string } {
  const songs = artist.songs || [];
  if (songs.length === 0) return { song: null, reasonLabel: 'Academy Broadcast Score' };

  const released = songs.filter((s) => s.status === 'Released');
  const pool = released.length > 0 ? released : songs;
  const catLower = (nom.category || '').toLowerCase();
  const workLower = (nom.workTitle || '').toLowerCase().trim();

  const pickBiggest = (list: Song[]): Song | null => {
    if (!list || list.length === 0) return null;
    const sorted = [...list].sort((a, b) => getSongTotalStreams(b) - getSongTotalStreams(a));
    if (getSongTotalStreams(sorted[0]) > 0) return sorted[0];
    const highest = getHighestChartingSong(list, artist.billboardHistory || []);
    return highest?.song || sorted[0];
  };

  if (catLower.includes('new artist')) {
    return { song: pickBiggest(pool), reasonLabel: "Artist's Biggest Hit" };
  }

  if (catLower.includes('album')) {
    const cleanWork = workLower.replace(/[\(\[](?:deluxe|edition|version)[^\)\]]*[\)\]]/gi, '').trim();
    const albumTracks = pool.filter((s) => {
      const proj = (s.projectTitle || '').toLowerCase().trim();
      const cleanProj = proj.replace(/[\(\[](?:deluxe|edition|version)[^\)\]]*[\)\]]/gi, '').trim();
      return (
        proj === workLower ||
        (cleanWork &&
          cleanProj &&
          (cleanProj === cleanWork || cleanProj.includes(cleanWork) || cleanWork.includes(cleanProj)))
      );
    });
    const albumBiggest = pickBiggest(albumTracks);
    if (albumBiggest) {
      return { song: albumBiggest, reasonLabel: `Biggest Track from "${nom.workTitle}"` };
    }
    return { song: pickBiggest(pool), reasonLabel: "Artist's Biggest Hit" };
  }

  if (catLower.includes('video')) {
    const mv = (artist.youtubeVideos || []).find(
      (v) => v.title.toLowerCase().trim() === workLower || v.songId === nom.id
    );
    if (mv?.songId) {
      const linked = pool.find((s) => s.id === mv.songId);
      if (linked) return { song: linked, reasonLabel: 'Nominated Music Video Track' };
    }
  }

  const directMatch = pool.find(
    (s) =>
      s.title.toLowerCase().trim() === workLower ||
      s.title.toLowerCase().replace(/[^a-z0-9]/g, '') === workLower.replace(/[^a-z0-9]/g, '')
  );
  if (directMatch) {
    return { song: directMatch, reasonLabel: 'Nominated Track' };
  }

  return { song: pickBiggest(pool), reasonLabel: "Artist's Biggest Hit" };
}

export function resolveCollaboratorsForNomination(
  artist: ArtistProfile,
  nom: GrammyNomination,
  resolvedPlayerSong: Song | null
): string[] {
  const catLower = (nom.category || '').toLowerCase();
  if (catLower.includes('new artist')) return [];

  const mainLower = artist.name.trim().toLowerCase();
  const collabs: string[] = [];
  const seen = new Set<string>([mainLower]);

  const addNames = (rawList?: Array<string | undefined | null>) => {
    (rawList || []).forEach((item) => {
      const cleaned = (item || '').trim();
      if (!cleaned) return;
      cleaned
        .split(/,|&|\band\b/i)
        .map((p) => p.trim())
        .filter(Boolean)
        .forEach((name) => {
          const low = name.toLowerCase();
          if (low && !seen.has(low)) {
            seen.add(low);
            collabs.push(name);
          }
        });
    });
  };

  if (catLower.includes('album')) {
    const workLower = (nom.workTitle || '').toLowerCase().trim();
    const albumSongs = (artist.songs || []).filter(
      (s) => (s.projectTitle || '').toLowerCase().trim() === workLower
    );
    albumSongs.forEach((s) => {
      addNames(s.collabAlbumArtists);
      addNames(s.featuredArtists);
    });
  } else {
    if (resolvedPlayerSong?.isPlayerFeature && resolvedPlayerSong.primaryArtist) {
      addNames([resolvedPlayerSong.primaryArtist]);
    }
    addNames(resolvedPlayerSong?.featuredArtists);
  }

  // Also check explicit "feat. / ft. / with ..." tags in workTitle or resolved song title
  const titlesToScan = [nom.workTitle, resolvedPlayerSong?.title].filter(Boolean) as string[];
  titlesToScan.forEach((t) => {
    const match = t.match(/[\(\[]?\b(?:feat\.?|ft\.?|featuring|with)\s+([^\)\]]+)/i);
    if (match?.[1]) {
      addNames([match[1].replace(/[\)\]]+$/, '')]);
    }
  });

  return collabs;
}

export function formatBilledArtistLine(artistName: string, featuredArtists?: string[]): string {
  if (!featuredArtists || featuredArtists.length === 0) return artistName;
  if (featuredArtists.length === 1) return `${artistName} feat. ${featuredArtists[0]}`;
  if (featuredArtists.length === 2) return `${artistName} feat. ${featuredArtists[0]} & ${featuredArtists[1]}`;
  return `${artistName} feat. ${featuredArtists[0]}, ${featuredArtists[1]} +${featuredArtists.length - 2}`;
}

export function getCategoryCreditLines(params: {
  category: string;
  artistName: string;
  featuredArtists?: string[];
  recordLabel?: string;
  isPlayer: boolean;
  customCredits?: string;
}): { line1: string; line2: string } {
  const { category, artistName, featuredArtists, recordLabel, isPlayer, customCredits } = params;
  const cat = (category || '').toLowerCase();

  if (isPlayer && customCredits && customCredits.trim()) {
    const parts = customCredits
      .split(/\n|•|\|/)
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      line1: parts[0] || customCredits.trim(),
      line2: parts[1] || (recordLabel ? `${recordLabel}, recording label` : 'The Recording Academy Official Nominee'),
    };
  }

  const labelStr = recordLabel && recordLabel !== 'Independent' ? recordLabel : 'Agora Studio Mastering';
  const feats = (featuredArtists || []).filter(Boolean);
  const hasFeats = feats.length > 0;
  const featStr = feats.slice(0, 3).join(', ');
  const combinedArtists = hasFeats ? `${artistName} & ${featStr}` : artistName;

  if (cat.includes('record of the year')) {
    return {
      line1: hasFeats
        ? `${combinedArtists}, featured artists & producers`
        : `${artistName} & Studio Ensemble, producers`,
      line2: `${labelStr}, engineers/mixers`,
    };
  }
  if (cat.includes('album')) {
    return {
      line1: hasFeats
        ? `${artistName} (feat. ${featStr}), featured artists`
        : `${artistName}, featured artist & executive producer`,
      line2: `${labelStr}, mastering & album engineering`,
    };
  }
  if (cat.includes('song of the year')) {
    return {
      line1: hasFeats ? `${combinedArtists}, songwriters` : `${artistName}, songwriter`,
      line2: `${labelStr} Publishing, lyric & composition`,
    };
  }
  if (cat.includes('video')) {
    return {
      line1: hasFeats
        ? `${combinedArtists} & Visual Unit, video directors`
        : `${artistName} & Visual Unit, video directors`,
      line2: `${labelStr} Films, video producers`,
    };
  }
  if (cat.includes('new artist')) {
    return {
      line1: `${artistName}, Best New Artist Nominee`,
      line2: `Breakthrough Recording Year • ${labelStr}`,
    };
  }
  return {
    line1: hasFeats
      ? `${combinedArtists}, recording & featured artists`
      : `${artistName}, primary recording artist`,
    line2: `${labelStr}, producers & engineers`,
  };
}

function isBestRapSongCategory(categoryName: string): boolean {
  return (categoryName || '').toLowerCase().trim().includes('best rap song');
}

function isBestRapPerformanceCategory(categoryName: string): boolean {
  return (categoryName || '').toLowerCase().trim() === 'best rap performance';
}

function isSpecialRapVideoCategory(categoryName: string): boolean {
  return isBestRapSongCategory(categoryName) || isBestRapPerformanceCategory(categoryName);
}

function isBestPopDuoCategory(categoryName: string): boolean {
  return (categoryName || '').toLowerCase().trim().includes('best pop duo/group performance');
}

function createStunnaSandyNominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: STUNNA_SANDY_ARTIST,
    recordLabel: 'Stunna Sandy Records',
    isPlayer: false,
  });
  return {
    title: STUNNA_SANDY_SONG,
    artist: STUNNA_SANDY_ARTIST,
    isPlayer: false,
    cover: null,
    videoUrl: STUNNA_SANDY_VIDEO_URL,
    audioUrl: STUNNA_SANDY_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: STUNNA_SANDY_SONG,
    isAlbumNom: false,
  };
}

function createCardiBNominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: CARDI_B_ARTIST,
    recordLabel: 'Atlantic Records',
    isPlayer: false,
  });
  return {
    title: CARDI_B_SONG,
    artist: CARDI_B_ARTIST,
    isPlayer: false,
    cover: null,
    videoUrl: CARDI_B_VIDEO_URL,
    audioUrl: CARDI_B_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: CARDI_B_SONG,
    isAlbumNom: false,
  };
}

function createYungMiamiNominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: YUNG_MIAMI_ARTIST,
    recordLabel: 'Quality Control Music',
    isPlayer: false,
  });
  return {
    title: YUNG_MIAMI_SONG,
    artist: YUNG_MIAMI_ARTIST,
    isPlayer: false,
    cover: null,
    videoUrl: YUNG_MIAMI_VIDEO_URL,
    audioUrl: YUNG_MIAMI_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: YUNG_MIAMI_SONG,
    isAlbumNom: false,
  };
}

function createDrakeJaniceNominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: DRAKE_ARTIST,
    recordLabel: 'OVO Sound / Republic Records',
    isPlayer: false,
  });
  return {
    title: DRAKE_SONG,
    artist: DRAKE_ARTIST,
    isPlayer: false,
    cover: null,
    videoUrl: DRAKE_VIDEO_URL,
    audioUrl: DRAKE_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: DRAKE_SONG,
    isAlbumNom: false,
  };
}

function createLilBabyDeadFreshNominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: LIL_BABY_ARTIST,
    recordLabel: 'Quality Control Music / Motown',
    isPlayer: false,
  });
  return {
    title: LIL_BABY_SONG,
    artist: LIL_BABY_ARTIST,
    isPlayer: false,
    cover: null,
    videoUrl: LIL_BABY_VIDEO_URL,
    audioUrl: LIL_BABY_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: LIL_BABY_SONG,
    isAlbumNom: false,
  };
}

function createJTRanOutNominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: JT_ARTIST,
    recordLabel: 'Quality Control Music / Motown',
    isPlayer: false,
  });
  return {
    title: JT_SONG,
    artist: JT_ARTIST,
    isPlayer: false,
    cover: null,
    videoUrl: JT_VIDEO_URL,
    audioUrl: JT_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: JT_SONG,
    isAlbumNom: false,
  };
}

function createCharliGuessNominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: 'Charli xcx',
    featuredArtists: ['Billie Eilish'],
    recordLabel: 'Atlantic Records',
    isPlayer: false,
  });
  return {
    title: CHARLI_GUESS_SONG,
    artist: CHARLI_GUESS_ARTIST,
    featuredArtists: ['Billie Eilish'],
    isPlayer: false,
    cover: null,
    videoUrl: CHARLI_GUESS_VIDEO_URL,
    audioUrl: CHARLI_GUESS_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: CHARLI_GUESS_SONG,
    isAlbumNom: false,
  };
}

function createKatseyeHootieNominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: KATSEYE_HOOTIE_ARTIST,
    recordLabel: 'HYBE x Geffen Records',
    isPlayer: false,
  });
  return {
    title: KATSEYE_HOOTIE_SONG,
    artist: KATSEYE_HOOTIE_ARTIST,
    isPlayer: false,
    cover: null,
    videoUrl: KATSEYE_HOOTIE_VIDEO_URL,
    audioUrl: KATSEYE_HOOTIE_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: KATSEYE_HOOTIE_SONG,
    isAlbumNom: false,
  };
}

function createRoseAptNominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: 'ROSÉ',
    featuredArtists: ['Bruno Mars'],
    recordLabel: 'THEBLACKLABEL / Atlantic Records',
    isPlayer: false,
  });
  return {
    title: ROSE_APT_SONG,
    artist: ROSE_APT_ARTIST,
    featuredArtists: ['Bruno Mars'],
    isPlayer: false,
    cover: null,
    videoUrl: ROSE_APT_VIDEO_URL,
    audioUrl: ROSE_APT_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: ROSE_APT_SONG,
    isAlbumNom: false,
  };
}

function createChxrryBottlesNominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: 'Chxrry',
    featuredArtists: ['Mariah the Scientist'],
    recordLabel: 'XO / Republic Records',
    isPlayer: false,
  });
  return {
    title: CHXRRY_BOTTLES_SONG,
    artist: CHXRRY_BOTTLES_ARTIST,
    featuredArtists: ['Mariah the Scientist'],
    isPlayer: false,
    cover: null,
    videoUrl: CHXRRY_BOTTLES_VIDEO_URL,
    audioUrl: CHXRRY_BOTTLES_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: CHXRRY_BOTTLES_SONG,
    isAlbumNom: false,
  };
}

function createTameDraculaNominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: 'Tame Impala',
    featuredArtists: ['JENNIE'],
    recordLabel: 'Modular / Interscope Records',
    isPlayer: false,
  });
  return {
    title: TAME_DRACULA_SONG,
    artist: TAME_DRACULA_ARTIST,
    featuredArtists: ['JENNIE'],
    isPlayer: false,
    cover: null,
    videoUrl: TAME_DRACULA_VIDEO_URL,
    audioUrl: TAME_DRACULA_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: TAME_DRACULA_SONG,
    isAlbumNom: false,
  };
}

function createTiesto1035Nominee(categoryName: string): NomineeDisplayItem {
  const cr = getCategoryCreditLines({
    category: categoryName,
    artistName: 'Tiësto',
    featuredArtists: ['Tate McRae'],
    recordLabel: 'Musical Freedom / Atlantic Records',
    isPlayer: false,
  });
  return {
    title: TIESTO_1035_SONG,
    artist: TIESTO_1035_ARTIST,
    featuredArtists: ['Tate McRae'],
    isPlayer: false,
    cover: null,
    videoUrl: TIESTO_1035_VIDEO_URL,
    audioUrl: TIESTO_1035_VIDEO_URL,
    creditsLine1: cr.line1,
    creditsLine2: cr.line2,
    audioSongTitle: TIESTO_1035_SONG,
    isAlbumNom: false,
  };
}

function getGenrePoolForCategory(categoryName: string) {
  const cat = (categoryName || '').toLowerCase();
  const findByNames = (names: string[]) => {
    const set = new Set(names.map((n) => n.toLowerCase()));
    const matches = REAL_ARTISTS.filter((ra) => set.has(ra.name.toLowerCase()));
    return matches.length >= 6 ? matches : REAL_ARTISTS;
  };

  if (cat.includes('rap')) {
    return findByNames([
      'Kendrick Lamar',
      'Drake',
      'Future',
      'Future & Metro Boomin',
      '21 Savage',
      'Lil Baby',
      'Gunna',
      'Travis Scott',
      'Playboi Carti',
      'Tyler, The Creator',
      'Nicki Minaj',
      'Cardi B',
      'Megan Thee Stallion',
      'GloRilla',
      'Ice Spice',
      'Sexyy Red',
      'JT',
      'City Girls',
      'Doja Cat',
      'BigXthaPlug',
      'Central Cee',
      'Missy Elliott',
      'Saweetie',
      'Monaleo',
      'Young Thug',
    ]);
  }
  if (cat.includes('r&b')) {
    return findByNames([
      'SZA',
      'Beyoncé',
      'The Weeknd',
      'Frank Ocean',
      'Kehlani',
      'Tinashe',
      'Chris Brown',
      'Miguel',
      'Rihanna',
      'Kali Uchis',
      'Chxrry',
      'Gallant',
      'Tommy Richman',
      'Teddy Swims',
      'Tyla',
    ]);
  }
  if (cat.includes('country')) {
    return findByNames([
      'Morgan Wallen',
      'Zach Bryan',
      'Post Malone',
      'Beyoncé',
      'Ella Langley',
      'Riley Green',
      'HARDY',
      'Koe Wetzel',
      'Kameron Marlowe',
      'Miranda Lambert',
      'Tanner Usrey',
      'Gretchen Wilson',
      'Jamey Johnson',
      'Elle King',
    ]);
  }
  if (cat.includes('rock') || cat.includes('alternative')) {
    return findByNames([
      'Linkin Park',
      'Twenty One Pilots',
      'Hozier',
      'Coldplay',
      'Tame Impala',
      'Lana Del Rey',
      'FKA twigs',
      'Miley Cyrus',
      'Olivia Rodrigo',
      'Noah Kahan',
    ]);
  }
  if (cat.includes('dance/electronic') || cat.includes('pop dance') || cat.includes('remixed')) {
    return findByNames([
      'Charli XCX',
      'Calvin Harris',
      'Martin Garrix',
      'Diplo',
      'Major Lazer',
      'Silk City',
      'Pnau',
      'SG Lewis',
      'The Blessed Madonna',
      'Tame Impala',
      'pinkpantheress',
      'Dua Lipa',
      'Kylie Minogue',
      'Troye Sivan',
    ]);
  }
  if (cat.includes('african')) {
    return findByNames(['Tyla', 'Wizkid', 'Beyoncé', 'Rihanna', 'Major Lazer', 'Drake', 'Chris Brown']);
  }
  if (cat.includes('pop')) {
    return findByNames([
      'Taylor Swift',
      'Sabrina Carpenter',
      'Billie Eilish',
      'Ariana Grande',
      'Chappell Roan',
      'Dua Lipa',
      'Olivia Rodrigo',
      'Charli XCX',
      'Miley Cyrus',
      'Lady Gaga',
      'Harry Styles',
      'Tate McRae',
      'Gracie Abrams',
      'Madison Beer',
      'Benson Boone',
      'Conan Gray',
      'Bebe Rexha',
      'Zara Larsson',
      'Justin Bieber',
      'Adele',
      'Lorde',
      'ROSÉ & Bruno Mars',
      'Kylie Minogue',
      'Troye Sivan',
    ]);
  }
  return REAL_ARTISTS;
}

function normalizeGrammyMatchText(value?: string | null): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function normalizeGrammySongCore(value?: string | null): string {
  const base = normalizeGrammyMatchText(value)
    .replace(/[\(\[]?\b(?:feat\.?|ft\.?|featuring|with)\b[^\)\]]*[\)\]]?/gi, '')
    .replace(/[\(\[]\s*(?:remix|deluxe|edit|version|radio edit|explicit|clean)\s*[\)\]]/gi, '')
    .replace(/\bremix\b$/i, '')
    .trim();
  return base.replace(/[^a-z0-9]/g, '');
}

function getSpecialCategoryVideoPresets(category: string): NomineeDisplayItem[] {
  if (isSpecialRapVideoCategory(category)) {
    return [
      createStunnaSandyNominee(category),
      createCardiBNominee(category),
      createYungMiamiNominee(category),
      createDrakeJaniceNominee(category),
      createLilBabyDeadFreshNominee(category),
      createJTRanOutNominee(category),
    ];
  }
  if (isBestPopDuoCategory(category)) {
    return [
      createCharliGuessNominee(category),
      createKatseyeHootieNominee(category),
      createRoseAptNominee(category),
      createChxrryBottlesNominee(category),
      createTameDraculaNominee(category),
      createTiesto1035Nominee(category),
    ];
  }
  return [];
}

function getNomineeArtistAliases(item: Pick<NomineeDisplayItem, 'artist' | 'featuredArtists'>): string[] {
  const aliases = new Set<string>();
  const addAlias = (raw?: string | null) => {
    const cleaned = normalizeGrammyMatchText(raw);
    if (cleaned) aliases.add(cleaned);
  };
  addAlias(item.artist);
  (item.featuredArtists || []).forEach(addAlias);
  const featSplit = (item.artist || '').split(/\b(?:feat\.?|ft\.?|featuring|with)\b/i);
  if (featSplit.length > 1) {
    addAlias(featSplit[0]);
    featSplit[1]
      .split(/,|&|\band\b/i)
      .forEach((p) => addAlias(p));
    const joined = featSplit
      .map((p) => normalizeGrammyMatchText(p))
      .filter(Boolean)
      .join(' & ');
    if (joined) aliases.add(joined);
  }
  return Array.from(aliases);
}

function doesNomineeConflictWithPlayer(
  item: Pick<NomineeDisplayItem, 'title' | 'audioSongTitle' | 'artist' | 'featuredArtists'>,
  params: {
    primaryArtistName?: string;
    collabArtists?: string[];
    songTitles?: string[];
  }
): 'primary' | 'collab' | null {
  const normPrimary = normalizeGrammyMatchText(params.primaryArtistName);
  const itemArtists = getNomineeArtistAliases(item);
  if (normPrimary && itemArtists.includes(normPrimary)) {
    return 'primary';
  }

  const songTitles = (params.songTitles || []).filter(Boolean);
  if (songTitles.length > 0) {
    const itemExactTitles = [item.title, item.audioSongTitle]
      .map(normalizeGrammyMatchText)
      .filter(Boolean);
    const itemCoreTitles = [item.title, item.audioSongTitle]
      .map(normalizeGrammySongCore)
      .filter(Boolean);

    for (const st of songTitles) {
      const exact = normalizeGrammyMatchText(st);
      const core = normalizeGrammySongCore(st);
      if (exact && itemExactTitles.includes(exact)) return 'primary';
      if (core && itemCoreTitles.includes(core)) return 'primary';
    }
  }

  const collabSet = new Set(
    (params.collabArtists || []).map(normalizeGrammyMatchText).filter(Boolean)
  );
  if (collabSet.size > 0 && itemArtists.some((a) => collabSet.has(a))) {
    return 'collab';
  }

  return null;
}

function selectPresetsForCategory(
  presets: NomineeDisplayItem[],
  targetCount: number,
  conflictParams?: {
    primaryArtistName?: string;
    collabArtists?: string[];
    songTitles?: string[];
  }
): NomineeDisplayItem[] {
  if (targetCount >= presets.length) {
    return presets.slice(0, targetCount);
  }
  const nonPrimary = conflictParams
    ? presets.filter((p) => doesNomineeConflictWithPlayer(p, conflictParams) !== 'primary')
    : [...presets];
  let selected = nonPrimary;
  if (selected.length > targetCount && conflictParams) {
    const nonCollab = selected.filter(
      (p) => doesNomineeConflictWithPlayer(p, conflictParams) !== 'collab'
    );
    if (nonCollab.length >= targetCount) {
      selected = nonCollab;
    } else {
      const collabItems = selected.filter(
        (p) => doesNomineeConflictWithPlayer(p, conflictParams) === 'collab'
      );
      selected = [...nonCollab, ...collabItems.slice(0, targetCount - nonCollab.length)];
    }
  }
  return selected.slice(0, targetCount);
}

function buildAiNomineesRoster(params: {
  category: string;
  seedKey: string;
  count: number;
  excludeArtists: string[];
  excludePrimaryArtist?: string;
  excludeCollabArtists?: string[];
  excludeSongTitles?: string[];
  isPlayerNominated?: boolean;
  skipSpecialPresets?: boolean;
}): NomineeDisplayItem[] {
  const {
    category,
    seedKey,
    count,
    excludeArtists,
    excludePrimaryArtist,
    excludeCollabArtists,
    excludeSongTitles,
    isPlayerNominated,
    skipSpecialPresets,
  } = params;
  const catLower = (category || '').toLowerCase();
  const isArtistCat = catLower.includes('new artist');
  const isAlbumCat = catLower.includes('album');
  const rawPool = getGenrePoolForCategory(category);
  const blockedNames = [excludePrimaryArtist, ...excludeArtists].filter(Boolean) as string[];
  const pool = rawPool.filter(
    (ra) => !blockedNames.some((bn) => isSameArtistName(ra.name, bn))
  );
  const usedArtistNames = new Set<string>(
    excludeArtists.map((a) => normalizeGrammyMatchText(a)).filter(Boolean)
  );
  const usedSongCores = new Set<string>(
    (excludeSongTitles || []).map((t) => normalizeGrammySongCore(t)).filter(Boolean)
  );

  const seedBase = seedKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const list: NomineeDisplayItem[] = [];

  if (!skipSpecialPresets && (isSpecialRapVideoCategory(category) || isBestPopDuoCategory(category))) {
    const presets = getSpecialCategoryVideoPresets(category);
    const chosenPresets = isPlayerNominated
      ? selectPresetsForCategory(presets, count, {
          primaryArtistName: excludePrimaryArtist ?? excludeArtists[0],
          collabArtists: excludeCollabArtists,
          songTitles: excludeSongTitles,
        })
      : presets.slice(0, count);

    chosenPresets.forEach((preset) => {
      if (blockedNames.some((bn) => isSameArtistName(preset.artist, bn))) return;
      getNomineeArtistAliases(preset).forEach((alias) => usedArtistNames.add(alias));
      const core = normalizeGrammySongCore(preset.title);
      if (core) usedSongCores.add(core);
      list.push(preset);
    });
  }

  let slotIdx = 0;
  while (list.length < count && slotIdx < pool.length * 2) {
    let idx = (seedBase + slotIdx * 11) % pool.length;
    let attempts = 0;
    while (
      usedArtistNames.has(normalizeGrammyMatchText(pool[idx].name)) &&
      attempts < pool.length
    ) {
      idx = (idx + 1) % pool.length;
      attempts++;
    }
    const aiArtist = pool[idx];
    if (usedArtistNames.has(normalizeGrammyMatchText(aiArtist.name))) {
      // Fallback to global REAL_ARTISTS if small pool exhausted
      const fallbackArtist = REAL_ARTISTS.find(
        (ra) =>
          !usedArtistNames.has(normalizeGrammyMatchText(ra.name)) &&
          !blockedNames.some((bn) => isSameArtistName(ra.name, bn))
      );
      if (!fallbackArtist) break;
      usedArtistNames.add(normalizeGrammyMatchText(fallbackArtist.name));
      const title = isArtistCat
        ? fallbackArtist.name
        : isAlbumCat && fallbackArtist.albums?.length
        ? fallbackArtist.albums[(seedBase + slotIdx) % fallbackArtist.albums.length]
        : fallbackArtist.songs?.[(seedBase + slotIdx) % (fallbackArtist.songs.length || 1)] || REAL_ARTISTS[0].songs[0];
      const cover = isArtistCat
        ? fallbackArtist.photo
        : isAlbumCat
        ? getAlbumCoverArt(fallbackArtist.name, title, fallbackArtist.photo)
        : getSongCoverArt(fallbackArtist.name, title, fallbackArtist.photo);
      const aiCredits = getCategoryCreditLines({ category, artistName: fallbackArtist.name, isPlayer: false });
      list.push({
        title,
        artist: fallbackArtist.name,
        isPlayer: false,
        cover,
        creditsLine1: aiCredits.line1,
        creditsLine2: aiCredits.line2,
        audioSongTitle: isArtistCat || isAlbumCat ? fallbackArtist.songs?.[0] || title : title,
        isAlbumNom: isAlbumCat,
      });
      slotIdx++;
      continue;
    }

    usedArtistNames.add(normalizeGrammyMatchText(aiArtist.name));

    let title = isArtistCat ? aiArtist.name : (aiArtist.songs?.[0] || REAL_ARTISTS[slotIdx % REAL_ARTISTS.length].songs[0]);
    let cover: string | null = aiArtist.photo;
    let audioSongTitle = aiArtist.songs?.[0] || title;

    if (isArtistCat) {
      title = aiArtist.name;
      cover = aiArtist.photo;
      audioSongTitle = aiArtist.songs?.[0] || title;
    } else if (isAlbumCat && aiArtist.albums && aiArtist.albums.length > 0) {
      title = aiArtist.albums[(seedBase + slotIdx) % aiArtist.albums.length];
      cover = getAlbumCoverArt(aiArtist.name, title, aiArtist.photo);
      audioSongTitle = aiArtist.songs?.[(seedBase + slotIdx) % (aiArtist.songs.length || 1)] || title;
    } else if (aiArtist.songs && aiArtist.songs.length > 0) {
      const nonCollidingSong = aiArtist.songs.find(
        (s) => !usedSongCores.has(normalizeGrammySongCore(s))
      );
      title =
        nonCollidingSong && usedSongCores.has(normalizeGrammySongCore(aiArtist.songs[(seedBase + slotIdx) % aiArtist.songs.length]))
          ? nonCollidingSong
          : aiArtist.songs[(seedBase + slotIdx) % aiArtist.songs.length];
      cover = getSongCoverArt(aiArtist.name, title, aiArtist.photo);
      audioSongTitle = title;
    }

    const aiCredits = getCategoryCreditLines({
      category,
      artistName: aiArtist.name,
      isPlayer: false,
    });

    list.push({
      title,
      artist: aiArtist.name,
      isPlayer: false,
      cover,
      creditsLine1: aiCredits.line1,
      creditsLine2: aiCredits.line2,
      audioSongTitle,
      isAlbumNom: isAlbumCat,
    });
    slotIdx++;
  }

  return list;
}

export function buildGrammyCategoryBundles(
  artist: ArtistProfile,
  nominations: GrammyNomination[]
): CategoryReelBundle[] {
  // Deduplicate by year-category-workTitle
  const seen = new Set<string>();
  const uniqueNoms = nominations.filter((h) => {
    const key = `${h.year}-${h.category}-${h.workTitle}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return uniqueNoms.map((nom) => {
    const isPlayerNominated =
      nom.isPlayerNominated !== undefined
        ? nom.isPlayerNominated
        : !nom.id.startsWith('allnom-') &&
          (!nom.nomineesSnapshot || nom.nomineesSnapshot.some((s) => s.isPlayer));

    const { song: resolvedPlayerSong, reasonLabel } = isPlayerNominated
      ? resolvePlayerSongForCategory(artist, nom)
      : { song: null, reasonLabel: 'Official Academy Nominee Slate' };

    const catLower = (nom.category || '').toLowerCase();
    const isArtistCat = catLower.includes('new artist');
    const isAlbumCat = catLower.includes('album');
    const isMvOrRoty =
      catLower.includes('music video') ||
      catLower.includes('record of the year') ||
      catLower.includes('song of the year') ||
      catLower.includes('performance');

    const visualOptions: Array<{ label: string; url: string }> = [];
    const seenUrls = new Set<string>();
    const pushVisual = (label: string, url?: string | null) => {
      if (url && !seenUrls.has(url)) {
        seenUrls.add(url);
        visualOptions.push({ label, url });
      }
    };

    if (isPlayerNominated) {
      const linkedMv = (artist.youtubeVideos || []).find(
        (v) =>
          (resolvedPlayerSong && v.songId === resolvedPlayerSong.id && v.type === 'Official Music Video') ||
          (v.title && v.title.toLowerCase().includes((nom.workTitle || '').toLowerCase()) && v.type === 'Official Music Video')
      );

      if (isArtistCat) {
        pushVisual('Artist Promo / Red Carpet Photo', artist.profilePic);
        if (resolvedPlayerSong?.coverArt) pushVisual(`Biggest Song Cover (${resolvedPlayerSong.title})`, resolvedPlayerSong.coverArt);
        if (linkedMv?.thumbnail) pushVisual('Music Video Still', linkedMv.thumbnail);
      } else if (isMvOrRoty && linkedMv?.thumbnail) {
        pushVisual('Music Video Still', linkedMv.thumbnail);
        pushVisual('Official Cover Art', nom.coverArt || resolvedPlayerSong?.coverArt);
        pushVisual('Artist Promo Photo', artist.profilePic);
      } else {
        pushVisual('Official Cover Art', nom.coverArt || resolvedPlayerSong?.coverArt);
        if (linkedMv?.thumbnail) pushVisual('Music Video Still', linkedMv.thumbnail);
        pushVisual('Artist Promo Photo', artist.profilePic);
      }
    }

    const defaultPlayerVisual = isPlayerNominated
      ? visualOptions[0]?.url || nom.coverArt || artist.profilePic || null
      : nom.coverArt || null;

    const playerCollabs = isPlayerNominated
      ? resolveCollaboratorsForNomination(artist, nom, resolvedPlayerSong)
      : [];
    const billedPlayerArtist = formatBilledArtistLine(artist.name, playerCollabs);

    // If snapshot already exists, restore it (and ensure special video+audio nominees are present in their categories)
    if (nom.nomineesSnapshot && nom.nomineesSnapshot.length >= 2) {
      const inSpecialRap = isSpecialRapVideoCategory(nom.category);
      const inPopDuo = isBestPopDuoCategory(nom.category);
      let restoredNominees: NomineeDisplayItem[] = nom.nomineesSnapshot.map((s) => {
        const isPl = s.isPlayer;
        const isStunna = s.artist.toLowerCase() === STUNNA_SANDY_ARTIST.toLowerCase();
        const isCardiUp = !isPl && inSpecialRap && s.artist.toLowerCase() === CARDI_B_ARTIST.toLowerCase();
        const isYungMiami = !isPl && inSpecialRap && s.artist.toLowerCase() === YUNG_MIAMI_ARTIST.toLowerCase();
        const isDrakeJanice = !isPl && inSpecialRap && s.artist.toLowerCase() === DRAKE_ARTIST.toLowerCase();
        const isLilBaby = !isPl && inSpecialRap && s.artist.toLowerCase() === LIL_BABY_ARTIST.toLowerCase();
        const isJT = !isPl && inSpecialRap && s.artist.toLowerCase() === JT_ARTIST.toLowerCase();
        const isCharliGuess =
          !isPl &&
          inPopDuo &&
          (s.artist.toLowerCase() === CHARLI_GUESS_ARTIST.toLowerCase() ||
            (s.artist.toLowerCase().includes('charli') && s.title.toLowerCase().includes('guess')));
        const isKatseyeHootie =
          !isPl &&
          inPopDuo &&
          s.artist.toLowerCase() === KATSEYE_HOOTIE_ARTIST.toLowerCase();
        const isRoseApt =
          !isPl &&
          inPopDuo &&
          (s.artist.toLowerCase() === ROSE_APT_ARTIST.toLowerCase() ||
            s.artist.toLowerCase() === 'rosé & bruno mars' ||
            ((s.artist.toLowerCase().includes('rosé') || s.artist.toLowerCase().includes('rose')) &&
              s.title.toLowerCase().includes('apt')));
        const isChxrryBottles =
          !isPl &&
          inPopDuo &&
          (s.artist.toLowerCase() === CHXRRY_BOTTLES_ARTIST.toLowerCase() ||
            (s.artist.toLowerCase().includes('chxrry') && s.title.toLowerCase().includes('bottles')));
        const isTameDracula =
          !isPl &&
          inPopDuo &&
          (s.artist.toLowerCase() === TAME_DRACULA_ARTIST.toLowerCase() ||
            (s.artist.toLowerCase().includes('tame impala') && s.title.toLowerCase().includes('dracula')));
        const isTiesto1035 =
          !isPl &&
          inPopDuo &&
          (s.artist.toLowerCase() === TIESTO_1035_ARTIST.toLowerCase() ||
            ((s.artist.toLowerCase().includes('tiësto') || s.artist.toLowerCase().includes('tiesto')) &&
              s.title.includes('10:35')));
        const cr = getCategoryCreditLines({
          category: nom.category,
          artistName: isPl
            ? artist.name
            : isCharliGuess
            ? 'Charli xcx'
            : isRoseApt
            ? 'ROSÉ'
            : isChxrryBottles
            ? 'Chxrry'
            : isTameDracula
            ? 'Tame Impala'
            : isTiesto1035
            ? 'Tiësto'
            : s.artist,
          featuredArtists: isPl
            ? playerCollabs
            : isCharliGuess
            ? ['Billie Eilish']
            : isRoseApt
            ? ['Bruno Mars']
            : isChxrryBottles
            ? ['Mariah the Scientist']
            : isTameDracula
            ? ['JENNIE']
            : isTiesto1035
            ? ['Tate McRae']
            : undefined,
          recordLabel: isPl
            ? artist.recordLabel
            : isStunna
            ? 'Stunna Sandy Records'
            : isCardiUp || isCharliGuess
            ? 'Atlantic Records'
            : isRoseApt
            ? 'THEBLACKLABEL / Atlantic Records'
            : isKatseyeHootie
            ? 'HYBE x Geffen Records'
            : isChxrryBottles
            ? 'XO / Republic Records'
            : isTameDracula
            ? 'Modular / Interscope Records'
            : isTiesto1035
            ? 'Musical Freedom / Atlantic Records'
            : isYungMiami
            ? 'Quality Control Music'
            : isDrakeJanice
            ? 'OVO Sound / Republic Records'
            : isLilBaby || isJT
            ? 'Quality Control Music / Motown'
            : undefined,
          isPlayer: isPl,
          customCredits: isPl && playerCollabs.length > 0 ? undefined : s.credits,
        });
        return {
          title: isStunna
            ? STUNNA_SANDY_SONG
            : isCardiUp
            ? CARDI_B_SONG
            : isYungMiami
            ? YUNG_MIAMI_SONG
            : isDrakeJanice
            ? DRAKE_SONG
            : isLilBaby
            ? LIL_BABY_SONG
            : isJT
            ? JT_SONG
            : isCharliGuess
            ? CHARLI_GUESS_SONG
            : isKatseyeHootie
            ? KATSEYE_HOOTIE_SONG
            : isRoseApt
            ? ROSE_APT_SONG
            : isChxrryBottles
            ? CHXRRY_BOTTLES_SONG
            : isTameDracula
            ? TAME_DRACULA_SONG
            : isTiesto1035
            ? TIESTO_1035_SONG
            : s.title,
          artist: isPl
            ? billedPlayerArtist
            : isCharliGuess
            ? CHARLI_GUESS_ARTIST
            : isKatseyeHootie
            ? KATSEYE_HOOTIE_ARTIST
            : isRoseApt
            ? ROSE_APT_ARTIST
            : isChxrryBottles
            ? CHXRRY_BOTTLES_ARTIST
            : isTameDracula
            ? TAME_DRACULA_ARTIST
            : isTiesto1035
            ? TIESTO_1035_ARTIST
            : s.artist,
          featuredArtists: isPl
            ? playerCollabs
            : isCharliGuess
            ? ['Billie Eilish']
            : isRoseApt
            ? ['Bruno Mars']
            : isChxrryBottles
            ? ['Mariah the Scientist']
            : isTameDracula
            ? ['JENNIE']
            : isTiesto1035
            ? ['Tate McRae']
            : undefined,
          isPlayer: isPl,
          cover: isPl
            ? defaultPlayerVisual || s.cover
            : isStunna || isCardiUp || isYungMiami || isDrakeJanice || isLilBaby || isJT || isCharliGuess || isKatseyeHootie || isRoseApt || isChxrryBottles || isTameDracula || isTiesto1035
            ? null
            : s.cover,
          videoUrl: isStunna
            ? STUNNA_SANDY_VIDEO_URL
            : isCardiUp
            ? CARDI_B_VIDEO_URL
            : isYungMiami
            ? YUNG_MIAMI_VIDEO_URL
            : isDrakeJanice
            ? DRAKE_VIDEO_URL
            : isLilBaby
            ? LIL_BABY_VIDEO_URL
            : isJT
            ? JT_VIDEO_URL
            : isCharliGuess
            ? CHARLI_GUESS_VIDEO_URL
            : isKatseyeHootie
            ? KATSEYE_HOOTIE_VIDEO_URL
            : isRoseApt
            ? ROSE_APT_VIDEO_URL
            : isChxrryBottles
            ? CHXRRY_BOTTLES_VIDEO_URL
            : isTameDracula
            ? TAME_DRACULA_VIDEO_URL
            : isTiesto1035
            ? TIESTO_1035_VIDEO_URL
            : s.videoUrl || null,
          audioUrl: isStunna
            ? STUNNA_SANDY_VIDEO_URL
            : isCardiUp
            ? CARDI_B_VIDEO_URL
            : isYungMiami
            ? YUNG_MIAMI_VIDEO_URL
            : isDrakeJanice
            ? DRAKE_VIDEO_URL
            : isLilBaby
            ? LIL_BABY_VIDEO_URL
            : isJT
            ? JT_VIDEO_URL
            : isCharliGuess
            ? CHARLI_GUESS_VIDEO_URL
            : isKatseyeHootie
            ? KATSEYE_HOOTIE_VIDEO_URL
            : isRoseApt
            ? ROSE_APT_VIDEO_URL
            : isChxrryBottles
            ? CHXRRY_BOTTLES_VIDEO_URL
            : isTameDracula
            ? TAME_DRACULA_VIDEO_URL
            : isTiesto1035
            ? TIESTO_1035_VIDEO_URL
            : s.audioUrl || null,
          creditsLine1: cr.line1,
          creditsLine2: cr.line2,
          audioSongTitle: isStunna
            ? STUNNA_SANDY_SONG
            : isCardiUp
            ? CARDI_B_SONG
            : isYungMiami
            ? YUNG_MIAMI_SONG
            : isDrakeJanice
            ? DRAKE_SONG
            : isLilBaby
            ? LIL_BABY_SONG
            : isJT
            ? JT_SONG
            : isCharliGuess
            ? CHARLI_GUESS_SONG
            : isKatseyeHootie
            ? KATSEYE_HOOTIE_SONG
            : isRoseApt
            ? ROSE_APT_SONG
            : isChxrryBottles
            ? CHXRRY_BOTTLES_SONG
            : isTameDracula
            ? TAME_DRACULA_SONG
            : isTiesto1035
            ? TIESTO_1035_SONG
            : s.audioSongTitle || (isPl ? resolvedPlayerSong?.title || s.title : s.title),
          isAlbumNom: isAlbumCat,
        };
      });

      if (inSpecialRap || inPopDuo) {
        const presets = getSpecialCategoryVideoPresets(nom.category);
        const targetAiCount = isPlayerNominated ? 5 : 6;
        const playerSongTitles = isPlayerNominated
          ? [nom.workTitle, resolvedPlayerSong?.title].filter((t): t is string => Boolean(t))
          : [];
        const conflictParams = isPlayerNominated
          ? {
              primaryArtistName: artist.name,
              collabArtists: playerCollabs,
              songTitles: playerSongTitles,
            }
          : undefined;

        const existingPlayerIdx = restoredNominees.findIndex((n) => n.isPlayer);
        let playerItem = existingPlayerIdx >= 0 ? restoredNominees[existingPlayerIdx] : null;
        if (isPlayerNominated && !playerItem) {
          const playerCredits = getCategoryCreditLines({
            category: nom.category,
            artistName: artist.name,
            featuredArtists: playerCollabs,
            recordLabel: artist.recordLabel,
            isPlayer: true,
          });
          playerItem = {
            title: nom.workTitle,
            artist: billedPlayerArtist,
            featuredArtists: playerCollabs,
            isPlayer: true,
            cover: defaultPlayerVisual,
            creditsLine1: playerCredits.line1,
            creditsLine2: playerCredits.line2,
            audioSongTitle: resolvedPlayerSong?.title || nom.workTitle,
            isAlbumNom: isAlbumCat,
          };
        }

        const presetByVideo = new Map(
          presets.filter((p) => Boolean(p.videoUrl)).map((p) => [p.videoUrl!, p])
        );

        // Identify presets already in the snapshot that do NOT have a primary conflict with the player
        const existingPresetItems: NomineeDisplayItem[] = [];
        const seenPresetUrls = new Set<string>();
        const existingNonPresetAi: NomineeDisplayItem[] = [];

        restoredNominees.forEach((n) => {
          if (n.isPlayer) return;
          if (n.videoUrl && presetByVideo.has(n.videoUrl)) {
            if (seenPresetUrls.has(n.videoUrl)) return;
            if (conflictParams && doesNomineeConflictWithPlayer(n, conflictParams) === 'primary') {
              return;
            }
            seenPresetUrls.add(n.videoUrl);
            existingPresetItems.push(n);
          } else if (
            !conflictParams ||
            doesNomineeConflictWithPlayer(n, conflictParams) === null
          ) {
            existingNonPresetAi.push(n);
          }
        });

        let selectedPresets: NomineeDisplayItem[];
        if (!isPlayerNominated) {
          // Always include all 6 presets, preserving snapshot order where already present
          const missingPresets = presets.filter(
            (p) => !p.videoUrl || !seenPresetUrls.has(p.videoUrl)
          );
          selectedPresets = [...existingPresetItems, ...missingPresets].slice(0, 6);
        } else {
          // Player is nominated: max 5 AI slots; remove matching name/song preset first, otherwise 1 preset
          const allowedPresets = conflictParams
            ? presets.filter((p) => doesNomineeConflictWithPlayer(p, conflictParams) !== 'primary')
            : [...presets];
          const allowedUrls = new Set(allowedPresets.map((p) => p.videoUrl).filter(Boolean));

          let kept = existingPresetItems.filter((n) => n.videoUrl && allowedUrls.has(n.videoUrl));
          if (kept.length > targetAiCount && conflictParams) {
            const nonCollab = kept.filter(
              (n) => doesNomineeConflictWithPlayer(n, conflictParams) !== 'collab'
            );
            const collab = kept.filter(
              (n) => doesNomineeConflictWithPlayer(n, conflictParams) === 'collab'
            );
            kept = [...nonCollab, ...collab].slice(0, targetAiCount);
          } else if (kept.length > targetAiCount) {
            kept = kept.slice(0, targetAiCount);
          }

          if (kept.length < targetAiCount) {
            const keptUrls = new Set(kept.map((n) => n.videoUrl).filter(Boolean));
            const remainingAllowed = allowedPresets.filter(
              (p) => !p.videoUrl || !keptUrls.has(p.videoUrl)
            );
            const preferred = conflictParams
              ? [
                  ...remainingAllowed.filter(
                    (p) => doesNomineeConflictWithPlayer(p, conflictParams) !== 'collab'
                  ),
                  ...remainingAllowed.filter(
                    (p) => doesNomineeConflictWithPlayer(p, conflictParams) === 'collab'
                  ),
                ]
              : remainingAllowed;
            for (const candidate of preferred) {
              if (kept.length >= targetAiCount) break;
              kept.push(candidate);
            }
          }
          selectedPresets = kept;
        }

        const aiSlots: NomineeDisplayItem[] = [...selectedPresets];
        if (aiSlots.length < targetAiCount) {
          for (const extra of existingNonPresetAi) {
            if (aiSlots.length >= targetAiCount) break;
            aiSlots.push(extra);
          }
        }
        if (aiSlots.length < targetAiCount) {
          const usedArtists = [
            ...(isPlayerNominated ? [artist.name, ...playerCollabs] : []),
            ...aiSlots.flatMap((a) => [a.artist, ...(a.featuredArtists || [])]),
          ];
          const usedTitles = [
            ...playerSongTitles,
            ...aiSlots.map((a) => a.title),
          ];
          const extraAi = buildAiNomineesRoster({
            category: nom.category,
            seedKey: `${nom.year}-${nom.category}-${nom.workTitle}-${nom.id}-fill`,
            count: targetAiCount - aiSlots.length,
            excludeArtists: usedArtists,
            excludeSongTitles: usedTitles,
            isPlayerNominated,
            skipSpecialPresets: true,
          });
          aiSlots.push(...extraAi);
        }

        if (isPlayerNominated && playerItem) {
          const insertIdx =
            existingPlayerIdx >= 0 && existingPlayerIdx <= aiSlots.length
              ? existingPlayerIdx
              : 0;
          restoredNominees = [
            ...aiSlots.slice(0, insertIdx),
            playerItem,
            ...aiSlots.slice(insertIdx),
          ].slice(0, 6);
        } else {
          restoredNominees = aiSlots.slice(0, 6);
        }
      }

      return {
        nom,
        nominees: restoredNominees,
        isPlayerNominated,
        resolvedPlayerSong,
        playerSongReason: reasonLabel,
        defaultPlayerVisual,
        visualOptions,
      };
    }

    const seedBase = (nom.id + nom.category + nom.workTitle + nom.year)
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

    const nomineesList: NomineeDisplayItem[] = [];

    if (isPlayerNominated) {
      const playerCredits = getCategoryCreditLines({
        category: nom.category,
        artistName: artist.name,
        featuredArtists: playerCollabs,
        recordLabel: artist.recordLabel,
        isPlayer: true,
      });

      nomineesList.push({
        title: nom.workTitle,
        artist: billedPlayerArtist,
        featuredArtists: playerCollabs,
        isPlayer: true,
        cover: defaultPlayerVisual,
        creditsLine1: playerCredits.line1,
        creditsLine2: playerCredits.line2,
        audioSongTitle: resolvedPlayerSong?.title || nom.workTitle,
        isAlbumNom: isAlbumCat,
      });
    }

    const aiNominees = buildAiNomineesRoster({
      category: nom.category,
      seedKey: `${nom.year}-${nom.category}-${nom.workTitle}-${nom.id}`,
      count: isPlayerNominated ? 5 : 6,
      excludeArtists: [artist.name, ...playerCollabs],
      excludePrimaryArtist: artist.name,
      excludeCollabArtists: playerCollabs,
      excludeSongTitles: isPlayerNominated
        ? [nom.workTitle, resolvedPlayerSong?.title].filter((t): t is string => Boolean(t))
        : [],
      isPlayerNominated,
    });
    nomineesList.push(...aiNominees);

    // Deterministic order seeded by nom.id
    nomineesList.sort((a, b) => {
      const ha = (a.title.charCodeAt(0) * 17 + seedBase) % 97;
      const hb = (b.title.charCodeAt(0) * 17 + seedBase) % 97;
      return ha - hb;
    });

    return {
      nom,
      nominees: nomineesList,
      isPlayerNominated,
      resolvedPlayerSong,
      playerSongReason: reasonLabel,
      defaultPlayerVisual,
      visualOptions,
    };
  });
}

/**
 * Generates the complete Academy shortlist for ALL 33 GRAMMY categories for a given year,
 * preserving any player nominations (and ensuring Stunna Sandy - "Make It Look Sexy" is in Best Rap Song).
 */
export function buildAllCategoryNominationsForYear(
  artist: ArtistProfile,
  year: number,
  playerNomsForYear: GrammyNomination[] = []
): GrammyNomination[] {
  const playerByCat = new Map<string, GrammyNomination>();
  (playerNomsForYear || []).forEach((n) => {
    const key = (n.category || '').toLowerCase().trim();
    if (key && !playerByCat.has(key)) {
      playerByCat.set(key, n);
    }
  });

  return GRAMMY_CATEGORIES.map((cat) => {
    const existingPlayerNom = playerByCat.get(cat.name.toLowerCase().trim());
    if (existingPlayerNom) {
      const enriched = buildGrammyCategoryBundles(artist, [existingPlayerNom])[0];
      return {
        ...existingPlayerNom,
        isPlayerNominated: true,
        nomineesSnapshot: enriched.nominees.map((n) => ({
          title: n.title,
          artist: n.artist,
          isPlayer: n.isPlayer,
          cover: n.cover ?? null,
          videoUrl: n.videoUrl ?? null,
          audioUrl: n.audioUrl ?? null,
          credits: `${n.creditsLine1} | ${n.creditsLine2}`,
          audioSongTitle: n.audioSongTitle,
        })),
      };
    }

    const aiOnlyNomBase: GrammyNomination = {
      id: `allnom-${year}-${cat.id}`,
      year,
      category: cat.name,
      workTitle: cat.name,
      isWinner: false,
      coverArt: null,
      isPlayerNominated: false,
    };

    const bundle = buildGrammyCategoryBundles(artist, [aiOnlyNomBase])[0];
    const lead =
      bundle.nominees.find((n) => n.artist.toLowerCase() === STUNNA_SANDY_ARTIST.toLowerCase()) ||
      bundle.nominees[0];

    return {
      ...aiOnlyNomBase,
      workTitle: lead?.title || cat.name,
      artistName: lead?.artist,
      coverArt: lead?.cover ?? null,
      isPlayerNominated: false,
      nomineesSnapshot: bundle.nominees.map((n) => ({
        title: n.title,
        artist: n.artist,
        isPlayer: false,
        cover: n.cover ?? null,
        videoUrl: n.videoUrl ?? null,
        audioUrl: n.audioUrl ?? null,
        credits: `${n.creditsLine1} | ${n.creditsLine2}`,
        audioSongTitle: n.audioSongTitle,
      })),
    };
  });
}

export function generateGrammyVideoTwitterPosts(params: {
  artist: ArtistProfile;
  videoDataUrl: string;
  nom: GrammyNomination;
  isWinnerMode: boolean;
  isFullNight: boolean;
  editionLabel: string;
  aspectRatio: '16:9' | '9:16';
}): Tweet[] {
  const { artist, videoDataUrl, nom, isWinnerMode, isFullNight, editionLabel, aspectRatio } = params;
  const followers = artist.stats?.twitterFollowers || artist.stats?.followers || 50000;
  const handle = artist.name.replace(/\s+/g, '').toLowerCase();
  const postedDay = (artist.currentYear * 365) + (artist.currentMonth * 30) + artist.currentDay;

  const tweetText = isFullNight
    ? `✨ Still taking it all in… Full highlights from The ${editionLabel} Annual #GRAMMYs! Grateful for every single nomination and everyone streaming the music. 🏆💜`
    : isWinnerMode && nom.isWinner
    ? `🏆 GRAMMY WINNER!! "${nom.workTitle}" just took home ${nom.category} at the ${editionLabel} Annual #GRAMMYs! Thank you to the Recording Academy & every fan who made this possible!! 🤍✨`
    : `✨ Official #GRAMMYs ${nom.category} nominee spotlight for "${nom.workTitle}"! Honored to be nominated at The ${editionLabel} Annual GRAMMY Awards. 💜🏆`;

  const playerTweet: Tweet = {
    id: `tweet-grammy-vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    authorHandle: handle,
    authorName: artist.name,
    authorAvatar: artist.profilePic,
    content: tweetText,
    timestamp: 'Just now',
    likes: Math.floor(followers * 0.22) + 4500,
    retweets: Math.floor(followers * 0.08) + 1400,
    replies: Math.floor(followers * 0.03) + 520,
    views: Math.floor(followers * 1.45) + 38000,
    isVerified: true,
    media: videoDataUrl,
    aspectRatio: aspectRatio === '9:16' ? '9/16' : '16/9',
    isPlayerTweet: true,
    postedDay,
  };

  const popBaseQuote: Tweet = {
    id: `popbase-grammy-vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    authorHandle: 'PopBase',
    authorName: 'Pop Base',
    authorAvatar: POP_BASE_AVATAR,
    content: isWinnerMode && nom.isWinner
      ? `🏆 ${artist.name} celebrates winning ${nom.category} for "${nom.workTitle}" at the ${editionLabel} Annual #GRAMMYs:`
      : `✨ ${artist.name} shares official #GRAMMYs nominee reel for ${isFullNight ? 'their nominated categories' : nom.category}:`,
    timestamp: 'Just now',
    likes: Math.floor(followers * 0.14) + 18500,
    retweets: Math.floor(followers * 0.04) + 3900,
    replies: Math.floor(followers * 0.015) + 890,
    views: Math.floor(followers * 1.1) + 210000,
    isVerified: true,
    quotedTweet: playerTweet,
    isPlayerTweet: false,
    postedDay,
  };

  const stanReply1: Tweet = {
    id: `stan-grammy-1-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    authorHandle: `${handle.slice(0, 8)}archives`,
    authorName: `${artist.name} Daily`,
    authorAvatar: artist.profilePic,
    content: isWinnerMode && nom.isWinner
      ? `@${handle} HISTORIC GRAMMY WINNER!! THAT REEL GAVE ME CHILLS 😭🏆🔥 #GRAMMYs`
      : `@${handle} the copper prism reel with "${nom.workTitle}" looks SO cinematic!! manifesting that trophy 🏆💜`,
    timestamp: 'Just now',
    likes: Math.floor(followers * 0.04) + 1200,
    retweets: Math.floor(followers * 0.01) + 260,
    replies: 48,
    views: Math.floor(followers * 0.2) + 18000,
    isVerified: false,
    isPlayerTweet: false,
    postedDay,
  };

  return [popBaseQuote, playerTweet, stanReply1];
}
