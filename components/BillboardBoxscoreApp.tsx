import React, { useState, useMemo } from 'react';
import { ArtistProfile } from '../types';
import { REAL_ARTISTS } from '../constants';
import { isSameArtistName } from '../src/utils/aiChartEngine';
import { ArrowLeft, Award, Calendar, DollarSign, MapPin, TrendingUp, Users, Music, Crown, Trophy, Percent } from 'lucide-react';

interface BillboardBoxscoreAppProps {
  artist: ArtistProfile;
  onBack: () => void;
}

interface BoxscoreTourEntry {
  id: string;
  artistName: string;
  tourName: string;
  gross: number;
  attendance: number;
  showsCount: number;
  poster: string;
  isPlayer: boolean;
  status?: 'Planning' | 'Active' | 'Completed';
}

interface BoxscoreVenueEntry {
  id: string;
  artistName: string;
  tourName: string;
  venueName: string;
  city: string;
  gross: number;
  attendance: number;
  capacity: number;
  dateStr: string;
  isPlayer: boolean;
  poster: string;
}

const realTours: BoxscoreTourEntry[] = [
  {
    id: 'real-1',
    artistName: 'Taylor Swift',
    tourName: 'The Eras Tour',
    gross: 1039268000,
    attendance: 4350000,
    showsCount: 151,
    poster: 'https://tse2.mm.bing.net/th/id/OIP.P8SOWJIVEQrApstQLs-pmgHaJQ?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    isPlayer: false
  },
  {
    id: 'real-2',
    artistName: 'Coldplay',
    tourName: 'Music of the Spheres World Tour',
    gross: 945612000,
    attendance: 8850000,
    showsCount: 162,
    poster: 'https://tse3.mm.bing.net/th/id/OIP.r90T7ze0JW5BT6VQNflOUgHaJH?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    isPlayer: false
  },
  {
    id: 'real-3',
    artistName: 'Elton John',
    tourName: 'Farewell Yellow Brick Road Tour',
    gross: 939112000,
    attendance: 6000000,
    showsCount: 330,
    poster: 'https://tse2.mm.bing.net/th/id/OIP.VYTdlvn9DCq_681kO0BCjQHaII?r=0&w=600&h=659&rs=1&pid=ImgDetMain&o=7&rm=3',
    isPlayer: false
  },
  {
    id: 'real-4',
    artistName: 'Ed Sheeran',
    tourName: '÷ (Divide) Tour',
    gross: 776200000,
    attendance: 8790000,
    showsCount: 260,
    poster: 'https://www.prints4u.net/wp-content/uploads/2024/11/Ed-Sheeran-030-768x1093.jpg',
    isPlayer: false
  },
  {
    id: 'real-5',
    artistName: 'U2',
    tourName: '360° Tour',
    gross: 736421000,
    attendance: 7272000,
    showsCount: 110,
    poster: 'https://i.pinimg.com/236x/ce/36/d1/ce36d183bd85205c8e70c4e3deebf78b.jpg?nii=t',
    isPlayer: false
  },
  {
    id: 'real-6',
    artistName: 'Harry Styles',
    tourName: 'Love On Tour',
    gross: 617300000,
    attendance: 5080000,
    showsCount: 169,
    poster: 'https://tse1.mm.bing.net/th/id/OIP.DwciSrh0-MXDtIH_MirzbAHaLH?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    isPlayer: false
  },
  {
    id: 'real-7',
    artistName: 'Guns N\' Roses',
    tourName: 'Not in This Lifetime... Tour',
    gross: 584200000,
    attendance: 5370000,
    showsCount: 158,
    poster: 'https://i.etsystatic.com/15829265/r/il/e142e6/4621886015/il_1080xN.4621886015_8h52.jpg',
    isPlayer: false
  },
  {
    id: 'real-8',
    artistName: 'Beyoncé',
    tourName: 'Renaissance World Tour',
    gross: 579800000,
    attendance: 2776000,
    showsCount: 56,
    poster: 'https://tse1.mm.bing.net/th/id/OIP.OgtoC89yNvN6IDw_m6EVVgHaJQ?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    isPlayer: false
  },
  {
    id: 'real-9',
    artistName: 'The Rolling Stones',
    tourName: 'A Bigger Bang Tour',
    gross: 558255000,
    attendance: 4680000,
    showsCount: 144,
    poster: 'https://tse3.mm.bing.net/th/id/OIP.S03EPfLV317a4rD2wAxqMAHaLa?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    isPlayer: false
  },
  {
    id: 'real-10',
    artistName: 'The Rolling Stones',
    tourName: 'No Filter Tour',
    gross: 546636000,
    attendance: 2870000,
    showsCount: 58,
    poster: 'https://tse4.mm.bing.net/th/id/OIP.-7Qp6SSexLLrsY3YHmY-_wHaLU?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    isPlayer: false
  },
  {
    id: 'real-11',
    artistName: 'Coldplay',
    tourName: 'A Head Full of Dreams Tour',
    gross: 523033000,
    attendance: 5380000,
    showsCount: 114,
    poster: 'https://tse4.mm.bing.net/th/id/OIP.mGODCD9NFg8J-rP1tuFpDgHaKe?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    isPlayer: false
  },
  {
    id: 'real-12',
    artistName: 'The Weeknd',
    tourName: 'After Hours til Dawn Tour',
    gross: 489500000,
    attendance: 3000000,
    showsCount: 64,
    poster: 'https://www.prints4u.net/wp-content/uploads/2025/02/The-Weeknd-010.jpg',
    isPlayer: false
  },
  {
    id: 'real-13',
    artistName: 'Roger Waters',
    tourName: 'The Wall Live',
    gross: 458673000,
    attendance: 4120000,
    showsCount: 219,
    poster: 'https://tse1.mm.bing.net/th/id/OIP.R9sWDLTihDFn7BJln9ZQeQHaKC?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    isPlayer: false
  },
  {
    id: 'real-14',
    artistName: 'AC/DC',
    tourName: 'Black Ice World Tour',
    gross: 441121000,
    attendance: 4840000,
    showsCount: 168,
    poster: 'https://upload.wikimedia.org/wikipedia/en/thumb/d/d6/ACDC-2009-UK.jpg/250px-ACDC-2009-UK.jpg',
    isPlayer: false
  },
  {
    id: 'real-15',
    artistName: 'P!nk',
    tourName: 'Summer Carnival',
    gross: 440000000,
    attendance: 3500000,
    showsCount: 70,
    poster: 'https://www.prints4u.net/wp-content/uploads/2023/06/Pink-037.jpg',
    isPlayer: false
  },
  {
    id: 'real-16',
    artistName: 'Metallica',
    tourName: 'WorldWired Tour',
    gross: 416900000,
    attendance: 4100000,
    showsCount: 150,
    poster: 'https://www.coolture.pt/wp-content/uploads/2019/06/Metallica-Worldwired-Tour-2019-2.jpg',
    isPlayer: false
  },
  {
    id: 'real-17',
    artistName: 'Madonna',
    tourName: 'Sticky & Sweet Tour',
    gross: 408600000,
    attendance: 3540000,
    showsCount: 85,
    poster: 'https://static1.srcdn.com/wordpress/wp-content/uploads/2024/11/01670034_poster_w780-1.jpg',
    isPlayer: false
  },
  {
    id: 'real-18',
    artistName: 'P!nk',
    tourName: 'Beautiful Trauma World Tour',
    gross: 397300000,
    attendance: 3080000,
    showsCount: 156,
    poster: 'https://s7d2.scene7.com/is/image/TWCNews/4_16_Austin_PINK_COTA',
    isPlayer: false
  },
  {
    id: 'real-19',
    artistName: 'U2',
    tourName: 'Joshua Tree Tour 2017',
    gross: 390800000,
    attendance: 2710000,
    showsCount: 51,
    poster: 'https://tse3.mm.bing.net/th/id/OIP.Ee0uWzaaY_0vGhYt-d0DgwHaKe?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    isPlayer: false
  },
  {
    id: 'real-20',
    artistName: 'Bruno Mars',
    tourName: '24K Magic World Tour',
    gross: 367700000,
    attendance: 3300000,
    showsCount: 215,
    poster: 'https://th.bing.com/th/id/R.383e82be811647c18e7f484bf822ae9f?rik=1QDnv02W5mXI9Q&riu=http%3a%2f%2flatfusa.com%2fmedia%2fuploads%2f2016%2f11%2f15%2f439339.jpg&ehk=DMtGEtFc7xgINE0v6spUSeRYF7zlhjYrX08It8efopA%3d&risl=&pid=ImgRaw&r=0',
    isPlayer: false
  }
];

const npcTours: BoxscoreTourEntry[] = [];

const realBoxscores: BoxscoreVenueEntry[] = [
  {
    id: 'venue-real-1',
    artistName: 'Taylor Swift',
    tourName: 'The Eras Tour',
    venueName: 'Wembley Stadium',
    city: 'London, UK',
    gross: 95200000,
    attendance: 720000,
    capacity: 720000,
    dateStr: 'August 2024 (8 nights)',
    isPlayer: false,
    poster: 'https://tse2.mm.bing.net/th/id/OIP.P8SOWJIVEQrApstQLs-pmgHaJQ?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-2',
    artistName: 'Taylor Swift',
    tourName: 'The Eras Tour',
    venueName: 'SoFi Stadium',
    city: 'Inglewood, CA',
    gross: 75600000,
    attendance: 450000,
    capacity: 450000,
    dateStr: 'August 2023 (6 nights)',
    isPlayer: false,
    poster: 'https://tse2.mm.bing.net/th/id/OIP.P8SOWJIVEQrApstQLs-pmgHaJQ?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-3',
    artistName: 'Harry Styles',
    tourName: 'Love On Tour',
    venueName: 'Madison Square Garden',
    city: 'New York, NY',
    gross: 63102000,
    attendance: 277350,
    capacity: 277350,
    dateStr: 'September 2022 (15 nights)',
    isPlayer: false,
    poster: 'https://tse1.mm.bing.net/th/id/OIP.DwciSrh0-MXDtIH_MirzbAHaLH?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-4',
    artistName: 'Taylor Swift',
    tourName: 'The Eras Tour',
    venueName: 'Singapore National Stadium',
    city: 'Singapore, SG',
    gross: 56000000,
    attendance: 330000,
    capacity: 330000,
    dateStr: 'March 2024 (6 nights)',
    isPlayer: false,
    poster: 'https://tse2.mm.bing.net/th/id/OIP.P8SOWJIVEQrApstQLs-pmgHaJQ?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-5',
    artistName: 'Coldplay',
    tourName: 'Music of the Spheres World Tour',
    venueName: 'Estadio River Plate',
    city: 'Buenos Aires, AR',
    gross: 49700000,
    attendance: 626841,
    capacity: 626841,
    dateStr: 'November 2022 (10 nights)',
    isPlayer: false,
    poster: 'https://tse3.mm.bing.net/th/id/OIP.r90T7ze0JW5BT6VQNflOUgHaJH?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-6',
    artistName: 'Harry Styles',
    tourName: 'Love On Tour',
    venueName: 'Kia Forum',
    city: 'Inglewood, CA',
    gross: 45100000,
    attendance: 230000,
    capacity: 230000,
    dateStr: 'October 2022 (15 nights)',
    isPlayer: false,
    poster: 'https://tse1.mm.bing.net/th/id/OIP.DwciSrh0-MXDtIH_MirzbAHaLH?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-7',
    artistName: 'Beyoncé',
    tourName: 'Renaissance World Tour',
    venueName: 'Wembley Stadium',
    city: 'London, UK',
    gross: 41800000,
    attendance: 240000,
    capacity: 240000,
    dateStr: 'June 2023 (5 nights)',
    isPlayer: false,
    poster: 'https://tse1.mm.bing.net/th/id/OIP.OgtoC89yNvN6IDw_m6EVVgHaJQ?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-8',
    artistName: 'Roger Waters',
    tourName: 'The Wall Live',
    venueName: 'Estadio River Plate',
    city: 'Buenos Aires, AR',
    gross: 38000000,
    attendance: 400000,
    capacity: 400000,
    dateStr: 'March 2012 (9 nights)',
    isPlayer: false,
    poster: 'https://tse1.mm.bing.net/th/id/OIP.R9sWDLTihDFn7BJln9ZQeQHaKC?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-9',
    artistName: 'Taylor Swift',
    tourName: 'The Eras Tour',
    venueName: 'Melbourne Cricket Ground',
    city: 'Melbourne, AU',
    gross: 38000000,
    attendance: 2880000,
    capacity: 2880000,
    dateStr: 'February 2024 (3 nights)',
    isPlayer: false,
    poster: 'https://tse2.mm.bing.net/th/id/OIP.P8SOWJIVEQrApstQLs-pmgHaJQ?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-10',
    artistName: 'Beyoncé',
    tourName: 'Renaissance World Tour',
    venueName: 'SoFi Stadium',
    city: 'Inglewood, CA',
    gross: 35540000,
    attendance: 155567,
    capacity: 155567,
    dateStr: 'September 2023 (3 nights)',
    isPlayer: false,
    poster: 'https://tse1.mm.bing.net/th/id/OIP.OgtoC89yNvN6IDw_m6EVVgHaJQ?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-11',
    artistName: 'Coldplay',
    tourName: 'Music of the Spheres World Tour',
    venueName: 'Wembley Stadium',
    city: 'London, UK',
    gross: 34250000,
    attendance: 450000,
    capacity: 450000,
    dateStr: 'August 2022 (6 nights)',
    isPlayer: false,
    poster: 'https://tse3.mm.bing.net/th/id/OIP.r90T7ze0JW5BT6VQNflOUgHaJH?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-12',
    artistName: 'Beyoncé',
    tourName: 'Renaissance World Tour',
    venueName: 'MetLife Stadium',
    city: 'East Rutherford, NJ',
    gross: 33000000,
    attendance: 105000,
    capacity: 105000,
    dateStr: 'July 2023 (2 nights)',
    isPlayer: false,
    poster: 'https://tse1.mm.bing.net/th/id/OIP.OgtoC89yNvN6IDw_m6EVVgHaJQ?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-13',
    artistName: 'Ed Sheeran',
    tourName: '÷ (Divide) Tour',
    venueName: 'Wembley Stadium',
    city: 'London, UK',
    gross: 28100000,
    attendance: 290000,
    capacity: 290000,
    dateStr: 'June 2018 (4 nights)',
    isPlayer: false,
    poster: 'https://www.prints4u.net/wp-content/uploads/2024/11/Ed-Sheeran-030-768x1093.jpg'
  },
  {
    id: 'venue-real-14',
    artistName: 'U2',
    tourName: '360° Tour',
    venueName: 'Rose Bowl',
    city: 'Pasadena, CA',
    gross: 22400000,
    attendance: 97014,
    capacity: 97014,
    dateStr: 'October 2009 (1 night)',
    isPlayer: false,
    poster: 'https://i.pinimg.com/236x/ce/36/d1/ce36d183bd85205c8e70c4e3deebf78b.jpg?nii=t'
  },
  {
    id: 'venue-real-15',
    artistName: 'The Rolling Stones',
    tourName: 'No Filter Tour',
    venueName: 'Soldier Field',
    city: 'Chicago, IL',
    gross: 21700000,
    attendance: 113000,
    capacity: 113000,
    dateStr: 'June 2019 (2 nights)',
    isPlayer: false,
    poster: 'https://tse4.mm.bing.net/th/id/OIP.-7Qp6SSexLLrsY3YHmY-_wHaLU?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-16',
    artistName: 'Elton John',
    tourName: 'Farewell Yellow Brick Road Tour',
    venueName: 'Dodger Stadium',
    city: 'Los Angeles, CA',
    gross: 18540000,
    attendance: 145000,
    capacity: 145000,
    dateStr: 'November 2022 (3 nights)',
    isPlayer: false,
    poster: 'https://tse2.mm.bing.net/th/id/OIP.VYTdlvn9DCq_681kO0BCjQHaII?r=0&w=600&h=659&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-17',
    artistName: 'Coldplay',
    tourName: 'Music of the Spheres World Tour',
    venueName: 'MetLife Stadium',
    city: 'East Rutherford, NJ',
    gross: 18200000,
    attendance: 112000,
    capacity: 112000,
    dateStr: 'June 2022 (2 nights)',
    isPlayer: false,
    poster: 'https://tse3.mm.bing.net/th/id/OIP.r90T7ze0JW5BT6VQNflOUgHaJH?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'
  },
  {
    id: 'venue-real-18',
    artistName: 'The Weeknd',
    tourName: 'After Hours til Dawn Tour',
    venueName: 'Wembley Stadium',
    city: 'London, UK',
    gross: 17120000,
    attendance: 159574,
    capacity: 159574,
    dateStr: 'August 2023 (2 nights)',
    isPlayer: false,
    poster: 'https://www.prints4u.net/wp-content/uploads/2025/02/The-Weeknd-010.jpg'
  },
  {
    id: 'venue-real-19',
    artistName: 'P!nk',
    tourName: 'Summer Carnival',
    venueName: 'MetLife Stadium',
    city: 'East Rutherford, NJ',
    gross: 16500000,
    attendance: 106000,
    capacity: 106000,
    dateStr: 'August 2023 (2 nights)',
    isPlayer: false,
    poster: 'https://www.prints4u.net/wp-content/uploads/2023/06/Pink-037.jpg'
  },
  {
    id: 'venue-real-20',
    artistName: 'Bruno Mars',
    tourName: '24K Magic World Tour',
    venueName: 'Aloha Stadium',
    city: 'Honolulu, HI',
    gross: 13500000,
    attendance: 112000,
    capacity: 112000,
    dateStr: 'November 2018 (3 nights)',
    isPlayer: false,
    poster: 'https://th.bing.com/th/id/R.383e82be811647c18e7f484bf822ae9f?rik=1QDnv02W5mXI9Q&riu=http%3a%2f%2flatfusa.com%2fmedia%2fuploads%2f2016%2f11%2f15%2f439339.jpg&ehk=DMtGEtFc7xgINE0v6spUSeRYF7zlhjYrX08It8efopA%3d&risl=&pid=ImgRaw&r=0'
  }
];

const npcBoxscores: BoxscoreVenueEntry[] = [];

export const BillboardBoxscoreApp: React.FC<BillboardBoxscoreAppProps> = ({ artist, onBack }) => {
  const [activeTab, setActiveTab] = useState<'tours' | 'boxscores'>('tours');

  const formatCurrency = (num: number) => `$${(num || 0).toLocaleString()}`;

  const filteredRealTours = useMemo(
    () => realTours.filter(r => !isSameArtistName(r.artistName, artist.name)),
    [artist.name]
  );
  const filteredRealBoxscores = useMemo(
    () => realBoxscores.filter(r => !isSameArtistName(r.artistName, artist.name)),
    [artist.name]
  );

  // Compile Player Tours
  const playerTours = useMemo(() => {
    const minRealGross = filteredRealTours.length > 0 ? Math.min(...filteredRealTours.map(r => r.gross)) : 0; // 367,700,000 (Bruno Mars - 20th place)
    return (artist.tours || []).map(t => {
      const totalCap = t.shows.reduce((sum, s) => sum + s.capacity, 0);
      const totalAtt = t.shows.reduce((sum, s) => sum + (s.attendance || 0), 0);
      return {
        id: t.id,
        artistName: artist.name,
        tourName: t.name,
        gross: t.actualRevenue || 0,
        attendance: totalAtt,
        showsCount: t.shows.length,
        poster: t.poster || artist.profilePic,
        isPlayer: true,
        status: t.status
      };
    }).filter(t => t.gross >= minRealGross);
  }, [artist.tours, artist.name, artist.profilePic, filteredRealTours]);

  // Combine and sort Tours
  const toursData = useMemo(() => {
    const combined = [...filteredRealTours, ...playerTours];
    combined.sort((a, b) => b.gross - a.gross);
    // Limit to Top 20 biggest tours of all time
    return combined.slice(0, 20).map((t, idx) => ({ ...t, rank: idx + 1 }));
  }, [filteredRealTours, playerTours]);

  // Compile Player Individual Boxscores
  const playerBoxscores = useMemo(() => {
    const boxscoresList: BoxscoreVenueEntry[] = [];
    const minRealBoxscoreGross = filteredRealBoxscores.length > 0 ? Math.min(...filteredRealBoxscores.map(r => r.gross)) : 0; // $13,500,000 (Aloha Stadium - Bruno Mars)
    (artist.tours || []).forEach(t => {
      t.shows.forEach((s, idx) => {
        if (s.status === 'Completed' || s.revenue > 0) {
          if (s.revenue >= minRealBoxscoreGross) {
            boxscoresList.push({
              id: `${t.id}-show-${idx}`,
              artistName: artist.name,
              tourName: t.name,
              venueName: s.venueName,
              city: s.city,
              gross: s.revenue,
              attendance: s.attendance || s.ticketsSold || 0,
              capacity: s.capacity,
              dateStr: `Year ${artist.currentYear}, Month ${artist.currentMonth + 1}, Day ${s.date?.day || artist.currentDay}`,
              isPlayer: true,
              poster: t.poster || artist.profilePic
            });
          }
        }
      });
    });
    return boxscoresList;
  }, [artist.tours, artist.name, artist.profilePic, artist.currentYear, artist.currentMonth, artist.currentDay, filteredRealBoxscores]);

  // Combine and sort Boxscores
  const boxscoresData = useMemo(() => {
    const combined = [...filteredRealBoxscores, ...npcBoxscores, ...playerBoxscores];
    combined.sort((a, b) => b.gross - a.gross);
    // Limit to Top 20 biggest individual venue boxscores of all time
    return combined.slice(0, 20).map((s, idx) => ({ ...s, rank: idx + 1 }));
  }, [filteredRealBoxscores, playerBoxscores]);

  const top1Tour = toursData[0];
  const top1Boxscore = boxscoresData[0];

  return (
    <div className="h-full w-full bg-black text-white flex justify-center overflow-hidden font-sans select-none animate-in fade-in duration-500">
      <div className="h-full w-full max-w-[430px] mx-auto bg-zinc-950 border-x border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="px-4 py-4 bg-gradient-to-b from-zinc-900 to-zinc-950 shrink-0 border-b border-zinc-800/60 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-full blur-[70px] pointer-events-none" />

          <div className="flex flex-col gap-3 relative z-10">
            <button 
              onClick={onBack} 
              className="text-[10px] font-black uppercase tracking-[0.18em] text-zinc-500 hover:text-amber-400 flex items-center gap-1.5 transition-colors w-fit group"
            >
              <ArrowLeft size={13} className="group-hover:-translate-x-1 transition-transform" /> Back to Dashboard
            </button>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Crown className="text-amber-500 animate-pulse shrink-0" size={20} />
                <h1 className="text-2xl font-black tracking-tighter uppercase italic leading-none text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-white to-amber-200">
                  BILLBOARD BOXSCORE™
                </h1>
              </div>
              <p className="text-zinc-400 text-[10px] font-bold tracking-[0.18em] uppercase font-mono">
                Global Live Music &amp; Touring Charts
              </p>
            </div>

            {/* Sub Tab Switcher */}
            <div className="grid grid-cols-2 bg-black/80 p-1 rounded-xl border border-white/5 shadow">
              <button
                onClick={() => setActiveTab('tours')}
                className={`py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'tours'
                    ? 'bg-gradient-to-r from-amber-500/25 to-amber-600/10 border border-amber-500/30 text-amber-300'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Trophy size={13} /> Concert Tours
              </button>
              <button
                onClick={() => setActiveTab('boxscores')}
                className={`py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'boxscores'
                    ? 'bg-gradient-to-r from-amber-500/25 to-amber-600/10 border border-amber-500/30 text-amber-300'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <MapPin size={13} /> Venue Boxscores
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-gradient-to-b from-black/20 via-zinc-950 to-zinc-950 custom-scroll py-4 px-3.5">
          <div className="space-y-5">
            {/* Spotlight Highlight for #1 */}
            {activeTab === 'tours' && top1Tour && (
              <div className="relative overflow-hidden rounded-2xl border border-amber-500/20 bg-gradient-to-br from-zinc-900/50 via-black to-zinc-950/90 p-4 flex flex-col items-center gap-4 shadow-xl">
                <div className="w-32 h-44 rounded-2xl overflow-hidden shadow-2xl border border-white/10 relative">
                  <img src={top1Tour.poster} className="w-full h-full object-cover" alt={top1Tour.tourName} referrerPolicy="no-referrer" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent flex items-end p-2.5">
                    <span className="bg-gradient-to-r from-amber-400 to-yellow-300 text-black text-[8px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                      ★ #1 CONCERT TOUR
                    </span>
                  </div>
                </div>
                <div className="w-full space-y-3 text-center z-10">
                  <div className="space-y-1">
                    <div className="flex items-center justify-center gap-1.5 text-amber-400">
                      <Trophy size={13} className="animate-bounce" />
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] font-mono text-amber-400/90">Current Boxscore King</span>
                    </div>
                    <h2 className="text-xl font-black tracking-tight uppercase leading-tight text-white">
                      {top1Tour.tourName}
                    </h2>
                    <p className="text-sm font-black text-amber-300 uppercase tracking-widest">
                      {top1Tour.artistName}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-white/[0.03] border border-white/5 p-3 rounded-xl text-center">
                    <div>
                      <span className="text-[8px] font-black text-zinc-500 uppercase block mb-0.5 font-mono">GROSS</span>
                      <span className="text-xs font-black text-amber-400 italic tabular-nums">
                        {formatCurrency(top1Tour.gross)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[8px] font-black text-zinc-500 uppercase block mb-0.5 font-mono">ATTENDANCE</span>
                      <span className="text-xs font-black text-white tabular-nums">
                        {top1Tour.attendance.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[8px] font-black text-zinc-500 uppercase block mb-0.5 font-mono">SHOWS</span>
                      <span className="text-xs font-black text-zinc-300 tabular-nums">
                        {top1Tour.showsCount}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'boxscores' && top1Boxscore && (
              <div className="relative overflow-hidden rounded-2xl border border-amber-500/20 bg-gradient-to-br from-zinc-900/50 via-black to-zinc-950/90 p-4 flex flex-col items-center gap-4 shadow-xl">
                <div className="w-32 h-44 rounded-2xl overflow-hidden shadow-2xl border border-white/10 relative">
                  <img src={top1Boxscore.poster} className="w-full h-full object-cover" alt={top1Boxscore.tourName} referrerPolicy="no-referrer" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent flex items-end p-2.5">
                    <span className="bg-gradient-to-r from-amber-400 to-yellow-300 text-black text-[8px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                      ★ #1 BOXSCORE
                    </span>
                  </div>
                </div>
                <div className="w-full space-y-3 text-center z-10">
                  <div className="space-y-1">
                    <div className="flex items-center justify-center gap-1.5 text-amber-400">
                      <Award size={13} className="animate-bounce" />
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] font-mono text-amber-400/90">Record Venue Report</span>
                    </div>
                    <h2 className="text-xl font-black tracking-tight uppercase leading-tight text-white">
                      {top1Boxscore.venueName}
                    </h2>
                    <p className="text-xs font-black text-amber-300 uppercase tracking-wider">
                      {top1Boxscore.artistName} — {top1Boxscore.tourName}
                    </p>
                    <div className="inline-flex items-center gap-1 text-zinc-400 text-[10px] font-bold font-mono uppercase tracking-wider bg-white/5 border border-white/5 px-2.5 py-1 rounded-full">
                      <MapPin size={10} className="text-amber-500" /> {top1Boxscore.city}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 bg-white/[0.03] border border-white/5 p-3 rounded-xl text-left">
                    <div>
                      <span className="text-[8px] font-black text-zinc-500 uppercase block mb-0.5 font-mono">SHOW GROSS</span>
                      <span className="text-sm font-black text-amber-400 italic tabular-nums">
                        {formatCurrency(top1Boxscore.gross)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[8px] font-black text-zinc-500 uppercase block mb-0.5 font-mono">ATTENDANCE</span>
                      <span className="text-xs font-black text-white tabular-nums block">
                        {top1Boxscore.attendance.toLocaleString()} <span className="text-[10px] text-zinc-500">/ {top1Boxscore.capacity.toLocaleString()}</span>
                      </span>
                      <span className="inline-block mt-0.5 text-[8px] font-black font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                        100.0% CAP
                      </span>
                    </div>
                    <div className="col-span-2 pt-1 border-t border-white/5">
                      <span className="text-[8px] font-black text-zinc-500 uppercase font-mono mr-2">DATE REPORTED:</span>
                      <span className="text-[10px] font-black text-zinc-300 uppercase">{top1Boxscore.dateStr}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Mobile Standings Cards */}
            <div className="bg-zinc-900/35 backdrop-blur-md rounded-2xl border border-white/5 p-3.5 space-y-3 shadow-xl">
              <div className="flex items-center justify-between gap-2 border-b border-white/5 pb-3">
                <h3 className="text-xs font-black uppercase tracking-wider italic text-zinc-200 flex items-center gap-2">
                  <Calendar size={15} className="text-amber-500 shrink-0" /> All-Time Standings
                </h3>
                <p className="text-zinc-500 text-[10px] font-bold font-mono">
                  Top 20
                </p>
              </div>

              {activeTab === 'tours' ? (
                <div className="space-y-2.5">
                  {toursData.map((t) => {
                    const maxGrossVal = 1039268000;
                    const grossRatio = Math.min(100, (t.gross / maxGrossVal) * 100);
                    return (
                      <div 
                        key={t.id} 
                        className={`p-3 rounded-xl border transition-all space-y-2 ${
                          t.isPlayer 
                            ? 'bg-amber-500/[0.06] border-amber-500/50' 
                            : 'bg-black/40 border-white/5'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="shrink-0">
                            {t.rank === 1 ? (
                              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-black font-black text-[11px]">🥇</div>
                            ) : t.rank === 2 ? (
                              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-r from-zinc-300 to-zinc-100 text-black font-black text-[11px]">🥈</div>
                            ) : t.rank === 3 ? (
                              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-r from-amber-700 to-amber-600 text-white font-black text-[11px]">🥉</div>
                            ) : (
                              <div className="w-7 text-center text-zinc-500 font-mono text-xs font-black">#{t.rank}</div>
                            )}
                          </div>

                          <div className="w-10 h-14 rounded-lg overflow-hidden border border-white/10 shrink-0 bg-zinc-900">
                            {t.poster ? (
                              <img src={t.poster} className="w-full h-full object-cover" alt="" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-700 bg-zinc-950">
                                <Music size={14} />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h4 className="font-bold text-white text-xs leading-tight truncate">{t.tourName}</h4>
                              {t.isPlayer && (
                                <span className="bg-amber-500 text-black text-[7px] font-black px-1.5 py-0.5 rounded uppercase font-mono">
                                  Your Tour
                                </span>
                              )}
                              {t.status === 'Active' && (
                                <span className="bg-emerald-500 text-black text-[7px] font-black px-1.5 py-0.5 rounded uppercase font-mono animate-pulse">
                                  Live Now
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate mt-0.5">{t.artistName}</p>
                            <div className="font-black italic text-amber-300 tabular-nums text-sm leading-tight mt-1">
                              {formatCurrency(t.gross)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/5 text-[10px]">
                          <div className="flex items-center gap-1.5 flex-1">
                            <div className="flex-1 bg-zinc-900 h-1.5 rounded-full overflow-hidden border border-white/5">
                              <div 
                                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300"
                                style={{ width: `${grossRatio}%` }}
                              />
                            </div>
                            <span className="text-[9px] font-bold font-mono text-zinc-500">{grossRatio.toFixed(1)}%</span>
                          </div>
                          <span className="text-zinc-300 font-semibold tabular-nums">{t.attendance.toLocaleString()} att.</span>
                          <span className="text-zinc-400 font-mono font-black">{t.showsCount} shows</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {boxscoresData.map((s) => {
                    const fillRate = s.capacity > 0 ? (s.attendance / s.capacity) * 100 : 100;
                    return (
                      <div 
                        key={s.id} 
                        className={`p-3 rounded-xl border transition-all space-y-2 ${
                          s.isPlayer 
                            ? 'bg-amber-500/[0.06] border-amber-500/50' 
                            : 'bg-black/40 border-white/5'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="shrink-0">
                            {s.rank === 1 ? (
                              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-black font-black text-[11px]">🥇</div>
                            ) : s.rank === 2 ? (
                              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-r from-zinc-300 to-zinc-100 text-black font-black text-[11px]">🥈</div>
                            ) : s.rank === 3 ? (
                              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-r from-amber-700 to-amber-600 text-white font-black text-[11px]">🥉</div>
                            ) : (
                              <div className="w-7 text-center text-zinc-500 font-mono text-xs font-black">#{s.rank}</div>
                            )}
                          </div>

                          <div className="w-9 h-12 rounded-lg overflow-hidden border border-white/10 shrink-0 bg-zinc-900">
                            {s.poster ? (
                              <img src={s.poster} className="w-full h-full object-cover" alt="" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-700 bg-zinc-950">
                                <Music size={12} />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h4 className="font-bold text-white text-xs leading-tight truncate">{s.venueName}</h4>
                              {s.isPlayer && (
                                <span className="bg-amber-500 text-black text-[7px] font-black px-1.5 py-0.5 rounded uppercase font-mono">
                                  Your Show
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-zinc-400 font-mono flex items-center gap-1 truncate mt-0.5">
                              <MapPin size={10} className="text-amber-500 shrink-0" /> {s.city}
                            </p>
                            <p className="text-[10px] text-zinc-500 font-bold uppercase truncate">{s.artistName} — {s.tourName}</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/5 text-[10px]">
                          <span className="font-black italic text-amber-300 tabular-nums text-xs">{formatCurrency(s.gross)}</span>
                          <div className="flex items-center gap-1.5">
                            <div className="w-12 bg-zinc-900 h-1.5 rounded-full overflow-hidden border border-white/5">
                              <div 
                                className={`h-full rounded-full ${fillRate >= 100 ? 'bg-emerald-400' : 'bg-zinc-500'}`}
                                style={{ width: `${Math.min(100, fillRate)}%` }}
                              />
                            </div>
                            <span className={`text-[9px] font-black font-mono ${fillRate >= 100 ? 'text-emerald-400' : 'text-zinc-500'}`}>
                              {fillRate.toFixed(1)}%
                            </span>
                          </div>
                          <span className="text-zinc-500 font-mono text-[9px] truncate max-w-[95px]">{s.dateStr}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
