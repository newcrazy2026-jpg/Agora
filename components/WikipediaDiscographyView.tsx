import React, { useState } from 'react';
import {
  WikipediaPageData,
  WikiAlbumEntry,
  WikiSingleEntry,
  WikiChartPeak,
  formatCompactNumber,
} from '../src/utils/wikipediaData';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface WikipediaDiscographyViewProps {
  data: WikipediaPageData;
  searchQuery: string;
  onSwitchToBio: () => void;
  onSelectSubject: (subjectId: string) => void;
  onJumpToAnchor: (anchorId: string) => void;
  highlightedAnchor: string | null;
}

const PeakCell: React.FC<{ peak: WikiChartPeak | null; titleForTooltip?: string }> = ({
  peak,
  titleForTooltip,
}) => {
  if (!peak) {
    return (
      <td className="px-2 py-1.5 border-r border-[#EAECF0] text-center text-[#54595D] tabular-nums">
        —
      </td>
    );
  }
  return (
    <td
      title={titleForTooltip ? `${titleForTooltip}: Peak #${peak.peak} (${peak.weeks} wks)` : `Peak #${peak.peak} (${peak.weeks} weeks)`}
      className={`px-2 py-1.5 border-r border-[#EAECF0] text-center tabular-nums ${
        peak.peak === 1 ? 'font-bold text-[#000000] bg-[#F5F8FC]' : 'text-[#202122]'
      }`}
    >
      {peak.peak}
    </td>
  );
};

export const WikipediaDiscographyView: React.FC<WikipediaDiscographyViewProps> = ({
  data,
  searchQuery,
  onSwitchToBio,
  onSelectSubject,
  onJumpToAnchor,
  highlightedAnchor,
}) => {
  const [tocOpen, setTocOpen] = useState(true);
  const [navboxOpen, setNavboxOpen] = useState(true);
  const [expandedAlbumId, setExpandedAlbumId] = useState<string | null>(null);
  const [expandedSingleId, setExpandedSingleId] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const q = searchQuery.trim().toLowerCase();

  const matchesSearch = (text: string) => !q || text.toLowerCase().includes(q);

  const filteredStudio = data.studioAlbums.filter(
    a => matchesSearch(a.title) || a.songs.some(s => matchesSearch(s.title))
  );
  const filteredEps = data.eps.filter(
    a => matchesSearch(a.title) || a.songs.some(s => matchesSearch(s.title))
  );
  const filteredMixtapes = data.mixtapes.filter(
    a => matchesSearch(a.title) || a.songs.some(s => matchesSearch(s.title))
  );
  const filteredLive = data.liveAlbums.filter(
    a => matchesSearch(a.title) || a.songs.some(s => matchesSearch(s.title))
  );
  const filteredCompilations = data.compilationAlbums.filter(
    a => matchesSearch(a.title) || a.songs.some(s => matchesSearch(s.title))
  );
  const filteredCollab = data.collabAlbums.filter(
    a => matchesSearch(a.title) || a.songs.some(s => matchesSearch(s.title))
  );

  const filteredLeadSingles = data.leadSingles.filter(
    s => matchesSearch(s.title) || (s.albumTitle && matchesSearch(s.albumTitle))
  );
  const filteredFeaturedSingles = data.featuredSingles.filter(
    s => matchesSearch(s.title) || matchesSearch(s.artistCredit)
  );
  const filteredPromoSingles = data.promotionalSingles.filter(
    s => matchesSearch(s.title) || (s.albumTitle && matchesSearch(s.albumTitle))
  );
  const filteredOtherCharted = data.otherChartedSongs.filter(
    s => matchesSearch(s.title) || (s.albumTitle && matchesSearch(s.albumTitle))
  );
  const filteredGuests = data.guestAppearances.filter(
    g => matchesSearch(g.title) || matchesSearch(g.albumOrProject) || matchesSearch(g.otherArtists)
  );
  const filteredVideos = data.musicVideos.filter(
    v => matchesSearch(v.title) || matchesSearch(v.director)
  );

  const hasAlbumSections =
    filteredStudio.length +
      filteredMixtapes.length +
      filteredLive.length +
      filteredCompilations.length +
      filteredCollab.length >
    0;

  const tocSections: { num: string; label: string; id: string; sub?: { num: string; label: string; id: string }[] }[] = [];
  let secCounter = 1;
  if (hasAlbumSections) {
    const albumSubs: { num: string; label: string; id: string }[] = [];
    let subIdx = 1;
    if (filteredStudio.length > 0) albumSubs.push({ num: `${secCounter}.${subIdx++}`, label: 'Studio albums', id: 'disc-studio-albums' });
    if (filteredCollab.length > 0) albumSubs.push({ num: `${secCounter}.${subIdx++}`, label: 'Collaborative albums', id: 'disc-collab-albums' });
    if (filteredMixtapes.length > 0) albumSubs.push({ num: `${secCounter}.${subIdx++}`, label: 'Mixtapes', id: 'disc-mixtapes' });
    if (filteredLive.length > 0) albumSubs.push({ num: `${secCounter}.${subIdx++}`, label: 'Live albums', id: 'disc-live-albums' });
    if (filteredCompilations.length > 0) albumSubs.push({ num: `${secCounter}.${subIdx++}`, label: 'Compilation albums', id: 'disc-compilation-albums' });
    tocSections.push({ num: String(secCounter++), label: 'Albums', id: 'disc-albums', sub: albumSubs });
  }
  if (filteredEps.length > 0) {
    tocSections.push({ num: String(secCounter++), label: 'Extended plays', id: 'disc-eps' });
  }
  if (filteredLeadSingles.length + filteredFeaturedSingles.length + filteredPromoSingles.length > 0) {
    const singleSubs: { num: string; label: string; id: string }[] = [];
    let subIdx = 1;
    if (filteredLeadSingles.length > 0) singleSubs.push({ num: `${secCounter}.${subIdx++}`, label: 'As lead artist', id: 'disc-singles-lead' });
    if (filteredFeaturedSingles.length > 0) singleSubs.push({ num: `${secCounter}.${subIdx++}`, label: 'As featured artist', id: 'disc-singles-featured' });
    if (filteredPromoSingles.length > 0) singleSubs.push({ num: `${secCounter}.${subIdx++}`, label: 'Promotional singles', id: 'disc-singles-promo' });
    tocSections.push({ num: String(secCounter++), label: 'Singles', id: 'disc-singles', sub: singleSubs });
  }
  if (filteredOtherCharted.length > 0) {
    tocSections.push({ num: String(secCounter++), label: 'Other charted songs', id: 'disc-other-charted' });
  }
  if (filteredGuests.length > 0) {
    tocSections.push({ num: String(secCounter++), label: 'Guest appearances and soundtracks', id: 'disc-guests' });
  }
  if (filteredVideos.length > 0 || data.concertFilms.length > 0) {
    tocSections.push({ num: String(secCounter++), label: 'Videography', id: 'disc-videography' });
  }
  tocSections.push({ num: String(secCounter++), label: 'Notes', id: 'disc-notes' });
  tocSections.push({ num: String(secCounter++), label: 'References', id: 'disc-references' });

  const renderAlbumTable = (albums: WikiAlbumEntry[], tableCaption: string) => (
    <div className="overflow-x-auto border border-[#A2A9B1] mb-4">
      <table className="w-full border-collapse text-[12.5px] min-w-[640px]">
        <caption className="sr-only">{tableCaption}</caption>
        <thead>
          <tr className="bg-[#EAECF0] border-b border-[#A2A9B1] text-center">
            <th rowSpan={2} className="px-2.5 py-1.5 border-r border-[#A2A9B1] text-left font-bold min-w-[160px]">
              Title
            </th>
            <th rowSpan={2} className="px-2.5 py-1.5 border-r border-[#A2A9B1] text-left font-bold min-w-[180px]">
              Album details
            </th>
            <th colSpan={5} className="px-2 py-1 border-b border-r border-[#A2A9B1] font-bold">
              Peak chart positions
            </th>
            <th rowSpan={2} className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold min-w-[105px]">
              Sales / Streams
            </th>
            <th rowSpan={2} className="px-2.5 py-1.5 font-bold min-w-[115px]">
              Certifications
            </th>
          </tr>
          <tr className="bg-[#EAECF0] border-b border-[#A2A9B1] text-center text-[11.5px]">
            <th className="px-2 py-1 border-r border-[#A2A9B1] font-bold w-[48px]">US</th>
            <th className="px-2 py-1 border-r border-[#A2A9B1] font-bold w-[68px]">{data.usGenreChartLabel}</th>
            <th className="px-2 py-1 border-r border-[#A2A9B1] font-bold w-[48px]">CAN</th>
            <th className="px-2 py-1 border-r border-[#A2A9B1] font-bold w-[48px]">UK</th>
            <th className="px-2 py-1 border-r border-[#A2A9B1] font-bold w-[48px]">KOR</th>
          </tr>
        </thead>
        <tbody>
          {albums.map(alb => {
            const isExpanded = expandedAlbumId === alb.id;
            const certs: string[] = [];
            if (alb.riaaCert) certs.push(`RIAA: ${alb.riaaCert}`);
            if (alb.bpiCert) certs.push(`BPI: ${alb.bpiCert}`);

            return (
              <React.Fragment key={alb.id}>
                <tr
                  id={alb.id}
                  className={`border-b border-[#EAECF0] align-top transition-colors ${
                    highlightedAnchor === alb.id ? 'bg-[#EAF3FF]' : 'bg-white'
                  }`}
                >
                  <th scope="row" className="px-2.5 py-2 border-r border-[#EAECF0] text-left font-bold bg-[#F8F9FA]">
                    <button
                      type="button"
                      onClick={() => setExpandedAlbumId(isExpanded ? null : alb.id)}
                      className="italic text-[#3366CC] hover:underline text-left cursor-pointer"
                    >
                      {alb.title}
                    </button>
                    {alb.collabArtists.length > 0 && (
                      <div className="text-[11px] font-normal text-[#54595D] mt-0.5">
                        (with {alb.collabArtists.join(', ')})
                      </div>
                    )}
                    <div className="mt-1">
                      <button
                        type="button"
                        onClick={() => setExpandedAlbumId(isExpanded ? null : alb.id)}
                        className="text-[11px] font-normal text-[#54595D] hover:text-[#3366CC] cursor-pointer"
                      >
                        [{isExpanded ? 'hide tracklist' : `${alb.songs.length} tracks`}]
                      </button>
                    </div>
                  </th>
                  <td className="px-2.5 py-2 border-r border-[#EAECF0] leading-[1.45]">
                    <ul className="space-y-0.5">
                      <li>
                        Released: {alb.releaseDateStr}
                      </li>
                      <li>Label: {alb.label}</li>
                      <li>Formats: {alb.formats}</li>
                      {alb.deluxeEditions.map((d, i) => (
                        <li key={i} className="text-[#54595D]">
                          Expanded: <em>{d.title}</em> ({d.releaseDateStr})
                        </li>
                      ))}
                    </ul>
                  </td>
                  <PeakCell peak={alb.peaks.us} titleForTooltip="US Billboard 200" />
                  <PeakCell peak={alb.peaks.usGenre} titleForTooltip={data.usGenreChartLabel} />
                  <PeakCell peak={alb.peaks.can} titleForTooltip="Canadian Albums" />
                  <PeakCell peak={alb.peaks.uk} titleForTooltip="UK Albums Chart" />
                  <PeakCell peak={alb.peaks.kor} titleForTooltip="Circle Album Chart" />
                  <td className="px-2 py-2 border-r border-[#EAECF0] text-[11.5px] tabular-nums leading-[1.45]">
                    {alb.pureSales > 0 ? <div>US/Global sales: {alb.pureSales.toLocaleString()}</div> : null}
                    <div>Streams: {formatCompactNumber(alb.totalStreams)}</div>
                    {alb.firstWeekSales > 0 ? (
                      <div className="text-[#54595D]">1st wk: {alb.firstWeekSales.toLocaleString()}</div>
                    ) : null}
                  </td>
                  <td className="px-2.5 py-2 text-[12px] leading-[1.45]">
                    {certs.length > 0 ? (
                      <ul className="space-y-0.5">
                        {certs.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-[#54595D]">—</span>
                    )}
                  </td>
                </tr>

                {isExpanded && (
                  <tr className="bg-[#F8F9FA] border-b border-[#A2A9B1]">
                    <td colSpan={9} className="p-3">
                      <div className="flex flex-col sm:flex-row gap-3 items-start">
                        {alb.coverArt && (
                          <img
                            src={alb.coverArt}
                            alt={alb.title}
                            referrerPolicy="no-referrer"
                            className="w-20 h-20 object-cover border border-[#A2A9B1] shrink-0 bg-white"
                          />
                        )}
                        <div className="flex-1 min-w-0 w-full">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div className="font-bold text-[13px] text-[#000000]">
                              <em>{alb.title}</em> — Track listing &amp; critical reception
                            </div>
                            {alb.pitchforkScore && (
                              <div className="text-[12px] text-[#202122] tabular-nums">
                                Pitchfork: <strong>{alb.pitchforkScore}/10</strong>
                                {alb.pitchforkBnm ? ' (Best New Music)' : ''}
                              </div>
                            )}
                          </div>
                          <div className="border border-[#C8CCD1] bg-white overflow-x-auto">
                            <table className="w-full border-collapse text-[12px]">
                              <thead>
                                <tr className="bg-[#EAECF0] border-b border-[#C8CCD1] text-left">
                                  <th className="px-2 py-1 border-r border-[#EAECF0] w-[36px] text-center">No.</th>
                                  <th className="px-2 py-1 border-r border-[#EAECF0]">Title</th>
                                  <th className="px-2 py-1 border-r border-[#EAECF0] text-right">Streams</th>
                                  <th className="px-2 py-1 text-right w-[64px]">Length</th>
                                </tr>
                              </thead>
                              <tbody>
                                {alb.songs.map((track, idx) => (
                                  <tr key={track.id} className="border-b border-[#EAECF0] last:border-b-0">
                                    <td className="px-2 py-1 border-r border-[#EAECF0] text-center tabular-nums text-[#54595D]">
                                      {track.trackNumber || idx + 1}.
                                    </td>
                                    <td className="px-2 py-1 border-r border-[#EAECF0]">
                                      "{track.title}"
                                      {track.featuredArtists && track.featuredArtists.length > 0 ? (
                                        <span className="text-[#54595D]">
                                          {' '}(featuring {track.featuredArtists.join(', ')})
                                        </span>
                                      ) : null}
                                      {track.isBonusTrack ? (
                                        <span className="text-[#54595D]"> [bonus track]</span>
                                      ) : null}
                                    </td>
                                    <td className="px-2 py-1 border-r border-[#EAECF0] text-right tabular-nums">
                                      {formatCompactNumber(
                                        (track.streams || 0) +
                                          (track.appleMusicStreams || 0) +
                                          (track.youtubeMusicStreams || 0)
                                      )}
                                    </td>
                                    <td className="px-2 py-1 text-right tabular-nums text-[#54595D]">
                                      {track.duration || '3:00'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  const renderSinglesTable = (singles: WikiSingleEntry[], tableCaption: string, includeAlbumCol = true) => (
    <div className="overflow-x-auto border border-[#A2A9B1] mb-4">
      <table className="w-full border-collapse text-[12.5px] min-w-[660px]">
        <caption className="sr-only">{tableCaption}</caption>
        <thead>
          <tr className="bg-[#EAECF0] border-b border-[#A2A9B1] text-center">
            <th rowSpan={2} className="px-2.5 py-1.5 border-r border-[#A2A9B1] text-left font-bold min-w-[175px]">
              Title
            </th>
            <th rowSpan={2} className="px-2 py-1.5 border-r border-[#A2A9B1] font-bold w-[56px]">
              Year
            </th>
            <th colSpan={6} className="px-2 py-1 border-b border-r border-[#A2A9B1] font-bold">
              Peak chart positions
            </th>
            <th rowSpan={2} className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold min-w-[110px]">
              Certifications
            </th>
            {includeAlbumCol && (
              <th rowSpan={2} className="px-2.5 py-1.5 text-left font-bold min-w-[130px]">
                Album
              </th>
            )}
          </tr>
          <tr className="bg-[#EAECF0] border-b border-[#A2A9B1] text-center text-[11.5px]">
            <th className="px-2 py-1 border-r border-[#A2A9B1] font-bold w-[46px]">US</th>
            <th className="px-2 py-1 border-r border-[#A2A9B1] font-bold w-[66px]">{data.usGenreChartLabel}</th>
            <th className="px-2 py-1 border-r border-[#A2A9B1] font-bold w-[46px]">CAN</th>
            <th className="px-2 py-1 border-r border-[#A2A9B1] font-bold w-[46px]">UK</th>
            <th className="px-2 py-1 border-r border-[#A2A9B1] font-bold w-[46px]">KOR</th>
            <th className="px-2 py-1 border-r border-[#A2A9B1] font-bold w-[46px]">WW</th>
          </tr>
        </thead>
        <tbody>
          {singles.map(s => {
            const isExpanded = expandedSingleId === s.id;
            const certs: string[] = [];
            if (s.riaaCert) certs.push(`RIAA: ${s.riaaCert}`);
            if (s.bpiCert) certs.push(`BPI: ${s.bpiCert}`);
            const matchingAlbum = s.albumTitle
              ? [...data.studioAlbums, ...data.eps, ...data.mixtapes, ...data.collabAlbums].find(
                  a => a.title.toLowerCase() === s.albumTitle?.toLowerCase()
                )
              : null;

            return (
              <React.Fragment key={s.id}>
                <tr className="border-b border-[#EAECF0] align-top bg-white">
                  <th scope="row" className="px-2.5 py-1.5 border-r border-[#EAECF0] text-left font-normal bg-[#F8F9FA]">
                    <button
                      type="button"
                      onClick={() => setExpandedSingleId(isExpanded ? null : s.id)}
                      className="text-[#3366CC] hover:underline font-medium text-left cursor-pointer"
                    >
                      "{s.title}"
                    </button>
                    {s.category === 'featured' ? (
                      <div className="text-[11px] text-[#54595D]">({s.artistCredit})</div>
                    ) : s.featuredArtists.length > 0 ? (
                      <div className="text-[11px] text-[#54595D]">(featuring {s.featuredArtists.join(', ')})</div>
                    ) : null}
                  </th>
                  <td className="px-2 py-1.5 border-r border-[#EAECF0] text-center tabular-nums">{s.year}</td>
                  <PeakCell peak={s.peaks.us} titleForTooltip="US Billboard Hot 100" />
                  <PeakCell peak={s.peaks.usGenre} titleForTooltip={data.usGenreChartLabel} />
                  <PeakCell peak={s.peaks.can} titleForTooltip="Canadian Hot 100" />
                  <PeakCell peak={s.peaks.uk} titleForTooltip="UK Singles Chart" />
                  <PeakCell peak={s.peaks.kor} titleForTooltip="Circle Digital Chart" />
                  <PeakCell peak={s.peaks.global} titleForTooltip="Billboard Global 200" />
                  <td className="px-2.5 py-1.5 border-r border-[#EAECF0] text-[12px]">
                    {certs.length > 0 ? (
                      <ul className="space-y-0.5">
                        {certs.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-[#54595D]">—</span>
                    )}
                  </td>
                  {includeAlbumCol && (
                    <td className="px-2.5 py-1.5">
                      {s.albumTitle ? (
                        matchingAlbum ? (
                          <button
                            type="button"
                            onClick={() => {
                              setExpandedAlbumId(matchingAlbum.id);
                              onJumpToAnchor(matchingAlbum.id);
                            }}
                            className="italic text-[#3366CC] hover:underline text-left cursor-pointer"
                          >
                            {s.albumTitle}
                          </button>
                        ) : (
                          <span className="italic">{s.albumTitle}</span>
                        )
                      ) : (
                        <span className="text-[#54595D]">Non-album single</span>
                      )}
                    </td>
                  )}
                </tr>
                {isExpanded && (
                  <tr className="bg-[#F8F9FA] border-b border-[#A2A9B1] text-[12px]">
                    <td colSpan={includeAlbumCol ? 10 : 9} className="px-3 py-2">
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[#202122] tabular-nums">
                        <span>
                          <strong>Released:</strong> {s.releaseDateStr}
                        </span>
                        <span>
                          <strong>Total streams:</strong> {formatCompactNumber(s.streams)}
                        </span>
                        <span>
                          <strong>Pure sales:</strong> {s.sales.toLocaleString()}
                        </span>
                        {s.peaks.us && (
                          <span>
                            <strong>US Hot 100 run:</strong> Peak #{s.peaks.us.peak} ({s.peaks.us.weeks} wks)
                          </span>
                        )}
                        {s.peaks.uk && (
                          <span>
                            <strong>UK run:</strong> Peak #{s.peaks.uk.peak} ({s.peaks.uk.weeks} wks)
                          </span>
                        )}
                        {s.peaks.global && (
                          <span>
                            <strong>Global 200 run:</strong> Peak #{s.peaks.global.peak} ({s.peaks.global.weeks} wks)
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="text-[#202122] font-sans text-[14px] leading-[1.65]">
      {/* Page Title */}
      <div className="border-b border-[#A2A9B1] pb-1.5 mb-2 flex items-end justify-between gap-4">
        <h1 className="font-serif text-[26px] sm:text-[30px] font-normal text-[#000000] leading-tight [text-wrap:balance]">
          {data.subjectName} discography
        </h1>
        <span className="text-[11px] text-[#54595D] whitespace-nowrap shrink-0">
          From Wikipedia, the free encyclopedia
        </span>
      </div>

      {/* Hatnote */}
      <p className="italic text-[13px] text-[#202122] pl-4 mb-4">
        This article lists the discography of {data.subjectName}. For their main biography, see{' '}
        <button
          type="button"
          onClick={onSwitchToBio}
          className="text-[#3366CC] hover:underline cursor-pointer"
        >
          {data.subjectName}
        </button>
        .
        {data.isMemberPage ? (
          <>
            {' '}
            For their work as part of {data.groupName}, see{' '}
            <button
              type="button"
              onClick={() => onSelectSubject('main')}
              className="text-[#3366CC] hover:underline cursor-pointer"
            >
              {data.groupName} discography
            </button>
            .
          </>
        ) : null}
      </p>

      {/* Lead + Right-Floated Discography Summary Infobox */}
      <div className="clearfix">
        <aside className="w-full md:w-[270px] md:float-right md:ml-6 mb-5 bg-[#F8F9FA] border border-[#A2A9B1] text-[12px] leading-[1.45]">
          <div className="bg-[#CEE0F2] border-b border-[#A2A9B1] px-3 py-1.5 text-center font-bold text-[13.5px] text-[#000000]">
            {data.subjectName} discography
          </div>
          <div className="px-3 pt-2.5 pb-2 text-center border-b border-[#EAECF0]">
            {data.photo && !imgError ? (
              <img
                src={data.photo}
                alt={data.subjectName}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-[195px] h-[195px] object-cover mx-auto border border-[#C8CCD1] bg-white"
              />
            ) : (
              <div className="w-[195px] h-[160px] mx-auto border border-[#C8CCD1] bg-[#EAECF0] flex items-center justify-center text-[#54595D] font-serif text-base">
                {data.subjectName}
              </div>
            )}
            <p className="text-[11px] text-[#54595D] mt-1.5">
              <button
                type="button"
                onClick={onSwitchToBio}
                className="text-[#3366CC] hover:underline cursor-pointer"
              >
                {data.subjectName}
              </button>{' '}
              career releases
            </p>
          </div>
          <table className="w-full border-collapse tabular-nums">
            <tbody>
              {[
                { label: 'Studio albums', val: data.summaryCounts.studioAlbums },
                ...(data.summaryCounts.deluxeEditions > 0 ? [{ label: 'Deluxe / Re-up editions', val: data.summaryCounts.deluxeEditions }] : []),
                ...(data.summaryCounts.collabAlbums > 0 ? [{ label: 'Collaborative albums', val: data.summaryCounts.collabAlbums }] : []),
                ...(data.summaryCounts.mixtapes > 0 ? [{ label: 'Mixtapes', val: data.summaryCounts.mixtapes }] : []),
                ...(data.summaryCounts.liveAlbums > 0 ? [{ label: 'Live albums', val: data.summaryCounts.liveAlbums }] : []),
                ...(data.summaryCounts.compilationAlbums > 0 ? [{ label: 'Compilation albums', val: data.summaryCounts.compilationAlbums }] : []),
                { label: 'EPs', val: data.summaryCounts.eps },
                { label: 'Music videos', val: data.summaryCounts.musicVideos },
                { label: 'Singles', val: data.summaryCounts.leadSingles + data.summaryCounts.featuredSingles },
                ...(data.summaryCounts.promoSingles > 0 ? [{ label: 'Promotional singles', val: data.summaryCounts.promoSingles }] : []),
                ...(data.summaryCounts.concertFilms > 0 ? [{ label: 'Concert films', val: data.summaryCounts.concertFilms }] : []),
                { label: 'RIAA certifications', val: data.summaryCounts.riaaCertifiedCount },
              ].map((row, idx) => (
                <tr key={idx} className="border-b border-[#EAECF0] last:border-b-0">
                  <th className="px-2.5 py-1 text-left font-bold text-[#202122] bg-[#F1F3F5] border-r border-[#EAECF0]">
                    {row.label}
                  </th>
                  <td className="px-2.5 py-1 text-right font-medium w-[64px]">{row.val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </aside>

        {/* Lead Summary */}
        <div className="space-y-3.5">
          {data.discographyLeadParagraphs.map((p, i) => (
            <p key={i}>
              {p}
              {i === 0 && (
                <sup className="ml-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onJumpToAnchor('ref-1')}
                    className="text-[#3366CC] hover:underline cursor-pointer"
                  >
                    [1]
                  </button>
                </sup>
              )}
              {i === 1 && (
                <sup className="ml-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onJumpToAnchor('ref-2')}
                    className="text-[#3366CC] hover:underline cursor-pointer"
                  >
                    [2]
                  </button>
                </sup>
              )}
            </p>
          ))}
        </div>

        {/* Collapsible TOC */}
        <div className="inline-block min-w-[230px] max-w-full bg-[#F8F9FA] border border-[#A2A9B1] px-3 py-2.5 my-5 text-[13px]">
          <div className="flex items-center justify-between gap-4 font-bold text-[#000000] mb-1">
            <span>Contents</span>
            <button
              type="button"
              onClick={() => setTocOpen(prev => !prev)}
              className="text-[12px] font-normal text-[#3366CC] hover:underline cursor-pointer"
            >
              [{tocOpen ? 'hide' : 'show'}]
            </button>
          </div>
          {tocOpen && (
            <ol className="space-y-0.5 text-[#3366CC]">
              {tocSections.map(item => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onJumpToAnchor(item.id)}
                    className="hover:underline text-left cursor-pointer"
                  >
                    <span className="text-[#202122] mr-1.5 tabular-nums">{item.num}</span>
                    {item.label}
                  </button>
                  {item.sub && item.sub.length > 0 && (
                    <ol className="pl-4 mt-0.5 space-y-0.5">
                      {item.sub.map(sub => (
                        <li key={sub.id}>
                          <button
                            type="button"
                            onClick={() => onJumpToAnchor(sub.id)}
                            className="hover:underline text-left cursor-pointer"
                          >
                            <span className="text-[#202122] mr-1.5 tabular-nums">{sub.num}</span>
                            {sub.label}
                          </button>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* Empty Search Guard */}
      {q &&
        !hasAlbumSections &&
        filteredEps.length === 0 &&
        filteredLeadSingles.length === 0 &&
        filteredFeaturedSingles.length === 0 &&
        filteredPromoSingles.length === 0 &&
        filteredOtherCharted.length === 0 &&
        filteredGuests.length === 0 &&
        filteredVideos.length === 0 && (
          <div className="p-4 border border-[#A2A9B1] bg-[#F8F9FA] text-[13px] text-[#54595D] my-4">
            No discography entries matched &ldquo;{searchQuery}&rdquo;. Clear the search filter to view all releases.
          </div>
        )}

      {/* Albums */}
      {hasAlbumSections && (
        <section id="disc-albums" className="mt-6">
          <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
            Albums
          </h2>

          {filteredStudio.length > 0 && (
            <div id="disc-studio-albums" className="mb-5">
              <h3 className="font-sans text-[16px] font-bold text-[#000000] mb-2">Studio albums</h3>
              {renderAlbumTable(filteredStudio, `${data.subjectName} studio albums`)}
            </div>
          )}

          {filteredCollab.length > 0 && (
            <div id="disc-collab-albums" className="mb-5">
              <h3 className="font-sans text-[16px] font-bold text-[#000000] mb-2">Collaborative albums</h3>
              {renderAlbumTable(filteredCollab, `${data.subjectName} collaborative albums`)}
            </div>
          )}

          {filteredMixtapes.length > 0 && (
            <div id="disc-mixtapes" className="mb-5">
              <h3 className="font-sans text-[16px] font-bold text-[#000000] mb-2">Mixtapes</h3>
              {renderAlbumTable(filteredMixtapes, `${data.subjectName} mixtapes`)}
            </div>
          )}

          {filteredLive.length > 0 && (
            <div id="disc-live-albums" className="mb-5">
              <h3 className="font-sans text-[16px] font-bold text-[#000000] mb-2">Live albums</h3>
              {renderAlbumTable(filteredLive, `${data.subjectName} live albums`)}
            </div>
          )}

          {filteredCompilations.length > 0 && (
            <div id="disc-compilation-albums" className="mb-5">
              <h3 className="font-sans text-[16px] font-bold text-[#000000] mb-2">Compilation albums</h3>
              {renderAlbumTable(filteredCompilations, `${data.subjectName} compilation albums`)}
            </div>
          )}
        </section>
      )}

      {/* Extended Plays */}
      {filteredEps.length > 0 && (
        <section id="disc-eps" className="mt-6">
          <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
            Extended plays
          </h2>
          {renderAlbumTable(filteredEps, `${data.subjectName} extended plays`)}
        </section>
      )}

      {/* Singles */}
      {filteredLeadSingles.length + filteredFeaturedSingles.length + filteredPromoSingles.length > 0 && (
        <section id="disc-singles" className="mt-6">
          <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
            Singles
          </h2>

          {filteredLeadSingles.length > 0 && (
            <div id="disc-singles-lead" className="mb-5">
              <h3 className="font-sans text-[16px] font-bold text-[#000000] mb-2">As lead artist</h3>
              {renderSinglesTable(filteredLeadSingles, `${data.subjectName} singles as lead artist`)}
            </div>
          )}

          {filteredFeaturedSingles.length > 0 && (
            <div id="disc-singles-featured" className="mb-5">
              <h3 className="font-sans text-[16px] font-bold text-[#000000] mb-2">As featured artist</h3>
              {renderSinglesTable(filteredFeaturedSingles, `${data.subjectName} singles as featured artist`)}
            </div>
          )}

          {filteredPromoSingles.length > 0 && (
            <div id="disc-singles-promo" className="mb-5">
              <h3 className="font-sans text-[16px] font-bold text-[#000000] mb-2">Promotional singles</h3>
              {renderSinglesTable(filteredPromoSingles, `${data.subjectName} promotional singles`)}
            </div>
          )}
        </section>
      )}

      {/* Other Charted Songs */}
      {filteredOtherCharted.length > 0 && (
        <section id="disc-other-charted" className="mt-6">
          <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
            Other charted songs
          </h2>
          {renderSinglesTable(filteredOtherCharted, `${data.subjectName} other charted songs`)}
        </section>
      )}

      {/* Guest Appearances & Soundtracks */}
      {filteredGuests.length > 0 && (
        <section id="disc-guests" className="mt-6">
          <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
            Guest appearances and soundtracks
          </h2>
          <div className="overflow-x-auto border border-[#A2A9B1]">
            <table className="w-full border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#EAECF0] border-b border-[#A2A9B1] text-left">
                  <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Title</th>
                  <th className="px-2 py-1.5 border-r border-[#A2A9B1] font-bold text-center w-[56px]">Year</th>
                  <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Other artist(s) / Publisher</th>
                  <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Project / Soundtrack</th>
                  <th className="px-2.5 py-1.5 font-bold">Notes</th>
                </tr>
              </thead>
              <tbody>
                {filteredGuests.map(g => (
                  <tr key={g.id} className="border-b border-[#EAECF0] last:border-b-0">
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0]">"{g.title}"</td>
                    <td className="px-2 py-1.5 border-r border-[#EAECF0] text-center tabular-nums">{g.year}</td>
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0]">{g.otherArtists}</td>
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0] italic">{g.albumOrProject}</td>
                    <td className="px-2.5 py-1.5 text-[#54595D]">{g.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Videography */}
      {(filteredVideos.length > 0 || data.concertFilms.length > 0) && (
        <section id="disc-videography" className="mt-6">
          <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
            Videography
          </h2>

          {filteredVideos.length > 0 && (
            <div className="mb-4">
              <h3 className="font-sans text-[16px] font-bold text-[#000000] mb-2">Music videos</h3>
              <div className="overflow-x-auto border border-[#A2A9B1]">
                <table className="w-full border-collapse text-[12.5px]">
                  <thead>
                    <tr className="bg-[#EAECF0] border-b border-[#A2A9B1] text-left">
                      <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Title</th>
                      <th className="px-2 py-1.5 border-r border-[#A2A9B1] font-bold text-center w-[56px]">Year</th>
                      <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Director(s)</th>
                      <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Format</th>
                      <th className="px-2.5 py-1.5 font-bold text-right">YouTube views</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVideos.map(v => (
                      <tr key={v.id} className="border-b border-[#EAECF0] last:border-b-0">
                        <td className="px-2.5 py-1.5 border-r border-[#EAECF0] font-medium">
                          "{v.title}"
                        </td>
                        <td className="px-2 py-1.5 border-r border-[#EAECF0] text-center tabular-nums">{v.year}</td>
                        <td className="px-2.5 py-1.5 border-r border-[#EAECF0]">{v.director}</td>
                        <td className="px-2.5 py-1.5 border-r border-[#EAECF0]">
                          {v.type}
                          {v.isVevo ? ' (Vevo)' : ''}
                        </td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums">
                          {formatCompactNumber(v.views)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data.concertFilms.length > 0 && (
            <div>
              <h3 className="font-sans text-[16px] font-bold text-[#000000] mb-2">Concert films</h3>
              <div className="overflow-x-auto border border-[#A2A9B1]">
                <table className="w-full border-collapse text-[12.5px]">
                  <thead>
                    <tr className="bg-[#EAECF0] border-b border-[#A2A9B1] text-left">
                      <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Title</th>
                      <th className="px-2 py-1.5 border-r border-[#A2A9B1] font-bold text-center w-[56px]">Year</th>
                      <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Distributor / Platform</th>
                      <th className="px-2.5 py-1.5 font-bold">Box office / Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.concertFilms.map(cf => (
                      <tr key={cf.id} className="border-b border-[#EAECF0] last:border-b-0">
                        <td className="px-2.5 py-1.5 border-r border-[#EAECF0] italic font-medium">{cf.title}</td>
                        <td className="px-2 py-1.5 border-r border-[#EAECF0] text-center tabular-nums">
                          {cf.releaseDate.year}
                        </td>
                        <td className="px-2.5 py-1.5 border-r border-[#EAECF0]">
                          {cf.streamingDeal ? `${cf.distributorName} / ${cf.streamingDeal.platform}` : cf.distributorName}
                        </td>
                        <td className="px-2.5 py-1.5 tabular-nums">
                          {cf.runtimeMinutes} min
                          {cf.worldwideBoxOffice > 0 ? ` · $${cf.worldwideBoxOffice.toLocaleString()} worldwide` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Notes */}
      <section id="disc-notes" className="mt-6">
        <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
          Notes
        </h2>
        <ol className="list-[lower-alpha] pl-6 space-y-1 text-[12.5px] text-[#202122]">
          {data.notes.map(n => (
            <li key={n.letter}>{n.text}</li>
          ))}
        </ol>
      </section>

      {/* References */}
      <section id="disc-references" className="mt-6">
        <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
          References
        </h2>
        <ol className="list-decimal pl-6 space-y-1 text-[12.5px] text-[#202122]">
          {data.references.map(ref => (
            <li
              key={ref.id}
              id={ref.id}
              className={`px-1.5 py-0.5 transition-colors ${
                highlightedAnchor === ref.id ? 'bg-[#EAF3FF]' : ''
              }`}
            >
              <span className="font-medium">"{ref.title}"</span>. <em>{ref.publication}</em>. {ref.date}.
            </li>
          ))}
        </ol>
      </section>

      {/* Bottom Wikipedia Navbox */}
      <div className="mt-8 border border-[#A2A9B1] bg-[#FDFDFD] text-[12px]">
        <div className="bg-[#CCCCFF] border-b border-[#A2A9B1] px-3 py-1 flex items-center justify-between">
          <span className="text-[11px] text-[#54595D]">v · t · e</span>
          <span className="font-bold text-[#000000]">{data.subjectName}</span>
          <button
            type="button"
            onClick={() => setNavboxOpen(prev => !prev)}
            className="text-[#3366CC] hover:underline flex items-center gap-0.5 cursor-pointer"
          >
            [{navboxOpen ? 'hide' : 'show'}]
            {navboxOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        </div>
        {navboxOpen && (
          <table className="w-full border-collapse">
            <tbody>
              <tr className="border-b border-[#EAECF0]">
                <th className="bg-[#E6E6FF] px-2.5 py-1.5 text-right font-bold w-[130px] border-r border-[#A2A9B1]">
                  Article
                </th>
                <td className="px-3 py-1.5">
                  <button
                    type="button"
                    onClick={onSwitchToBio}
                    className="text-[#3366CC] hover:underline cursor-pointer"
                  >
                    {data.subjectName}
                  </button>{' '}
                  · <span className="font-bold">Discography</span>
                </td>
              </tr>
              {data.isGroup && data.membersList.length > 0 && (
                <tr className="border-b border-[#EAECF0]">
                  <th className="bg-[#E6E6FF] px-2.5 py-1.5 text-right font-bold border-r border-[#A2A9B1]">
                    Members
                  </th>
                  <td className="px-3 py-1.5">
                    {data.membersList.map((m, idx) => (
                      <React.Fragment key={m.id}>
                        {idx > 0 && ' · '}
                        <button
                          type="button"
                          onClick={() => onSelectSubject(m.id)}
                          className="text-[#3366CC] hover:underline cursor-pointer"
                        >
                          {m.name}
                        </button>
                      </React.Fragment>
                    ))}
                  </td>
                </tr>
              )}
              {data.studioAlbums.length > 0 && (
                <tr className="border-b border-[#EAECF0]">
                  <th className="bg-[#E6E6FF] px-2.5 py-1.5 text-right font-bold border-r border-[#A2A9B1]">
                    Studio albums
                  </th>
                  <td className="px-3 py-1.5">
                    {data.studioAlbums.map((a, idx) => (
                      <React.Fragment key={a.id}>
                        {idx > 0 && ' · '}
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedAlbumId(a.id);
                            onJumpToAnchor(a.id);
                          }}
                          className="italic text-[#3366CC] hover:underline cursor-pointer"
                        >
                          {a.title}
                        </button>
                      </React.Fragment>
                    ))}
                  </td>
                </tr>
              )}
              {data.eps.length > 0 && (
                <tr>
                  <th className="bg-[#E6E6FF] px-2.5 py-1.5 text-right font-bold border-r border-[#A2A9B1]">
                    Extended plays
                  </th>
                  <td className="px-3 py-1.5">
                    {data.eps.map((a, idx) => (
                      <React.Fragment key={a.id}>
                        {idx > 0 && ' · '}
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedAlbumId(a.id);
                            onJumpToAnchor(a.id);
                          }}
                          className="italic text-[#3366CC] hover:underline cursor-pointer"
                        >
                          {a.title}
                        </button>
                      </React.Fragment>
                    ))}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
