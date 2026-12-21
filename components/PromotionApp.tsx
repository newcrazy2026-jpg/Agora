import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ArtistProfile, Song, Genre, PlaylistPlacement, YouTubeVideo, ReleaseType, Tweet, ActiveBoost, YouTubeReactionCommission, MediaAppearanceRecord } from '../types';
import { Icons, MONTHS, POP_BASE_AVATAR, CHART_DATA_AVATAR } from '../constants';
import { toRealCalendarDays } from '../src/utils/dateUtils';

interface PromotionAppProps {
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  onBack: () => void;
}

interface Gig {
  id: string;
  name: string;
  location: string;
  type: 'Underground' | 'Club' | 'Festival' | 'Corporate' | 'Private';
  capacity: number;
  pay: number;
  chance: number;
  image: string;
  requirement: number; // Followers needed
  genrePreference: Genre[];
  perks: string[];
}

interface ListeningVenue {
  id: string;
  name: string;
  city: string;
  capacity: number;
  cost: number;
  requirement: number;
  image: string;
}

interface SpotifyPlaylist {
  id: string;
  name: string;
  cover: string;
  cost: number;
  followers: number;
  description: string;
  requirementType: 'NewRelease' | 'None';
  successChance: number;
}

interface TalkShow {
  id: string;
  name: string;
  logo: string;
  host: string;
  requirement: number;
  prestige: number;
  baseViews: number;
  country: string;
  flag: string;
  onlyPerformance?: boolean;
}

const LISTENING_VENUES: ListeningVenue[] = [
  { id: 'msg', name: 'Madison Square Garden', city: 'New York, NY', capacity: 20000, cost: 75000, requirement: 1000000, image: 'https://images.unsplash.com/photo-1543326727-cf6c39e8f84c?auto=format&fit=crop&q=80&w=1200' },
  { id: 'o2', name: 'The O2 Arena', city: 'London, UK', capacity: 20000, cost: 65000, requirement: 800000, image: 'https://images.unsplash.com/photo-1514525253361-b83f859b73c0?auto=format&fit=crop&q=80&w=1200' },
  { id: 'forum', name: 'Kia Forum', city: 'Los Angeles, CA', capacity: 17500, cost: 50000, requirement: 500000, image: 'https://images.unsplash.com/photo-1459749411177-042180ce673c?auto=format&fit=crop&q=80&w=1200' },
  { id: 'stadium', name: 'SoFi Stadium', city: 'Inglewood, CA', capacity: 70000, cost: 250000, requirement: 5000000, image: 'https://images.unsplash.com/photo-1522158634433-48a0f4a42bc5?auto=format&fit=crop&q=80&w=1200' },
  { id: 'dome', name: 'Tokyo Dome', city: 'Tokyo, JP', capacity: 55000, cost: 180000, requirement: 3000000, image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&q=80&w=1200' },
  { id: 'warehouse', name: 'The Warehouse Project', city: 'Manchester, UK', capacity: 10000, cost: 25000, requirement: 150000, image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80&w=1200' }
];

const TALK_SHOWS: TalkShow[] = [
  {
    id: 'capital_buzz',
    name: 'Capital Buzz',
    logo: 'https://yt3.googleusercontent.com/LpDXDPP4kYOcbley5h5qxPsAduKSQOm_EtheJMMyUVvdgw1gLl7QG_aSCKdPo_c0HMfwg8eP=s160-c-k-c0x00ffffff-no-rj',
    host: 'Capital Buzz',
    requirement: 50000,
    prestige: 78,
    baseViews: 1200000,
    country: 'United Kingdom',
    flag: '🇬🇧'
  },
  {
    id: 'hits_radio',
    name: 'Hits Radio',
    logo: 'https://yt3.googleusercontent.com/98nHOIpPNK_P8wQU3vGI9swOr_DveWACzAv7kpLJnwKSwjvkht0x5HiJv4mMUcxFE-Sm2gJLddM=s160-c-k-c0x00ffffff-no-rj',
    host: 'Hits Radio UK',
    requirement: 85000,
    prestige: 82,
    baseViews: 1600000,
    country: 'United Kingdom',
    flag: '🇬🇧'
  },
  {
    id: 'music_box',
    name: 'Music Box',
    logo: 'https://i.pinimg.com/originals/16/7a/24/167a248c412e81181d921e2be486d392.png',
    host: 'Music Box Sessions',
    requirement: 8000,
    prestige: 60,
    baseViews: 150000,
    country: 'United Kingdom',
    flag: '🇬🇧',
    onlyPerformance: true
  },
  {
    id: 'snl',
    name: 'Saturday Night Live',
    logo: 'https://static1.colliderimages.com/wordpress/wp-content/uploads/2022/11/snl-saturday-night-live-title-card-season-48.jpg',
    host: 'The Cast',
    requirement: 2500000,
    prestige: 98,
    baseViews: 8000000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: '5oclock_show',
    name: "The 5 O'Clock Show",
    logo: 'https://www.avantgardenshop.com/wp-content/uploads/2013/01/5oclock.jpg',
    host: 'Channel 4 UK',
    requirement: 200000,
    prestige: 86,
    baseViews: 2200000,
    country: 'United Kingdom',
    flag: '🇬🇧'
  },
  {
    id: 'call_her_daddy',
    name: 'Call Her Daddy',
    logo: 'https://media.shortform.com/covers/podcasts/call-her-daddy-cover.webp',
    host: 'Alex Cooper',
    requirement: 1500000,
    prestige: 92,
    baseViews: 4500000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'fallon',
    name: 'The Tonight Show Starring Jimmy Fallon',
    logo: 'https://imageproxy.swm.digital/image?u=https%3A%2F%2Fproduction-mediacms-utility-hsyp63r9v13b.s3-ap-southeast-2.amazonaws.com%2Fmedia%2F70105%2Ftonight-show_16_9_show_moviecard.jpg&format=jpeg&w=1200&q=80',
    host: 'Jimmy Fallon',
    requirement: 1000000,
    prestige: 95,
    baseViews: 2500000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'zane',
    name: 'The Zane Lowe Show',
    logo: 'https://is1-ssl.mzstatic.com/image/thumb/PodcastSource211/v4/e3/ca/90/e3ca90ad-5d0e-81a0-5c9d-1b7e4bdf7d81/21d9de24-68fe-47e0-9d52-d696b9341b9c.png/1200x1200bf-60.jpg',
    host: 'Zane Lowe',
    requirement: 750000,
    prestige: 90,
    baseViews: 1500000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'colors_studio',
    name: 'COLORS',
    logo: 'https://th.bing.com/th/id/OIP.tCQk3IaIfDGZyFqsu71vagHaD4?o=7rm=3&rs=1&pid=ImgDetMain&o=7&rm=3',
    host: 'COLORSxSTUDIOS',
    requirement: 250000,
    prestige: 85,
    baseViews: 3000000,
    country: 'Germany',
    flag: '🇩🇪',
    onlyPerformance: true
  },
  {
    id: 'vevo_live',
    name: 'Vevo USA',
    logo: 'https://tse4.mm.bing.net/th/id/OIP.rK6paSBlhwS6hPe402zPWgHaEQ?rs=1&pid=ImgDetMain&o=7&rm=3',
    host: 'Vevo USA',
    requirement: 400000,
    prestige: 88,
    baseViews: 4000000,
    country: 'United States',
    flag: '🇺🇸',
    onlyPerformance: true
  },
  {
    id: 'vevo_uk',
    name: 'Vevo UK',
    logo: 'https://tse3.mm.bing.net/th/id/OIP.QYRGcbqptxVH6gsC51d4XwHaD4?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    host: 'Vevo UK',
    requirement: 400000,
    prestige: 88,
    baseViews: 4000000,
    country: 'United Kingdom',
    flag: '🇬🇧',
    onlyPerformance: true
  },
  {
    id: 'ellen',
    name: 'The Ellen DeGeneres Show',
    logo: 'https://wallpapers.com/images/hd/the-ellen-show-poster-e12mqfukjxx8ggug.jpg',
    host: 'Ellen DeGeneres',
    requirement: 500000,
    prestige: 85,
    baseViews: 1800000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'chicken_shop',
    name: 'Chicken Shop Date',
    logo: 'https://static1.cbrimages.com/wordpress/wp-content/uploads/2025/02/chicken-shop-date.jpg',
    host: 'Amelia Dimoldenberg',
    requirement: 350000,
    prestige: 88,
    baseViews: 2800000,
    country: 'United Kingdom',
    flag: '🇬🇧'
  },
  {
    id: 'kimmel',
    name: 'Jimmy Kimmel Live!',
    logo: 'https://vignette.wikia.nocookie.net/abc/images/1/18/Jimmy_Kimmel_Live%21_.jpeg/revision/latest?cb=20190430191900',
    host: 'Jimmy Kimmel',
    requirement: 250000,
    prestige: 80,
    baseViews: 1200000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'gma',
    name: 'Good Morning America TV',
    logo: 'https://logodix.com/logo/851154.png',
    host: 'GMA Anchors',
    requirement: 200000,
    prestige: 72,
    baseViews: 4000000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'genius',
    name: 'Genius Verified',
    logo: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 500 500' width='500' height='500'><rect width='500' height='500' fill='%23ffff64'/><circle cx='250' cy='250' r='180' fill='%23111111'/><text x='250' y='275' font-family='sans-serif' font-weight='900' font-size='130' fill='%23ffff64' text-anchor='middle'>G</text><rect x='130' y='350' width='240' height='45' rx='10' fill='%23ffff64'/><text x='250' y='382' font-family='sans-serif' font-weight='900' font-size='24' fill='%23111111' text-anchor='middle' letter-spacing='3'>VERIFIED</text></svg>",
    host: 'Genius Staff',
    requirement: 150000,
    prestige: 70,
    baseViews: 2000000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'corden',
    name: 'The Late Late Show with James Corden',
    logo: 'https://www.justwatch.com/images/backdrop/121151340/s1440/the-late-late-show-with-james-corden',
    host: 'James Corden',
    requirement: 100000,
    prestige: 75,
    baseViews: 900000,
    country: 'United States / UK',
    flag: '🇬🇧'
  },
  {
    id: 'world_cafe',
    name: 'World Cafe',
    logo: 'https://fastly.4sqi.net/img/general/600x600/316319_CYNacCxkaYksRwjRYMkVsRfjVFUHL5MjQw2YuIRX_Z4.jpg',
    host: 'Raina Douris',
    requirement: 15000,
    prestige: 60,
    baseViews: 150000,
    country: 'United States',
    flag: '🇺🇸',
    onlyPerformance: true
  },
  {
    id: 'dick_cavett',
    name: 'The Dick Cavett Show',
    logo: 'https://1.bp.blogspot.com/-eVU7dP3uaUo/TVs5ygNuLyI/AAAAAAAAE_I/i7J4ufeOIWc/s1600/3661986406_9a8a266557_z.jpg',
    host: 'Dick Cavett',
    requirement: 250000,
    prestige: 85,
    baseViews: 2500000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'johnny_carson',
    name: 'The Tonight Show Starring Johnny Carson',
    logo: 'https://alchetron.com/cdn/the-tonight-show-starring-johnny-carson-92857e00-9a70-48f0-9d02-1b9e36094be-resize-750.jpeg',
    host: 'Johnny Carson',
    requirement: 1500000,
    prestige: 97,
    baseViews: 6000000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'merv_griffin',
    name: 'The Merv Griffin Show',
    logo: 'https://i.ytimg.com/sh/0n2IYKoL-ow/showposter.jpg?v=555c95e0',
    host: 'Merv Griffin',
    requirement: 300000,
    prestige: 82,
    baseViews: 1500000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'mike_douglas',
    name: 'The Mike Douglas Show',
    logo: 'https://media.themoviedb.org/t/p/w500/qNk97cbF3dZyhkfIcJhjFDD64sM.jpg',
    host: 'Mike Douglas',
    requirement: 250000,
    prestige: 80,
    baseViews: 1200000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'joey_bishop',
    name: 'The Joey Bishop Show',
    logo: 'https://media.themoviedb.org/t/p/w780/yOpcngeM3ZnRhwRYFBKSVGKMBql.jpg',
    host: 'Joey Bishop',
    requirement: 150000,
    prestige: 78,
    baseViews: 1000000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'woody_woodbury',
    name: 'The Woody Woodbury Show',
    logo: 'https://tse1.mm.bing.net/th/id/OIP.Vj3ZYXqSfwCYb4zwn-pDuAHaDF?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    host: 'Woody Woodbury',
    requirement: 50000,
    prestige: 70,
    baseViews: 600000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'steve_allen',
    name: 'The Steve Allen Show',
    logo: 'https://media.themoviedb.org/t/p/w500/6Adg8Zw4RkuWVvqMEH3CK5EhCDl.jpg',
    host: 'Steve Allen',
    requirement: 100000,
    prestige: 75,
    baseViews: 800000,
    country: 'United States',
    flag: '🇺🇸'
  },
  {
    id: 'music_bank',
    name: 'Music Bank',
    logo: 'https://static.wixstatic.com/media/c74e1f_12bc91b1337b4e09977c2f2514a815e5~mv2.png/v1/fit/w_2500,h_1330,al_c/c74e1f_12bc91b1337b4e09977c2f2514a815e5~mv2.png',
    host: 'KBS Music Bank',
    requirement: 80000,
    prestige: 88,
    baseViews: 2500000,
    country: 'South Korea',
    flag: '🇰🇷',
    onlyPerformance: true
  },
  {
    id: 'music_core',
    name: 'Show! Music Core',
    logo: 'https://0.soompi.io/wp-content/uploads/2021/04/02232556/music-core.jpg',
    host: 'MBC Music Core',
    requirement: 90000,
    prestige: 87,
    baseViews: 2200000,
    country: 'South Korea',
    flag: '🇰🇷',
    onlyPerformance: true
  },
  {
    id: 'studio_choom',
    name: 'Studio CHOOM',
    logo: 'https://tse1.mm.bing.net/th/id/OIP.v0qZ02EmLkrWMeC3heQekgAAAA?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    host: 'Mnet Studio CHOOM',
    requirement: 150000,
    prestige: 92,
    baseViews: 4500000,
    country: 'South Korea',
    flag: '🇰🇷',
    onlyPerformance: true
  },
  {
    id: 'after_school_club',
    name: 'After School Club',
    logo: 'https://i.pinimg.com/474x/9e/22/67/9e22672cdae7684a6bccefb245ca0666.jpg',
    host: 'Arirang TV ASC',
    requirement: 35000,
    prestige: 75,
    baseViews: 850000,
    country: 'South Korea',
    flag: '🇰🇷'
  },
  {
    id: 'mnet',
    name: 'Mnet M Countdown',
    logo: 'https://yt3.googleusercontent.com/xPBuFrafbL_6Opr8UVDVKinGSQRqv1432LMo-7tRojZpdOd7N3hLeCegoQPX45iKEvQnnIrx=s160-c-k-c0x00ffffff-no-rj',
    host: 'Mnet Media',
    requirement: 200000,
    prestige: 94,
    baseViews: 5000000,
    country: 'South Korea',
    flag: '🇰🇷',
    onlyPerformance: true
  },
  {
    id: 'm2',
    name: 'M2 Relay Dance',
    logo: 'https://yt3.googleusercontent.com/-CMwNSrdUuj-abbE1fB1ml62omQHViexCOp4IrDmans8QgqKC153dCgPk9wtBLJfXEP1gNGa=s160-c-k-c0x00ffffff-no-rj',
    host: 'Mnet M2',
    requirement: 120000,
    prestige: 89,
    baseViews: 3200000,
    country: 'South Korea',
    flag: '🇰🇷',
    onlyPerformance: true
  }
];

const SPOTIFY_PLAYLISTS: SpotifyPlaylist[] = [
  { id: 'tth', name: "Today's Top Hits", cover: 'https://i.pinimg.com/1200x/35/a8/30/35a8306d9a1c91fb3efbc0db934708c4.jpg', cost: 500000, followers: 35000000, description: 'The biggest playlist in the world. Getting on here guarantees superstar numbers.', requirementType: 'None', successChance: 0.04 },
  { id: 'rc', name: 'RapCaviar', cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67706c0000da84c7022122eb897a7f47e1738d', cost: 370000, followers: 15500000, description: "The definitive destination for hip-hop's biggest stars and most influential tracks.", requirementType: 'None', successChance: 0.05 },
  { id: 'hhusa', name: 'Hot Hits USA', cover: 'https://i.scdn.co/image/ab67706f000000020dc95380f6115ae36609a414', cost: 220000, followers: 22500000, description: 'The definitive sound of the American charts. Massive mainstream reach.', requirementType: 'None', successChance: 0.06 },
  { id: 'hhuk', name: 'Hot Hits UK', cover: 'https://i.scdn.co/image/ab67706f00000002912fc9f115f0a53d5120422b', cost: 190000, followers: 15000000, description: 'The definitive tracks in the United Kingdom. High-impact regional reach.', requirementType: 'None', successChance: 0.08 },
  { id: 'justhits', name: "Just Hits", cover: 'https://tse4.mm.bing.net/th/id/OIP.NDB9FayBm7NeNikvMzs-5wHaHa?rs=1&pid=ImgDetMain&o=7&rm=3', cost: 170000, followers: 18000000, description: 'A powerhouse for certified bangers. Massive mainstream rotation.', requirementType: 'None', successChance: 0.08 },
  { id: 'hhca', name: 'Hot Hits Canada', cover: 'https://i.scdn.co/image/ab67706f000000024d7063352c73b9cfa03dd88a', cost: 104000, followers: 9800000, description: 'The definitive Canadian chart-toppers. Essential for North American reach.', requirementType: 'None', successChance: 0.10 },
  { id: 'hhau', name: 'Hot Hits Australia', cover: 'https://i.scdn.co/image/ab67706f00000002f617749547ccdf8a1323cde1', cost: 90000, followers: 8500000, description: 'The biggest hits in Australia and New Zealand. High regional impact.', requirementType: 'None', successChance: 0.12 },
  { id: 'hhin', name: 'Hot Hits India', cover: 'https://i.scdn.co/image/ab67706f0000000222064a7074a96a2dec9aee54', cost: 76000, followers: 8200000, description: 'The hottest tracks in India. Essential for dominating the South Asian market.', requirementType: 'None', successChance: 0.14 },
  { id: 'nmf', name: 'New Music Friday', cover: 'https://mixxed.com/blog/wp-content/uploads/2022/03/aeba782bd844898f5493ce13d87a1fe8.jpg', cost: 110000, followers: 16500000, description: 'The weekly global destination for the best new tracks. Essential for new releases.', requirementType: 'NewRelease', successChance: 0.09 },
  { id: 'hgs', name: 'HOT GIRL SUMMER', cover: 'https://blog.prettylittlething.com/wp-content/uploads/2019/08/PLAYLIST.jpg', cost: 100000, followers: 16500000, description: 'The official soundtrack to summer. Unapologetic bangers, confidence anthems, and vibrant energy.', requirementType: 'None', successChance: 0.10 },
  { id: 'pr', name: 'Pop Rising', cover: 'https://i.scdn.co/image/ab67706f000000025cfb28ba7f905e10cc542637', cost: 90000, followers: 16800000, description: 'The essential feed for pop stars on the ascent. High engagement.', requirementType: 'None', successChance: 0.10 },
  { id: 'boti', name: 'Big on the internet', cover: 'https://i.scdn.co/image/ab67706f000000021c9bfca9b2fd2f546a30f751', cost: 50000, followers: 14400000, description: 'The tracks that are dominating social media and going viral globally.', requirementType: 'None', successChance: 0.14 },
  { id: 'hotgirlshit', name: 'Hot girl shit', cover: 'https://i.scdn.co/image/ab67706f0000000281b1d325bb3d2f861a00f1f9', cost: 70000, followers: 13800000, description: 'Pure baddie attitude, high energy, and the hottest certified bops dominating the culture.', requirementType: 'None', successChance: 0.12 },
  { id: '2am', name: '2 AM Hits', cover: 'https://i.scdn.co/image/ab67706f00000002b20e0d4c1ab7983672009fa1', cost: 44000, followers: 9500000, description: 'The soundtrack for the late-night hours. Perfect for atmospheric bops.', requirementType: 'None', successChance: 0.16 },
  { id: 'tifr', name: 'THIS IS FEMININE RAGE', cover: 'https://i.pinimg.com/736x/10/36/53/10365369607b850f5b2f75a118a25660.jpg', cost: 5000, followers: 9500000, description: 'Powerful, emotive, and raw. A massive destination for high-impact anthems.', requirementType: 'None', successChance: 0.25 },
  { id: 'chill', name: 'Chill Hits', cover: 'https://tse3.mm.bing.net/th/id/OIP.RK5HHQiwQuNmwGH4qbFJ6AAAAA?rs=1&pid=ImgDetMain&o=7&rm=3', cost: 36000, followers: 7400000, description: 'Relaxed bops and laid-back grooves for every mood.', requirementType: 'None', successChance: 0.20 },
  { id: 'rnd', name: 'Rockstars Never die', cover: 'https://i.pinimg.com/736x/8a/b5/b8/8ab5b86c93c5a465b7f3e19e83c59d7d.jpg', cost: 24000, followers: 7300000, description: 'The loudest, most influential rock anthems of the modern era.', requirementType: 'None', successChance: 0.15 },
  { id: 'sgc', name: 'sad girlz club', cover: 'https://i.pinimg.com/736x/46/e5/d0/46e5d060999547f1d0feb2b4e579cbba.jpg', cost: 20000, followers: 6800000, description: 'The ultimate destination for moody, melancholic bops with a huge devoted fan base.', requirementType: 'None', successChance: 0.20 },
  { id: 'hheg', name: 'Hot Hits Egypt', cover: 'https://i.scdn.co/image/ab67706f00000003b0102a790a3e2cf7d84cf8f5', cost: 24000, followers: 4200000, description: 'The hottest tracks across Egypt and the MENA region.', requirementType: 'None', successChance: 0.20 },
  { id: 'hhsg', name: 'Hot Hits Singapore', cover: 'https://i.scdn.co/image/ab67706f00000002f135551e46c683b3caf91f7c', cost: 17000, followers: 2800000, description: 'Dominating the charts in Singapore and Southeast Asia.', requirementType: 'None', successChance: 0.25 },
  { id: 'juicy', name: "Juicy", cover: 'https://i.pinimg.com/736x/e9/77/53/e977538a3f0ace8f8bfe56aea4ccdbf5.jpg', cost: 4800, followers: 1800000, description: 'The sweetest, freshest pop hits to brighten your rotation.', requirementType: 'None', successChance: 0.30 },
  { id: 'biteme', name: 'BITE ME', cover: 'https://i.pinimg.com/736x/66/b1/ce/66b1ced7efdaf8818eb9c329ad712f07.jpg', cost: 3600, followers: 1400000, description: 'Edgy, loud, and unapologetic. Alternative pop with teeth.', requirementType: 'None', successChance: 0.35 },
  { id: 'ldg', name: 'living dead girl', cover: 'https://i.pinimg.com/736x/94/8b/3d/948b3d4617ac41859f4aa0bbaa83070d.jpg', cost: 3000, followers: 1200000, description: 'Moodier sounds for the ghouls and the girls. Dark, melodic, and haunting.', requirementType: 'None', successChance: 0.38 },
  { id: 'babydoll', name: 'Babydoll', cover: 'https://i.pinimg.com/736x/b7/85/0d/b7850d5ae6db4b7e82713297f701e5d9.jpg', cost: 5200, followers: 2100000, description: 'A curated collection of dreamy, soft-pop bops for the coquette soul.', requirementType: 'None', successChance: 0.28 },
  { id: 'ghostgirl', name: 'ghost girl', cover: 'https://i.pinimg.com/736x/d5/0b/c3/d50bc3d33d224a5e2945cf77abf56406.jpg', cost: 2200, followers: 900000, description: 'Ethereal vibrations and indie-pop gems. Fade into the music.', requirementType: 'None', successChance: 0.42 },
  { id: 'mimod', name: 'Music is my only drug', cover: 'https://i.pinimg.com/736x/98/48/b1/9848b1b371a3b54a9debc9558bae0952.jpg', cost: 36000, followers: 5200000, description: 'When words fail, music speaks. For those who live and breathe rhythm.', requirementType: 'None', successChance: 0.15 },
  { id: 'iamp', name: 'I AM MY PRIORITY', cover: 'https://i.pinimg.com/736x/62/79/91/627991b6b94c76337b88765c3c703eb6.jpg', cost: 33000, followers: 4800000, description: 'Empowerment, confidence, and self-love. The ultimate main character soundtrack.', requirementType: 'None', successChance: 0.16 },
  { id: 'bgw', name: 'Baddies gone wild', cover: 'https://i.pinimg.com/736x/9d/9f/d7/9d9fd7f4c8a0d7d8fd40c88abf4437ba.jpg', cost: 31000, followers: 4100000, description: 'High energy, high attitude. For the tracks that rule the night.', requirementType: 'None', successChance: 0.17 },
  { id: 'inntw', name: 'If not now then what?', cover: 'https://i.pinimg.com/736x/da/f4/49/daf44963c228b860b13d06f2c2c5dcca.jpg', cost: 27000, followers: 3600000, description: 'Deep thoughts and driving rhythms. For the artists taking the leap.', requirementType: 'None', successChance: 0.19 },
  { id: 'imthatgirl', name: "I'm that girl", cover: 'https://i.pinimg.com/736x/3f/db/ec/3fdbec7fe0d1fba032ecdc7d34e8adda.jpg', cost: 24000, followers: 3500000, description: 'Bold, charismatic, and leading the wave. For the girls who set the trend.', requirementType: 'None', successChance: 0.18 },
  { id: 'shesback', name: "She's Back", cover: 'https://i.pinimg.com/736x/c0/e9/09/c0e909548bd94ad39185ea11df31d810.jpg', cost: 15000, followers: 2100000, description: 'The highly anticipated return. For the tracks that reclaim the crown.', requirementType: 'None', successChance: 0.22 },
  { id: 'fwtt', name: "fuck what they think", cover: 'https://i.pinimg.com/736x/c3/d0/b0/c3d0b0c738341fc46dd3a5a4f9ba0151.jpg', cost: 12000, followers: 1800000, description: 'Unapologetic, raw, and fiercely independent vibrations.', requirementType: 'None', successChance: 0.25 },
  { id: 'ps', name: 'PORNSTAR', cover: 'https://i.pinimg.com/1200x/da/90/5f/da905fad1ef6f0f9bf1a2ef1aa507b9a.jpg', cost: 4400, followers: 1500000, description: 'Electric, bold, and high-impact tracks that command attention.', requirementType: 'None', successChance: 0.30 },
  { id: 'byw', name: 'Boo You Whore', cover: 'https://i.pinimg.com/1200x/b3/5a/b9/b35ab9941fee894c53c8f47175ddbeaf.jpg', cost: 3200, followers: 1100000, description: 'Mean girl energy only. For the tracks that vibe without asking for permission.', requirementType: 'None', successChance: 0.35 },
  { id: 'fba', name: 'fuck boy alter', cover: 'https://i.pinimg.com/1200x/c4/02/3a/c4023ab4ba922dafabd7afacb3040ca6.jpg', cost: 2600, followers: 950000, description: 'Moody, toxic, and dangerously catchy. For the late night rotation.', requirementType: 'None', successChance: 0.38 },
  { id: 'ht', name: 'Hot Trash', cover: 'https://i.pinimg.com/736x/e6/f9/c1/e6f9c16d05cff712c3d856569b952a1d.jpg', cost: 2200, followers: 800000, description: 'Guilty pleasures and absolute bangers. No skips, just vibes.', requirementType: 'None', successChance: 0.40 },
  { id: 'rhgs', name: 'real hot girl shit', cover: 'https://i.pinimg.com/736x/28/20/8e/28208e1f0a933b43830ae63258a28f21.jpg', cost: 3000, followers: 1200000, description: 'Baddie energy only. For the tracks that run the summer.', requirementType: 'None', successChance: 0.35 },
  { id: 'hsd', name: 'hot shot divas', cover: 'https://i.pinimg.com/736x/70/1f/50/701f50f171b27a9457f862e8c93c2f0f.jpg', cost: 3600, followers: 1500000, description: 'High glam, high impact. Only for the most iconic sounds.', requirementType: 'None', successChance: 0.30 },
  { id: 'ootw', name: 'out of this world', cover: 'https://i.pinimg.com/1200x/30/c1/6d/30c16dc7f5f49e29d0d51de7c630b7dd.jpg', cost: 4400, followers: 2100000, description: 'Ethereal, experimental, and futuristic vibrations.', requirementType: 'None', successChance: 0.25 },
  { id: 'ssh', name: 'sad slut hours', cover: 'https://i.pinimg.com/736x/ec/21/2e/ec212eb8904b2ea620db7a40620f5bd8.jpg', cost: 2800, followers: 1100000, description: 'Late night vibes for the ones who feel everything at once.', requirementType: 'None', successChance: 0.38 },
  { id: 'tie', name: 'This is Exercise', cover: 'https://i.pinimg.com/1200x/aa/10/9d/aa109d66e0e62800f63f4fc72279019e.jpg', cost: 2200, followers: 1100000, description: 'High energy tracks to power through the toughest workouts.', requirementType: 'None', successChance: 0.38 },
  { id: 'wigta', name: 'this is When I get the aux', cover: 'https://i.pinimg.com/736x/71/32/0c/71320c192583d4f96c7c98f255c18500.jpg', cost: 2600, followers: 1400000, description: 'The essential collection of certified aux-cord bangers.', requirementType: 'None', successChance: 0.34 },
  { id: 'tmf', name: 'this is mixed feeling', cover: 'https://i.pinimg.com/736x/a7/8c/ad/a78cad8bed6e8948a2a3bc839d42624d.jpg', cost: 1900, followers: 850000, description: "For the moments when you're not quite sure how to feel. Vibey and versatile.", requirementType: 'None', successChance: 0.42 },
  { id: 'tiw', name: 'this is work', cover: 'https://i.pinimg.com/736x/71/a0/d9/71a0d97622b6a3b843bc53c44e24e765.jpg', cost: 1400, followers: 600000, description: 'Focused beats and productive flows for the daily grind.', requirementType: 'None', successChance: 0.50 },
  { id: 'ltbtic', name: "lol this bitch thinks i care", cover: 'https://i.pinimg.com/736x/89/e9/62/89e962085b06b43efa6a9b3b126f7753.jpg', cost: 3200, followers: 1350000, description: 'Unbothered energy only. For the tracks that vibe without trying.', requirementType: 'None', successChance: 0.32 },
  { id: 'detui', name: "Don't ever think ur important", cover: 'https://i.pinimg.com/736x/11/a7/50/11a7509f4987b63df9cdc7f87e1fff7f.jpg', cost: 4200, followers: 1950000, description: 'Cold, elite, and exclusive. Only the coldest bangers make the cut.', requirementType: 'None', successChance: 0.29 },
  { id: 'cunt', name: 'CUNT', cover: 'https://i.pinimg.com/736x/bc/ad/af/bcadaf29979f3a60bfc102884904fa97.jpg', cost: 4400, followers: 1800000, description: 'Bold, unapologetic, and fiercely charismatic. For tracks that command the room.', requirementType: 'None', successChance: 0.28 },
  { id: 'iddiad', name: "i don't do drugs i am drugs", cover: 'https://i.pinimg.com/736x/b0/77/4d/b0774de600f45eeecb8f8925015187eb.jpg', cost: 3600, followers: 1500000, description: 'Trippy, experimental, and addictive. For the tracks that break the mold.', requirementType: 'None', successChance: 0.30 },
  { id: 'ino', name: "I'm not ok", cover: 'https://i.pinimg.com/736x/c1/9a/79/c19a791c3f5ddd299e8ca3e343c71ede.jpg', cost: 3000, followers: 1400000, description: 'Melancholic tracks for those dealing with deep emotions. High listener retention.', requirementType: 'None', successChance: 0.35 },
  { id: 'ish', name: "I'm so high", cover: 'https://i.pinimg.com/736x/7c/bd/c3/7cbdc336e378a06abd1cd4ea2fac8851.jpg', cost: 2400, followers: 1250000, description: 'Ethereal, hazy, and atmospheric. Perfect for the chillest of moods.', requirementType: 'None', successChance: 0.40 },
  { id: 'wush', name: 'woke up sexy as hell again', cover: 'https://i.pinimg.com/736x/60/63/5b/60635b0d2866a98b6cb82f2986ede93e.jpg', cost: 2200, followers: 950000, description: 'Confidence in a bottle. For the tracks that make you feel like the main character.', requirementType: 'None', successChance: 0.35 },
  { id: 'ticl', name: 'This is crying out loud', cover: 'https://i.pinimg.com/1200x/1d/e0/79/1de079113b2f72337631a1b36077cc69.jpg', cost: 3600, followers: 1900000, description: 'For the songs that wear their heart on their sleeve. Great for R&B and Ballads.', requirementType: 'None', successChance: 0.30 },
  { id: 'gno', name: 'Girls Night out', cover: 'https://i.pinimg.com/736x/6d/9a/fa/6d9afaab7f0f449d77ac9d1d3d20f22c.jpg', cost: 1800, followers: 850000, description: 'The ultimate soundtrack for the weekend. High energy pop and dance floor fillers.', requirementType: 'None', successChance: 0.45 },
  { id: 'tit', name: 'this is therapy', cover: 'https://i.pinimg.com/736x/56/20/24/5620241395d654b55f4e40925a30f8c9.jpg', cost: 2400, followers: 1100000, description: 'Chill, introspective, and healing vibes. Consistent long-term listener growth.', requirementType: 'None', successChance: 0.35 },
  { id: 'nas', name: 'National anthem for sluts', cover: 'https://i.pinimg.com/1200x/c7/8a/5d/c78a5daa6cc897c72097f892087a86a.jpg', cost: 2400, followers: 1200000, description: 'Bold, high-energy tracks that demand attention. Perfect for party anthems and viral hits.', requirementType: 'None', successChance: 0.35 },
  { id: 'esp', name: 'eat sleep party', cover: 'https://i.pinimg.com/1200x/35/ed/63/35ed632a870e7e28af1200cae0a12801.jpg', cost: 2000, followers: 900000, description: 'The ultimate party rotation. Non-stop energy for the late night crowd.', requirementType: 'None', successChance: 0.42 },
  { id: 'fobab', name: 'focused on being a baddie rn', cover: 'https://i.pinimg.com/1200x/c2/55/e3/c255e3946f7723c9dbfc83799763ff8f.jpg', cost: 2600, followers: 1100000, description: 'Main character energy only. High confidence, high impact tracks.', requirementType: 'None', successChance: 0.38 },
  { id: 'idgaf', name: "idgaf", cover: 'https://i.pinimg.com/736x/13/ef/eb/13efeb5c4c1d0db6317d6a1d16e8903.jpg', cost: 2800, followers: 1300000, description: 'Bold, unapologetic anthems for the carefree soul.', requirementType: 'None', successChance: 0.34 },
  { id: 'hmwmyp', name: "hating me won't make you pretty", cover: 'https://i.pinimg.com/736x/08/3a/2e/083a2e606418aa2b13e2d83bd71b71fd.jpg', cost: 3200, followers: 1600000, description: 'Viral-ready hits with attitude. For the tracks that break the internet.', requirementType: 'None', successChance: 0.30 },
  { id: 'lncr', name: 'Late Night Car Rides', cover: 'https://i.pinimg.com/736x/ab/77/1e/ab771e21ccb327a21f660636bf4c1efd.jpg', cost: 1600, followers: 1500000, description: 'Moody, vibey tracks for the late night drive. Easier to get into, consistent stream support.', requirementType: 'None', successChance: 0.45 },
  { id: 'snsk', name: 'songs i will never skip', cover: 'https://i.pinimg.com/736x/8e/31/13/8e3113ea1cf1ec64a7bd8fb48d0d56d0.jpg', cost: 1000, followers: 650000, description: 'The essential repeat-worthy tracks that stay in rotation. Great for building long-term listener loyalty.', requirementType: 'None', successChance: 0.55 }
];

const getPlaylistEligibility = (pl: SpotifyPlaylist): { minFollowers: number; minDailyStreams: number } | null => {
  if (pl.followers <= 10_000_000) return null;
  if (pl.id === 'tth') {
    return { minFollowers: 3_000_000, minDailyStreams: 1_000_000 };
  }
  const ratio = pl.followers / 35_000_000;
  const minFollowers = Math.round((3_000_000 * ratio) / 50_000) * 50_000;
  const minDailyStreams = Math.round((1_000_000 * ratio) / 25_000) * 25_000;
  return { minFollowers, minDailyStreams };
};

const getEffectivePlaylistCost = (pl: SpotifyPlaylist, hasLabel: boolean): number =>
  hasLabel ? Math.round(pl.cost * 0.8) : pl.cost;

const getSongCurrentDailyStreams = (song?: Song): number => {
  if (!song) return 0;
  const gains = song.dailyStreamGains || [];
  if (gains.length > 0) return Math.max(0, gains[gains.length - 1] || 0);
  return Math.max(0, song.firstDayStreams || 0);
};

const GIG_ADJECTIVES = ['The Velvet', 'Electric', 'Silver', 'Neon', 'Golden', 'Midnight', 'Underground', 'Hidden', 'Oasis', 'Savage', 'Cosmic', 'Aura'];
const GIG_NOUNS = ['Lounge', 'Basement', 'Garden', 'Arena', 'Sphere', 'Vault', 'Sanctuary', 'Loft', 'Palace', 'Station', 'Stage', 'Warehouse'];
const CITIES = ['New York', 'Los Angeles', 'London', 'Tokyo', 'Berlin', 'Paris', 'Seoul', 'Miami', 'Nashville'];

const generateGigs = (artistFollowers: number, mainGenre: Genre): Gig[] => {
  const gigCount = 6 + Math.floor(Math.random() * 4);
  const newGigs: Gig[] = [];

  for (let i = 0; i < gigCount; i++) {
    const adj = GIG_ADJECTIVES[Math.floor(Math.random() * GIG_ADJECTIVES.length)];
    const noun = GIG_NOUNS[Math.floor(Math.random() * GIG_NOUNS.length)];
    const city = CITIES[Math.floor(Math.random() * CITIES.length)];
    const typeRoll = Math.random();
    
    let type: Gig['type'] = 'Underground';
    let capacity = 50 + Math.floor(Math.random() * 100);
    let pay = 100 + Math.floor(Math.random() * 200);
    let requirement = 0;
    let perks: string[] = [];

    if (typeRoll > 0.92) {
      type = 'Festival';
      capacity = 5000 + Math.floor(Math.random() * 15000);
      pay = 5000 + Math.floor(Math.random() * 10000);
      requirement = 50000;
      perks = ['Viral Potential', 'Major Exposure'];
    } else if (typeRoll > 0.75) {
      type = 'Club';
      capacity = 500 + Math.floor(Math.random() * 1500);
      pay = 800 + Math.floor(Math.random() * 2000);
      requirement = 5000;
      perks = ['Networking Boost'];
    } else if (typeRoll > 0.55) {
      type = 'Corporate';
      capacity = 200;
      pay = 2000 + Math.floor(Math.random() * 3000);
      requirement = 1000;
      perks = ['High Pay'];
    }

    const scaleFactor = 1 + (artistFollowers / 100000);
    pay = Math.min(Math.floor(pay * scaleFactor), 10000000);

    const genres: Genre[] = [mainGenre];
    if (Math.random() > 0.5) genres.push(Object.values(Genre)[Math.floor(Math.random() * Object.values(Genre).length)]);

    newGigs.push({
      id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
      name: `${adj} ${noun}`,
      location: city,
      type,
      capacity,
      pay,
      requirement,
      chance: 0.4 + (Math.random() * 0.5),
      image: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 1000000)}?auto=format&fit=crop&q=80&w=800`,
      genrePreference: genres,
      perks
    });
  }
  return newGigs;
};

const getCountryFromLocation = (loc: string): { name: string; code: string; flag: string } => {
  const l = (loc || '').toLowerCase();
  if (l.includes('new york') || l.includes('los angeles') || l.includes('miami') || l.includes('nashville') || l.includes('inglewood') || l.includes('ca') || l.includes('ny') || l.includes('usa') || l.includes('united states')) {
    return { name: 'United States', code: 'US', flag: '🇺🇸' };
  }
  if (l.includes('london') || l.includes('manchester') || l.includes('uk') || l.includes('united kingdom') || l.includes('britain')) {
    return { name: 'United Kingdom', code: 'UK', flag: '🇬🇧' };
  }
  if (l.includes('tokyo') || l.includes('japan') || l.includes('jp')) {
    return { name: 'Japan', code: 'JP', flag: '🇯🇵' };
  }
  if (l.includes('berlin') || l.includes('germany') || l.includes('de')) {
    return { name: 'Germany', code: 'DE', flag: '🇩🇪' };
  }
  if (l.includes('paris') || l.includes('france') || l.includes('fr')) {
    return { name: 'France', code: 'FR', flag: '🇫🇷' };
  }
  if (l.includes('seoul') || l.includes('korea') || l.includes('kr')) {
    return { name: 'South Korea', code: 'KR', flag: '🇰🇷' };
  }
  if (l.includes('toronto') || l.includes('canada') || l.includes('ca')) {
    return { name: 'Canada', code: 'CA', flag: '🇨🇦' };
  }
  if (l.includes('sydney') || l.includes('melbourne') || l.includes('australia') || l.includes('au')) {
    return { name: 'Australia', code: 'AU', flag: '🇦🇺' };
  }
  if (l.includes('são paulo') || l.includes('sao paulo') || l.includes('rio') || l.includes('brazil') || l.includes('br')) {
    return { name: 'Brazil', code: 'BR', flag: '🇧🇷' };
  }
  if (l.includes('manila') || l.includes('philippines') || l.includes('ph')) {
    return { name: 'Philippines', code: 'PH', flag: '🇵🇭' };
  }
  return { name: 'United States', code: 'US', flag: '🇺🇸' };
};

const ReactionPlayIcon: React.FC<{ className?: string; size?: number }> = ({ className, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

interface ReactionChannel {
  id: string;
  name: string;
  handle: string;
  subs: number;
  subsDisplay: string;
  avatar: string;
  cost: number;
  minViews: number;
  maxViews: number;
  vibe: string;
  styleTag: string;
  badgeColor: string;
  sampleQuotes: string[];
  albumQuotes?: string[];
  stanTweetTemplate: (artistName: string, videoTitle: string) => string;
  albumTweetTemplate?: (artistName: string, albumTitle: string) => string;
}

const YOUTUBE_REACTION_CHANNELS: ReactionChannel[] = [
  {
    id: 'favour-reacts',
    name: 'Favour reacts',
    handle: '@FavourReacts',
    subs: 246000,
    subsDisplay: '246k subs',
    avatar: 'https://yt3.googleusercontent.com/612RZytV8_GjSo5gGJUoXYeZn5DOLaKPPI8MJRA673vI8Z5pW6RcA_-gvJZVOYjvKoPiws7Z=s160-c-k-c0x00ffffff-no-rj',
    cost: 1800,
    minViews: 45000,
    maxViews: 125000,
    vibe: 'High-energy vocal acrobatics breakdown, infectious facial expressions, and pure genuine hype.',
    styleTag: 'Vocal Breakdown & Energy',
    badgeColor: 'from-amber-500 to-orange-600',
    sampleQuotes: [
      "Wait... rewind that! Did you HEAR those harmonies?! That was actually INSANE!",
      "The vocal control on this is ridiculous. Pure genuine superstar talent right here!",
      "Nah the passion in this music video is elite. You can tell they put their heart and soul into this!"
    ],
    albumQuotes: [
      "Wait... rewind that transition into track 3! This album sequencing is actually INSANE!",
      "The vocal control and harmonies across this entire project are ridiculous. Zero skips!",
      "Nah the emotional range on this full album is elite. You can tell they put their heart and soul into every single song!"
    ],
    stanTweetTemplate: (artistName, videoTitle) =>
      `🔥 Favour reacts just dropped his reaction to ${artistName}'s "${videoTitle}"! His facial expression at the bridge is sending everyone 😭✨`,
    albumTweetTemplate: (artistName, albumTitle) =>
      `🔥 Favour reacts just dropped his full first-listen reaction to ${artistName}'s album "${albumTitle}"! His reaction to the second half had him out of his seat 😭✨`
  },
  {
    id: 'jackson-musicmon',
    name: 'Jackson @jaxsondamusicmon',
    handle: '@jaxsondamusicmon',
    subs: 404000,
    subsDisplay: '404k subs',
    avatar: 'https://yt3.googleusercontent.com/KUBuIyWb7VpO2XzDKMMyz_p8D12KTs-7ufXALhk4SLxaZWvDAwI1UAgdVowk7Y0hDcnHLju8=s160-c-k-c0x00ffffff-no-rj',
    cost: 3200,
    minViews: 85000,
    maxViews: 230000,
    vibe: 'Producer ear harmonic dissection, audio arrangement analysis, and authentic deep-dive musicality review.',
    styleTag: 'Production & Harmonic Analysis',
    badgeColor: 'from-emerald-500 to-teal-600',
    sampleQuotes: [
      "The chord progression and that bassline transition right there? Pure sophisticated artistry.",
      "Listen to the subtle syncopation in the percussion underneath the bridge. Masterclass sound design.",
      "This is genuinely one of the best mixed records I've broken down this year. Incredible craftsmanship."
    ],
    albumQuotes: [
      "The sonic architecture and harmonic transitions across this album? Pure sophisticated artistry.",
      "Listen to the subtle musical motifs running through each track. Masterclass project design.",
      "This is genuinely one of the best produced and sequenced albums I've broken down this year. High art."
    ],
    stanTweetTemplate: (artistName, videoTitle) =>
      `Jackson (@jaxsondamusicmon) gave ${artistName}'s "${videoTitle}" one of the highest musicality scores of the month: "An absolute masterclass in arrangement." 🎧`,
    albumTweetTemplate: (artistName, albumTitle) =>
      `Jackson (@jaxsondamusicmon) gave ${artistName}'s album "${albumTitle}" a near-perfect score: "An indisputable masterclass in full-length album storytelling." 🎧💿`
  },
  {
    id: 'zach-campbell',
    name: 'Zach Campbell',
    handle: '@ZachCampbell',
    subs: 661000,
    subsDisplay: '661k subs',
    avatar: 'https://yt3.googleusercontent.com/NScBXmzy7g1WVo5CWYFc-MyWJG5-Iu-RuqG96QYCMcWX30JHLTd9b-mDuMtQ5jp9kxjQ_FIyMQ=s160-c-k-c0x00ffffff-no-rj',
    cost: 5500,
    minViews: 160000,
    maxViews: 420000,
    vibe: 'Theatrical stan culture legend, high-fashion critiques, tea spills, loud screaming reactions, and viral meme moments.',
    styleTag: 'Theatrical Stan Energy & Tea',
    badgeColor: 'from-pink-500 to-rose-600',
    sampleQuotes: [
      "OH MY GOD?! The budget, the choreography, the VOCALS! They ate and left ZERO crumbs! 💅✨",
      "I am literally on the floor screaming! That bridge just rearranged my entire nervous system!",
      "THE VISUAL SERVE! High fashion cinematic excellence! She came to collect all her checks!"
    ],
    albumQuotes: [
      "OH MY GOD?! The concept, the production, the VOCALS! This whole album is a MASTERPIECE! 💅✨",
      "Zero skips! Every single track on this album ate and left absolutely NO crumbs!",
      "I am literally screaming on the floor! That track run in the middle just rearranged my whole life!"
    ],
    stanTweetTemplate: (artistName, videoTitle) =>
      `Zach Campbell reacting to ${artistName}'s "${videoTitle}": "THE BUDGET?! THE LOOKS?! SHE CAME TO EAT EVERYBODY UP!" 😭💅 Over 100K views in 3 hours!`,
    albumTweetTemplate: (artistName, albumTitle) =>
      `Zach Campbell reacting to ${artistName}'s new album "${albumTitle}": "ZERO SKIPS! SHE DELIVERED ALBUM OF THE YEAR!" 😭💅 Over 150K views in 4 hours!`
  },
  {
    id: 'ajay-deluxe',
    name: 'AJay Deluxe',
    handle: '@AJayDeluxe',
    subs: 1000000,
    subsDisplay: '1 million subs',
    avatar: 'https://yt3.googleusercontent.com/EtE3D013Gr1Z3atid0fwaqrfJQUHHN_0z2tqHkMYjdHLwZarbvtZ7QbZplzDVIHHzVBlHr8asKw=s160-c-k-c0x00ffffff-no-rj',
    cost: 9000,
    minViews: 320000,
    maxViews: 780000,
    vibe: 'The undisputed queen of music reactions. Continuous pauses, lyric dissection, emotional tear-ups, and iconic viral verdicts.',
    styleTag: 'Lyric Dissection & Viral Verdicts',
    badgeColor: 'from-purple-500 to-indigo-600',
    sampleQuotes: [
      "*PAUSES VIDEO* Hold on... wait a damn minute. The lyricism right here?! I am GAGGED. A 10/10 masterclass!",
      "This beat is filthy in the best way possible! My neck hurts from nodding so hard to this drop!",
      "Oh this is a complete and utter COLLAPSE. The Recording Academy better take notes on this release!"
    ],
    albumQuotes: [
      "*PAUSES ALBUM* Hold on... wait a minute. The thematic progression from track 1 to the finale?! I am GAGGED. A complete collapse!",
      "This entire album is filthy in the best way possible! Not a single track feels out of place!",
      "The emotional storytelling across this body of work is elite. The Recording Academy better take serious notes on this album!"
    ],
    stanTweetTemplate: (artistName, videoTitle) =>
      `🚨 AJay Deluxe has officially dropped her reaction to ${artistName}'s "${videoTitle}"! Her reaction to the second verse is already going viral with 50K retweets! 🏆`,
    albumTweetTemplate: (artistName, albumTitle) =>
      `🚨 AJay Deluxe has officially dropped her full album reaction to ${artistName}'s "${albumTitle}"! Her track-by-track breakdown is already going viral with 75K retweets! 🏆💿`
  },
  {
    id: 'terry-and-kaniyia',
    name: 'TerryAndKaniyia',
    handle: '@TerryAndKaniyia',
    subs: 2300000,
    subsDisplay: '2.3 million subs',
    avatar: 'https://yt3.googleusercontent.com/EZXn4MLghzj21-h1_XcPpyp2zg-zj94ylK6yXtnF9LSBI0YJGipx5Ta99RW_Eiu2xUSJ-mKY=s160-c-k-c0x00ffffff-no-rj',
    cost: 16000,
    minViews: 650000,
    maxViews: 1700000,
    vibe: 'Mainstream powerhouse duo. Infectious couple banter, dancing along to hooks, comedic chemistry, and multi-million viral reach.',
    styleTag: 'Mainstream Viral Couple Banter',
    badgeColor: 'from-red-500 to-amber-500',
    sampleQuotes: [
      "YOOOO! Look at Terry's face right now! 😂 This chorus is already stuck in our heads for the rest of the week!",
      "We had to pause and run that beat drop back three times! This is going viral all over the internet by tonight!",
      "The energy, the chemistry, the production! They've definitely got an indisputable smash hit on their hands!"
    ],
    albumQuotes: [
      "YOOOO! We just listened through the whole album and we didn't skip a SINGLE song! Certified classic!",
      "Look at our faces right now! 😂 The back-to-back bops on this project are going to dominate everywhere all year!",
      "The consistency, the vibes, the production! This album is definitely an instant timeless classic!"
    ],
    stanTweetTemplate: (artistName, videoTitle) =>
      `TerryAndKaniyia's reaction to ${artistName} - "${videoTitle}" just crossed 500,000 views in under 6 hours! Fans are calling it their best reaction yet! 🔥`,
    albumTweetTemplate: (artistName, albumTitle) =>
      `TerryAndKaniyia's full album reaction to ${artistName} - "${albumTitle}" just crossed 600,000 views in under 5 hours! Fans are praising the cohesive vision! 🔥💿`
  }
];

const PromotionApp: React.FC<PromotionAppProps> = ({ artist, onUpdateArtist, onBack }) => {
  const [activePromotionTab, setActivePromotionTab] = useState<'Live' | 'Playlists' | 'TalkShows' | 'ListeningParties' | 'Localization' | 'Reactions'>('Live');
  const [playlistSubTab, setPlaylistSubTab] = useState<'Pitch' | 'Placements'>('Pitch');
  const [availableGigs, setAvailableGigs] = useState<Gig[]>([]);
  const [selectedGig, setSelectedGig] = useState<Gig | null>(null);
  const [selectedSongIds, setSelectedSongIds] = useState<string[]>([]);
  const [showResult, setShowResult] = useState<{ success: boolean; gig?: Gig; venue?: ListeningVenue; bonusMoney: number; bonusFollowers: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [refreshCooldown, setRefreshCooldown] = useState(0);

  // YouTube Reaction states
  const [selectedReactionVideoId, setSelectedReactionVideoId] = useState<string>('');
  const [reactionActiveTab, setReactionActiveTab] = useState<'channels' | 'history'>('channels');
  const [reactionSubmittingChannelId, setReactionSubmittingChannelId] = useState<string | null>(null);
  const [reactionCelebration, setReactionCelebration] = useState<YouTubeReactionCommission | null>(null);

  // Playlist states
  const [selectedPlaylist, setSelectedPlaylist] = useState<SpotifyPlaylist | null>(null);
  const [pitchTargetType, setPitchTargetType] = useState<'Song' | 'Project'>('Song');
  const [pitchSongId, setPitchSongId] = useState<string>('');
  const [pitchProjectId, setPitchProjectId] = useState<string>('');
  const [pitchResult, setPitchResult] = useState<{ success: boolean; position?: number } | null>(null);
  const [expandedSongId, setExpandedSongId] = useState<string | null>(null);

  // Talk Show states
  const [selectedShow, setSelectedShow] = useState<TalkShow | null>(null);
  const [appearanceType, setAppearanceType] = useState<'Sit Down' | 'Performance'>('Sit Down');
  const [appearanceDate, setAppearanceDate] = useState({ day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear });
  const [appearanceThumbnail, setAppearanceThumbnail] = useState<string | null>(null);
  const [appearanceSongId, setAppearanceSongId] = useState<string>('');
  const [appearanceSongIds, setAppearanceSongIds] = useState<string[]>([]);
  const [appearanceAlbumTitle, setAppearanceAlbumTitle] = useState<string>('');
  const [appearanceColor, setAppearanceColor] = useState('#6366f1');
  const [appearanceResult, setAppearanceResult] = useState<{ success: boolean; message: string } | null>(null);

  // Localization & PR States
  const [selectedLocSongId, setSelectedLocSongId] = useState<string>('');
  const [selectedLocRegion, setSelectedLocRegion] = useState<string>('Japan');
  const [locSuccessResult, setLocSuccessResult] = useState<{ songTitle: string; region: string; campaignName: string; boost: string } | null>(null);

  const [reactionCategoryFilter, setReactionCategoryFilter] = useState<'all' | 'music_video' | 'album'>('all');

  // Unified list of selectable targets for YouTube reaction commissioning: ONLY Official Music Videos and Albums!
  const reactionVideos = useMemo(() => {
    const items: {
      id: string;
      targetType: 'music_video' | 'album';
      videoId?: string;
      songId?: string;
      albumTitle?: string;
      songIds?: string[];
      title: string;
      type: string;
      thumbnail: string | null;
      views: number;
      likes: number;
      commentsCount: number;
      isYouTubeVideo: boolean;
      isAlbum: boolean;
      trackCount?: number;
    }[] = [];

    // 1. ONLY Official Music Videos from YouTube
    (artist.youtubeVideos || []).forEach(v => {
      if (v.type === 'Official Music Video') {
        const linkedSong = (artist.songs || []).find(s => s.id === v.songId);
        items.push({
          id: `mv-${v.id}`,
          targetType: 'music_video',
          videoId: v.id,
          songId: v.songId,
          title: v.title,
          type: 'Official Music Video',
          thumbnail: v.thumbnail || linkedSong?.coverArt || artist.profilePic,
          views: v.views || 0,
          likes: v.likes || 0,
          commentsCount: v.commentsCount || 0,
          isYouTubeVideo: true,
          isAlbum: false,
        });
      }
    });

    // 2. AND Albums only (Released and Scheduled albums/EPs/Deluxes)
    const albumMap = new Map<string, {
      title: string;
      type: string;
      coverArt: string | null;
      songs: Song[];
      totalStreams: number;
    }>();

    (artist.songs || []).forEach(s => {
      if (s.projectTitle && s.releaseType && s.releaseType !== ReleaseType.SINGLE) {
        if (!albumMap.has(s.projectTitle)) {
          albumMap.set(s.projectTitle, {
            title: s.projectTitle,
            type: s.releaseType || 'Album',
            coverArt: s.coverArt || null,
            songs: [],
            totalStreams: 0,
          });
        }
        const alb = albumMap.get(s.projectTitle)!;
        alb.songs.push(s);
        alb.totalStreams += (s.streams || 0);
        if (!alb.coverArt && s.coverArt) alb.coverArt = s.coverArt;
      }
    });

    albumMap.forEach((alb) => {
      items.push({
        id: `album-${alb.title}`,
        targetType: 'album',
        albumTitle: alb.title,
        songIds: alb.songs.map(s => s.id),
        title: alb.title,
        type: alb.type,
        thumbnail: alb.coverArt || artist.profilePic,
        views: alb.totalStreams,
        likes: Math.floor(alb.totalStreams * 0.04),
        commentsCount: Math.floor(alb.totalStreams * 0.001),
        isYouTubeVideo: false,
        isAlbum: true,
        trackCount: alb.songs.length,
      });
    });

    return items;
  }, [artist.youtubeVideos, artist.songs, artist.profilePic]);

  const filteredReactionVideos = useMemo(() => {
    if (reactionCategoryFilter === 'all') return reactionVideos;
    return reactionVideos.filter(item => item.targetType === reactionCategoryFilter);
  }, [reactionVideos, reactionCategoryFilter]);

  const currentSelectedReactionVideo = useMemo(() => {
    if (!reactionVideos.length) return null;
    return reactionVideos.find(v => v.id === selectedReactionVideoId) || reactionVideos[0];
  }, [reactionVideos, selectedReactionVideoId]);

  // Reaction cap helper: 1x per song/MV reaction and 1x per album reaction (so a song can appear at most 2x total: once as song/MV and once via an album reaction)
  const getReactionCountForTarget = (target: {
    id: string;
    targetType: 'music_video' | 'album';
    videoId?: string;
    songId?: string;
    albumTitle?: string;
    title: string;
  } | null | undefined): number => {
    if (!target) return 0;
    const reactions = artist.youtubeReactions || [];
    if (target.targetType === 'album') {
      const targetAlbum = (target.albumTitle || target.title || '').trim().toLowerCase();
      return reactions.filter(r =>
        r.targetType === 'album' && (
          (targetAlbum && (r.albumTitle || '').trim().toLowerCase() === targetAlbum) ||
          r.videoId === target.id ||
          r.videoTitle === `${target.title} (Full Album Reaction)` ||
          r.videoTitle === target.title
        )
      ).length;
    }
    return reactions.filter(r =>
      r.targetType !== 'album' && (
        (target.songId && r.songId === target.songId) ||
        (target.videoId && r.videoId === target.videoId) ||
        r.videoId === target.id ||
        r.videoTitle === target.title
      )
    ).length;
  };

  const handleCommissionReaction = (channel: ReactionChannel) => {
    if (!currentSelectedReactionVideo) return;
    if (getReactionCountForTarget(currentSelectedReactionVideo) >= 1) return;
    if (artist.stats.money < channel.cost) return;

    setReactionSubmittingChannelId(channel.id);

    setTimeout(() => {
      // Realistic view funnel from channel reaction
      const reactionViews = Math.floor(channel.minViews + Math.random() * (channel.maxViews - channel.minViews));
      const viewsToArtistVideo = Math.floor(reactionViews * (0.45 + Math.random() * 0.30));
      const likesToArtistVideo = Math.floor(viewsToArtistVideo * (0.05 + Math.random() * 0.03));
      const commentsToArtistVideo = Math.floor(viewsToArtistVideo * (0.002 + Math.random() * 0.001));
      const subsGained = Math.floor(reactionViews * (0.012 + Math.random() * 0.008));
      const followersGained = Math.floor(reactionViews * (0.018 + Math.random() * 0.012));

      // Choose quote and tweet based on target (Album vs Music Video)
      const isAlbum = currentSelectedReactionVideo.isAlbum;
      const quotesPool = isAlbum && channel.albumQuotes && channel.albumQuotes.length > 0
        ? channel.albumQuotes
        : channel.sampleQuotes;
      const quote = quotesPool[Math.floor(Math.random() * quotesPool.length)];

      const tweetContent = isAlbum && channel.albumTweetTemplate
        ? channel.albumTweetTemplate(artist.name, currentSelectedReactionVideo.title)
        : channel.stanTweetTemplate(artist.name, currentSelectedReactionVideo.title);

      // Boost multiplier
      const boostMultiplier = channel.subs >= 2000000 ? 1.30 : channel.subs >= 1000000 ? 1.25 : channel.subs >= 600000 ? 1.20 : channel.subs >= 400000 ? 1.15 : 1.10;
      const boostDays = channel.subs >= 1000000 ? 8 : 6;

      const newBoosts: ActiveBoost[] = [];
      if (isAlbum && currentSelectedReactionVideo.songIds && currentSelectedReactionVideo.songIds.length > 0) {
        currentSelectedReactionVideo.songIds.forEach(sid => {
          newBoosts.push({
            id: `boost-reaction-${sid}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            multiplier: boostMultiplier,
            daysLeft: boostDays,
            songId: sid,
            type: 'Stream',
            source: `${channel.name} YouTube Reaction`
          });
        });
      } else if (currentSelectedReactionVideo.songId) {
        newBoosts.push({
          id: `boost-reaction-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          multiplier: boostMultiplier,
          daysLeft: boostDays,
          songId: currentSelectedReactionVideo.songId,
          type: 'Stream',
          source: `${channel.name} YouTube Reaction`
        });
      }

      // Generate pop culture Stan tweet
      const newTweet: Tweet = {
        id: `tweet-reaction-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        authorName: "Pop Base",
        authorHandle: "PopBase",
        authorAvatar: POP_BASE_AVATAR,
        content: tweetContent,
        timestamp: "Just now",
        likes: Math.floor(reactionViews * 0.03 + Math.random() * 600),
        retweets: Math.floor(reactionViews * 0.007 + Math.random() * 120),
        replies: Math.floor(reactionViews * 0.002 + Math.random() * 60),
        views: Math.floor(reactionViews * 1.5 + Math.random() * 5000),
        isVerified: true,
        headerMedia: channel.avatar,
        media: currentSelectedReactionVideo.thumbnail || channel.avatar
      };

      const newCommission: YouTubeReactionCommission = {
        id: `reaction-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        channelId: channel.id,
        channelName: channel.name,
        channelAvatar: channel.avatar,
        channelSubs: channel.subsDisplay,
        videoTitle: isAlbum ? `${currentSelectedReactionVideo.title} (Full Album Reaction)` : currentSelectedReactionVideo.title,
        songId: currentSelectedReactionVideo.songId,
        videoId: currentSelectedReactionVideo.videoId,
        albumTitle: currentSelectedReactionVideo.albumTitle,
        targetType: isAlbum ? 'album' : 'music_video',
        thumbnail: currentSelectedReactionVideo.thumbnail,
        cost: channel.cost,
        viewsGenerated: reactionViews,
        subscribersGained: subsGained,
        verdict: isAlbum ? "Certified Classic Album 🔥" : "Certified Hit 🔥",
        quote: quote,
        date: { day: artist.currentDay, month: artist.currentMonth, year: artist.currentYear }
      };

      // If it's a YouTube video, update its views/likes/comments
      let updatedVideos = [...(artist.youtubeVideos || [])];
      if (currentSelectedReactionVideo.isYouTubeVideo && currentSelectedReactionVideo.videoId) {
        updatedVideos = updatedVideos.map(v => {
          if (v.id === currentSelectedReactionVideo.videoId) {
            return {
              ...v,
              views: (v.views || 0) + viewsToArtistVideo,
              likes: (v.likes || 0) + likesToArtistVideo,
              commentsCount: (v.commentsCount || 0) + commentsToArtistVideo
            };
          }
          return v;
        });
      }

      onUpdateArtist({
        ...artist,
        stats: {
          ...artist.stats,
          money: Math.max(0, artist.stats.money - channel.cost),
          youtubeSubscribers: (artist.stats.youtubeSubscribers || 0) + subsGained,
          followers: (artist.stats.followers || 0) + followersGained
        },
        youtubeVideos: updatedVideos,
        youtubeReactions: [newCommission, ...(artist.youtubeReactions || [])],
        activeBoosts: [...(artist.activeBoosts || []), ...newBoosts],
        tweets: [newTweet, ...(artist.tweets || [])]
      });

      setReactionCelebration(newCommission);
      setReactionSubmittingChannelId(null);
    }, 50);
  };

  const handleBuyLocalizationCampaign = (
    songId: string,
    region: string,
    type: 'translation' | 'pr_agency' | 'social_campaign',
    cost: number
  ) => {
    if (!songId) return;
    if (artist.stats.money < cost) return;

    const targetSong = artist.songs.find(s => s.id === songId);
    if (!targetSong) return;

    const currentCampaigns = targetSong.localizationCampaigns || [];
    const alreadyPurchased = currentCampaigns.some(
      c => c.region === region && c.type === type
    );
    if (alreadyPurchased) return;

    const newCampaign = { region, type, cost };
    const updatedSongs = artist.songs.map(s => {
      if (s.id === songId) {
        return {
          ...s,
          localizationCampaigns: [...(s.localizationCampaigns || []), newCampaign]
        };
      }
      return s;
    });

    // Scoped boost for this specific region/country only
    const targetCountryInfo = getCountryFromLocation(region);
    const updatedPopularity = { ...(artist.countryPopularity || {}) };
    const currentC = updatedPopularity[targetCountryInfo.code] || {
      country: targetCountryInfo.name,
      code: targetCountryInfo.code,
      flag: targetCountryInfo.flag,
      popularity: 20,
      fans: 100
    };
    const popGain = type === 'pr_agency' ? 14 : type === 'social_campaign' ? 9 : 5;
    const fanGain = Math.floor(popGain * 420);
    updatedPopularity[targetCountryInfo.code] = {
      ...currentC,
      popularity: Math.min(100, currentC.popularity + popGain),
      fans: currentC.fans + fanGain
    };

    onUpdateArtist({
      ...artist,
      songs: updatedSongs,
      countryPopularity: updatedPopularity,
      stats: {
        ...artist.stats,
        money: artist.stats.money - cost,
        followers: artist.stats.followers + fanGain
      }
    });

    const campaignNames = {
      translation: 'Translation & Lyric Adaptation',
      social_campaign: 'Localized Social Media Blitz',
      pr_agency: 'Bespoke Regional PR Agency'
    };

    const boosts = {
      translation: '+20% Regional Streams Factor',
      social_campaign: '+40% Regional Streams Factor',
      pr_agency: '+50% Regional Streams Factor'
    };

    setLocSuccessResult({
      songTitle: targetSong.title,
      region,
      campaignName: campaignNames[type],
      boost: boosts[type]
    });
  };
  
  // Listening Party states
  const [selectedVenue, setSelectedVenue] = useState<ListeningVenue | null>(null);
  const [selectedAlbumTitle, setSelectedAlbumTitle] = useState<string>('');
  const [posterGraphic, setPosterGraphic] = useState<string | null>(null);
  const posterInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAvailableGigs(generateGigs(artist.stats.followers, artist.mainGenre));
  }, []);

  useEffect(() => {
    if (refreshCooldown > 0) {
      const timer = setTimeout(() => setRefreshCooldown(refreshCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [refreshCooldown]);

  const handleRefreshGigs = () => {
    if (refreshCooldown > 0) return;
    setAvailableGigs(generateGigs(artist.stats.followers, artist.mainGenre));
    setRefreshCooldown(15);
    setSelectedGig(null);
    setSelectedSongIds([]);
  };

  const handleToggleSong = (id: string) => {
    if (selectedSongIds.includes(id)) {
      setSelectedSongIds(prev => prev.filter(i => i !== id));
    } else {
      if (selectedSongIds.length < 5) {
        setSelectedSongIds(prev => [...prev, id]);
      }
    }
  };

  const calculateSuccessProbability = () => {
    if (!selectedGig) return 0;
    let base = selectedGig.chance;
    const setlistSize = selectedSongIds.length;
    base += (setlistSize * 0.05);
    const songs = artist.songs.filter(s => selectedSongIds.includes(s.id));
    const alignment = songs.filter(s => selectedGig.genrePreference.includes(s.genre)).length;
    base += (alignment * 0.05);
    return Math.min(0.98, base);
  };

  const handleBookGig = () => {
    if (!selectedGig || selectedSongIds.length === 0) return;
    setIsProcessing(true);
    setTimeout(() => {
      const prob = calculateSuccessProbability();
      const success = Math.random() < prob;
      let bonusMoney = 0;
      let bonusFollowers = 0;
      
      if (success) {
        bonusMoney = Math.min(selectedGig.pay, 10000000);
        bonusFollowers = Math.floor(selectedGig.capacity * (0.05 + Math.random() * 0.15));
        if (selectedGig.perks.includes('Viral Potential')) bonusFollowers *= 3;
        if (selectedGig.perks.includes('High Pay')) bonusMoney = Math.min(Math.floor(bonusMoney * 1.5), 10000000);
        
        const gigCountry = getCountryFromLocation(selectedGig.location);

        const gigBoosts: ActiveBoost[] = selectedSongIds.map(id => ({
          id: `gig-boost-${id}-${Date.now()}`,
          multiplier: 1.04,
          daysLeft: 7,
          songId: id,
          targetCountry: gigCountry.name,
          country: gigCountry.code
        }));

        // ONLY boost this specific country in countryPopularity!
        const updatedPopularity = { ...(artist.countryPopularity || {}) };
        const currentCountry = updatedPopularity[gigCountry.code] || {
          country: gigCountry.name,
          code: gigCountry.code,
          flag: gigCountry.flag,
          popularity: 20,
          fans: 100
        };
        updatedPopularity[gigCountry.code] = {
          ...currentCountry,
          popularity: Math.min(100, currentCountry.popularity + (selectedGig.type === 'Festival' ? 8 : 4)),
          fans: currentCountry.fans + bonusFollowers
        };

        onUpdateArtist({
          ...artist,
          countryPopularity: updatedPopularity,
          activeBoosts: [...(artist.activeBoosts || []), ...gigBoosts],
          stats: {
            ...artist.stats,
            money: artist.stats.money + bonusMoney,
            followers: artist.stats.followers + bonusFollowers
          }
        });
      }
      setShowResult({ success, gig: selectedGig, bonusMoney, bonusFollowers });
      setIsProcessing(false);
      setAvailableGigs(prev => prev.filter(g => g.id !== selectedGig.id));
    }, 2000);
  };

  const handleBookListeningParty = () => {
    if (!selectedVenue || !selectedAlbumTitle || !posterGraphic) return;
    if (artist.stats.money < selectedVenue.cost) return;

    setIsProcessing(true);
    setTimeout(() => {
      const venueCountry = getCountryFromLocation(selectedVenue.city || selectedVenue.name);
      const venueFollowers = Math.floor(selectedVenue.capacity * 0.1);

      // Boost logic: find all songs in that unreleased project - scoped strictly to this venue's country!
      const projectSongs = artist.songs.filter(s => s.projectTitle === selectedAlbumTitle);
      const partyBoosts: ActiveBoost[] = projectSongs.map(s => ({
        id: `listening-boost-${s.id}-${Date.now()}`,
        multiplier: 1.10,
        daysLeft: 10,
        songId: s.id,
        targetCountry: venueCountry.name,
        country: venueCountry.code
      }));

      // Scoped only for this specific country
      const updatedPopularity = { ...(artist.countryPopularity || {}) };
      const currentCountry = updatedPopularity[venueCountry.code] || {
        country: venueCountry.name,
        code: venueCountry.code,
        flag: venueCountry.flag,
        popularity: 25,
        fans: 500
      };
      updatedPopularity[venueCountry.code] = {
        ...currentCountry,
        popularity: Math.min(100, currentCountry.popularity + 6),
        fans: currentCountry.fans + venueFollowers
      };

      // Pop Base Post logic
      const popBaseTweet: Tweet = {
        id: `pop-base-listening-${Math.random().toString(36).substring(2, 11) + Date.now().toString(36)}`,
        authorHandle: 'popbase',
        authorName: 'Pop Base',
        authorAvatar: POP_BASE_AVATAR,
        content: `BREAKING: ${artist.name} is hosting an exclusive listening party for the upcoming album "${selectedAlbumTitle}" at ${selectedVenue.name} in ${selectedVenue.city}! 💿💥`,
        timestamp: 'Just now',
        likes: Math.floor(artist.stats.followers / 15 + 35000),
        retweets: Math.floor(artist.stats.followers / 80 + 8000),
        replies: 2400,
        views: artist.stats.followers * 5,
        isVerified: true,
        headerMedia: artist.profilePic, // Side 1
        media: posterGraphic            // Side 2
      };

      onUpdateArtist({
        ...artist,
        countryPopularity: updatedPopularity,
        activeBoosts: [...(artist.activeBoosts || []), ...partyBoosts],
        tweets: [popBaseTweet, ...(artist.tweets || [])],
        stats: {
          ...artist.stats,
          money: artist.stats.money - selectedVenue.cost,
          followers: artist.stats.followers + venueFollowers
        }
      });

      setShowResult({ 
        success: true, 
        venue: selectedVenue, 
        bonusMoney: 0, 
        bonusFollowers: Math.floor(selectedVenue.capacity * 0.1) 
      });
      setIsProcessing(false);
      setSelectedVenue(null);
      setPosterGraphic(null);
      setSelectedAlbumTitle('');
    }, 2000);
  };

  const handlePlaylistPitch = () => {
    if (!selectedPlaylist) return;
    if (pitchTargetType === 'Song' && !pitchSongId) return;
    if (pitchTargetType === 'Project' && !pitchProjectId) return;

    const hasLabel = Boolean(artist.contract);
    const totalCost = getEffectivePlaylistCost(selectedPlaylist, hasLabel);
    if (artist.stats.money < totalCost) return;

    const req = getPlaylistEligibility(selectedPlaylist);
    const meetsFollowers = !req || (artist.stats.followers || 0) >= req.minFollowers;
    let targetDailyStreams = 0;
    if (pitchTargetType === 'Song') {
      const targetSong = artist.songs.find(s => s.id === pitchSongId);
      targetDailyStreams = getSongCurrentDailyStreams(targetSong);
    } else {
      const project = releasedProjects.find(p => p.title === pitchProjectId);
      if (project) {
        targetDailyStreams = Math.max(
          0,
          ...project.songs.map(sId => getSongCurrentDailyStreams(artist.songs.find(s => s.id === sId)))
        );
      }
    }
    const meetsDailyStreams = !req || targetDailyStreams >= req.minDailyStreams;
    const isEligible = !req || hasLabel || meetsFollowers || meetsDailyStreams;
    if (!isEligible) return;
    
    setIsProcessing(true);
    setTimeout(() => {
      const finalChance = selectedPlaylist.successChance;
      const success = Math.random() < finalChance;
      
      if (success) {
        const position = Math.floor(Math.random() * 49) + 1;
        const totalDays = toRealCalendarDays({
          year: artist.currentYear,
          month: artist.currentMonth,
          day: artist.currentDay,
        });
        
        let newPlacements: PlaylistPlacement[] = [];
        if (pitchTargetType === 'Song') {
          newPlacements.push({
            playlistName: selectedPlaylist.name,
            playlistCover: selectedPlaylist.cover,
            songId: pitchSongId,
            position: position,
            addedDay: totalDays
          });
        } else {
          const project = releasedProjects.find(p => p.title === pitchProjectId);
          if (project) {
            project.songs.forEach((sId, idx) => {
              newPlacements.push({
                playlistName: selectedPlaylist.name,
                playlistCover: selectedPlaylist.cover,
                songId: sId,
                position: Math.min(50, position + idx), // stagger positions slightly
                addedDay: totalDays
              });
            });
          }
        }

        let newTweets: Tweet[] = [];
        if (selectedPlaylist.followers >= 10000000) {
          if (pitchTargetType === 'Project' && pitchProjectId) {
            const project = releasedProjects.find(p => p.title === pitchProjectId);
            const isMixtape = project?.releaseType === ReleaseType.MIXTAPE;
            const projectTypeName = isMixtape ? 'mixtape' : 'album';
            const likes = Math.floor(artist.stats.followers / 30 + 20000);
            const retweets = Math.floor(likes / 5);
            const replies = Math.floor(likes / 25);
            const views = likes * 25;

            const tweet: Tweet = {
              id: `chartdata-playlist-project-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              authorHandle: 'chartdata',
              authorName: 'chart data',
              authorAvatar: CHART_DATA_AVATAR,
              content: `All tracks from ${artist.name}'s ${projectTypeName} "${pitchProjectId}" have been added to Spotify's "${selectedPlaylist.name}" playlist.`,
              timestamp: 'Just now',
              likes,
              retweets,
              replies,
              views,
              isVerified: true,
              media: project?.coverArt || artist.profilePic,
              headerMedia: selectedPlaylist.cover
            };
            newTweets.push(tweet);
          } else {
            newPlacements.forEach(placement => {
              const targetSong = artist.songs.find(s => s.id === placement.songId);
              const songTitle = targetSong ? `"${targetSong.title}"` : 'A new track';
              const likes = Math.floor(artist.stats.followers / 30 + 15000);
              const retweets = Math.floor(likes / 5);
              const replies = Math.floor(likes / 25);
              const views = likes * 20;

              const tweet: Tweet = {
                id: `chartdata-playlist-${placement.songId}-${selectedPlaylist.id}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                authorHandle: 'chartdata',
                authorName: 'chart data',
                authorAvatar: CHART_DATA_AVATAR,
                content: `${artist.name}'s ${songTitle} has been added to Spotify's "${selectedPlaylist.name}" playlist.`,
                timestamp: 'Just now',
                likes,
                retweets,
                replies,
                views,
                isVerified: true,
                media: artist.profilePic,
                headerMedia: selectedPlaylist.cover
              };
              newTweets.push(tweet);
            });
          }
        }

        // If this is a regional playlist (e.g., Hot Hits UK, Hot Hits USA, etc.), boost that specific country
        const updatedPopularity = { ...(artist.countryPopularity || {}) };
        let regionalFollowerBonus = 0;
        if (selectedPlaylist.id === 'hhuk') {
          const c = updatedPopularity['UK'] || { country: 'United Kingdom', code: 'UK', flag: '🇬🇧', popularity: 30, fans: 50000 };
          const gain = Math.floor(selectedPlaylist.followers * 0.001);
          updatedPopularity['UK'] = { ...c, popularity: Math.min(100, c.popularity + 8), fans: c.fans + gain };
          regionalFollowerBonus = gain;
        } else if (selectedPlaylist.id === 'hhusa') {
          const c = updatedPopularity['US'] || { country: 'United States', code: 'US', flag: '🇺🇸', popularity: 40, fans: 150000 };
          const gain = Math.floor(selectedPlaylist.followers * 0.001);
          updatedPopularity['US'] = { ...c, popularity: Math.min(100, c.popularity + 8), fans: c.fans + gain };
          regionalFollowerBonus = gain;
        } else if (selectedPlaylist.id === 'hhca') {
          const c = updatedPopularity['CA'] || { country: 'Canada', code: 'CA', flag: '🇨🇦', popularity: 25, fans: 30000 };
          const gain = Math.floor(selectedPlaylist.followers * 0.001);
          updatedPopularity['CA'] = { ...c, popularity: Math.min(100, c.popularity + 8), fans: c.fans + gain };
          regionalFollowerBonus = gain;
        } else if (selectedPlaylist.id === 'hhau') {
          const c = updatedPopularity['AU'] || { country: 'Australia', code: 'AU', flag: '🇦🇺', popularity: 25, fans: 25000 };
          const gain = Math.floor(selectedPlaylist.followers * 0.001);
          updatedPopularity['AU'] = { ...c, popularity: Math.min(100, c.popularity + 8), fans: c.fans + gain };
          regionalFollowerBonus = gain;
        } else if (selectedPlaylist.id === 'hhin') {
          const c = updatedPopularity['IN'] || { country: 'India', code: 'IN', flag: '🇮🇳', popularity: 20, fans: 20000 };
          const gain = Math.floor(selectedPlaylist.followers * 0.001);
          updatedPopularity['IN'] = { ...c, popularity: Math.min(100, c.popularity + 8), fans: c.fans + gain };
          regionalFollowerBonus = gain;
        } else if (selectedPlaylist.id === 'hheg') {
          const c = updatedPopularity['EG'] || { country: 'Egypt', code: 'EG', flag: '🇪🇬', popularity: 20, fans: 15000 };
          const gain = Math.floor(selectedPlaylist.followers * 0.001);
          updatedPopularity['EG'] = { ...c, popularity: Math.min(100, c.popularity + 8), fans: c.fans + gain };
          regionalFollowerBonus = gain;
        } else if (selectedPlaylist.id === 'hhsg') {
          const c = updatedPopularity['SG'] || { country: 'Singapore', code: 'SG', flag: '🇸🇬', popularity: 20, fans: 15000 };
          const gain = Math.floor(selectedPlaylist.followers * 0.001);
          updatedPopularity['SG'] = { ...c, popularity: Math.min(100, c.popularity + 8), fans: c.fans + gain };
          regionalFollowerBonus = gain;
        }

        onUpdateArtist({
          ...artist,
          countryPopularity: updatedPopularity,
          playlistPlacements: [...(artist.playlistPlacements || []), ...newPlacements],
          tweets: [...newTweets, ...(artist.tweets || [])],
          stats: {
            ...artist.stats,
            money: artist.stats.money - totalCost,
            followers: artist.stats.followers + regionalFollowerBonus
          }
        });
        setPitchResult({ success: true, position });
      } else {
        onUpdateArtist({
            ...artist,
            stats: {
              ...artist.stats,
              money: artist.stats.money - totalCost
            }
          });
        setPitchResult({ success: false });
      }
      setIsProcessing(false);
    }, 1500);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'thumbnail' | 'poster') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === 'thumbnail') setAppearanceThumbnail(reader.result as string);
        else setPosterGraphic(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Media Network appearance counter: max 2x Performances of the same song/album at each network, and max 2x Sit Down promotions of the same song/album at each network
  const getMediaPieceUsageCount = (
    show: TalkShow | null | undefined,
    segmentType: 'Sit Down' | 'Performance',
    piece: { songId?: string; songTitle?: string; albumTitle?: string }
  ): number => {
    if (!show) return 0;
    const records = artist.mediaAppearances || [];
    const trackedVideoIds = new Set(records.map(r => r.videoId).filter(Boolean) as string[]);
    const normAlbum = piece.albumTitle ? piece.albumTitle.trim().toLowerCase() : '';

    let count = records.filter(rec => {
      if (rec.showId !== show.id || rec.segmentType !== segmentType) return false;
      if (normAlbum) {
        return Boolean(rec.albumTitle && rec.albumTitle.trim().toLowerCase() === normAlbum);
      }
      if (piece.songId) {
        return (rec.songIds || []).includes(piece.songId);
      }
      return false;
    }).length;

    // Include legacy YouTube videos from older saves not yet in mediaAppearances
    const legacyVideos = (artist.youtubeVideos || []).filter(v => !trackedVideoIds.has(v.id));
    legacyVideos.forEach(v => {
      if (segmentType === 'Performance' && v.type === 'Live Performance' && v.title.includes(`(Live on ${show.name})`)) {
        if (normAlbum && v.title.toLowerCase().includes(`: ${normAlbum} (live on`)) {
          count += 1;
        } else if (piece.songId && (v.songId === piece.songId || (piece.songTitle && v.title.includes(`"${piece.songTitle}"`)))) {
          count += 1;
        }
      } else if (segmentType === 'Sit Down' && v.type === 'Interview' && v.title.endsWith(`Interview on ${show.name}`)) {
        if (!normAlbum && piece.songId && v.songId === piece.songId) {
          count += 1;
        }
      }
    });

    return count;
  };

  const selectedMediaCapBlocked = useMemo(() => {
    if (!selectedShow) return false;
    if (appearanceAlbumTitle) {
      return getMediaPieceUsageCount(selectedShow, appearanceType, { albumTitle: appearanceAlbumTitle }) >= 2;
    }
    return appearanceSongIds.some(sid => {
      const s = artist.songs.find(x => x.id === sid);
      return getMediaPieceUsageCount(selectedShow, appearanceType, { songId: sid, songTitle: s?.title }) >= 2;
    });
  }, [selectedShow, appearanceType, appearanceAlbumTitle, appearanceSongIds, artist.mediaAppearances, artist.youtubeVideos, artist.songs]);

  const handleBookTalkShow = () => {
    if (!selectedShow || (!appearanceAlbumTitle && appearanceSongIds.length === 0)) return;
    if (selectedMediaCapBlocked) {
      setAppearanceResult({
        success: false,
        message: `${selectedShow.name} won't let you back on to ${appearanceType === 'Performance' ? 'perform' : 'promote'} this again — you've already reached the 2x limit at this network.`
      });
      return;
    }
    setIsProcessing(true);
    setTimeout(() => {
      let title = '';
      let targetSongs: Song[] = [];
      
      if (appearanceAlbumTitle) {
        title = appearanceAlbumTitle;
        const normAlbum = appearanceAlbumTitle.trim().toLowerCase();
        targetSongs = artist.songs.filter(s => (s.projectTitle && s.projectTitle.trim().toLowerCase() === normAlbum) || s.projectTitle === appearanceAlbumTitle);
        if (targetSongs.length === 0) {
          targetSongs = artist.songs.filter(s => s.projectTitle === appearanceAlbumTitle);
        }
      } else {
        targetSongs = appearanceSongIds.map(id => artist.songs.find(s => s.id === id)).filter((s): s is Song => !!s);
        title = targetSongs.map(s => `"${s.title}"`).join(' & ');
      }
      
      if (targetSongs.length === 0) {
        setIsProcessing(false);
        return;
      }

      const successChance = (artist.stats.followers / selectedShow.requirement) * 0.5 + 0.3;
      const success = Math.random() < successChance;
      if (success) {
        const videoTitle = `${artist.name}: ${appearanceType === 'Performance' ? `${title} (Live on ${selectedShow.name})` : `Interview on ${selectedShow.name}`}`;
        const isInterview = appearanceType === 'Sit Down';
        const typeModifier = isInterview ? 0.4 : 1.0;
        const followerViews = Math.min(10000000, Math.floor(artist.stats.followers * 0.015));
        const baseViewsContribution = selectedShow.baseViews * typeModifier;
        const finalViews = Math.floor(baseViewsContribution * (0.7 + Math.random() * 0.5) + (followerViews * typeModifier));
        
        const song = targetSongs[0];
        let finalThumbnail = appearanceThumbnail || selectedShow.logo;
        if (!appearanceThumbnail && selectedShow.id === 'colors_studio') {
          finalThumbnail = `https://placehold.co/1280x720/${appearanceColor.replace('#', '')}/${appearanceColor.replace('#', '')}.png`;
        } else if (!appearanceThumbnail && song?.coverArt) {
          finalThumbnail = song.coverArt;
        }

        const newVideo: YouTubeVideo = { 
          id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),          songId: targetSongs[0].id, 
          title: videoTitle, 
          type: appearanceType === 'Performance' ? 'Live Performance' : 'Interview', 
          views: finalViews, 
          likes: Math.floor(finalViews * 0.05),
          dislikes: Math.floor(finalViews * 0.001),
          commentsCount: Math.floor(finalViews * 0.005),
          thumbnail: finalThumbnail, 
          uploadDate: appearanceDate,
          isVevo: selectedShow.id === 'vevo_live' || selectedShow.id === 'vevo_uk'
        };
        
        const followerGain = Math.floor(finalViews * (appearanceType === 'Sit Down' ? 0.025 : 0.01));
        
        const dateString = `${MONTHS[appearanceDate.month]} ${appearanceDate.day}`;
        let popBaseContent = '';
        if (appearanceType === 'Sit Down') {
            popBaseContent = `${artist.name} is set to appear for an interview on ${selectedShow.name} on ${dateString}.`;
        } else {
            popBaseContent = `${artist.name} is set to perform ${title} on ${selectedShow.name} on ${dateString}.`;
        }

        const popBaseTweet: Tweet = {
            id: `pop-base-booking-${Math.random().toString(36).substring(2, 11) + Date.now().toString(36)}`,
            authorHandle: 'popbase',
            authorName: 'Pop Base',
            authorAvatar: POP_BASE_AVATAR,
            content: popBaseContent,
            timestamp: 'Just now',
            likes: Math.floor(artist.stats.followers / 20 + 25000),
            retweets: Math.floor(artist.stats.followers / 100 + 5000),
            replies: 1200,
            views: artist.stats.followers * 3,
            isVerified: true,
            headerMedia: selectedShow.logo, // Side 1
            media: artist.profilePic,        // Side 2
            memberId: artist.activeMemberPerspectiveId || undefined
        };

        let multiplier = 1.04;
        let daysLeft = 7;
        let targetCountryName: string | undefined = undefined;
        let targetCountryCode: string | undefined = undefined;

        if (selectedShow.country && selectedShow.country !== 'Global') {
          const raw = getCountryFromLocation(selectedShow.country);
          targetCountryName = raw.name;
          targetCountryCode = raw.code;
        } else if (selectedShow.id === 'vevo_live') {
          targetCountryName = 'United States';
          targetCountryCode = 'US';
        } else if (selectedShow.id === 'vevo_uk') {
          targetCountryName = 'United Kingdom';
          targetCountryCode = 'UK';
        }

        if (selectedShow.id === 'colors_studio') {
            multiplier = 1.10;
            daysLeft = 60;
        } else if (selectedShow.id === 'world_cafe') {
            multiplier = 1.05;
            daysLeft = 14;
        } else if (selectedShow.prestige >= 95) {
            multiplier = 1.12;
            daysLeft = 30;
        } else if (selectedShow.prestige >= 90) {
            multiplier = 1.08;
            daysLeft = 21;
        } else if (selectedShow.prestige >= 80) {
            multiplier = 1.06;
            daysLeft = 14;
        } else if (selectedShow.prestige >= 70) {
            multiplier = 1.05;
            daysLeft = 10;
        }

        if (!targetCountryName && !targetCountryCode && selectedShow.country !== 'Global') {
          const rawCountry = getCountryFromLocation(selectedShow.name);
          targetCountryName = rawCountry.name;
          targetCountryCode = rawCountry.code;
        }

        const isGlobalShow = selectedShow.country === 'Global' && !targetCountryName;
        const showCountry = {
          name: targetCountryName || 'Global',
          code: targetCountryCode || 'GL',
          flag: selectedShow.flag || (targetCountryCode === 'US' ? '🇺🇸' : targetCountryCode === 'UK' ? '🇬🇧' : '🌐')
        };

        const newBoosts: ActiveBoost[] = targetSongs.map(s => ({
            id: `talkshow-boost-${s.id}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            multiplier,
            daysLeft,
            songId: s.id,
            albumTitle: appearanceAlbumTitle || undefined,
            type: 'Stream',
            source: selectedShow.name,
            targetCountry: targetCountryName,
            country: targetCountryCode
        }));

        if (appearanceAlbumTitle) {
          newBoosts.push({
            id: `talkshow-boost-album-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            multiplier,
            daysLeft,
            albumTitle: appearanceAlbumTitle,
            type: 'Stream',
            source: selectedShow.name,
            targetCountry: targetCountryName,
            country: targetCountryCode
          });
        }

        // Boost regional country popularity ONLY for that show's specific country
        const updatedPopularity = { ...(artist.countryPopularity || {}) };
        if (isGlobalShow) {
          // If global show, distribute lightly across all existing countries
          const keys = Object.keys(updatedPopularity);
          if (keys.length > 0) {
            keys.forEach(k => {
              updatedPopularity[k] = {
                ...updatedPopularity[k],
                popularity: Math.min(100, updatedPopularity[k].popularity + 2),
                fans: updatedPopularity[k].fans + Math.floor(followerGain / keys.length)
              };
            });
          }
        } else if (showCountry.code && showCountry.code !== 'GL') {
          const currentTarget = updatedPopularity[showCountry.code] || {
            country: showCountry.name,
            code: showCountry.code,
            flag: selectedShow.flag || showCountry.flag,
            popularity: 20,
            fans: 100
          };
          const popGain = selectedShow.prestige >= 95 ? 12 : selectedShow.prestige >= 85 ? 8 : 5;
          updatedPopularity[showCountry.code] = {
            ...currentTarget,
            popularity: Math.min(100, currentTarget.popularity + popGain),
            fans: currentTarget.fans + followerGain
          };
        }
        
        const newAppearanceRecord: MediaAppearanceRecord = {
          id: `media-app-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          showId: selectedShow.id,
          showName: selectedShow.name,
          segmentType: appearanceType,
          songIds: appearanceAlbumTitle ? [] : targetSongs.map(s => s.id),
          albumTitle: appearanceAlbumTitle || undefined,
          videoId: newVideo.id,
          date: appearanceDate
        };

        onUpdateArtist({ 
            ...artist, 
            countryPopularity: updatedPopularity,
            youtubeVideos: [...artist.youtubeVideos, newVideo], 
            mediaAppearances: [newAppearanceRecord, ...(artist.mediaAppearances || [])],
            activeBoosts: [...(artist.activeBoosts || []), ...newBoosts],
            tweets: [popBaseTweet, ...(artist.tweets || [])],
            stats: { 
              ...artist.stats, 
              followers: artist.stats.followers + followerGain 
            } 
        });

        const boostMsg = `${targetSongs.length > 1 ? 'Selected songs have' : `"${title}" has`} received a targeted promotional boost in daily streams!`;

        setAppearanceResult({ 
          success: true, 
          message: `BOOKED! You are scheduled to appear on ${selectedShow.name} on ${MONTHS[appearanceDate.month]} ${appearanceDate.day}. ${boostMsg}` 
        });
      } else {
        setAppearanceResult({ success: false, message: `REJECTED. ${selectedShow.host}'s producers aren't booking you right now.` });
      }
      setIsProcessing(false);
    }, 2000);
  };

  const handleRemovePlacement = (e: React.MouseEvent, songId: string, playlistName: string) => {
    e.stopPropagation();
    const updatedPlacements = (artist.playlistPlacements || []).filter(p => !(p.songId === songId && p.playlistName === playlistName));
    onUpdateArtist({ ...artist, playlistPlacements: updatedPlacements });
  };

  const handleCloseResult = () => {
    setShowResult(null);
    setSelectedGig(null);
    setSelectedSongIds([]);
    setPitchResult(null);
    setPitchSongId('');
    setSelectedPlaylist(null);
    setAppearanceResult(null);
    setSelectedShow(null);
    setAppearanceSongId('');
    setLocSuccessResult(null);
    setAppearanceSongIds([]);
    setAppearanceAlbumTitle('');
    setAppearanceThumbnail(null);
  };

  const releasedSongs = useMemo(() => {
    return artist.songs
      .filter(s => s.status === 'Released' || s.status === 'Scheduled')
      .sort((a, b) => {
        if (!a.releaseDate || !b.releaseDate) return 0;
        const dateA = toRealCalendarDays(a.releaseDate);
        const dateB = toRealCalendarDays(b.releaseDate);
        return dateB - dateA;
      });
  }, [artist.songs]);
  
  // Identify unreleased projects
  const unreleasedAlbums = useMemo(() => {
    const albums: { title: string; latestDate: number }[] = [];
    const albumMap = new Map<string, number>();

    artist.songs.forEach(s => {
      if (s.status === 'Scheduled' && s.projectTitle && s.releaseType !== ReleaseType.SINGLE) {
        const date = s.releaseDate ? toRealCalendarDays(s.releaseDate) : 0;
        const existingDate = albumMap.get(s.projectTitle) || 0;
        if (date > existingDate) {
          albumMap.set(s.projectTitle, date);
        }
      }
    });

    albumMap.forEach((date, title) => {
      albums.push({ title, latestDate: date });
    });

    return albums.sort((a, b) => b.latestDate - a.latestDate).map(a => a.title);
  }, [artist.songs]);

  const releasedAlbums = useMemo(() => {
    const albums: { title: string; latestDate: number }[] = [];
    const albumMap = new Map<string, number>();

    artist.songs.forEach(s => {
      if (s.status === 'Released' && s.projectTitle && s.releaseType !== ReleaseType.SINGLE) {
        const date = s.releaseDate ? toRealCalendarDays(s.releaseDate) : 0;
        const existingDate = albumMap.get(s.projectTitle) || 0;
        if (date > existingDate) {
          albumMap.set(s.projectTitle, date);
        }
      }
    });

    albumMap.forEach((date, title) => {
      albums.push({ title, latestDate: date });
    });

    return albums.sort((a, b) => b.latestDate - a.latestDate).map(a => a.title);
  }, [artist.songs]);

  const weekTotalDays = toRealCalendarDays({
    year: artist.currentYear,
    month: artist.currentMonth,
    day: artist.currentDay,
  });
  
  const eligibleSongsForNMF = releasedSongs.filter(s => {
    if (!s.releaseDate) return false;
    const songTotalDays = toRealCalendarDays(s.releaseDate);
    return Math.abs(weekTotalDays - songTotalDays) <= 7;
  });

  const releasedProjects = useMemo(() => {
    const projects = new Map<string, { title: string, coverArt: string | null, releaseDate: any, songs: string[], releaseType?: ReleaseType }>();
    
    // 1. Gather all project titles that have multi-track project releases (Mixtapes, Albums, EPs, Deluxe, etc.)
    const projectTitles = new Set<string>();
    releasedSongs.forEach(song => {
      if (song.projectTitle && song.releaseType && [
        ReleaseType.ALBUM,
        ReleaseType.MIXTAPE,
        ReleaseType.EP,
        ReleaseType.DELUXE,
        ReleaseType.RE_UP,
        ReleaseType.LIVE_ALBUM,
        ReleaseType.COMPILATION,
        ReleaseType.COLLAB_ALBUM
      ].includes(song.releaseType)) {
        projectTitles.add(song.projectTitle.trim());
      }
    });

    (artist.albums || []).forEach(a => {
      if (typeof a === 'string' && a.trim()) {
        projectTitles.add(a.trim());
      }
    });

    // Also include any project title with 2+ released songs
    const trackCounts = new Map<string, number>();
    releasedSongs.forEach(song => {
      if (song.projectTitle && song.projectTitle.trim()) {
        const p = song.projectTitle.trim();
        trackCounts.set(p, (trackCounts.get(p) || 0) + 1);
      }
    });
    trackCounts.forEach((count, p) => {
      if (count >= 2) projectTitles.add(p);
    });

    // 2. Populate each project with all its released songs
    releasedSongs.forEach(song => {
      if (!song.projectTitle) return;
      const title = song.projectTitle.trim();
      if (!projectTitles.has(title)) return;

      if (!projects.has(title)) {
        projects.set(title, {
          title,
          coverArt: song.coverArt || song.originalCoverArt || null,
          releaseDate: song.releaseDate,
          songs: [],
          releaseType: song.releaseType
        });
      }
      const proj = projects.get(title)!;
      if (!proj.songs.includes(song.id)) {
        proj.songs.push(song.id);
      }
      if (!proj.coverArt && (song.coverArt || song.originalCoverArt)) {
        proj.coverArt = song.coverArt || song.originalCoverArt || null;
      }
      if (!proj.releaseDate && song.releaseDate) {
        proj.releaseDate = song.releaseDate;
      }
      if (song.releaseType === ReleaseType.MIXTAPE) {
        proj.releaseType = ReleaseType.MIXTAPE;
      } else if (!proj.releaseType && song.releaseType) {
        proj.releaseType = song.releaseType;
      }
    });

    return Array.from(projects.values());
  }, [releasedSongs, artist.albums]);

  const eligibleProjectsForNMF = useMemo(() => {
    return releasedProjects.filter(p => {
      if (!p.releaseDate) return false;
      const projectTotalDays = toRealCalendarDays(p.releaseDate);
      return Math.abs(weekTotalDays - projectTotalDays) <= 7;
    });
  }, [releasedProjects, weekTotalDays]);

  const formatFollowers = (num: number) => {
    if (num >= 1000000000) return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
    return num.toLocaleString();
  };

  const totalEditorialReach = useMemo(() => {
    if (!artist.playlistPlacements) return 0;
    return artist.playlistPlacements.reduce((acc, p) => {
      const pl = SPOTIFY_PLAYLISTS.find(s => s.name === p.playlistName);
      return acc + (pl?.followers || 0);
    }, 0);
  }, [artist.playlistPlacements]);

  const placementsBySong = useMemo(() => {
    const map: Record<string, PlaylistPlacement[]> = {};
    (artist.playlistPlacements || []).forEach(p => {
      if (!map[p.songId]) map[p.songId] = [];
      map[p.songId].push(p);
    });
    return map;
  }, [artist.playlistPlacements]);

  const isTargetAlreadyInPlaylist = useMemo(() => {
    if (!selectedPlaylist) return false;
    if (pitchTargetType === 'Song') {
      if (!pitchSongId) return false;
      return artist.playlistPlacements?.some(p => p.playlistName === selectedPlaylist.name && p.songId === pitchSongId);
    } else {
      if (!pitchProjectId) return false;
      const project = releasedProjects.find(p => p.title === pitchProjectId);
      if (!project) return false;
      // Check if all songs in the project are already in the playlist
      return project.songs.every(sId => artist.playlistPlacements?.some(p => p.playlistName === selectedPlaylist.name && p.songId === sId));
    }
  }, [selectedPlaylist, pitchSongId, pitchProjectId, pitchTargetType, artist.playlistPlacements, releasedProjects]);

  return (
    <div className="h-full w-full bg-black flex justify-center overflow-hidden">
      <div className="h-full w-full max-w-[430px] mx-auto bg-[#030303] text-white flex flex-col animate-in fade-in duration-500 overflow-hidden font-sans border-x border-white/10 shadow-2xl relative">
      
      <header className="px-4 py-3 border-b border-white/5 bg-black/40 backdrop-blur-3xl z-40 shrink-0 shadow-2xl space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
             <button onClick={onBack} className="p-2 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/10 shrink-0">
                <Icons.ArrowLeft />
             </button>
             <h1 className="text-base font-black tracking-tighter italic flex items-center gap-1.5 truncate">
               <span className="text-indigo-500">PROMOTION</span> <span className="text-zinc-500">SYNDICATE</span>
             </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
             <div className="text-right">
               <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Rank</p>
               <p className="text-xs font-black text-indigo-400 italic">{artist.stats.followers > 2000000 ? 'S+' : artist.stats.followers > 500000 ? 'A' : 'B'}</p>
             </div>
             <div className="h-6 w-[1px] bg-white/10" />
             <div className="text-right">
               <p className="text-sm font-black text-emerald-400 tracking-tighter">${artist.stats.money.toLocaleString()}</p>
               <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Assets</p>
             </div>
          </div>
        </div>

        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5 shadow-inner overflow-x-auto no-scrollbar gap-1">
          {[
            { id: 'Live', label: 'Gigs', icon: Icons.Mic },
            { id: 'Playlists', label: 'Streaming', icon: Icons.Spotify },
            { id: 'TalkShows', label: 'Media', icon: Icons.Play },
            { id: 'Reactions', label: 'Reactions', icon: ReactionPlayIcon },
            { id: 'ListeningParties', label: 'Listening', icon: Icons.Headphones },
            { id: 'Localization', label: 'Global PR', icon: Icons.Globe }
          ].map(tab => (
            <button 
              key={tab.id} 
              onClick={() => setActivePromotionTab(tab.id as any)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 ${
                activePromotionTab === tab.id ? (tab.id === 'Reactions' ? 'bg-red-600 text-white shadow-lg shadow-red-600/30' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20') : 'text-zinc-500 hover:text-white'
              }`}
            >
              <tab.icon />
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto custom-scroll flex flex-col relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.05),transparent)] pointer-events-none" />

        {activePromotionTab === 'Live' && (
          <div className="flex flex-col">
            <div className="w-full border-b border-white/5 p-4 bg-black/40 z-10">
               <div className="flex items-center justify-between mb-3 px-1">
                  <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">AVAILABLE CONTRACTS</h2>
                  <span className="text-[9px] font-black text-indigo-500 bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20">{availableGigs.length} ACTIVE</span>
               </div>
               <div className="space-y-2.5 max-h-60 overflow-y-auto custom-scroll pr-1">
                  {availableGigs.map(gig => {
                    const isLocked = artist.stats.followers < gig.requirement;
                    return (
                      <button 
                        key={gig.id} 
                        disabled={isLocked} 
                        onClick={() => setSelectedGig(gig)} 
                        className={`w-full group relative rounded-2xl overflow-hidden border transition-all text-left flex flex-col p-3.5 ${
                          isLocked ? 'opacity-40 grayscale pointer-events-none' : 
                          selectedGig?.id === gig.id ? 'border-indigo-500 bg-indigo-500/[0.06] shadow-lg ring-1 ring-indigo-500/50' : 
                          'border-white/5 bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/20'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2 relative z-10">
                           <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                 <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-white/5 text-zinc-400 border border-white/10">{gig.type}</span>
                                 {gig.perks.includes('Viral Potential') && <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/20">Viral</span>}
                              </div>
                              <h3 className="text-base font-black tracking-tight leading-tight truncate">{gig.name}</h3>
                              <p className="text-[10px] text-zinc-500 font-bold tracking-wider uppercase truncate">{gig.location}</p>
                           </div>
                           <div className="text-right shrink-0">
                              <p className="text-sm font-black text-emerald-400 tracking-tighter">${gig.pay.toLocaleString()}</p>
                              <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">EST. PAY</p>
                           </div>
                        </div>
                        <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-white/5 relative z-10">
                           <div className="flex gap-2">
                             {gig.genrePreference.slice(0, 2).map((g, idx) => (
                               <span key={`${g}-${idx}`} className="text-[8px] font-black uppercase tracking-widest text-zinc-500">{g}</span>
                             ))}
                           </div>
                           <div className="flex items-center gap-2.5">
                              <div className="flex items-center gap-1">
                                 <Icons.User />
                                 <span className="text-xs font-black text-white">{gig.capacity.toLocaleString()}</span>
                              </div>
                              <div className={`w-2.5 h-2.5 rounded-full ${gig.chance > 0.8 ? 'bg-emerald-500' : gig.chance > 0.5 ? 'bg-amber-500' : 'bg-rose-500'} animate-pulse`} />
                           </div>
                        </div>
                        {isLocked && (
                          <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center backdrop-blur-md p-3 text-center">
                             <p className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400">Locked Contract</p>
                             <p className="text-[9px] text-zinc-500 italic mt-0.5">Requires {gig.requirement.toLocaleString()} followers</p>
                          </div>
                        )}
                      </button>
                    );
                  })}
               </div>
            </div>

            <div className="w-full p-4 bg-black">
               {selectedGig ? (
                 <div className="space-y-5 animate-in fade-in duration-500">
                    <div className="space-y-4">
                       <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative group">
                          <img src={selectedGig.image} className="w-full h-full object-cover" alt={selectedGig.name} />
                          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                          <div className="absolute bottom-4 left-4 right-4">
                             <p className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.25em] mb-1">{selectedGig.type} SHOWCASE</p>
                             <h2 className="text-2xl font-black tracking-tighter italic uppercase leading-none truncate">{selectedGig.name}</h2>
                             <p className="text-zinc-400 font-bold uppercase tracking-wider text-[10px] mt-1.5 flex items-center gap-1.5">
                                <Icons.Calendar /> {selectedGig.location}
                             </p>
                          </div>
                       </div>

                       <div className="glass-card rounded-2xl p-4 grid grid-cols-2 gap-3 border-white/5">
                          <div className="space-y-1">
                             <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Guaranteed Revenue</p>
                             <p className="text-xl font-black text-emerald-400 tracking-tighter italic">${selectedGig.pay.toLocaleString()}</p>
                          </div>
                          <div className="space-y-1">
                             <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Target Audience</p>
                             <p className="text-xl font-black italic tracking-tighter text-indigo-400">{selectedGig.capacity.toLocaleString()}</p>
                          </div>
                       </div>
                    </div>

                    <div className="space-y-4">
                       <div className="space-y-3">
                          <div className="flex justify-between items-end px-1">
                             <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">CONSTRUCT SETLIST</h3>
                             <span className="text-[10px] font-black text-indigo-400 italic">{selectedSongIds.length}/5 TRACKS</span>
                          </div>
                          <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-1 custom-scroll">
                             {releasedSongs.map(song => (
                               <button 
                                 key={song.id} 
                                 onClick={() => handleToggleSong(song.id)} 
                                 className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left group ${
                                   selectedSongIds.includes(song.id) ? 'border-indigo-500 bg-indigo-500/10 shadow-lg' : 'border-white/5 bg-white/[0.01] hover:bg-white/5'
                                 }`}
                               >
                                 <div className="w-11 h-11 rounded-xl bg-zinc-900 shrink-0 overflow-hidden relative shadow-xl border border-white/10">
                                   {song.coverArt && <img src={song.coverArt} className="w-full h-full object-cover" />}
                                 </div>
                                 <div className="flex-1 min-w-0">
                                   <p className="text-sm font-black text-white truncate italic uppercase tracking-tight">{song.title}</p>
                                   <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mt-0.5 truncate">{song.genre} • {song.duration} {song.status === 'Scheduled' && <span className="text-indigo-400 font-black ml-1">(UNRELEASED)</span>}</p>
                                 </div>
                                 <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                                   selectedSongIds.includes(song.id) ? 'border-indigo-500 bg-indigo-600' : 'border-white/10'
                                 }`}>
                                   {selectedSongIds.includes(song.id) && <div className="w-2 h-2 rounded-full bg-white" />}
                                 </div>
                               </button>
                             ))}
                          </div>
                       </div>

                       <button 
                         onClick={handleBookGig} 
                         disabled={isProcessing || selectedSongIds.length === 0} 
                         className="w-full h-12 bg-white text-black hover:bg-zinc-200 disabled:opacity-20 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl transition-all flex items-center justify-center gap-2 active:scale-95"
                       >
                         {isProcessing ? (
                           <div className="flex items-center gap-2">
                             <div className="w-4 h-4 border-2 border-zinc-200 border-t-black rounded-full animate-spin" />
                             <span className="text-zinc-400">SIGNING...</span>
                           </div>
                         ) : (
                           <>
                             <Icons.Calendar /> EXECUTE CONTRACT
                           </>
                         )}
                       </button>
                    </div>
                 </div>
               ) : (
                 <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center text-zinc-700">
                       <Icons.Calendar />
                    </div>
                    <div className="space-y-1.5">
                       <h3 className="text-lg font-black italic tracking-tighter uppercase text-zinc-600">SELECT A VENUE</h3>
                       <p className="text-xs text-zinc-600 font-medium max-w-xs mx-auto leading-relaxed">Select a contract above to begin booking live appearances.</p>
                    </div>
                 </div>
               )}
            </div>
          </div>
        )}

        {activePromotionTab === 'ListeningParties' && (
          <div className="flex flex-col">
            <div className="w-full border-b border-white/5 p-4 bg-black/40 z-10">
               <div className="flex items-center justify-between mb-3 px-1">
                  <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">REAL VENUE NETWORK</h2>
                  <span className="text-[9px] font-black text-indigo-500 bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20">{LISTENING_VENUES.length} WORLDWIDE</span>
               </div>
               <div className="space-y-2.5 max-h-60 overflow-y-auto custom-scroll pr-1">
                  {LISTENING_VENUES.map(venue => {
                    const isLocked = artist.stats.followers < venue.requirement;
                    return (
                      <button 
                        key={venue.id} 
                        disabled={isLocked} 
                        onClick={() => setSelectedVenue(venue)} 
                        className={`w-full group relative rounded-2xl overflow-hidden border transition-all text-left flex flex-col p-3.5 ${
                          isLocked ? 'opacity-40 grayscale pointer-events-none' : 
                          selectedVenue?.id === venue.id ? 'border-indigo-500 bg-indigo-500/[0.06] shadow-lg ring-1 ring-indigo-500/50' : 
                          'border-white/5 bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/20'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2 relative z-10">
                           <div className="space-y-0.5 min-w-0">
                              <p className="text-[9px] font-black text-indigo-500 uppercase tracking-[0.2em]">{venue.city.toUpperCase()}</p>
                              <h3 className="text-base font-black tracking-tight uppercase italic leading-tight truncate">{venue.name}</h3>
                           </div>
                           <div className="text-right shrink-0">
                              <p className="text-sm font-black text-emerald-400 tracking-tighter">${venue.cost.toLocaleString()}</p>
                              <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">FEE</p>
                           </div>
                        </div>
                        <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-white/10 relative z-10">
                           <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">CAPACITY</span>
                           <span className="text-xs font-black text-white italic">{formatFollowers(venue.capacity)}</span>
                        </div>
                        {isLocked && (
                          <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center backdrop-blur-md p-3 text-center">
                             <p className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400">Tier Restricted</p>
                             <p className="text-[9px] text-zinc-500 italic mt-0.5">Requires {formatFollowers(venue.requirement)} followers.</p>
                          </div>
                        )}
                      </button>
                    );
                  })}
               </div>
            </div>
            
            <div className="w-full p-4 bg-black">
               {selectedVenue ? (
                 <div className="space-y-5 animate-in fade-in duration-500">
                    <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border border-white/10 shadow-2xl group">
                       <img src={selectedVenue.image} className="w-full h-full object-cover" alt={selectedVenue.name} />
                       <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                       <div className="absolute bottom-4 left-4 right-4">
                          <span className="bg-indigo-600 text-white px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest shadow-xl inline-block mb-1.5">GLOBAL VENUE</span>
                          <h2 className="text-2xl font-black tracking-tighter uppercase italic leading-none truncate">{selectedVenue.name}</h2>
                       </div>
                    </div>

                    <div className="space-y-5">
                       <div className="space-y-4">
                          <div className="space-y-2.5">
                             <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">STEP 1: SELECT UNRELEASED ALBUM</h3>
                             <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1 custom-scroll">
                                {unreleasedAlbums.length > 0 ? unreleasedAlbums.map(album => (
                                  <button 
                                    key={album} 
                                    onClick={() => setSelectedAlbumTitle(album)} 
                                    className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left group ${
                                      selectedAlbumTitle === album ? 'border-indigo-500 bg-indigo-500/10 shadow-lg' : 'border-white/5 bg-white/[0.01] hover:bg-white/5'
                                    }`}
                                  >
                                    <div className="w-11 h-11 rounded-xl bg-zinc-900 shrink-0 overflow-hidden relative shadow-xl border border-white/10 flex items-center justify-center"><Icons.Music /></div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-black text-white truncate italic uppercase tracking-tight leading-none mb-1">{album}</p>
                                      <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest italic">UNRELEASED PROJECT</p>
                                    </div>
                                  </button>
                                )) : (
                                  <div className="p-6 text-center border-2 border-dashed border-white/5 rounded-2xl text-xs opacity-40 italic">No unreleased albums scheduled for distribution.</div>
                                )}
                             </div>
                          </div>

                          <div className="space-y-2.5">
                             <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">STEP 2: UPLOAD PROMO POSTER</h3>
                             <div 
                                onClick={() => posterInputRef.current?.click()}
                                className="aspect-[2/3] max-w-[180px] bg-zinc-900 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-zinc-500 hover:text-white hover:border-indigo-500 transition-all cursor-pointer overflow-hidden group shadow-2xl mx-auto"
                             >
                                {posterGraphic ? (
                                  <img src={posterGraphic} className="w-full h-full object-cover animate-in fade-in" />
                                ) : (
                                  <>
                                    <Icons.Upload />
                                    <span className="mt-2 text-[10px] font-black uppercase tracking-widest">Select Visual</span>
                                  </>
                                )}
                             </div>
                             <input type="file" ref={posterInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'poster')} />
                          </div>
                       </div>

                       <div className="glass-card rounded-2xl p-4 space-y-4 border-white/5 shadow-2xl">
                          <div className="space-y-1 border-b border-white/5 pb-3">
                             <h3 className="text-lg font-black italic tracking-tighter uppercase leading-none">EVENT <span className="text-indigo-500">SUMMARY</span></h3>
                             <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.25em]">Exclusive Project Reveal</p>
                          </div>

                          <div className="space-y-3">
                             <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                                <span className="text-zinc-500">Project Boost</span>
                                <span className="text-emerald-400">+10% Stream Velocity</span>
                             </div>
                             
                             <div className="flex justify-between items-center bg-black/40 p-3.5 rounded-xl border border-white/5">
                                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Venue Fee</p>
                                <p className="text-xl font-black text-white italic tracking-tighter">${selectedVenue.cost.toLocaleString()}</p>
                             </div>
                          </div>

                          <div className="pt-2 border-t border-white/5 space-y-3">
                             <button 
                                onClick={handleBookListeningParty} 
                                disabled={isProcessing || !selectedAlbumTitle || !posterGraphic || artist.stats.money < selectedVenue.cost} 
                                className="w-full h-12 bg-white text-black hover:bg-zinc-200 disabled:opacity-20 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl transition-all flex items-center justify-center gap-2 active:scale-95"
                             >
                                {isProcessing ? "NEGOTIATING..." : "SCHEDULE EVENT"}
                             </button>
                             <p className="text-center text-[9px] text-indigo-400 font-bold uppercase tracking-wider leading-relaxed italic">
                                "The syndicate will distribute posters and news immediately upon contract execution."
                             </p>
                          </div>
                       </div>
                    </div>
                 </div>
               ) : (
                 <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center text-zinc-700">
                       <Icons.Mic />
                    </div>
                    <div className="space-y-1.5">
                       <h3 className="text-lg font-black italic tracking-tighter uppercase text-zinc-600">LISTENING EXPERIENCE</h3>
                       <p className="text-xs text-zinc-600 font-medium max-w-xs mx-auto leading-relaxed">Select a venue above to host an unreleased project reveal.</p>
                    </div>
                 </div>
               )}
            </div>
          </div>
        )}

        {activePromotionTab === 'Playlists' && (
          <div className="flex flex-col">
            <div className="w-full border-b border-white/5 p-4 bg-black/40 z-10">
               <div className="flex items-center justify-between mb-3 px-1">
                  <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">EDITORIAL HUB</h2>
                  <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 shadow-inner">
                     <button onClick={() => setPlaylistSubTab('Pitch')} className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${playlistSubTab === 'Pitch' ? 'bg-[#1DB954] text-black shadow-md' : 'text-zinc-500 hover:text-white'}`}>New Pitch</button>
                     <button onClick={() => setPlaylistSubTab('Placements')} className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${playlistSubTab === 'Placements' ? 'bg-[#1DB954] text-black shadow-md' : 'text-zinc-500 hover:text-white'}`}>Portfolio</button>
                  </div>
               </div>

               {playlistSubTab === 'Pitch' ? (
                 <div className="space-y-2.5 max-h-60 overflow-y-auto custom-scroll pr-1">
                    {SPOTIFY_PLAYLISTS.map(pl => {
                      const req = getPlaylistEligibility(pl);
                      const hasLabel = Boolean(artist.contract);
                      const plCost = getEffectivePlaylistCost(pl, hasLabel);
                      return (
                      <button 
                        key={pl.id} 
                        onClick={() => setSelectedPlaylist(pl)} 
                        className={`w-full group relative rounded-2xl overflow-hidden border transition-all text-left flex flex-col p-3.5 ${
                          selectedPlaylist?.id === pl.id ? 'border-[#1DB954] bg-[#1DB954]/[0.06] shadow-lg ring-1 ring-[#1DB954]/50' : 
                          'border-white/5 bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/20'
                        }`}
                      >
                        <div className="flex gap-3 items-center">
                           <div className="w-12 h-12 rounded-xl overflow-hidden bg-zinc-800 border border-white/10 shrink-0 shadow-lg">
                              <img src={pl.cover} className="w-full h-full object-cover" alt={pl.name} />
                           </div>
                           <div className="flex-1 min-w-0">
                              <h3 className="text-sm font-black tracking-tight truncate uppercase italic leading-none">{pl.name}</h3>
                              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                 <span className="text-[8px] font-black text-[#1DB954] uppercase tracking-wider bg-[#1DB954]/10 px-1.5 py-0.5 rounded border border-[#1DB954]/20">EDITORIAL</span>
                                 <span className="text-[9px] font-bold text-zinc-500 uppercase">• {formatFollowers(pl.followers)}</span>
                                 <span className="text-[9px] font-mono font-bold text-white/80">• ${plCost.toLocaleString()}</span>
                              </div>
                              {req && (
                                <p className="text-[9px] font-semibold text-amber-400/90 mt-1">
                                  {formatFollowers(req.minFollowers)} followers or label • Indie under req: {formatFollowers(req.minDailyStreams)} daily streams
                                </p>
                              )}
                           </div>
                        </div>
                        <p className="text-[10px] text-zinc-500 mt-2 line-clamp-1 leading-relaxed italic border-t border-white/5 pt-2">"{pl.description}"</p>
                      </button>
                      );
                    })}
                 </div>
               ) : (
                 <div className="space-y-3">
                    <div className="bg-[#1DB954]/10 border border-[#1DB954]/20 p-5 rounded-2xl space-y-1.5 shadow-xl relative overflow-hidden">
                       <p className="text-[9px] font-black text-[#1DB954] uppercase tracking-[0.2em]">TOTAL NETWORK REACH</p>
                       <p className="text-3xl font-black tracking-tighter italic">{formatFollowers(totalEditorialReach)}</p>
                       <p className="text-[9px] text-[#1DB954]/70 font-bold uppercase tracking-wider">Active across all catalog placements</p>
                    </div>
                 </div>
               )}
            </div>
            
            <div className="w-full p-4 bg-black">
               {selectedPlaylist ? (
                 <div className="space-y-5 animate-in fade-in duration-500">
                    <div className="flex items-center gap-3.5">
                       <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-white/10 shadow-xl shrink-0">
                          <img src={selectedPlaylist.cover} className="w-full h-full object-cover" alt={selectedPlaylist.name} />
                       </div>
                       <div className="space-y-1.5 min-w-0">
                          <p className="text-[9px] font-black text-[#1DB954] uppercase tracking-[0.2em] flex items-center gap-1.5">
                             <Icons.Spotify /> EDITORIAL BOARD
                          </p>
                          <h2 className="text-xl font-black tracking-tighter uppercase italic leading-none truncate">{selectedPlaylist.name}</h2>
                          <div className="flex items-center gap-2 flex-wrap">
                             <span className="bg-[#1DB954]/10 px-2 py-0.5 rounded-lg border border-[#1DB954]/20 text-[9px] font-black text-[#1DB954] uppercase tracking-wider">PRIORITY</span>
                             <p className="text-[10px] font-black text-zinc-400 uppercase">Reach: <span className="text-white italic">{formatFollowers(selectedPlaylist.followers)}</span></p>
                          </div>
                       </div>
                    </div>

                    <div className="space-y-5">
                       <div className="space-y-3">
                          <div className="flex flex-col gap-2">
                             <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">STEP 1: SELECT TARGET</h3>
                             <div className="grid grid-cols-2 bg-white/5 rounded-xl p-1 border border-white/10">
                                <button 
                                  onClick={() => { setPitchTargetType('Song'); setPitchProjectId(''); }}
                                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${pitchTargetType === 'Song' ? 'bg-[#1DB954] text-black' : 'text-zinc-500 hover:text-white'}`}
                                >
                                  Single Track
                                </button>
                                <button 
                                  onClick={() => { setPitchTargetType('Project'); setPitchSongId(''); }}
                                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${pitchTargetType === 'Project' ? 'bg-[#1DB954] text-black' : 'text-zinc-500 hover:text-white'}`}
                                >
                                  Full Project
                                </button>
                             </div>
                          </div>
                          <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-1 custom-scroll">
                             {pitchTargetType === 'Song' ? (
                               (selectedPlaylist.requirementType === 'NewRelease' ? eligibleSongsForNMF : releasedSongs).map(song => (
                                 <button 
                                   key={song.id} 
                                   onClick={() => setPitchSongId(song.id)} 
                                   className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left group ${
                                     pitchSongId === song.id ? 'border-[#1DB954] bg-[#1DB954]/10 shadow-lg' : 'border-white/5 bg-white/[0.01] hover:bg-white/5'
                                   }`}
                                 >
                                   <div className="w-11 h-11 rounded-xl bg-zinc-900 shrink-0 overflow-hidden relative shadow-xl border border-white/10">
                                     {song.coverArt && <img src={song.coverArt} className="w-full h-full object-cover" />}
                                   </div>
                                   <div className="flex-1 min-w-0">
                                     <p className="text-sm font-black text-white truncate uppercase italic tracking-tight leading-none mb-1">{song.title}</p>
                                     <p className="text-[9px] font-black text-zinc-500 uppercase tracking-wider italic">{song.status} • {song.releaseDate?.month}/{song.releaseDate?.day}/{song.releaseDate?.year}</p>
                                   </div>
                                 </button>
                               ))
                             ) : (
                               (() => {
                                  const list = selectedPlaylist.requirementType === 'NewRelease' ? eligibleProjectsForNMF : releasedProjects;
                                  if (list.length === 0) {
                                    return (
                                      <div className="p-5 text-center border border-dashed border-white/10 rounded-2xl space-y-1">
                                        <p className="text-xs text-zinc-300 font-bold">No released albums or mixtapes found.</p>
                                        <p className="text-[10px] text-zinc-500">Release an album or mixtape first to pitch all tracks.</p>
                                      </div>
                                    );
                                  }
                                  return list.map(project => {
                                    const isMixtape = project.releaseType === ReleaseType.MIXTAPE;
                                    const typeLabel = isMixtape ? 'Mixtape' : project.releaseType === ReleaseType.EP ? 'EP' : 'Album';
                                    return (
                                      <button 
                                        key={project.title} 
                                        onClick={() => setPitchProjectId(project.title)} 
                                        className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left group ${
                                          pitchProjectId === project.title ? 'border-[#1DB954] bg-[#1DB954]/10 shadow-lg' : 'border-white/5 bg-white/[0.01] hover:bg-white/5'
                                        }`}
                                      >
                                        <div className="w-11 h-11 rounded-xl bg-zinc-900 shrink-0 overflow-hidden relative shadow-xl border border-white/10">
                                          {project.coverArt && <img src={project.coverArt} className="w-full h-full object-cover" />}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-1.5 mb-0.5">
                                            <p className="text-sm font-black text-white truncate uppercase italic tracking-tight leading-none">{project.title}</p>
                                            <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider shrink-0 ${
                                              isMixtape 
                                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                                                : 'bg-white/10 text-zinc-300 border border-white/10'
                                            }`}>
                                              {typeLabel}
                                            </span>
                                          </div>
                                          <p className="text-[9px] font-black text-zinc-500 uppercase tracking-wider italic">{project.songs.length} Tracks • {project.releaseDate?.month}/{project.releaseDate?.day}/{project.releaseDate?.year}</p>
                                        </div>
                                      </button>
                                    );
                                  });
                                })()
                             )}
                          </div>
                       </div>

                       <div>
                          {(() => {
                            const hasLabel = Boolean(artist.contract);
                            const effectiveCost = getEffectivePlaylistCost(selectedPlaylist, hasLabel);
                            const req = getPlaylistEligibility(selectedPlaylist);
                            const meetsFollowers = !req || (artist.stats.followers || 0) >= req.minFollowers;
                            let targetDailyStreams = 0;
                            if (pitchTargetType === 'Song' && pitchSongId) {
                              targetDailyStreams = getSongCurrentDailyStreams(artist.songs.find(s => s.id === pitchSongId));
                            } else if (pitchTargetType === 'Project' && pitchProjectId) {
                              const project = releasedProjects.find(p => p.title === pitchProjectId);
                              if (project) {
                                targetDailyStreams = Math.max(
                                  0,
                                  ...project.songs.map(sId => getSongCurrentDailyStreams(artist.songs.find(s => s.id === sId)))
                                );
                              }
                            }
                            const meetsDailyStreams = !req || targetDailyStreams >= req.minDailyStreams;
                            const hasSelectedTarget = pitchTargetType === 'Song' ? Boolean(pitchSongId) : Boolean(pitchProjectId);
                            const isEligible = !req || hasLabel || meetsFollowers || meetsDailyStreams;
                            const canAfford = (artist.stats.money || 0) >= effectiveCost;

                            return (
                              <div className="glass-card rounded-2xl p-4 space-y-4 border-white/5 shadow-2xl">
                                 <div className="flex justify-between items-center flex-wrap gap-2">
                                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1DB954]">STEP 2: SUBMISSION FEE</h3>
                                    <span className="text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border bg-white/10 text-white border-white/20">
                                      Approval Odds: {Math.round(selectedPlaylist.successChance * 100)}%
                                    </span>
                                 </div>

                                 {req && (
                                   <div className={`p-3 rounded-xl border text-[11px] space-y-1 ${
                                     isEligible
                                       ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                                       : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                                   }`}>
                                     <p className="font-black uppercase tracking-wider text-[10px]">
                                       {hasLabel
                                         ? 'Label Access Unlocked (20% Off)'
                                         : meetsFollowers
                                         ? `Follower Requirement Met (${formatFollowers(req.minFollowers)}+)`
                                         : meetsDailyStreams && hasSelectedTarget
                                         ? `Daily Stream Requirement Met (${formatFollowers(targetDailyStreams)}/day)`
                                         : 'Eligibility Requirement'}
                                     </p>
                                     <p className="text-[10px] opacity-90">
                                       Requires <span className="font-bold">{formatFollowers(req.minFollowers)} followers</span> or a <span className="font-bold">label</span>. Independent artists under {formatFollowers(req.minFollowers)} followers need at least <span className="font-bold">{formatFollowers(req.minDailyStreams)} daily streams</span> on the selected release.
                                     </p>
                                   </div>
                                 )}

                                 <div className="pt-1 space-y-3">
                                    <div className="flex justify-between items-center bg-black/40 p-3.5 rounded-xl border border-white/5">
                                       <div className="space-y-0.5">
                                          <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                                            {hasLabel ? 'SUBMISSION FEE (20% LABEL DISCOUNT)' : 'SUBMISSION FEE'}
                                          </p>
                                          <div className="flex items-baseline gap-2">
                                            <p className="text-xl font-black text-white italic tracking-tighter">
                                              ${effectiveCost.toLocaleString()}
                                            </p>
                                            {hasLabel && (
                                              <span className="text-xs font-mono text-zinc-500 line-through">
                                                ${selectedPlaylist.cost.toLocaleString()}
                                              </span>
                                            )}
                                          </div>
                                       </div>
                                       {hasLabel && (
                                         <span className="text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                           -20% Label
                                         </span>
                                       )}
                                    </div>
                                    
                                    <button 
                                      onClick={handlePlaylistPitch} 
                                      disabled={isProcessing || !hasSelectedTarget || !isEligible || !canAfford || isTargetAlreadyInPlaylist} 
                                      className={`w-full h-12 rounded-2xl font-black text-xs uppercase tracking-[0.15em] shadow-xl transition-all flex items-center justify-center gap-2 active:scale-95 ${
                                        isTargetAlreadyInPlaylist ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-50' : 
                                        'bg-[#1DB954] hover:bg-[#19a34a] text-black disabled:opacity-25 disabled:cursor-not-allowed'
                                      }`}
                                    >
                                       {isProcessing ? (
                                          <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                                       ) : isTargetAlreadyInPlaylist ? (
                                          'PLACEMENT ACTIVE'
                                       ) : req && !isEligible && hasSelectedTarget ? (
                                          `NEEDS ${formatFollowers(req.minDailyStreams)} DAILY STREAMS`
                                       ) : (
                                          'SUBMIT TO BOARD'
                                       )}
                                    </button>
                                 </div>
                              </div>
                            );
                          })()}
                       </div>
                    </div>
                 </div>
               ) : (
                 <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#1DB954]/[0.04] border border-[#1DB954]/15 flex items-center justify-center text-[#1DB954]/40">
                       <Icons.Spotify />
                    </div>
                    <div className="space-y-1.5">
                       <h3 className="text-lg font-black italic tracking-tighter uppercase text-zinc-600">EDITORIAL SUBMISSION</h3>
                       <p className="text-xs text-zinc-600 font-medium max-w-xs mx-auto leading-relaxed">Select a playlist above to pitch your material for curation.</p>
                    </div>
                 </div>
               )}
            </div>
          </div>
        )}

        {activePromotionTab === 'TalkShows' && (
          <div className="flex flex-col">
            <div className="w-full border-b border-white/5 p-4 bg-black/40 z-10">
               <div className="flex items-center justify-between mb-3 px-1">
                  <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">MEDIA NETWORKS</h2>
                  <span className="text-[9px] font-black text-indigo-500 bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20">{TALK_SHOWS.length} BOOKING</span>
               </div>
               <div className="space-y-2.5 max-h-60 overflow-y-auto custom-scroll pr-1">
                  {TALK_SHOWS.map(show => {
                    const isLocked = artist.stats.followers < show.requirement;
                    return (
                      <button 
                        key={show.id} 
                        disabled={isLocked} 
                        onClick={() => {
                          setSelectedShow(show);
                          if (show.onlyPerformance) setAppearanceType('Performance');
                        }} 
                        className={`w-full group relative rounded-2xl overflow-hidden border transition-all text-left flex flex-col p-3.5 ${
                          isLocked ? 'opacity-40 grayscale pointer-events-none' : 
                          selectedShow?.id === show.id ? 'border-indigo-500 bg-indigo-500/[0.06] shadow-lg ring-1 ring-indigo-500/50' : 
                          'border-white/5 bg-white/[0.04] hover:border-white/20'
                        }`}
                      >
                        <div className="space-y-1 relative z-10">
                           <div className="flex items-center gap-2 flex-wrap">
                             <p className="text-[9px] font-black text-indigo-500 uppercase tracking-wider truncate">HOST: {show.host.toUpperCase()}</p>
                             <span className="text-[9px] font-black uppercase text-indigo-300 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20 flex items-center gap-1 shrink-0">
                               {show.flag} {show.country}
                             </span>
                           </div>
                           <h3 className="text-base font-black tracking-tight uppercase italic leading-tight truncate">{show.name}</h3>
                        </div>
                        <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-white/10 relative z-10">
                           <div className="flex gap-4">
                              <div className="flex items-center gap-1.5">
                                 <span className="text-[8px] font-black text-zinc-500 uppercase">PRESTIGE</span>
                                 <span className="text-xs font-black text-white italic">{show.prestige}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                 <span className="text-[8px] font-black text-zinc-500 uppercase">REACH</span>
                                 <span className="text-xs font-black text-indigo-400 italic">{formatFollowers(show.baseViews)}</span>
                              </div>
                           </div>
                        </div>
                        {isLocked && (
                          <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center backdrop-blur-md p-3 text-center">
                             <p className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400">Restricted Network</p>
                             <p className="text-[9px] text-zinc-500 italic mt-0.5">Requires {formatFollowers(show.requirement)} followers.</p>
                          </div>
                        )}
                      </button>
                    );
                  })}
               </div>
            </div>
            
            <div className="w-full p-4 bg-black">
               {selectedShow ? (
                 <div className="space-y-5 animate-in fade-in duration-500">
                    <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border border-white/10 shadow-2xl group">
                       <img src={selectedShow.logo} className="w-full h-full object-cover" alt={selectedShow.name} />
                       <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                       <div className="absolute bottom-4 left-4 right-4">
                          <span className="bg-indigo-600 text-white px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest shadow-xl inline-block mb-1.5">LIVE ON NETWORK</span>
                          <h2 className="text-2xl font-black tracking-tighter uppercase italic leading-none truncate">{selectedShow.name}</h2>
                       </div>
                    </div>

                    <div className="space-y-5">
                       <div className="space-y-4">
                          <div className="space-y-2.5">
                             <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">STEP 1: SELECT PIECE</h3>
                             <div className="grid grid-cols-1 gap-2 max-h-52 overflow-y-auto pr-1 custom-scroll">
                                {releasedAlbums.map(album => {
                                  const usedCount = getMediaPieceUsageCount(selectedShow, appearanceType, { albumTitle: album });
                                  const isMaxed = usedCount >= 2;
                                  return (
                                    <button 
                                      key={`album-${album}`} 
                                      disabled={isMaxed}
                                      onClick={() => {
                                        if (isMaxed) return;
                                        setAppearanceAlbumTitle(album);
                                        setAppearanceSongIds([]);
                                      }} 
                                      className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left group ${
                                        isMaxed ? 'opacity-45 cursor-not-allowed border-red-500/20 bg-red-500/[0.03]' :
                                        appearanceAlbumTitle === album ? 'border-indigo-500 bg-indigo-500/10 shadow-lg' : 'border-white/5 bg-white/[0.01] hover:bg-white/5'
                                      }`}
                                    >
                                      <div className="w-11 h-11 rounded-xl bg-zinc-900 shrink-0 overflow-hidden relative shadow-xl border border-white/10 flex items-center justify-center">
                                        <Icons.Music />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm font-black text-white truncate uppercase italic tracking-tight leading-none mb-1">{album}</p>
                                        <p className="text-[9px] font-black text-indigo-400 uppercase tracking-wider italic">
                                          FULL ALBUM · {usedCount}/2 {appearanceType === 'Performance' ? 'PERFORMED' : 'PROMOTED'}
                                        </p>
                                      </div>
                                      {isMaxed && (
                                        <span className="px-2 py-0.5 rounded bg-red-500/15 border border-red-500/30 text-[9px] font-black text-red-400 uppercase shrink-0">
                                          MAXED 2/2
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                                {releasedSongs.map(s => {
                                  const isSelected = appearanceSongIds.includes(s.id);
                                  const usedCount = getMediaPieceUsageCount(selectedShow, appearanceType, { songId: s.id, songTitle: s.title });
                                  const isMaxed = usedCount >= 2;
                                  
                                  return (
                                    <button 
                                      key={s.id} 
                                      disabled={isMaxed}
                                      onClick={() => {
                                        if (isMaxed) return;
                                        setAppearanceAlbumTitle('');
                                        if (appearanceSongIds.includes(s.id)) {
                                          setAppearanceSongIds(appearanceSongIds.filter(id => id !== s.id));
                                        } else {
                                          if (appearanceSongIds.length < 2) {
                                            setAppearanceSongIds([...appearanceSongIds, s.id]);
                                          } else {
                                            setAppearanceSongIds([appearanceSongIds[1], s.id]);
                                          }
                                        }
                                      }} 
                                      className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left group relative ${
                                        isMaxed ? 'opacity-45 cursor-not-allowed border-red-500/20 bg-red-500/[0.03]' :
                                        isSelected ? 'border-indigo-500 bg-indigo-500/10 shadow-lg' : 'border-white/5 bg-white/[0.01] hover:bg-white/5'
                                      }`}
                                    >
                                      <div className="w-11 h-11 rounded-xl bg-zinc-900 shrink-0 overflow-hidden relative shadow-xl border border-white/10">
                                        {s.coverArt && <img src={s.coverArt} className="w-full h-full object-cover" />}
                                      </div>
                                      <div className="flex-1 min-w-0 pr-16">
                                        <p className="text-sm font-black text-white truncate uppercase italic tracking-tight leading-none mb-1">{s.title}</p>
                                        <p className="text-[9px] font-black text-zinc-500 uppercase tracking-wider italic">
                                          {s.status} · {usedCount}/2 {appearanceType === 'Performance' ? 'Performed' : 'Promoted'}
                                        </p>
                                      </div>
                                      {isMaxed ? (
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-red-500/15 border border-red-500/30 text-[9px] font-black text-red-400 uppercase">
                                          MAXED 2/2
                                        </span>
                                      ) : appearanceSongIds.includes(s.id) ? (
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-black text-white shadow-lg">
                                          {appearanceSongIds.indexOf(s.id) + 1}
                                        </div>
                                      ) : null}
                                    </button>
                                  );
                                })}
                             </div>
                          </div>

                          <div className="space-y-2.5">
                             <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">STEP 2: SEGMENT TYPE</h3>
                             <div className="grid grid-cols-2 bg-white/5 p-1 rounded-2xl border border-white/5 shadow-xl">
                                {['Sit Down', 'Performance'].map(type => (
                                  <button 
                                    key={type} 
                                    onClick={() => setAppearanceType(type as any)} 
                                    disabled={selectedShow?.onlyPerformance && type === 'Sit Down'}
                                    className={`py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                                      appearanceType === type ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-zinc-500 hover:text-white'
                                    } ${selectedShow?.onlyPerformance && type === 'Sit Down' ? 'opacity-20 cursor-not-allowed' : ''}`}
                                  >
                                    {type}
                                  </button>
                                ))}
                             </div>
                          </div>
                       </div>

                       <div className="space-y-4">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">STEP 3: APPEARANCE LOGISTICS</h3>
                            <div className="grid grid-cols-2 gap-3">
                               <div className="space-y-1.5">
                                  <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Select Date</label>
                                  <div className="flex flex-col gap-2">
                                     <select value={appearanceDate.month} onChange={e => setAppearanceDate(prev => ({ ...prev, month: parseInt(e.target.value) }))} className="bg-white/5 border border-white/10 p-2.5 rounded-xl text-xs font-bold outline-none">
                                        {MONTHS.map((m, i) => <option key={m} value={i} className="bg-zinc-900">{m}</option>)}
                                     </select>
                                     <input type="number" min="1" max="31" value={appearanceDate.day} onChange={e => setAppearanceDate(prev => ({ ...prev, day: parseInt(e.target.value) }))} className="bg-white/5 border border-white/10 p-2.5 rounded-xl text-xs font-bold outline-none" placeholder="Day" />
                                  </div>
                               </div>
                               <div className="space-y-1.5">
                                  <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Video Thumbnail</label>
                                  <div onClick={() => thumbnailInputRef.current?.click()} className="aspect-video bg-white/5 border-2 border-dashed border-white/10 rounded-xl flex items-center justify-center cursor-pointer overflow-hidden group hover:border-indigo-500 transition-all relative">
                                     {appearanceThumbnail ? (
                                       <img src={appearanceThumbnail} className="w-full h-full object-cover" />
                                     ) : selectedShow?.id === 'colors_studio' ? (
                                       <div className="w-full h-full" style={{ backgroundColor: appearanceColor }} />
                                     ) : (
                                       <div className="text-[9px] font-black uppercase text-zinc-600 group-hover:text-indigo-400">Upload Visual</div>
                                     )}
                                     <input type="file" ref={thumbnailInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'thumbnail')} />
                                  </div>
                               </div>
                            </div>
                            
                            {selectedShow?.id === 'colors_studio' && (
                              <div className="space-y-2 pt-2">
                                <h3 className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">STUDIO COLOR PALETTE</h3>
                                <div className="flex flex-wrap gap-2">
                                  {['#6366f1', '#ec4899', '#f43f5e', '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#8b5cf6', '#a855f7', '#d946ef', '#64748b'].map(color => (
                                    <button
                                      key={color}
                                      onClick={() => setAppearanceColor(color)}
                                      className={`w-7 h-7 rounded-full border-2 transition-all ${appearanceColor === color ? 'border-white scale-110 shadow-lg' : 'border-transparent hover:scale-105'}`}
                                      style={{ backgroundColor: color }}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="pt-2 border-t border-white/5 space-y-2">
                             {selectedMediaCapBlocked && (
                               <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] font-bold text-red-400">
                                 {selectedShow.name} won&apos;t book the same {appearanceAlbumTitle ? 'album' : 'song'} to {appearanceType === 'Performance' ? 'perform' : 'promote'} more than 2x.
                               </div>
                             )}
                             <button 
                                onClick={handleBookTalkShow} 
                                disabled={isProcessing || (!appearanceAlbumTitle && appearanceSongIds.length === 0) || selectedMediaCapBlocked} 
                                className="w-full h-12 bg-white text-black hover:bg-zinc-200 disabled:opacity-20 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl transition-all flex items-center justify-center gap-2 active:scale-95"
                             >
                                {isProcessing ? "NEGOTIATING..." : selectedMediaCapBlocked ? "LIMIT REACHED (2/2)" : "PITCH PRODUCERS"}
                             </button>
                          </div>
                       </div>
                    </div>
                 </div>
               ) : (
                 <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center text-zinc-700">
                       <Icons.Play />
                    </div>
                    <div className="space-y-1.5">
                       <h3 className="text-lg font-black italic tracking-tighter uppercase text-zinc-600">LATE NIGHT NETWORK</h3>
                       <p className="text-xs text-zinc-600 font-medium max-w-xs mx-auto leading-relaxed">Select a show above to submit a booking proposal.</p>
                    </div>
                 </div>
               )}
            </div>
          </div>
        )}

        {activePromotionTab === 'Reactions' && (
          <div className="flex flex-col">
            {/* Target List */}
            <div className="w-full border-b border-white/5 p-4 bg-black/40 z-10 flex flex-col">
              <div className="mb-3">
                <div className="flex items-center justify-between mb-1.5">
                  <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-red-400 flex items-center gap-1.5">
                    <ReactionPlayIcon className="text-red-500" size={14} />
                    SELECT TARGET
                  </h2>
                  <span className="text-[9px] font-black uppercase tracking-wider text-zinc-400 bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
                    {reactionVideos.length} Available
                  </span>
                </div>
                <p className="text-[10px] text-zinc-500 leading-relaxed mb-2.5">
                  Select an Official Music Video or Album for reaction channels.
                </p>

                {/* Filter Pills: All / Music Videos / Albums */}
                <div className="flex bg-black/60 p-1 rounded-xl border border-white/10">
                  <button
                    onClick={() => setReactionCategoryFilter('all')}
                    className={`flex-1 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${
                      reactionCategoryFilter === 'all'
                        ? 'bg-red-600 text-white shadow-md'
                        : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    All ({reactionVideos.length})
                  </button>
                  <button
                    onClick={() => setReactionCategoryFilter('music_video')}
                    className={`flex-1 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${
                      reactionCategoryFilter === 'music_video'
                        ? 'bg-red-600 text-white shadow-md'
                        : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    MVs ({reactionVideos.filter(v => v.targetType === 'music_video').length})
                  </button>
                  <button
                    onClick={() => setReactionCategoryFilter('album')}
                    className={`flex-1 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${
                      reactionCategoryFilter === 'album'
                        ? 'bg-red-600 text-white shadow-md'
                        : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    Albums ({reactionVideos.filter(v => v.targetType === 'album').length})
                  </button>
                </div>
              </div>

              {filteredReactionVideos.length === 0 ? (
                <div className="p-5 rounded-2xl border border-dashed border-white/10 bg-white/[0.01] text-center space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center mx-auto">
                    <ReactionPlayIcon size={20} />
                  </div>
                  <h4 className="text-xs font-black text-white uppercase tracking-wider">No Music Videos or Albums</h4>
                  <p className="text-[11px] text-zinc-500 leading-relaxed">
                    Upload an Official Music Video in YouTube or release an Album first.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto custom-scroll pr-1">
                  {filteredReactionVideos.map(video => {
                    const isSelected = currentSelectedReactionVideo?.id === video.id;
                    const reactionCount = getReactionCountForTarget(video);

                    return (
                      <button
                        key={video.id}
                        onClick={() => setSelectedReactionVideoId(video.id)}
                        className={`w-full group relative rounded-2xl p-3 border transition-all text-left flex items-center gap-3 ${
                          isSelected
                            ? 'border-red-500 bg-red-500/[0.06] shadow-lg ring-1 ring-red-500/30'
                            : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/15'
                        }`}
                      >
                        <div className={`w-14 ${video.isAlbum ? 'h-14 rounded-xl' : 'h-10 rounded-lg'} bg-zinc-900 border border-white/10 overflow-hidden shrink-0 relative`}>
                          {video.thumbnail ? (
                            <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-zinc-950 text-[9px] font-black text-zinc-600">
                              {video.isAlbum ? 'ALBUM' : 'MV'}
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                            <div className="w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg">
                              <ReactionPlayIcon size={10} />
                            </div>
                          </div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                            <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border truncate ${
                              video.isAlbum
                                ? 'text-purple-400 bg-purple-500/10 border-purple-500/20'
                                : 'text-red-400 bg-red-500/10 border-red-500/20'
                            }`}>
                              {video.isAlbum ? `ALBUM • ${video.trackCount || 0} Tracks` : video.type}
                            </span>
                            {reactionCount > 0 && (
                              <span className="text-[8px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 shrink-0">
                                1/1 Reacted
                              </span>
                            )}
                          </div>
                          <h3 className="font-black text-xs text-white tracking-tight truncate group-hover:text-red-400 transition-colors">
                            {video.title}
                          </h3>
                          <div className="flex items-center gap-2 mt-0.5 text-[9px] text-zinc-500 font-bold">
                            <span>{video.views.toLocaleString()} {video.isAlbum ? 'streams' : 'views'}</span>
                            <span>•</span>
                            <span>{video.likes.toLocaleString()} likes</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Reactions Workspace */}
            <div className="w-full p-4 flex flex-col bg-black/20 space-y-4">
              {/* Top Banner / Selected Target Card */}
              <div className="rounded-2xl border border-red-500/20 bg-gradient-to-r from-red-950/40 via-zinc-950 to-black p-4 relative overflow-hidden shadow-xl space-y-3">
                <div className="flex items-center gap-3 relative z-10">
                  {currentSelectedReactionVideo?.thumbnail ? (
                    <div className={`w-16 ${currentSelectedReactionVideo.isAlbum ? 'h-16' : 'h-11'} rounded-xl overflow-hidden border border-red-500/40 shrink-0 relative shadow-xl`}>
                      <img src={currentSelectedReactionVideo.thumbnail} alt="Target" className="w-full h-full object-cover" />
                      <div className="absolute bottom-0.5 right-0.5 bg-red-600 text-white rounded p-0.5">
                        <ReactionPlayIcon size={8} />
                      </div>
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center shrink-0">
                      <ReactionPlayIcon size={20} className="text-red-500" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                      <span className="text-[8px] font-black uppercase tracking-[0.2em] text-red-400">
                        {currentSelectedReactionVideo?.isAlbum ? 'ALBUM CAMPAIGN' : 'MV CAMPAIGN'}
                      </span>
                      {currentSelectedReactionVideo && (
                        <span className="text-[8px] font-black uppercase px-1.5 py-0.5 bg-white/10 rounded-full text-zinc-300">
                          {currentSelectedReactionVideo.isAlbum ? `${currentSelectedReactionVideo.trackCount || 0} TRACKS` : currentSelectedReactionVideo.type}
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-black text-white tracking-tight uppercase italic truncate">
                      {currentSelectedReactionVideo ? currentSelectedReactionVideo.title : 'NO TARGET SELECTED'}
                    </h2>
                    <p className="text-[11px] text-zinc-400 font-medium mt-0.5 line-clamp-2">
                      {currentSelectedReactionVideo?.isAlbum
                        ? `Commission reaction creators for an album review of "${currentSelectedReactionVideo.title}".`
                        : 'Commission an official YouTube reaction below.'}
                    </p>
                  </div>
                </div>

                {/* Sub-tab view toggle: Channels vs Past Reactions */}
                <div className="grid grid-cols-2 bg-black/60 p-1 rounded-xl border border-white/10 relative z-10">
                  <button
                    onClick={() => setReactionActiveTab('channels')}
                    className={`py-2 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${
                      reactionActiveTab === 'channels'
                        ? 'bg-red-600 text-white shadow-lg shadow-red-600/30'
                        : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    Channels ({YOUTUBE_REACTION_CHANNELS.length})
                  </button>
                  <button
                    onClick={() => setReactionActiveTab('history')}
                    className={`py-2 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${
                      reactionActiveTab === 'history'
                        ? 'bg-red-600 text-white shadow-lg shadow-red-600/30'
                        : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    Completed ({(artist.youtubeReactions || []).length})
                  </button>
                </div>
              </div>

              {/* View 1: Available Reaction Channels */}
              {reactionActiveTab === 'channels' && (() => {
                const reactionCapReached = Boolean(
                  currentSelectedReactionVideo && getReactionCountForTarget(currentSelectedReactionVideo) >= 1
                );
                return (
                <div className="space-y-3">
                  <div>
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">
                      CERTIFIED TASTEMAKER CHANNELS
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      Each music video and album can receive 1 reaction video (2x for a song if featured on both a song reaction and an album reaction).
                    </p>
                  </div>

                  {reactionCapReached && (
                    <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-[11px] font-bold text-amber-300">
                      Reaction limit reached (1/1) for this {currentSelectedReactionVideo?.isAlbum ? 'album' : 'music video'}. Pick another target or an album reaction.
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3">
                    {YOUTUBE_REACTION_CHANNELS.map(channel => {
                      const canAfford = artist.stats.money >= channel.cost;
                      const isSubmitting = reactionSubmittingChannelId === channel.id;
                      const hasSelectedVideo = Boolean(currentSelectedReactionVideo);

                      return (
                        <div
                          key={channel.id}
                          className="rounded-2xl border border-white/5 bg-zinc-950/60 hover:border-red-500/40 p-4 transition-all relative overflow-hidden group shadow-xl flex flex-col gap-3"
                        >
                          <div className="flex items-start gap-3">
                            <div className="relative shrink-0">
                              <div className="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-red-600 via-rose-500 to-amber-500 shadow-lg">
                                <img
                                  src={channel.avatar}
                                  alt={channel.name}
                                  className="w-full h-full rounded-full object-cover bg-zinc-900"
                                />
                              </div>
                              <div className="absolute -bottom-0.5 -right-0.5 bg-red-600 text-white rounded-full p-0.5 shadow-md border border-zinc-950">
                                <ReactionPlayIcon size={8} />
                              </div>
                            </div>

                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h4 className="text-sm font-black text-white tracking-tight flex items-center gap-1">
                                  {channel.name}
                                  <svg className="w-3.5 h-3.5 text-zinc-400 fill-current" viewBox="0 0 24 24">
                                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                                  </svg>
                                </h4>
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-red-600/20 text-red-400 border border-red-500/30">
                                  {channel.subsDisplay}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[8px] font-bold uppercase bg-white/5 text-zinc-400 border border-white/10">
                                  {channel.styleTag}
                                </span>
                              </div>

                              <p className="text-[11px] text-zinc-400 font-medium leading-snug">
                                {channel.vibe}
                              </p>

                              <div className="bg-white/[0.02] border border-white/5 rounded-xl px-3 py-1.5 text-[10px] text-zinc-300 italic flex items-center gap-1.5">
                                <span className="text-red-400 font-bold not-italic">“</span>
                                <span className="truncate">
                                  {currentSelectedReactionVideo?.isAlbum
                                    ? (channel.albumQuotes && channel.albumQuotes[0] ? channel.albumQuotes[0] : channel.sampleQuotes[0])
                                    : channel.sampleQuotes[0]}
                                </span>
                                <span className="text-red-400 font-bold not-italic">”</span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-[9px] font-black uppercase tracking-wider text-zinc-400 pt-0.5">
                                <span className="flex items-center gap-1 text-red-400">
                                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                                  Est: {(channel.minViews / 1000).toFixed(0)}k - {(channel.maxViews / 1000).toFixed(0)}k
                                </span>
                                <span>•</span>
                                <span className="text-indigo-400">Stan Twitter</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 border-t border-white/5 pt-3">
                            <div>
                              <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Fee</p>
                              <p className="text-base font-black text-emerald-400 tracking-tight">
                                ${channel.cost.toLocaleString()}
                              </p>
                            </div>

                            <button
                              onClick={() => handleCommissionReaction(channel)}
                              disabled={!hasSelectedVideo || reactionCapReached || !canAfford || isSubmitting}
                              className={`px-4 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-lg ${
                                isSubmitting
                                  ? 'bg-red-700 text-white opacity-80 cursor-wait'
                                  : !hasSelectedVideo || reactionCapReached
                                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                                  : canAfford
                                  ? 'bg-red-600 hover:bg-red-500 text-white active:scale-95'
                                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-white/5'
                              }`}
                            >
                              <ReactionPlayIcon size={12} />
                              {isSubmitting
                                ? 'Filming...'
                                : !hasSelectedVideo
                                ? 'Select Target'
                                : reactionCapReached
                                ? 'Already Reacted (1/1)'
                                : canAfford
                                ? (currentSelectedReactionVideo?.isAlbum ? 'Pay Album Reaction' : 'Pay MV Reaction')
                                : `Need $${(channel.cost - artist.stats.money).toLocaleString()}`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                );
              })()}

              {/* View 2: Past Reactions History */}
              {reactionActiveTab === 'history' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">
                      COMPLETED YOUTUBE REACTIONS
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      Archive of verified reactions for your catalog.
                    </p>
                  </div>

                  {(!artist.youtubeReactions || artist.youtubeReactions.length === 0) ? (
                    <div className="p-8 rounded-2xl border border-dashed border-white/10 bg-white/[0.01] text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center mx-auto">
                        <ReactionPlayIcon size={24} />
                      </div>
                      <h4 className="text-sm font-black text-white uppercase tracking-wider">No Reactions Yet</h4>
                      <p className="text-xs text-zinc-500 leading-relaxed">
                        Switch to Channels, pick a target, and commission your first reaction.
                      </p>
                      <button
                        onClick={() => setReactionActiveTab('channels')}
                        className="px-5 py-2 rounded-xl bg-red-600 text-white text-xs font-black uppercase tracking-wider hover:bg-red-500 transition-colors"
                      >
                        Browse Channels
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {artist.youtubeReactions.map(reaction => (
                        <div
                          key={reaction.id}
                          className="p-4 rounded-2xl border border-white/5 bg-zinc-950/70 flex flex-col gap-3"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-full overflow-hidden border border-red-500/40 shrink-0">
                              <img src={reaction.channelAvatar} alt={reaction.channelName} className="w-full h-full object-cover" />
                            </div>
                            <div className="space-y-1 min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="text-xs font-black text-white">{reaction.channelName}</h4>
                                <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-red-600/20 text-red-400 border border-red-500/30">
                                  {reaction.channelSubs}
                                </span>
                                <span className="text-[9px] font-bold text-zinc-500">
                                  {MONTHS[reaction.date.month]} {reaction.date.day}, {reaction.date.year}
                                </span>
                              </div>
                              <p className="text-[11px] font-bold text-zinc-300 truncate">
                                Reacted to: <span className="text-white">“{reaction.videoTitle}”</span>
                              </p>
                              <p className="text-[11px] text-zinc-400 italic bg-white/[0.02] p-2 rounded-xl border border-white/5">
                                “{reaction.quote}”
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between border-t border-white/5 pt-2.5 text-[10px]">
                            <span className="font-black text-emerald-400">
                              +{reaction.viewsGenerated.toLocaleString()} Views
                            </span>
                            <span className="font-bold text-red-400">
                              +{reaction.subscribersGained.toLocaleString()} Subs
                            </span>
                            <span className="font-black uppercase text-zinc-500">
                              ${reaction.cost.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activePromotionTab === 'Localization' && (
          <div className="flex-1 flex flex-col overflow-y-auto custom-scroll p-4 space-y-6 bg-black/20 animate-in fade-in duration-500">
            {/* Track List */}
            <div className="space-y-2.5">
               <div className="px-1">
                  <h2 className="text-[10px] font-black uppercase tracking-[0.25em] text-zinc-500">SELECT RELEASED TRACK</h2>
                  <p className="text-[10px] text-zinc-600 mt-0.5">Coordinate international PR &amp; translation campaigns.</p>
               </div>
               <div className="space-y-2">
                  {releasedSongs.map(song => {
                     const isSelected = selectedLocSongId === song.id;
                     return (
                       <button 
                         key={song.id} 
                         onClick={() => {
                           setSelectedLocSongId(song.id);
                         }} 
                         className={`w-full group relative rounded-2xl p-3 border transition-all text-left flex items-center gap-3 ${
                           isSelected ? 'border-indigo-500 bg-indigo-500/[0.05] shadow-lg' : 
                           'border-white/5 bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/10'
                         }`}
                       >
                         <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-white/10 overflow-hidden shrink-0 relative">
                           {song.coverArt ? (
                             <img src={song.coverArt} className="w-full h-full object-cover" />
                           ) : (
                             <div className="w-full h-full flex items-center justify-center text-[10px] font-black text-zinc-600">ART</div>
                           )}
                         </div>

                         <div className="flex-1 min-w-0">
                           <h3 className="font-black text-xs text-white tracking-tight truncate group-hover:text-indigo-400 transition-colors">{song.title}</h3>
                           <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500 mt-0.5">{song.genre}</p>
                           
                           {song.localizationCampaigns && song.localizationCampaigns.length > 0 && (
                             <div className="flex flex-wrap gap-1 mt-1.5">
                               {song.localizationCampaigns.map((c, idx) => (
                                 <span key={idx} className="text-[8px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-full">
                                   {c.region}: {c.type === 'translation' ? 'TL' : c.type === 'pr_agency' ? 'PR' : 'SOCIAL'}
                                 </span>
                               ))}
                             </div>
                           )}
                         </div>
                       </button>
                     );
                  })}
               </div>
            </div>

            {/* Campaign Workspace */}
            <div className="pt-2 border-t border-white/5">
               {selectedLocSongId ? (
                 <div className="w-full space-y-5 animate-in fade-in duration-500">
                    
                    <div className="border-b border-white/5 pb-3">
                       <h2 className="text-lg font-black italic tracking-tighter uppercase text-white">GLOBAL PENETRATION HUB</h2>
                       <p className="text-zinc-500 text-[11px] font-medium tracking-wide mt-1">
                         Optimize <span className="text-white font-bold">“{artist.songs.find(s => s.id === selectedLocSongId)?.title}”</span> for regional charts.
                       </p>
                    </div>

                    {/* Region Selector Grid */}
                    <div className="space-y-2.5">
                       <h3 className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">TARGET MARKET REGION</h3>
                       <div className="grid grid-cols-2 gap-2">
                          {[
                            { code: 'UK', name: 'United Kingdom', desc: 'Alt/Indie focus' },
                            { code: 'Japan', name: 'Japan', desc: 'Electronic/J-Pop' },
                            { code: 'South Korea', name: 'South Korea', desc: 'K-Pop/Pop/R&B' },
                            { code: 'Brazil', name: 'Brazil', desc: 'Latin/Pop focus' },
                            { code: 'Israel', name: 'Israel', desc: 'Daily/Weekly Charts' },
                            { code: 'Palestine', name: 'Palestine', desc: 'Daily/Weekly Charts' },
                          ].map(reg => {
                            const isRegSelected = selectedLocRegion === reg.code;
                            return (
                              <button
                                key={reg.code}
                                onClick={() => setSelectedLocRegion(reg.code)}
                                className={`p-3 rounded-2xl border text-left transition-all relative overflow-hidden ${
                                  isRegSelected 
                                    ? 'border-indigo-500 bg-indigo-500/10 shadow-[0_10px_20px_rgba(99,102,241,0.1)]' 
                                    : 'border-white/5 bg-white/[0.01] hover:bg-white/5 hover:border-white/10'
                                }`}
                              >
                                 <p className="text-xs font-black text-white tracking-tight pr-4 truncate">{reg.name}</p>
                                 <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mt-0.5">{reg.code}</p>
                                 <p className="text-[9px] text-zinc-500 mt-1 line-clamp-1">{reg.desc}</p>
                                 
                                 {isRegSelected && (
                                   <div className="absolute right-3 top-3 w-2 h-2 rounded-full bg-indigo-500" />
                                 )}
                              </button>
                            );
                          })}
                       </div>
                    </div>

                    {/* Campaigns Grid */}
                    <div className="space-y-3">
                       <h3 className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">MARKETING &amp; PR INITIATIVES</h3>
                       
                       <div className="grid grid-cols-1 gap-3">
                          {[
                            {
                              type: 'translation',
                              name: 'Translation & Lyric Adaptation',
                              desc: 'Adapts and translates song metadata, subtitles, and description files to native linguistic formats, boosting search indexing and accessibility.',
                              cost: 5000,
                              boost: '+20% Stream Conversion scaling factor in selected region.'
                            },
                            {
                              type: 'social_campaign',
                              name: 'Localized Social Media Blitz',
                              desc: 'Fund translation-based targeted social ads, local meme pages, and regional platform influencers to drive viral TikTok/Instagram audio trends.',
                              cost: 12000,
                              boost: '+40% Stream Conversion scaling factor in selected region.'
                            },
                            {
                              type: 'pr_agency',
                              name: 'On-the-ground Bespoke PR Agency',
                              desc: 'Hire native publicists and regional press agents to pitch country-specific radio programmers, localized curators, and press publications.',
                              cost: 25000,
                              boost: '+50% Stream Conversion scaling factor in selected region.'
                            }
                          ].map(campaign => {
                            const song = artist.songs.find(s => s.id === selectedLocSongId);
                            const activeCampaigns = song?.localizationCampaigns || [];
                            const isCommissioned = activeCampaigns.some(
                              c => c.region === selectedLocRegion && c.type === campaign.type
                            );
                            const canAfford = artist.stats.money >= campaign.cost;

                            return (
                              <div 
                                key={campaign.type} 
                                className={`rounded-2xl border p-4 flex flex-col gap-3 transition-all ${
                                  isCommissioned 
                                    ? 'border-emerald-500/20 bg-emerald-500/[0.01]' 
                                    : 'border-white/5 bg-white/[0.01] hover:border-white/10 hover:bg-white/[0.02]'
                                }`}
                              >
                                 <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                       <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                         isCommissioned ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                                       }`}>
                                         {isCommissioned ? 'COMMISSIONED' : 'READY'}
                                       </span>
                                       <h4 className="text-sm font-black text-white">{campaign.name}</h4>
                                    </div>
                                    <p className="text-zinc-400 text-[11px] leading-relaxed">{campaign.desc}</p>
                                    <p className="text-[10px] text-emerald-400 font-bold tracking-tight flex items-center gap-1.5">
                                      <Icons.TrendUp /> {campaign.boost}
                                    </p>
                                 </div>

                                 <div className="flex items-center justify-between pt-2 border-t border-white/5 gap-3">
                                    <div>
                                      <p className="text-base font-black text-white tracking-tight">${campaign.cost.toLocaleString()}</p>
                                      <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Initiative Budget</p>
                                    </div>
                                    
                                    <button
                                      disabled={isCommissioned || !canAfford}
                                      onClick={() => handleBuyLocalizationCampaign(selectedLocSongId, selectedLocRegion, campaign.type as any, campaign.cost)}
                                      className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shrink-0 ${
                                        isCommissioned 
                                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 cursor-default' 
                                          : !canAfford 
                                          ? 'bg-white/5 text-zinc-500 border border-white/5 cursor-not-allowed' 
                                          : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl shadow-indigo-600/20 active:scale-95'
                                      }`}
                                    >
                                       {isCommissioned ? 'DEPLOYED' : !canAfford ? 'NO FUNDS' : 'FUND INITIATIVE'}
                                    </button>
                                 </div>
                              </div>
                            );
                          })}
                       </div>
                    </div>

                 </div>
               ) : (
                 <div className="py-10 flex flex-col items-center justify-center text-center space-y-4 animate-in fade-in duration-700">
                    <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center text-zinc-700 shadow-xl">
                       <Icons.Globe />
                    </div>
                    <div className="space-y-1.5">
                       <h3 className="text-lg font-black italic tracking-tighter uppercase text-zinc-600">GLOBAL MARKETING &amp; PR</h3>
                       <p className="text-zinc-600 text-xs font-medium max-w-xs mx-auto leading-relaxed">Select a released track above to launch translations, PR campaigns, and localized blitzes.</p>
                    </div>
                 </div>
               )}
            </div>
          </div>
        )}
      </div>

      {(showResult || pitchResult || appearanceResult || locSuccessResult) && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 select-none"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) handleCloseResult();
          }}
          onClick={handleCloseResult}
        >
           <div 
             className="max-w-[385px] w-full text-center space-y-6 bg-zinc-950 border border-white/10 rounded-3xl p-6 relative shadow-2xl"
             onClick={(e) => e.stopPropagation()}
           >
              <button
                type="button"
                onPointerDown={handleCloseResult}
                onClick={handleCloseResult}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <Icons.Close size={18} />
              </button>

              <div className="relative mx-auto w-20 h-20">
                 <div className={`w-full h-full rounded-2xl flex items-center justify-center relative z-10 border-2 ${
                   (showResult?.success || pitchResult?.success || appearanceResult?.success || locSuccessResult) ? 'bg-indigo-600 border-white/40 shadow-xl' : 'bg-rose-500 border-white/40 shadow-xl'
                 }`}>
                   <div className="scale-[1.7] text-white">
                     {(showResult?.success || pitchResult?.success || appearanceResult?.success || locSuccessResult) ? <Icons.Globe /> : <Icons.Exit />}
                   </div>
                 </div>
              </div>
              <div className="space-y-2">
                 <h2 className={`text-3xl font-black tracking-tighter italic uppercase leading-none ${(showResult?.success || pitchResult?.success || appearanceResult?.success || locSuccessResult) ? 'text-white' : 'text-zinc-500'}`}>
                    {locSuccessResult ? 'LAUNCHED' : (showResult?.success || pitchResult?.success || appearanceResult?.success) ? 'CONFIRMED' : 'REJECTED'}
                 </h2>
                 <p className="text-zinc-400 text-xs font-medium leading-relaxed max-w-sm mx-auto italic px-2">
                    {locSuccessResult ? (
                      <>
                        <span className="text-white font-bold">{locSuccessResult.campaignName}</span> has been deployed in <span className="text-indigo-400 font-bold">{locSuccessResult.region}</span> for “{locSuccessResult.songTitle}”!
                        <br />
                        <span className="text-[11px] text-emerald-400 font-black uppercase tracking-widest mt-3 block">{locSuccessResult.boost}</span>
                      </>
                    ) : showResult ? (showResult.success ? `The syndicate secured the ${showResult.venue?.name || showResult.gig?.name} slot.` : `Transmission lost. The board at ${showResult.gig?.name} has passed on the proposal.`) : 
                     pitchResult ? (pitchResult.success ? (pitchTargetType === 'Project' ? `Editorial success! Injected all ${releasedProjects.find(p => p.title === pitchProjectId)?.releaseType === ReleaseType.MIXTAPE ? 'mixtape' : 'project'} tracks into ${selectedPlaylist?.name} starting at #${pitchResult.position}.` : `Editorial success! Injected into ${selectedPlaylist?.name} at #${pitchResult.position}.`) : `The editors at Spotify have declined the pitch. Fee retained as expense.`) : 
                     appearanceResult?.message}
                 </p>
              </div>
              <button 
                type="button"
                onPointerDown={handleCloseResult}
                onClick={handleCloseResult} 
                className="w-full py-3.5 bg-white hover:bg-zinc-200 text-black rounded-full font-black uppercase tracking-[0.2em] transition-all text-xs shadow-xl cursor-pointer"
              >
                CONTINUE OPERATIONS
              </button>
           </div>
        </div>
      )}

      {/* YouTube Reaction Premiered Modal */}
      {reactionCelebration && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 select-none"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) setReactionCelebration(null);
          }}
          onClick={() => setReactionCelebration(null)}
        >
          <div 
            className="max-w-[390px] w-full rounded-3xl border border-red-500/30 bg-zinc-950 p-5 shadow-2xl space-y-4 text-center relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Instant Close X Button */}
            <button
              type="button"
              onPointerDown={() => setReactionCelebration(null)}
              onClick={() => setReactionCelebration(null)}
              className="absolute top-3.5 right-3.5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <Icons.Close size={16} />
            </button>
            
            {/* Header Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 text-[9px] font-black uppercase tracking-widest mx-auto">
              <ReactionPlayIcon size={11} />
              REACTION PREMIERED!
            </div>

            {/* Video Picture-in-Picture Preview */}
            <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-black w-full mx-auto aspect-video shadow-2xl">
              {reactionCelebration.thumbnail ? (
                <img src={reactionCelebration.thumbnail} alt={reactionCelebration.videoTitle} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-zinc-900 flex items-center justify-center text-zinc-600 font-bold text-xs">
                  {reactionCelebration.videoTitle}
                </div>
              )}
              {/* Picture-in-picture reactor facecam */}
              <div className="absolute bottom-2 right-2 rounded-xl p-1 bg-black/90 border border-red-500/50 flex items-center gap-2 shadow-2xl">
                <img src={reactionCelebration.channelAvatar} alt={reactionCelebration.channelName} className="w-9 h-9 rounded-lg object-cover" />
                <div className="text-left pr-1.5">
                  <p className="text-[9px] font-black text-white leading-none">{reactionCelebration.channelName}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                    <span className="text-[7px] font-black text-red-400 uppercase tracking-wider">REACTING</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quote */}
            <div className="space-y-1">
              <h3 className="text-sm font-black text-white italic tracking-tight leading-snug">
                “{reactionCelebration.quote}”
              </h3>
              <p className="text-[11px] font-bold text-zinc-400">
                — {reactionCelebration.channelName} ({reactionCelebration.channelSubs})
              </p>
            </div>

            {/* Metrics Gain Grid */}
            <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-white/[0.02] border border-white/5">
              <div>
                <p className="text-[8px] font-black uppercase tracking-widest text-zinc-500">Views</p>
                <p className="text-sm font-black text-white mt-0.5">+{reactionCelebration.viewsGenerated.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[8px] font-black uppercase tracking-widest text-zinc-500">Subs</p>
                <p className="text-sm font-black text-red-400 mt-0.5">+{reactionCelebration.subscribersGained.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[8px] font-black uppercase tracking-widest text-zinc-500">Impact</p>
                <p className="text-sm font-black text-indigo-400 mt-0.5">Viral</p>
              </div>
            </div>

            {/* Continue Button */}
            <button
              type="button"
              onPointerDown={() => setReactionCelebration(null)}
              onClick={() => setReactionCelebration(null)}
              className="w-full py-3 rounded-2xl bg-white text-black font-black uppercase tracking-[0.2em] text-xs hover:bg-zinc-200 transition-all shadow-xl cursor-pointer"
            >
              CONTINUE OPERATIONS
            </button>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default PromotionApp;