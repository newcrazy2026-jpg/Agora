import React, { useState } from 'react';
import { ArtistProfile, BillboardEntry, Genre } from '../types';
import { BILLBOARD_CHART_AI_COVER, UK_CHART_AI_COVER, getAIChartCoverArt } from '../constants';
import { BillboardBoxscoreApp } from './BillboardBoxscoreApp';
import { UKChartHistoryApp } from './UKChartHistoryApp';
import { ChartBreakdownDrawer } from './ChartBreakdownDrawer';
import ChartHistoryVideoModal from './ChartHistoryVideoModal';
import { BillboardMobileChartView } from './BillboardMobileChartView';
import { UKOfficialChartMobileView } from './UKOfficialChartMobileView';

interface BillboardAppProps {
  artist: ArtistProfile;
  genreFilter?: Genre;
  onBack: () => void;
  defaultView?: 'hot100' | 'alt100' | 'rap100' | 'country100' | 'global200' | 'globalExclUs' | 'ukSingles' | 'ukAlbums' | 'ukChartHistory' | 'koreaSongs' | 'canadianHot100' | 'boxscore';
  onUpdateArtist?: (updated: ArtistProfile) => void;
}

const MONTHS_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const BillboardApp: React.FC<BillboardAppProps> = ({ artist, genreFilter, onBack, defaultView, onUpdateArtist }) => {
  const [selectedBreakdownEntry, setSelectedBreakdownEntry] = useState<BillboardEntry | null>(null);
  const [view, setView] = useState<'hot100' | 'alt100' | 'rap100' | 'country100' | 'global200' | 'globalExclUs' | 'ukSingles' | 'ukAlbums' | 'ukChartHistory' | 'koreaSongs' | 'canadianHot100' | 'boxscore'>(
    defaultView || (genreFilter === Genre.RAP ? 'rap100' : genreFilter === Genre.COUNTRY ? 'country100' : 'hot100')
  );
  const [selectedWeekIndex, setSelectedWeekIndex] = useState<number | null>(null);
  const [showVideoModal, setShowVideoModal] = useState<boolean>(false);

  if (view === 'boxscore') {
    return <BillboardBoxscoreApp artist={artist} onBack={() => setView('hot100')} />;
  }

  if (view === 'ukChartHistory') {
    return (
      <UKChartHistoryApp
        artist={artist}
        onBack={onBack}
        onOpenUkSingles={() => {
          setView('ukSingles');
          setSelectedWeekIndex(null);
        }}
        onOpenUkAlbums={() => {
          setView('ukAlbums');
          setSelectedWeekIndex(null);
        }}
      />
    );
  }
  
  const billboardHistory = view === 'hot100' ? (artist.billboardHistory || []) : 
                           view === 'canadianHot100' ? (artist.canadianHot100History || []) :
                           view === 'rap100' ? (artist.billboardRapHistory || []) : 
                           view === 'country100' ? (artist.billboardCountryHistory || []) :
                           view === 'global200' ? (artist.billboardGlobalHistory || []) :
                           view === 'globalExclUs' ? (artist.billboardGlobalExclUsHistory || []) :
                           view === 'koreaSongs' ? (artist.billboardKoreaHistory || []) :
                           view === 'ukSingles' ? (artist.ukSinglesHistory || []) :
                           view === 'ukAlbums' ? (artist.ukAlbumsHistory || []) :
                           (artist.billboardAlternativeHistory || []);
  
  const effectiveIndex = (selectedWeekIndex !== null && selectedWeekIndex >= 0 && selectedWeekIndex < billboardHistory.length)
    ? selectedWeekIndex
    : (billboardHistory.length > 0 ? billboardHistory.length - 1 : 0);

  const currentChart = billboardHistory.length > 0 ? billboardHistory[effectiveIndex] : null;

  const getUkDateRange = (weekDateString: string | undefined): string => {
    if (!weekDateString) return 'Current Chart Week';
    const parsedDate = new Date(weekDateString);
    if (isNaN(parsedDate.getTime())) return weekDateString;
    
    const end = new Date(parsedDate);
    end.setDate(end.getDate() - 1); // 1 day before Friday publication date
    
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    
    const formatUkDate = (d: Date) => {
      const day = d.getDate();
      const month = MONTHS_FULL[d.getMonth()];
      const year = d.getFullYear();
      return `${day} ${month} ${year}`;
    };
    
    return `${formatUkDate(start)} – ${formatUkDate(end)}`;
  };

  // RENDER OFFICIAL UK SINGLES / ALBUMS CHART (CURRENT OFFICIALCHARTS.COM MOBILE DESIGN)
  if (view === 'ukSingles' || view === 'ukAlbums') {
    const isUkAlbums = view === 'ukAlbums';

    return (
      <>
        <UKOfficialChartMobileView
          isAlbums={isUkAlbums}
          weekDate={currentChart?.weekDate}
          dateRangeLabel={getUkDateRange(currentChart?.weekDate)}
          entries={(currentChart?.entries || []).slice(0, 100).map((entry: any, idx: number) => ({
            id: `${entry.songId || entry.albumId || 'uk'}-${entry.rank || idx}`,
            rank: entry.rank,
            lastWeek: entry.lastWeek,
            peak: entry.peak,
            weeksOnChart: entry.weeksOnChart,
            title: entry.title,
            artistName: entry.artistName,
            coverArt: entry.isPlayer
              ? entry.coverArt
              : getAIChartCoverArt(entry.artistName, UK_CHART_AI_COVER, entry.title, isUkAlbums),
            isPlayer: entry.isPlayer,
            debutPosition: entry.debutPosition,
            peakDate: entry.peakDate,
            points: entry.points,
            activity: entry.activity,
            sales: entry.sales,
            label: entry.label,
            rawEntry: entry,
          }))}
          onSwitchToSingles={() => {
            setView('ukSingles');
            setSelectedWeekIndex(null);
          }}
          onSwitchToAlbums={() => {
            setView('ukAlbums');
            setSelectedWeekIndex(null);
          }}
          onSwitchToHistory={() => setView('ukChartHistory')}
          onBack={onBack}
          onOpenBreakdown={(raw) => setSelectedBreakdownEntry(raw)}
          weekDates={billboardHistory.map((h) => h.weekDate)}
          selectedWeekIndex={effectiveIndex}
          onSelectWeekIndex={setSelectedWeekIndex}
        />

        {selectedBreakdownEntry && (
          <ChartBreakdownDrawer
            entry={selectedBreakdownEntry}
            type={isUkAlbums ? 'billboard200' : 'hot100'}
            onClose={() => setSelectedBreakdownEntry(null)}
          />
        )}
      </>
    );
  }

  const chartTitle =
    view === 'hot100'
      ? 'Billboard Hot 100™'
      : view === 'canadianHot100'
      ? 'Billboard Canadian Hot 100'
      : view === 'rap100'
      ? 'Hot Rap Songs'
      : view === 'country100'
      ? 'Hot Country Songs'
      : view === 'global200'
      ? 'Billboard Global 200'
      : view === 'globalExclUs'
      ? 'Billboard Global Excl. U.S.'
      : view === 'koreaSongs'
      ? 'South Korea Songs'
      : 'Alternative Songs';

  // RENDER STANDARD BILLBOARD CHART (MOBILE DESIGN)
  return (
    <>
      <BillboardMobileChartView
        chartTitle={chartTitle}
        weekDate={currentChart?.weekDate}
        entries={(currentChart?.entries || []).map((entry, idx) => ({
          id: `${entry.songId || 'song'}-${entry.rank || idx}`,
          rank: entry.rank,
          lastWeek: entry.lastWeek,
          peak: entry.peak,
          weeksOnChart: entry.weeksOnChart,
          title: entry.title,
          artistName: entry.artistName,
          coverArt: entry.isPlayer ? entry.coverArt : getAIChartCoverArt(entry.artistName, BILLBOARD_CHART_AI_COVER, entry.title, false),
          isPlayer: entry.isPlayer,
          debutPosition: entry.debutPosition,
          peakDate: entry.peakDate,
          points: entry.points,
          rawEntry: entry,
        }))}
        chartOptions={[
          { key: 'hot100', label: 'Hot 100' },
          { key: 'canadianHot100', label: 'Canadian Hot 100', badge: 'CANADA' },
          { key: 'rap100', label: 'Hot Rap Songs', badge: 'RAP' },
          { key: 'global200', label: 'Billboard Global 200' },
          { key: 'globalExclUs', label: 'Billboard Global Excl. U.S.' },
          { key: 'koreaSongs', label: 'South Korea Songs', badge: 'KOREA' },
          { key: 'alt100', label: 'Alternative Songs' },
          { key: 'country100', label: 'Hot Country Songs' },
          { key: 'boxscore', label: 'Billboard Boxscore' },
        ]}
        currentView={view}
        onSelectView={(key) => {
          setView(key as any);
          setSelectedWeekIndex(null);
        }}
        onBack={onBack}
        onOpenBreakdown={(raw) => setSelectedBreakdownEntry(raw)}
        onOpenVideoModal={() => setShowVideoModal(true)}
        weekDates={billboardHistory.map((h) => h.weekDate)}
        selectedWeekIndex={effectiveIndex}
        onSelectWeekIndex={setSelectedWeekIndex}
        emptyMessage="The weekly Billboard chart hasn't been compiled yet. Keep releasing and promoting to appear on the next chart!"
      />

      {/* Chart Breakdown Drawer */}
      {selectedBreakdownEntry && (
        <ChartBreakdownDrawer
          entry={selectedBreakdownEntry}
          type="hot100"
          onClose={() => setSelectedBreakdownEntry(null)}
        />
      )}

      {/* Chart History Video Modal */}
      {showVideoModal && (
        <ChartHistoryVideoModal
          artist={artist}
          initialChartType={
            view === 'global200' ? 'global200' :
            view === 'globalExclUs' ? 'globalExclUs' :
            view === 'rap100' ? 'rap100' :
            view === 'country100' ? 'country100' :
            view === 'alt100' ? 'alt100' : 'hot100'
          }
          onClose={() => setShowVideoModal(false)}
          onUpdateArtist={onUpdateArtist}
        />
      )}
    </>
  );
};

export default BillboardApp;
