
import React, { useState } from 'react';
import { ArtistProfile, Billboard200Entry, Genre } from '../types';
import { BillboardBoxscoreApp } from './BillboardBoxscoreApp';
import { ChartBreakdownDrawer } from './ChartBreakdownDrawer';
import ChartHistoryVideoModal from './ChartHistoryVideoModal';
import { BillboardMobileChartView } from './BillboardMobileChartView';
import { BILLBOARD_CHART_AI_COVER, getAIChartCoverArt } from '../constants';

interface Billboard200AppProps {
  artist: ArtistProfile;
  genreFilter?: Genre;
  defaultView?: 'bb200' | 'alt200' | 'rap200' | 'country200' | 'canadianAlbums' | 'boxscore';
  onBack: () => void;
  onUpdateArtist?: (updated: ArtistProfile) => void;
}

const Billboard200App: React.FC<Billboard200AppProps> = ({ artist, genreFilter, defaultView, onBack, onUpdateArtist }) => {
  const [selectedEntry, setSelectedEntry] = useState<Billboard200Entry | null>(null);
  const [view, setView] = useState<'bb200' | 'alt200' | 'rap200' | 'country200' | 'canadianAlbums' | 'boxscore'>(
    defaultView || (genreFilter === Genre.RAP ? 'rap200' : genreFilter === Genre.COUNTRY ? 'country200' : 'bb200')
  );
  const [selectedWeekIndex, setSelectedWeekIndex] = useState<number | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);

  if (view === 'boxscore') {
    return <BillboardBoxscoreApp artist={artist} onBack={() => setView('bb200')} />;
  }
  
  const billboard200History = view === 'bb200' ? (artist.billboard200History || []) : 
                              view === 'canadianAlbums' ? (artist.canadianAlbumsHistory || []) :
                              view === 'rap200' ? (artist.billboardRap200History || []) : 
                              view === 'country200' ? (artist.billboardCountry200History || []) :
                              (artist.billboardAlternative200History || []);
  const effectiveIndex = (selectedWeekIndex !== null && selectedWeekIndex >= 0 && selectedWeekIndex < billboard200History.length)
    ? selectedWeekIndex
    : (billboard200History.length > 0 ? billboard200History.length - 1 : 0);
  const currentChart = billboard200History.length > 0 ? billboard200History[effectiveIndex] : null;

  const chartTitle =
    view === 'bb200'
      ? 'Billboard 200™'
      : view === 'canadianAlbums'
      ? 'Billboard Canadian Albums'
      : view === 'rap200'
      ? 'Top Rap Albums'
      : view === 'country200'
      ? 'Top Country Albums'
      : 'Alternative Albums';

  return (
    <>
      <BillboardMobileChartView
        chartTitle={chartTitle}
        weekDate={currentChart?.weekDate}
        entries={(currentChart?.entries || []).map((entry, idx) => ({
          id: `${entry.albumId || 'album'}-${entry.rank || idx}`,
          rank: entry.rank,
          lastWeek: entry.lastWeek,
          peak: entry.peak,
          weeksOnChart: entry.weeksOnChart,
          title: entry.title,
          artistName: entry.artistName,
          coverArt: entry.isPlayer ? entry.coverArt : getAIChartCoverArt(entry.artistName, BILLBOARD_CHART_AI_COVER, entry.title, true),
          isPlayer: entry.isPlayer,
          activity: entry.activity,
          sales: entry.sales,
          label: entry.label,
          rawEntry: entry,
        }))}
        chartOptions={[
          { key: 'bb200', label: 'Billboard 200' },
          { key: 'canadianAlbums', label: 'Billboard Canadian Albums', badge: 'CANADA' },
          { key: 'rap200', label: 'Top Rap Albums', badge: 'RAP' },
          { key: 'alt200', label: 'Alternative Albums' },
          { key: 'country200', label: 'Top Country Albums' },
          { key: 'boxscore', label: 'Billboard Boxscore' },
        ]}
        currentView={view}
        onSelectView={(key) => {
          setView(key as any);
          setSelectedWeekIndex(null);
        }}
        onBack={onBack}
        onOpenBreakdown={(raw) => setSelectedEntry(raw)}
        onOpenVideoModal={() => setShowVideoModal(true)}
        weekDates={billboard200History.map((h) => h.weekDate)}
        selectedWeekIndex={effectiveIndex}
        onSelectWeekIndex={setSelectedWeekIndex}
        emptyMessage="Billboard 200 data is being compiled for the current week."
        isAlbumChart
      />

      {/* Breakdown Drawer */}
      {selectedEntry && (
        <ChartBreakdownDrawer
          entry={selectedEntry}
          type="billboard200"
          onClose={() => setSelectedEntry(null)}
        />
      )}

      {/* Chart History Video Modal */}
      {showVideoModal && (
        <ChartHistoryVideoModal
          artist={artist}
          initialChartType="bb200"
          onClose={() => setShowVideoModal(false)}
          onUpdateArtist={onUpdateArtist}
        />
      )}
    </>
  );
};

export default Billboard200App;
