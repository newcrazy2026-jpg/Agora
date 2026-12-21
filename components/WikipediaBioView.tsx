import React, { useState } from 'react';
import { WikipediaPageData, formatCompactNumber } from '../src/utils/wikipediaData';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface WikipediaBioViewProps {
  data: WikipediaPageData;
  onSwitchToDiscography: (anchorId?: string) => void;
  onSelectSubject: (subjectId: string) => void;
  onJumpToAnchor: (anchorId: string) => void;
  highlightedAnchor: string | null;
}

export const WikipediaBioView: React.FC<WikipediaBioViewProps> = ({
  data,
  onSwitchToDiscography,
  onSelectSubject,
  onJumpToAnchor,
  highlightedAnchor,
}) => {
  const [tocOpen, setTocOpen] = useState(true);
  const [navboxOpen, setNavboxOpen] = useState(true);
  const [imgError, setImgError] = useState(false);

  const tocItems: { num: string; label: string; id: string; sub?: { num: string; label: string; id: string }[] }[] = [
    { num: '1', label: data.isGroup ? 'Formation and members' : 'Early life', id: 'sec-early-life' },
    {
      num: '2',
      label: 'Career',
      id: 'sec-career',
      sub: data.careerEras.map((era, idx) => ({
        num: `2.${idx + 1}`,
        label: `${era.yearRange}: ${era.heading}`,
        id: era.id,
      })),
    },
    { num: '3', label: 'Artistry', id: 'sec-artistry' },
    { num: '4', label: 'Achievements and awards', id: 'sec-awards' },
    { num: '5', label: 'Discography', id: 'sec-discography-summary' },
  ];

  if (data.films.length > 0 || data.concertFilms.length > 0) {
    tocItems.push({ num: String(tocItems.length + 1), label: 'Filmography', id: 'sec-filmography' });
  }
  if (data.tours.length > 0 || data.festivals.length > 0) {
    tocItems.push({ num: String(tocItems.length + 1), label: 'Tours and live performances', id: 'sec-tours' });
  }
  tocItems.push({ num: String(tocItems.length + 1), label: 'References', id: 'sec-references' });

  const RefLink: React.FC<{ idx: number }> = ({ idx }) => {
    const ref = data.references[idx - 1];
    if (!ref) return null;
    return (
      <sup className="ml-0.5 text-[11px] font-sans">
        <button
          type="button"
          onClick={() => onJumpToAnchor(ref.id)}
          className="text-[#3366CC] hover:underline cursor-pointer"
        >
          [{ref.index}]
        </button>
      </sup>
    );
  };

  return (
    <div className="text-[#202122] font-sans text-[14px] leading-[1.65]">
      {/* Article Title */}
      <div className="border-b border-[#A2A9B1] pb-1.5 mb-2 flex items-end justify-between gap-4">
        <h1 className="font-serif text-[26px] sm:text-[30px] font-normal text-[#000000] leading-tight [text-wrap:balance]">
          {data.subjectName}
        </h1>
        <span className="text-[11px] text-[#54595D] whitespace-nowrap shrink-0">
          From Wikipedia, the free encyclopedia
        </span>
      </div>

      {/* Wikipedia Hatnote */}
      <p className="italic text-[13px] text-[#202122] pl-4 mb-4">
        {data.isMemberPage ? (
          <>
            For the group, see{' '}
            <button
              type="button"
              onClick={() => onSelectSubject('main')}
              className="text-[#3366CC] hover:underline cursor-pointer"
            >
              {data.groupName}
            </button>
            .{' '}
          </>
        ) : null}
        For a complete list of releases and chart history, see{' '}
        <button
          type="button"
          onClick={() => onSwitchToDiscography()}
          className="text-[#3366CC] hover:underline cursor-pointer"
        >
          {data.subjectName} discography
        </button>
        .
      </p>

      {/* Main Content Wrapper with Classic Right-Floated Infobox */}
      <div className="clearfix">
        {/* Classic Wikipedia Infobox */}
        <aside className="w-full md:w-[275px] md:float-right md:ml-6 mb-5 bg-[#F8F9FA] border border-[#A2A9B1] text-[12px] leading-[1.45]">
          <div className="bg-[#CEE0F2] border-b border-[#A2A9B1] px-3 py-1.5 text-center font-bold text-[14px] text-[#000000]">
            {data.subjectName}
          </div>

          {/* Portrait */}
          <div className="px-3 pt-2.5 pb-2 text-center border-b border-[#EAECF0]">
            {data.photo && !imgError ? (
              <img
                src={data.photo}
                alt={data.subjectName}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-[210px] h-[210px] object-cover mx-auto border border-[#C8CCD1] bg-white"
              />
            ) : (
              <div className="w-[210px] h-[170px] mx-auto border border-[#C8CCD1] bg-[#EAECF0] flex items-center justify-center text-[#54595D] font-serif text-lg">
                {data.subjectName}
              </div>
            )}
            <p className="text-[11px] text-[#54595D] mt-1.5">
              {data.subjectName} ({data.yearsActive.split('–')[0]}–present)
            </p>
          </div>

          {/* Infobox Key-Value Rows */}
          <table className="w-full border-collapse text-left">
            <tbody>
              <tr className="bg-[#E8EEF5] border-b border-[#EAECF0]">
                <th colSpan={2} className="px-2.5 py-1 text-center font-bold text-[#202122]">
                  Background information
                </th>
              </tr>
              {data.birthOrLegalName && (
                <tr className="border-b border-[#EAECF0] align-top">
                  <th className="px-2.5 py-1.5 font-bold text-[#202122] w-[96px]">Birth name</th>
                  <td className="px-2.5 py-1.5">{data.birthOrLegalName}</td>
                </tr>
              )}
              {!data.isGroup && (
                <tr className="border-b border-[#EAECF0] align-top">
                  <th className="px-2.5 py-1.5 font-bold text-[#202122] w-[96px]">Born</th>
                  <td className="px-2.5 py-1.5">
                    {data.birthDateStr ? `${data.birthDateStr} (age ${data.age})` : `Age ${data.age}`}
                    <br />
                    {data.origin}
                  </td>
                </tr>
              )}
              {data.isGroup && (
                <tr className="border-b border-[#EAECF0] align-top">
                  <th className="px-2.5 py-1.5 font-bold text-[#202122] w-[96px]">Origin</th>
                  <td className="px-2.5 py-1.5">{data.origin}</td>
                </tr>
              )}
              <tr className="border-b border-[#EAECF0] align-top">
                <th className="px-2.5 py-1.5 font-bold text-[#202122] w-[96px]">Genres</th>
                <td className="px-2.5 py-1.5">{data.genres.join(', ')}</td>
              </tr>
              <tr className="border-b border-[#EAECF0] align-top">
                <th className="px-2.5 py-1.5 font-bold text-[#202122] w-[96px]">
                  {data.isGroup ? 'Classification' : 'Occupation(s)'}
                </th>
                <td className="px-2.5 py-1.5">{data.occupations.join(', ')}</td>
              </tr>
              {!data.isGroup && (
                <tr className="border-b border-[#EAECF0] align-top">
                  <th className="px-2.5 py-1.5 font-bold text-[#202122] w-[96px]">Instrument(s)</th>
                  <td className="px-2.5 py-1.5">{data.instruments.join(', ')}</td>
                </tr>
              )}
              <tr className="border-b border-[#EAECF0] align-top">
                <th className="px-2.5 py-1.5 font-bold text-[#202122] w-[96px]">Years active</th>
                <td className="px-2.5 py-1.5 tabular-nums">{data.yearsActive}</td>
              </tr>
              <tr className="border-b border-[#EAECF0] align-top">
                <th className="px-2.5 py-1.5 font-bold text-[#202122] w-[96px]">Labels</th>
                <td className="px-2.5 py-1.5">{data.labels.join(', ')}</td>
              </tr>
              {data.isMemberPage && (
                <tr className="border-b border-[#EAECF0] align-top">
                  <th className="px-2.5 py-1.5 font-bold text-[#202122] w-[96px]">Member of</th>
                  <td className="px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectSubject('main')}
                      className="text-[#3366CC] hover:underline cursor-pointer text-left"
                    >
                      {data.groupName}
                    </button>
                    {data.memberStatus && data.memberStatus !== 'Active' ? ` (${data.memberStatus})` : ''}
                  </td>
                </tr>
              )}
              {data.isGroup && data.membersList.length > 0 && (
                <tr className="border-b border-[#EAECF0] align-top">
                  <th className="px-2.5 py-1.5 font-bold text-[#202122] w-[96px]">Members</th>
                  <td className="px-2.5 py-1.5">
                    <ul className="space-y-0.5">
                      {data.membersList.map(m => (
                        <li key={m.id}>
                          <button
                            type="button"
                            onClick={() => onSelectSubject(m.id)}
                            className="text-[#3366CC] hover:underline cursor-pointer text-left"
                          >
                            {m.name}
                          </button>
                          {m.status !== 'Active' && (
                            <span className="text-[#54595D]"> ({m.status.toLowerCase()})</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              )}
              <tr className="bg-[#E8EEF5] border-b border-[#EAECF0]">
                <th colSpan={2} className="px-2.5 py-1 text-center font-bold text-[#202122]">
                  Career metrics
                </th>
              </tr>
              <tr className="border-b border-[#EAECF0] align-top">
                <th className="px-2.5 py-1.5 font-bold text-[#202122]">Monthly listeners</th>
                <td className="px-2.5 py-1.5 tabular-nums">{formatCompactNumber(data.summaryCounts.monthlyListeners)}</td>
              </tr>
              <tr className="border-b border-[#EAECF0] align-top">
                <th className="px-2.5 py-1.5 font-bold text-[#202122]">Total streams</th>
                <td className="px-2.5 py-1.5 tabular-nums">{formatCompactNumber(data.summaryCounts.totalStreams)}</td>
              </tr>
              <tr className="border-b border-[#EAECF0] align-top">
                <th className="px-2.5 py-1.5 font-bold text-[#202122]">No. 1 hits / albums</th>
                <td className="px-2.5 py-1.5 tabular-nums">
                  {data.summaryCounts.no1Hot100} Hot 100 / {data.summaryCounts.no1Bb200} BB200
                </td>
              </tr>
              <tr className="align-top">
                <th className="px-2.5 py-1.5 font-bold text-[#202122]">Catalog</th>
                <td className="px-2.5 py-1.5">
                  <button
                    type="button"
                    onClick={() => onSwitchToDiscography()}
                    className="text-[#3366CC] hover:underline cursor-pointer text-left"
                  >
                    {data.subjectName} discography
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </aside>

        {/* Lead Biography Paragraphs */}
        <div className="space-y-3.5">
          <p>
            {data.leadBioParagraphs[0]}
            <RefLink idx={1} />
          </p>
          <p>
            {data.leadBioParagraphs[1]}
            <RefLink idx={2} />
            <RefLink idx={3} />
          </p>
        </div>

        {/* Collapsible Wikipedia Table of Contents */}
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
              {tocItems.map(item => (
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

      {/* 1. Early Life / Formation */}
      <section id="sec-early-life" className="mt-6">
        <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
          {data.isGroup ? 'Formation and members' : 'Early life'}
        </h2>
        <div className="space-y-3">
          {data.earlyLifeParagraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        {data.isGroup && data.membersList.length > 0 && (
          <div className="mt-3">
            <h3 className="font-sans text-[15px] font-bold text-[#000000] mb-1.5">Lineup</h3>
            <ul className="list-disc pl-6 space-y-1">
              {data.membersList.map(m => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => onSelectSubject(m.id)}
                    className="text-[#3366CC] hover:underline font-medium cursor-pointer"
                  >
                    {m.name}
                  </button>
                  {m.role ? ` — ${m.role}` : ''}
                  {m.status !== 'Active' ? ` (${m.status})` : ''}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 2. Career */}
      <section id="sec-career" className="mt-6">
        <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
          Career
        </h2>
        <div className="space-y-5">
          {data.careerEras.map(era => (
            <div key={era.id} id={era.id}>
              <h3 className="font-sans text-[16px] font-bold text-[#000000] mb-2">
                {era.yearRange}: {era.heading}
              </h3>
              <div className="space-y-2.5">
                {era.paragraphs.map((p, i) => (
                  <p key={i}>
                    {p}
                    {i === 0 && <RefLink idx={1} />}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Artistry */}
      <section id="sec-artistry" className="mt-6">
        <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
          Artistry
        </h2>
        <div className="space-y-3">
          {data.artistryParagraphs.map((p, idx) => (
            <p key={idx}>
              {p}
              <RefLink idx={4} />
            </p>
          ))}
        </div>
      </section>

      {/* 4. Achievements and awards */}
      <section id="sec-awards" className="mt-6">
        <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
          Achievements and awards
        </h2>
        <p className="mb-3">
          {data.awards.length > 0 ? (
            <>
              Throughout their career, {data.subjectName} has received {data.summaryCounts.awardsWon}{' '}
              {data.summaryCounts.awardsWon === 1 ? 'award' : 'awards'} from {data.awards.length}{' '}
              {data.awards.length === 1 ? 'nomination' : 'nominations'} across major ceremonies
              {data.summaryCounts.grammysWon > 0
                ? `, including ${data.summaryCounts.grammysWon} Grammy ${
                    data.summaryCounts.grammysWon === 1 ? 'Award' : 'Awards'
                  }`
                : ''}
              .
              <RefLink idx={5} />
            </>
          ) : (
            <>
              {data.subjectName} has not yet received major ceremony nominations; upcoming releases remain eligible for annual industry award cycles.
            </>
          )}
        </p>

        {data.awards.length > 0 && (
          <div className="overflow-x-auto border border-[#A2A9B1] mb-2">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#EAECF0] border-b border-[#A2A9B1] text-left">
                  <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Year</th>
                  <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Award</th>
                  <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Category</th>
                  <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Nominee / work</th>
                  <th className="px-2.5 py-1.5 font-bold text-center">Result</th>
                </tr>
              </thead>
              <tbody>
                {data.awards.map(a => (
                  <tr key={a.id} className="border-b border-[#EAECF0] last:border-b-0">
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0] tabular-nums whitespace-nowrap">
                      {a.year}
                    </td>
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0]">{a.awardShow}</td>
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0]">{a.category}</td>
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0] italic">{a.workTitle}</td>
                    <td
                      className={`px-2.5 py-1.5 text-center font-medium whitespace-nowrap ${
                        a.result === 'Won' ? 'bg-[#DDFFDD] text-[#14532D]' : 'bg-[#FFEEEE] text-[#7F1D1D]'
                      }`}
                    >
                      {a.result}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 5. Discography Summary */}
      <section id="sec-discography-summary" className="mt-6">
        <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-2">
          Discography
        </h2>
        <p className="italic text-[13px] pl-4 mb-3">
          Main article:{' '}
          <button
            type="button"
            onClick={() => onSwitchToDiscography()}
            className="text-[#3366CC] hover:underline cursor-pointer"
          >
            {data.subjectName} discography
          </button>
        </p>

        {data.studioAlbums.length + data.eps.length + data.mixtapes.length + data.collabAlbums.length > 0 ? (
          <div className="space-y-3">
            {data.studioAlbums.length > 0 && (
              <div>
                <h3 className="font-sans text-[15px] font-bold text-[#000000] mb-1">Studio albums</h3>
                <ul className="list-disc pl-6 space-y-0.5">
                  {data.studioAlbums.map(alb => (
                    <li key={alb.id}>
                      <button
                        type="button"
                        onClick={() => onSwitchToDiscography(alb.id)}
                        className="italic text-[#3366CC] hover:underline cursor-pointer"
                      >
                        {alb.title}
                      </button>{' '}
                      <span className="tabular-nums">({alb.releaseYear})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {data.eps.length > 0 && (
              <div>
                <h3 className="font-sans text-[15px] font-bold text-[#000000] mb-1">Extended plays</h3>
                <ul className="list-disc pl-6 space-y-0.5">
                  {data.eps.map(ep => (
                    <li key={ep.id}>
                      <button
                        type="button"
                        onClick={() => onSwitchToDiscography(ep.id)}
                        className="italic text-[#3366CC] hover:underline cursor-pointer"
                      >
                        {ep.title}
                      </button>{' '}
                      <span className="tabular-nums">({ep.releaseYear})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {data.collabAlbums.length > 0 && (
              <div>
                <h3 className="font-sans text-[15px] font-bold text-[#000000] mb-1">Collaborative albums</h3>
                <ul className="list-disc pl-6 space-y-0.5">
                  {data.collabAlbums.map(alb => (
                    <li key={alb.id}>
                      <button
                        type="button"
                        onClick={() => onSwitchToDiscography(alb.id)}
                        className="italic text-[#3366CC] hover:underline cursor-pointer"
                      >
                        {alb.title}
                      </button>{' '}
                      {alb.collabArtists.length > 0 ? `(with ${alb.collabArtists.join(', ')}) ` : ''}
                      <span className="tabular-nums">({alb.releaseYear})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <p className="text-[#54595D]">
            No studio albums or extended plays have been released yet. View singles and charted tracks on the{' '}
            <button
              type="button"
              onClick={() => onSwitchToDiscography()}
              className="text-[#3366CC] hover:underline cursor-pointer"
            >
              discography page
            </button>
            .
          </p>
        )}
      </section>

      {/* 6. Filmography */}
      {(data.films.length > 0 || data.concertFilms.length > 0) && (
        <section id="sec-filmography" className="mt-6">
          <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
            Filmography
          </h2>
          <div className="overflow-x-auto border border-[#A2A9B1]">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#EAECF0] border-b border-[#A2A9B1] text-left">
                  <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Year</th>
                  <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Title</th>
                  <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Role / Type</th>
                  <th className="px-2.5 py-1.5 font-bold">Notes</th>
                </tr>
              </thead>
              <tbody>
                {data.films.map(f => (
                  <tr key={f.id} className="border-b border-[#EAECF0] last:border-b-0">
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0] tabular-nums">{f.releaseDate.year}</td>
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0] italic font-medium">{f.movieTitle}</td>
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0]">{f.role}</td>
                    <td className="px-2.5 py-1.5">
                      {f.type}; {f.status} (Box office: ${f.totalBoxOffice.toLocaleString()})
                    </td>
                  </tr>
                ))}
                {data.concertFilms.map(cf => (
                  <tr key={cf.id} className="border-b border-[#EAECF0] last:border-b-0">
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0] tabular-nums">{cf.releaseDate.year}</td>
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0] italic font-medium">{cf.title}</td>
                    <td className="px-2.5 py-1.5 border-r border-[#EAECF0]">Self (Concert film)</td>
                    <td className="px-2.5 py-1.5">
                      {cf.releaseRoute}; {cf.distributorName}
                      {cf.worldwideBoxOffice > 0 ? ` ($${cf.worldwideBoxOffice.toLocaleString()} gross)` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 7. Tours and Live Performances */}
      {(data.tours.length > 0 || data.festivals.length > 0) && (
        <section id="sec-tours" className="mt-6">
          <h2 className="font-serif text-[21px] font-normal text-[#000000] border-b border-[#A2A9B1] pb-1 mb-3">
            Tours and live performances
          </h2>
          {data.tours.length > 0 && (
            <div className="mb-3">
              <h3 className="font-sans text-[15px] font-bold text-[#000000] mb-1.5">Headlining tours</h3>
              <div className="overflow-x-auto border border-[#A2A9B1]">
                <table className="w-full border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-[#EAECF0] border-b border-[#A2A9B1] text-left">
                      <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Tour title</th>
                      <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Scale</th>
                      <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Shows</th>
                      <th className="px-2.5 py-1.5 border-r border-[#A2A9B1] font-bold">Status</th>
                      <th className="px-2.5 py-1.5 font-bold">Gross revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.tours.map(t => {
                      const gross = t.actualRevenue || t.projectedRevenue || 0;
                      return (
                        <tr key={t.id} className="border-b border-[#EAECF0] last:border-b-0">
                          <td className="px-2.5 py-1.5 border-r border-[#EAECF0] italic font-medium">{t.name}</td>
                          <td className="px-2.5 py-1.5 border-r border-[#EAECF0]">{t.type}</td>
                          <td className="px-2.5 py-1.5 border-r border-[#EAECF0] tabular-nums">{t.numShows}</td>
                          <td className="px-2.5 py-1.5 border-r border-[#EAECF0]">{t.status}</td>
                          <td className="px-2.5 py-1.5 tabular-nums">${gross.toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data.festivals.length > 0 && (
            <div>
              <h3 className="font-sans text-[15px] font-bold text-[#000000] mb-1.5">Festival appearances</h3>
              <ul className="list-disc pl-6 space-y-0.5 text-[13px]">
                {data.festivals.map(f => (
                  <li key={f.id}>
                    <strong>{f.festivalName}</strong> ({f.year}) — {f.headlinerStatus}
                    {f.location ? `, ${f.location}` : ''} (Attendance: {f.attendance.toLocaleString()})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* 8. References */}
      <section id="sec-references" className="mt-6">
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
                  Pages
                </th>
                <td className="px-3 py-1.5">
                  <span className="font-bold">{data.subjectName}</span> ·{' '}
                  <button
                    type="button"
                    onClick={() => onSwitchToDiscography()}
                    className="text-[#3366CC] hover:underline cursor-pointer"
                  >
                    Discography
                  </button>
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
                          onClick={() => onSwitchToDiscography(a.id)}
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
                <tr className="border-b border-[#EAECF0]">
                  <th className="bg-[#E6E6FF] px-2.5 py-1.5 text-right font-bold border-r border-[#A2A9B1]">
                    Extended plays
                  </th>
                  <td className="px-3 py-1.5">
                    {data.eps.map((a, idx) => (
                      <React.Fragment key={a.id}>
                        {idx > 0 && ' · '}
                        <button
                          type="button"
                          onClick={() => onSwitchToDiscography(a.id)}
                          className="italic text-[#3366CC] hover:underline cursor-pointer"
                        >
                          {a.title}
                        </button>
                      </React.Fragment>
                    ))}
                  </td>
                </tr>
              )}
              {data.tours.length > 0 && (
                <tr>
                  <th className="bg-[#E6E6FF] px-2.5 py-1.5 text-right font-bold border-r border-[#A2A9B1]">
                    Concert tours
                  </th>
                  <td className="px-3 py-1.5">
                    {data.tours.map((t, idx) => (
                      <React.Fragment key={t.id}>
                        {idx > 0 && ' · '}
                        <button
                          type="button"
                          onClick={() => onJumpToAnchor('sec-tours')}
                          className="italic text-[#3366CC] hover:underline cursor-pointer"
                        >
                          {t.name}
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
