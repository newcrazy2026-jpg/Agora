import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArtistProfile } from '../types';
import {
  buildWikipediaPageData,
  getWikipediaSubjectOptions,
  formatCompactNumber,
} from '../src/utils/wikipediaData';
import { WikipediaBioView } from './WikipediaBioView';
import { WikipediaDiscographyView } from './WikipediaDiscographyView';
import { ArrowLeft, Search, X } from 'lucide-react';

interface WikipediaAppProps {
  artist: ArtistProfile;
  initialSubjectId?: string;
  onBack: () => void;
}

interface HistoryEntry {
  id: string;
  sortKey: number;
  dateLabel: string;
  source: string;
  sectionTag: string;
  summary: string;
  targetPage: 'bio' | 'discography';
  targetAnchor?: string;
}

const WikipediaGlobeLogo: React.FC = () => (
  <svg
    viewBox="0 0 40 40"
    className="w-8 h-8 shrink-0"
    aria-hidden="true"
  >
    <circle cx="20" cy="20" r="18" fill="#F8F9FA" stroke="#A2A9B1" strokeWidth="1.2" />
    <ellipse cx="20" cy="20" rx="11" ry="18" fill="none" stroke="#C8CCD1" strokeWidth="0.9" />
    <ellipse cx="20" cy="20" rx="18" ry="8" fill="none" stroke="#C8CCD1" strokeWidth="0.9" />
    <line x1="20" y1="2" x2="20" y2="38" stroke="#C8CCD1" strokeWidth="0.9" />
    <text
      x="20"
      y="26"
      textAnchor="middle"
      fontFamily="Georgia, 'Times New Roman', serif"
      fontSize="19"
      fontWeight="bold"
      fill="#202122"
    >
      W
    </text>
  </svg>
);

const WikipediaApp: React.FC<WikipediaAppProps> = ({
  artist,
  initialSubjectId = 'main',
  onBack,
}) => {
  const subjectOptions = useMemo(() => getWikipediaSubjectOptions(artist), [artist]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(() => {
    const exists = subjectOptions.some(opt => opt.id === initialSubjectId);
    return exists ? initialSubjectId : 'main';
  });
  const [activePage, setActivePage] = useState<'bio' | 'discography'>('bio');
  const [viewMode, setViewMode] = useState<'read' | 'history'>('read');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedAnchor, setHighlightedAnchor] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!subjectOptions.some(opt => opt.id === selectedSubjectId)) {
      setSelectedSubjectId('main');
    }
  }, [subjectOptions, selectedSubjectId]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const pageData = useMemo(
    () => buildWikipediaPageData(artist, selectedSubjectId),
    [artist, selectedSubjectId]
  );

  const historyEntries = useMemo<HistoryEntry[]>(() => {
    const entries: HistoryEntry[] = [];

    [
      ...pageData.studioAlbums,
      ...pageData.eps,
      ...pageData.mixtapes,
      ...pageData.liveAlbums,
      ...pageData.compilationAlbums,
      ...pageData.collabAlbums,
    ].forEach(alb => {
      const peakNote = alb.peaks.us ? ` — peaked at #${alb.peaks.us.peak} on US Billboard 200` : '';
      const certNote = alb.riaaCert ? ` (RIAA: ${alb.riaaCert})` : '';
      entries.push({
        id: `hist-${alb.id}`,
        sortKey: alb.sortKey,
        dateLabel: alb.releaseDateStr,
        source: 'CatalogArchiveBot',
        sectionTag: 'Discography',
        summary: `Added ${alb.category === 'ep' ? 'EP' : 'album'} "${alb.title}" (${alb.songs.length} tracks)${peakNote}${certNote}.`,
        targetPage: 'discography',
        targetAnchor: alb.id,
      });
    });

    [...pageData.leadSingles, ...pageData.featuredSingles, ...pageData.promotionalSingles].forEach(s => {
      const peakNote = s.peaks.us
        ? ` — Hot 100 peak #${s.peaks.us.peak}`
        : s.peaks.uk
        ? ` — UK Singles peak #${s.peaks.uk.peak}`
        : '';
      entries.push({
        id: `hist-single-${s.id}`,
        sortKey: s.sortKey,
        dateLabel: s.releaseDateStr,
        source: 'BillboardChartDesk',
        sectionTag: 'Singles',
        summary: `Updated "${s.title}" (${formatCompactNumber(s.streams)} streams)${peakNote}.`,
        targetPage: 'discography',
        targetAnchor: s.category === 'featured' ? 'disc-singles-featured' : s.category === 'promotional' ? 'disc-singles-promo' : 'disc-singles-lead',
      });
    });

    pageData.musicVideos.forEach(v => {
      entries.push({
        id: `hist-mv-${v.id}`,
        sortKey: v.sortKey,
        dateLabel: v.dateStr,
        source: 'VideographyEditor',
        sectionTag: 'Videography',
        summary: `Logged ${v.type} for "${v.title}" directed by ${v.director} (${formatCompactNumber(v.views)} views).`,
        targetPage: 'discography',
        targetAnchor: 'disc-videography',
      });
    });

    pageData.awards.forEach(aw => {
      entries.push({
        id: `hist-award-${aw.id}`,
        sortKey: aw.year * 10000 + 1230,
        dateLabel: `${aw.year}`,
        source: 'AwardsDesk',
        sectionTag: 'Achievements and awards',
        summary: `${aw.result} — ${aw.awardShow} (${aw.category}) for "${aw.workTitle}".`,
        targetPage: 'bio',
        targetAnchor: 'sec-awards',
      });
    });

    pageData.tours.forEach(t => {
      entries.push({
        id: `hist-tour-${t.id}`,
        sortKey: (artist.currentYear || 2024) * 10000 + 601,
        dateLabel: `${t.status}`,
        source: 'BoxscoreEditor',
        sectionTag: 'Tours and live performances',
        summary: `Updated tour "${t.name}" (${t.numShows} shows, ${t.type}).`,
        targetPage: 'bio',
        targetAnchor: 'sec-tours',
      });
    });

    return entries.sort((a, b) => b.sortKey - a.sortKey);
  }, [pageData, artist.currentYear]);

  const scrollToTop = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleJumpToAnchor = (anchorId: string) => {
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    setHighlightedAnchor(anchorId);
    window.setTimeout(() => {
      const target = document.getElementById(anchorId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 40);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedAnchor(null);
    }, 2400);
  };

  const handleSwitchToDiscography = (anchorId?: string) => {
    setActivePage('discography');
    setViewMode('read');
    if (anchorId) {
      window.setTimeout(() => handleJumpToAnchor(anchorId), 60);
    } else {
      window.setTimeout(scrollToTop, 30);
    }
  };

  const handleSwitchToBio = (anchorId?: string) => {
    setActivePage('bio');
    setViewMode('read');
    if (anchorId) {
      window.setTimeout(() => handleJumpToAnchor(anchorId), 60);
    } else {
      window.setTimeout(scrollToTop, 30);
    }
  };

  const handleSelectSubject = (newId: string) => {
    setSelectedSubjectId(newId);
    setSearchQuery('');
    setViewMode('read');
    window.setTimeout(scrollToTop, 30);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (value.trim() && activePage !== 'discography') {
      setActivePage('discography');
      setViewMode('read');
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#F6F6F6] text-[#202122] overflow-hidden">
      {/* Classic Wikipedia Vector Masthead */}
      <header className="bg-[#FFFFFF] border-b border-[#A2A9B1] shrink-0 z-30">
        <div className="max-w-[1060px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Back to Apps + Wikipedia Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#F8F9FA] hover:bg-[#EAECF0] border border-[#A2A9B1] text-[#202122] text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors"
            >
              <ArrowLeft size={14} />
              <span>Apps</span>
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <WikipediaGlobeLogo />
              <div className="leading-tight min-w-0">
                <div className="font-serif text-[16px] tracking-[0.06em] text-[#000000] uppercase">
                  W<span className="text-[13px]">ikipedi</span>A
                </div>
                <div className="text-[10.5px] text-[#54595D] truncate">
                  The Free Encyclopedia
                </div>
              </div>
            </div>
          </div>

          {/* Right: Group/Member Selector & Search */}
          <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end min-w-[200px]">
            {subjectOptions.length > 1 && (
              <label className="flex items-center gap-1.5 text-[12px] text-[#54595D]">
                <span className="hidden md:inline whitespace-nowrap">Page:</span>
                <select
                  aria-label="Select artist or member Wikipedia page"
                  value={selectedSubjectId}
                  onChange={e => handleSelectSubject(e.target.value)}
                  className="bg-[#F8F9FA] border border-[#A2A9B1] text-[#202122] text-[12px] px-2 py-1.5 max-w-[165px] cursor-pointer focus:outline-none focus:border-[#3366CC]"
                >
                  {subjectOptions.map(opt => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name} ({opt.isGroup ? 'Group' : opt.roleLabel})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="relative flex-1 sm:w-[230px] sm:flex-initial">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#54595D] pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={e => handleSearchChange(e.target.value)}
                placeholder="Search discography..."
                aria-label="Search Wikipedia discography"
                className="w-full bg-[#FFFFFF] border border-[#A2A9B1] pl-7 pr-7 py-1 text-[12.5px] text-[#202122] placeholder:text-[#72777D] focus:outline-none focus:border-[#3366CC]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#54595D] hover:text-[#202122] cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Classic Wikipedia Navigation Tabs Row */}
        <div className="bg-[#F6F6F6] border-t border-[#EAECF0] pt-1.5">
          <div className="max-w-[1060px] mx-auto px-3 sm:px-5 flex items-end justify-between gap-2 overflow-x-auto no-scrollbar">
            {/* Left Namespace Tabs */}
            <nav aria-label="Wikipedia article views" className="flex items-end gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => handleSwitchToBio()}
                className={`px-3 py-1.5 text-[12.5px] whitespace-nowrap cursor-pointer border-t border-l border-r ${
                  activePage === 'bio' && viewMode === 'read'
                    ? 'bg-[#FFFFFF] border-[#A7D7F9] text-[#000000] font-semibold -mb-px pb-[7px]'
                    : 'bg-[#EEF5FA] border-[#C8CCD1] text-[#3366CC] hover:underline'
                }`}
              >
                Article
              </button>
              <button
                type="button"
                onClick={() => handleSwitchToDiscography()}
                className={`px-3 py-1.5 text-[12.5px] whitespace-nowrap cursor-pointer border-t border-l border-r ${
                  activePage === 'discography' && viewMode === 'read'
                    ? 'bg-[#FFFFFF] border-[#A7D7F9] text-[#000000] font-semibold -mb-px pb-[7px]'
                    : 'bg-[#EEF5FA] border-[#C8CCD1] text-[#3366CC] hover:underline'
                }`}
              >
                Discography
              </button>
            </nav>

            {/* Right Action Tabs */}
            <nav aria-label="Page actions" className="flex items-end gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('read')}
                className={`px-3 py-1.5 text-[12.5px] whitespace-nowrap cursor-pointer border-t border-l border-r ${
                  viewMode === 'read'
                    ? 'bg-[#FFFFFF] border-[#A7D7F9] text-[#000000] font-semibold -mb-px pb-[7px]'
                    : 'bg-[#EEF5FA] border-[#C8CCD1] text-[#3366CC] hover:underline'
                }`}
              >
                Read
              </button>
              <button
                type="button"
                onClick={() => setViewMode('history')}
                className={`px-3 py-1.5 text-[12.5px] whitespace-nowrap cursor-pointer border-t border-l border-r ${
                  viewMode === 'history'
                    ? 'bg-[#FFFFFF] border-[#A7D7F9] text-[#000000] font-semibold -mb-px pb-[7px]'
                    : 'bg-[#EEF5FA] border-[#C8CCD1] text-[#3366CC] hover:underline'
                }`}
              >
                View history
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main White Article Sheet */}
      <main
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto bg-[#F6F6F6]"
      >
        <div className="max-w-[1060px] mx-auto bg-[#FFFFFF] border-x border-b border-[#A7D7F9] min-h-full px-4 sm:px-8 py-5 sm:py-6 shadow-sm">
          {viewMode === 'history' ? (
            <div className="text-[#202122] font-sans text-[14px] leading-[1.6]">
              <div className="border-b border-[#A2A9B1] pb-1.5 mb-3 flex flex-wrap items-end justify-between gap-2">
                <h1 className="font-serif text-[26px] font-normal text-[#000000] leading-tight">
                  {activePage === 'discography'
                    ? `${pageData.subjectName} discography: Revision history`
                    : `${pageData.subjectName}: Revision history`}
                </h1>
                <button
                  type="button"
                  onClick={() => setViewMode('read')}
                  className="text-[12.5px] text-[#3366CC] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Return to article
                </button>
              </div>

              <p className="text-[13px] text-[#54595D] mb-4">
                Chronological revision log of documented career releases, chart milestones, touring records, and industry awards for{' '}
                <strong>{pageData.subjectName}</strong>.
              </p>

              {historyEntries.length > 0 ? (
                <ul className="border border-[#A2A9B1] divide-y divide-[#EAECF0] bg-[#FFFFFF] text-[13px]">
                  {historyEntries.map((item, idx) => (
                    <li key={item.id} className="px-3 py-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 hover:bg-[#F8F9FA]">
                      <span className="text-[11.5px] text-[#54595D] tabular-nums whitespace-nowrap">
                        ({idx === 0 ? 'cur' : 'rev'})
                      </span>
                      <span className="font-medium text-[#202122] tabular-nums whitespace-nowrap">
                        {item.dateLabel}
                      </span>
                      <span className="text-[#3366CC] text-[12px] whitespace-nowrap">
                        {item.source}
                      </span>
                      <span className="text-[12px] text-[#54595D] whitespace-nowrap">
                        ({item.sectionTag})
                      </span>
                      <span className="text-[#202122] flex-1 min-w-[200px]">
                        {item.summary}{' '}
                        <button
                          type="button"
                          onClick={() =>
                            item.targetPage === 'discography'
                              ? handleSwitchToDiscography(item.targetAnchor)
                              : handleSwitchToBio(item.targetAnchor)
                          }
                          className="text-[#3366CC] hover:underline cursor-pointer text-[12px]"
                        >
                          [view]
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-4 border border-[#A2A9B1] bg-[#F8F9FA] text-[13px] text-[#54595D]">
                  Article created for {pageData.subjectName}. Release singles, albums, music videos, or complete tours to populate revision history entries.
                </div>
              )}
            </div>
          ) : activePage === 'bio' ? (
            <WikipediaBioView
              data={pageData}
              onSwitchToDiscography={handleSwitchToDiscography}
              onSelectSubject={handleSelectSubject}
              onJumpToAnchor={handleJumpToAnchor}
              highlightedAnchor={highlightedAnchor}
            />
          ) : (
            <WikipediaDiscographyView
              data={pageData}
              searchQuery={searchQuery}
              onSwitchToBio={() => handleSwitchToBio()}
              onSelectSubject={handleSelectSubject}
              onJumpToAnchor={handleJumpToAnchor}
              highlightedAnchor={highlightedAnchor}
            />
          )}

          {/* Classic Wikipedia Footer */}
          <footer className="mt-10 pt-4 border-t border-[#A2A9B1] text-[11.5px] text-[#54595D] space-y-1.5">
            <p>
              This page was last updated on {pageData.references[0]?.date.replace('Retrieved ', '') || `${artist.currentYear}`}.
            </p>
            <p>
              Career catalog data, chart peaks, RIAA/BPI certifications, touring grosses, and award records reflect in-game industry archives for{' '}
              <span className="text-[#202122]">{pageData.subjectName}</span>.
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default WikipediaApp;
