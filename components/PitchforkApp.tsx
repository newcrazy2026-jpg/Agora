
import React, { useMemo } from 'react';
import { ArtistProfile, Song, ReleaseType } from '../types';
import { Icons, MONTHS, PITCHFORK_SNIPPETS } from '../constants';

interface PitchforkAppProps {
  artist: ArtistProfile;
  onBack: () => void;
}

interface Review {
  songId: string;
  title: string;
  artist: string;
  score: string;
  isBestNewMusic: boolean;
  snippet: string;
  genre: string;
  date: string;
  coverArt: string | null;
  type: ReleaseType | 'Track';
  trackCount?: number;
  cohesionRating?: 'Cohesive & Lean' | 'Balanced' | 'Streaming Bloat' | 'Severe Bloat';
  lyricTierSummary?: string;
  productionTierSummary?: string;
}

const PitchforkApp: React.FC<PitchforkAppProps> = ({ artist, onBack }) => {
  const reviews: Review[] = useMemo(() => {
    const nowVal = artist.currentYear * 10000 + artist.currentMonth * 100 + artist.currentDay;
    const releasedSongs = (artist.songs || []).filter(s => s.status === 'Released');
    
    const items: Review[] = [];
    const processedProjectKeys = new Set<string>();

    // 1. Process EPs and Albums (Grouped reviews evaluated for cohesion, bloat, lyrics, production)
    releasedSongs.forEach(song => {
      if (song.releaseType === ReleaseType.EP || song.releaseType === ReleaseType.ALBUM) {
        const relDate = song.releaseDate;
        const relVal = relDate ? relDate.year * 10000 + relDate.month * 100 + relDate.day : 0;
        
        // Ensure Project review only exists if the date has arrived
        if (nowVal >= relVal) {
          const key = `project-${song.projectTitle}-${relVal}`;
          if (!processedProjectKeys.has(key)) {
            processedProjectKeys.add(key);
            
            // Gather all songs in this album project
            const projectSongs = releasedSongs.filter(
              s => s.projectTitle === song.projectTitle && s.releaseType === song.releaseType
            );
            const trackCount = projectSongs.length > 0 ? projectSongs.length : 10;

            // Cohesion & Bloat Scoring
            let cohesionBonus = 0;
            let cohesionRating: 'Cohesive & Lean' | 'Balanced' | 'Streaming Bloat' | 'Severe Bloat' = 'Balanced';
            
            if (song.releaseType === ReleaseType.ALBUM) {
              if (trackCount >= 8 && trackCount <= 14) {
                // Optimal album cohesion sweet spot
                cohesionBonus = 1.3;
                cohesionRating = 'Cohesive & Lean';
              } else if (trackCount >= 15 && trackCount <= 18) {
                cohesionBonus = 0.3;
                cohesionRating = 'Balanced';
              } else if (trackCount >= 19 && trackCount <= 24) {
                // Streaming Bloat penalty
                cohesionBonus = -1.4;
                cohesionRating = 'Streaming Bloat';
              } else if (trackCount >= 25) {
                // Severe Bloat penalty (e.g. 30 tracks)
                cohesionBonus = -2.6;
                cohesionRating = 'Severe Bloat';
              } else {
                // Under 8 tracks for an album feels skimpy
                cohesionBonus = -0.4;
                cohesionRating = 'Balanced';
              }
            } else {
              // EP
              if (trackCount >= 4 && trackCount <= 7) {
                cohesionBonus = 0.8;
                cohesionRating = 'Cohesive & Lean';
              } else if (trackCount >= 8) {
                cohesionBonus = -0.6;
                cohesionRating = 'Streaming Bloat';
              } else {
                cohesionBonus = 0.2;
                cohesionRating = 'Balanced';
              }
            }

            // Lyric Depth Evaluation across project
            let lyricScoreSum = 0;
            projectSongs.forEach(ps => {
              if (ps.lyricDepth === 'Deep / Conceptual') lyricScoreSum += 1.5;
              else if (ps.lyricDepth === 'Standard Pop / Story') lyricScoreSum += 0.5;
              else if (ps.lyricDepth === 'Simple / Repetitive') lyricScoreSum -= 1.0;
              else lyricScoreSum += 0.3;
            });
            const avgLyricMod = projectSongs.length > 0 ? lyricScoreSum / projectSongs.length : 0.3;

            // Production Tier Evaluation across project
            let prodScoreSum = 0;
            projectSongs.forEach(ps => {
              if (ps.productionTier === 'Masterclass / Legendary Producer') prodScoreSum += 1.6;
              else if (ps.productionTier === 'Industry Pro / Polished') prodScoreSum += 0.6;
              else if (ps.productionTier === 'DIY / Rough Demo') prodScoreSum -= 1.0;
              else prodScoreSum += 0.3;
            });
            const avgProdMod = projectSongs.length > 0 ? prodScoreSum / projectSongs.length : 0.3;

            // Studio Tier modifier
            let studioScoreSum = 0;
            projectSongs.forEach(ps => {
              if (ps.studioTier === 'Top Tier Studio ($5,000)') studioScoreSum += 0.5;
              else if (ps.studioTier === 'Indie Studio ($1,200)') studioScoreSum += 0.1;
              else if (ps.studioTier === 'Home Studio ($250)') studioScoreSum -= 0.4;
            });
            const avgStudioMod = projectSongs.length > 0 ? studioScoreSum / projectSongs.length : 0;

            // Seed based on project identity
            const seedVal = (song.projectTitle || song.id).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
            const seedVariance = ((seedVal % 15) - 7) / 10; // -0.7 to +0.7

            // Calculate final critical score on a 0.0 to 10.0 scale
            const rawScore = 5.2 + seedVariance + cohesionBonus + avgLyricMod + avgProdMod + avgStudioMod;
            const finalScore = Math.min(10.0, Math.max(1.5, rawScore));
            const isBestNewMusic = finalScore >= 8.4;

            // Dynamic snippet based on bloat and critical standing
            let snippet = "";
            if (cohesionRating === 'Severe Bloat') {
              snippet = `An exhausting, ${trackCount}-track streaming-era content marathon where flashes of brilliance are swallowed whole by algorithm-chasing filler.`;
            } else if (cohesionRating === 'Streaming Bloat') {
              snippet = `Burdened by ${trackCount} tracks and excessive studio padding, diluting what could have been a sharp artistic statement into a bloated playlist.`;
            } else if (finalScore >= 8.8) {
              snippet = `An immaculate, exquisitely sequenced masterwork that pairs conceptual lyrical ambition with breathtaking sonic architecture.`;
            } else if (finalScore >= 8.4) {
              snippet = `A lean, thrillingly cohesive triumph of contemporary soundcraft with razor-sharp songwriting and zero wasted space.`;
            } else if (finalScore >= 7.5) {
              snippet = `An assured, stylish project showcasing luminous production polish and budding conceptual depth across a focused tracklist.`;
            } else if (finalScore >= 6.0) {
              snippet = `Delivers vibrant individual highlights and crisp production, though occasionally leaning on familiar stylistic formulas.`;
            } else if (finalScore >= 4.5) {
              snippet = `Hampered by predictable lyrical tropes and uneven mixing, struggling to sustain momentum throughout the record.`;
            } else {
              snippet = `A disjointed and undercooked collection of demo-grade sketches that strains to establish genuine artistic identity.`;
            }

            const dateStr = relDate ? `${MONTHS[relDate.month]} ${relDate.day}, ${relDate.year}` : 'N/A';

            items.push({
              songId: song.id,
              title: song.projectTitle || song.title,
              artist: artist.name,
              score: finalScore.toFixed(1),
              isBestNewMusic,
              snippet,
              genre: song.genre.toUpperCase(),
              date: dateStr,
              coverArt: song.coverArt,
              type: song.releaseType,
              trackCount,
              cohesionRating,
              lyricTierSummary: avgLyricMod > 0.8 ? 'Deep & Conceptual' : avgLyricMod < 0 ? 'Simple & Repetitive' : 'Standard Storytelling',
              productionTierSummary: avgProdMod > 0.8 ? 'Masterclass Production' : avgProdMod < 0 ? 'DIY Demo Grade' : 'Industry Polished',
            });
          }
        }
      }
    });

    // 2. Process Standalone Singles (Track reviews evaluated for lyrics and production tier)
    releasedSongs.forEach(song => {
      if (song.wasSingle) {
        const relDate = song.originalReleaseDate || song.releaseDate;
        const relVal = relDate ? relDate.year * 10000 + relDate.month * 100 + relDate.day : 0;
        
        // Ensure Single review only exists if the date has arrived
        if (nowVal >= relVal) {
          const key = `single-${song.id}`;
          if (!processedProjectKeys.has(key)) {
            processedProjectKeys.add(key);

            let lyricMod = 0.3;
            if (song.lyricDepth === 'Deep / Conceptual') lyricMod = 1.6;
            else if (song.lyricDepth === 'Standard Pop / Story') lyricMod = 0.5;
            else if (song.lyricDepth === 'Simple / Repetitive') lyricMod = -1.1;

            let prodMod = 0.3;
            if (song.productionTier === 'Masterclass / Legendary Producer') prodMod = 1.7;
            else if (song.productionTier === 'Industry Pro / Polished') prodMod = 0.6;
            else if (song.productionTier === 'DIY / Rough Demo') prodMod = -1.1;

            let studioMod = 0;
            if (song.studioTier === 'Top Tier Studio ($5,000)') studioMod = 0.5;
            else if (song.studioTier === 'Indie Studio ($1,200)') studioMod = 0.1;
            else if (song.studioTier === 'Home Studio ($250)') studioMod = -0.4;

            const seedVal = song.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
            const seedVariance = ((seedVal % 15) - 7) / 10;

            const rawScore = 5.2 + seedVariance + lyricMod + prodMod + studioMod;
            const finalScore = Math.min(10.0, Math.max(1.5, rawScore));
            const isBestNewMusic = finalScore >= 8.4;

            let snippet = "";
            if (finalScore >= 8.8) {
              snippet = `A breathtaking, masterfully constructed single that showcases world-class production and penetrating lyrical precision.`;
            } else if (finalScore >= 8.4) {
              snippet = `An electrifying single loaded with hypnotic hooks and surgical studio execution, rightfully earning Best New Track honors.`;
            } else if (finalScore >= 7.2) {
              snippet = `A potent, radio-ready earworm driven by crisp engineering and undeniable melodic charisma.`;
            } else if (finalScore >= 5.5) {
              snippet = `A competent single with serviceable production, though playing strictly inside well-worn genre boundaries.`;
            } else {
              snippet = `A rough, disjointed cut with uninspired lyrical phrasing and muddy mix dynamics.`;
            }

            const dateStr = relDate ? `${MONTHS[relDate.month]} ${relDate.day}, ${relDate.year}` : 'N/A';

            items.push({
              songId: song.id,
              title: song.title,
              artist: artist.name,
              score: finalScore.toFixed(1),
              isBestNewMusic,
              snippet,
              genre: song.genre.toUpperCase(),
              date: dateStr,
              coverArt: song.originalCoverArt || song.coverArt,
              type: 'Track',
              lyricTierSummary: song.lyricDepth || 'Standard',
              productionTierSummary: song.productionTier || 'Standard',
            });
          }
        }
      }
    });

    // Highest rated first
    return items.sort((a, b) => parseFloat(b.score) - parseFloat(a.score));
  }, [artist]);

  const heroReview = reviews[0];
  const otherReviews = reviews.slice(1);

  return (
    <div className="h-full w-full bg-zinc-950 flex flex-col overflow-hidden select-none">
      <div className="flex-1 w-full max-w-[430px] mx-auto bg-white text-black flex flex-col overflow-y-auto custom-scroll font-serif animate-in fade-in duration-500 border-x border-black/10 shadow-2xl">
        {/* Pitchfork Header */}
        <header className="bg-white border-b border-zinc-200 sticky top-0 z-50 shrink-0">
          <div className="px-4 h-14 flex items-center justify-between gap-2">
            <button onClick={onBack} className="text-zinc-500 hover:text-black transition-colors flex items-center gap-1.5 font-sans text-[11px] font-bold uppercase tracking-wider shrink-0">
              <Icons.ArrowLeft /> BACK
            </button>

            <div className="flex flex-col items-center min-w-0">
              <h1 className="text-2xl font-black tracking-tighter italic leading-none">PITCHFORK</h1>
              <span className="text-[7px] font-bold font-sans tracking-[0.2em] mt-0.5 text-zinc-400 truncate">THE MOST TRUSTED VOICE IN MUSIC</span>
            </div>

            <div className="flex items-center justify-end text-zinc-800 shrink-0 w-10">
              <Icons.Search />
            </div>
          </div>

          {/* Sub-nav */}
          <div className="bg-[#1a1a1a] text-white py-1.5 px-4 overflow-x-auto no-scrollbar font-sans text-[9px] font-black uppercase tracking-[0.16em]">
            <div className="flex items-center gap-5">
              <span className="text-red-500 shrink-0">LATEST REVIEWS</span>
              {reviews.slice(0, 5).map(r => (
                <span key={r.songId} className="shrink-0 opacity-65 hover:opacity-100 cursor-pointer whitespace-nowrap">{r.artist}: {r.title}</span>
              ))}
            </div>
          </div>
        </header>

        <main className="w-full px-4 py-6 flex-1">
          {heroReview ? (
            <div className="grid grid-cols-1 gap-5 mb-8 border-b border-zinc-200 pb-8">
              <div className="relative aspect-square max-w-[280px] w-full mx-auto bg-zinc-100 overflow-hidden shadow-xl">
                {heroReview.coverArt ? (
                  <img src={heroReview.coverArt} className="w-full h-full object-cover" alt={heroReview.title} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center opacity-10"><Icons.Music /></div>
                )}
                {heroReview.isBestNewMusic && (
                  <div className="absolute top-0 right-0 bg-red-600 text-white px-4 py-1.5 font-sans font-black text-[9px] uppercase tracking-widest transform translate-x-[22%] translate-y-[45%] rotate-45 shadow-lg">
                    BEST NEW MUSIC
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded font-sans text-[9px] font-black uppercase tracking-widest">{heroReview.type}</span>
                    <span className="font-sans text-[10px] font-bold text-zinc-400">{heroReview.genre}</span>
                    {heroReview.trackCount && (
                      <span className="font-sans text-[9px] font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded">
                        {heroReview.trackCount} Tracks
                      </span>
                    )}
                    {heroReview.cohesionRating && (
                      <span className={`font-sans text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider ${
                        heroReview.cohesionRating === 'Cohesive & Lean'
                          ? 'bg-emerald-100 text-emerald-800'
                          : heroReview.cohesionRating === 'Severe Bloat'
                            ? 'bg-red-100 text-red-800'
                            : heroReview.cohesionRating === 'Streaming Bloat'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                      }`}>
                        {heroReview.cohesionRating}
                      </span>
                    )}
                  </div>
                  <h2 className="text-2xl font-black leading-tight tracking-tight uppercase italic">{heroReview.artist}</h2>
                  <h3 className="text-xl font-medium text-zinc-500 leading-snug">{heroReview.title}</h3>
                </div>

                {/* Score and Review Snippet */}
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-full border-4 border-black flex items-center justify-center shrink-0 shadow-md">
                    <span className="text-2xl font-black tabular-nums">{heroReview.score}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm leading-relaxed italic text-zinc-800">
                      "{heroReview.snippet}"
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <span className="font-sans text-[9px] font-black uppercase tracking-wider text-zinc-400">
                        By Pitchfork Staff • {heroReview.date}
                      </span>
                      {heroReview.lyricTierSummary && (
                        <span className="font-sans text-[9px] font-bold text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded">
                          ✍️ {heroReview.lyricTierSummary}
                        </span>
                      )}
                      {heroReview.productionTierSummary && (
                        <span className="font-sans text-[9px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                          🎛️ {heroReview.productionTierSummary}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-24 text-center space-y-4">
              <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto text-zinc-200">
                <Icons.Pitchfork />
              </div>
              <p className="text-zinc-400 italic text-base px-4">No reviews available. Release music to see what the critics think.</p>
            </div>
          )}

          {otherReviews.length > 0 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b-2 border-black pb-2.5">
                <h2 className="font-sans font-black text-sm uppercase tracking-widest italic">MORE REVIEWS</h2>
                <span className="font-sans text-[10px] font-bold text-zinc-400">PAGE 1 OF 1</span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {otherReviews.map(review => (
                  <div key={review.songId + review.type} className="group cursor-pointer">
                    <div className="relative aspect-square bg-zinc-100 mb-2.5 overflow-hidden border border-zinc-100 shadow-sm">
                      {review.coverArt ? (
                        <img src={review.coverArt} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" alt={review.title} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center opacity-10"><Icons.Music /></div>
                      )}
                      <div className="absolute top-2 right-2 w-9 h-9 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center border-2 border-black font-sans font-black text-xs tabular-nums">
                        {review.score}
                      </div>
                      {review.isBestNewMusic && (
                        <div className="absolute bottom-0 left-0 right-0 bg-red-600 text-white py-1 text-center font-sans font-black text-[8px] uppercase tracking-[0.16em]">
                          Best New Music
                        </div>
                      )}
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1 flex-wrap">
                        <p className="font-sans text-[9px] font-black text-zinc-400 uppercase tracking-wider truncate">{review.genre} • {review.type}</p>
                        {review.cohesionRating && (
                          <span className={`font-sans text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${
                            review.cohesionRating === 'Cohesive & Lean' ? 'bg-emerald-100 text-emerald-800' :
                            review.cohesionRating === 'Severe Bloat' ? 'bg-red-100 text-red-700' :
                            review.cohesionRating === 'Streaming Bloat' ? 'bg-amber-100 text-amber-700' : 'bg-zinc-100 text-zinc-700'
                          }`}>
                            {review.cohesionRating}
                          </span>
                        )}
                      </div>
                      <h4 className="font-black text-sm uppercase italic leading-tight truncate group-hover:underline">{review.artist}</h4>
                      <h5 className="font-medium text-xs text-zinc-500 truncate">{review.title}</h5>
                      <p className="font-sans text-[9px] font-bold text-zinc-400 pt-0.5 uppercase">{review.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="bg-[#1a1a1a] text-white py-8 px-4 mt-8 font-sans">
          <div className="grid grid-cols-2 gap-6">
            <div className="col-span-2 space-y-2 border-b border-white/10 pb-4">
              <h1 className="text-xl font-black tracking-tighter italic leading-none">PITCHFORK</h1>
              <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider leading-relaxed">
                © 2025 Condé Nast. All rights reserved. Pitchfork is part of the Condé Nast Portfolio.
              </p>
            </div>
            {[
              { title: 'SECTIONS', links: ['REVIEWS', 'NEWS', 'FEATURES', 'VIDEO'] },
              { title: 'COMPANY', links: ['ABOUT', 'CONTACT', 'ADVERTISE', 'CAREERS'] },
              { title: 'FOLLOW', links: ['TWITTER', 'INSTAGRAM', 'FACEBOOK', 'YOUTUBE'] }
            ].map(col => (
              <div key={col.title} className="space-y-2.5">
                <h4 className="text-[10px] font-black tracking-widest">{col.title}</h4>
                <div className="flex flex-col gap-1.5">
                  {col.links.map(link => (
                    <span key={link} className="text-[9px] font-bold text-zinc-400 hover:text-white cursor-pointer transition-colors">{link}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </footer>
      </div>
    </div>
  );
};

export default PitchforkApp;
