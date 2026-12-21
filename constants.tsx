
import React from 'react';
import { Genre, RadioStation, TourVenue, TourType, RealArtist, ActiveBoost } from './types';

export const GENRES = [
  'Pop', 'Rap', 'R&B', 'Rock', 'Electronic', 'Country', 'Alternative', 'Indie', 'K-Pop', 'Latin', 'Afrobeats'
];

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export const YEARS = Array.from({ length: 127 }, (_, i) => 1900 + i);

export const RADIO_STATIONS: RadioStation[] = [
  { id: 'st-01', name: 'K-INDY College Radio', tier: 'Independent', audienceReach: 1500, genreFocus: [Genre.ROCK, Genre.ELECTRONIC, Genre.RAP], minStreamsRequired: 0, country: 'USA', format: 'Alternative' },
  { id: 'st-05', name: 'Deep Beats Underground', tier: 'Independent', audienceReach: 2800, genreFocus: [Genre.ELECTRONIC, Genre.RB], minStreamsRequired: 5000, country: 'UK', format: 'Rhythmic' },
  { id: 'st-16', name: 'Pop Pulse Underground', tier: 'Independent', audienceReach: 5200, genreFocus: [Genre.POP], minStreamsRequired: 10000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-17', name: 'Soulection Radio', tier: 'Independent', audienceReach: 12000, genreFocus: [Genre.RB, Genre.ELECTRONIC], minStreamsRequired: 25000, country: 'Global', format: 'Rhythmic' },
  { id: 'st-31', name: 'The Basement Tape', tier: 'Independent', audienceReach: 2000, genreFocus: [Genre.RAP], minStreamsRequired: 2000, country: 'USA', format: 'Urban' },
  { id: 'st-32', name: 'Nashville Attic', tier: 'Independent', audienceReach: 4500, genreFocus: [Genre.COUNTRY], minStreamsRequired: 8000, country: 'USA', format: 'Country' },
  { id: 'st-76', name: 'SoundCloud Radio', tier: 'Independent', audienceReach: 15000, genreFocus: [Genre.RAP, Genre.ELECTRONIC], minStreamsRequired: 40000, country: 'USA', format: 'Rhythmic' },
  { id: 'st-77', name: 'A3C Street Waves', tier: 'Independent', audienceReach: 8000, genreFocus: [Genre.RAP], minStreamsRequired: 15000, country: 'USA', format: 'Urban' },
  { id: 'st-02', name: 'Metro FM Regional', tier: 'Regional', audienceReach: 28000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB], minStreamsRequired: 25000, country: 'UK', format: 'Rhythmic' },
  { id: 'st-15', name: 'Nova Pop Regional', tier: 'Regional', audienceReach: 85000, genreFocus: [Genre.POP], minStreamsRequired: 150000, country: 'Australia', format: 'CHR/Pop' },
  { id: 'st-07', name: 'The Wave 98.4 (Miami)', tier: 'Regional', audienceReach: 32000, genreFocus: [Genre.POP, Genre.ELECTRONIC], minStreamsRequired: 40000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-18', name: '97.1 AMP Radio (LA Local)', tier: 'Regional', audienceReach: 75000, genreFocus: [Genre.POP, Genre.ELECTRONIC], minStreamsRequired: 100000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-19', name: '104.7 KISS FM (Phoenix)', tier: 'Regional', audienceReach: 65000, genreFocus: [Genre.POP], minStreamsRequired: 80000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-20', name: '95.8 Capital FM (London Local)', tier: 'Regional', audienceReach: 90000, genreFocus: [Genre.POP], minStreamsRequired: 120000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-33', name: 'Vibe 93.3 (Atlanta)', tier: 'Regional', audienceReach: 78000, genreFocus: [Genre.RAP, Genre.RB], minStreamsRequired: 90000, country: 'USA', format: 'Urban' },
  { id: 'st-34', name: 'Empire State FM', tier: 'Regional', audienceReach: 55000, genreFocus: [Genre.POP, Genre.ROCK], minStreamsRequired: 200000, country: 'USA', format: 'Alternative' },
  { id: 'st-35', name: 'Lone Star FM (Dallas)', tier: 'Regional', audienceReach: 95000, genreFocus: [Genre.COUNTRY, Genre.ROCK], minStreamsRequired: 180000, country: 'USA', format: 'Country' },
  { id: 'st-98', name: 'The Big 98 WSIX Nashville', tier: 'Regional', audienceReach: 320000, genreFocus: [Genre.COUNTRY], minStreamsRequired: 160000, country: 'USA', format: 'Country' },
  { id: 'st-101', name: 'WGCI 107.5 (Chicago)', tier: 'Regional', audienceReach: 210000, genreFocus: [Genre.RAP, Genre.RB], minStreamsRequired: 140000, country: 'USA', format: 'Urban' },
  { id: 'st-102', name: 'The Beat 99.9 FM (Lagos)', tier: 'Regional', audienceReach: 180000, genreFocus: [Genre.AFROBEATS, Genre.RB], minStreamsRequired: 110000, country: 'Nigeria', format: 'Rhythmic' },
  { id: 'st-103', name: 'J-WAVE 81.3 FM (Tokyo)', tier: 'Regional', audienceReach: 260000, genreFocus: [Genre.POP, Genre.ROCK], minStreamsRequired: 150000, country: 'Japan', format: 'CHR/Pop' },
  { id: 'st-104', name: 'KBS Cool FM (Seoul)', tier: 'Regional', audienceReach: 240000, genreFocus: [Genre.KPOP, Genre.POP, Genre.RB], minStreamsRequired: 130000, country: 'South Korea', format: 'CHR/Pop' },
  { id: 'st-105', name: 'NRJ 100.3 FM (Paris Local)', tier: 'Regional', audienceReach: 230000, genreFocus: [Genre.POP, Genre.ELECTRONIC, Genre.RAP], minStreamsRequired: 140000, country: 'France', format: 'CHR/Pop' },
  { id: 'st-13', name: 'Z100 New York (iHeart)', tier: 'National', audienceReach: 1800000, genreFocus: [Genre.POP], minStreamsRequired: 1000000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-08', name: 'Hot 97 (NYC)', tier: 'National', audienceReach: 1500000, genreFocus: [Genre.RAP, Genre.RB], minStreamsRequired: 850000, country: 'USA', format: 'Urban' },
  { id: 'st-21', name: 'KROQ 106.7 (LA)', tier: 'National', audienceReach: 1200000, genreFocus: [Genre.ROCK], minStreamsRequired: 600000, country: 'USA', format: 'Alternative' },
  { id: 'st-22', name: 'Power 106 (Los Angeles)', tier: 'National', audienceReach: 1600000, genreFocus: [Genre.RAP], minStreamsRequired: 1200000, country: 'USA', format: 'Urban' },
  { id: 'st-03', name: 'The Pulse National', tier: 'National', audienceReach: 450000, genreFocus: [Genre.POP, Genre.COUNTRY], minStreamsRequired: 250000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-06', name: 'Urban Heat Network', tier: 'National', audienceReach: 650000, genreFocus: [Genre.RAP, Genre.RB], minStreamsRequired: 400000, country: 'USA', format: 'Urban' },
  { id: 'st-09', name: 'Capital XTRA (UK)', tier: 'National', audienceReach: 880000, genreFocus: [Genre.ELECTRONIC, Genre.RAP, Genre.RB], minStreamsRequired: 550000, country: 'UK', format: 'Rhythmic' },
  { id: 'st-10', name: 'Heart Radio UK', tier: 'National', audienceReach: 2250000, genreFocus: [Genre.POP], minStreamsRequired: 1500000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-23', name: 'Triple J (Australia)', tier: 'National', audienceReach: 850000, genreFocus: [Genre.ROCK, Genre.ELECTRONIC, Genre.POP], minStreamsRequired: 450000, country: 'Australia', format: 'Alternative' },
  { id: 'st-24', name: 'WHTZ-FM (Z100 Main)', tier: 'National', audienceReach: 2500000, genreFocus: [Genre.POP], minStreamsRequired: 2000000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-36', name: 'BBC Radio 6 Music', tier: 'National', audienceReach: 920000, genreFocus: [Genre.ROCK, Genre.ELECTRONIC], minStreamsRequired: 750000, country: 'UK', format: 'Alternative' },
  { id: 'st-37', name: 'Country Roads Radio', tier: 'National', audienceReach: 1280000, genreFocus: [Genre.COUNTRY], minStreamsRequired: 1100000, country: 'USA', format: 'Country' },
  { id: 'st-99', name: 'iHeartCountry National Syndicate', tier: 'National', audienceReach: 8500000, genreFocus: [Genre.COUNTRY], minStreamsRequired: 3500000, country: 'USA', format: 'Country' },
  { id: 'st-79', name: 'WKSC-FM 103.5 Kiss FM', tier: 'National', audienceReach: 1850000, genreFocus: [Genre.POP], minStreamsRequired: 1500000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-80', name: 'WWPR-FM Power 105.1', tier: 'National', audienceReach: 1950000, genreFocus: [Genre.RAP, Genre.RB], minStreamsRequired: 1800000, country: 'USA', format: 'Urban' },
  { id: 'st-11', name: 'BBC Radio 1 (Global)', tier: 'Global', audienceReach: 14500000, genreFocus: [Genre.POP, Genre.ELECTRONIC, Genre.ROCK, Genre.RAP], minStreamsRequired: 5000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-14', name: 'KIIS-FM 102.7 (LA/Global)', tier: 'Global', audienceReach: 18500000, genreFocus: [Genre.POP], minStreamsRequired: 10000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-04', name: 'Global One Syndicate', tier: 'Global', audienceReach: 9500000, genreFocus: [Genre.POP, Genre.RAP], minStreamsRequired: 2500000, country: 'Global', format: 'Rhythmic' },
  { id: 'st-12', name: 'Power 105.1 (The Breakfast Club)', tier: 'Global', audienceReach: 15200000, genreFocus: [Genre.RAP, Genre.RB], minStreamsRequired: 4500000, country: 'Global', format: 'Urban' },
  { id: 'st-25', name: 'SiriusXM Hits 1', tier: 'Global', audienceReach: 22500000, genreFocus: [Genre.POP], minStreamsRequired: 12000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-26', name: 'Beats 1 (Apple Music Global)', tier: 'Global', audienceReach: 25000000, genreFocus: [Genre.POP, Genre.RAP, Genre.ELECTRONIC, Genre.RB, Genre.ROCK], minStreamsRequired: 15000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-27', name: 'Shade 45 (SiriusXM)', tier: 'Global', audienceReach: 12800000, genreFocus: [Genre.RAP], minStreamsRequired: 3500000, country: 'Global', format: 'Urban' },
  { id: 'st-28', name: 'NRJ Global (France)', tier: 'Global', audienceReach: 13800000, genreFocus: [Genre.POP, Genre.ELECTRONIC], minStreamsRequired: 6000000, country: 'France', format: 'CHR/Pop' },
  { id: 'st-29', name: 'Kiss FM Worldwide', tier: 'Global', audienceReach: 16000000, genreFocus: [Genre.POP], minStreamsRequired: 10000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-30', name: 'BBC Radio 2', tier: 'Global', audienceReach: 14800000, genreFocus: [Genre.POP, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 8000000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-38', name: 'Radio Disney Global', tier: 'Global', audienceReach: 2100000, genreFocus: [Genre.POP], minStreamsRequired: 3000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-39', name: 'Ministry of Sound', tier: 'Global', audienceReach: 2400000, genreFocus: [Genre.ELECTRONIC], minStreamsRequired: 5500000, country: 'Global', format: 'Rhythmic' },
  { id: 'st-40', name: 'Apple Music Country', tier: 'Global', audienceReach: 1900000, genreFocus: [Genre.COUNTRY], minStreamsRequired: 4000000, country: 'Global', format: 'Country' },
  { id: 'st-41', name: 'Z100 New York (Global)', tier: 'Global', audienceReach: 6500000, genreFocus: [Genre.POP, Genre.RAP], minStreamsRequired: 18000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-42', name: 'BBC Radio 1Xtra', tier: 'National', audienceReach: 1200000, genreFocus: [Genre.RAP, Genre.RB], minStreamsRequired: 2000000, country: 'UK', format: 'Urban' },
  { id: 'st-43', name: 'KISS FM UK', tier: 'National', audienceReach: 2100000, genreFocus: [Genre.POP, Genre.ELECTRONIC, Genre.RAP], minStreamsRequired: 3500000, country: 'UK', format: 'Rhythmic' },
  { id: 'st-44', name: 'SiriusXM The Highway', tier: 'Global', audienceReach: 3800000, genreFocus: [Genre.COUNTRY], minStreamsRequired: 6000000, country: 'Global', format: 'Country' },
  { id: 'st-45', name: 'SiriusXM Alt Nation', tier: 'Global', audienceReach: 2900000, genreFocus: [Genre.ROCK], minStreamsRequired: 4500000, country: 'Global', format: 'Alternative' },
  { id: 'st-46', name: 'Triple M (Australia)', tier: 'National', audienceReach: 1500000, genreFocus: [Genre.ROCK], minStreamsRequired: 2500000, country: 'Australia', format: 'Alternative' },
  { id: 'st-47', name: 'Hot 97 Worldwide', tier: 'Global', audienceReach: 5500000, genreFocus: [Genre.RAP, Genre.RB], minStreamsRequired: 12000000, country: 'Global', format: 'Urban' },
  { id: 'st-48', name: 'Tomorrowland One World Radio', tier: 'Global', audienceReach: 4200000, genreFocus: [Genre.ELECTRONIC], minStreamsRequired: 8000000, country: 'Global', format: 'Rhythmic' },
  { id: 'st-49', name: 'Radio 538 (Netherlands)', tier: 'National', audienceReach: 1800000, genreFocus: [Genre.POP, Genre.ELECTRONIC], minStreamsRequired: 3000000, country: 'Netherlands', format: 'CHR/Pop' },
  { id: 'st-50', name: 'Los 40 Principales (Spain/LatAm)', tier: 'Global', audienceReach: 8500000, genreFocus: [Genre.POP, Genre.ELECTRONIC], minStreamsRequired: 20000000, country: 'Global', format: 'CHR/Pop' },
  
  // New All Genre / Top 40 Stations
  { id: 'st-51', name: 'Global Top 40 Network', tier: 'Global', audienceReach: 6000000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 15000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-52', name: 'World Hit Radio', tier: 'Global', audienceReach: 4800000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 10000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-53', name: 'Mega Mix FM', tier: 'National', audienceReach: 850000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 2000000, country: 'USA', format: 'Rhythmic' },
  { id: 'st-54', name: 'All Hits 101.5', tier: 'Regional', audienceReach: 65000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 150000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-55', name: 'The Mainstream (UK)', tier: 'National', audienceReach: 1100000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 3000000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-56', name: 'Euro Hits Live', tier: 'Global', audienceReach: 3500000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 8000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-57', name: 'Campus All-Genre Radio', tier: 'Independent', audienceReach: 3500, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 10000, country: 'USA', format: 'Alternative' },
  { id: 'st-58', name: 'SiriusXM Venus (All Hits)', tier: 'Global', audienceReach: 5200000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 12000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-59', name: 'Z100 New York', tier: 'Global', audienceReach: 8000000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 25000000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-60', name: 'KIIS FM Los Angeles', tier: 'Global', audienceReach: 7500000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 22000000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-61', name: 'BBC Radio 1', tier: 'Global', audienceReach: 9000000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 30000000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-62', name: 'Capital FM', tier: 'Global', audienceReach: 7000000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 20000000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-63', name: 'NRJ France', tier: 'Global', audienceReach: 6500000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 18000000, country: 'France', format: 'CHR/Pop' },
  { id: 'st-64', name: '102.7 KIIS FM', tier: 'Global', audienceReach: 7200000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 21000000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-65', name: 'SiriusXM Hits 1', tier: 'Global', audienceReach: 6800000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 19000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-66', name: 'iHeartRadio Top 40', tier: 'Global', audienceReach: 8500000, genreFocus: [Genre.POP, Genre.RAP, Genre.RB, Genre.ELECTRONIC, Genre.ROCK, Genre.COUNTRY], minStreamsRequired: 24000000, country: 'USA', format: 'CHR/Pop' },
  // Bigger stations
  { id: 'st-67', name: 'BBC Radio 1 Extra', tier: 'Global', audienceReach: 9200000, genreFocus: [Genre.RAP, Genre.RB, Genre.AFROBEATS], minStreamsRequired: 15000000, country: 'UK', format: 'Urban' },
  { id: 'st-68', name: 'SiriusXM The Heat', tier: 'Global', audienceReach: 7800000, genreFocus: [Genre.RB, Genre.RAP], minStreamsRequired: 12000000, country: 'Global', format: 'Rhythmic' },
  { id: 'st-69', name: 'Tokyo Pop Global', tier: 'Global', audienceReach: 6200000, genreFocus: [Genre.POP, Genre.ELECTRONIC, Genre.KPOP], minStreamsRequired: 18000000, country: 'Japan', format: 'CHR/Pop' },
  { id: 'st-70', name: 'Radio 105 (Italy)', tier: 'National', audienceReach: 4500000, genreFocus: [Genre.POP, Genre.ELECTRONIC], minStreamsRequired: 5000000, country: 'Italy', format: 'CHR/Pop' },
  { id: 'st-71', name: 'Antenne Bayern', tier: 'National', audienceReach: 5800000, genreFocus: [Genre.POP, Genre.ROCK], minStreamsRequired: 7000000, country: 'Germany', format: 'CHR/Pop' },
  { id: 'st-72', name: 'Globo Radio (Global)', tier: 'Global', audienceReach: 12000000, genreFocus: [Genre.LATIN, Genre.POP], minStreamsRequired: 25000000, country: 'Brazil', format: 'Rhythmic' },
  { id: 'st-73', name: 'Skyrock FM', tier: 'National', audienceReach: 3900000, genreFocus: [Genre.RAP, Genre.RB], minStreamsRequired: 4000000, country: 'France', format: 'Urban' },
  { id: 'st-74', name: 'KIIS Global Syndicate', tier: 'Global', audienceReach: 15000000, genreFocus: [Genre.POP, Genre.RAP], minStreamsRequired: 50000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-75', name: 'Capital XTRA Global', tier: 'Global', audienceReach: 11000000, genreFocus: [Genre.RAP, Genre.RB, Genre.AFROBEATS], minStreamsRequired: 35000000, country: 'Global', format: 'Urban' },
  { id: 'st-81', name: 'IHeartRadio National Syndicate', tier: 'Global', audienceReach: 24500000, genreFocus: [Genre.POP, Genre.RAP, Genre.COUNTRY], minStreamsRequired: 20000000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-82', name: 'Capital FM Global', tier: 'Global', audienceReach: 18200000, genreFocus: [Genre.POP, Genre.ELECTRONIC], minStreamsRequired: 15000000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-83', name: 'Sway in the Morning (Global)', tier: 'Global', audienceReach: 11500000, genreFocus: [Genre.RAP], minStreamsRequired: 5000000, country: 'Global', format: 'Urban' },
  { id: 'st-84', name: 'Billboard Heatwaves Radio', tier: 'Global', audienceReach: 13200000, genreFocus: [Genre.POP, Genre.RAP, Genre.LATIN], minStreamsRequired: 8000000, country: 'Global', format: 'Rhythmic' },
  { id: 'st-85', name: 'K-Pop Worldwide Feed', tier: 'Global', audienceReach: 9500000, genreFocus: [Genre.KPOP, Genre.POP], minStreamsRequired: 10000000, country: 'South Korea', format: 'CHR/Pop' },
  { id: 'st-86', name: 'Los 40 (Global Latin Feed)', tier: 'Global', audienceReach: 21000000, genreFocus: [Genre.LATIN, Genre.POP], minStreamsRequired: 15000000, country: 'Global', format: 'Rhythmic' },
  { id: 'st-87', name: 'Radio 1Xtra (Global Urban)', tier: 'Global', audienceReach: 12500000, genreFocus: [Genre.RAP, Genre.RB, Genre.AFROBEATS], minStreamsRequired: 12000000, country: 'Global', format: 'Urban' },
  { id: 'st-88', name: 'Power 106 FM', tier: 'National', audienceReach: 4200000, genreFocus: [Genre.RAP, Genre.RB, Genre.POP], minStreamsRequired: 8000000, country: 'USA', format: 'Urban' },
  { id: 'st-89', name: 'B96 Chicago', tier: 'National', audienceReach: 3800000, genreFocus: [Genre.POP], minStreamsRequired: 7500000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-90', name: '106.1 KISS FM (Seattle)', tier: 'National', audienceReach: 3200000, genreFocus: [Genre.POP], minStreamsRequired: 6000000, country: 'USA', format: 'CHR/Pop' },
  { id: 'st-91', name: 'Hits Radio UK', tier: 'National', audienceReach: 5500000, genreFocus: [Genre.POP], minStreamsRequired: 9000000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-92', name: 'CADA (Australia)', tier: 'National', audienceReach: 2800000, genreFocus: [Genre.RAP, Genre.RB, Genre.POP], minStreamsRequired: 4500000, country: 'Australia', format: 'Rhythmic' },
  { id: 'st-93', name: 'Radio NRJ Global Hits', tier: 'Global', audienceReach: 14500000, genreFocus: [Genre.POP, Genre.ELECTRONIC, Genre.RAP], minStreamsRequired: 25000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-94', name: 'IHeartRadio Top Hits', tier: 'Global', audienceReach: 35000000, genreFocus: [Genre.POP, Genre.RAP, Genre.COUNTRY, Genre.RB, Genre.ROCK], minStreamsRequired: 80000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-95', name: 'MTV Radio Worldwide', tier: 'Global', audienceReach: 28000000, genreFocus: [Genre.POP, Genre.RAP, Genre.ROCK, Genre.LATIN], minStreamsRequired: 65000000, country: 'Global', format: 'CHR/Pop' },
  { id: 'st-96', name: 'BBC Radio 1 (A-List)', tier: 'Global', audienceReach: 12000000, genreFocus: [Genre.POP, Genre.RAP, Genre.ROCK, Genre.ELECTRONIC], minStreamsRequired: 40000000, country: 'UK', format: 'CHR/Pop' },
  
  // UK R&B and Pop Stations
  { id: 'st-uk-01', name: 'Capital XTRA R&B (London)', tier: 'Regional', audienceReach: 140000, genreFocus: [Genre.RB, Genre.POP], minStreamsRequired: 75000, country: 'UK', format: 'Urban' },
  { id: 'st-uk-02', name: 'Mi-Soul Radio London', tier: 'Independent', audienceReach: 18000, genreFocus: [Genre.RB, Genre.POP], minStreamsRequired: 15000, country: 'UK', format: 'Urban' },
  { id: 'st-uk-03', name: 'Rinse FM UK', tier: 'Regional', audienceReach: 95000, genreFocus: [Genre.RB, Genre.POP], minStreamsRequired: 60000, country: 'UK', format: 'Rhythmic' },
  { id: 'st-uk-04', name: 'Kiss Fresh UK', tier: 'National', audienceReach: 1650000, genreFocus: [Genre.POP, Genre.RB], minStreamsRequired: 1200000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-uk-05', name: 'Capital Dance & Pop UK', tier: 'National', audienceReach: 2400000, genreFocus: [Genre.POP, Genre.RB], minStreamsRequired: 1800000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-uk-06', name: 'BBC Radio 1Xtra R&B Sessions', tier: 'National', audienceReach: 1950000, genreFocus: [Genre.RB, Genre.POP], minStreamsRequired: 2200000, country: 'UK', format: 'Urban' },
  { id: 'st-uk-07', name: 'Colourful Radio UK', tier: 'Independent', audienceReach: 9500, genreFocus: [Genre.RB, Genre.POP], minStreamsRequired: 8000, country: 'UK', format: 'Urban' },
  { id: 'st-uk-08', name: 'Smooth Radio UK (Soul & Pop)', tier: 'National', audienceReach: 3200000, genreFocus: [Genre.POP, Genre.RB], minStreamsRequired: 2500000, country: 'UK', format: 'AC' },
  { id: 'st-uk-09', name: 'Virgin Radio UK (Pop Hits)', tier: 'National', audienceReach: 2100000, genreFocus: [Genre.POP], minStreamsRequired: 1600000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-uk-10', name: 'Hits Radio Pride & Pop (UK)', tier: 'Regional', audienceReach: 110000, genreFocus: [Genre.POP, Genre.RB], minStreamsRequired: 90000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-uk-11', name: 'Solar Radio UK (Classic R&B)', tier: 'Independent', audienceReach: 14000, genreFocus: [Genre.RB], minStreamsRequired: 10000, country: 'UK', format: 'Urban' },
  { id: 'st-uk-12', name: 'BBC Radio 1 Pop Anthems', tier: 'Global', audienceReach: 8200000, genreFocus: [Genre.POP, Genre.RB], minStreamsRequired: 16000000, country: 'UK', format: 'CHR/Pop' },
  { id: 'st-uk-13', name: 'Capital UK R&B Hype Network', tier: 'Global', audienceReach: 7400000, genreFocus: [Genre.RB, Genre.POP], minStreamsRequired: 14000000, country: 'UK', format: 'Rhythmic' },
];

export const TOUR_VENUES: Record<TourType, TourVenue[]> = {
  [TourType.BARS_CLUBS]: [
    { id: 'v-b1', name: 'The Roxy Theatre', city: 'Inglewood, CA', capacity: 500, cost: 800, tiers: [{ name: 'GA', capacity: 500 }] },
    { id: 'v-b2', name: 'Troubadour', city: 'Inglewood, CA', capacity: 500, cost: 900, tiers: [{ name: 'GA', capacity: 400 }, { name: 'VIP', capacity: 100 }] },
    { id: 'v-b3', name: 'Bowery Ballroom', city: 'New York, NY', capacity: 575, cost: 1200, tiers: [{ name: 'Floor', capacity: 400 }, { name: 'Balcony', capacity: 175 }] },
    { id: 'v-b4', name: 'King Tut\'s Wah Wah Hut', city: 'London, UK', capacity: 300, cost: 500, tiers: [{ name: 'GA', capacity: 300 }] },
    { id: 'v-b5', name: 'The Crocodile', city: 'Seattle, WA', capacity: 750, cost: 1500, tiers: [{ name: 'Floor', capacity: 600 }, { name: 'Bar', capacity: 150 }] },
    { id: 'v-b6', name: 'The Echo', city: 'Inglewood, CA', capacity: 350, cost: 700, tiers: [{ name: 'GA', capacity: 350 }] },
    { id: 'v-b7', name: 'Schubas Tavern', city: 'Chicago, IL', capacity: 200, cost: 600, tiers: [{ name: 'Main', capacity: 200 }] },
    { id: 'v-b8', name: 'The Windmill', city: 'London, UK', capacity: 150, cost: 400, tiers: [{ name: 'Pit', capacity: 150 }] },
    { id: 'v-b9', name: 'Largo', city: 'Inglewood, CA', capacity: 280, cost: 1100, tiers: [{ name: 'Seating', capacity: 280 }] },
    { id: 'v-b10', name: 'Moe\'s Tavern', city: 'Chicago, IL', capacity: 120, cost: 300, tiers: [{ name: 'GA', capacity: 120 }] },
    { id: 'v-b11', name: 'The Bitter End', city: 'New York, NY', capacity: 230, cost: 550, tiers: [{ name: 'GA', capacity: 230 }] },
    { id: 'v-b12', name: 'Viper Room', city: 'Los Angeles, CA', capacity: 250, cost: 650, tiers: [{ name: 'GA', capacity: 250 }] },
    { id: 'v-b13', name: 'Whisky a Go Go', city: 'Los Angeles, CA', capacity: 500, cost: 1000, tiers: [{ name: 'GA', capacity: 400 }, { name: 'Balcony', capacity: 100 }] },
    { id: 'v-b14', name: 'Subterranean', city: 'Chicago, IL', capacity: 400, cost: 750, tiers: [{ name: 'Main', capacity: 300 }, { name: 'Balcony', capacity: 100 }] },
    { id: 'v-b15', name: 'The Masquerade (Hell)', city: 'Atlanta, GA', capacity: 550, cost: 1100, tiers: [{ name: 'GA', capacity: 550 }] },
    { id: 'v-b16', name: 'The Sinclair', city: 'Boston, MA', capacity: 525, cost: 1150, tiers: [{ name: 'GA Floor', capacity: 400 }, { name: 'Balcony', capacity: 125 }] },
    { id: 'v-b17', name: 'The 100 Club', city: 'London, UK', capacity: 350, cost: 800, tiers: [{ name: 'GA', capacity: 350 }] },
    { id: 'v-b18', name: 'Antone\'s Nightclub', city: 'Austin, TX', capacity: 450, cost: 950, tiers: [{ name: 'GA', capacity: 450 }] },
    { id: 'v-b19', name: 'The Dublin Castle', city: 'London, UK', capacity: 200, cost: 450, tiers: [{ name: 'GA', capacity: 200 }] },
    { id: 'v-b20', name: 'Neumos', city: 'Seattle, WA', capacity: 650, cost: 1300, tiers: [{ name: 'Floor', capacity: 500 }, { name: 'Mezzanine', capacity: 150 }] },
    { id: 'v-b21', name: 'Whelan\'s', city: 'Dublin, IE', capacity: 450, cost: 900, tiers: [{ name: 'GA', capacity: 450 }] },
    { id: 'v-b22', name: 'Smalls Jazz Club', city: 'New York, NY', capacity: 130, cost: 350, tiers: [{ name: 'GA', capacity: 130 }] },
    { id: 'v-b23', name: 'Bimbo\'s 365 Club', city: 'San Francisco, CA', capacity: 685, cost: 1400, tiers: [{ name: 'Floor', capacity: 500 }, { name: 'Seating', capacity: 185 }] },
    { id: 'v-b24', name: 'The Garage', city: 'London, UK', capacity: 600, cost: 1250, tiers: [{ name: 'GA', capacity: 600 }] },
    { id: 'v-b25', name: 'Stubb\'s Indoor', city: 'Austin, TX', capacity: 250, cost: 600, tiers: [{ name: 'GA', capacity: 250 }] },
    { id: 'v-b26', name: 'First Avenue Entry', city: 'Minneapolis, MN', capacity: 250, cost: 500, tiers: [{ name: 'GA', capacity: 250 }] },
    { id: 'v-b27', name: 'The Casbah', city: 'San Diego, CA', capacity: 200, cost: 450, tiers: [{ name: 'GA', capacity: 200 }] },
    { id: 'v-b28', name: 'The Saint', city: 'Asbury Park, NJ', capacity: 175, cost: 400, tiers: [{ name: 'GA', capacity: 175 }] },
    { id: 'v-b29', name: 'Empty Bottle', city: 'Chicago, IL', capacity: 400, cost: 800, tiers: [{ name: 'GA', capacity: 400 }] },
    { id: 'v-b30', name: 'Chain Reaction', city: 'Anaheim, CA', capacity: 250, cost: 500, tiers: [{ name: 'GA', capacity: 250 }] },
    { id: 'v-b31', name: 'The Horseshoe Tavern', city: 'Toronto, ON', capacity: 400, cost: 850, tiers: [{ name: 'GA', capacity: 400 }] },
    { id: 'v-b32', name: 'The Leadmill', city: 'Sheffield, UK', capacity: 900, cost: 1800, tiers: [{ name: 'Floor', capacity: 900 }] },
    { id: 'v-b33', name: 'Velvet Underground', city: 'Toronto, ON', capacity: 400, cost: 800, tiers: [{ name: 'GA', capacity: 400 }] },
    { id: 'v-b34', name: 'Baby\'s All Right', city: 'Brooklyn, NY', capacity: 280, cost: 650, tiers: [{ name: 'GA', capacity: 280 }] },
    { id: 'v-b35', name: 'Soda Bar', city: 'San Diego, CA', capacity: 230, cost: 500, tiers: [{ name: 'GA', capacity: 230 }] },
    { id: 'v-b36', name: 'The Parish', city: 'Austin, TX', capacity: 450, cost: 950, tiers: [{ name: 'GA', capacity: 450 }] },
    { id: 'v-b37', name: 'Lash', city: 'Los Angeles, CA', capacity: 150, cost: 350, tiers: [{ name: 'GA', capacity: 150 }] },
    { id: 'v-b38', name: 'The Moth Club', city: 'London, UK', capacity: 300, cost: 700, tiers: [{ name: 'GA', capacity: 300 }] },
    { id: 'v-b39', name: 'The Mercury Lounge', city: 'New York, NY', capacity: 250, cost: 600, tiers: [{ name: 'GA', capacity: 250 }] },
    { id: 'v-b40', name: 'Elysian Theater', city: 'Los Angeles, CA', capacity: 280, cost: 650, tiers: [{ name: 'GA', capacity: 280 }] },
  ],
  [TourType.MINI_TOUR]: [
    { id: 'v-m1', name: 'First Avenue', city: 'Minneapolis, MN', capacity: 1550, cost: 4500, tiers: [{ name: 'Floor', capacity: 1200 }, { name: 'Balcony', capacity: 350 }] },
    { id: 'v-m2', name: 'The Fillmore', city: 'San Francisco, CA', capacity: 1315, cost: 4000, tiers: [{ name: 'GA', capacity: 1315 }] },
    { id: 'v-m3', name: 'Webster Hall', city: 'New York, NY', capacity: 1500, cost: 5000, tiers: [{ name: 'Ballroom', capacity: 1500 }] },
    { id: 'v-m4', name: 'KOKO', city: 'London, UK', capacity: 1410, cost: 4800, tiers: [{ name: 'Main', capacity: 1000 }, { name: 'Mezz', capacity: 410 }] },
    { id: 'v-m5', name: 'Paradiso', city: 'Amsterdam, NL', capacity: 1500, cost: 4200, tiers: [{ name: 'Hall', capacity: 1500 }] },
    { id: 'v-m6', name: 'Brooklyn Steel', city: 'New York, NY', capacity: 1800, cost: 5500, tiers: [{ name: 'GA', capacity: 1800 }] },
    { id: 'v-m7', name: 'Riviera Theatre', city: 'Chicago, IL', capacity: 2500, cost: 6000, tiers: [{ name: 'Floor', capacity: 1500 }, { name: 'Mezz', capacity: 1000 }] },
    { id: 'v-m8', name: 'The Fonda Theatre', city: 'Inglewood, CA', capacity: 1200, cost: 3800, tiers: [{ name: 'GA', capacity: 1200 }] },
    { id: 'v-m9', name: 'Electric Ballroom', city: 'London, UK', capacity: 1500, cost: 4400, tiers: [{ name: 'Floor', capacity: 1500 }] },
    { id: 'v-m10', name: 'Terminal 5', city: 'New York, NY', capacity: 3000, cost: 7500, tiers: [{ name: 'Level 1', capacity: 1500 }, { name: 'Level 2', capacity: 750 }, { name: 'Level 3', capacity: 750 }] },
    { id: 'v-m11', name: 'The Orange Peel', city: 'Atlanta, GA', capacity: 1050, cost: 3500, tiers: [{ name: 'GA', capacity: 1050 }] },
    { id: 'v-m12', name: '9:30 Club', city: 'Washington, DC', capacity: 1200, cost: 4200, tiers: [{ name: 'Floor', capacity: 900 }, { name: 'Balcony', capacity: 300 }] },
    { id: 'v-m13', name: 'The Metro', city: 'Chicago, IL', capacity: 1100, cost: 3900, tiers: [{ name: 'Floor', capacity: 800 }, { name: 'Balcony', capacity: 300 }] },
    { id: 'v-m14', name: 'Electric Brixton', city: 'London, UK', capacity: 1780, cost: 5200, tiers: [{ name: 'GA Standing', capacity: 1780 }] },
    { id: 'v-m15', name: 'Paradise Rock Club', city: 'Boston, MA', capacity: 933, cost: 3200, tiers: [{ name: 'Floor', capacity: 700 }, { name: 'Balcony', capacity: 233 }] },
    { id: 'v-m16', name: 'The Danforth Music Hall', city: 'Toronto, ON', capacity: 1500, cost: 4600, tiers: [{ name: 'Floor', capacity: 1000 }, { name: 'Mezzanine', capacity: 500 }] },
    { id: 'v-m17', name: 'The Showbox', city: 'Seattle, WA', capacity: 1150, cost: 3600, tiers: [{ name: 'GA', capacity: 1150 }] },
    { id: 'v-m18', name: 'Stubb\'s Waller Creek Amphitheater', city: 'Austin, TX', capacity: 2200, cost: 5800, tiers: [{ name: 'GA Floor', capacity: 2200 }] },
    { id: 'v-m19', name: 'The Vic Theatre', city: 'Chicago, IL', capacity: 1400, cost: 4300, tiers: [{ name: 'Floor', capacity: 800 }, { name: 'Balcony', capacity: 600 }] },
    { id: 'v-m20', name: 'Emo\'s', city: 'Austin, TX', capacity: 1700, cost: 4900, tiers: [{ name: 'GA', capacity: 1700 }] },
    { id: 'v-m21', name: 'The Ritz', city: 'Manchester, UK', capacity: 1500, cost: 4500, tiers: [{ name: 'GA Floor', capacity: 1500 }] },
    { id: 'v-m22', name: 'Le Bataclan', city: 'Paris, FR', capacity: 1500, cost: 4800, tiers: [{ name: 'Standing', capacity: 1100 }, { name: 'Balcony', capacity: 400 }] },
    { id: 'v-m23', name: 'Irving Plaza', city: 'New York, NY', capacity: 1025, cost: 3500, tiers: [{ name: 'GA', capacity: 1025 }] },
    { id: 'v-m24', name: 'Melkweg', city: 'Amsterdam, NL', capacity: 1500, cost: 4400, tiers: [{ name: 'The Max', capacity: 1500 }] },
    { id: 'v-m25', name: 'Saint Andrew\'s Hall', city: 'Minneapolis, MN', capacity: 1000, cost: 3300, tiers: [{ name: 'Main Floor', capacity: 1000 }] },
    { id: 'v-m26', name: 'The Pageant', city: 'St. Louis, MO', capacity: 2300, cost: 5500, tiers: [{ name: 'GA Floor', capacity: 1500 }, { name: 'Balcony', capacity: 800 }] },
    { id: 'v-m27', name: 'Newport Music Hall', city: 'Columbus, OH', capacity: 1700, cost: 4500, tiers: [{ name: 'GA Floor', capacity: 1200 }, { name: 'Balcony', capacity: 500 }] },
    { id: 'v-m28', name: 'Commodore Ballroom', city: 'Vancouver, BC', capacity: 1000, cost: 3300, tiers: [{ name: 'GA Floor', capacity: 1000 }] },
    { id: 'v-m29', name: 'O2 Ritz', city: 'Manchester, UK', capacity: 1500, cost: 4400, tiers: [{ name: 'GA Floor', capacity: 1500 }] },
    { id: 'v-m30', name: 'The Triffid', city: 'Brisbane, AU', capacity: 800, cost: 2600, tiers: [{ name: 'Main Room', capacity: 800 }] },
    { id: 'v-m31', name: 'The Belasco', city: 'Los Angeles, CA', capacity: 1500, cost: 4300, tiers: [{ name: 'Floor', capacity: 1000 }, { name: 'Balcony', capacity: 500 }] },
    { id: 'v-m32', name: 'House of Blues', city: 'Boston, MA', capacity: 2200, cost: 5800, tiers: [{ name: 'GA', capacity: 2200 }] },
    { id: 'v-m33', name: 'Gothic Theatre', city: 'Denver, CO', capacity: 1100, cost: 3500, tiers: [{ name: 'Floor', capacity: 800 }, { name: 'Balcony', capacity: 300 }] },
    { id: 'v-m34', name: 'The Phoenix Concert Theatre', city: 'Toronto, ON', capacity: 1350, cost: 4100, tiers: [{ name: 'Main Floor', capacity: 1350 }] },
    { id: 'v-m35', name: 'The Masquerade (Heaven)', city: 'Atlanta, GA', capacity: 1400, cost: 4200, tiers: [{ name: 'GA', capacity: 1400 }] },
    { id: 'v-m36', name: 'The Ritz Ybor', city: 'Tampa, FL', capacity: 1500, cost: 4400, tiers: [{ name: 'GA', capacity: 1500 }] },
    { id: 'v-m37', name: 'The Independent', city: 'San Francisco, CA', capacity: 500, cost: 1900, tiers: [{ name: 'GA', capacity: 500 }] },
    { id: 'v-m38', name: 'The Junction', city: 'Cambridge, UK', capacity: 850, cost: 2800, tiers: [{ name: 'GA', capacity: 850 }] },
    { id: 'v-m39', name: 'Albert Hall', city: 'Manchester, UK', capacity: 1800, cost: 5000, tiers: [{ name: 'Floor', capacity: 1000 }, { name: 'Balcony', capacity: 800 }] },
    { id: 'v-m40', name: 'The Gov', city: 'Adelaide, AU', capacity: 800, cost: 2500, tiers: [{ name: 'GA', capacity: 800 }] },
  ],
  [TourType.THEATER_TOUR]: [
    { id: 'v-t1', name: 'Radio City Music Hall', city: 'New York, NY', capacity: 6015, cost: 25000, tiers: [{ name: 'Orchestra', capacity: 3000 }, { name: 'Mezz', capacity: 3015 }] },
    { id: 'v-t2', name: 'The Wiltern', city: 'Inglewood, CA', capacity: 4000, cost: 18000, tiers: [{ name: 'Floor', capacity: 2500 }, { name: 'Loge', capacity: 1500 }] },
    { id: 'v-t3', name: 'Royal Albert Hall', city: 'London, UK', capacity: 5272, cost: 35000, tiers: [{ name: 'Arena', capacity: 1200 }, { name: 'Stalls', capacity: 1500 }, { name: 'Gallery', capacity: 2572 }] },
    { id: 'v-t4', name: 'Chicago Theatre', city: 'Chicago, IL', capacity: 3600, cost: 15000, tiers: [{ name: 'Main', capacity: 2000 }, { name: 'Balcony', capacity: 1600 }] },
    { id: 'v-t5', name: 'Beacon Theatre', city: 'New York, NY', capacity: 2894, cost: 12000, tiers: [{ name: 'Orch', capacity: 1500 }, { name: 'Upper', capacity: 1394 }] },
    { id: 'v-t6', name: 'Hollywood Palladium', city: 'Inglewood, CA', capacity: 3800, cost: 22000, tiers: [{ name: 'GA Floor', capacity: 3800 }] },
    { id: 'v-t7', name: 'Eventim Apollo', city: 'London, UK', capacity: 5039, cost: 28000, tiers: [{ name: 'Stalls', capacity: 3000 }, { name: 'Circle', capacity: 2039 }] },
    { id: 'v-t8', name: 'Teatro Colón', city: 'Austin, TX', capacity: 2480, cost: 20000, tiers: [{ name: 'Orchestra', capacity: 1000 }, { name: 'Boxes', capacity: 1480 }] },
    { id: 'v-t9', name: 'Ryman Auditorium', city: 'Nashville, TN', capacity: 2362, cost: 14000, tiers: [{ name: 'Main', capacity: 1100 }, { name: 'Balcony', capacity: 1262 }] },
    { id: 'v-t10', name: 'The Anthem', city: 'Washington, DC', capacity: 6000, cost: 30000, tiers: [{ name: 'Floor', capacity: 3000 }, { name: 'Tier 2', capacity: 1500 }, { name: 'Tier 3', capacity: 1500 }] },
    { id: 'v-t11', name: 'Fox Theatre', city: 'Atlanta, GA', capacity: 4665, cost: 22000, tiers: [{ name: 'Orchestra', capacity: 2600 }, { name: 'Balcony', capacity: 2065 }] },
    { id: 'v-t12', name: 'The Greek Theatre', city: 'Los Angeles, CA', capacity: 5900, cost: 32000, tiers: [{ name: 'Section A', capacity: 2000 }, { name: 'Section B', capacity: 2500 }, { name: 'Lawn', capacity: 1400 }] },
    { id: 'v-t13', name: 'Orpheum Theatre', city: 'Minneapolis, MN', capacity: 2600, cost: 13000, tiers: [{ name: 'Main Floor', capacity: 1400 }, { name: 'Balcony', capacity: 1200 }] },
    { id: 'v-t14', name: 'Kings Theatre', city: 'New York, NY', capacity: 3000, cost: 16000, tiers: [{ name: 'Orchestra', capacity: 1800 }, { name: 'Mezzanine', capacity: 1200 }] },
    { id: 'v-t15', name: 'L\'Olympia', city: 'Paris, FR', capacity: 2824, cost: 15000, tiers: [{ name: 'Orchestra', capacity: 1800 }, { name: 'Balcony', capacity: 1024 }] },
    { id: 'v-t16', name: 'London Palladium', city: 'London, UK', capacity: 2286, cost: 12500, tiers: [{ name: 'Stalls', capacity: 1200 }, { name: 'Royal Circle', capacity: 1086 }] },
    { id: 'v-t17', name: 'The Warfield', city: 'San Francisco, CA', capacity: 2300, cost: 13500, tiers: [{ name: 'Main Floor', capacity: 1300 }, { name: 'Balcony', capacity: 1000 }] },
    { id: 'v-t18', name: 'Massey Hall', city: 'Toronto, ON', capacity: 2750, cost: 14500, tiers: [{ name: 'Floor', capacity: 1200 }, { name: 'Balconies', capacity: 1550 }] },
    { id: 'v-t19', name: 'Cadillac Palace Theatre', city: 'Chicago, IL', capacity: 2344, cost: 12800, tiers: [{ name: 'Main Floor', capacity: 1200 }, { name: 'Balcony', capacity: 1144 }] },
    { id: 'v-t20', name: 'The Fillmore Detroit', city: 'Minneapolis, MN', capacity: 2900, cost: 15000, tiers: [{ name: 'Main Floor', capacity: 1800 }, { name: 'Mezzanine', capacity: 1100 }] },
    { id: 'v-t21', name: 'Paramount Theatre', city: 'Seattle, WA', capacity: 2807, cost: 14000, tiers: [{ name: 'Main Floor', capacity: 1500 }, { name: 'Balcony', capacity: 1307 }] },
    { id: 'v-t22', name: 'The Moore Theatre', city: 'Seattle, WA', capacity: 1800, cost: 10000, tiers: [{ name: 'Main Floor', capacity: 1000 }, { name: 'Balcony', capacity: 800 }] },
    { id: 'v-t23', name: 'ACL Live at The Moody Theater', city: 'Austin, TX', capacity: 2750, cost: 16000, tiers: [{ name: 'Floor', capacity: 1000 }, { name: 'Mezzanine', capacity: 1000 }, { name: 'Balcony', capacity: 750 }] },
    { id: 'v-t24', name: 'The Met Philadelphia', city: 'Philadelphia, PA', capacity: 3400, cost: 17500, tiers: [{ name: 'Orchestra', capacity: 1800 }, { name: 'Loge & Mezz', capacity: 1600 }] },
    { id: 'v-t25', name: 'Auditorium Theatre', city: 'Chicago, IL', capacity: 3877, cost: 19000, tiers: [{ name: 'Main Floor', capacity: 2000 }, { name: 'Balconies', capacity: 1877 }] },
    { id: 'v-t26', name: 'The Fillmore Philadelphia', city: 'Philadelphia, PA', capacity: 2500, cost: 13000, tiers: [{ name: 'GA Floor', capacity: 1800 }, { name: 'Balcony', capacity: 700 }] },
    { id: 'v-t27', name: 'The Chicago Theatre', city: 'Chicago, IL', capacity: 3600, cost: 18500, tiers: [{ name: 'Main', capacity: 2000 }, { name: 'Balcony', capacity: 1600 }] },
    { id: 'v-t28', name: 'Beacon Theatre', city: 'New York, NY', capacity: 2894, cost: 15500, tiers: [{ name: 'Orchestra', capacity: 1500 }, { name: 'Balcony', capacity: 1394 }] },
    { id: 'v-t29', name: 'Shrine Auditorium', city: 'Los Angeles, CA', capacity: 6300, cost: 32000, tiers: [{ name: 'Orchestra', capacity: 3000 }, { name: 'Balcony', capacity: 3300 }] },
    { id: 'v-t30', name: 'The Wiltern', city: 'Los Angeles, CA', capacity: 1850, cost: 11000, tiers: [{ name: 'GA Floor', capacity: 1200 }, { name: 'Mezzanine', capacity: 650 }] },
    { id: 'v-t31', name: 'The Fox Theatre', city: 'Oakland, CA', capacity: 2800, cost: 14000, tiers: [{ name: 'Orchestra', capacity: 1500 }, { name: 'Balcony', capacity: 1300 }] },
    { id: 'v-t32', name: 'Royal Albert Hall', city: 'London, UK', capacity: 5272, cost: 29000, tiers: [{ name: 'Arena Floor', capacity: 1200 }, { name: 'Stalls', capacity: 1500 }, { name: 'Gallery', capacity: 2572 }] },
    { id: 'v-t33', name: 'Hammersmith Apollo', city: 'London, UK', capacity: 5039, cost: 27000, tiers: [{ name: 'Stalls', capacity: 3000 }, { name: 'Circle', capacity: 2039 }] },
    { id: 'v-t34', name: 'Red Rocks Amphitheatre', city: 'Morrison, CO', capacity: 9525, cost: 46000, tiers: [{ name: 'Reserved', capacity: 5000 }, { name: 'GA', capacity: 4525 }] },
    { id: 'v-t35', name: 'Greek Theatre Berkeley', city: 'Berkeley, CA', capacity: 8500, cost: 41000, tiers: [{ name: 'Reserved', capacity: 4000 }, { name: 'Lawn', capacity: 4500 }] },
    { id: 'v-t36', name: 'Hollywood Bowl', city: 'Los Angeles, CA', capacity: 17500, cost: 86000, tiers: [{ name: 'Pool Circle', capacity: 1500 }, { name: 'Boxes', capacity: 4000 }, { name: 'Super Seats', capacity: 12000 }] },
    { id: 'v-t37', name: 'Palace Theatre', city: 'St. Paul, MN', capacity: 2500, cost: 12000, tiers: [{ name: 'GA Floor', capacity: 1600 }, { name: 'Balcony', capacity: 900 }] },
    { id: 'v-t38', name: 'O2 Academy Brixton', city: 'London, UK', capacity: 4921, cost: 25500, tiers: [{ name: 'Stalls', capacity: 3000 }, { name: 'Circle', capacity: 1921 }] },
    { id: 'v-t39', name: 'Ancienne Belgique', city: 'Brussels, BE', capacity: 2000, cost: 10500, tiers: [{ name: 'GA Floor', capacity: 2000 }] },
    { id: 'v-t40', name: 'Le Trianon', city: 'Paris, FR', capacity: 1091, cost: 6200, tiers: [{ name: 'Orchestra', capacity: 600 }, { name: 'Balcony', capacity: 491 }] },
  ],
  [TourType.ARENA_TOUR]: [
    { id: 'v-a1', name: 'Madison Square Garden', city: 'New York, NY', capacity: 20789, cost: 180000, tiers: [{ name: 'Floor', capacity: 5000 }, { name: 'Lower', capacity: 8000 }, { name: 'Upper', capacity: 7789 }] },
    { id: 'v-a2', name: 'Crypto.com Arena', city: 'Inglewood, CA', capacity: 19067, cost: 165000, tiers: [{ name: 'Floor', capacity: 4500 }, { name: 'Lower', capacity: 7500 }, { name: 'Upper', capacity: 7067 }] },
    { id: 'v-a3', name: 'The O2 Arena', city: 'London, UK', capacity: 20000, cost: 175000, tiers: [{ name: 'Standing', capacity: 6000 }, { name: 'Seated', capacity: 14000 }] },
    { id: 'v-a4', name: 'United Center', city: 'Chicago, IL', capacity: 23500, cost: 170000, tiers: [{ name: 'Floor', capacity: 5500 }, { name: 'Seating', capacity: 18000 }] },
    { id: 'v-a5', name: 'Accor Arena', city: 'Paris, FR', capacity: 20300, cost: 155000, tiers: [{ name: 'Pit', capacity: 4000 }, { name: 'Bowl', capacity: 16300 }] },
    { id: 'v-a6', name: 'Scotiabank Arena', city: 'Toronto, ON', capacity: 19800, cost: 172000, tiers: [{ name: 'GA Floor', capacity: 5000 }, { name: 'Levels', capacity: 14800 }] },
    { id: 'v-a7', name: 'Barclays Center', city: 'New York, NY', capacity: 19000, cost: 168000, tiers: [{ name: 'Floor', capacity: 4000 }, { name: 'Seating', capacity: 15000 }] },
    { id: 'v-a8', name: 'Rod Laver Arena', city: 'Melbourne, AU', capacity: 14820, cost: 145000, tiers: [{ name: 'Floor', capacity: 4000 }, { name: 'Bowl', capacity: 10820 }] },
    { id: 'v-a9', name: 'The Forum', city: 'Inglewood, CA', capacity: 17500, cost: 150000, tiers: [{ name: 'Floor', capacity: 4500 }, { name: 'Tier 1', capacity: 13000 }] },
    { id: 'v-a10', name: 'AO Arena', city: 'London, UK', capacity: 21000, cost: 185000, tiers: [{ name: 'GA', capacity: 6000 }, { name: 'Reserved', capacity: 15000 }] },
    { id: 'v-a11', name: 'T-Mobile Arena', city: 'Las Vegas, NV', capacity: 20000, cost: 175000, tiers: [{ name: 'Floor', capacity: 5000 }, { name: 'Lower Bowl', capacity: 8000 }, { name: 'Upper Bowl', capacity: 7000 }] },
    { id: 'v-a12', name: 'TD Garden', city: 'Boston, MA', capacity: 19600, cost: 170000, tiers: [{ name: 'GA Floor', capacity: 4500 }, { name: 'Lower Lodge', capacity: 7500 }, { name: 'Balcony', capacity: 7600 }] },
    { id: 'v-a13', name: 'State Farm Arena', city: 'Atlanta, GA', capacity: 21000, cost: 180000, tiers: [{ name: 'Floor', capacity: 5000 }, { name: 'Lower Suite', capacity: 8000 }, { name: 'Upper Deck', capacity: 8000 }] },
    { id: 'v-a14', name: 'American Airlines Center', city: 'Dallas, TX', capacity: 20000, cost: 172000, tiers: [{ name: 'Floor', capacity: 4800 }, { name: 'Lower Level', capacity: 7200 }, { name: 'Upper Level', capacity: 8000 }] },
    { id: 'v-a15', name: 'Toyota Center', city: 'Houston, TX', capacity: 18043, cost: 160000, tiers: [{ name: 'Floor', capacity: 4000 }, { name: 'Lower Bowl', capacity: 7000 }, { name: 'Upper Bowl', capacity: 7043 }] },
    { id: 'v-a16', name: 'Chase Center', city: 'San Francisco, CA', capacity: 18064, cost: 185000, tiers: [{ name: 'GA Standing', capacity: 4500 }, { name: 'Lower Level', capacity: 7500 }, { name: 'Upper Bowl', capacity: 6064 }] },
    { id: 'v-a17', name: 'Climate Pledge Arena', city: 'Seattle, WA', capacity: 17200, cost: 165000, tiers: [{ name: 'Pitch Floor', capacity: 4200 }, { name: 'Lower Pavilion', capacity: 7000 }, { name: 'Upper Pavilion', capacity: 6000 }] },
    { id: 'v-a18', name: 'Bridgestone Arena', city: 'Nashville, TN', capacity: 20000, cost: 170000, tiers: [{ name: 'GA Pit', capacity: 4500 }, { name: 'Lower Bowl', capacity: 8500 }, { name: 'Upper Bowl', capacity: 7000 }] },
    { id: 'v-a19', name: 'Wells Fargo Center', city: 'Philadelphia, PA', capacity: 19500, cost: 168000, tiers: [{ name: 'Floor', capacity: 4500 }, { name: 'Lower Bowl', capacity: 8000 }, { name: 'Upper Bowl', capacity: 7000 }] },
    { id: 'v-a20', name: 'Qudos Bank Arena', city: 'Sydney, AU', capacity: 21000, cost: 175000, tiers: [{ name: 'Floor', capacity: 5000 }, { name: 'Lower Level', capacity: 8000 }, { name: 'Upper Level', capacity: 8000 }] },
    { id: 'v-a21', name: 'Lanxess Arena', city: 'Munich, DE', capacity: 20000, cost: 160000, tiers: [{ name: 'Floor Standing', capacity: 5000 }, { name: 'Lower Ring', capacity: 8000 }, { name: 'Upper Ring', capacity: 7000 }] },
    { id: 'v-a22', name: 'Wembley Arena', city: 'London, UK', capacity: 12500, cost: 120000, tiers: [{ name: 'GA Standing', capacity: 4000 }, { name: 'Seating', capacity: 8500 }] },
    { id: 'v-a23', name: 'Mercedes-Benz Arena', city: 'Berlin, DE', capacity: 17000, cost: 155000, tiers: [{ name: 'Floor Standing', capacity: 4500 }, { name: 'Lower Tier', capacity: 6500 }, { name: 'Upper Tier', capacity: 6000 }] },
    { id: 'v-a24', name: 'Palacio de los Deportes', city: 'Mexico City, MX', capacity: 20000, cost: 150000, tiers: [{ name: 'Pista Standing', capacity: 6000 }, { name: 'Gradas', capacity: 14000 }] },
    { id: 'v-a25', name: 'Olympic Hall', city: 'Seoul, KR', capacity: 15000, cost: 140000, tiers: [{ name: 'Floor Standing', capacity: 4000 }, { name: 'Lower Bowl', capacity: 6000 }, { name: 'Upper Bowl', capacity: 5000 }] },
    { id: 'v-a26', name: 'Crypto.com Arena', city: 'Los Angeles, CA', capacity: 20000, cost: 182000, tiers: [{ name: 'Floor', capacity: 5000 }, { name: 'Lower', capacity: 8000 }, { name: 'Upper', capacity: 7000 }] },
    { id: 'v-a27', name: 'Barclays Center', city: 'Brooklyn, NY', capacity: 19000, cost: 176000, tiers: [{ name: 'Floor', capacity: 4500 }, { name: 'Lower Bowl', capacity: 7500 }, { name: 'Upper Bowl', capacity: 7000 }] },
    { id: 'v-a28', name: 'United Center', city: 'Chicago, IL', capacity: 23500, cost: 196000, tiers: [{ name: 'Floor', capacity: 5500 }, { name: 'Lower Level', capacity: 9000 }, { name: 'Upper Level', capacity: 9000 }] },
    { id: 'v-a29', name: 'Capital One Arena', city: 'Washington, DC', capacity: 20350, cost: 179000, tiers: [{ name: 'Floor', capacity: 4850 }, { name: 'Lower', capacity: 8500 }, { name: 'Upper', capacity: 7000 }] },
    { id: 'v-a30', name: 'Intuit Dome', city: 'Inglewood, CA', capacity: 18000, cost: 186000, tiers: [{ name: 'GA Floor', capacity: 4500 }, { name: 'Lower', capacity: 7000 }, { name: 'Upper', capacity: 6500 }] },
    { id: 'v-a31', name: 'Scotiabank Arena', city: 'Toronto, ON', capacity: 19800, cost: 171000, tiers: [{ name: 'GA Floor', capacity: 4800 }, { name: 'Lower Bowl', capacity: 7500 }, { name: 'Upper Bowl', capacity: 7500 }] },
    { id: 'v-a32', name: 'Utilita Arena Birmingham', city: 'Birmingham, UK', capacity: 15800, cost: 136000, tiers: [{ name: 'Floor', capacity: 4000 }, { name: 'Bowl', capacity: 11800 }] },
    { id: 'v-a33', name: 'Accor Arena', city: 'Paris, FR', capacity: 20300, cost: 176000, tiers: [{ name: 'GA Floor', capacity: 5000 }, { name: 'Lower Suite', capacity: 8000 }, { name: 'Upper Bowl', capacity: 7300 }] },
    { id: 'v-a34', name: 'KSPO Dome', city: 'Seoul, KR', capacity: 15000, cost: 136000, tiers: [{ name: 'Floor Standing', capacity: 4000 }, { name: 'Lower Bowl', capacity: 6000 }, { name: 'Upper Bowl', capacity: 5000 }] },
    { id: 'v-a35', name: 'Saitama Super Arena', city: 'Saitama, JP', capacity: 37000, cost: 251000, tiers: [{ name: 'Arena Standing', capacity: 10000 }, { name: 'Lower Bowl', capacity: 15000 }, { name: 'Upper Bowl', capacity: 12000 }] },
    { id: 'v-a36', name: 'Budokan', city: 'Tokyo, JP', capacity: 14471, cost: 131000, tiers: [{ name: 'Arena', capacity: 3000 }, { name: '1st Floor', capacity: 5000 }, { name: '2nd Floor', capacity: 6471 }] },
    { id: 'v-a37', name: 'Hanns-Martin-Schleyer-Halle', city: 'Stuttgart, DE', capacity: 15500, cost: 131000, tiers: [{ name: 'Floor Standing', capacity: 4500 }, { name: 'Bowl', capacity: 11000 }] },
    { id: 'v-a38', name: 'Ziggo Dome', city: 'Amsterdam, NL', capacity: 17000, cost: 151000, tiers: [{ name: 'Floor Standing', capacity: 5000 }, { name: 'Lower Ring', capacity: 6000 }, { name: 'Upper Ring', capacity: 6000 }] },
    { id: 'v-a39', name: 'Ball Arena', city: 'Denver, CO', capacity: 20000, cost: 171000, tiers: [{ name: 'GA Floor', capacity: 4500 }, { name: 'Lower Bowl', capacity: 8000 }, { name: 'Upper Bowl', capacity: 7500 }] },
    { id: 'v-a40', name: 'PPG Paints Arena', city: 'Pittsburgh, PA', capacity: 19758, cost: 169000, tiers: [{ name: 'Floor', capacity: 4500 }, { name: 'Lower Bowl', capacity: 8000 }, { name: 'Upper Bowl', capacity: 7258 }] },
  ],
  [TourType.STADIUM_TOUR]: [
    { id: 'v-s1', name: 'Wembley Stadium', city: 'London, UK', capacity: 90000, cost: 1200000, tiers: [{ name: 'Standing', capacity: 30000 }, { name: 'Levels', capacity: 60000 }] },
    { id: 'v-s2', name: 'MetLife Stadium', city: 'East Rutherford, NJ', capacity: 82500, cost: 1100000, tiers: [{ name: 'Field', capacity: 25000 }, { name: 'Seating', capacity: 57500 }] },
    { id: 'v-s3', name: 'SoFi Stadium', city: 'Inglewood, CA', capacity: 70240, cost: 1300000, tiers: [{ name: 'Field', capacity: 20000 }, { name: 'Bowls', capacity: 50240 }] },
    { id: 'v-s4', name: 'Nissan Stadium', city: 'Nashville, TN', capacity: 69143, cost: 950000, tiers: [{ name: 'GA Field', capacity: 22000 }, { name: 'Stands', capacity: 47143 }] },
    { id: 'v-s5', name: 'Tokyo Dome', city: 'Tokyo, JP', capacity: 55000, cost: 750000, tiers: [{ name: 'Arena', capacity: 15000 }, { name: 'Seats', capacity: 40000 }] },
    { id: 'v-s6', name: 'Yankee Stadium', city: 'New York, NY', capacity: 54251, cost: 850000, tiers: [{ name: 'Field', capacity: 18000 }, { name: 'Tiers', capacity: 36251 }] },
    { id: 'v-s7', name: 'Camp Nou', city: 'Amsterdam, NL', capacity: 99354, cost: 1500000, tiers: [{ name: 'Pitch', capacity: 30000 }, { name: 'Tribuna', capacity: 69354 }] },
    { id: 'v-s8', name: 'Old Trafford', city: 'London, UK', capacity: 74140, cost: 1050000, tiers: [{ name: 'Field', capacity: 24000 }, { name: 'Stand', capacity: 50140 }] },
    { id: 'v-s9', name: 'AT&T Stadium', city: 'Austin, TX', capacity: 80000, cost: 1250000, tiers: [{ name: 'Field', capacity: 25000 }, { name: 'Levels', capacity: 55000 }] },
    { id: 'v-s10', name: 'Stade de France', city: 'Paris, FR', capacity: 80698, cost: 1150000, tiers: [{ name: 'GA', capacity: 25000 }, { name: 'Seats', capacity: 55698 }] },
    { id: 'v-s11', name: 'Rose Bowl', city: 'Pasadena, CA', capacity: 90888, cost: 1400000, tiers: [{ name: 'Field Standing', capacity: 25000 }, { name: 'Stands', capacity: 65888 }] },
    { id: 'v-s12', name: 'Michigan Stadium', city: 'Minneapolis, MN', capacity: 107601, cost: 1600000, tiers: [{ name: 'Field Standing', capacity: 25000 }, { name: 'Main Bowl', capacity: 82601 }] },
    { id: 'v-s13', name: 'Citi Field', city: 'New York, NY', capacity: 41922, cost: 700000, tiers: [{ name: 'Field', capacity: 12000 }, { name: 'Seating Bowls', capacity: 29922 }] },
    { id: 'v-s14', name: 'Allegiant Stadium', city: 'Las Vegas, NV', capacity: 65000, cost: 1100000, tiers: [{ name: 'Field GA', capacity: 18000 }, { name: 'Lower/Upper Bowl', capacity: 47000 }] },
    { id: 'v-s15', name: 'Mercedes-Benz Stadium', city: 'Atlanta, GA', capacity: 71000, cost: 1150000, tiers: [{ name: 'Field Standing', capacity: 20000 }, { name: 'Lower Tier', capacity: 25000 }, { name: 'Upper Tier', capacity: 26000 }] },
    { id: 'v-s16', name: 'Estádio do Maracanã', city: 'Rio de Janeiro, BR', capacity: 78838, cost: 1200000, tiers: [{ name: 'Pitch Standing', capacity: 25000 }, { name: 'Stands', capacity: 53838 }] },
    { id: 'v-s17', name: 'Allianz Arena', city: 'Munich, DE', capacity: 75000, cost: 1250000, tiers: [{ name: 'Pitch Floor', capacity: 22000 }, { name: 'Spectators', capacity: 53000 }] },
    { id: 'v-s18', name: 'Melbourne Cricket Ground', city: 'Melbourne, AU', capacity: 100024, cost: 1650000, tiers: [{ name: 'Arena Floor', capacity: 30000 }, { name: 'Great Southern Stand', capacity: 70024 }] },
    { id: 'v-s19', name: 'Estadio Azteca', city: 'Mexico City, MX', capacity: 87523, cost: 1350000, tiers: [{ name: 'General Floor', capacity: 25000 }, { name: 'Seated Bleachers', capacity: 62523 }] },
    { id: 'v-s20', name: 'Accor Stadium', city: 'Sydney, AU', capacity: 83500, cost: 1300000, tiers: [{ name: 'Field Standing', capacity: 25000 }, { name: 'Seating Bowl', capacity: 58500 }] },
    { id: 'v-s21', name: 'Gillette Stadium', city: 'Boston, MA', capacity: 65878, cost: 1050000, tiers: [{ name: 'Field Standing', capacity: 18000 }, { name: 'Stands', capacity: 47878 }] },
    { id: 'v-s22', name: 'Hard Rock Stadium', city: 'Miami, FL', capacity: 65326, cost: 1100000, tiers: [{ name: 'Field GA', capacity: 18000 }, { name: 'Lower/Upper Bowl', capacity: 47326 }] },
    { id: 'v-s23', name: 'Stadio Olimpico', city: 'Rome, IT', capacity: 70634, cost: 1120000, tiers: [{ name: 'Pitch Floor', capacity: 20000 }, { name: 'Stands', capacity: 50634 }] },
    { id: 'v-s24', name: 'Estadio Santiago Bernabéu', city: 'Madrid, ES', capacity: 81044, cost: 1300000, tiers: [{ name: 'Pitch Floor', capacity: 24000 }, { name: 'Gradas', capacity: 57044 }] },
    { id: 'v-s25', name: 'FNB Stadium', city: 'Johannesburg, ZA', capacity: 94736, cost: 1450000, tiers: [{ name: 'Field Standing', capacity: 30000 }, { name: 'Grandstands', capacity: 64736 }] },
    { id: 'v-s26', name: 'SoFi Stadium', city: 'Inglewood, CA', capacity: 70000, cost: 1160000, tiers: [{ name: 'Field Standing', capacity: 20000 }, { name: 'Lower Bowl', capacity: 25000 }, { name: 'Upper Bowl', capacity: 25000 }] },
    { id: 'v-s27', name: 'MetLife Stadium', city: 'East Rutherford, NJ', capacity: 82500, cost: 1310000, tiers: [{ name: 'Field GA', capacity: 25000 }, { name: 'Stands', capacity: 57500 }] },
    { id: 'v-s28', name: 'Yankee Stadium', city: 'Bronx, NY', capacity: 46537, cost: 860000, tiers: [{ name: 'Field GA', capacity: 15000 }, { name: 'Seating Bowl', capacity: 31537 }] },
    { id: 'v-s29', name: 'Dodger Stadium', city: 'Los Angeles, CA', capacity: 56000, cost: 960000, tiers: [{ name: 'Field Standing', capacity: 15000 }, { name: 'Stands', capacity: 41000 }] },
    { id: 'v-s30', name: 'Soldier Field', city: 'Chicago, IL', capacity: 61500, cost: 1060000, tiers: [{ name: 'Field', capacity: 18000 }, { name: 'Lower Bowl', capacity: 22000 }, { name: 'Upper Bowl', capacity: 21500 }] },
    { id: 'v-s31', name: 'Red Bull Arena', city: 'Harrison, NJ', capacity: 25000, cost: 460000, tiers: [{ name: 'Pitch Standing', capacity: 8000 }, { name: 'Seating Bowl', capacity: 17000 }] },
    { id: 'v-s32', name: 'Nissan Stadium', city: 'Nashville, TN', capacity: 69143, cost: 1110000, tiers: [{ name: 'Field GA', capacity: 22000 }, { name: 'Stands', capacity: 47143 }] },
    { id: 'v-s33', name: 'Lincoln Financial Field', city: 'Philadelphia, PA', capacity: 67594, cost: 1130000, tiers: [{ name: 'Field', capacity: 18000 }, { name: 'Lower Level', capacity: 25000 }, { name: 'Upper Level', capacity: 24594 }] },
    { id: 'v-s34', name: 'Raymond James Stadium', city: 'Tampa, FL', capacity: 65618, cost: 1090000, tiers: [{ name: 'Field Standing', capacity: 18000 }, { name: 'Seating Bowls', capacity: 47618 }] },
    { id: 'v-s35', name: 'Levi\'s Stadium', city: 'Santa Clara, CA', capacity: 68500, cost: 1160000, tiers: [{ name: 'Field GA', capacity: 18000 }, { name: 'Lower/Upper Bowl', capacity: 50500 }] },
    { id: 'v-s36', name: 'Tottenham Hotspur Stadium', city: 'London, UK', capacity: 62850, cost: 1060000, tiers: [{ name: 'Field Standing', capacity: 18000 }, { name: 'Seating Bowls', capacity: 44850 }] },
    { id: 'v-s37', name: 'Estadio River Plate', city: 'Buenos Aires, AR', capacity: 84567, cost: 1260000, tiers: [{ name: 'Field GA', capacity: 25000 }, { name: 'Stands', capacity: 59567 }] },
    { id: 'v-s38', name: 'Sapporo Dome', city: 'Sapporo, JP', capacity: 53845, cost: 850000, tiers: [{ name: 'Arena Floor', capacity: 12000 }, { name: 'Stands', capacity: 41845 }] },
    { id: 'v-s39', name: 'Nissan Stadium', city: 'Yokohama, JP', capacity: 72327, cost: 1210000, tiers: [{ name: 'Field Standing', capacity: 22000 }, { name: 'Stands', capacity: 50327 }] },
    { id: 'v-s40', name: 'San Siro', city: 'Milan, IT', capacity: 80018, cost: 1250000, tiers: [{ name: 'Field Standing', capacity: 25000 }, { name: 'Stands', capacity: 55018 }] },
  ],
};

export interface GrammyCategoryDef {
  id: string;
  name: string;
  type: 'Album' | 'Song' | 'Artist';
  genre: Genre | 'General';
  minStreams: number;
}
export const GRAMMY_CATEGORIES: GrammyCategoryDef[] = [
  { id: 'aoty', name: 'Album of the Year', type: 'Album', genre: 'General', minStreams: 500000000 },
  { id: 'roty', name: 'Record of the Year', type: 'Song', genre: 'General', minStreams: 150000000 },
  { id: 'soty', name: 'Song of the Year', type: 'Song', genre: 'General', minStreams: 150000000 },
  { id: 'bna', name: 'Best New Artist', type: 'Artist', genre: 'General', minStreams: 100000000 },
  { id: 'music_video', name: 'Best Music Video', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'pop_album', name: 'Best Pop Vocal Album', type: 'Album', genre: Genre.POP, minStreams: 100000000 },
  { id: 'pop_solo', name: 'Best Pop Solo Performance', type: 'Song', genre: Genre.POP, minStreams: 50000000 },
  { id: 'pop_duo', name: 'Best Pop Duo/Group Performance', type: 'Song', genre: Genre.POP, minStreams: 50000000 },
  { id: 'pop_dance', name: 'Best Pop Dance Recording', type: 'Song', genre: Genre.POP, minStreams: 50000000 },
  { id: 'rap_album', name: 'Best Rap Album', type: 'Album', genre: Genre.RAP, minStreams: 100000000 },
  { id: 'rap_perf', name: 'Best Rap Performance', type: 'Song', genre: Genre.RAP, minStreams: 50000000 },
  { id: 'rap_song', name: 'Best Rap Song', type: 'Song', genre: Genre.RAP, minStreams: 50000000 },
  { id: 'rap_melodic', name: 'Best Melodic Rap Performance', type: 'Song', genre: Genre.RAP, minStreams: 50000000 },
  { id: 'rap_collab', name: 'Best Rap Duo or Group Performance / Best Rap Collaboration', type: 'Song', genre: Genre.RAP, minStreams: 50000000 },
  { id: 'african_perf', name: 'Best African Music Performance', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'remix_rec', name: 'Best Remixed Recording (Non-Classical)', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'engineered_album', name: 'Best Engineered Album (Non-Classical)', type: 'Album', genre: 'General', minStreams: 100000000 },
  { id: 'rb_album', name: 'Best R&B Album', type: 'Album', genre: Genre.RB, minStreams: 100000000 },
  { id: 'rb_perf', name: 'Best R&B Performance', type: 'Song', genre: Genre.RB, minStreams: 50000000 },
  { id: 'rb_song', name: 'Best R&B Song', type: 'Song', genre: Genre.RB, minStreams: 50000000 },
  { id: 'rb_prog', name: 'Best Progressive R&B Album', type: 'Album', genre: Genre.RB, minStreams: 100000000 },
  { id: 'rb_trad', name: 'Best Traditional R&B Performance', type: 'Song', genre: Genre.RB, minStreams: 50000000 },
  { id: 'rock_album', name: 'Best Rock Album', type: 'Album', genre: Genre.ROCK, minStreams: 100000000 },
  { id: 'rock_perf', name: 'Best Rock Performance', type: 'Song', genre: Genre.ROCK, minStreams: 50000000 },
  { id: 'rock_song', name: 'Best Rock Song', type: 'Song', genre: Genre.ROCK, minStreams: 50000000 },
  { id: 'alt_album', name: 'Best Alternative Music Album', type: 'Album', genre: Genre.ROCK, minStreams: 100000000 },
  { id: 'alt_perf', name: 'Best Alternative Music Performance', type: 'Song', genre: Genre.ROCK, minStreams: 50000000 },
  { id: 'country_album', name: 'Best Country Album', type: 'Album', genre: Genre.COUNTRY, minStreams: 100000000 },
  { id: 'country_perf', name: 'Best Country Solo Performance', type: 'Song', genre: Genre.COUNTRY, minStreams: 50000000 },
  { id: 'country_duo', name: 'Best Country Duo/Group Performance', type: 'Song', genre: Genre.COUNTRY, minStreams: 50000000 },
  { id: 'country_song', name: 'Best Country Song', type: 'Song', genre: Genre.COUNTRY, minStreams: 50000000 },
  { id: 'dance_album', name: 'Best Dance/Electronic Music Album', type: 'Album', genre: Genre.ELECTRONIC, minStreams: 100000000 },
  { id: 'dance_rec', name: 'Best Dance/Electronic Recording', type: 'Song', genre: Genre.ELECTRONIC, minStreams: 50000000 },
];

export const GRAMMY_LOGO = "https://pbs.twimg.com/media/HAGbMMSaUAASA9k?format=jpg&name=medium";
export const VMA_LOGO = "https://150893825.v2.pressablecdn.com/wp-content/uploads/2025/04/vmas-2025-cbs-tgj.jpg";
export const BBMA_LOGO = "https://cnetlive.com/wp-content/uploads/2024/12/billboard-music-awards-2024.jpg";
export const BRIT_LOGO = "https://tse3.mm.bing.net/th/id/OIP.y30lnVfYiWplL0BRZPOABAHaHa?r=0&rs=1&pid=ImgDetMain&o=7&rm=3";
export const AMA_LOGO = "https://tse3.mm.bing.net/th/id/OIP._hpgWa76VejThCDRxhMfuQAAAA?r=0&rs=1&pid=ImgDetMain&o=7&rm=3";
export const MAMA_LOGO = "https://cdn01.justjared.com/wp-content/uploads/headlines/2022/11/mama-awards-performances-social.jpg";
export const GOLDEN_DISC_LOGO = "https://statik.tempo.co/data/2024/12/03/id_1358813/1358813_720.jpg";

export const MAMA_CATEGORIES: GrammyCategoryDef[] = [
  { id: 'mama_soty', name: 'Song of the Year (Daesang)', type: 'Song', genre: 'General', minStreams: 80000000 },
  { id: 'mama_aoty', name: 'Album of the Year (Daesang)', type: 'Album', genre: 'General', minStreams: 150000000 },
  { id: 'mama_artoty', name: 'Artist of the Year (Daesang)', type: 'Album', genre: 'General', minStreams: 300000000 },
  { id: 'mama_best_group', name: 'Best Group Performance', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'mama_best_dance', name: 'Best Dance Performance', type: 'Song', genre: 'General', minStreams: 40000000 },
  { id: 'mama_fans_choice', name: "Worldwide Fans' Choice Top 10", type: 'Song', genre: 'General', minStreams: 30000000 },
  { id: 'mama_best_mv', name: 'Best Music Video', type: 'Song', genre: 'General', minStreams: 50000000 },
];

export const GOLDEN_DISC_CATEGORIES: GrammyCategoryDef[] = [
  { id: 'gda_digital_daesang', name: 'Digital Daesang (Song of the Year)', type: 'Song', genre: 'General', minStreams: 100000000 },
  { id: 'gda_album_daesang', name: 'Disc Daesang (Album of the Year)', type: 'Album', genre: 'General', minStreams: 200000000 },
  { id: 'gda_digital_bonsang', name: 'Digital Song Bonsang', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'gda_disc_bonsang', name: 'Album Division Bonsang', type: 'Album', genre: 'General', minStreams: 100000000 },
  { id: 'gda_rookie', name: 'Rookie Artist of the Year', type: 'Song', genre: 'General', minStreams: 30000000 },
  { id: 'gda_most_popular', name: 'Most Popular Artist Award', type: 'Album', genre: 'General', minStreams: 80000000 },
];

export const VMA_CATEGORIES: GrammyCategoryDef[] = [
  { id: 'voty', name: 'Video of the Year', type: 'Song', genre: 'General', minStreams: 250000000 },
  { id: 'aoty_vma', name: 'Artist of the Year', type: 'Album', genre: 'General', minStreams: 500000000 },
  { id: 'soty_vma', name: 'Song of the Year', type: 'Song', genre: 'General', minStreams: 150000000 },
  { id: 'bna_vma', name: 'Best New Artist', type: 'Album', genre: 'General', minStreams: 100000000 },
  { id: 'pop_vma', name: 'Best Pop', type: 'Song', genre: Genre.POP, minStreams: 50000000 },
  { id: 'hiphop_vma', name: 'Best Hip-Hop', type: 'Song', genre: Genre.RAP, minStreams: 50000000 },
  { id: 'rb_vma', name: 'Best R&B', type: 'Song', genre: Genre.RB, minStreams: 50000000 },
  { id: 'rock_vma', name: 'Best Rock', type: 'Song', genre: Genre.ROCK, minStreams: 50000000 },
  { id: 'alt_vma', name: 'Best Alternative', type: 'Song', genre: Genre.ROCK, minStreams: 50000000 },
  { id: 'dance_vma', name: 'Best Electronic', type: 'Song', genre: Genre.ELECTRONIC, minStreams: 50000000 },
  { id: 'collab_vma', name: 'Best Collaboration', type: 'Song', genre: 'General', minStreams: 100000000 },
  { id: 'kpop_vma', name: 'Best K-Pop', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'latin_vma', name: 'Best Latin', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'afrobeats_vma', name: 'Best Afrobeats', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'video_for_good', name: 'Video for Good', type: 'Song', genre: 'General', minStreams: 25000000 },
  { id: 'song_of_summer', name: 'Song of Summer', type: 'Song', genre: 'General', minStreams: 100000000 },
  { id: 'direction_vma', name: 'Best Direction', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'cinematography_vma', name: 'Best Cinematography', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'choreography_vma', name: 'Best Choreography', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'vfx_vma', name: 'Best Visual Effects', type: 'Song', genre: 'General', minStreams: 50000000 },
  { id: 'editing_vma', name: 'Best Editing', type: 'Song', genre: 'General', minStreams: 50000000 },
];

export const BBMA_CATEGORIES: GrammyCategoryDef[] = [
  { id: 'top_artist', name: 'Top Artist', type: 'Album', genre: 'General', minStreams: 800000000 },
  { id: 'top_new_artist', name: 'Top New Artist', type: 'Album', genre: 'General', minStreams: 200000000 },
  { id: 'top_b200_album', name: 'Top Billboard 200 Album', type: 'Album', genre: 'General', minStreams: 400000000 },
  { id: 'top_h100_song', name: 'Top Hot 100 Song', type: 'Song', genre: 'General', minStreams: 200000000 },
  { id: 'top_streaming_song', name: 'Top Streaming Song', type: 'Song', genre: 'General', minStreams: 250000000 },
  { id: 'top_selling_song', name: 'Top Selling Song', type: 'Song', genre: 'General', minStreams: 100000 }, // Sales focus
  { id: 'top_radio_song', name: 'Top Radio Song', type: 'Song', genre: 'General', minStreams: 1000000 }, // Radio focus
  { id: 'top_rap_artist', name: 'Top Rap Artist', type: 'Album', genre: Genre.RAP, minStreams: 300000000 },
  { id: 'top_rap_album', name: 'Top Rap Album', type: 'Album', genre: Genre.RAP, minStreams: 200000000 },
  { id: 'top_rap_song', name: 'Top Rap Song', type: 'Song', genre: Genre.RAP, minStreams: 100000000 },
  { id: 'top_rb_artist', name: 'Top R&B Artist', type: 'Album', genre: Genre.RB, minStreams: 300000000 },
  { id: 'top_rb_album', name: 'Top R&B Album', type: 'Album', genre: Genre.RB, minStreams: 200000000 },
  { id: 'top_rb_song', name: 'Top R&B Song', type: 'Song', genre: Genre.RB, minStreams: 100000000 },
  { id: 'top_rock_artist', name: 'Top Rock Artist', type: 'Album', genre: Genre.ROCK, minStreams: 200000000 },
  { id: 'top_rock_album', name: 'Top Rock Album', type: 'Album', genre: Genre.ROCK, minStreams: 150000000 },
  { id: 'top_rock_song', name: 'Top Rock Song', type: 'Song', genre: Genre.ROCK, minStreams: 80000000 },
  { id: 'top_country_artist', name: 'Top Country Artist', type: 'Album', genre: Genre.COUNTRY, minStreams: 300000000 },
  { id: 'top_country_album', name: 'Top Country Album', type: 'Album', genre: Genre.COUNTRY, minStreams: 200000000 },
  { id: 'top_country_song', name: 'Top Country Song', type: 'Song', genre: Genre.COUNTRY, minStreams: 100000000 },
  { id: 'top_dance_artist', name: 'Top Dance/Electronic Artist', type: 'Album', genre: Genre.ELECTRONIC, minStreams: 200000000 },
  { id: 'top_dance_album', name: 'Top Dance/Electronic Album', type: 'Album', genre: Genre.ELECTRONIC, minStreams: 150000000 },
  { id: 'top_dance_song', name: 'Top Dance/Electronic Song', type: 'Song', genre: Genre.ELECTRONIC, minStreams: 80000000 },
  { id: 'top_music_video', name: 'Top Music Video', type: 'Song', genre: 'General', minStreams: 50000000 },
];

export const BRIT_CATEGORIES: GrammyCategoryDef[] = [
  { id: 'brit_aoty', name: 'Mastercard Album of the Year', type: 'Album', genre: 'General', minStreams: 300000000 },
  { id: 'brit_artist', name: 'Artist of the Year', type: 'Album', genre: 'General', minStreams: 400000000 },
  { id: 'brit_soty', name: 'Song of the Year with Mastercard', type: 'Song', genre: 'General', minStreams: 120000000 },
  { id: 'brit_bna', name: 'Best New Artist', type: 'Album', genre: 'General', minStreams: 80000000 },
  { id: 'brit_intl_artist', name: 'International Artist of the Year', type: 'Album', genre: 'General', minStreams: 350000000 },
  { id: 'brit_intl_group', name: 'International Group of the Year', type: 'Album', genre: 'General', minStreams: 250000000 },
  { id: 'brit_intl_song', name: 'International Song of the Year', type: 'Song', genre: 'General', minStreams: 150000000 },
  { id: 'brit_pop', name: 'Pop Act', type: 'Song', genre: Genre.POP, minStreams: 60000000 },
  { id: 'brit_rb', name: 'R&B Act', type: 'Song', genre: Genre.RB, minStreams: 50000000 },
  { id: 'brit_alt_rock', name: 'Alternative / Rock Act', type: 'Song', genre: Genre.ROCK, minStreams: 50000000 },
  { id: 'brit_hiphop', name: 'Hip Hop / Grime / Rap Act', type: 'Song', genre: Genre.RAP, minStreams: 60000000 },
  { id: 'brit_dance', name: 'Dance Act', type: 'Song', genre: Genre.ELECTRONIC, minStreams: 50000000 },
];

export const AMA_CATEGORIES: GrammyCategoryDef[] = [
  { id: 'ama_artist_of_year', name: 'Artist of the Year', type: 'Album', genre: 'General', minStreams: 600000000 },
  { id: 'ama_new_artist', name: 'New Artist of the Year', type: 'Album', genre: 'General', minStreams: 100000000 },
  { id: 'ama_collab', name: 'Collaboration of the Year', type: 'Song', genre: 'General', minStreams: 120000000 },
  { id: 'ama_favorite_mv', name: 'Favorite Music Video', type: 'Song', genre: 'General', minStreams: 60000000 },
  { id: 'ama_pop_album', name: 'Favorite Pop Album', type: 'Album', genre: Genre.POP, minStreams: 200000000 },
  { id: 'ama_pop_song', name: 'Favorite Pop Song', type: 'Song', genre: Genre.POP, minStreams: 100000000 },
  { id: 'ama_pop_artist', name: 'Favorite Pop Artist', type: 'Album', genre: Genre.POP, minStreams: 300000000 },
  { id: 'ama_hiphop_album', name: 'Favorite Hip-Hop Album', type: 'Album', genre: Genre.RAP, minStreams: 180000000 },
  { id: 'ama_hiphop_song', name: 'Favorite Hip-Hop Song', type: 'Song', genre: Genre.RAP, minStreams: 90000000 },
  { id: 'ama_rb_album', name: 'Favorite R&B Album', type: 'Album', genre: Genre.RB, minStreams: 150000000 },
  { id: 'ama_rb_song', name: 'Favorite R&B Song', type: 'Song', genre: Genre.RB, minStreams: 80000000 },
  { id: 'ama_country_album', name: 'Favorite Country Album', type: 'Album', genre: Genre.COUNTRY, minStreams: 150000000 },
  { id: 'ama_country_song', name: 'Favorite Country Song', type: 'Song', genre: Genre.COUNTRY, minStreams: 80000000 },
  { id: 'ama_rock_artist', name: 'Favorite Rock Artist', type: 'Album', genre: Genre.ROCK, minStreams: 150000000 },
  { id: 'ama_dance_artist', name: 'Favorite Electronic / Dance Artist', type: 'Album', genre: Genre.ELECTRONIC, minStreams: 120000000 },
];

export const Icons = {
  Menu: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
  ),
  Lock: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
  ),
  Plus: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
  ),
  Globe: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
  ),
  Camera: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
  ),
  ArrowLeft: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
  ),
  ArrowRight: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
  ),
  User: ({ className, size = 48 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className={`opacity-20 ${className || ''}`}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
  ),
  Home: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
  ),
  Headphones: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M3 18v-6a9 9 0 0 1 18 0v6"></path><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path></svg>
  ),
  Spotify: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={className}><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.508 17.302c-.218.358-.68.472-1.038.254-2.876-1.758-6.495-2.155-10.757-1.18-.41.094-.816-.164-.91-.573-.095-.41.164-.816.573-.91 4.66-1.064 8.657-.61 11.88 1.36.358.218.472.68.254 1.038zm1.47-3.262c-.275.446-.858.587-1.304.312-3.29-2.022-8.307-2.607-12.198-1.427-.502.153-1.033-.13-1.186-.632-.153-.502.13-1.033.632-1.186 4.453-1.352 10.003-.703 13.743 1.597.447.275.588.858.313 1.304zm.127-3.4c-3.945-2.343-10.457-2.558-14.234-1.41-.605.184-1.242-.164-1.425-.77-.184-.604.164-1.242.77-1.425 4.337-1.317 11.523-1.063 16.037 1.615.545.324.723 1.03.4 1.575-.325.544-1.03.722-1.574.401z"/></svg>
  ),
  AppleMusic: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={className}>
      <path d="M12 2C6.477 2 2 6.477 2 12c0 5.523 4.477 10 10 10s10-4.477 10-10c0-5.523-4.477-10-10-10zm3.89 6.22l.01 5.34a2.76 2.76 0 0 1-2.4 2.74c-1.35.24-2.5-.7-2.5-2 0-1.19.98-2.19 2.2-2.29.62-.05 1.2.14 1.7.5V9.45l-4.5 1.13v4.98a2.76 2.76 0 0 1-2.4 2.74c-1.35.24-2.5-.7-2.5-2 0-1.19.98-2.19 2.2-2.29.62-.05 1.2.14 1.7.5V9.11c0-.46.33-.86.78-.97l5.42-1.35c.53-.13 1.09.26 1.09.81v.62z"/>
    </svg>
  ),
  AppleNote: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={className}>
      <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
    </svg>
  ),
  Verified: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="#3d91ff" className={className}><path d="M22.5 12.5c0-1.58-.88-2.95-2.18-3.65.13-.44.18-.9.18-1.35 0-2.48-2.02-4.5-4.5-4.5-.45 0-.91.05-1.35.18-.7-1.3-2.07-2.18-3.65-2.18s-2.95.88-3.65 2.18c-.44-.13-.9-.18-1.35-.18-2.48 0-4.5 2.02-4.5 4.5 0 .45.05.91.18 1.35-1.3.7-2.18 2.07-2.18 3.65s.88 2.95 2.18 3.65c-.13.44-.18.9-.18 1.35 0 2.48 2.02 4.5 4.5 4.5.45 0 .91-.05 1.35-.18.7 1.3 2.07 2.18 3.65 2.18s2.95-.88 3.65-2.18c.44.13.9.18 1.35.18 2.48 0 4.5-2.02 4.5-4.5 0-.45-.05-.91-.18-1.35 1.3-.7 2.18-2.07 2.18-3.65zm-12.65 5.08l-4.11-4.11 1.41-1.41 2.7 2.7 6.38-6.38 1.41 1.41-7.79 7.79z"/></svg>
  ),
  Play: ({ className, size = 20, fill = "currentColor" }: { className?: string; size?: number; fill?: string }) => (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={fill} className={className}><path d="M7 6v12l10-6z"/></svg>
  ),
  Shuffle: ({ className, size = 18 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="16 3 21 3 21 8"></polyline><line x1="4" y1="20" x2="21" y2="3"></line><polyline points="21 16 21 21 16 21"></polyline><line x1="15" y1="15" x2="21" y2="21"></line><line x1="4" y1="4" x2="9" y2="9"></line></svg>
  ),
  More: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="1.5"></circle><circle cx="19" cy="12" r="1.5"></circle><circle cx="5" cy="12" r="1.5"></circle></svg>
  ),
  Explicit: ({ className, size = 14 }: { className?: string; size?: number }) => (
    <span style={{ width: size, height: size, fontSize: size * 0.65 }} className={`bg-zinc-500 font-bold text-[#121212] rounded-sm leading-none inline-flex items-center justify-center select-none shrink-0 ${className || ''}`}>E</span>
  ),
  Clock: ({ className, size = 14 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
  ),
  Music: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>
  ),
  Mic: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>
  ),
  Calendar: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
  ),
  Dollar: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
  ),
  Exit: ({ className, size = 18 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
  ),
  Tag: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
  ),
  Upload: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
  ),
  Radio: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="2"></circle><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"></path></svg>
  ),
  Download: ({ className, size = 18 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
  ),
  Twitter: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={className}><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
  ),
  Search: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
  ),
  Notifications: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
  ),
  Mail: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
  ),
  Heart: ({ className, size = 16 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
  ),
  Retweet: ({ className, size = 16 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg>
  ),
  MessageCircle: ({ className, size = 16 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
  ),
  BarChart: ({ className, size = 16 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
  ),
  Disc: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="3"></circle></svg>
  ),
  Share: ({ className, size = 16 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg>
  ),
  Share2: ({ className, size = 16 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
  ),
  Star: ({ className, size = 16 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
  ),
  CheckCircle: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}><circle cx="12" cy="12" r="10"></circle><path d="M9 12l2 2 4-4" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
  ),
  TrendUp: ({ className, size = 12 }: { className?: string; size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#1DB954" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
  ),
  TrendDown: ({ className, size = 12 }: { className?: string; size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#e91429" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline><polyline points="17 18 23 18 23 12"></polyline></svg>
  ),
  TrendNeutral: ({ className, size = 12 }: { className?: string; size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#b3b3b3" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="5" y1="12" x2="19" y2="12"></line></svg>
  ),
  BarChart2: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="12" y1="20" x2="12" y2="10"></line><line x1="18" y1="20" x2="18" y2="4"></line><line x1="6" y1="20" x2="6" y2="16"></line></svg>
  ),
  Award: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline></svg>
  ),
  Pitchfork: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={className}>
      <path d="M12 0L2 4v16l10 4 10-4V4L12 0zm7 18.5l-7 2.8-7-2.8V5.3l7-2.8 7 2.8v13.2zM11 7h2v10h-2V7z"/>
    </svg>
  ),
  Close: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
  ),
  FileText: ({ className, size = 16 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><line x1="10" y1="9" x2="8" y2="9"></line></svg>
  ),
  Compass: ({ className, size = 16 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>
  ),
  Filter: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
  ),
  List: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
  ),
  Grid: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
  ),
  Instagram: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
  ),
  MoreHorizontal: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle><circle cx="5" cy="12" r="1"></circle></svg>
  ),
  Send: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
  ),
  Bookmark: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
  ),
  UserPlus: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="23" y1="11" x2="17" y2="11"></line></svg>
  ),
  Users: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
  ),
  PlaySquare: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><polygon points="10 8 16 12 10 16 10 8"></polygon></svg>
  ),
  UserSquare: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="12" cy="10" r="3"></circle><path d="M7 21v-2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"></path></svg>
  ),
  PlusSquare: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
  ),
  X: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
  ),
  Image: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
  ),
  Ghost: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M9 10a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1z"/><path d="M15 10a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1z"/><path d="M12 2a8 8 0 0 0-8 8c0 5.4 3.1 7.8 4 8.2-.2.4-.4.8-.5 1.1-.3.7-.3 1.2.2 1.4.3.1.6.1 1.1 0 .6-.1 1.2-.5 1.2-1.7 0-.5 0-1 .4-1 .4 0 .4.5.4 1 0 1.2.6 1.6 1.2 1.7.5.1.8.1 1.1 0 .5-.2.5-.7.2-1.4-.1-.3-.3-.7-.5-1.1.9-.4 4-2.8 4-8.2a8 8 0 0 0-8-8z"/></svg>
  ),
  Terminal: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="4 17 10 11 4 5"></polyline><line x1="12" y1="19" x2="20" y2="19"></line></svg>
  ),
  ChevronRight: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="9 18 15 12 9 6"></polyline></svg>
  ),
  RefreshCw: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
  ),
  Airplay: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"></path><polygon points="12 15 17 21 7 21 12 15"></polygon></svg>
  ),
  ChevronDown: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="6 9 12 15 18 9"></polyline></svg>
  ),
  ChevronLeft: ({ className, size = 24 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="15 18 9 12 15 6"></polyline></svg>
  ),
  Bell: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
  ),
  Repeat: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg>
  ),
  SkipBack: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="19 20 9 12 19 4 19 20"></polygon><line x1="5" y1="19" x2="5" y2="5"></line></svg>
  ),
  SkipForward: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="5 4 15 12 5 20 5 4"></polygon><line x1="19" y1="5" x2="19" y2="19"></line></svg>
  ),
  Volume2: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
  ),
  Sparkles: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/></svg>
  ),
  Video: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m22 8-6 4 6 4V8Z"></path><rect width="14" height="12" x="2" y="6" rx="2" ry="2"></rect></svg>
  ),
  Eye: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>
  ),
  MoreVertical: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>
  ),
  TrendingUp: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>
  ),
  Check: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="20 6 9 17 4 12"></polyline></svg>
  ),
  Activity: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
  ),
  AlertCircle: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
  ),
  Truck: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>
  ),
  Zap: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
  ),
  MapPin: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
  ),
  Map: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"></polygon><line x1="8" y1="2" x2="8" y2="18"></line><line x1="16" y1="6" x2="16" y2="22"></line></svg>
  ),
  DollarSign: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="12" y1="2" x2="12" y2="22"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
  ),
  Package: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m7.5 4.27 9 5.15"></path><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path><path d="m3.3 7 8.7 5 8.7-5"></path><path d="M12 22V12"></path></svg>
  ),
  Inbox: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path></svg>
  ),
  Gamepad2: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="6" y1="11" x2="10" y2="11"></line><line x1="8" y1="9" x2="8" y2="13"></line><line x1="15" y1="12" x2="15.01" y2="12"></line><line x1="18" y1="10" x2="18.01" y2="10"></line><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"></path></svg>
  ),
  Gem: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M6 3h12l4 6-10 13L2 9Z"></path><path d="M11 3 8 9l4 13"></path><path d="M13 3l3 6-4 13"></path></svg>
  ),
  Tv: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="2" y="7" width="20" height="15" rx="2" ry="2"></rect><polyline points="17 2 12 7 7 2"></polyline></svg>
  ),
  Smartphone: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>
  ),
  Briefcase: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>
  ),
  CheckCircle2: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path></svg>
  ),
  History: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><path d="M12 7v5l4 2"></path></svg>
  ),
  ShoppingBag: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
  ),
  VolumeX: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>
  ),
  UserCheck: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><polyline points="17 11 19 13 23 9"></polyline></svg>
  ),
  Volume: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon></svg>
  ),
  Layers: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
  ),
  Trash: ({ className, size = 20 }: { className?: string; size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
  )
};

export const AI_ARTISTS = [
  "Lumina Star", "Jax Vane", "Echo Blue", "The Syndicate", "Nova Prime", "Aria Frost", "Zenith", "Milo Reed", "Sola", "Kyro",
  "Rhythm & Rhyme", "Shadow Pulse", "Velvet Gold", "Orion West", "Luna Ray", "The Paradox", "Static Soul", "Cora Jade", "Vibe Master", "Dusk",
  "Iron Heart", "Solaris", "Beat Bandit", "Silk Sonic", "Phantom", "Electric Dream", "Cali Heat", "Neon Nights", "Ghost Writer", "Titan",
  "Alpha One", "Star Gazer", "Neon Soul", "Urban Legend", "King K", "Queen B", "The Architect", "Mist", "Wave", "Flow", "Missy Elliott", "Cardi B",
  "Kehlani", "Megan Thee Stallion", "Kali Uchis", "Yung Miami", "City Girls", "JT",
  "Beyoncé", "Lana Del Rey", "Bad Bunny", "Travis Scott", "Lady Gaga", "Rihanna",
  "Justin Bieber", "Morgan Wallen", "Tate McRae", "Playboi Carti", "Harry Styles",
  "Rosalía", "Tyler, The Creator", "Zach Bryan", "Gracie Abrams", "Peso Pluma",
  "Adele", "Frank Ocean", "Nicki Minaj", "Lorde", "Chris Brown",
  "Drake", "Diddy", "Tinashe", "Ella Langley", "Monaleo",
  "Future", "21 Savage", "Lil Baby", "Gunna", "Central Cee"
];

export const COVERING_ARTISTS = [
  { name: 'Whitney Watson', genre: 'R&B / Pop', popularity: 98, avatar: '🎙️', bio: 'The legendary multi-octave vocal powerhouse of our generation.' },
  { name: 'Taylor Smith', genre: 'Pop / Country', popularity: 99, avatar: '🎸', bio: 'A-list superstar and global cultural icon breaking stadium records daily.' },
  { name: 'The Abel', genre: 'Alternative R&B', popularity: 95, avatar: '🌅', bio: 'Moody synth-wave sensation dominating global streaming charts.' },
  { name: 'Ariana Venti', genre: 'Dance Pop', popularity: 94, avatar: '🎀', bio: 'Vocal phenomenon with soaring whistle notes and chart-topping hooks.' },
  { name: 'Billie O\'Connell', genre: 'Indie Pop', popularity: 92, avatar: '🎧', bio: 'Atmospheric whisper-vocal prodigy and multiple award-winning pioneer.' },
  { name: 'Austin Post', genre: 'Melodic Rap / Pop', popularity: 90, avatar: '🍻', bio: 'Vibey, tattooed singer-songwriter who blends rock, rap, and country seamlessly.' },
  { name: 'Dua Lupa', genre: 'Future Disco', popularity: 89, avatar: '🕺', bio: 'The reigning queen of dance-floor bops and retro-futuristic club anthems.' },
  { name: 'Bruno Jupiter', genre: 'Retro Soul / Funk', popularity: 93, avatar: '🕶️', bio: 'Grammy-winning showman reviving the golden era of funk and live instrumentation.' },
  { name: 'Olivia Rod', genre: 'Alternative Rock / Pop', popularity: 91, avatar: '💜', bio: 'Grammy-winning teen-angst anthem builder and emotional lyricist.' },
  { name: 'Kacey Musgrove', genre: 'Cosmic Country', popularity: 86, avatar: '🦋', bio: 'Grammy-winning pioneer blending classic country roots with ethereal acid-pop.' },
  { name: 'Kenny Rogers', genre: 'Country / Pop', popularity: 88, avatar: '🤠', bio: 'The charismatic Country-Pop crossover icon with a husky voice and story-song classics.' },
  { name: 'Emmylou Harris', genre: 'Country / Folk', popularity: 84, avatar: '🎻', bio: 'The silver-toned angel of country-rock, known for legendary vocal harmonies and acoustic mastery.' },
  { name: 'Linda Ronstadt', genre: 'Rock / Country', popularity: 89, avatar: '🎙️', bio: 'The genre-defying queen of 70s rock, country, and standards with unparalleled vocal range.' },
  { name: 'Loretta Lynn', genre: 'Traditional Country', popularity: 85, avatar: '👗', bio: 'The legendary Coal Miner\'s Daughter who wrote bold, groundbreaking anthems of working-class pride.' },
  { name: 'Tammy Wynette', genre: 'Traditional Country', popularity: 85, avatar: '👑', bio: 'The First Lady of Country Music, famous for her powerful tear-in-the-voice emotional delivery.' },
  { name: 'Porter Wagoner', genre: 'Traditional Country', popularity: 82, avatar: '🧥', bio: 'The flamboyant showman in rhinestone suits, famous for his iconic country television show and Dolly pairings.' }
];

export const COLLAB_REAL_ARTISTS = [
  { name: 'Cardi B', genre: 'Rap', popularity: 96, avatar: '👠', bio: 'Grammy-winning Bronx rap icon, diamond-certified hitmaker, and global superstar.' },
  { name: 'Missy Elliott', genre: 'Rap', popularity: 94, avatar: '👑', bio: 'Iconic hip-hop pioneer, innovative producer, songwriter, and multi-platinum legend.' },
  { name: 'pinkpantheress', genre: 'Pop / Alternative', popularity: 92, avatar: '🎧', bio: 'Alternative pop sensation blending drum & bass with bedroom pop.' },
  { name: 'Sexxy Red', genre: 'Rap', popularity: 90, avatar: '💅', bio: 'Raw, energetic rap sensation known for high-octane club anthems.' },
  { name: 'Sexyy Red', genre: 'Rap', popularity: 90, avatar: '💅', bio: 'Raw, energetic rap sensation known for high-octane club anthems.' },
  { name: 'Chxrry', genre: 'R&B / Pop', popularity: 88, avatar: '🍒', bio: 'Sultry Toronto R&B singer signed to XO, renowned for lush vocals and atmospheric late-night vibes.' },
  { name: 'Chxrry22', genre: 'R&B / Pop', popularity: 88, avatar: '🍒', bio: 'Sultry Toronto R&B singer signed to XO, renowned for lush vocals and atmospheric late-night vibes.' },
  { name: 'Saweetie', genre: 'Rap', popularity: 89, avatar: '❄️', bio: 'The icy-girl icon with high-fashion style and glossy hit anthems.' },
  { name: 'Conan Gray', genre: 'Pop', popularity: 88, avatar: '✨', bio: 'Indie pop prince weaving nostalgic acoustic gems and synth anthems.' },
  { name: 'Madison Beer', genre: 'Pop', popularity: 89, avatar: '🎀', bio: 'Vocal powerhouse crafting sleek, cinematic pop and deep personal stories.' },
  { name: 'Tyla', genre: 'Afrobeats / Pop', popularity: 91, avatar: '🧜‍♀️', bio: 'Sultry Amapiano-Pop fusion princess dominating global summer charts.' },
  { name: 'TRIM', genre: 'Electronic / Rap', popularity: 81, avatar: '🕶️', bio: 'Experimental grime and spoken-word master riding glitchy bass beats.' },
  { name: 'Taylor Swift', genre: 'Pop / Country', popularity: 99, avatar: '🎸', bio: 'Songwriting titan and record-breaking stadium concert legend.' },
  { name: 'Billie Eilish', genre: 'Alternative / Pop', popularity: 98, avatar: '🥑', bio: 'Ethereal vocal innovator producing atmospheric, award-winning hits.' },
  { name: 'Ariana Grande', genre: 'Dance Pop', popularity: 97, avatar: '💎', bio: 'Four-octave vocal virtuoso and modern pop blueprint icon.' },
  { name: 'Zara Larsson', genre: 'Dance Pop', popularity: 88, avatar: '🔥', bio: 'Swedish powerhouse delivering explosive, club-ready pop energy.' },
  { name: 'Charli XCX', genre: 'Pop / Alternative', popularity: 93, avatar: '💚', bio: 'Hyperpop pioneer and vanguard of neon-lit electronic club culture.' },
  { name: 'Bebe Rexha', genre: 'Dance Pop', popularity: 87, avatar: '🎤', bio: 'Multi-platinum hitmaker crafting classic pop, electronic, and rap hooks.' },
  { name: 'Ice Spice', genre: 'Rap', popularity: 90, avatar: '🦁', bio: 'Bronx drill royalty with signature curls and viral rhythm hooks.' },
  { name: 'Doja Cat', genre: 'Rap / R&B', popularity: 95, avatar: '🐱', bio: 'Chameleonic rap-pop superstar with highly theatrical performance styles.' },
  { name: 'Kehlani', genre: 'R&B / Pop', popularity: 92, avatar: '✨', bio: 'Grammy-nominated Oakland R&B icon known for silky melodies and vulnerable songwriting.' },
  { name: 'Megan Thee Stallion', genre: 'Rap', popularity: 96, avatar: '🔥', bio: 'Three-time Grammy winner, Houston rap powerhouse, and cultural hot-girl icon.' },
  { name: 'Kali Uchis', genre: 'R&B / Latin', popularity: 93, avatar: '🌸', bio: 'Grammy-winning bilingual songstress blending sultry R&B, soul, and dreamy Latin-pop.' },
  { name: 'City Girls', genre: 'Rap', popularity: 90, avatar: '👯‍♀️', bio: 'Miami hip-hop duo famous for unapologetic bangers, boss attitudes, and club dominance.' },
  { name: 'Yung Miami', genre: 'Rap', popularity: 89, avatar: '💅', bio: 'South Florida rap sensation, podcaster, and City Girls star with infectious charisma.' },
  { name: 'JT', genre: 'Rap', popularity: 91, avatar: '💎', bio: 'City Girls lyricist and solo rap force known for fierce delivery, raw flows, and runway looks.' },
  { name: 'Beyoncé', genre: 'R&B / Pop', popularity: 99, avatar: '🐝', bio: 'Global cultural titan, 32-time Grammy winner, and untouchable vocal/visual visionary.' },
  { name: 'Lana Del Rey', genre: 'Alternative / Indie', popularity: 95, avatar: '🥀', bio: 'Cinematic baroque-pop queen renowned for poetic Americana and melancholic glamour.' },
  { name: 'Bad Bunny', genre: 'Latin / Urban', popularity: 98, avatar: '🐰', bio: 'Record-shattering Puerto Rican superstar and global streaming king defining modern music.' },
  { name: 'Travis Scott', genre: 'Rap / Trap', popularity: 97, avatar: '🌵', bio: 'Houston rager visionary crafting psychedelic stadium anthems and immersive sonic worlds.' },
  { name: 'Lady Gaga', genre: 'Dance Pop', popularity: 98, avatar: '🎭', bio: 'Avant-garde pop icon, Oscar/Grammy winner, and theatrical powerhouse vocalist.' },
  { name: 'Rihanna', genre: 'R&B / Pop', popularity: 99, avatar: '👑', bio: 'Barbadian global billionaire mogul and multi-platinum hitmaking royalty.' },
  { name: 'Justin Bieber', genre: 'Pop / R&B', popularity: 97, avatar: '🧢', bio: 'Definitive pop prodigy whose infectious vocals and crossover hooks shaped a generation.' },
  { name: 'Morgan Wallen', genre: 'Country', popularity: 96, avatar: '🌾', bio: 'Record-shattering modern country giant with relentless streaming dominance and heartfelt hooks.' },
  { name: 'Tate McRae', genre: 'Dance Pop', popularity: 92, avatar: '🖤', bio: 'Triple-threat pop performer delivering viral dance choruses and edgy pop anthems.' },
  { name: 'Playboi Carti', genre: 'Rap / Experimental', popularity: 95, avatar: '🧛', bio: 'Cult-leader of rage and avant-garde trap, driving elusive releases and chaotic energy.' },
  { name: 'Harry Styles', genre: 'Pop / Rock', popularity: 97, avatar: '🍉', bio: 'Grammy Album of the Year winner and charismatic rock-pop showman beloved worldwide.' },
  { name: 'Rosalía', genre: 'Latin / Alternative', popularity: 94, avatar: '🏍️', bio: 'Spanish avant-pop trailblazer fusing flamenco roots with cutting-edge experimental pop.' },
  { name: 'Tyler, The Creator', genre: 'Hip Hop / Alternative', popularity: 95, avatar: '🧳', bio: 'Visionary auteur, Grammy-winning producer, and chameleon rapper who reshapes culture.' },
  { name: 'Zach Bryan', genre: 'Folk / Country', popularity: 94, avatar: '🔥', bio: 'Raw, authentic Oklahoma singer-songwriter packing stadiums with emotional anthems.' },
  { name: 'Gracie Abrams', genre: 'Indie Pop', popularity: 91, avatar: '🎀', bio: 'Grammy-nominated bedroom-pop poet crafting intimate melodies and viral acoustic hits.' },
  { name: 'Peso Pluma', genre: 'Latin / Corridos', popularity: 93, avatar: '🪶', bio: 'Global corridos tumbados pioneer revolutionizing regional Mexican music on worldwide charts.' },
  { name: 'Adele', genre: 'Pop / Soul', popularity: 98, avatar: '🍂', bio: 'Generational British soul vocalist whose heart-wrenching ballads smash all-time records.' },
  { name: 'Frank Ocean', genre: 'R&B / Alternative', popularity: 96, avatar: '🌊', bio: 'Enigmatic R&B genius whose timeless, poetic albums define a decade of music.' },
  { name: 'Nicki Minaj', genre: 'Rap / Pop', popularity: 98, avatar: '🦄', bio: 'Uncontested Queen of Rap with diamond records, ferocious flows, and a global Barbz empire.' },
  { name: 'Lorde', genre: 'Alternative / Pop', popularity: 92, avatar: '☀️', bio: 'New Zealand prodigy who revolutionized modern pop minimalism and poetic teen angst.' },
  { name: 'Chris Brown', genre: 'R&B / Pop', popularity: 94, avatar: '🕺', bio: 'Multi-platinum R&B hitmaker and dancer known for energetic club anthems and smooth vocal runs.' },
  { name: 'Drake', genre: 'Rap / Hip Hop', popularity: 99, avatar: '🦉', bio: 'Global streaming titan, OVO Sound founder, and record-breaking Billboard juggernaut with countless diamond anthems.' },
  { name: 'Diddy', genre: 'Rap / Hip Hop', popularity: 94, avatar: '🕶️', bio: 'Bad Boy Records founder, multi-platinum hip-hop mogul, producer, and legendary hitmaker.' },
  { name: 'Tinashe', genre: 'R&B / Pop', popularity: 93, avatar: '💃', bio: 'Visionary R&B vanguard, phenomenal dancer, and viral hitmaker known for addictive beats, silky falsettos, and unstoppable summer bops.' },
  { name: 'Ella Langley', genre: 'Country', popularity: 91, avatar: '🤠', bio: 'Breakout country sensation and soulful songwriter behind chart-topping runaway hits and authentic Southern storytelling.' },
  { name: 'Monaleo', genre: 'Rap', popularity: 90, avatar: '🌸', bio: 'Fierce Houston rap star known for explosive flows, infectious aggression, and viral Southern club anthems.' },
  { name: 'Kendrick Lamar', genre: 'Rap / Hip Hop', popularity: 99, avatar: '👑', bio: 'Pulitzer Prize and 17-time Grammy-winning hip-hop visionary regarded as one of the greatest lyricists in history.' },
  { name: 'Future', genre: 'Rap / Trap', popularity: 98, avatar: '🦅', bio: 'Atlanta trap pioneer and multi-platinum visionary shaping modern hip-hop with moody melodies and relentless anthems.' },
  { name: '21 Savage', genre: 'Rap / Trap', popularity: 97, avatar: '🗡️', bio: 'Grammy-winning Slaughter Gang titan famous for icy flows, cinematic storytelling, and massive Billboard hits.' },
  { name: 'Lil Baby', genre: 'Rap / Trap', popularity: 96, avatar: '👶', bio: 'Grammy-winning 4PF Atlanta titan known for bulletproof flows, relatable street anthems, and diamond hits.' },
  { name: 'Gunna', genre: 'Rap / Trap', popularity: 95, avatar: '💧', bio: 'Melodic trap virtuoso and drip architect known for effortless flows, soothing harmonies, and chart-topping records.' },
  { name: 'Central Cee', genre: 'Rap / Drill', popularity: 94, avatar: '🇬🇧', bio: 'West London global rap phenomenon dominating international charts with viral UK drill anthems.' },
  { name: 'Riley Green', genre: 'Country', popularity: 92, avatar: '🤠', bio: 'Charismatic Alabama country star and powerhouse vocalist behind smash hit "you look like you love me" and runaway chart-toppers.' },
  { name: 'HARDY', genre: 'Country / Rock', popularity: 93, avatar: '🎸', bio: 'Genre-bending country-rock innovator and songwriting titan known for heavy guitar riffs and multi-platinum storytelling anthems.' },
  { name: 'Koe Wetzel', genre: 'Country / Rock', popularity: 91, avatar: '🥃', bio: 'Outlaw country-grunge rebel and explosive Texas rocker packing amphitheaters with raw, rebellious anthems.' },
  { name: 'Kameron Marlowe', genre: 'Country', popularity: 88, avatar: '🎙️', bio: 'North Carolina soulful country powerhouse known for grit-laced vocals, heart-wrenching ballads, and dynamic arena performances.' },
  { name: 'Miranda Lambert', genre: 'Country', popularity: 95, avatar: '👢', bio: 'Three-time Grammy winner, CMA record holder, and unapologetic queen of modern Texas country storytelling.' },
  { name: 'Tanner Usrey', genre: 'Country / Americana', popularity: 87, avatar: '🔥', bio: 'Rising Texas singer-songwriter famous for soaring, whiskey-soaked vocals and electrifying Southern Americana ballads.' },
  { name: 'BigXthaPlug', genre: 'Rap', popularity: 92, avatar: '🤠', bio: 'Heavyweight Texas rap sensation blending thunderous baritone deliveries with infectious Southern country and trap bounce.' },
  { name: 'Gretchen Wilson', genre: 'Country', popularity: 89, avatar: '🍾', bio: 'Grammy-winning country rebel whose smash "Redneck Woman" and blue-collar anthems redefined 2000s country attitude.' },
  { name: 'Jamey Johnson', genre: 'Country', popularity: 88, avatar: '🎻', bio: 'Legendary outlaw country traditionalist, Grand Ole Opry member, and Grammy-nominated writer of modern country masterpieces.' },
  { name: 'Elle King', genre: 'Country / Rock', popularity: 91, avatar: '🎸', bio: 'Four-time Grammy nominee with a raspy blues-rock growl and multi-format country hitmaker.' },
  // Dua Lipa Collaborators
  { name: 'Elton John', genre: 'Pop / Rock', popularity: 97, avatar: '🚀', bio: 'Legendary British music icon, Rocket Man, and one of the highest-selling solo artists in pop history.' },
  { name: 'Calvin Harris', genre: 'Dance / Electronic', popularity: 96, avatar: '🎧', bio: 'Scottish EDM titan, record-shattering DJ, and hitmaker behind some of the biggest global dance anthems.' },
  { name: 'Miley Cyrus', genre: 'Pop / Rock', popularity: 96, avatar: '🎸', bio: 'Multi-genre pop-rock powerhouse, Grammy winner behind "Flowers", and vocal chameleon.' },
  { name: 'BLACKPINK', genre: 'K-Pop', popularity: 98, avatar: '🖤', bio: 'Global K-pop phenomenon, record-breaking girl group packing stadiums worldwide.' },
  { name: 'DaBaby', genre: 'Rap / Trap', popularity: 91, avatar: '🔥', bio: 'Charlotte rap heavyweight famous for rapid-fire flows, bouncy beats, and massive chart-toppers.' },
  { name: 'Sean Paul', genre: 'Dancehall / Reggae', popularity: 92, avatar: '🌴', bio: 'King of Dancehall, Grammy winner, and Jamaican global icon with countless crossover party anthems.' },
  { name: 'Martin Garrix', genre: 'Electronic / Dance', popularity: 93, avatar: '⚡', bio: 'Dutch EDM prodigy, multi-time DJ Mag World #1 DJ, and progressive house stadium headliner.' },
  { name: 'Mark Ronson', genre: 'Pop / Funk', popularity: 92, avatar: '🎺', bio: 'Oscar and Grammy-winning superproducer, funk architect, and songwriter behind "Uptown Funk".' },
  { name: 'Diplo', genre: 'Electronic / Dance', popularity: 91, avatar: '🤠', bio: 'Mad Decent founder, Major Lazer & Silk City producer, and trailblazing electronic music pioneer.' },
  { name: 'J Balvin', genre: 'Latin / Reggaeton', popularity: 96, avatar: '⚡', bio: 'Global Ambassador of Reggaeton, Billboard record-holder, and multi-billion streaming Colombian superstar.' },
  { name: 'Tainy', genre: 'Latin / Urban', popularity: 93, avatar: '🎹', bio: 'Mastermind Puerto Rican producer and artist who defined modern reggaeton and Latin trap soundscapes.' },
  { name: 'Kylie Minogue', genre: 'Dance Pop', popularity: 94, avatar: '🪩', bio: 'The eternal Princess of Pop, Grammy winner, and Australian disco royalty with five decades of timeless dance hits.' },
  { name: 'Gwen Stefani', genre: 'Pop / Ska', popularity: 92, avatar: '💄', bio: 'No Doubt frontwoman, 2000s pop-fashion trailblazer, and multi-platinum hitmaker behind "Hollaback Girl".' },
  { name: 'Madonna', genre: 'Dance Pop', popularity: 98, avatar: '👑', bio: 'The undisputed Queen of Pop, cultural icon, and best-selling female recording artist of all time.' },
  { name: 'The Blessed Madonna', genre: 'Electronic / House', popularity: 86, avatar: '🎛️', bio: 'Acclaimed Chicago house DJ, producer, and selector who executive produced the iconic Club Future Nostalgia.' },
  { name: 'Angèle', genre: 'Pop / French Pop', popularity: 90, avatar: '🥐', bio: 'Belgian pop phenomenon and singer-songwriter whose infectious French-pop melodies dominate European charts.' },
  { name: 'FKA twigs', genre: 'Alternative / R&B', popularity: 91, avatar: '🥀', bio: 'Avant-garde British visionary, ethereal vocalist, and master dancer crafting haunting experimental R&B.' },
  { name: 'Andrea Bocelli', genre: 'Classical / Pop', popularity: 93, avatar: '🎼', bio: 'Beloved Italian classical crossover tenor whose magnificent voice has enchanted millions around the globe.' },
  { name: 'Miguel', genre: 'R&B / Soul', popularity: 91, avatar: '🎸', bio: 'Grammy-winning R&B innovator celebrated for seductive vocal arrangements, psychedelic rock guitars, and modern soul.' },
  { name: 'Young Thug', genre: 'Rap / Trap', popularity: 95, avatar: '🐍', bio: 'Atlanta trap icon, YSL Records founder, and eccentric vocal pioneer who reshaped contemporary hip-hop.' },
  { name: 'Troye Sivan', genre: 'Dance Pop', popularity: 92, avatar: '🌊', bio: 'Australian singer-songwriter and pop darling renowned for infectious queer dance anthems and intimate ballads.' },
  { name: 'Dua Lipa', genre: 'Dance Pop / Disco', popularity: 98, avatar: '🪩', bio: 'Global pop powerhouse, 3-time Grammy winner, and reigning queen of modern disco and radical optimism.' },
  { name: 'Coldplay', genre: 'Pop / Rock', popularity: 97, avatar: '🪐', bio: 'British stadium rock legends behind timeless anthems who collaborated with Dua on "Homesick" and Glastonbury.' },
  { name: 'Chris Martin', genre: 'Pop / Rock', popularity: 95, avatar: '🎹', bio: 'Coldplay frontman and celebrated songwriter who co-wrote and sang on Dua Lipa\'s "Homesick".' },
  { name: 'Tame Impala', genre: 'Psychedelic Pop / Rock', popularity: 95, avatar: '🌈', bio: 'Kevin Parker\'s psychedelic powerhouse project who co-wrote and produced Dua Lipa\'s Radical Optimism.' },
  { name: 'Wizkid', genre: 'Afrobeats', popularity: 94, avatar: '🦅', bio: 'Grammy-winning Nigerian global megastar who collaborated with Dua Lipa, Wale, and Major Lazer on "My Love".' },
  { name: 'Wale', genre: 'Rap / Hip Hop', popularity: 89, avatar: '🌙', bio: 'D.C. rap poet and hitmaker behind the star-studded global collaboration "My Love" featuring Dua Lipa.' },
  { name: 'Major Lazer', genre: 'Dance / Electronic', popularity: 92, avatar: '⚡', bio: 'Genre-bending electronic trio led by Diplo behind global smashes like "Lean On" and "My Love".' },
  { name: 'Silk City', genre: 'House / Dance', popularity: 91, avatar: '🏙️', bio: 'Supergroup duo of Mark Ronson & Diplo who created the Grammy-winning smash "Electricity" with Dua Lipa.' },
  { name: 'Pnau', genre: 'Electronic / Dance', popularity: 90, avatar: '🔮', bio: 'Acclaimed Australian dance trio behind the multi-billion diamond-certified hit "Cold Heart" with Elton John & Dua Lipa.' },
  { name: 'BROCKHAMPTON', genre: 'Alternative Hip Hop', popularity: 88, avatar: '🚙', bio: 'Renowned boyband collective whose viral hit "SUGAR" featured Dua Lipa on the official remix.' },
  { name: 'Gallant', genre: 'R&B / Soul', popularity: 87, avatar: '🎙️', bio: 'Grammy-nominated falsetto soul master who collaborated with Dua Lipa on "In the Room" (Tears Dry on Their Own).' },
  { name: 'SG Lewis', genre: 'Disco / House', popularity: 88, avatar: '🕺', bio: 'British dance music producer and singer who co-wrote and produced Dua Lipa\'s "Hallucinate".' },
  { name: 'Griff', genre: 'Pop / Synthpop', popularity: 87, avatar: '🎀', bio: 'BRIT Rising Star winner and synth-pop songstress who toured and collaborated closely with Dua Lipa.' },
  { name: 'Demi Lovato', genre: 'Pop', popularity: 93, avatar: '🖤', bio: 'Grammy-nominated multi-platinum global pop powerhouse and vocal powerhouse behind world tours and chart smashes.' }
];

export const COUNTRY_LEGENDS = [
  { name: 'Kenny Rogers', genre: 'Country / Pop', popularity: 88, avatar: '🤠', bio: 'The charismatic Country-Pop crossover icon with a husky voice and story-song classics.' },
  { name: 'Emmylou Harris', genre: 'Country / Folk', popularity: 84, avatar: '🎻', bio: 'The silver-toned angel of country-rock, known for legendary vocal harmonies and acoustic mastery.' },
  { name: 'Linda Ronstadt', genre: 'Rock / Country', popularity: 89, avatar: '🎙️', bio: 'The genre-defying queen of 70s rock, country, and standards with unparalleled vocal range.' },
  { name: 'Loretta Lynn', genre: 'Traditional Country', popularity: 85, avatar: '👗', bio: 'The legendary Coal Miner\'s Daughter who wrote bold, groundbreaking anthems of working-class pride.' },
  { name: 'Tammy Wynette', genre: 'Traditional Country', popularity: 85, avatar: '👑', bio: 'The First Lady of Country Music, famous for her powerful tear-in-the-voice emotional delivery.' },
  { name: 'Porter Wagoner', genre: 'Traditional Country', popularity: 82, avatar: '🧥', bio: 'The flamboyant showman in rhinestone suits, famous for his iconic country television show and Dolly pairings.' }
];

export const COLLAB_ARTISTS = [...COLLAB_REAL_ARTISTS, ...COUNTRY_LEGENDS];
export const REAL_ARTISTS: RealArtist[] = [
  {
    name: "Chris Brown",
    photo: "https://i.pinimg.com/1200x/54/8a/8a/548a8a739f3a79d0716c485dd447725b.jpg",
    songs: ["Under the Influence", "No Guidance", "Loyal", "Go Crazy", "With You", "Look At Me Now", "Forever", "Yeah 3x", "Ayo", "Sensational"],
    albums: ["11:11", "Breezy", "Indigo", "Heartbreak on a Full Moon", "F.A.M.E.", "Exclusive", "Chris Brown"]
  },
  {
    name: "pinkpantheress",
    photo: "https://i.pinimg.com/736x/ba/b5/e2/bab5e29cbd671ff75b58134e225c7c3b.jpg",
    songs: ["Boy's a liar Pt. 2", "Pain", "Just for me", "Mosquito", "Nice to meet you", "Break it off", "Passion", "Angel", "Capable of love", "Turn it up"],
    albums: ["Heaven knows", "to hell with it"]
  },
  {
    name: "Sexxy Red",
    photo: "https://i.pinimg.com/736x/d4/6e/6a/d46e6a8634196c598d4c41d307bc099f.jpg",
    songs: ["SkeeYee", "Get It Sexyy", "Pound Town", "Shake Sumn", "Hellcats SRTs", "Bow Bow Bow (FML)", "I'm Fresh", "Sticky", "Looking For The Hoes", "Fat Mouth"],
    albums: ["In Sexyy We Trust", "Hood Hottest Princess"]
  },
  {
    name: "Sexyy Red",
    photo: "https://i.pinimg.com/736x/d4/6e/6a/d46e6a8634196c598d4c41d307bc099f.jpg",
    songs: ["SkeeYee", "Get It Sexyy", "Pound Town", "Shake Sumn", "Hellcats SRTs", "Bow Bow Bow (FML)", "I'm Fresh", "Sticky", "Looking For The Hoes", "Fat Mouth"],
    albums: ["In Sexyy We Trust", "Hood Hottest Princess"]
  },
  {
    name: "Chxrry",
    photo: "https://i.pinimg.com/736x/a4/ea/3c/a4ea3c0f7344035271144ae2e9a9e2e7.jpg",
    songs: ["The Falls", "Main Character", "Favorite Girl", "Worlds Away", "Wasteland", "Never Had This", "Bottles & Lights", "Hall of Fame", "Just Like Me", "More"],
    albums: ["U, Me & My Ego", "Siren", "The Other Side"]
  },
  {
    name: "Chxrry22",
    photo: "https://i.pinimg.com/736x/a4/ea/3c/a4ea3c0f7344035271144ae2e9a9e2e7.jpg",
    songs: ["The Falls", "Main Character", "Favorite Girl", "Worlds Away", "Wasteland", "Never Had This", "Bottles & Lights", "Hall of Fame", "Just Like Me", "More"],
    albums: ["U, Me & My Ego", "Siren", "The Other Side"]
  },
  {
    name: "Saweetie",
    photo: "https://i.pinimg.com/1200x/93/52/96/93529697c5bc6703df7b2b4ed6e83323.jpg",
    songs: ["Best Friend", "My Type", "Tap In", "Icy Grl", "Fast (Motion)", "Back to the Streets", "Emotional", "Closer", "Nani"],
    albums: ["Pretty Bitch Music", "High Maintenance", "Icy"]
  },
  {
    name: "Conan Gray",
    photo: "https://i.pinimg.com/736x/fe/0c/92/fe0c922b8de790d44a66f43911dea733.jpg",
    songs: ["Heather", "Maniac", "People Watching", "Memories", "Astronomy", "Yours", "Lonely Dancers", "Bourgeoisieses", "Winner"],
    albums: ["Found Heaven", "Superache", "Kid Krow"]
  },
  {
    name: "Madison Beer",
    photo: "https://i.pinimg.com/1200x/0f/c4/52/0fc452b1f62da1e6ea52841b95b64a25.jpg",
    songs: ["Selfish", "Reckless", "Spinnin", "Showed Me", "Good in Goodbye", "Baby", "Dangerous", "Sweet Relief", "Make You Mine"],
    albums: ["Silence Between Songs", "Life Support"]
  },
  {
    name: "Tyla",
    photo: "https://i.pinimg.com/1200x/4c/61/8f/4c618f210bf2f3db1e14697e10ea0b54.jpg",
    songs: ["Water", "Truth or Dare", "ART", "Jump", "Safer", "No.1", "On My Body", "Butterflies"],
    albums: ["TYLA"]
  },
  {
    name: "TRIM",
    photo: "https://i.pinimg.com/1200x/c8/bf/6e/c8bf6eedaa6686881008d5ae8940c661.jpg",
    songs: ["Confidence", "Notice Now", "Lord of the Rats", "Man Like Me", "Amongst the Lowlifes", "Waking Up", "I Am", "Say It Ain't So"],
    albums: ["1-800 DINOSAUR Presents TRIM", "Soulfood Vol. 1"]
  },
  {
    name: "Taylor Swift",
    photo: "https://i.pinimg.com/736x/5c/44/be/5c44bef1013d7d2dc0bbed01b7a4ed27.jpg",
    songs: ["Cruel Summer", "Anti-Hero", "Fortnight", "Blank Space", "Style", "Shake It Off", "Bad Blood", "Wildest Dreams", "Out of the Woods", "New Romantics", "cardigan", "Love Story"],
    albums: ["The Tortured Poets Department", "Midnights", "1989 (Taylor's Version)", "Lover", "folklore", "evermore", "reputation", "Red (Taylor's Version)", "Fearless (Taylor's Version)", "Speak Now (Taylor's Version)"]
  },
  {
    name: "Billie Eilish",
    photo: "https://i.pinimg.com/736x/63/49/34/6349344bad1a52b3f78446309a5747de.jpg",
    songs: ["LUNCH", "CHIHIRO", "BIRDS OF A FEATHER", "WILDFLOWER", "THE GREATEST", "BLUE", "SKINNY", "bad guy", "Happier Than Ever", "everything i wanted"],
    albums: ["HIT ME HARD AND SOFT", "Happier Than Ever", "WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?", "dont smile at me"]
  },
  {
    name: "Ariana Grande",
    photo: "https://i.pinimg.com/736x/ea/56/6f/ea566f16830f38e00dc2d7ae04408e25.jpg",
    songs: ["yes, and?", "we can't be friends (wait for your love)", "thank u, next", "7 rings", "no tears left to cry", "Into You", "The Way", "positions", "34+35", "pov"],
    albums: ["eternal sunshine", "positions", "thank u, next", "Sweetener", "Dangerous Woman", "My Everything", "Yours Truly"]
  },
  {
    name: "Zara Larsson",
    photo: "https://i.pinimg.com/736x/f8/5a/4d/f85a4df041b80977fa7be0707f1e602e.jpg",
    songs: ["Lush Life", "Never Forget You", "Symphony", "Ruin My Life", "Uncover", "Ain't My Fault", "Can't Tame Her"],
    albums: ["Venus", "Poster Girl", "So Good", "1"]
  },
  {
    name: "Charli XCX",
    photo: "https://i.pinimg.com/736x/ca/89/9b/ca899b1f2788d7e8319cd7de8635e049.jpg",
    songs: [
      "Rock Music",
      "SS26",
      "Boom Clap",
      "360",
      "Apple",
      "Von Dutch",
      "1999",
      "Doing It",
      "Break the Rules",
      "Unlock It"
    ],
    albums: [
      "True Romance",
      "Sucker",
      "Number 1 Angel",
      "Pop 2",
      "Charli",
      "How I'm Feeling Now",
      "Crash",
      "brat",
      "Wuthering Heights"
    ]
  },
  {
    name: "Bebe Rexha",
    photo: "https://upload.wikimedia.org/wikipedia/en/0/09/Bebe_Rexha_-_Bebe.png",
    songs: [
      "I Can't Stop Drinking About You",
      "I'm Gonna Show You Crazy",
      "I Got You",
      "i got it",
      "The Way I Are (Dance with Somebody)",
      "Meant to Be",
      "I'm a Mess",
      "Baby, I'm Jealous",
      "Sacrifice",
      "Sabotage",
      "Break My Heart Myself",
      "Heart Wants What It Wants",
      "Call on Me",
      "Satellite",
      "New Religion",
      "Sad Girls"
    ],
    albums: [
      "I Don't Wanna Grow Up",
      "All Your Fault: Pt. 1",
      "All Your Fault: Pt. 2",
      "Expectations",
      "Better Mistakes",
      "Bebe",
      "Dirty Blonde"
    ]
  },
  {
    name: "Ice Spice",
    photo: "https://i.pinimg.com/1200x/df/d9/be/dfd9beade875f773aa9497daff70a217.jpg",
    songs: ["Think U The Shit (Fart)", "Gimme A Light", "Phat Butt", "Munch (Feelin' U)", "In Ha Mood", "Princess Diana"],
    albums: ["Y2K!", "Like..?"]
  },
  {
    name: "Doja Cat",
    photo: "https://i.pinimg.com/1200x/53/a9/78/53a9784c062153ab3e2d7d697d465a26.jpg",
    songs: [
      "Go To Town", "Candy", "MOOO!", "Tia Tamera", 
      "Juicy", "Bottom Bitch", "Rules", "Cyber Sex", "Say So", "Like That", "Streets", 
      "Kiss Me More", "You Right", "Need to Know", "Woman", "Get Into It (Yuh)", 
      "Attention", "Paint The Town Red", "Demons", "Agora Hills"
    ],
    albums: ["Amala", "Hot Pink", "Planet Her", "Scarlet"]
  },
  {
    name: "Sabrina Carpenter",
    photo: "https://i.pinimg.com/736x/c3/a0/dc/c3a0dc44d3ecf0e3337b6383bcda7afb.jpg",
    songs: ["Espresso", "Taste", "Please Please Please", "Feather", "Nonsense", "Bed Chem", "Juno", "Sharpest Tool"],
    albums: ["Short n' Sweet", "Emails I Can't Send"]
  },
  {
    name: "Kendrick Lamar",
    photo: "https://i.pinimg.com/736x/53/fa/1a/53fa1a3f5b48ee3789f3587b24595b20.jpg",
    songs: ["Not Like Us", "squabble up", "tv off", "luther", "HUMBLE.", "Alright", "All The Stars", "Like That"],
    albums: ["GNX", "DAMN.", "Mr. Morale & The Big Steppers"]
  },
  {
    name: "Post Malone",
    photo: "https://i.pinimg.com/736x/fc/31/41/fc31419e97752de1773925d87ef27f86.jpg",
    songs: ["I Had Some Help", "Chemical", "Circles", "Sunflower", "Congratulations", "Rockstar", "Guy For That"],
    albums: ["F-1 Trillion", "Austin", "Hollywood's Bleeding"]
  },
  {
    name: "Chappell Roan",
    photo: "https://i.pinimg.com/736x/10/6f/86/106f86ee79d79e97d1c83296e7278364.jpg",
    songs: ["Good Luck, Babe!", "HOT TO GO!", "Red Wine Supernova", "Pink Pony Club", "Casual", "Femininomenon"],
    albums: ["The Rise and Fall of a Midwest Princess"]
  },
  {
    name: "Dua Lipa",
    photo: "https://i.pinimg.com/736x/40/1b/3f/401b3fd4b9c83f7fb2e065baaf33c655.jpg",
    songs: ["Houdini", "Training Season", "Levitating", "Don't Start Now", "Dance The Night", "Illusion", "Physical"],
    albums: ["Radical Optimism", "Future Nostalgia"]
  },
  {
    name: "SZA",
    photo: "https://i.pinimg.com/736x/62/15/81/621581e6ea7c6a140622132032cda814.jpg",
    songs: ["Kill Bill", "Snooze", "Saturn", "Nobody Gets Me", "Good Days", "I Hate U", "Shirt", "Love Galore", "The Weekend", "Broken Clocks"],
    albums: ["SOS", "Ctrl", "Z"]
  },
  {
    name: "Drake",
    photo: "https://i.pinimg.com/736x/8f/3c/f2/8f3cf2a2c91a0ff0476b0ed92d1c4dc6.jpg",
    songs: [
      "God's Plan", "In My Feelings", "Hotline Bling", "One Dance", "Rich Baby Daddy", 
      "Slime You Out", "First Person Shooter", "IDGAF", "Passionfruit", "Hold On, We're Going Home",
      "Nonstop", "Laugh Now Cry Later", "Jimmy Cooks", "Search & Rescue", "Nice For What", "Started From the Bottom"
    ],
    albums: [
      "For All The Dogs", "Her Loss", "Honestly, Nevermind", "Certified Lover Boy", "Scorpion", "More Life", "Views", "If You're Reading This It's Too Late", "Nothing Was the Same", "Take Care"
    ]
  },
  {
    name: "Tommy Richman",
    photo: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=300",
    songs: ["MILLION DOLLAR BABY", "DEVIL IS A LIE", "WHITNEY", "THOUGHT YOU WERE THE ONE"],
    albums: ["COYOTE"]
  },
  {
    name: "Hozier",
    photo: "https://i.pinimg.com/1200x/bf/ea/e7/bfeae7030e98cb6fed34c0127cd5d02a.jpg",
    songs: ["Too Sweet", "Take Me to Church", "Damage Gets Done", "Work Song", "Almost (Sweet Music)"],
    albums: ["Unreal Unearth", "Hozier"]
  },
  {
    name: "Teddy Swims",
    photo: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=300",
    songs: ["Lose Control", "The Door", "Bad Dreams", "Some Things I'll Never Know"],
    albums: ["I've Tried Everything But Therapy"]
  },
  {
    name: "Linkin Park",
    photo: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300",
    songs: ["The Emptiness Machine", "Heavy Is The Crown", "In The End", "Numb", "Faint"],
    albums: ["From Zero", "Hybrid Theory"]
  },
  {
    name: "Twenty One Pilots",
    photo: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300",
    songs: ["Overcompensated", "Stressed Out", "Heathens", "Ride", "Next Semester"],
    albums: ["Clancy", "Blurryface"]
  },
  {
    name: "Noah Kahan",
    photo: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300",
    songs: ["Stick Season", "Dial Drunk", "Northern Attitude", "Call Your Mom"],
    albums: ["Stick Season"]
  },
  {
    name: "Miley Cyrus",
    photo: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=300",
    songs: ["Flowers", "Jaded", "Midnight Sky", "Party in the U.S.A.", "Wrecking Ball"],
    albums: ["Endless Summer Vacation", "Plastic Hearts"]
  },
  {
    name: "Benson Boone",
    photo: "https://i.pinimg.com/1200x/4d/90/b6/4d90b683ce931c8961e0f0f8bc27e443.jpg",
    songs: ["Beautiful Things", "Slow It Down", "Cry", "In The Stars"],
    albums: ["Fireworks & Rollerblades"]
  },
  {
    name: "GloRilla",
    photo: "https://i.pinimg.com/736x/22/80/ed/2280ed586a805fadb77c7a0cc10e8ce1.jpg",
    songs: ["TGIF", "Wanna Be", "Yeah Glo!", "Tomorrow 2", "F.N.F. (Let's Go)"],
    albums: ["GLORIOUS", "Anyways, Life's Great..."]
  },
  {
    name: "Future & Metro Boomin",
    photo: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300",
    songs: ["Type Shit", "Like That", "Superhero", "Mask Off", "Too Many Nights"],
    albums: ["WE DON'T TRUST YOU", "HEROES & VILLAINS"]
  },
  {
    name: "ROSÉ & Bruno Mars",
    photo: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300",
    songs: ["APT.", "Toxic Till The End", "number one girl"],
    albums: ["rosie"]
  },
  {
    name: "The Weeknd",
    photo: "https://i.pinimg.com/736x/37/29/1a/37291a3bdf1058f774a21738e92a7aa7.jpg",
    songs: ["Dancing In The Flames", "Blinding Lights", "Save Your Tears", "Die For You", "Timeless", "Starboy"],
    albums: ["Hurry Up Tomorrow", "After Hours", "Starboy"]
  },
  {
    name: "Olivia Rodrigo",
    photo: "https://i.pinimg.com/736x/cd/0b/e6/cd0be687d320b6cf3ec57c5844506235.jpg",
    songs: ["vampire", "bad idea right?", "get him back!", "good 4 u", "drivers license", "deja vu"],
    albums: ["GUTS", "SOUR"]
  },
  {
    name: "Missy Elliott",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Missy_Elliott_2019.jpg/800px-Missy_Elliott_2019.jpg",
    songs: [
      "Work It",
      "Get Ur Freak On",
      "Lose Control",
      "The Rain (Supa Dupa Fly)",
      "Pass That Dutch",
      "Hot Boyz",
      "1, 2 Step",
      "Ching-a-Ling",
      "WTF (Where They From)",
      "All n My Grill",
      "Sock It 2 Me",
      "Gossip Folks"
    ],
    albums: [
      "Under Construction",
      "Supa Dupa Fly",
      "Miss E... So Addictive",
      "This Is Not a Test!",
      "The Cookbook"
    ]
  },
  {
    name: "Cardi B",
    photo: "https://i.pinimg.com/1200x/3d/42/06/3d42061b94a4f1b2ce65225655515837.jpg",
    songs: [
      "Bodak Yellow",
      "I Like It",
      "WAP",
      "Up",
      "Bongos",
      "Enough (Miami)",
      "Press",
      "Money",
      "Hot Shit",
      "Tomorrow 2",
      "Be Careful",
      "Bartier Cardi",
      "Ring",
      "Drip"
    ],
    albums: [
      "Invasion of Privacy",
      "Gangsta Bitch Music, Vol. 1",
      "Gangsta Bitch Music, Vol. 2"
    ]
  },
  {
    name: "Kehlani",
    photo: "https://i.pinimg.com/1200x/88/82/d6/8882d6119f8e44742e2f8057c9e47a43.jpg",
    songs: [
      "After Hours", "Nights Like This", "CRASH", "Can I", "Gangsta", "Honey", "Distraction", "Toxic", "Altar", "Folded", "little story"
    ],
    albums: [
      "CRASH", "blue water road", "It Was Good Until It Wasn't", "SweetSexySavage", "You Should Be Here"
    ]
  },
  {
    name: "Megan Thee Stallion",
    photo: "https://i.pinimg.com/1200x/e5/10/e0/e510e018262d690f8e8a22a1ed735205.jpg",
    songs: [
      "HISS", "Savage", "Body", "WAP", "Mamushi", "Plan B", "Hot Girl Summer", "Sweetest Pie", "B.I.T.C.H.", "Cry Baby", "Thot Shit", "BOA", "Captain Hook"
    ],
    albums: [
      "MEGAN", "Traumazine", "Good News", "Fever", "Tina Snow"
    ]
  },
  {
    name: "Lizzo",
    photo: "https://i.pinimg.com/1200x/bd/c1/6c/bdc16ca8291e1bd061246225383042ae.jpg",
    songs: [
      "Truth Hurts", "Good as Hell", "About Damn Time", "Juice", "2 Be Loved (Am I Ready)", "Tempo", "Boys", "Cuz I Love You", "Special", "Rumors"
    ],
    albums: [
      "Special", "Cuz I Love You", "Big Grrrl Small World", "Lizzobangers"
    ]
  },
  {
    name: "Kali Uchis",
    photo: "https://i.pinimg.com/736x/e6/b9/9e/e6b99e797038e63e442ed278ece53881.jpg",
    songs: [
      "telepatía", "Moonlight", "I Wish you Roses", "After The Storm", "Dead To Me", "fue mejor", "Igual Que Un Ángel", "Never Be Yours", "melting"
    ],
    albums: [
      "ORQUÍDEAS", "Red Moon in Venus", "Sin Miedo (del Amor y Otros Demonios)", "Isolation", "Por Vida"
    ]
  },
  {
    name: "City Girls",
    photo: "https://tse4.mm.bing.net/th/id/OIP.ClR8VBXXOuBE9cEot8OZJAHaE-?r=0&rs=1&pid=ImgDetMain&o=7&rm=3",
    songs: [
      "Act Up", "Twerk", "Pussy Talk", "Good Love", "Jobs", "Flewwix", "I Need a Thug", "Take Yo Man", "Where The Bag At", "Rodeo"
    ],
    albums: [
      "RAW", "City On Lock", "Girl Code", "Period"
    ]
  },
  {
    name: "Yung Miami",
    photo: "https://i.pinimg.com/236x/6b/78/2c/6b782c1e939f06eda26a715eeea02257.jpg",
    songs: [
      "Rap Freaks", "Act Up", "Good Love", "CFWU", "50/50", "Pussy Talk", "I Need a Thug"
    ],
    albums: [
      "RAW", "City On Lock", "Girl Code"
    ]
  },
  {
    name: "JT",
    photo: "https://i.pinimg.com/736x/98/bb/a2/98bba246608fe09565e4242cd9645637.jpg",
    songs: [
      "Okay", "Sideways", "No Bars", "JT First Day Out", "Pick A Side", "Servin", "Uncle Al", "90s Baby"
    ],
    albums: [
      "City Cinderella", "RAW", "City On Lock"
    ]
  },
  {
    name: "Beyoncé",
    photo: "https://i.pinimg.com/1200x/56/a6/46/56a646b49cd65eb7c03cbc10d7f2d9d6.jpg",
    songs: [
      "TEXAS HOLD 'EM", "CUFF IT", "BREAK MY SOUL", "Halo", "Single Ladies (Put a Ring on It)", "Crazy in Love", "Formation", "AMERICA HAS A PROBLEM", "II MOST WANTED", "Drunk in Love"
    ],
    albums: [
      "COWBOY CARTER", "RENAISSANCE", "Lemonade", "BEYONCÉ", "I Am... Sasha Fierce", "Dangerously in Love"
    ]
  },
  {
    name: "Lana Del Rey",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Lana_Del_Rey_at_the_Met_Gala_2024.jpg/800px-Lana_Del_Rey_at_the_Met_Gala_2024.jpg",
    songs: [
      "Summertime Sadness", "Video Games", "Born to Die", "Doin' Time", "Young and Beautiful", "Say Yes to Heaven", "A&W", "West Coast", "Radio", "Ride"
    ],
    albums: [
      "Did you know that there's a tunnel under Ocean Blvd", "Norman Fucking Rockwell!", "Born to Die", "Ultraviolence", "Lust for Life"
    ]
  },
  {
    name: "Bad Bunny",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Bad_Bunny_2019_by_Glenn_Francis_%28cropped%29.jpg/800px-Bad_Bunny_2019_by_Glenn_Francis_%28cropped%29.jpg",
    songs: [
      "Monaco", "Tití Me Preguntó", "Me Porto Bonito", "Moscow Mule", "Dákiti", "WHERE SHE GOES", "Safaera", "Yo Perreo Sola", "Efecto", "Ojitos Lindos"
    ],
    albums: [
      "nadie sabe lo que va a pasar mañana", "Un Verano Sin Ti", "El Último Tour Del Mundo", "YHLQMDLG", "X 100PRE"
    ]
  },
  {
    name: "Travis Scott",
    photo: "https://i.pinimg.com/1200x/6c/3f/40/6c3f4038ae25250a00841cf043549e0e.jpg",
    songs: [
      "SICKO MODE", "FE!N", "Goosebumps", "MELTDOWN", "MY EYES", "HIGHEST IN THE ROOM", "Antidote", "BUTTERFLY EFFECT", "I KNOW ?", "TELEKINESIS"
    ],
    albums: [
      "UTOPIA", "ASTROWORLD", "Birds in the Trap Sing McKnight", "Rodeo", "JACKBOYS"
    ]
  },
  {
    name: "Lady Gaga",
    photo: "https://i.pinimg.com/736x/cd/1b/86/cd1b86c1e8adfb1d8c4acfd2518b11f5.jpg",
    songs: [
      "Die With A Smile", "Bad Romance", "Poker Face", "Just Dance", "Shallow", "Rain On Me", "Born This Way", "Applause", "Judas", "Alejandro"
    ],
    albums: [
      "Harlequin", "Chromatica", "Joanne", "ARTPOP", "Born This Way", "The Fame Monster"
    ]
  },
  {
    name: "Rihanna",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Rihanna_Fenty_2018.png/800px-Rihanna_Fenty_2018.png",
    songs: [
      "Diamonds", "Umbrella", "Work", "We Found Love", "Needed Me", "Love on the Brain", "Stay", "Only Girl (In the World)", "S&M", "Disturbia"
    ],
    albums: [
      "ANTI", "Unapologetic", "Talk That Talk", "Loud", "Good Girl Gone Bad"
    ]
  },
  {
    name: "Justin Bieber",
    photo: "https://i.pinimg.com/1200x/74/89/5c/74895c8506cc0be81112bfb541ebc79d.jpg",
    songs: [
      "Peaches", "Ghost", "Stay", "Sorry", "Love Yourself", "What Do You Mean?", "Baby", "Yummy", "Intentions", "Boyfriend"
    ],
    albums: [
      "Justice", "Changes", "Purpose", "Believe", "My World 2.0"
    ]
  },
  {
    name: "Morgan Wallen",
    photo: "https://i.pinimg.com/736x/9c/e4/01/9ce40157f3637140cc4ab816ad333999.jpg",
    songs: [
      "Last Night", "Thinkin' Bout Me", "You Proof", "Wasted on You", "Whiskey Glasses", "Chasin' You", "I Had Some Help", "Cowgirls", "Thought You Should Know", "Sand in My Boots"
    ],
    albums: [
      "One Thing at a Time", "Dangerous: The Double Album", "If I Know Me"
    ]
  },
  {
    name: "Tate McRae",
    photo: "https://i.pinimg.com/736x/af/7b/f3/af7bf3c76f56c88c0ea55c8277e710a8.jpg",
    songs: [
      "greedy", "exes", "you broke me first", "2 hands", "she's all i wanna be", "run for the hills", "10:35", "grave", "hurt my feelings", "guilty conscience"
    ],
    albums: [
      "THINK LATER", "i used to think i could fly", "too young to be sad"
    ]
  },
  {
    name: "Playboi Carti",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cc/Playboi_Carti_at_Wireless_2024.jpg/800px-Playboi_Carti_at_Wireless_2024.jpg",
    songs: [
      "Magnolia", "Sky", "Shoota", "wokeuplikethis*", "Vamp Anthem", "FE!N", "CARNIVAL", "ILoveUIHateU", "Location", "Fell In Luv"
    ],
    albums: [
      "Whole Lotta Red", "Die Lit", "Playboi Carti", "I AM MUSIC"
    ]
  },
  {
    name: "Harry Styles",
    photo: "https://i.pinimg.com/1200x/77/8e/df/778edfc47c3fc13da6d98197e0a75348.jpg",
    songs: [
      "As It Was", "Watermelon Sugar", "Sign of the Times", "Adore You", "Late Night Talking", "Golden", "Music for a Sushi Restaurant", "Falling", "Kiwi", "Matilda"
    ],
    albums: [
      "Harry's House", "Fine Line", "Harry Styles"
    ]
  },
  {
    name: "Rosalía",
    photo: "https://i.pinimg.com/736x/d0/04/d9/d004d9dfd68553d7f459dc4ed7f2f422.jpg",
    songs: [
      "DESPECHÁ", "LA FAMA", "SAKURA", "MALAMENTE", "BIZCOCHITO", "CON ALTURA", "New Woman", "CHIRI", "CANDY", "HENTAI"
    ],
    albums: [
      "MOTOMAMI", "El Mal Querer", "Los Ángeles"
    ]
  },
  {
    name: "Tyler, The Creator",
    photo: "https://i.pinimg.com/736x/2c/21/a9/2c21a9283ce4b910a4dd771512651f2b.jpg",
    songs: [
      "Noid", "St. Chroma", "See You Again", "EARFQUAKE", "NEW MAGIC WAND", "Sticky", "WUSYANAME", "Yonkers", "ARE WE STILL FRIENDS?", "BEST INTEREST"
    ],
    albums: [
      "CHROMAKOPIA", "CALL ME IF YOU GET LOST", "IGOR", "Flower Boy", "Cherry Bomb"
    ]
  },
  {
    name: "Zach Bryan",
    photo: "https://i.pinimg.com/736x/09/f6/c5/09f6c52b44be39fed85aba5388542293.jpg",
    songs: [
      "Something in the Orange", "I Remember Everything", "Pink Skies", "Hey Driver", "Heading South", "Dawns", "Sun to Me", "Burn, Burn, Burn", "Spotless", "Oklahoma Smokeshow"
    ],
    albums: [
      "The Great American Bar Scene", "Zach Bryan", "American Heartbreak", "Elisabeth"
    ]
  },
  {
    name: "Gracie Abrams",
    photo: "https://i.pinimg.com/736x/e2/b4/7b/e2b47bf415d6f2249f9c772ba833a363.jpg",
    songs: [
      "That's So True", "I Love You, I'm Sorry", "Close to You", "us.", "Risk", "Where do we go now?", "Block me out", "Feels Like", "21", "I miss you, I'm sorry"
    ],
    albums: [
      "The Secret of Us", "Good Riddance", "This Is What It Feels Like", "minor"
    ]
  },
  {
    name: "Peso Pluma",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Peso_Pluma_2023.jpg/800px-Peso_Pluma_2023.jpg",
    songs: [
      "Ella Baila Sola", "LADY GAGA", "BELLAKEO", "QLONA", "PRC", "La Bebe", "TULUM", "TOMMY & PAMELA", "VINO TINTO", "RUBICON"
    ],
    albums: [
      "ÉXODO", "GÉNESIS", "Efectos Secundarios"
    ]
  },
  {
    name: "Adele",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Adele_2016.jpg/800px-Adele_2016.jpg",
    songs: [
      "Easy On Me", "Hello", "Rolling in the Deep", "Someone Like You", "Set Fire to the Rain", "When We Were Young", "Send My Love (To Your New Lover)", "I Drink Wine", "Chasing Pavements", "Skyfall"
    ],
    albums: [
      "30", "25", "21", "19"
    ]
  },
  {
    name: "Frank Ocean",
    photo: "https://i.pinimg.com/736x/0c/2e/6b/0c2e6b1953a40931638f7e131fc65adc.jpg",
    songs: [
      "Thinkin Bout You", "Chanel", "Nights", "Pink + White", "Novacane", "Ivy", "Lost", "Pyramids", "In My Room", "Godspeed"
    ],
    albums: [
      "Blonde", "Channel Orange", "Nostalgia, Ultra", "Endless"
    ]
  },
  {
    name: "Nicki Minaj",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/Nicki_Minaj_at_the_2024_Met_Gala.jpg/800px-Nicki_Minaj_at_the_2024_Met_Gala.jpg",
    songs: [
      "Super Freaky Girl", "Starships", "Anaconda", "Super Bass", "Everybody", "FTCU", "Chun-Li", "Red Ruby Da Sleeze", "Trollz", "Moment 4 Life"
    ],
    albums: [
      "Pink Friday 2", "Queen", "The Pinkprint", "Pink Friday: Roman Reloaded", "Pink Friday"
    ]
  },
  {
    name: "Lorde",
    photo: "https://i.pinimg.com/736x/d5/53/ca/d553ca8ab622aae33b13840a437b47fd.jpg",
    songs: [
      "Royals", "Green Light", "Solar Power", "Team", "Liability", "Supercut", "Ribs", "Mood Ring", "Tennis Court", "Perfect Places"
    ],
    albums: [
      "Solar Power", "Melodrama", "Pure Heroine"
    ]
  },
  {
    name: "Diddy",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Sean_Combs_Cannes_2012_%283x4_cropped_2%29.jpg/500px-Sean_Combs_Cannes_2012_%283x4_cropped_2%29.jpg",
    songs: [
      "I'll Be Missing You", "Bad Boy for Life", "Coming Home", "Can't Nobody Hold Me Down",
      "I Need a Girl (Pt. 1)", "I Need a Girl (Pt. 2)", "Mo Money Mo Problems", "Last Night",
      "Gotta Move On", "Another One of Me"
    ],
    albums: [
      "No Way Out", "The Love Album: Off the Grid", "Press Play", "Forever", "The Saga Continues..."
    ]
  },
  {
    name: "Tinashe",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Tinashe_at_Coachella_2024_-_04_%28cropped%29.jpg/500px-Tinashe_at_Coachella_2024_-_04_%28cropped%29.jpg",
    songs: [
      "Nasty", "2 On", "Bouncin", "No Broke Boys", "All Hands on Deck",
      "Needs", "Throw a Fit", "Company", "Flame", "Die a Little Bit", "Like I Used To"
    ],
    albums: [
      "Quantum Baby", "BB/ANG3L", "333", "Songs for You", "Aquarius", "Joyride"
    ]
  },
  {
    name: "Ella Langley",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Ella_Langley_2026_%28cropped%29.jpg/500px-Ella_Langley_2026_%28cropped%29.jpg",
    songs: [
      "you look like you love me", "Choosin' Texas", "That's Why We Fight", "Paint the Town Blue",
      "hungover", "Country Boy's Dream Girl", "Nicotine", "Strangers", "better be tough", "weren't for the wind"
    ],
    albums: [
      "hungover", "still hungover", "Excuse the Mess"
    ]
  },
  {
    name: "Monaleo",
    photo: "https://upload.wikimedia.org/wikipedia/commons/a/a5/Monaleo_2025.png",
    songs: [
      "Beating Down Yo Block", "We Not Humping", "Body Bag", "Hands Up", "Asskickin", "Ridgemont Baby", "Suck It Up", "Miss U Already", "Don't Look At Me"
    ],
    albums: [
      "Where the Flowers Nowhere Grow", "Beating Down Yo Block"
    ]
  },
  {
    name: "Future",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Future_-_Openair_Frauenfeld_2019_01_%28cropped2%29.jpg/800px-Future_-_Openair_Frauenfeld_2019_01_%28cropped2%29.jpg",
    songs: [
      "Mask Off", "Wait For U", "March Madness", "Life Is Good", "Superhero", "Fuck Up Some Commas", "Codeine Crazy", "Low Life", "Puffin on Zootiez", "Stick Talk"
    ],
    albums: [
      "DS2", "I NEVER LIKED YOU", "High Off Life", "HNDRXX", "Monster"
    ]
  },
  {
    name: "21 Savage",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/21_Savage_2018.jpg/800px-21_Savage_2018.jpg",
    songs: [
      "redrum", "Bank Account", "a lot", "Runnin", "Glock in My Lap", "all of me", "ball w/o you", "nee-nah", "pop ur shit", "monster"
    ],
    albums: [
      "american dream", "i am > i was", "Savage Mode II", "Issa Album"
    ]
  },
  {
    name: "Lil Baby",
    photo: "https://upload.wikimedia.org/wikipedia/commons/4/46/Lil_Baby_2023.png",
    songs: [
      "Drip Too Hard", "Freestyle", "Yes Indeed", "Woah", "The Bigger Picture", "California Breeze", "In a Minute", "Close Friends", "Pure Cocaine", "Heyy"
    ],
    albums: [
      "My Turn", "It's Only Me", "Harder Than Ever", "Street Gossip"
    ]
  },
  {
    name: "Gunna",
    photo: "https://i.pinimg.com/736x/f6/d8/0e/f6d80e93d42ec88c039951fd1b0f6b0d.jpg",
    songs: [
      "fukumean", "pushin P", "one of wun", "bread & butter", "Too Easy", "Top Off", "whatsapp (wats echt)", "prada dem", "banking on me", "pedestrian"
    ],
    albums: [
      "a Gift & a Curse", "One of Wun", "DS4EVER", "WUNNA"
    ]
  },
  {
    name: "Central Cee",
    photo: "https://i.pinimg.com/736x/9c/28/d6/9c28d6eb60c800827a0d01751617eeba.jpg",
    songs: [
      "Doja", "Sprinter", "Band4Band", "LET GO", "Loading", "Obsessed With You", "Commitment Issues", "Khabib", "Day in the Life", "Moi"
    ],
    albums: [
      "23", "Wild West"
    ]
  },
  {
    name: "Riley Green",
    photo: "https://i.pinimg.com/736x/ac/9f/91/ac9f912ec7375be49aa6234c97a018d9.jpg",
    songs: [
      "you look like you love me", "Don't Mind If I Do", "There Was This Girl", "I Wish Grandpas Never Died", "Different 'Round Here", "Damn Good Day to Leave", "Georgia Boy", "Worst Way", "Half of Me", "In Love By Now"
    ],
    albums: [
      "Ain't My Last Rodeo", "Don't Mind If I Do", "Different 'Round Here"
    ]
  },
  {
    name: "HARDY",
    photo: "https://upload.wikimedia.org/wikipedia/commons/0/0b/Hardy_chilling_on_tour_bus_before_concert_in_South_Carolina.jpg",
    songs: [
      "Wait in the Truck", "TRUCK BED", "ONE BEER", "GIVE HEAVEN SOME HELL", "Never Met Anyone Like You", "A ROCK", "BOOTS", "sold out", "JACK", "RED"
    ],
    albums: [
      "the mockingbird & THE CROW", "A ROCK", "Quit!!"
    ]
  },
  {
    name: "Koe Wetzel",
    photo: "https://upload.wikimedia.org/wikipedia/commons/5/58/Koe_Wetzel_2026_%28cropped%29.jpg",
    songs: [
      "That's Why We Fight", "High Road", "Sweet Dreams", "Something to Talk About", "Drunk Driving", "Good Die Young", "Creeps", "April Showers", "Fuss & Fight", "Ragweed"
    ],
    albums: [
      "9 Lives", "Hell Paso", "Sellout", "Harold Saul High"
    ]
  },
  {
    name: "Kameron Marlowe",
    photo: "https://upload.wikimedia.org/wikipedia/commons/3/32/LLKMPic.png",
    songs: [
      "Strangers", "Giving You Up", "Burn 'Em All", "Tennessee Don't Mind", "Steady Heart", "Girl on Fire", "Keepin' the Lights On", "Over Now", "Ain't Enough Whiskey", "Does It Matter"
    ],
    albums: [
      "Keepin' the Lights On", "We Were Cowboys"
    ]
  },
  {
    name: "Miranda Lambert",
    photo: "https://upload.wikimedia.org/wikipedia/commons/e/e1/Miranda-Lambert-Bandwagon-Tour-2019.jpg",
    songs: [
      "The House That Built Me", "Bluebird", "Gunpowder & Lead", "Mama's Broken Heart", "Kerosene", "Tin Man", "Little Red Wagon", "Somethin' Bad", "White Liar", "Drunk (And I Don't Wanna Go Home)"
    ],
    albums: [
      "Postcards from Texas", "Palomino", "Wildcard", "The Weight of These Wings", "Platinum", "Four the Record"
    ]
  },
  {
    name: "Tanner Usrey",
    photo: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/28/9c/b3/289cb327-6612-38a7-c2ee-40a4c05836f3/075679659330.jpg/600x600bb.jpg",
    songs: [
      "Beautiful Lies", "Take Me Home", "Come Back Down", "Give It Some Time", "Sirens", "Pick Up Your Phone", "Make You Cry", "Destiny", "Gettin' By", "With You"
    ],
    albums: [
      "Crossing Lines", "Medicine Man"
    ]
  },
  {
    name: "BigXthaPlug",
    photo: "https://upload.wikimedia.org/wikipedia/commons/0/09/BigXthaPlug_2026.png",
    songs: [
      "Texas", "Mmhmm", "Hell at Night", "Boy", "Take Care", "The Biggest", "Primetime", "Levels", "Back On My BS", "Change Me"
    ],
    albums: [
      "AMAR", "Take Care", "MEET THE BIGGEST"
    ]
  },
  {
    name: "Gretchen Wilson",
    photo: "https://upload.wikimedia.org/wikipedia/commons/4/4c/Gretchen_Wilson_at_Little_Creek_Amphibious_Base%2C_8_August_2008.jpg",
    songs: [
      "Redneck Woman", "Here for the Party", "When I Think About Cheatin'", "All Jacked Up", "Homewrecker", "California Girls", "I'd Love to Be Your Last", "Work Hard, Play Harder", "Pocahontas Proud", "One of the Boys"
    ],
    albums: [
      "Here for the Party", "All Jacked Up", "One of the Boys", "Right on Time"
    ]
  },
  {
    name: "Jamey Johnson",
    photo: "https://upload.wikimedia.org/wikipedia/commons/b/bb/Jamey_Johnson_2016_%2826977803203%29.jpg",
    songs: [
      "In Color", "High Cost of Living", "Give It Away", "Between Jennings and Jones", "Playing the Part", "The Dollar", "My Way to You", "Can't Cash My Checks", "Lead Me On", "That's Why I Write Songs"
    ],
    albums: [
      "That Lonesome Song", "The Guitar Song", "The Dollar", "Living for a Song"
    ]
  },
  {
    name: "Elle King",
    photo: "https://upload.wikimedia.org/wikipedia/commons/7/7d/Elle_King_at_the_2015_Interstellar_Rodeo.jpg",
    songs: [
      "Ex's & Oh's", "Drunk (And I Don't Wanna Go Home)", "Worth a Shot", "America's Sweetheart", "Tulsa", "Shame", "Good Girls", "Under the Influence", "Baby Outlaw", "Wild Love"
    ],
    albums: [
      "Come Get Your Wife", "Shake the Spirit", "Love Stuff"
    ]
  },
  {
    name: "Elton John",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Elton_John_2011_Shankbone_2.JPG/800px-Elton_John_2011_Shankbone_2.JPG",
    songs: ["Cold Heart", "Rocket Man", "Tiny Dancer", "I'm Still Standing", "Bennie and the Jets", "Your Song", "Don't Go Breaking My Heart", "Crocodile Rock", "Sacrifice", "Goodbye Yellow Brick Road"],
    albums: ["The Lockdown Sessions", "Goodbye Yellow Brick Road", "Honky Château", "Madman Across the Water", "Captain Fantastic"]
  },
  {
    name: "Calvin Harris",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Calvin_Harris_at_the_2015_ARIA_Awards_%28cropped%29.jpg/800px-Calvin_Harris_at_the_2015_ARIA_Awards_%28cropped%29.jpg",
    songs: ["One Kiss", "Summer", "Feel So Close", "This Is What You Came For", "How Deep Is Your Love", "We Found Love", "Sweet Nothing", "Blame", "Outside", "Potion"],
    albums: ["18 Months", "Motion", "Funk Wav Bounces Vol. 1", "Funk Wav Bounces Vol. 2", "I Created Disco"]
  },
  {
    name: "BLACKPINK",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b8/Blackpink_publcity_photo_by_YG_Entertainment_%28cropped%29.jpg/800px-Blackpink_publcity_photo_by_YG_Entertainment_%28cropped%29.jpg",
    songs: ["Kiss and Make Up", "How You Like That", "Pink Venom", "Shut Down", "DDU-DU DDU-DU", "Kill This Love", "As If It's Your Last", "Lovesick Girls", "Boombayah", "Ice Cream"],
    albums: ["BORN PINK", "THE ALBUM", "Square Up", "Kill This Love"]
  },
  {
    name: "DaBaby",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/DaBaby_in_2019.png/800px-DaBaby_in_2019.png",
    songs: ["Levitating (Remix)", "ROCKSTAR", "Suge", "BOP", "VIBEZ", "Masterpiece", "Red Light Green Light", "Ball If I Want To"],
    albums: ["BLAME IT ON BABY", "KIRK", "Baby on Baby", "Baby On Baby 2"]
  },
  {
    name: "Sean Paul",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/Sean_Paul_2012.jpg/800px-Sean_Paul_2012.jpg",
    songs: ["No Lie", "Temperature", "Get Busy", "Cheap Thrills", "Rockabye", "We Be Burnin'", "Give It Up to Me", "She Doesn't Mind", "Like Glue", "Mad Love"],
    albums: ["Dutty Rock", "The Trinity", "Imperial Blaze", "Live N Livin", "Mad Love the Prequel"]
  },
  {
    name: "Martin Garrix",
    photo: "https://i.pinimg.com/1200x/a6/f2/ac/a6f2acb17357289c5dfbeba472512c60.jpg",
    songs: ["Scared to Be Lonely", "Animals", "In the Name of Love", "There for You", "Tremor", "Summer Days", "High on Life", "Byte", "Ocean", "Follow"],
    albums: ["Sentio", "The Martin Garrix Experience", "Seven"]
  },
  {
    name: "Mark Ronson",
    photo: "https://i.pinimg.com/736x/57/b0/f1/57b0f18908bd734b46dc9639cefc2f79.jpg",
    songs: ["Electricity", "Uptown Funk", "Shallow", "Nothing Breaks Like a Heart", "Valerie", "Find U Again", "Late Night Feelings", "Dance the Night"],
    albums: ["Late Night Feelings", "Uptown Special", "Version", "Record Collection"]
  },
  {
    name: "Diplo",
    photo: "https://i.pinimg.com/1200x/71/9e/7a/719e7ab20495efb3b16d1629b1109e21.jpg",
    songs: ["Electricity", "Where Are Ü Now", "Lean On", "Heartless", "Genius", "Audio", "Cold Water", "Close to Me"],
    albums: ["Diplo", "Diplo Presents Thomas Wesley", "Chapter 2: Swamp Savant"]
  },
  {
    name: "J Balvin",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/J_Balvin_2019.jpg/800px-J_Balvin_2019.jpg",
    songs: ["Un Día (One Day)", "Mi Gente", "Ay Vamos", "Ginza", "I Like It", "LA CANCIÓN", "Rojo", "Que Pretendes", "In Da Getto", "Morado"],
    albums: ["Vibras", "Colores", "Energía", "JOSE", "Rayo"]
  },
  {
    name: "Tainy",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Tainy_in_2020.jpg/800px-Tainy_in_2020.jpg",
    songs: ["Un Día (One Day)", "Lo Siento BB:/", "Callaíta", "I Can't Get Enough", "Adicto", "Agua", "Mojabi Ghost", "PASIEMPRE"],
    albums: ["DATA", "DYNASTY", "Neon16 Tape: The Kids That Grew Up On Reggaeton"]
  },
  {
    name: "Kylie Minogue",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/Kylie_Minogue_2019_by_Glenn_Francis.jpg/800px-Kylie_Minogue_2019_by_Glenn_Francis.jpg",
    songs: ["Real Groove", "Can't Get You Out of My Head", "Padam Padam", "Spinning Around", "Love at First Sight", "All the Lovers", "In Your Eyes", "Come into My World", "Slow", "Tension"],
    albums: ["Fever", "Tension", "Disco", "Light Years", "Aphrodite"]
  },
  {
    name: "Gwen Stefani",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Gwen_Stefani_at_The_Voice_2023.png/800px-Gwen_Stefani_at_The_Voice_2023.png",
    songs: ["Physical (Remix)", "Hollaback Girl", "The Sweet Escape", "Rich Girl", "What You Waiting For?", "Don't Speak", "Just a Girl", "Spiderwebs", "Cool", "Luxurious"],
    albums: ["Love. Angel. Music. Baby.", "The Sweet Escape", "This Is What the Truth Feels Like", "Bouquet"]
  },
  {
    name: "Madonna",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Madonna_Rebel_Heart_Tour_2015_-_Stockholm_%2823051472299%29_%28cropped%29.jpg/800px-Madonna_Rebel_Heart_Tour_2015_-_Stockholm_%2823051472299%29_%28cropped%29.jpg",
    songs: ["Levitating (Remix)", "Like a Virgin", "Vogue", "Material Girl", "Hung Up", "Like a Prayer", "Frozen", "Ray of Light", "La Isla Bonita", "4 Minutes"],
    albums: ["Like a Virgin", "Like a Prayer", "Ray of Light", "Confessions on a Dance Floor", "True Blue"]
  },
  {
    name: "The Blessed Madonna",
    photo: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&auto=format&fit=crop&q=80",
    songs: ["Marea (We've Lost Dancing)", "Mercy", "Serotonin Moonbeams", "Happier", "He Is the Voice I Hear", "Carry Me Higher"],
    albums: ["Godspeed", "Club Future Nostalgia"]
  },
  {
    name: "Angèle",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Ang%C3%A8le_Cannes_2019.jpg/800px-Ang%C3%A8le_Cannes_2019.jpg",
    songs: ["Fever", "Balance ton quoi", "Tout oublier", "Bruxelles je t'aime", "Oui ou non", "Libre", "Ta reine", "Amour, Haine & Danger"],
    albums: ["Brol", "Nonante-Cinq"]
  },
  {
    name: "FKA twigs",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/FKA_twigs_2019.png/800px-FKA_twigs_2019.png",
    songs: ["cellophane", "tears in the club", "two weeks", "killer", "papi bones", "water me", "holy terrain", "pendulum"],
    albums: ["MAGDALENE", "CAPRISONGS", "LP1", "EUSEXUA"]
  },
  {
    name: "Andrea Bocelli",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Andrea_Bocelli_2019.jpg/800px-Andrea_Bocelli_2019.jpg",
    songs: ["If Only", "Time to Say Goodbye", "Vivo per lei", "Because We Believe", "The Prayer", "Bésame Mucho", "Fall on Me", "Canto della Terra"],
    albums: ["Sì", "Romanza", "Amore", "Cinema", "Bocelli"]
  },
  {
    name: "Miguel",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/Miguel_2013.jpg/800px-Miguel_2013.jpg",
    songs: ["Lost in Your Light", "Adorn", "Sure Thing", "Sky Walker", "Coffee", "Do You...", "waves", "Remember Me"],
    albums: ["Kaleidoscope Dream", "Wildheart", "War & Leisure", "All I Want Is You"]
  },
  {
    name: "Young Thug",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Young_Thug_in_2019.png/800px-Young_Thug_in_2019.png",
    songs: ["Potion", "Go Crazy", "The London", "Hot", "Ski", "Pick Up the Phone", "Lifestyle", "Check", "Digits", "Relationship"],
    albums: ["So Much Fun", "Punk", "BUSINESS IS BUSINESS", "JEFFERY", "Barter 6"]
  },
  {
    name: "Troye Sivan",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/Troye_Sivan_2018.png/800px-Troye_Sivan_2018.png",
    songs: ["Rush", "One of Your Girls", "Got Me Started", "Youth", "My My My!", "Dance to This", "Strawberries & Cigarettes", "Bloom"],
    albums: ["Something to Give Each Other", "Bloom", "Blue Neighbourhood"]
  },
  {
    name: "Coldplay",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/Coldplay_-_Manchester_2023.jpg/800px-Coldplay_-_Manchester_2023.jpg",
    songs: ["Yellow", "Viva La Vida", "The Scientist", "Fix You", "Something Just Like This", "A Sky Full of Stars", "Paradise", "My Universe", "Clocks", "Hymn for the Weekend"],
    albums: ["A Rush of Blood to the Head", "Parachutes", "Viva la Vida or Death and All His Friends", "Ghost Stories", "Music of the Spheres", "Moon Music"]
  },
  {
    name: "Chris Martin",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Chris_Martin_2017.jpg/800px-Chris_Martin_2017.jpg",
    songs: ["Homesick", "Heaven", "Let Somebody Go", "Homecoming", "Princess of China", "Beach Chair"],
    albums: []
  },
  {
    name: "Tame Impala",
    photo: "https://i.pinimg.com/736x/03/dd/da/03dddac896efd1db7331b0b8d93dccdb.jpg",
    songs: ["The Less I Know the Better", "Borderline", "Let It Happen", "Lost in Yesterday", "Feels Like We Only Go Backwards", "Elephant", "Breathe Deeper", "New Person, Same Old Mistakes"],
    albums: ["Currents", "The Slow Rush", "Lonerism", "Innerspeaker"]
  },
  {
    name: "Wizkid",
    photo: "https://i.pinimg.com/736x/1c/4f/c3/1c4fc3bbe161f03a41e72ef06d9d3898.jpg",
    songs: ["Essence", "Ojuelegba", "Come Closer", "Ginger", "Bad To Me", "Money & Love", "2 Sugar", "Joro", "Fever"],
    albums: ["Made in Lagos", "More Love, Less Ego", "Sounds from the Other Side", "Ayo", "Morayo"]
  },
  {
    name: "Wale",
    photo: "https://i.pinimg.com/1200x/02/39/7c/02397c92db2a6bc03f7611fb31a2862a.jpg",
    songs: ["My Love", "Lotus Flower Bomb", "On Chill", "Bad", "No Hands", "Pole Dancer", "Matrimony", "The Matrimony"],
    albums: ["Ambition", "The Gifted", "The Album About Nothing", "Wow... That's Crazy", "Folarin II"]
  },
  {
    name: "Major Lazer",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/Major_Lazer_2015.jpg/800px-Major_Lazer_2015.jpg",
    songs: ["Lean On", "Cold Water", "Light It Up", "Watch Out for This", "Know No Better", "Que Calor", "Original Don", "Get Free"],
    albums: ["Peace Is the Mission", "Music Is the Weapon", "Free the Universe", "Guns Don't Kill People... Lazers Do"]
  },
  {
    name: "Silk City",
    photo: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80",
    songs: ["Electricity", "New Love", "Only Can Get Better", "Feel About You", "Loud"],
    albums: ["Electricity"]
  },
  {
    name: "Pnau",
    photo: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80",
    songs: ["Cold Heart", "Go Bang", "Chameleon", "Solid Gold", "The Drugs", "All of Us", "River"],
    albums: ["Chaucer", "Changa", "Hyperbolic", "Pnau"]
  },
  {
    name: "BROCKHAMPTON",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Brockhampton_2018.jpg/800px-Brockhampton_2018.jpg",
    songs: ["SUGAR", "BLEACH", "BOOGIE", "GOLD", "SWEET", "GUMMY", "1999 WILDFIRE", "COUNT ON ME"],
    albums: ["SATURATION", "SATURATION II", "SATURATION III", "GINGER", "ROADRUNNER: NEW LIGHT, NEW MACHINE"]
  },
  {
    name: "Gallant",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/Gallant_2016.jpg/800px-Gallant_2016.jpg",
    songs: ["Weight in Gold", "Open Up", "Episode", "Gentleman", "Sleep On It", "Bourbon", "Sharpest Edges"],
    albums: ["Ology", "Sweet Insomnia", "Neptune"]
  },
  {
    name: "SG Lewis",
    photo: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800&auto=format&fit=crop&q=80",
    songs: ["Hallucinate", "Chemicals", "Feed The Fire", "Hurting", "Warm", "Vibe Like This", "Fever Dream"],
    albums: ["times", "AudioLust & HigherLove", "Dusk", "Dark"]
  },
  {
    name: "Griff",
    photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80",
    songs: ["Black Hole", "One Night", "Shade of Yellow", "Head on Fire", "Miss Me Too", "Walk"],
    albums: ["One Foot in Front of the Other", "Vertigo"]
  },
  {
    name: "Demi Lovato",
    photo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Demi_Lovato_in_2020.jpg/800px-Demi_Lovato_in_2020.jpg",
    songs: ["Sorry Not Sorry", "Cool for the Summer", "Heart Attack", "Confident", "Skyscraper", "Give Your Heart a Break", "Solo"],
    albums: ["Tell Me You Love Me", "Confident", "DEMI", "HOLY FVCK", "Dancing with the Devil"]
  }
];

export const ALBUM_COVERS: Record<string, string> = {
  "Invasion of Privacy": "https://upload.wikimedia.org/wikipedia/en/a/ab/Cardi_B_-_Invasion_of_Privacy.png",
  "Gangsta Bitch Music, Vol. 1": "https://upload.wikimedia.org/wikipedia/en/e/e3/Cardi_B_-_Gangsta_Bitch_Music%2C_Vol._1.jpg",
  "Gangsta Bitch Music, Vol. 2": "https://upload.wikimedia.org/wikipedia/en/2/23/Cardi_B_-_Gangsta_Bitch_Music%2C_Vol._2.jpg",
  "Under Construction": "https://upload.wikimedia.org/wikipedia/en/5/52/Missy_Elliott_-_Under_Construction.jpg",
  "Supa Dupa Fly": "https://upload.wikimedia.org/wikipedia/en/6/6f/Missy_Elliott_-_Supa_Dupa_Fly.jpg",
  "Miss E... So Addictive": "https://upload.wikimedia.org/wikipedia/en/e/e9/Miss_E..._So_Addictive.jpg",
  "This Is Not a Test!": "https://upload.wikimedia.org/wikipedia/en/c/ca/Missy_Elliott_-_This_Is_Not_a_Test%21.jpg",
  "The Cookbook": "https://upload.wikimedia.org/wikipedia/en/d/da/Missy_Elliott_-_The_Cookbook.jpg",
  "Short n' Sweet": "https://upload.wikimedia.org/wikipedia/en/0/08/Sabrina_Carpenter_-_Short_n%27_Sweet.png",
  "Emails I Can't Send": "https://upload.wikimedia.org/wikipedia/en/c/c9/Sabrina_Carpenter_-_Emails_I_Can%27t_Send.png",
  "GNX": "https://upload.wikimedia.org/wikipedia/en/7/70/Kendrick_Lamar_-_GNX.png",
  "DAMN.": "https://upload.wikimedia.org/wikipedia/en/5/51/Kendrick_Lamar_-_Damn.png",
  "Mr. Morale & The Big Steppers": "https://upload.wikimedia.org/wikipedia/en/e/e1/Kendrick_Lamar_-_Mr._Morale_%26_the_Big_Steppers.png",
  "F-1 Trillion": "https://upload.wikimedia.org/wikipedia/en/d/da/Post_Malone_-_F-1_Trillion.png",
  "Austin": "https://upload.wikimedia.org/wikipedia/en/c/c1/Austin_-_Post_Malone.png",
  "Hollywood's Bleeding": "https://upload.wikimedia.org/wikipedia/en/d/df/Post_Malone_-_Hollywood%27s_Bleeding.png",
  "The Rise and Fall of a Midwest Princess": "https://upload.wikimedia.org/wikipedia/en/5/51/Chappell_Roan_-_The_Rise_and_Fall_of_a_Midwest_Princess.png",
  "Radical Optimism": "https://upload.wikimedia.org/wikipedia/en/8/87/Dua_Lipa_-_Radical_Optimism.png",
  "Future Nostalgia": "https://upload.wikimedia.org/wikipedia/en/f/f5/Dua_Lipa_-_Future_Nostalgia_%28Official_Album_Cover%29.png",
  "Currents": "https://upload.wikimedia.org/wikipedia/en/9/9b/Tame_Impala_-_Currents.png",
  "The Slow Rush": "https://upload.wikimedia.org/wikipedia/en/d/d1/Tame_Impala_-_The_Slow_Rush.png",
  "A Rush of Blood to the Head": "https://upload.wikimedia.org/wikipedia/en/6/6e/Coldplay_-_A_Rush_of_Blood_to_the_Head.jpg",
  "Viva la Vida or Death and All His Friends": "https://upload.wikimedia.org/wikipedia/en/2/25/Coldplay_-_Viva_la_Vida_or_Death_and_All_His_Friends.jpg",
  "Music of the Spheres": "https://upload.wikimedia.org/wikipedia/en/6/6a/Coldplay_-_Music_of_the_Spheres.png",
  "Made in Lagos": "https://upload.wikimedia.org/wikipedia/en/2/21/Wizkid_-_Made_in_Lagos.png",
  "Ambition": "https://upload.wikimedia.org/wikipedia/en/8/82/WaleAmbitionCover.jpg",
  "Peace Is the Mission": "https://upload.wikimedia.org/wikipedia/en/f/f3/Major_Lazer_-_Peace_Is_the_Mission.png",
  "GINGER": "https://upload.wikimedia.org/wikipedia/en/4/4f/Brockhampton_-_Ginger.png",
  "Ology": "https://upload.wikimedia.org/wikipedia/en/9/91/Gallant_-_Ology.png",
  "times": "https://upload.wikimedia.org/wikipedia/en/9/98/SG_Lewis_-_Times.png",
  "One Foot in Front of the Other": "https://upload.wikimedia.org/wikipedia/en/7/75/Griff_-_One_Foot_in_Front_of_the_Other.png",
  "SOS": "https://upload.wikimedia.org/wikipedia/en/2/2c/SZA_-_S.O.S.png",
  "Ctrl": "https://upload.wikimedia.org/wikipedia/en/b/bf/SZA_-_Ctrl_cover.png",
  "For All The Dogs": "https://upload.wikimedia.org/wikipedia/en/4/4d/Drake_-_For_All_the_Dogs.png",
  "Certified Lover Boy": "https://upload.wikimedia.org/wikipedia/en/7/79/Drake_-_Certified_Lover_Boy.png",
  "Scorpion": "https://upload.wikimedia.org/wikipedia/en/9/90/Scorpion_by_Drake.jpg",
  "Her Loss": "https://upload.wikimedia.org/wikipedia/en/3/3a/Drake_and_21_Savage_-_Her_Loss.png",
  "Views": "https://upload.wikimedia.org/wikipedia/en/a/af/Drake_-_Views_cover.jpg",
  "Take Care": "https://upload.wikimedia.org/wikipedia/en/a/ae/Drake_-_Take_Care_cover.jpg",
  "Nothing Was the Same": "https://upload.wikimedia.org/wikipedia/en/4/42/Drake_-_Nothing_Was_the_Same_cover.png",
  "COYOTE": "https://images.genius.com/00e84b86851ebaeec5eecb2d2f7fe70a.1000x1000x1.png",
  "Unreal Unearth": "https://upload.wikimedia.org/wikipedia/en/8/8a/Hozier_-_Unreal_Unearth.png",
  "Hozier": "https://upload.wikimedia.org/wikipedia/en/4/46/Hozier_-_Hozier_%28album%29.png",
  "I've Tried Everything But Therapy": "https://upload.wikimedia.org/wikipedia/en/e/e0/Teddy_Swims_-_I%27ve_Tried_Everything_but_Therapy_%28Part_1%29.png",
  "From Zero": "https://upload.wikimedia.org/wikipedia/en/8/8e/Linkin_Park_-_From_Zero.png",
  "Hybrid Theory": "https://upload.wikimedia.org/wikipedia/en/2/2a/Linkin_Park_Hybrid_Theory_Album_Cover.jpg",
  "Clancy": "https://upload.wikimedia.org/wikipedia/en/8/8e/Twenty_One_Pilots_-_Clancy.png",
  "Blurryface": "https://upload.wikimedia.org/wikipedia/en/4/4b/Twenty_One_Pilots_-_Blurryface.png",
  "Stick Season": "https://upload.wikimedia.org/wikipedia/en/c/c9/Noah_Kahan_-_Stick_Season.png",
  "Endless Summer Vacation": "https://upload.wikimedia.org/wikipedia/en/d/d4/Miley_Cyrus_-_Endless_Summer_Vacation.png",
  "Plastic Hearts": "https://upload.wikimedia.org/wikipedia/en/b/b2/Miley_Cyrus_-_Plastic_Hearts.png",
  "Fireworks & Rollerblades": "https://upload.wikimedia.org/wikipedia/en/a/a2/Benson_Boone_-_Fireworks_%26_Rollerblades.png",
  "GLORIOUS": "https://upload.wikimedia.org/wikipedia/en/4/4e/GloRilla_-_Glorious.png",
  "Anyways, Life's Great...": "https://upload.wikimedia.org/wikipedia/en/8/87/Glorilla_-_Anyways%2C_Life%27s_Great.png",
  "WE DON'T TRUST YOU": "https://upload.wikimedia.org/wikipedia/en/c/c9/Future_and_Metro_Boomin_-_We_Don%27t_Trust_You.png",
  "HEROES & VILLAINS": "https://upload.wikimedia.org/wikipedia/en/2/23/Metro_Boomin_-_Heroes_%26_Villains.png",
  "rosie": "https://upload.wikimedia.org/wikipedia/en/4/47/Ros%C3%A9_-_Rosie.png",
  "Hurry Up Tomorrow": "https://upload.wikimedia.org/wikipedia/en/3/30/The_Weeknd_-_Hurry_Up_Tomorrow.png",
  "After Hours": "https://upload.wikimedia.org/wikipedia/en/c/c1/The_Weeknd_-_After_Hours.png",
  "Starboy": "https://upload.wikimedia.org/wikipedia/en/3/39/The_Weeknd_-_Starboy.png",
  "GUTS": "https://upload.wikimedia.org/wikipedia/en/0/03/Olivia_Rodrigo_-_Guts.png",
  "SOUR": "https://upload.wikimedia.org/wikipedia/en/b/b2/Olivia_Rodrigo_-_SOUR.png",
  "1989": "https://tse2.mm.bing.net/th/id/OIP.XGOnz-vwwLy8rpdwLonTKwHaHZ?r=0&rs=1&pid=ImgDetMain&o=7&rm=3",
  "HIT ME HARD AND SOFT": "https://tse1.mm.bing.net/th/id/OIP.RRDGU2qHsW0uG3apmnApVgHaHa?r=0&rs=1&pid=ImgDetMain&o=7&rm=3",
  "Yours Truly": "https://th.bing.com/th/id/R.2d447efdff7d165c8f6e4c9861145b56?rik=5raP2al0GNwftg&pid=ImgRaw&r=0",
  "positions": "https://tse3.mm.bing.net/th/id/OIP.egFndU2h3ongKkJPjdRO4QHaHa?r=0&rs=1&pid=ImgDetMain&o=7&rm=3",
  "Midnight Sun": "https://tse4.mm.bing.net/th/id/OIP.z09bdzg8FhhEQfV6BxfRlQHaHa?r=0&rs=1&pid=ImgDetMain&o=7&rm=3",
  "1": "https://images.genius.com/426b9344e9994f34a9b387b96fdbcc76.1000x1000x1.png",
  "Poster Girl": "https://upload.wikimedia.org/wikipedia/en/c/c1/Zara_Larsson_-_Poster_Girl.png",
  "SO GOOD": "https://tse2.mm.bing.net/th/id/OIP.PNIbD1hOuDoFP2ghIk9gDwHaHa?r=0&rs=1&pid=ImgDetMain&o=7&rm=3",
  "TYLA": "https://upload.wikimedia.org/wikipedia/en/1/1e/Tyla_album.jpg",
  "Life Support": "https://www.bongminesentertainment.com/wp-content/uploads/2021/02/Madison-Beer-22Life-Support22-cover-art.jpg",
  "Cuz I Love You": "https://upload.wikimedia.org/wikipedia/en/d/dd/Lizzo_-_Cuz_I_Love_You.png?utm_source=en.wikipedia.org&utm_campaign=parser&utm_content=thumbnail_unscaled",
  "Superache": "https://tse1.mm.bing.net/th/id/OIP.mFsXX7RtAMxzo4uS6z2OrwHaHa?r=0&rs=1&pid=ImgDetMain&o=7&rm=3",
  "Kid Krow": "https://upload.wikimedia.org/wikipedia/en/9/97/Kid_Krow_-_Conan_Gray.jpg",
  "Found Heaven": "https://t2.genius.com/unsafe/430x430/https%3A%2F%2Fimages.genius.com%2Ffc51d90545be4cf5235b112180e574d1.1000x1000x1.png",
  "In Sexxy We Trust": "https://upload.wikimedia.org/wikipedia/en/1/13/Sexyy_Red_-_In_Sexyy_We_Trust.png",
  "In Sexyy We Trust": "https://upload.wikimedia.org/wikipedia/en/1/13/Sexyy_Red_-_In_Sexyy_We_Trust.png",
  "Hood Hottest Princess": "https://upload.wikimedia.org/wikipedia/en/4/4f/Sexyy_Red_-_Hood_Hottest_Princess.jpg",
  "U, Me & My Ego": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/94/76/c1/9476c180-e179-a8df-df4b-f2a7e2173be6/26UMGIM63460.rgb.jpg/600x600bb.jpg",
  "Siren": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/ba/3f/9b/ba3f9b31-2e64-8bba-0a22-e349a0546617/23UM1IM28222.rgb.jpg/600x600bb.jpg",
  "The Other Side": "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/b3/c7/b2/b3c7b20f-c4c6-5a8d-5c0e-8d8f9f664f95/22UM1IM05925.rgb.jpg/600x600bb.jpg",
  "to hell with it": "https://tse3.mm.bing.net/th/id/OIP.S30U4GHBhiRM3_7UlZhfEwHaHa?r=0&rs=1&pid=ImgDetMain&o=7&rm=3",
  "Heaven knows": "https://upload.wikimedia.org/wikipedia/en/2/20/PinkPantheress_-_Heaven_Knows.png",
  "Y2K!": "https://upload.wikimedia.org/wikipedia/en/1/1f/Ice_Spice_-_Y2K.png",
  "Like..?": "https://upload.wikimedia.org/wikipedia/en/2/29/Ice_Spice_-_Like..%3F.png",
  "High Maintenance": "https://upload.wikimedia.org/wikipedia/en/d/d4/Saweetie_-_High_Maintenance.jpg",
  "Icy": "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/4b/c2/8d/4bc28dcb-ff2d-e431-ecf4-36aa50107807/093624902935.jpg/1200x1200bf-60.jpg",
  "Pretty Bitch Music": "https://upload.wikimedia.org/wikipedia/en/d/d4/Saweetie_-_High_Maintenance.jpg",
  "Amala": "https://upload.wikimedia.org/wikipedia/en/b/b9/Dojacatamala.png",
  "Hot Pink": "https://upload.wikimedia.org/wikipedia/en/8/87/Doja_Cat_-_Hot_Pink.png",
  "Planet Her": "https://upload.wikimedia.org/wikipedia/en/6/61/Doja_Cat_-_Planet_Her.png",
  "Scarlet": "https://upload.wikimedia.org/wikipedia/en/0/0b/Doja_Cat_-_Scarlet.png",
  "VIE": "https://upload.wikimedia.org/wikipedia/en/c/c6/Doja_Cat_-_Vie_%28Updated_Version%29.png",
  "Venus": "https://upload.wikimedia.org/wikipedia/en/4/43/Zara_Larsson_-_Venus.png",
  "True Romance": "https://upload.wikimedia.org/wikipedia/en/d/d2/Charli_XCX_-_True_Romance.png",
  "Sucker": "https://upload.wikimedia.org/wikipedia/en/0/06/Charli_XCX_-_Sucker.png",
  "Number 1 Angel": "https://upload.wikimedia.org/wikipedia/en/9/99/Charli_XCX_-_Number_1_Angel.png",
  "Pop 2": "https://upload.wikimedia.org/wikipedia/en/4/40/Charli_XCX_-_Pop_2.png",
  "Charli": "https://upload.wikimedia.org/wikipedia/en/0/00/Charli_XCX_-_Charli.png",
  "How I'm Feeling Now": "https://upload.wikimedia.org/wikipedia/en/b/bd/Charli_XCX_-_How_I%27m_Feeling_Now.png",
  "Crash": "https://upload.wikimedia.org/wikipedia/en/8/88/Charli_XCX_-_Crash.png",
  "brat": "https://upload.wikimedia.org/wikipedia/commons/6/60/Charli_XCX_-_Brat_%28album_cover%29.png",
  "Wuthering Heights": "https://upload.wikimedia.org/wikipedia/en/4/47/Wuthering_Heights_by_Charli_XCX.png",
  "I Don't Wanna Grow Up": "https://upload.wikimedia.org/wikipedia/en/2/23/I_Don%27t_Wanna_Grow_Up_by_Bebe_Rexha.png",
  "All Your Fault: Pt. 1": "https://upload.wikimedia.org/wikipedia/en/7/72/Bebe_Rexha_-_All_Your_Fault_Pt_I.png",
  "All Your Fault: Pt. 2": "https://upload.wikimedia.org/wikipedia/en/6/6f/Bebe_Rexha_-_All_Your_Fault_Pt_II.png",
  "Expectations": "https://upload.wikimedia.org/wikipedia/en/9/98/Expectations-Bebe-Rexha.png",
  "Better Mistakes": "https://upload.wikimedia.org/wikipedia/en/4/43/Bebe_Rexha_-_Better_Mistakes.png",
  "Bebe": "https://upload.wikimedia.org/wikipedia/en/0/09/Bebe_Rexha_-_Bebe.png",
  "Dirty Blonde": "https://upload.wikimedia.org/wikipedia/en/8/85/Bebe_Rexha_-_Dirty_Blonde.png",
  "CRASH": "https://upload.wikimedia.org/wikipedia/en/7/77/Kehlani_-_Crash.png",
  "blue water road": "https://upload.wikimedia.org/wikipedia/en/8/86/Kehlani_-_Blue_Water_Road.png",
  "It Was Good Until It Wasn't": "https://upload.wikimedia.org/wikipedia/en/d/d3/Kehlani_-_It_Was_Good_Until_It_Wasn%27t.png",
  "SweetSexySavage": "https://upload.wikimedia.org/wikipedia/en/0/07/Kehlani_SweetSexySavage.jpg",
  "You Should Be Here": "https://upload.wikimedia.org/wikipedia/en/7/7b/Kehlani_-_You_Should_Be_Here.jpg",
  "MEGAN": "https://upload.wikimedia.org/wikipedia/en/e/e0/Megan_Thee_Stallion_-_Megan.png",
  "Traumazine": "https://upload.wikimedia.org/wikipedia/en/b/b5/Megan_Thee_Stallion_-_Traumazine.png",
  "Good News": "https://upload.wikimedia.org/wikipedia/en/7/77/Megan_Thee_Stallion_-_Good_News.png",
  "Fever": "https://upload.wikimedia.org/wikipedia/en/f/f3/Megan_Thee_Stallion_-_Fever.png",
  "Tina Snow": "https://upload.wikimedia.org/wikipedia/en/7/7e/Megan_Thee_Stallion_-_Tina_Snow.png",
  "ORQUÍDEAS": "https://upload.wikimedia.org/wikipedia/en/0/09/Kali_Uchis_-_Orqu%C3%ADdeas.png",
  "Red Moon in Venus": "https://upload.wikimedia.org/wikipedia/en/c/cc/Kali_Uchis_-_Red_Moon_in_Venus.png",
  "Sin Miedo (del Amor y Otros Demonios)": "https://upload.wikimedia.org/wikipedia/en/5/5a/Kali_Uchis_-_Sin_Miedo_%28del_Amor_y_Otros_Demonios%29.png",
  "Isolation": "https://upload.wikimedia.org/wikipedia/en/4/4e/Kali_Uchis_-_Isolation.png",
  "Por Vida": "https://upload.wikimedia.org/wikipedia/en/4/42/Kali_Uchis_-_Por_Vida.png",
  "RAW": "https://upload.wikimedia.org/wikipedia/en/b/b3/City_Girls_-_RAW.png",
  "City On Lock": "https://upload.wikimedia.org/wikipedia/en/a/a2/City_Girls_-_City_on_Lock.png",
  "Girl Code": "https://upload.wikimedia.org/wikipedia/en/8/87/City_Girls_-_Girl_Code.png",
  "Period": "https://upload.wikimedia.org/wikipedia/en/1/15/City_Girls_-_Period.jpg",
  "City Cinderella": "https://upload.wikimedia.org/wikipedia/en/3/36/JT_-_City_Cinderella.png",
  "Yung Miami Era": "https://upload.wikimedia.org/wikipedia/en/b/b3/City_Girls_-_RAW.png",
  "COWBOY CARTER": "https://upload.wikimedia.org/wikipedia/en/0/07/Beyonc%C3%A9_-_Cowboy_Carter.png",
  "RENAISSANCE": "https://upload.wikimedia.org/wikipedia/en/a/ad/Beyonc%C3%A9_-_Renaissance.png",
  "Lemonade": "https://upload.wikimedia.org/wikipedia/en/5/53/Beyonce_-_Lemonade_%28Official_Album_Cover%29.png",
  "BEYONCÉ": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/Beyonc%C3%A9_-_Beyonc%C3%A9.svg/800px-Beyonc%C3%A9_-_Beyonc%C3%A9.svg.png",
  "I Am... Sasha Fierce": "https://upload.wikimedia.org/wikipedia/en/9/96/I_Am..._Sasha_Fierce.png",
  "Dangerously in Love": "https://upload.wikimedia.org/wikipedia/en/8/84/Dangerously_In_Love_Album%282003%29.png",
  "Did you know that there's a tunnel under Ocean Blvd": "https://upload.wikimedia.org/wikipedia/en/5/53/Lana_Del_Rey_-_Did_You_Know_That_There%27s_a_Tunnel_Under_Ocean_Blvd.png",
  "Norman Fucking Rockwell!": "https://upload.wikimedia.org/wikipedia/en/7/72/Norman_Fucking_Rockwell%21_-_Lana_Del_Rey.png",
  "Born to Die": "https://upload.wikimedia.org/wikipedia/en/2/29/BornToDieAlbumCover.png",
  "Ultraviolence": "https://upload.wikimedia.org/wikipedia/en/4/41/Lana_Del_Rey_-_Ultraviolence.png",
  "Lust for Life": "https://upload.wikimedia.org/wikipedia/en/d/d6/Lana_Del_Rey_-_Lust_for_Life.png",
  "nadie sabe lo que va a pasar mañana": "https://upload.wikimedia.org/wikipedia/en/1/1f/Bad_Bunny_-_Nadie_Sabe_Lo_Que_Va_a_Pasar_Ma%C3%B1ana.png",
  "Un Verano Sin Ti": "https://upload.wikimedia.org/wikipedia/en/a/a4/Bad_Bunny_-_Un_Verano_Sin_Ti.png",
  "El Último Tour Del Mundo": "https://upload.wikimedia.org/wikipedia/en/3/3b/Bad_Bunny_-_El_%C3%9Altimo_Tour_del_Mundo.png",
  "YHLQMDLG": "https://upload.wikimedia.org/wikipedia/en/3/3f/Bad_Bunny_-_Yhlqmdlg.png",
  "X 100PRE": "https://upload.wikimedia.org/wikipedia/en/6/6a/Bad_Bunny_-_X_100pre.png",
  "UTOPIA": "https://upload.wikimedia.org/wikipedia/en/2/23/Travis_Scott_-_Utopia.png",
  "ASTROWORLD": "https://upload.wikimedia.org/wikipedia/en/0/0b/Astroworld_by_Travis_Scott.jpg",
  "Birds in the Trap Sing McKnight": "https://upload.wikimedia.org/wikipedia/en/5/54/Travis_Scott_-_Birds_in_the_Trap_Sing_McKnight.png",
  "Rodeo": "https://upload.wikimedia.org/wikipedia/en/0/02/TravisScottRodeo.jpg",
  "JACKBOYS": "https://upload.wikimedia.org/wikipedia/en/4/41/JackBoys_cover.jpg",
  "Harlequin": "https://upload.wikimedia.org/wikipedia/en/6/62/Lady_Gaga_-_Harlequin.png",
  "Chromatica": "https://upload.wikimedia.org/wikipedia/en/a/ac/Lady_Gaga_-_Chromatica_%28official_album_cover%29.png",
  "Joanne": "https://upload.wikimedia.org/wikipedia/en/c/ce/Lady_Gaga_Joanne_Album_Cover.png",
  "ARTPOP": "https://upload.wikimedia.org/wikipedia/en/8/8b/Lady_Gaga_Artpop_album_cover.png",
  "The Fame Monster": "https://upload.wikimedia.org/wikipedia/en/4/45/The_Fame_Monster.png",
  "ANTI": "https://upload.wikimedia.org/wikipedia/en/3/32/Rihanna_-_Anti.png",
  "Unapologetic": "https://upload.wikimedia.org/wikipedia/en/9/9b/Rihanna_-_Unapologetic.png",
  "Talk That Talk": "https://upload.wikimedia.org/wikipedia/en/9/9a/Rihanna_-_Talk_That_Talk_%28standard%29.png",
  "Loud": "https://upload.wikimedia.org/wikipedia/en/d/d1/Rihanna_-_Loud.png",
  "Good Girl Gone Bad": "https://upload.wikimedia.org/wikipedia/en/f/f7/Good_Girl_Gone_Bad.png",
  "Justice": "https://upload.wikimedia.org/wikipedia/en/0/08/Justin_Bieber_-_Justice.png",
  "Changes": "https://upload.wikimedia.org/wikipedia/en/1/16/Justin_Bieber_-_Changes.png",
  "Purpose": "https://upload.wikimedia.org/wikipedia/en/2/27/Justin_Bieber_-_Purpose_%28Official_Album_Cover%29.png",
  "Believe": "https://upload.wikimedia.org/wikipedia/en/0/09/Justin_Bieber_-_Believe.png",
  "My World 2.0": "https://upload.wikimedia.org/wikipedia/en/3/36/My_World_2.0.jpg",
  "One Thing at a Time": "https://upload.wikimedia.org/wikipedia/en/0/01/Morgan_Wallen_-_One_Thing_at_a_Time.png",
  "Dangerous: The Double Album": "https://upload.wikimedia.org/wikipedia/en/e/eb/Morgan_Wallen_-_Dangerous_The_Double_Album.png",
  "If I Know Me": "https://upload.wikimedia.org/wikipedia/en/2/20/Morgan_Wallen_-_If_I_Know_Me.png",
  "THINK LATER": "https://upload.wikimedia.org/wikipedia/en/8/87/Tate_McRae_-_Think_Later.png",
  "i used to think i could fly": "https://upload.wikimedia.org/wikipedia/en/7/75/Tate_McRae_-_I_Used_to_Think_I_Could_Fly.png",
  "too young to be sad": "https://upload.wikimedia.org/wikipedia/en/e/e2/Tate_McRae_-_Too_Young_to_Be_Sad.png",
  "Whole Lotta Red": "https://upload.wikimedia.org/wikipedia/en/6/6c/Playboi_Carti_-_Whole_Lotta_Red.png",
  "Die Lit": "https://upload.wikimedia.org/wikipedia/en/7/70/Playboi_Carti_-_Die_Lit.png",
  "Playboi Carti": "https://upload.wikimedia.org/wikipedia/en/d/da/Playboi_Carti_-_Playboi_Carti.png",
  "I AM MUSIC": "https://upload.wikimedia.org/wikipedia/en/6/6c/Playboi_Carti_-_Whole_Lotta_Red.png",
  "Harry's House": "https://upload.wikimedia.org/wikipedia/en/d/d5/Harry_Styles_-_Harry%27s_House.png",
  "Fine Line": "https://upload.wikimedia.org/wikipedia/en/b/b1/Harry_Styles_-_Fine_Line.png",
  "Harry Styles": "https://upload.wikimedia.org/wikipedia/en/a/a2/Harry_Styles_-_Harry_Styles.png",
  "MOTOMAMI": "https://upload.wikimedia.org/wikipedia/en/9/91/Rosal%C3%ADa_-_Motomami.png",
  "El Mal Querer": "https://upload.wikimedia.org/wikipedia/en/a/aa/Rosal%C3%ADa_-_El_Mal_Querer.png",
  "Los Ángeles": "https://upload.wikimedia.org/wikipedia/en/e/e7/Rosal%C3%ADa_-_Los_%C3%81ngeles.png",
  "CHROMAKOPIA": "https://upload.wikimedia.org/wikipedia/en/3/36/Tyler%2C_the_Creator_-_Chromakopia.png",
  "CALL ME IF YOU GET LOST": "https://upload.wikimedia.org/wikipedia/en/0/05/Tyler%2C_the_Creator_-_Call_Me_If_You_Get_Lost.png",
  "IGOR": "https://upload.wikimedia.org/wikipedia/en/a/ab/Igor_-_Tyler%2C_the_Creator.jpg",
  "Flower Boy": "https://upload.wikimedia.org/wikipedia/en/c/c3/Tyler%2C_the_Creator_-_Flower_Boy.png",
  "Cherry Bomb": "https://upload.wikimedia.org/wikipedia/en/9/99/Tyler%2C_The_Creator_Cherry_Bomb.png",
  "The Great American Bar Scene": "https://upload.wikimedia.org/wikipedia/en/3/37/Zach_Bryan_-_The_Great_American_Bar_Scene.png",
  "Zach Bryan": "https://upload.wikimedia.org/wikipedia/en/3/38/Zach_Bryan_-_Zach_Bryan.png",
  "American Heartbreak": "https://upload.wikimedia.org/wikipedia/en/4/4e/Zach_Bryan_-_American_Heartbreak.png",
  "Elisabeth": "https://upload.wikimedia.org/wikipedia/en/3/38/Zach_Bryan_-_Zach_Bryan.png",
  "The Secret of Us": "https://upload.wikimedia.org/wikipedia/en/a/a8/Gracie_Abrams_-_The_Secret_of_Us.png",
  "Good Riddance": "https://upload.wikimedia.org/wikipedia/en/1/14/Gracie_Abrams_-_Good_Riddance.png",
  "This Is What It Feels Like": "https://upload.wikimedia.org/wikipedia/en/1/1f/Gracie_Abrams_-_This_Is_What_It_Feels_Like.png",
  "minor": "https://upload.wikimedia.org/wikipedia/en/2/23/Gracie_Abrams_-_Minor.png",
  "ÉXODO": "https://upload.wikimedia.org/wikipedia/en/9/92/Peso_Pluma_-_%C3%89xodo.png",
  "GÉNESIS": "https://upload.wikimedia.org/wikipedia/en/f/f6/Peso_Pluma_-_G%C3%A9nesis.png",
  "Efectos Secundarios": "https://upload.wikimedia.org/wikipedia/en/f/f6/Peso_Pluma_-_G%C3%A9nesis.png",
  "30": "https://upload.wikimedia.org/wikipedia/en/7/76/Adele_-_30.png",
  "25": "https://upload.wikimedia.org/wikipedia/en/1/1b/Adele_-_25_%28Official_Album_Cover%29.png",
  "21": "https://upload.wikimedia.org/wikipedia/en/1/1b/Adele_-_21.png",
  "19": "https://upload.wikimedia.org/wikipedia/en/f/f8/Adele19.jpg",
  "Blonde": "https://upload.wikimedia.org/wikipedia/en/a/a0/Blonde_-_Frank_Ocean.jpeg",
  "Channel Orange": "https://upload.wikimedia.org/wikipedia/en/2/28/Channel_ORANGE.jpg",
  "Nostalgia, Ultra": "https://upload.wikimedia.org/wikipedia/en/b/b2/Frank_Ocean_-_Nostalgia_Ultra.jpg",
  "Endless": "https://upload.wikimedia.org/wikipedia/en/b/b5/Frank_Ocean_-_Endless.png",
  "Pink Friday 2": "https://upload.wikimedia.org/wikipedia/en/5/52/Nicki_Minaj_-_Pink_Friday_2.png",
  "Queen": "https://upload.wikimedia.org/wikipedia/en/9/93/Nicki_Minaj_-_Queen.png",
  "The Pinkprint": "https://upload.wikimedia.org/wikipedia/en/9/96/Nicki_Minaj_-_The_Pinkprint_%28Standard_Edition%29.png",
  "Pink Friday: Roman Reloaded": "https://upload.wikimedia.org/wikipedia/en/f/f5/Nicki_Minaj_-_Pink_Friday_Roman_Reloaded.png",
  "Pink Friday": "https://upload.wikimedia.org/wikipedia/en/b/bf/Nicki_Minaj_-_Pink_Friday.png",
  "Solar Power": "https://upload.wikimedia.org/wikipedia/en/b/bf/Lorde_-_Solar_Power.png",
  "Melodrama": "https://upload.wikimedia.org/wikipedia/en/b/b2/Lorde_-_Melodrama.png",
  "Pure Heroine": "https://upload.wikimedia.org/wikipedia/en/f/fc/Lorde_-_Pure_Heroine.png",
  "11:11": "https://upload.wikimedia.org/wikipedia/en/4/46/Chris_Brown_-_11_11.png",
  "Breezy": "https://upload.wikimedia.org/wikipedia/en/c/c5/Chris_Brown_-_Breezy.png",
  "Indigo": "https://upload.wikimedia.org/wikipedia/en/0/0b/Chris_Brown_-_Indigo.png",
  "Heartbreak on a Full Moon": "https://upload.wikimedia.org/wikipedia/en/9/92/Chris_Brown_-_Heartbreak_on_a_Full_Moon.png",
  "F.A.M.E.": "https://upload.wikimedia.org/wikipedia/en/9/91/Chris_Brown_-_F.A.M.E._%28album%29.png",
  "Exclusive": "https://upload.wikimedia.org/wikipedia/en/3/30/Chris_Brown_-_Exclusive.jpg",
  "No Way Out": "https://upload.wikimedia.org/wikipedia/en/3/30/Puff_Daddy_-_No_Way_Out.jpg",
  "The Love Album: Off the Grid": "https://upload.wikimedia.org/wikipedia/en/0/08/Diddy_-_The_Love_Album_-_Off_the_Grid.png",
  "Press Play": "https://upload.wikimedia.org/wikipedia/en/1/15/Diddy_-_Press_Play.jpg",
  "Forever": "https://upload.wikimedia.org/wikipedia/en/7/7e/PuffDaddyForever.jpg",
  "The Saga Continues...": "https://upload.wikimedia.org/wikipedia/en/c/c5/P_Diddy_The_Saga_Continues.jpg",
  "Quantum Baby": "https://upload.wikimedia.org/wikipedia/en/d/d9/Tinashe_-_Quantum_Baby.png",
  "BB/ANG3L": "https://upload.wikimedia.org/wikipedia/en/a/ae/Tinashe_-_BB-Ang3l.png",
  "333": "https://upload.wikimedia.org/wikipedia/en/7/77/Tinashe_-_333.png",
  "Songs for You": "https://upload.wikimedia.org/wikipedia/en/d/dd/Tinashe_-_Songs_for_You.png",
  "Aquarius": "https://upload.wikimedia.org/wikipedia/en/4/4d/AquariusCurrent.jpeg",
  "Joyride": "https://upload.wikimedia.org/wikipedia/en/e/e4/Tinashe_-_Joyride.png",
  "hungover": "https://upload.wikimedia.org/wikipedia/en/2/24/Ella_Langley_-_Hungover.png",
  "still hungover": "https://upload.wikimedia.org/wikipedia/en/2/24/Ella_Langley_-_Hungover.png",
  "Excuse the Mess": "https://upload.wikimedia.org/wikipedia/en/b/b3/Ella_Langley_-_Excuse_the_Mess.png",
  "Where the Flowers Nowhere Grow": "https://upload.wikimedia.org/wikipedia/commons/a/a5/Monaleo_2025.png",
  "Beating Down Yo Block": "https://upload.wikimedia.org/wikipedia/commons/a/a5/Monaleo_2025.png",
  "DS2": "https://upload.wikimedia.org/wikipedia/en/2/29/DS2_by_Future.jpg",
  "american dream": "https://upload.wikimedia.org/wikipedia/en/7/7b/AmericanDream.jpeg",
  "Savage Mode II": "https://upload.wikimedia.org/wikipedia/en/0/08/21_Savage_and_Metro_Boomin_-_Savage_Mode_II.png",
  "My Turn": "https://upload.wikimedia.org/wikipedia/en/4/44/Lil_Baby_-_My_Turn.png",
  "a Gift & a Curse": "https://upload.wikimedia.org/wikipedia/en/f/f0/Gunna_-_A_Gift_%26_a_Curse.png",
  "23": "https://upload.wikimedia.org/wikipedia/en/6/67/Central_Cee_-_23.png",
  "Wild West": "https://upload.wikimedia.org/wikipedia/en/0/07/Central_Cee_-_Wild_West.png"
};

export const SONG_TO_ALBUM_MAP: Record<string, Record<string, string>> = {
  "Taylor Swift": {
    "Blank Space": "1989",
    "Style": "1989",
    "Shake It Off": "1989",
    "Bad Blood": "1989",
    "Wildest Dreams": "1989",
    "Out of the Woods": "1989",
    "New Romantics": "1989"
  },
  "Billie Eilish": {
    "LUNCH": "HIT ME HARD AND SOFT",
    "CHIHIRO": "HIT ME HARD AND SOFT",
    "BIRDS OF A FEATHER": "HIT ME HARD AND SOFT",
    "WILD_FLOWER": "HIT ME HARD AND SOFT",
    "THE GREATEST": "HIT ME HARD AND SOFT",
    "BLUE": "HIT ME HARD AND SOFT",
    "SKINNY": "HIT ME HARD AND SOFT"
  },
  "Ariana Grande": {
    "The Way": "Yours Truly",
    "Baby I": "Yours Truly",
    "Right There": "Yours Truly",
    "positions": "positions",
    "34+35": "positions",
    "pov": "positions",
    "motive": "positions"
  },
  "Zara Larsson": {
    "Lush Life": "SO GOOD",
    "Never Forget You": "SO GOOD",
    "Symphony": "SO GOOD",
    "Ruin My Life": "Poster Girl",
    "Uncover": "1",
    "Midnight Sun Track": "Midnight Sun",
    "Venus": "Venus"
  },
  "Charli XCX": {
    "Rock Music": "True Romance",
    "SS26": "True Romance",
    "360": "brat",
    "Apple": "brat",
    "Von Dutch": "brat",
    "Boom Clap": "Sucker",
    "1999": "Charli",
    "Unlock It": "Pop 2"
  },
  "Bebe Rexha": {
    "I Can't Stop Drinking About You": "I Don't Wanna Grow Up",
    "I'm Gonna Show You Crazy": "I Don't Wanna Grow Up",
    "I Got You": "All Your Fault: Pt. 1",
    "i got it": "All Your Fault: Pt. 1",
    "The Way I Are (Dance with Somebody)": "All Your Fault: Pt. 2",
    "The Way I Are": "All Your Fault: Pt. 2",
    "Meant to Be": "All Your Fault: Pt. 2",
    "I'm a Mess": "Expectations",
    "Baby, I'm Jealous": "Better Mistakes",
    "Sacrifice": "Better Mistakes",
    "Sabotage": "Better Mistakes",
    "Break My Heart Myself": "Better Mistakes",
    "Heart Wants What It Wants": "Bebe",
    "Call on Me": "Bebe",
    "Satellite": "Bebe",
    "New Religion": "Dirty Blonde",
    "Sad Girls": "Dirty Blonde"
  },
  "Tyla": {
    "Water": "TYLA",
    "Truth or Dare": "TYLA",
    "ART": "TYLA",
    "Jump": "TYLA",
    "Safer": "TYLA",
    "No.1": "TYLA",
    "On My Body": "TYLA",
    "Butterflies": "TYLA"
  },
  "Madison Beer": {
    "Selfish": "Life Support",
    "Good in Goodbye": "Life Support",
    "Baby": "Life Support",
    "BOYSHIT": "Life Support",
    "Stained Glass": "Life Support",
    "Follow the White Rabbit": "Life Support",
    "Effortlessly": "Life Support",
    "Stay Numb and Carry On": "Life Support",
    "Blue": "Life Support",
    "Homesick": "Life Support",
    "Sour Times": "Life Support",
    "Emotional Bruises": "Life Support",
    "Default": "Life Support",
    "Everything Happens for a Reason": "Life Support",
    "Channel Surfing / The End": "Life Support",
    "Reckless": "Silence Between Songs",
    "Dangerous": "Silence Between Songs",
    "Spinnin": "Silence Between Songs",
    "Showed Me": "Silence Between Songs",
    "Sweet Relief": "Silence Between Songs",
    "Make You Mine": "Silence Between Songs"
  },
  "Lizzo": {
    "Cuz I Love You": "Cuz I Love You",
    "Juice": "Cuz I Love You",
    "Tempo": "Cuz I Love You",
    "Truth Hurts": "Cuz I Love You",
    "Good as Hell": "Cuz I Love You",
    "Boys": "Cuz I Love You",
    "Like a Girl": "Cuz I Love You",
    "Soulmate": "Cuz I Love You",
    "Jerome": "Cuz I Love You",
    "Crybaby": "Cuz I Love You",
    "Exactly How I Feel": "Cuz I Love You",
    "Better in Color": "Cuz I Love You",
    "Heaven Help Me": "Cuz I Love You",
    "Lingerie": "Cuz I Love You"
  },
  "Conan Gray": {
    "Heather": "Kid Krow",
    "Maniac": "Kid Krow",
    "Astronomy": "Kid Krow",
    "People Watching": "Superache",
    "Memories": "Superache",
    "Yours": "Superache",
    "Lonely Dancers": "Found Heaven",
    "Bourgeoisieses": "Found Heaven",
    "Winner": "Found Heaven"
  },
  "Sexxy Red": {
    "SkeeYee": "Hood Hottest Princess",
    "Pound Town": "Hood Hottest Princess",
    "Hellcats SRTs": "Hood Hottest Princess",
    "Bow Bow Bow (FML)": "Hood Hottest Princess",
    "Get It Sexyy": "In Sexxy We Trust",
    "Sticky": "In Sexxy We Trust"
  },
  "Sexyy Red": {
    "SkeeYee": "Hood Hottest Princess",
    "Pound Town": "Hood Hottest Princess",
    "Hellcats SRTs": "Hood Hottest Princess",
    "Bow Bow Bow (FML)": "Hood Hottest Princess",
    "Get It Sexyy": "In Sexyy We Trust",
    "Sticky": "In Sexyy We Trust"
  },
  "Chxrry": {
    "The Falls": "The Other Side",
    "Call Me": "The Other Side",
    "Wasteland": "The Other Side",
    "Favorite Girl": "Siren",
    "Never Had This": "Siren",
    "More": "Siren",
    "Worlds Away": "U, Me & My Ego",
    "Main Character": "U, Me & My Ego",
    "Bottles & Lights": "U, Me & My Ego",
    "Hall of Fame": "U, Me & My Ego",
    "Just Like Me": "U, Me & My Ego"
  },
  "Chxrry22": {
    "The Falls": "The Other Side",
    "Call Me": "The Other Side",
    "Wasteland": "The Other Side",
    "Favorite Girl": "Siren",
    "Never Had This": "Siren",
    "More": "Siren",
    "Worlds Away": "U, Me & My Ego",
    "Main Character": "U, Me & My Ego",
    "Bottles & Lights": "U, Me & My Ego",
    "Hall of Fame": "U, Me & My Ego",
    "Just Like Me": "U, Me & My Ego"
  },
  "pinkpantheress": {
    "Pain": "to hell with it",
    "Just for me": "to hell with it",
    "Break it off": "to hell with it",
    "Passion": "to hell with it",
    "Boy's a liar Pt. 2": "Heaven knows",
    "Mosquito": "Heaven knows",
    "Nice to meet you": "Heaven knows",
    "Capable of love": "Heaven knows",
    "Angel": "Heaven knows"
  },
  "Ice Spice": {
    "Think U The Shit (Fart)": "Y2K!",
    "Gimme A Light": "Y2K!",
    "Phat Butt": "Y2K!",
    "Munch (Feelin' U)": "Like..?",
    "In Ha Mood": "Like..?",
    "Princess Diana": "Like..?"
  },
  "Doja Cat": {
    "Go To Town": "Amala",
    "Candy": "Amala",
    "MOOO!": "Amala",
    "Tia Tamera": "Amala",
    "Juicy": "Hot Pink",
    "Bottom Bitch": "Hot Pink",
    "Rules": "Hot Pink",
    "Cyber Sex": "Hot Pink",
    "Say So": "Hot Pink",
    "Like That": "Hot Pink",
    "Streets": "Hot Pink",
    "Kiss Me More": "Planet Her",
    "You Right": "Planet Her",
    "Need to Know": "Planet Her",
    "Woman": "Planet Her",
    "Get Into It (Yuh)": "Planet Her",
    "Attention": "Scarlet",
    "Paint The Town Red": "Scarlet",
    "Demons": "Scarlet",
    "Agora Hills": "Scarlet",
    "Jealous Type": "VIE",
    "Gorgeous": "VIE"
  },
  "Sabrina Carpenter": {
    "Espresso": "Short n' Sweet",
    "Taste": "Short n' Sweet",
    "Please Please Please": "Short n' Sweet",
    "Bed Chem": "Short n' Sweet",
    "Juno": "Short n' Sweet",
    "Feather": "Emails I Can't Send",
    "Nonsense": "Emails I Can't Send"
  },
  "Kendrick Lamar": {
    "Not Like Us": "GNX",
    "squabble up": "GNX",
    "tv off": "GNX",
    "luther": "GNX",
    "HUMBLE.": "DAMN.",
    "Alright": "DAMN.",
    "Like That": "GNX"
  },
  "Post Malone": {
    "I Had Some Help": "F-1 Trillion",
    "Guy For That": "F-1 Trillion",
    "Chemical": "Austin",
    "Circles": "Austin",
    "Sunflower": "Austin"
  },
  "Chappell Roan": {
    "Good Luck, Babe!": "The Rise and Fall of a Midwest Princess",
    "HOT TO GO!": "The Rise and Fall of a Midwest Princess",
    "Red Wine Supernova": "The Rise and Fall of a Midwest Princess",
    "Pink Pony Club": "The Rise and Fall of a Midwest Princess",
    "Casual": "The Rise and Fall of a Midwest Princess"
  },
  "Dua Lipa": {
    "Houdini": "Radical Optimism",
    "Training Season": "Radical Optimism",
    "Illusion": "Radical Optimism",
    "Levitating": "Future Nostalgia",
    "Don't Start Now": "Future Nostalgia"
  },
  "Coldplay": {
    "Yellow": "A Rush of Blood to the Head",
    "Viva La Vida": "Viva la Vida or Death and All His Friends",
    "A Sky Full of Stars": "Music of the Spheres"
  },
  "Tame Impala": {
    "The Less I Know the Better": "Currents",
    "Borderline": "The Slow Rush"
  },
  "Wizkid": {
    "Essence": "Made in Lagos",
    "Ginger": "Made in Lagos"
  },
  "Wale": {
    "My Love": "Ambition",
    "Lotus Flower Bomb": "Ambition"
  },
  "Major Lazer": {
    "Lean On": "Peace Is the Mission"
  },
  "BROCKHAMPTON": {
    "SUGAR": "GINGER"
  },
  "Gallant": {
    "Weight in Gold": "Ology"
  },
  "SG Lewis": {
    "Hallucinate": "times"
  },
  "Griff": {
    "Black Hole": "One Foot in Front of the Other"
  },
  "SZA": {
    "Kill Bill": "SOS",
    "Snooze": "SOS",
    "Saturn": "SOS",
    "Nobody Gets Me": "SOS"
  },
  "Drake": {
    "Slime You Out": "For All The Dogs",
    "First Person Shooter": "For All The Dogs",
    "Rich Baby Daddy": "For All The Dogs",
    "IDGAF": "For All The Dogs",
    "God's Plan": "Scorpion",
    "In My Feelings": "Scorpion",
    "Nonstop": "Scorpion",
    "Hotline Bling": "Views",
    "One Dance": "Views",
    "Hold On, We're Going Home": "Nothing Was the Same",
    "Laugh Now Cry Later": "Certified Lover Boy",
    "Passionfruit": "Certified Lover Boy"
  },
  "Tommy Richman": {
    "MILLION DOLLAR BABY": "COYOTE",
    "DEVIL IS A LIE": "COYOTE"
  },
  "Hozier": {
    "Too Sweet": "Unreal Unearth",
    "Take Me to Church": "Unreal Unearth"
  },
  "Teddy Swims": {
    "Lose Control": "I've Tried Everything But Therapy",
    "The Door": "I've Tried Everything But Therapy",
    "Bad Dreams": "I've Tried Everything But Therapy"
  },
  "Linkin Park": {
    "The Emptiness Machine": "From Zero",
    "Heavy Is The Crown": "From Zero"
  },
  "Twenty One Pilots": {
    "Overcompensated": "Clancy",
    "Next Semester": "Clancy"
  },
  "Noah Kahan": {
    "Stick Season": "Stick Season",
    "Dial Drunk": "Stick Season"
  },
  "Miley Cyrus": {
    "Flowers": "Endless Summer Vacation",
    "Jaded": "Endless Summer Vacation"
  },
  "Benson Boone": {
    "Beautiful Things": "Fireworks & Rollerblades",
    "Slow It Down": "Fireworks & Rollerblades"
  },
  "GloRilla": {
    "TGIF": "GLORIOUS",
    "Wanna Be": "GLORIOUS",
    "Yeah Glo!": "GLORIOUS"
  },
  "Future & Metro Boomin": {
    "Type Shit": "WE DON'T TRUST YOU",
    "Like That": "WE DON'T TRUST YOU",
    "Superhero": "WE DON'T TRUST YOU"
  },
  "ROSÉ & Bruno Mars": {
    "APT.": "rosie",
    "Toxic Till The End": "rosie"
  },
  "The Weeknd": {
    "Dancing In The Flames": "Hurry Up Tomorrow",
    "Timeless": "Hurry Up Tomorrow",
    "Blinding Lights": "Hurry Up Tomorrow"
  },
  "Olivia Rodrigo": {
    "vampire": "GUTS",
    "bad idea right?": "GUTS",
    "get him back!": "GUTS",
    "good 4 u": "SOUR",
    "drivers license": "SOUR"
  },
  "Missy Elliott": {
    "Work It": "Under Construction",
    "Get Ur Freak On": "Miss E... So Addictive",
    "Lose Control": "The Cookbook",
    "The Rain (Supa Dupa Fly)": "Supa Dupa Fly",
    "Pass That Dutch": "This Is Not a Test!",
    "Hot Boyz": "Supa Dupa Fly",
    "1, 2 Step": "The Cookbook",
    "Ching-a-Ling": "Under Construction",
    "WTF (Where They From)": "The Cookbook",
    "All n My Grill": "Supa Dupa Fly",
    "Sock It 2 Me": "Supa Dupa Fly",
    "Gossip Folks": "Under Construction"
  },
  "Cardi B": {
    "Bodak Yellow": "Invasion of Privacy",
    "I Like It": "Invasion of Privacy",
    "Be Careful": "Invasion of Privacy",
    "Bartier Cardi": "Invasion of Privacy",
    "Ring": "Invasion of Privacy",
    "Drip": "Invasion of Privacy",
    "Money": "Invasion of Privacy",
    "Press": "Invasion of Privacy",
    "Up": "Invasion of Privacy",
    "WAP": "Invasion of Privacy",
    "Bongos": "Invasion of Privacy",
    "Enough (Miami)": "Invasion of Privacy",
    "Hot Shit": "Invasion of Privacy",
    "Tomorrow 2": "Invasion of Privacy"
  },
  "Kehlani": {
    "After Hours": "CRASH",
    "CRASH": "CRASH",
    "Folded": "CRASH",
    "Nights Like This": "blue water road",
    "Altar": "blue water road",
    "little story": "blue water road",
    "Can I": "It Was Good Until It Wasn't",
    "Toxic": "It Was Good Until It Wasn't",
    "Distraction": "SweetSexySavage",
    "Gangsta": "SweetSexySavage",
    "Honey": "SweetSexySavage"
  },
  "Megan Thee Stallion": {
    "HISS": "MEGAN",
    "Mamushi": "MEGAN",
    "BOA": "MEGAN",
    "Plan B": "Traumazine",
    "Sweetest Pie": "Traumazine",
    "Savage": "Good News",
    "Body": "Good News",
    "Cry Baby": "Good News",
    "Hot Girl Summer": "Fever",
    "Thot Shit": "Tina Snow"
  },
  "Kali Uchis": {
    "Igual Que Un Ángel": "ORQUÍDEAS",
    "Moonlight": "Red Moon in Venus",
    "I Wish you Roses": "Red Moon in Venus",
    "telepatía": "Sin Miedo (del Amor y Otros Demonios)",
    "fue mejor": "Sin Miedo (del Amor y Otros Demonios)",
    "After The Storm": "Isolation",
    "Dead To Me": "Isolation"
  },
  "City Girls": {
    "Act Up": "Girl Code",
    "Twerk": "Girl Code",
    "Pussy Talk": "City On Lock",
    "Jobs": "City On Lock",
    "Good Love": "RAW",
    "I Need a Thug": "RAW",
    "Take Yo Man": "Period"
  },
  "Yung Miami": {
    "Rap Freaks": "Yung Miami Era",
    "50/50": "Yung Miami Era",
    "CFWU": "RAW",
    "Act Up": "Girl Code",
    "Good Love": "RAW"
  },
  "JT": {
    "Okay": "City Cinderella",
    "Sideways": "City Cinderella",
    "No Bars": "City Cinderella",
    "JT First Day Out": "City Cinderella",
    "Pick A Side": "City Cinderella",
    "Servin": "City Cinderella"
  },
  "Beyoncé": {
    "TEXAS HOLD 'EM": "COWBOY CARTER",
    "II MOST WANTED": "COWBOY CARTER",
    "CUFF IT": "RENAISSANCE",
    "BREAK MY SOUL": "RENAISSANCE",
    "AMERICA HAS A PROBLEM": "RENAISSANCE",
    "Formation": "Lemonade",
    "Halo": "I Am... Sasha Fierce",
    "Single Ladies (Put a Ring on It)": "I Am... Sasha Fierce",
    "Crazy in Love": "Dangerously in Love",
    "Drunk in Love": "BEYONCÉ"
  },
  "Lana Del Rey": {
    "A&W": "Did you know that there's a tunnel under Ocean Blvd",
    "Say Yes to Heaven": "Did you know that there's a tunnel under Ocean Blvd",
    "Doin' Time": "Norman Fucking Rockwell!",
    "Summertime Sadness": "Born to Die",
    "Video Games": "Born to Die",
    "Born to Die": "Born to Die",
    "Radio": "Born to Die",
    "West Coast": "Ultraviolence",
    "Lust for Life": "Lust for Life",
    "Young and Beautiful": "Born to Die"
  },
  "Bad Bunny": {
    "Monaco": "nadie sabe lo que va a pasar mañana",
    "WHERE SHE GOES": "nadie sabe lo que va a pasar mañana",
    "Tití Me Preguntó": "Un Verano Sin Ti",
    "Me Porto Bonito": "Un Verano Sin Ti",
    "Moscow Mule": "Un Verano Sin Ti",
    "Ojitos Lindos": "Un Verano Sin Ti",
    "Efecto": "Un Verano Sin Ti",
    "Dákiti": "El Último Tour Del Mundo",
    "Yo Perreo Sola": "YHLQMDLG",
    "Safaera": "YHLQMDLG"
  },
  "Travis Scott": {
    "FE!N": "UTOPIA",
    "MELTDOWN": "UTOPIA",
    "MY EYES": "UTOPIA",
    "I KNOW ?": "UTOPIA",
    "TELEKINESIS": "UTOPIA",
    "SICKO MODE": "ASTROWORLD",
    "BUTTERFLY EFFECT": "ASTROWORLD",
    "Goosebumps": "Birds in the Trap Sing McKnight",
    "Antidote": "Rodeo",
    "HIGHEST IN THE ROOM": "JACKBOYS"
  },
  "Lady Gaga": {
    "Die With A Smile": "Harlequin",
    "Rain On Me": "Chromatica",
    "Shallow": "Joanne",
    "Applause": "ARTPOP",
    "Born This Way": "Born This Way",
    "Judas": "Born This Way",
    "Bad Romance": "The Fame Monster",
    "Alejandro": "The Fame Monster",
    "Poker Face": "The Fame Monster",
    "Just Dance": "The Fame Monster"
  },
  "Rihanna": {
    "Work": "ANTI",
    "Needed Me": "ANTI",
    "Love on the Brain": "ANTI",
    "Diamonds": "Unapologetic",
    "Stay": "Unapologetic",
    "We Found Love": "Talk That Talk",
    "Only Girl (In the World)": "Loud",
    "S&M": "Loud",
    "Umbrella": "Good Girl Gone Bad",
    "Disturbia": "Good Girl Gone Bad"
  },
  "Justin Bieber": {
    "Peaches": "Justice",
    "Ghost": "Justice",
    "Stay": "Justice",
    "Intentions": "Changes",
    "Yummy": "Changes",
    "Sorry": "Purpose",
    "Love Yourself": "Purpose",
    "What Do You Mean?": "Purpose",
    "Boyfriend": "Believe",
    "Baby": "My World 2.0"
  },
  "Morgan Wallen": {
    "Last Night": "One Thing at a Time",
    "Thinkin' Bout Me": "One Thing at a Time",
    "You Proof": "One Thing at a Time",
    "Cowgirls": "One Thing at a Time",
    "I Had Some Help": "One Thing at a Time",
    "Wasted on You": "Dangerous: The Double Album",
    "Sand in My Boots": "Dangerous: The Double Album",
    "Whiskey Glasses": "If I Know Me",
    "Chasin' You": "If I Know Me",
    "Thought You Should Know": "One Thing at a Time"
  },
  "Tate McRae": {
    "greedy": "THINK LATER",
    "exes": "THINK LATER",
    "run for the hills": "THINK LATER",
    "grave": "THINK LATER",
    "hurt my feelings": "THINK LATER",
    "guilty conscience": "THINK LATER",
    "2 hands": "THINK LATER",
    "she's all i wanna be": "i used to think i could fly",
    "10:35": "THINK LATER",
    "you broke me first": "too young to be sad"
  },
  "Playboi Carti": {
    "Sky": "Whole Lotta Red",
    "Vamp Anthem": "Whole Lotta Red",
    "ILoveUIHateU": "Whole Lotta Red",
    "Shoota": "Die Lit",
    "Fell In Luv": "Die Lit",
    "Magnolia": "Playboi Carti",
    "wokeuplikethis*": "Playboi Carti",
    "Location": "Playboi Carti",
    "FE!N": "I AM MUSIC",
    "CARNIVAL": "I AM MUSIC"
  },
  "Harry Styles": {
    "As It Was": "Harry's House",
    "Late Night Talking": "Harry's House",
    "Music for a Sushi Restaurant": "Harry's House",
    "Matilda": "Harry's House",
    "Watermelon Sugar": "Fine Line",
    "Adore You": "Fine Line",
    "Golden": "Fine Line",
    "Falling": "Fine Line",
    "Sign of the Times": "Harry Styles",
    "Kiwi": "Harry Styles"
  },
  "Rosalía": {
    "DESPECHÁ": "MOTOMAMI",
    "LA FAMA": "MOTOMAMI",
    "SAKURA": "MOTOMAMI",
    "BIZCOCHITO": "MOTOMAMI",
    "CANDY": "MOTOMAMI",
    "HENTAI": "MOTOMAMI",
    "CHIRI": "MOTOMAMI",
    "MALAMENTE": "El Mal Querer",
    "CON ALTURA": "MOTOMAMI",
    "New Woman": "MOTOMAMI"
  },
  "Tyler, The Creator": {
    "Noid": "CHROMAKOPIA",
    "St. Chroma": "CHROMAKOPIA",
    "Sticky": "CHROMAKOPIA",
    "WUSYANAME": "CALL ME IF YOU GET LOST",
    "EARFQUAKE": "IGOR",
    "NEW MAGIC WAND": "IGOR",
    "ARE WE STILL FRIENDS?": "IGOR",
    "See You Again": "Flower Boy",
    "Yonkers": "Cherry Bomb",
    "BEST INTEREST": "IGOR"
  },
  "Zach Bryan": {
    "Pink Skies": "The Great American Bar Scene",
    "Something in the Orange": "American Heartbreak",
    "I Remember Everything": "Zach Bryan",
    "Hey Driver": "Zach Bryan",
    "Heading South": "Elisabeth",
    "Dawns": "The Great American Bar Scene",
    "Sun to Me": "American Heartbreak",
    "Burn, Burn, Burn": "The Great American Bar Scene",
    "Spotless": "Zach Bryan",
    "Oklahoma Smokeshow": "American Heartbreak"
  },
  "Gracie Abrams": {
    "That's So True": "The Secret of Us",
    "I Love You, I'm Sorry": "The Secret of Us",
    "Close to You": "The Secret of Us",
    "us.": "The Secret of Us",
    "Risk": "The Secret of Us",
    "Where do we go now?": "Good Riddance",
    "Block me out": "Good Riddance",
    "Feels Like": "This Is What It Feels Like",
    "21": "minor",
    "I miss you, I'm sorry": "minor"
  },
  "Peso Pluma": {
    "BELLAKEO": "ÉXODO",
    "TOMMY & PAMELA": "ÉXODO",
    "VINO TINTO": "ÉXODO",
    "Ella Baila Sola": "GÉNESIS",
    "LADY GAGA": "GÉNESIS",
    "QLONA": "GÉNESIS",
    "PRC": "GÉNESIS",
    "La Bebe": "GÉNESIS",
    "TULUM": "GÉNESIS",
    "RUBICON": "GÉNESIS"
  },
  "Adele": {
    "Easy On Me": "30",
    "I Drink Wine": "30",
    "Hello": "25",
    "When We Were Young": "25",
    "Send My Love (To Your New Lover)": "25",
    "Rolling in the Deep": "21",
    "Someone Like You": "21",
    "Set Fire to the Rain": "21",
    "Chasing Pavements": "19",
    "Skyfall": "21"
  },
  "Frank Ocean": {
    "Nights": "Blonde",
    "Pink + White": "Blonde",
    "Ivy": "Blonde",
    "Godspeed": "Blonde",
    "Thinkin Bout You": "Channel Orange",
    "Lost": "Channel Orange",
    "Pyramids": "Channel Orange",
    "Novacane": "Nostalgia, Ultra",
    "Chanel": "Blonde",
    "In My Room": "Blonde"
  },
  "Nicki Minaj": {
    "Super Freaky Girl": "Pink Friday 2",
    "Everybody": "Pink Friday 2",
    "FTCU": "Pink Friday 2",
    "Red Ruby Da Sleeze": "Pink Friday 2",
    "Chun-Li": "Queen",
    "Anaconda": "The Pinkprint",
    "Starships": "Pink Friday: Roman Reloaded",
    "Super Bass": "Pink Friday",
    "Moment 4 Life": "Pink Friday",
    "Trollz": "Queen"
  },
  "Lorde": {
    "Solar Power": "Solar Power",
    "Mood Ring": "Solar Power",
    "Green Light": "Melodrama",
    "Liability": "Melodrama",
    "Supercut": "Melodrama",
    "Perfect Places": "Melodrama",
    "Royals": "Pure Heroine",
    "Team": "Pure Heroine",
    "Ribs": "Pure Heroine",
    "Tennis Court": "Pure Heroine"
  },
  "Diddy": {
    "I'll Be Missing You": "No Way Out",
    "Can't Nobody Hold Me Down": "No Way Out",
    "Mo Money Mo Problems": "No Way Out",
    "Bad Boy for Life": "The Saga Continues...",
    "I Need a Girl (Pt. 1)": "The Saga Continues...",
    "I Need a Girl (Pt. 2)": "The Saga Continues...",
    "Coming Home": "The Love Album: Off the Grid",
    "Last Night": "Press Play",
    "Gotta Move On": "The Love Album: Off the Grid",
    "Another One of Me": "The Love Album: Off the Grid"
  },
  "Tinashe": {
    "Nasty": "Quantum Baby",
    "No Broke Boys": "Quantum Baby",
    "Needs": "BB/ANG3L",
    "Bouncin": "333",
    "Die a Little Bit": "Songs for You",
    "Throw a Fit": "Songs for You",
    "2 On": "Aquarius",
    "All Hands on Deck": "Aquarius",
    "Flame": "Joyride"
  },
  "Ella Langley": {
    "you look like you love me": "hungover",
    "That's Why We Fight": "hungover",
    "Paint the Town Blue": "hungover",
    "hungover": "hungover",
    "better be tough": "hungover",
    "weren't for the wind": "hungover",
    "cowgirl don't cry": "still hungover",
    "Choosin' Texas": "hungover",
    "Country Boy's Dream Girl": "Excuse the Mess",
    "Nicotine": "Excuse the Mess",
    "Strangers": "Excuse the Mess"
  },
  "Monaleo": {
    "Beating Down Yo Block": "Where the Flowers Nowhere Grow",
    "We Not Humping": "Where the Flowers Nowhere Grow",
    "Body Bag": "Where the Flowers Nowhere Grow",
    "Hands Up": "Where the Flowers Nowhere Grow",
    "Asskickin": "Where the Flowers Nowhere Grow",
    "Ridgemont Baby": "Where the Flowers Nowhere Grow",
    "Suck It Up": "Where the Flowers Nowhere Grow"
  },
  "Future": {
    "Mask Off": "DS2",
    "March Madness": "DS2",
    "Codeine Crazy": "Monster",
    "Stick Talk": "DS2",
    "Fuck Up Some Commas": "DS2",
    "Wait For U": "I NEVER LIKED YOU",
    "Puffin on Zootiez": "I NEVER LIKED YOU",
    "Life Is Good": "High Off Life"
  },
  "21 Savage": {
    "redrum": "american dream",
    "nee-nah": "american dream",
    "all of me": "american dream",
    "pop ur shit": "american dream",
    "Bank Account": "Issa Album",
    "a lot": "i am > i was",
    "monster": "i am > i was",
    "Runnin": "Savage Mode II",
    "Glock in My Lap": "Savage Mode II"
  },
  "Lil Baby": {
    "Drip Too Hard": "Street Gossip",
    "Close Friends": "Street Gossip",
    "Pure Cocaine": "Street Gossip",
    "Freestyle": "Harder Than Ever",
    "Yes Indeed": "Harder Than Ever",
    "Woah": "My Turn",
    "The Bigger Picture": "My Turn",
    "California Breeze": "It's Only Me",
    "In a Minute": "It's Only Me",
    "Heyy": "It's Only Me"
  },
  "Gunna": {
    "fukumean": "a Gift & a Curse",
    "bread & butter": "a Gift & a Curse",
    "one of wun": "One of Wun",
    "prada dem": "One of Wun",
    "whatsapp (wats echt)": "One of Wun",
    "pushin P": "DS4EVER",
    "Too Easy": "DS4EVER",
    "banking on me": "DS4EVER"
  },
  "Central Cee": {
    "Doja": "23",
    "Sprinter": "23",
    "Band4Band": "23",
    "Loading": "Wild West",
    "Day in the Life": "Wild West",
    "Commitment Issues": "Wild West",
    "Obsessed With You": "23",
    "LET GO": "23",
    "Khabib": "23"
  }
};

export const SONG_COVERS: Record<string, Record<string, string>> = {
  "Cardi B": {
    "Bodak Yellow": "https://upload.wikimedia.org/wikipedia/en/a/ab/Cardi_B_-_Invasion_of_Privacy.png",
    "I Like It": "https://upload.wikimedia.org/wikipedia/en/a/ab/Cardi_B_-_Invasion_of_Privacy.png",
    "WAP": "https://upload.wikimedia.org/wikipedia/en/a/ab/Cardi_B_-_Invasion_of_Privacy.png",
    "Up": "https://upload.wikimedia.org/wikipedia/en/a/ab/Cardi_B_-_Invasion_of_Privacy.png",
    "Bongos": "https://upload.wikimedia.org/wikipedia/en/a/ab/Cardi_B_-_Invasion_of_Privacy.png",
    "Enough (Miami)": "https://upload.wikimedia.org/wikipedia/en/a/ab/Cardi_B_-_Invasion_of_Privacy.png",
    "Money": "https://upload.wikimedia.org/wikipedia/en/a/ab/Cardi_B_-_Invasion_of_Privacy.png",
    "Press": "https://upload.wikimedia.org/wikipedia/en/a/ab/Cardi_B_-_Invasion_of_Privacy.png"
  },
  "Missy Elliott": {
    "Work It": "https://upload.wikimedia.org/wikipedia/en/5/52/Missy_Elliott_-_Under_Construction.jpg",
    "Get Ur Freak On": "https://upload.wikimedia.org/wikipedia/en/e/e9/Miss_E..._So_Addictive.jpg",
    "Lose Control": "https://upload.wikimedia.org/wikipedia/en/d/da/Missy_Elliott_-_The_Cookbook.jpg",
    "The Rain (Supa Dupa Fly)": "https://upload.wikimedia.org/wikipedia/en/6/6f/Missy_Elliott_-_Supa_Dupa_Fly.jpg",
    "Pass That Dutch": "https://upload.wikimedia.org/wikipedia/en/c/ca/Missy_Elliott_-_This_Is_Not_a_Test%21.jpg"
  },
  "Charli XCX": {
    "Rock Music": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/Charli_XCX_-_Rock_Music.png/500px-Charli_XCX_-_Rock_Music.png",
    "SS26": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Charli_XCX_-_SS26.png/500px-Charli_XCX_-_SS26.png"
  },
  "Bebe Rexha": {
    "I Can't Stop Drinking About You": "https://upload.wikimedia.org/wikipedia/en/9/9b/BebeRexhaItunesCover.png",
    "I'm Gonna Show You Crazy": "https://upload.wikimedia.org/wikipedia/en/8/84/I%27m_Gonna_Show_You_Crazy_Bebe_Rexha.jpg",
    "I Got You": "https://upload.wikimedia.org/wikipedia/en/c/c9/Bebe_Rexha_-_I_Got_You.png",
    "i got it": "https://upload.wikimedia.org/wikipedia/en/c/c9/Bebe_Rexha_-_I_Got_You.png",
    "The Way I Are (Dance with Somebody)": "https://upload.wikimedia.org/wikipedia/en/0/07/Bebe_rexha-the_way_i_are_%28dance_with_somebody%29.jpg",
    "The Way I Are": "https://upload.wikimedia.org/wikipedia/en/0/07/Bebe_rexha-the_way_i_are_%28dance_with_somebody%29.jpg",
    "Meant to Be": "https://upload.wikimedia.org/wikipedia/en/d/da/Bebe_rexha-meant_to_be.png",
    "Baby, I'm Jealous": "https://upload.wikimedia.org/wikipedia/en/8/8f/Bebe_Rexha_-_Baby%2C_I%27m_Jealous.png",
    "Sacrifice": "https://upload.wikimedia.org/wikipedia/en/0/09/Bebe_Rexha_-_Sacrifice.png",
    "Sabotage": "https://upload.wikimedia.org/wikipedia/en/3/35/Bebe_Rexha_-_Sabotage.png",
    "Break My Heart Myself": "https://upload.wikimedia.org/wikipedia/en/4/43/Bebe_Rexha_-_Better_Mistakes.png",
    "Heart Wants What It Wants": "https://upload.wikimedia.org/wikipedia/en/c/c3/Bebe_Rexha_-_Heart_Wants_What_It_Wants.png",
    "Call on Me": "https://upload.wikimedia.org/wikipedia/en/0/09/Bebe_Rexha_-_Bebe.png",
    "Satellite": "https://upload.wikimedia.org/wikipedia/en/2/2b/Bebe_Rexha_%26_Snoop_Dogg_-_Satellite.jpeg",
    "New Religion": "https://upload.wikimedia.org/wikipedia/en/5/57/Bebe_Rexha_and_Faithless_-_New_Religion.png",
    "Sad Girls": "https://upload.wikimedia.org/wikipedia/en/7/7c/Bebe_Rexha_%26_David_Guetta_-_Sad_Girls_Single_Artwork.jpg",
    "I'm a Mess": "https://upload.wikimedia.org/wikipedia/en/9/98/Expectations-Bebe-Rexha.png"
  },
  "Doja Cat": {
    "Go To Town": "https://images.genius.com/bc3a5d6c68b95fdf37227f1d5d3eff70.630x630x1.jpg",
    "Candy": "https://upload.wikimedia.org/wikipedia/en/1/1a/Doja_Cat_-_Candy.jpg",
    "MOOO!": "https://th.bing.com/th/id/OIP.-dyStpn34JQ-gDcwi6iRuQHaHa?r=0&o=7rm=3&rs=1&pid=ImgDetMain&o=7&rm=3",
    "Tia Tamera": "https://upload.wikimedia.org/wikipedia/en/7/76/Tia_Tamera_single_cover.png",
    "Juicy": "https://upload.wikimedia.org/wikipedia/en/9/90/Doja_Cat_and_Tyga_-_Juicy.png",
    "Bottom Bitch": "https://upload.wikimedia.org/wikipedia/en/8/8f/Doja_Cat-Bottom_Bitch.png",
    "Rules": "https://upload.wikimedia.org/wikipedia/en/0/0c/Doja_Cat_-_Rules.png",
    "Cyber Sex": "https://upload.wikimedia.org/wikipedia/en/8/87/Doja_Cat_-_Hot_Pink.png",
    "Say So": "https://upload.wikimedia.org/wikipedia/en/b/b1/Doja_Cat_-_Say_So.png",
    "Like That": "https://upload.wikimedia.org/wikipedia/en/b/b7/Doja_Cat_-_Say_So_-_Like_That_%28Mashup%29.png",
    "Streets": "https://upload.wikimedia.org/wikipedia/en/2/29/Doja_Cat_-_Streets_%28Remixes%29.png",
    "Kiss Me More": "https://upload.wikimedia.org/wikipedia/en/b/b1/Doja_Cat_-_Kiss_Me_More.png",
    "You Right": "https://upload.wikimedia.org/wikipedia/en/6/61/Doja_Cat_-_Planet_Her.png",
    "Need to Know": "https://upload.wikimedia.org/wikipedia/en/0/0c/Doja_Cat_-_Need_To_Know.jpeg",
    "Woman": "https://upload.wikimedia.org/wikipedia/en/7/74/Doja_Cat_-_Woman.jpg",
    "Get Into It (Yuh)": "https://upload.wikimedia.org/wikipedia/en/6/61/Doja_Cat_-_Planet_Her.png",
    "Attention": "https://upload.wikimedia.org/wikipedia/en/6/6b/Doja_Cat_-_Attention.png",
    "Paint The Town Red": "https://upload.wikimedia.org/wikipedia/en/5/53/Doja_Cat_-_Paint_the_Town_Red.png",
    "Demons": "https://upload.wikimedia.org/wikipedia/en/b/b7/Doja_Cat_-_Demons.png",
    "Agora Hills": "https://upload.wikimedia.org/wikipedia/en/0/0b/Doja_Cat_-_Scarlet.png",
    "Jealous Type": "https://upload.wikimedia.org/wikipedia/en/c/ca/Doja_Cat_-_Jealous_Type.png",
    "Gorgeous": "https://upload.wikimedia.org/wikipedia/en/c/c6/Doja_Cat_-_Vie_%28Updated_Version%29.png"
  },
  "Kehlani": {
    "After Hours": "https://upload.wikimedia.org/wikipedia/en/7/77/Kehlani_-_Crash.png",
    "CRASH": "https://upload.wikimedia.org/wikipedia/en/7/77/Kehlani_-_Crash.png",
    "Nights Like This": "https://upload.wikimedia.org/wikipedia/en/8/86/Kehlani_-_Blue_Water_Road.png",
    "Can I": "https://upload.wikimedia.org/wikipedia/en/d/d3/Kehlani_-_It_Was_Good_Until_It_Wasn%27t.png",
    "Gangsta": "https://upload.wikimedia.org/wikipedia/en/0/07/Kehlani_SweetSexySavage.jpg",
    "Honey": "https://upload.wikimedia.org/wikipedia/en/0/07/Kehlani_SweetSexySavage.jpg"
  },
  "Megan Thee Stallion": {
    "HISS": "https://upload.wikimedia.org/wikipedia/en/e/e0/Megan_Thee_Stallion_-_Megan.png",
    "Mamushi": "https://upload.wikimedia.org/wikipedia/en/e/e0/Megan_Thee_Stallion_-_Megan.png",
    "BOA": "https://upload.wikimedia.org/wikipedia/en/e/e0/Megan_Thee_Stallion_-_Megan.png",
    "Savage": "https://upload.wikimedia.org/wikipedia/en/7/77/Megan_Thee_Stallion_-_Good_News.png",
    "Body": "https://upload.wikimedia.org/wikipedia/en/7/77/Megan_Thee_Stallion_-_Good_News.png",
    "Plan B": "https://upload.wikimedia.org/wikipedia/en/b/b5/Megan_Thee_Stallion_-_Traumazine.png",
    "Sweetest Pie": "https://upload.wikimedia.org/wikipedia/en/b/b5/Megan_Thee_Stallion_-_Traumazine.png"
  },
  "Kali Uchis": {
    "telepatía": "https://upload.wikimedia.org/wikipedia/en/5/5a/Kali_Uchis_-_Sin_Miedo_%28del_Amor_y_Otros_Demonios%29.png",
    "Moonlight": "https://upload.wikimedia.org/wikipedia/en/c/cc/Kali_Uchis_-_Red_Moon_in_Venus.png",
    "I Wish you Roses": "https://upload.wikimedia.org/wikipedia/en/c/cc/Kali_Uchis_-_Red_Moon_in_Venus.png",
    "Igual Que Un Ángel": "https://upload.wikimedia.org/wikipedia/en/0/09/Kali_Uchis_-_Orqu%C3%ADdeas.png",
    "After The Storm": "https://upload.wikimedia.org/wikipedia/en/4/4e/Kali_Uchis_-_Isolation.png"
  },
  "City Girls": {
    "Act Up": "https://upload.wikimedia.org/wikipedia/en/8/87/City_Girls_-_Girl_Code.png",
    "Twerk": "https://upload.wikimedia.org/wikipedia/en/8/87/City_Girls_-_Girl_Code.png",
    "Pussy Talk": "https://upload.wikimedia.org/wikipedia/en/a/a2/City_Girls_-_City_on_Lock.png",
    "Good Love": "https://upload.wikimedia.org/wikipedia/en/b/b3/City_Girls_-_RAW.png",
    "Jobs": "https://upload.wikimedia.org/wikipedia/en/a/a2/City_Girls_-_City_on_Lock.png"
  },
  "Yung Miami": {
    "Rap Freaks": "https://upload.wikimedia.org/wikipedia/en/b/b3/City_Girls_-_RAW.png",
    "Act Up": "https://upload.wikimedia.org/wikipedia/en/8/87/City_Girls_-_Girl_Code.png",
    "Good Love": "https://upload.wikimedia.org/wikipedia/en/b/b3/City_Girls_-_RAW.png"
  },
  "JT": {
    "Okay": "https://upload.wikimedia.org/wikipedia/en/3/36/JT_-_City_Cinderella.png",
    "Sideways": "https://upload.wikimedia.org/wikipedia/en/3/36/JT_-_City_Cinderella.png",
    "No Bars": "https://upload.wikimedia.org/wikipedia/en/3/36/JT_-_City_Cinderella.png",
    "JT First Day Out": "https://upload.wikimedia.org/wikipedia/en/3/36/JT_-_City_Cinderella.png"
  },
  "Beyoncé": {
    "TEXAS HOLD 'EM": "https://upload.wikimedia.org/wikipedia/en/0/07/Beyonc%C3%A9_-_Cowboy_Carter.png",
    "II MOST WANTED": "https://upload.wikimedia.org/wikipedia/en/0/07/Beyonc%C3%A9_-_Cowboy_Carter.png",
    "CUFF IT": "https://upload.wikimedia.org/wikipedia/en/a/ad/Beyonc%C3%A9_-_Renaissance.png",
    "BREAK MY SOUL": "https://upload.wikimedia.org/wikipedia/en/a/ad/Beyonc%C3%A9_-_Renaissance.png",
    "Formation": "https://upload.wikimedia.org/wikipedia/en/5/53/Beyonce_-_Lemonade_%28Official_Album_Cover%29.png",
    "Halo": "https://upload.wikimedia.org/wikipedia/en/9/96/I_Am..._Sasha_Fierce.png",
    "Single Ladies (Put a Ring on It)": "https://upload.wikimedia.org/wikipedia/en/9/96/I_Am..._Sasha_Fierce.png",
    "Crazy in Love": "https://upload.wikimedia.org/wikipedia/en/8/84/Dangerously_In_Love_Album%282003%29.png",
    "Drunk in Love": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/Beyonc%C3%A9_-_Beyonc%C3%A9.svg/800px-Beyonc%C3%A9_-_Beyonc%C3%A9.svg.png"
  },
  "Lana Del Rey": {
    "A&W": "https://upload.wikimedia.org/wikipedia/en/5/53/Lana_Del_Rey_-_Did_You_Know_That_There%27s_a_Tunnel_Under_Ocean_Blvd.png",
    "Say Yes to Heaven": "https://upload.wikimedia.org/wikipedia/en/5/53/Lana_Del_Rey_-_Did_You_Know_That_There%27s_a_Tunnel_Under_Ocean_Blvd.png",
    "Doin' Time": "https://upload.wikimedia.org/wikipedia/en/7/72/Norman_Fucking_Rockwell%21_-_Lana_Del_Rey.png",
    "Summertime Sadness": "https://upload.wikimedia.org/wikipedia/en/2/29/BornToDieAlbumCover.png",
    "Video Games": "https://upload.wikimedia.org/wikipedia/en/2/29/BornToDieAlbumCover.png",
    "Born to Die": "https://upload.wikimedia.org/wikipedia/en/2/29/BornToDieAlbumCover.png",
    "West Coast": "https://upload.wikimedia.org/wikipedia/en/4/41/Lana_Del_Rey_-_Ultraviolence.png"
  },
  "Bad Bunny": {
    "Monaco": "https://upload.wikimedia.org/wikipedia/en/1/1f/Bad_Bunny_-_Nadie_Sabe_Lo_Que_Va_a_Pasar_Ma%C3%B1ana.png",
    "WHERE SHE GOES": "https://upload.wikimedia.org/wikipedia/en/1/1f/Bad_Bunny_-_Nadie_Sabe_Lo_Que_Va_a_Pasar_Ma%C3%B1ana.png",
    "Tití Me Preguntó": "https://upload.wikimedia.org/wikipedia/en/a/a4/Bad_Bunny_-_Un_Verano_Sin_Ti.png",
    "Me Porto Bonito": "https://upload.wikimedia.org/wikipedia/en/a/a4/Bad_Bunny_-_Un_Verano_Sin_Ti.png",
    "Moscow Mule": "https://upload.wikimedia.org/wikipedia/en/a/a4/Bad_Bunny_-_Un_Verano_Sin_Ti.png",
    "Dákiti": "https://upload.wikimedia.org/wikipedia/en/3/3b/Bad_Bunny_-_El_%C3%9Altimo_Tour_del_Mundo.png"
  },
  "Travis Scott": {
    "FE!N": "https://upload.wikimedia.org/wikipedia/en/2/23/Travis_Scott_-_Utopia.png",
    "MELTDOWN": "https://upload.wikimedia.org/wikipedia/en/2/23/Travis_Scott_-_Utopia.png",
    "MY EYES": "https://upload.wikimedia.org/wikipedia/en/2/23/Travis_Scott_-_Utopia.png",
    "SICKO MODE": "https://upload.wikimedia.org/wikipedia/en/0/0b/Astroworld_by_Travis_Scott.jpg",
    "Goosebumps": "https://upload.wikimedia.org/wikipedia/en/5/54/Travis_Scott_-_Birds_in_the_Trap_Sing_McKnight.png",
    "Antidote": "https://upload.wikimedia.org/wikipedia/en/0/02/TravisScottRodeo.jpg"
  },
  "Lady Gaga": {
    "Die With A Smile": "https://upload.wikimedia.org/wikipedia/en/6/62/Lady_Gaga_-_Harlequin.png",
    "Rain On Me": "https://upload.wikimedia.org/wikipedia/en/a/ac/Lady_Gaga_-_Chromatica_%28official_album_cover%29.png",
    "Shallow": "https://upload.wikimedia.org/wikipedia/en/c/ce/Lady_Gaga_Joanne_Album_Cover.png",
    "Born This Way": "https://upload.wikimedia.org/wikipedia/en/c/ce/Lady_Gaga_Joanne_Album_Cover.png",
    "Bad Romance": "https://upload.wikimedia.org/wikipedia/en/4/45/The_Fame_Monster.png",
    "Poker Face": "https://upload.wikimedia.org/wikipedia/en/4/45/The_Fame_Monster.png"
  },
  "Rihanna": {
    "Work": "https://upload.wikimedia.org/wikipedia/en/3/32/Rihanna_-_Anti.png",
    "Needed Me": "https://upload.wikimedia.org/wikipedia/en/3/32/Rihanna_-_Anti.png",
    "Love on the Brain": "https://upload.wikimedia.org/wikipedia/en/3/32/Rihanna_-_Anti.png",
    "Diamonds": "https://upload.wikimedia.org/wikipedia/en/9/9b/Rihanna_-_Unapologetic.png",
    "Stay": "https://upload.wikimedia.org/wikipedia/en/9/9b/Rihanna_-_Unapologetic.png",
    "Umbrella": "https://upload.wikimedia.org/wikipedia/en/f/f7/Good_Girl_Gone_Bad.png"
  },
  "Justin Bieber": {
    "Peaches": "https://upload.wikimedia.org/wikipedia/en/0/08/Justin_Bieber_-_Justice.png",
    "Ghost": "https://upload.wikimedia.org/wikipedia/en/0/08/Justin_Bieber_-_Justice.png",
    "Sorry": "https://upload.wikimedia.org/wikipedia/en/2/27/Justin_Bieber_-_Purpose_%28Official_Album_Cover%29.png",
    "Love Yourself": "https://upload.wikimedia.org/wikipedia/en/2/27/Justin_Bieber_-_Purpose_%28Official_Album_Cover%29.png",
    "Baby": "https://upload.wikimedia.org/wikipedia/en/3/36/My_World_2.0.jpg"
  },
  "Morgan Wallen": {
    "Last Night": "https://upload.wikimedia.org/wikipedia/en/0/01/Morgan_Wallen_-_One_Thing_at_a_Time.png",
    "Thinkin' Bout Me": "https://upload.wikimedia.org/wikipedia/en/0/01/Morgan_Wallen_-_One_Thing_at_a_Time.png",
    "You Proof": "https://upload.wikimedia.org/wikipedia/en/0/01/Morgan_Wallen_-_One_Thing_at_a_Time.png",
    "Cowgirls": "https://upload.wikimedia.org/wikipedia/en/0/01/Morgan_Wallen_-_One_Thing_at_a_Time.png",
    "Whiskey Glasses": "https://upload.wikimedia.org/wikipedia/en/2/20/Morgan_Wallen_-_If_I_Know_Me.png"
  },
  "Tate McRae": {
    "greedy": "https://upload.wikimedia.org/wikipedia/en/8/87/Tate_McRae_-_Think_Later.png",
    "exes": "https://upload.wikimedia.org/wikipedia/en/8/87/Tate_McRae_-_Think_Later.png",
    "2 hands": "https://upload.wikimedia.org/wikipedia/en/8/87/Tate_McRae_-_Think_Later.png",
    "you broke me first": "https://upload.wikimedia.org/wikipedia/en/e/e2/Tate_McRae_-_Too_Young_to_Be_Sad.png"
  },
  "Playboi Carti": {
    "Sky": "https://upload.wikimedia.org/wikipedia/en/6/6c/Playboi_Carti_-_Whole_Lotta_Red.png",
    "Vamp Anthem": "https://upload.wikimedia.org/wikipedia/en/6/6c/Playboi_Carti_-_Whole_Lotta_Red.png",
    "Shoota": "https://upload.wikimedia.org/wikipedia/en/7/70/Playboi_Carti_-_Die_Lit.png",
    "Magnolia": "https://upload.wikimedia.org/wikipedia/en/d/da/Playboi_Carti_-_Playboi_Carti.png"
  },
  "Harry Styles": {
    "As It Was": "https://upload.wikimedia.org/wikipedia/en/d/d5/Harry_Styles_-_Harry%27s_House.png",
    "Late Night Talking": "https://upload.wikimedia.org/wikipedia/en/d/d5/Harry_Styles_-_Harry%27s_House.png",
    "Watermelon Sugar": "https://upload.wikimedia.org/wikipedia/en/b/b1/Harry_Styles_-_Fine_Line.png",
    "Adore You": "https://upload.wikimedia.org/wikipedia/en/b/b1/Harry_Styles_-_Fine_Line.png",
    "Sign of the Times": "https://upload.wikimedia.org/wikipedia/en/a/a2/Harry_Styles_-_Harry_Styles.png"
  },
  "Rosalía": {
    "DESPECHÁ": "https://upload.wikimedia.org/wikipedia/en/9/91/Rosal%C3%ADa_-_Motomami.png",
    "LA FAMA": "https://upload.wikimedia.org/wikipedia/en/9/91/Rosal%C3%ADa_-_Motomami.png",
    "MALAMENTE": "https://upload.wikimedia.org/wikipedia/en/a/aa/Rosal%C3%ADa_-_El_Mal Querer.png",
    "CON ALTURA": "https://upload.wikimedia.org/wikipedia/en/9/91/Rosal%C3%ADa_-_Motomami.png"
  },
  "Tyler, The Creator": {
    "Noid": "https://upload.wikimedia.org/wikipedia/en/3/36/Tyler%2C_the_Creator_-_Chromakopia.png",
    "St. Chroma": "https://upload.wikimedia.org/wikipedia/en/3/36/Tyler%2C_the_Creator_-_Chromakopia.png",
    "EARFQUAKE": "https://upload.wikimedia.org/wikipedia/en/a/ab/Igor_-_Tyler%2C_the_Creator.jpg",
    "NEW MAGIC WAND": "https://upload.wikimedia.org/wikipedia/en/a/ab/Igor_-_Tyler%2C_the_Creator.jpg",
    "See You Again": "https://upload.wikimedia.org/wikipedia/en/c/c3/Tyler%2C_the_Creator_-_Flower_Boy.png"
  },
  "Zach Bryan": {
    "Pink Skies": "https://upload.wikimedia.org/wikipedia/en/3/37/Zach_Bryan_-_The_Great_American_Bar_Scene.png",
    "Something in the Orange": "https://upload.wikimedia.org/wikipedia/en/4/4e/Zach_Bryan_-_American_Heartbreak.png",
    "I Remember Everything": "https://upload.wikimedia.org/wikipedia/en/3/38/Zach_Bryan_-_Zach_Bryan.png",
    "Hey Driver": "https://upload.wikimedia.org/wikipedia/en/3/38/Zach_Bryan_-_Zach_Bryan.png"
  },
  "Gracie Abrams": {
    "That's So True": "https://upload.wikimedia.org/wikipedia/en/a/a8/Gracie_Abrams_-_The_Secret_of_Us.png",
    "I Love You, I'm Sorry": "https://upload.wikimedia.org/wikipedia/en/a/a8/Gracie_Abrams_-_The_Secret_of_Us.png",
    "Close to You": "https://upload.wikimedia.org/wikipedia/en/a/a8/Gracie_Abrams_-_The_Secret_of_Us.png",
    "us.": "https://upload.wikimedia.org/wikipedia/en/a/a8/Gracie_Abrams_-_The_Secret_of_Us.png"
  },
  "Peso Pluma": {
    "BELLAKEO": "https://upload.wikimedia.org/wikipedia/en/9/92/Peso_Pluma_-_%C3%89xodo.png",
    "Ella Baila Sola": "https://upload.wikimedia.org/wikipedia/en/f/f6/Peso_Pluma_-_G%C3%A9nesis.png",
    "LADY GAGA": "https://upload.wikimedia.org/wikipedia/en/f/f6/Peso_Pluma_-_G%C3%A9nesis.png",
    "QLONA": "https://upload.wikimedia.org/wikipedia/en/f/f6/Peso_Pluma_-_G%C3%A9nesis.png"
  },
  "Adele": {
    "Easy On Me": "https://upload.wikimedia.org/wikipedia/en/7/76/Adele_-_30.png",
    "Hello": "https://upload.wikimedia.org/wikipedia/en/1/1b/Adele_-_25_%28Official_Album_Cover%29.png",
    "Rolling in the Deep": "https://upload.wikimedia.org/wikipedia/en/1/1b/Adele_-_21.png",
    "Someone Like You": "https://upload.wikimedia.org/wikipedia/en/1/1b/Adele_-_21.png"
  },
  "Frank Ocean": {
    "Nights": "https://upload.wikimedia.org/wikipedia/en/a/a0/Blonde_-_Frank_Ocean.jpeg",
    "Pink + White": "https://upload.wikimedia.org/wikipedia/en/a/a0/Blonde_-_Frank_Ocean.jpeg",
    "Thinkin Bout You": "https://upload.wikimedia.org/wikipedia/en/2/28/Channel_ORANGE.jpg",
    "Novacane": "https://upload.wikimedia.org/wikipedia/en/b/b2/Frank_Ocean_-_Nostalgia_Ultra.jpg"
  },
  "Nicki Minaj": {
    "Super Freaky Girl": "https://upload.wikimedia.org/wikipedia/en/5/52/Nicki_Minaj_-_Pink_Friday_2.png",
    "Starships": "https://upload.wikimedia.org/wikipedia/en/f/f5/Nicki_Minaj_-_Pink_Friday_Roman_Reloaded.png",
    "Super Bass": "https://upload.wikimedia.org/wikipedia/en/b/bf/Nicki_Minaj_-_Pink_Friday.png",
    "Anaconda": "https://upload.wikimedia.org/wikipedia/en/9/96/Nicki_Minaj_-_The_Pinkprint_%28Standard_Edition%29.png"
  },
  "Lorde": {
    "Royals": "https://upload.wikimedia.org/wikipedia/en/f/fc/Lorde_-_Pure_Heroine.png",
    "Green Light": "https://upload.wikimedia.org/wikipedia/en/b/b2/Lorde_-_Melodrama.png",
    "Solar Power": "https://upload.wikimedia.org/wikipedia/en/b/bf/Lorde_-_Solar_Power.png"
  },
  "Chris Brown": {
    "Under the Influence": "https://upload.wikimedia.org/wikipedia/en/0/0b/Chris_Brown_-_Indigo.png",
    "No Guidance": "https://upload.wikimedia.org/wikipedia/en/0/0b/Chris_Brown_-_Indigo.png",
    "Loyal": "https://upload.wikimedia.org/wikipedia/en/a/ab/Chris_Brown_-_X_%28Official_Album_Cover%29.png",
    "Go Crazy": "https://upload.wikimedia.org/wikipedia/en/0/0b/Chris_Brown_-_Indigo.png",
    "With You": "https://upload.wikimedia.org/wikipedia/en/3/30/Chris_Brown_-_Exclusive.jpg",
    "Look At Me Now": "https://upload.wikimedia.org/wikipedia/en/9/91/Chris_Brown_-_F.A.M.E._%28album%29.png"
  },
  "Drake": {
    "God's Plan": "https://upload.wikimedia.org/wikipedia/en/9/90/Scorpion_by_Drake.jpg",
    "In My Feelings": "https://upload.wikimedia.org/wikipedia/en/9/90/Scorpion_by_Drake.jpg",
    "One Dance": "https://upload.wikimedia.org/wikipedia/en/a/af/Drake_-_Views_cover.jpg",
    "Hotline Bling": "https://upload.wikimedia.org/wikipedia/en/a/af/Drake_-_Views_cover.jpg",
    "First Person Shooter": "https://upload.wikimedia.org/wikipedia/en/4/4d/Drake_-_For_All_the_Dogs.png",
    "Rich Baby Daddy": "https://upload.wikimedia.org/wikipedia/en/4/4d/Drake_-_For_All_the_Dogs.png",
    "Slime You Out": "https://upload.wikimedia.org/wikipedia/en/4/4d/Drake_-_For_All_the_Dogs.png",
    "IDGAF": "https://upload.wikimedia.org/wikipedia/en/4/4d/Drake_-_For_All_the_Dogs.png"
  },
  "Diddy": {
    "I'll Be Missing You": "https://upload.wikimedia.org/wikipedia/en/3/30/Puff_Daddy_-_No_Way_Out.jpg",
    "Bad Boy for Life": "https://upload.wikimedia.org/wikipedia/en/c/c5/P_Diddy_The_Saga_Continues.jpg",
    "Coming Home": "https://upload.wikimedia.org/wikipedia/en/0/08/Diddy_-_The_Love_Album_-_Off_the_Grid.png",
    "Last Night": "https://upload.wikimedia.org/wikipedia/en/1/15/Diddy_-_Press_Play.jpg",
    "Gotta Move On": "https://upload.wikimedia.org/wikipedia/en/0/08/Diddy_-_The_Love_Album_-_Off_the_Grid.png"
  },
  "Tinashe": {
    "Nasty": "https://upload.wikimedia.org/wikipedia/en/d/d9/Tinashe_-_Quantum_Baby.png",
    "No Broke Boys": "https://upload.wikimedia.org/wikipedia/en/d/d9/Tinashe_-_Quantum_Baby.png",
    "2 On": "https://upload.wikimedia.org/wikipedia/en/4/4d/AquariusCurrent.jpeg",
    "Bouncin": "https://upload.wikimedia.org/wikipedia/en/7/77/Tinashe_-_333.png",
    "Needs": "https://upload.wikimedia.org/wikipedia/en/a/ae/Tinashe_-_BB-Ang3l.png"
  },
  "Ella Langley": {
    "you look like you love me": "https://upload.wikimedia.org/wikipedia/en/2/24/Ella_Langley_-_Hungover.png",
    "That's Why We Fight": "https://upload.wikimedia.org/wikipedia/en/2/24/Ella_Langley_-_Hungover.png",
    "Paint the Town Blue": "https://upload.wikimedia.org/wikipedia/en/2/24/Ella_Langley_-_Hungover.png",
    "hungover": "https://upload.wikimedia.org/wikipedia/en/2/24/Ella_Langley_-_Hungover.png",
    "Choosin' Texas": "https://upload.wikimedia.org/wikipedia/en/2/24/Ella_Langley_-_Hungover.png"
  },
  "Monaleo": {
    "Beating Down Yo Block": "https://upload.wikimedia.org/wikipedia/commons/a/a5/Monaleo_2025.png",
    "We Not Humping": "https://upload.wikimedia.org/wikipedia/commons/a/a5/Monaleo_2025.png",
    "Body Bag": "https://upload.wikimedia.org/wikipedia/commons/a/a5/Monaleo_2025.png",
    "Hands Up": "https://upload.wikimedia.org/wikipedia/commons/a/a5/Monaleo_2025.png"
  },
  "Future": {
    "Mask Off": "https://upload.wikimedia.org/wikipedia/en/2/29/DS2_by_Future.jpg",
    "Wait For U": "https://upload.wikimedia.org/wikipedia/en/2/29/DS2_by_Future.jpg",
    "March Madness": "https://upload.wikimedia.org/wikipedia/en/2/29/DS2_by_Future.jpg"
  },
  "21 Savage": {
    "redrum": "https://upload.wikimedia.org/wikipedia/en/7/7b/AmericanDream.jpeg",
    "Bank Account": "https://upload.wikimedia.org/wikipedia/en/7/7b/AmericanDream.jpeg",
    "a lot": "https://upload.wikimedia.org/wikipedia/en/7/7b/AmericanDream.jpeg",
    "Runnin": "https://upload.wikimedia.org/wikipedia/en/0/08/21_Savage_and_Metro_Boomin_-_Savage_Mode_II.png",
    "Glock in My Lap": "https://upload.wikimedia.org/wikipedia/en/0/08/21_Savage_and_Metro_Boomin_-_Savage_Mode_II.png"
  },
  "Lil Baby": {
    "Drip Too Hard": "https://upload.wikimedia.org/wikipedia/en/4/44/Lil_Baby_-_My_Turn.png",
    "Freestyle": "https://upload.wikimedia.org/wikipedia/en/4/44/Lil_Baby_-_My_Turn.png",
    "Woah": "https://upload.wikimedia.org/wikipedia/en/4/44/Lil_Baby_-_My_Turn.png",
    "The Bigger Picture": "https://upload.wikimedia.org/wikipedia/en/4/44/Lil_Baby_-_My_Turn.png"
  },
  "Gunna": {
    "fukumean": "https://upload.wikimedia.org/wikipedia/en/f/f0/Gunna_-_A_Gift_%26_a_Curse.png",
    "pushin P": "https://upload.wikimedia.org/wikipedia/en/f/f0/Gunna_-_A_Gift_%26_a_Curse.png",
    "one of wun": "https://upload.wikimedia.org/wikipedia/en/f/f0/Gunna_-_A_Gift_%26_a_Curse.png"
  },
  "Central Cee": {
    "Doja": "https://upload.wikimedia.org/wikipedia/en/6/67/Central_Cee_-_23.png",
    "Sprinter": "https://upload.wikimedia.org/wikipedia/en/6/67/Central_Cee_-_23.png",
    "Band4Band": "https://upload.wikimedia.org/wikipedia/en/6/67/Central_Cee_-_23.png",
    "Loading": "https://upload.wikimedia.org/wikipedia/en/0/07/Central_Cee_-_Wild_West.png"
  }
};

export const getSongCoverArt = (artistNameOrSong: any, songTitle?: string, defaultPhoto?: string): string => {
  let artistName = "";
  let title = "";
  let fallback = defaultPhoto || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300";

  if (typeof artistNameOrSong === 'object' && artistNameOrSong !== null) {
    if (artistNameOrSong.coverArt) return artistNameOrSong.coverArt;
    artistName = artistNameOrSong.artistName || artistNameOrSong.artist || "";
    title = artistNameOrSong.title || "";
    if (artistNameOrSong.photo) fallback = artistNameOrSong.photo;
  } else {
    artistName = typeof artistNameOrSong === 'string' ? artistNameOrSong : "";
    title = songTitle || "";
  }

  if (artistName) {
    const artistSongCovers = SONG_COVERS[artistName];
    if (artistSongCovers) {
      for (const t in artistSongCovers) {
        if (title.toLowerCase().includes(t.toLowerCase())) {
          return artistSongCovers[t];
        }
      }
    }

    const artistMap = SONG_TO_ALBUM_MAP[artistName];
    if (artistMap) {
      const albumName =
        artistMap[title] ||
        Object.entries(artistMap).find(([k]) => k.toLowerCase() === title.toLowerCase())?.[1];
      if (albumName && ALBUM_COVERS[albumName]) {
        return ALBUM_COVERS[albumName];
      }
    }
  }

  return fallback;
};

export const getAlbumCoverArt = (artistName: string, albumTitle: string, defaultPhoto?: string): string => {
  if (albumTitle && ALBUM_COVERS[albumTitle]) {
    return ALBUM_COVERS[albumTitle];
  }
  return defaultPhoto || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300";
};

export const AI_SONGS = [
  "Midnight City", "Neon Lights", "Lost in You", "Summer Rain", "Broken Glass", "Endless Night", "Silver Lining", "Golden Hour", "Diamond Heart", "Electric Love",
  "Fire in the Sky", "Under the Stars", "City Lights", "Wildest Dreams", "Cold As Ice", "Higher Ground", "Free Fall", "Thunder", "Ocean Waves", "Solar Flare",
  "Midnight Drive", "After Hours", "Dark Side", "Running Wild", "Crystal Clear", "Starlight", "Paper Planes", "Chasing Shadows", "Echoes", "Faded",
  "Gravity", "Hypnotized", "Immortal", "Just Dance", "Kingdom", "Level Up", "Magic", "Never Stop", "Open Road", "Paralyzed"
];

export const PITCHFORK_SNIPPETS = [
  "A haunting meditation on the transient nature of fame.",
  "Derivative but undeniably catchy, a sugar-coated pill.",
  "Crafts a sonic landscape that is as vast as it is intimate.",
  "Boundary-pushing textures meet radio-ready hooks.",
  "Lacks the visceral punch of their early SoundCloud era demos.",
  "A masterclass in modern minimalist production.",
  "Technically proficient, yet feels oddly emotionally hollow.",
  "The kind of record that demands to be played at maximum volume.",
  "Finding beauty in the jagged edges of digital decay.",
  "A vibrant, shimmering collection of nocturnal anthems.",
  "Occasionally veers into self-indulgence, but the peaks are high.",
  "Subverts expectations at every turn with jarring, brilliant shifts.",
  "An atmospheric triumph that rewards repeat listens.",
  "Redefines the genre while paying homage to its pioneers.",
  "A collection of songs that feel both timely and timeless."
];

export const POP_BASE_AVATAR = "https://pbs.twimg.com/profile_images/1268086791443230737/BRGz4AiW_400x400.jpg";
export const POP_CRAVE_AVATAR = "https://pbs.twimg.com/profile_images/1394266006395228162/qIjjvzl7_400x400.jpg";
export const GRAMMY_SUBMISSION_POSTER = "https://pbs.twimg.com/media/HUDgZlPaMAAh2R6?format=jpg&name=small";
export const TOURING_DATA_AVATAR = "https://pbs.twimg.com/profile_images/1575231733254979592/Y6Z3lm8p_400x400.jpg";
export const CHART_DATA_AVATAR = "https://pbs.twimg.com/profile_images/1946594761130786816/_7KMjnaA_400x400.jpg";
export const US_RADIO_UPDATER_AVATAR = "https://pbs.twimg.com/profile_images/1651300789011218433/vFjXH9VD_400x400.jpg";
export const MEDIABASE_POP_AVATAR = "https://pbs.twimg.com/profile_images/1585250914654388225/A5mJ2q-R_400x400.jpg";
export const MERCH_CD_TEMPLATE = "https://i.pinimg.com/1200x/2d/51/2d/2d512d451f3dc45c975b9aac44d63094.jpg"; // Mocked CD template
export const MERCH_VINYL_TEMPLATE = "https://i.pinimg.com/1200x/c8/bf/6e/c8bf6eedaa6686881008d5ae8940c661.jpg"; // Mocked Vinyl template
export const FESTIVAL_LOGO = "https://www.totbarcelona.cat/app/uploads/sites/11/2022/08/favsu7ywiamypvk.jpeg";
export const HYBE_GEFFEN_LOGO = "https://wallpapercave.com/wp/wp15429540.jpg";
export const YG_ENTERTAINMENT_LOGO = "https://image.koreaboo.com/2024/07/YG_Entertainment_former_logo.jpg";
export const ATLANTIC_RECORDS_LOGO = "https://tse4.mm.bing.net/th/id/OIP.uViHmqQmLOZs4IcwRL7ApwHaE5?r=0&rs=1&pid=ImgDetMain&o=7&rm=3";
export const REPUBLIC_RECORDS_LOGO = "https://pbs.twimg.com/media/HGhbw0CXAAAaqm-.jpg";
export const COLUMBIA_RECORDS_LOGO = "https://i.pinimg.com/originals/c2/24/79/c2247963b08109884dbb50b331d935c1.jpg";
export const CAPITOL_RECORDS_LOGO = "https://www.umgcatalog.com/wp-content/uploads/sites/2136/2022/11/capitol-inverse-compressed-compressed.jpg";
export const RCA_RECORDS_LOGO = "https://tse2.mm.bing.net/th/id/OIP.lYr6C95VFLypQ0ZMSy6WdAHaHa?r=0&rs=1&pid=ImgDetMain&o=7&rm=3";
export const EPIC_RECORDS_LOGO = "https://i.pinimg.com/originals/4a/00/df/4a00dfe7b5da84a940649ba94ea40b21.jpg";
export const WMG_WARNER_MUSIC_LOGO = "https://routenote.com/blog/wp-content/uploads/2025/02/Warner-Music-Group.jpeg";

export const UK_CHART_AI_COVER = "https://cdn.brandfetch.io/ideu-vHBDG/w/400/h/400/theme/dark/icon.jpeg?c=1bxid64Mup7aczewSAYMX&t=1744710088107";
export const SPOTIFY_CHART_AI_COVER = "https://th.bing.com/th/id/R.3587f8e9df02e2990b93afb9cd6d2323?rik=UIGbn9QywKVSAA&pid=ImgRaw&r=0";
export const BILLBOARD_CHART_AI_COVER = "https://pbs.twimg.com/profile_images/1901646155009658880/p-_zyNrY.jpg";
export const RADIO_CHART_AI_COVER = "https://tse3.mm.bing.net/th/id/OIP.LCBaBmiTpXZwPoPLJm-DGAHaHa?r=0&rs=1&pid=ImgDetMain&o=7&rm=3";
export const APPLE_MUSIC_TWEET_LOGO = "https://offers.applemusic.apple/mdsa/assets/storage/blobs/images/6137a6e8023bb200018189a6/en-us-large@1x.png";

export const AI_CHART_ARTIST_AVATARS: Record<string, string> = {
  "drake": "https://i.pinimg.com/736x/8f/3c/f2/8f3cf2a2c91a0ff0476b0ed92d1c4dc6.jpg",
  "megan thee stallion": "https://i.pinimg.com/1200x/e5/10/e0/e510e018262d690f8e8a22a1ed735205.jpg",
  "doja cat": "https://i.pinimg.com/1200x/53/a9/78/53a9784c062153ab3e2d7d697d465a26.jpg",
  "tyler, the creator": "https://i.pinimg.com/736x/2c/21/a9/2c21a9283ce4b910a4dd771512651f2b.jpg",
  "tyler the creator": "https://i.pinimg.com/736x/2c/21/a9/2c21a9283ce4b910a4dd771512651f2b.jpg",
  "sza": "https://i.pinimg.com/736x/62/15/81/621581e6ea7c6a140622132032cda814.jpg",
  "lizzo": "https://i.pinimg.com/1200x/bd/c1/6c/bdc16ca8291e1bd061246225383042ae.jpg",
  "tate mcrae": "https://i.pinimg.com/736x/af/7b/f3/af7bf3c76f56c88c0ea55c8277e710a8.jpg",
  "kali uchis": "https://i.pinimg.com/736x/e6/b9/9e/e6b99e797038e63e442ed278ece53881.jpg",
  "riley green": "https://i.pinimg.com/736x/ac/9f/91/ac9f912ec7375be49aa6234c97a018d9.jpg",
  "madison beer": "https://i.pinimg.com/1200x/0f/c4/52/0fc452b1f62da1e6ea52841b95b64a25.jpg",
  "taylor swift": "https://i.pinimg.com/736x/5c/44/be/5c44bef1013d7d2dc0bbed01b7a4ed27.jpg",
  "billie eilish": "https://i.pinimg.com/736x/63/49/34/6349344bad1a52b3f78446309a5747de.jpg",
  "city girls": "https://tse4.mm.bing.net/th/id/OIP.ClR8VBXXOuBE9cEot8OZJAHaE-?r=0&rs=1&pid=ImgDetMain&o=7&rm=3",
  "jt": "https://i.pinimg.com/736x/98/bb/a2/98bba246608fe09565e4242cd9645637.jpg",
  "yung miami": "https://i.pinimg.com/236x/6b/78/2c/6b782c1e939f06eda26a715eeea02257.jpg",
  "beyoncé": "https://i.pinimg.com/1200x/56/a6/46/56a646b49cd65eb7c03cbc10d7f2d9d6.jpg",
  "beyonce": "https://i.pinimg.com/1200x/56/a6/46/56a646b49cd65eb7c03cbc10d7f2d9d6.jpg",
  "frank ocean": "https://i.pinimg.com/736x/0c/2e/6b/0c2e6b1953a40931638f7e131fc65adc.jpg",
  "tyla": "https://i.pinimg.com/1200x/4c/61/8f/4c618f210bf2f3db1e14697e10ea0b54.jpg",
  "ice spice": "https://i.pinimg.com/1200x/df/d9/be/dfd9beade875f773aa9497daff70a217.jpg",
  "saweetie": "https://i.pinimg.com/1200x/93/52/96/93529697c5bc6703df7b2b4ed6e83323.jpg",
  "glorilla": "https://i.pinimg.com/736x/22/80/ed/2280ed586a805fadb77c7a0cc10e8ce1.jpg",
  "diplo": "https://i.pinimg.com/1200x/71/9e/7a/719e7ab20495efb3b16d1629b1109e21.jpg",
  "wale": "https://i.pinimg.com/1200x/02/39/7c/02397c92db2a6bc03f7611fb31a2862a.jpg",
  "kehlani": "https://i.pinimg.com/1200x/88/82/d6/8882d6119f8e44742e2f8057c9e47a43.jpg",
  "rosalía": "https://i.pinimg.com/736x/d0/04/d9/d004d9dfd68553d7f459dc4ed7f2f422.jpg",
  "rosalia": "https://i.pinimg.com/736x/d0/04/d9/d004d9dfd68553d7f459dc4ed7f2f422.jpg",
  "central cee": "https://i.pinimg.com/736x/9c/28/d6/9c28d6eb60c800827a0d01751617eeba.jpg",
  "mark ronson": "https://i.pinimg.com/736x/57/b0/f1/57b0f18908bd734b46dc9639cefc2f79.jpg",
  "wizkid": "https://i.pinimg.com/736x/1c/4f/c3/1c4fc3bbe161f03a41e72ef06d9d3898.jpg",
  "conan gray": "https://i.pinimg.com/736x/fe/0c/92/fe0c922b8de790d44a66f43911dea733.jpg",
  "harry styles": "https://i.pinimg.com/1200x/77/8e/df/778edfc47c3fc13da6d98197e0a75348.jpg",
  "gunna": "https://i.pinimg.com/736x/f6/d8/0e/f6d80e93d42ec88c039951fd1b0f6b0d.jpg",
  "martin garrix": "https://i.pinimg.com/1200x/a6/f2/ac/a6f2acb17357289c5dfbeba472512c60.jpg",
  "tame impala": "https://i.pinimg.com/736x/03/dd/da/03dddac896efd1db7331b0b8d93dccdb.jpg",
  "dua lipa": "https://i.pinimg.com/736x/40/1b/3f/401b3fd4b9c83f7fb2e065baaf33c655.jpg",
  "cardi b": "https://i.pinimg.com/1200x/3d/42/06/3d42061b94a4f1b2ce65225655515837.jpg",
  "the weeknd": "https://i.pinimg.com/736x/37/29/1a/37291a3bdf1058f774a21738e92a7aa7.jpg",
  "justin bieber": "https://i.pinimg.com/1200x/74/89/5c/74895c8506cc0be81112bfb541ebc79d.jpg",
  "sabrina carpenter": "https://i.pinimg.com/736x/c3/a0/dc/c3a0dc44d3ecf0e3337b6383bcda7afb.jpg",
  "gracie abrams": "https://i.pinimg.com/736x/e2/b4/7b/e2b47bf415d6f2249f9c772ba833a363.jpg",
  "zach bryan": "https://i.pinimg.com/736x/09/f6/c5/09f6c52b44be39fed85aba5388542293.jpg",
  "chappell roan": "https://i.pinimg.com/736x/10/6f/86/106f86ee79d79e97d1c83296e7278364.jpg",
  "chappel roan": "https://i.pinimg.com/736x/10/6f/86/106f86ee79d79e97d1c83296e7278364.jpg",
  "olivia rodrigo": "https://i.pinimg.com/736x/cd/0b/e6/cd0be687d320b6cf3ec57c5844506235.jpg",
  "lady gaga": "https://i.pinimg.com/736x/cd/1b/86/cd1b86c1e8adfb1d8c4acfd2518b11f5.jpg",
  "post malone": "https://i.pinimg.com/736x/fc/31/41/fc31419e97752de1773925d87ef27f86.jpg",
  "kendrick lamar": "https://i.pinimg.com/736x/53/fa/1a/53fa1a3f5b48ee3789f3587b24595b20.jpg",
  "morgan wallen": "https://i.pinimg.com/736x/9c/e4/01/9ce40157f3637140cc4ab816ad333999.jpg",
  "travis scott": "https://i.pinimg.com/1200x/6c/3f/40/6c3f4038ae25250a00841cf043549e0e.jpg",
  "sexyy red": "https://i.pinimg.com/736x/d4/6e/6a/d46e6a8634196c598d4c41d307bc099f.jpg",
  "sexxy red": "https://i.pinimg.com/736x/d4/6e/6a/d46e6a8634196c598d4c41d307bc099f.jpg",
  "benson boone": "https://i.pinimg.com/1200x/4d/90/b6/4d90b683ce931c8961e0f0f8bc27e443.jpg",
  "ariana grande": "https://i.pinimg.com/736x/ea/56/6f/ea566f16830f38e00dc2d7ae04408e25.jpg",
  "lorde": "https://i.pinimg.com/736x/d5/53/ca/d553ca8ab622aae33b13840a437b47fd.jpg",
  "chxrry": "https://i.pinimg.com/736x/a4/ea/3c/a4ea3c0f7344035271144ae2e9a9e2e7.jpg",
  "chxrry22": "https://i.pinimg.com/736x/a4/ea/3c/a4ea3c0f7344035271144ae2e9a9e2e7.jpg",
  "hozier": "https://i.pinimg.com/1200x/bf/ea/e7/bfeae7030e98cb6fed34c0127cd5d02a.jpg",
  "chris brown": "https://i.pinimg.com/1200x/54/8a/8a/548a8a739f3a79d0716c485dd447725b.jpg",
  "pinkpantheress": "https://i.pinimg.com/736x/ba/b5/e2/bab5e29cbd671ff75b58134e225c7c3b.jpg",
  "charli xcx": "https://i.pinimg.com/736x/ca/89/9b/ca899b1f2788d7e8319cd7de8635e049.jpg",
  "zara larsson": "https://i.pinimg.com/736x/f8/5a/4d/f85a4df041b80977fa7be0707f1e602e.jpg",
};

export const getAIChartCoverArt = (
  artistName: string | undefined | null,
  defaultLogo: string,
  itemTitle?: string | null,
  isAlbum?: boolean
): string => {
  if (!artistName) return defaultLogo;
  const artistStr = typeof artistName === 'string' ? artistName : String(artistName);
  const normalized = artistStr.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized) return defaultLogo;
  const stripped = normalized.replace(/[,.]/g, '').replace(/\s+/g, ' ').trim();
  // Handle featuring / collaboration strings cleanly without breaking "Tyler, The Creator"
  const primary = normalized.split(/\s+(?:feat\.?|ft\.?|featuring|with|&|x)\s+/i)[0]?.trim();
  const primaryStripped = primary ? primary.replace(/[,.]/g, '').replace(/\s+/g, ' ').trim() : '';

  const matchedKey =
    (AI_CHART_ARTIST_AVATARS[normalized] ? normalized : '') ||
    (AI_CHART_ARTIST_AVATARS[stripped] ? stripped : '') ||
    (primary && AI_CHART_ARTIST_AVATARS[primary] ? primary : '') ||
    (primaryStripped && AI_CHART_ARTIST_AVATARS[primaryStripped] ? primaryStripped : '');

  if (itemTitle && (matchedKey === 'madison beer' || matchedKey === 'lizzo')) {
    const cleanItem = (typeof itemTitle === 'string' ? itemTitle : String(itemTitle)).trim().toLowerCase();
    if (matchedKey === 'madison beer') {
      if (cleanItem === 'life support') {
        return ALBUM_COVERS['Life Support'];
      }
      if (!isAlbum) {
        const mappedAlbum = Object.entries(SONG_TO_ALBUM_MAP['Madison Beer'] || {}).find(
          ([songKey]) => songKey.toLowerCase() === cleanItem
        )?.[1];
        if (mappedAlbum === 'Life Support') {
          return ALBUM_COVERS['Life Support'];
        }
      }
    } else if (matchedKey === 'lizzo') {
      if (
        cleanItem === 'cuz i love you' ||
        cleanItem === 'cuz i love you (deluxe)' ||
        cleanItem === 'cuz i love you (super deluxe)'
      ) {
        return ALBUM_COVERS['Cuz I Love You'];
      }
      if (!isAlbum) {
        const mappedAlbum = Object.entries(SONG_TO_ALBUM_MAP['Lizzo'] || {}).find(
          ([songKey]) => songKey.toLowerCase() === cleanItem
        )?.[1];
        if (mappedAlbum === 'Cuz I Love You') {
          return ALBUM_COVERS['Cuz I Love You'];
        }
      }
    }
  }

  if (matchedKey) {
    return AI_CHART_ARTIST_AVATARS[matchedKey];
  }

  const realArtistMatch = REAL_ARTISTS.find(ra => {
    const rn = ra.name.trim().toLowerCase();
    return rn === normalized || rn === stripped || (primary && rn === primary) || (primaryStripped && rn === primaryStripped);
  });
  if (realArtistMatch?.photo) {
    return realArtistMatch.photo;
  }

  const koreanArtistMatch = REAL_KOREAN_ARTISTS.find(ka => {
    const kn = ka.name.trim().toLowerCase();
    return kn === normalized || kn === stripped || (primary && kn === primary) || (primaryStripped && kn === primaryStripped);
  });
  if (koreanArtistMatch?.photo) {
    return koreanArtistMatch.photo;
  }

  return defaultLogo;
};

export const MORGAN_WALLEN_TOUR_POSTER = "https://music-row-website-assets.s3.amazonaws.com/wp-content/uploads/2024/05/MorganWallen_2024_UK_EU_PreSale_1080x1080_TourPoster01f-1030x1030.jpg";
export const DEMI_LOVATO_TOUR_POSTER = "https://upload.wikimedia.org/wikipedia/en/e/e3/Demi_Lovato_-_It%27s_Not_That_Deep_Tour_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=parser&utm_content=thumbnail_unscaled";

export interface CountryOption {
  name: string;
  code: string;
  flag: string;
  adjective: string;
}

export const COUNTRIES_OPTIONS: CountryOption[] = [
  { name: 'United States', code: 'US', flag: '🇺🇸', adjective: 'American' },
  { name: 'United Kingdom', code: 'UK', flag: '🇬🇧', adjective: 'British' },
  { name: 'Canada', code: 'CA', flag: '🇨🇦', adjective: 'Canadian' },
  { name: 'Australia', code: 'AU', flag: '🇦🇺', adjective: 'Australian' },
  { name: 'South Korea', code: 'KR', flag: '🇰🇷', adjective: 'South Korean' },
  { name: 'Japan', code: 'JP', flag: '🇯🇵', adjective: 'Japanese' },
  { name: 'Germany', code: 'DE', flag: '🇩🇪', adjective: 'German' },
  { name: 'France', code: 'FR', flag: '🇫🇷', adjective: 'French' },
  { name: 'Brazil', code: 'BR', flag: '🇧🇷', adjective: 'Brazilian' },
  { name: 'Philippines', code: 'PH', flag: '🇵🇭', adjective: 'Filipino' },
  { name: 'Mexico', code: 'MX', flag: '🇲🇽', adjective: 'Mexican' },
  { name: 'Spain', code: 'ES', flag: '🇪🇸', adjective: 'Spanish' },
  { name: 'Italy', code: 'IT', flag: '🇮🇹', adjective: 'Italian' },
  { name: 'Sweden', code: 'SE', flag: '🇸🇪', adjective: 'Swedish' },
  { name: 'Nigeria', code: 'NG', flag: '🇳🇬', adjective: 'Nigerian' },
  { name: 'Jamaica', code: 'JM', flag: '🇯🇲', adjective: 'Jamaican' }
];

export const normalizeCountryName = (name?: string): string => {
  if (!name) return '';
  const n = name.trim().toLowerCase();
  if (n === 'usa' || n === 'us' || n === 'united states' || n === 'america') return 'USA';
  if (n === 'uk' || n === 'gb' || n === 'gbr' || n === 'united kingdom' || n === 'great britain' || n === 'britain' || n === 'england' || n === 'scotland' || n === 'wales') return 'UK';
  if (n === 'ca' || n === 'can' || n === 'canada') return 'Canada';
  if (n === 'au' || n === 'aus' || n === 'australia') return 'Australia';
  if (n === 'kr' || n === 'kor' || n === 'south korea' || n === 'korea') return 'South Korea';
  if (n === 'jp' || n === 'jpn' || n === 'japan') return 'Japan';
  if (n === 'de' || n === 'deu' || n === 'germany') return 'Germany';
  if (n === 'fr' || n === 'fra' || n === 'france') return 'France';
  if (n === 'br' || n === 'bra' || n === 'brazil') return 'Brazil';
  if (n === 'ph' || n === 'phl' || n === 'philippines') return 'Philippines';
  if (n === 'mx' || n === 'mex' || n === 'mexico') return 'Mexico';
  if (n === 'es' || n === 'esp' || n === 'spain') return 'Spain';
  if (n === 'it' || n === 'ita' || n === 'italy') return 'Italy';
  if (n === 'se' || n === 'swe' || n === 'sweden') return 'Sweden';
  if (n === 'ng' || n === 'nga' || n === 'nigeria') return 'Nigeria';
  if (n === 'jm' || n === 'jam' || n === 'jamaica') return 'Jamaica';
  return name;
};

export const getAdjustedPlayerFactor = (
  song: { id?: string; genre: Genre | string; localizationCampaigns?: { region: string; type: string }[] },
  region: string,
  baseFactor: number,
  artistInfo?: {
    originCountry?: string;
    country?: string;
    activeBoosts?: ActiveBoost[];
    countryPopularity?: Record<string, any>;
  }
): number => {
  const normRegion = normalizeCountryName(region);

  // REAL-LIFE SPOTIFY RULE:
  // Global Spotify chart reflects the song's exact, verified worldwide stream count.
  // Global streams are 100% of the song's streams — NEVER multiply or inflate global streams!
  if (normRegion === 'Global') {
    return 1.0;
  }

  let factor = baseFactor;

  // 1. Regional Genre Affinity
  if (normRegion === 'USA') {
    if (song.genre === 'Rap' || song.genre === 'R&B' || song.genre === Genre.RAP || song.genre === Genre.RB) factor *= 1.25;
    else if (song.genre === 'Country' || song.genre === Genre.COUNTRY) factor *= 1.85; // Country dominates the USA!
  } else if (normRegion === 'Canada') {
    if (song.genre === 'Country' || song.genre === Genre.COUNTRY) factor *= 1.40;
  } else if (normRegion === 'UK') {
    if (song.genre === 'Alternative' || song.genre === 'Indie' || song.genre === 'Rock' || song.genre === Genre.ALTERNATIVE || song.genre === Genre.INDIE || song.genre === Genre.ROCK) factor *= 1.25;
    else if (song.genre === 'Country' || song.genre === Genre.COUNTRY) factor *= 0.35;
  } else if (normRegion === 'Brazil') {
    if (song.genre === 'Latin' || song.genre === 'Pop' || song.genre === Genre.LATIN || song.genre === Genre.POP) factor *= 1.25;
    else if (song.genre === 'Country' || song.genre === Genre.COUNTRY) factor *= 0.25;
  } else if (normRegion === 'Japan') {
    if (song.genre === 'Electronic' || song.genre === 'K-Pop' || song.genre === 'Pop' || song.genre === Genre.ELECTRONIC || song.genre === Genre.KPOP || song.genre === Genre.POP) factor *= 1.25;
    else if (song.genre === 'Country' || song.genre === Genre.COUNTRY) factor *= 0.20;
  } else if (normRegion === 'South Korea') {
    if (song.genre === 'K-Pop' || song.genre === 'Pop' || song.genre === 'R&B' || song.genre === 'Electronic' || song.genre === Genre.KPOP || song.genre === Genre.POP || song.genre === Genre.RB || song.genre === Genre.ELECTRONIC) factor *= 1.25;
    else if (song.genre === 'Country' || song.genre === Genre.COUNTRY) factor *= 0.15;
  } else {
    if (song.genre === 'Country' || song.genre === Genre.COUNTRY) factor *= 0.30;
  }

  // 2. Localization Campaigns (strictly scoped to that region)
  if (song.localizationCampaigns) {
    const campaigns = song.localizationCampaigns.filter(c => normalizeCountryName(c.region) === normRegion);
    campaigns.forEach(c => {
      if (c.type === 'translation') factor *= 1.15; // +15%
      else if (c.type === 'pr_agency') factor *= 1.25; // +25%
      else if (c.type === 'social_campaign') factor *= 1.20; // +20%
    });
  }

  // 3. Country of Origin & Domestic Advantage
  if (artistInfo?.originCountry || artistInfo?.country) {
    const homeCountry = normalizeCountryName(artistInfo.originCountry || artistInfo.country);
    if (normRegion && homeCountry && homeCountry !== 'Global') {
      if (normRegion === homeCountry) {
        // Natural domestic advantage in home country (e.g. +25% higher share in home territory)
        factor *= 1.25;
      } else {
        // Harder to gain traction in foreign territories without promotion
        const matchedCode = COUNTRIES_OPTIONS.find(c => normalizeCountryName(c.name) === normRegion)?.code;
        const foreignData =
          artistInfo.countryPopularity?.[normRegion] ||
          artistInfo.countryPopularity?.[region] ||
          (matchedCode ? artistInfo.countryPopularity?.[matchedCode] : undefined);
        const foreignPop = foreignData?.popularity ?? 25;
        const difficultyScale = 0.70 + (foreignPop / 100) * 0.45; // 0.70x up to 1.15x
        factor *= difficultyScale;
      }
    }
  }

  // 4. Country-Specific Promotions / Active Boosts (ONLY if specifically targeting this country)
  if (artistInfo?.activeBoosts && normRegion) {
    const appliedBoostKeys = new Set<string>();
    artistInfo.activeBoosts.forEach(boost => {
      const isSongMatch = boost.songId && song.id && boost.songId === song.id;
      const isAlbumMatch = boost.albumTitle && (song as any).projectTitle && (song as any).projectTitle.toLowerCase() === boost.albumTitle.toLowerCase();
      const isGeneralMatch = !boost.songId && !boost.albumTitle;

      if (isSongMatch || isAlbumMatch || isGeneralMatch) {
        const target = normalizeCountryName(boost.targetCountry || boost.country);
        if (target && target === normRegion) {
          const dedupeKey = boost.source ? `${boost.source}-${target}` : (boost.songId || boost.id);
          if (!appliedBoostKeys.has(dedupeKey)) {
            appliedBoostKeys.add(dedupeKey);
            factor *= boost.multiplier;
          }
        }
      }
    });
  }

  // Cap regional country share realistically at 50% max of global streams (or up to 75% for Country in the USA)
  const maxCap = (normRegion === 'USA' && (song.genre === 'Country' || song.genre === Genre.COUNTRY)) ? 0.75 : 0.50;
  return Math.min(maxCap, Math.max(0.01, factor));
};

export const CIRCLE_CHART_LOGO = "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200";

export const REAL_KOREAN_ARTISTS: RealArtist[] = [
  {
    name: "aespa",
    photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300",
    songs: ["Supernova", "Armageddon", "Drama", "Spicy", "Next Level", "Savage"],
    albums: ["Armageddon", "Drama", "MY WORLD", "Girls", "Savage"]
  },
  {
    name: "NewJeans",
    photo: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300",
    songs: ["Ditto", "Hype Boy", "Super Shy", "How Sweet", "OMG", "Attention", "ETA"],
    albums: ["Get Up", "OMG", "New Jeans", "How Sweet"]
  },
  {
    name: "IVE",
    photo: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300",
    songs: ["I AM", "Love Dive", "HEYA", "Baddie", "After LIKE", "ELEVEN", "Kitsch"],
    albums: ["I've IVE", "IVE SWITCH", "I'VE MINE", "LOVE DIVE"]
  },
  {
    name: "LE SSERAFIM",
    photo: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=300",
    songs: ["Perfect Night", "EASY", "Smart", "ANTIFRAGILE", "CRAZY", "UNFORGIVEN"],
    albums: ["EASY", "UNFORGIVEN", "ANTIFRAGILE", "CRAZY"]
  },
  {
    name: "BTS",
    photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300",
    songs: ["Dynamite", "Butter", "Spring Day", "Boy With Luv", "Life Goes On", "Fake Love"],
    albums: ["Proof", "BE", "Map of the Soul: 7", "Love Yourself: Tear"]
  },
  {
    name: "Jung Kook",
    photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300",
    songs: ["Seven (feat. Latto)", "Standing Next to You", "3D (feat. Jack Harlow)"],
    albums: ["GOLDEN"]
  },
  {
    name: "SEVENTEEN",
    photo: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=300",
    songs: ["Super", "God of Music", "MAESTRO", "HOT", "VERY NICE", "Left & Right"],
    albums: ["17 IS RIGHT HERE", "SEVENTEENTH HEAVEN", "FML", "Face the Sun"]
  },
  {
    name: "Stray Kids",
    photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300",
    songs: ["Chk Chk Boom", "LALALALA", "S-Class", "MANIAC", "God's Menu", "Thunderous"],
    albums: ["ATE", "ROCK-STAR", "5-STAR", "MAXIDENT", "NOEASY"]
  },
  {
    name: "BLACKPINK",
    photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300",
    songs: ["Shut Down", "Pink Venom", "How You Like That", "Kill This Love", "DDU-DU DDU-DU"],
    albums: ["BORN PINK", "THE ALBUM"]
  },
  {
    name: "Jennie",
    photo: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300",
    songs: ["SPOT! (with ZICO)", "Mantra", "You & Me", "SOLO"],
    albums: ["Special Single", "SOLO"]
  },
  {
    name: "IU",
    photo: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300",
    songs: ["Love wins all", "Celebrity", "eight (feat. SUGA)", "Blueming", "Through the Night"],
    albums: ["The Winning", "LILAC", "Palette", "Love poem"]
  },
  {
    name: "DAY6",
    photo: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300",
    songs: ["Welcome to the Show", "Time of Our Life", "HAPPY", "Melt Down", "Congratulations"],
    albums: ["Band Aid", "Fourever", "The Book of Us: Gravity"]
  },
  {
    name: "QWER",
    photo: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=300",
    songs: ["T.B.H", "Discord", "My Name is Malguem"],
    albums: ["Algorithm's Blossom", "MANITO", "Harmony from Discord"]
  },
  {
    name: "RIIZE",
    photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300",
    songs: ["Love 119", "Boom Boom Bass", "Get A Guitar", "Talk Saxy"],
    albums: ["RIIZING", "Get A Guitar"]
  },
  {
    name: "TWS",
    photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300",
    songs: ["plot twist", "If I'm S, Can You Be My N?", "hey! hey!"],
    albums: ["SUMMER BEAT!", "Sparkling Blue"]
  },
  {
    name: "ILLIT",
    photo: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300",
    songs: ["Magnetic", "Cherish (My Love)", "Lucky Girl Syndrome"],
    albums: ["I'LL LIKE YOU", "SUPER REAL ME"]
  },
  {
    name: "BABYMONSTER",
    photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300",
    songs: ["SHEESH", "DRIP", "BATTER UP", "FOREVER"],
    albums: ["DRIP", "BABYMONS7ER"]
  },
  {
    name: "Taeyeon",
    photo: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300",
    songs: ["To. X", "INVU", "Four Seasons", "Weekend"],
    albums: ["Letter To Myself", "To. X", "INVU", "Purpose"]
  },
  {
    name: "Lim Young Woong",
    photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300",
    songs: ["Warmth", "Home", "London Boy", "Grain of Sand"],
    albums: ["IM HERO", "Warmth / Home", "Polaroid"]
  },
  {
    name: "ENHYPEN",
    photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300",
    songs: ["Bite Me", "Sweet Venom", "XO (Only If You Say Yes)", "FEVER"],
    albums: ["ROMANCE : UNTOLD", "ORANGE BLOOD", "DARK BLOOD"]
  },
  {
    name: "TXT",
    photo: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=300",
    songs: ["Deja Vu", "Over The Moon", "Sugar Rush Ride", "Chasing That Feeling"],
    albums: ["The Star Chapter: SANCTUARY", "minisode 3: TOMORROW", "The Name Chapter: FREEFALL"]
  },
  {
    name: "ATEEZ",
    photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300",
    songs: ["WORK", "Ice On My Teeth", "BOUNCY (K-HOT CHILLI PEPPERS)", "Guerrilla"],
    albums: ["GOLDEN HOUR : Part.2", "GOLDEN HOUR : Part.1", "THE WORLD EP.FIN : WILL"]
  },
  {
    name: "ZEROBASEONE",
    photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300",
    songs: ["Feel the POP", "GOOD SO BAD", "In Bloom", "CRUSH"],
    albums: ["CINEMA PARADISE", "You had me at HELLO", "MELTING POINT"]
  },
  {
    name: "(G)I-DLE",
    photo: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300",
    songs: ["Fate", "Klaxon", "Queencard", "TOMBOY", "Super Lady"],
    albums: ["I SWAY", "2", "I feel", "I NEVER DIE"]
  },
  {
    name: "KISS OF LIFE",
    photo: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=300",
    songs: ["Sticky", "Get Loud", "Midas Touch", "Bad News"],
    albums: ["Lose Yourself", "Sticky", "Midas Touch"]
  },
  {
    name: "BIBI",
    photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300",
    songs: ["Bam Yang Gang", "DERRE", "The Weekend"],
    albums: ["Lowlife Princess: Noir", "Bam Yang Gang"]
  },
  {
    name: "Lee Young Ji",
    photo: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300",
    songs: ["Small girl (feat. Doh Kyung Soo)", "NOT SORRY"],
    albums: ["16FANTASY"]
  }
];

export const KOREAN_TOP_ARTISTS = [
  { name: 'BLACKPINK', song: 'Shut Down', album: 'BORN PINK', digitalScore: 28500000, albumSales: 2150000 },
  { name: 'NewJeans', song: 'Ditto', album: 'OMG', digitalScore: 26000000, albumSales: 1550000 },
  { name: 'aespa', song: 'Supernova', album: 'Armageddon', digitalScore: 27500000, albumSales: 1650000 },
  { name: 'IVE', song: 'I AM', album: 'I\'ve IVE', digitalScore: 25000000, albumSales: 1400000 },
  { name: 'BTS', song: 'Dynamite', album: 'Proof', digitalScore: 29000000, albumSales: 3400000 },
  { name: 'SEVENTEEN', song: 'Super', album: 'FML', digitalScore: 23000000, albumSales: 4500000 },
  { name: 'Stray Kids', song: 'God\'s Menu', album: '5-STAR', digitalScore: 21000000, albumSales: 4200000 },
  { name: 'LE SSERAFIM', song: 'Perfect Night', album: 'EASY', digitalScore: 22000000, albumSales: 1100000 },
  { name: 'IU', song: 'Love wins all', album: 'The Winning', digitalScore: 27000000, albumSales: 550000 },
  { name: 'TWS', song: 'Plot Twist', album: 'Sparkling Blue', digitalScore: 20000000, albumSales: 600000 },
  { name: 'ILLIT', song: 'Magnetic', album: 'SUPER REAL ME', digitalScore: 24000000, albumSales: 750000 },
  { name: 'BABYMONSTER', song: 'SHEESH', album: 'BABYMONS7ER', digitalScore: 19500000, albumSales: 800000 },
  { name: 'ZEROBASEONE', song: 'Feel the POP', album: 'CINEMA PARADISE', digitalScore: 19000000, albumSales: 1300000 },
  { name: '(G)I-DLE', song: 'Queencard', album: 'I feel', digitalScore: 25500000, albumSales: 1200000 },
  { name: 'KISS OF LIFE', song: 'Sticky', album: 'Lose Yourself', digitalScore: 18500000, albumSales: 450000 },
  { name: 'BIBI', song: 'Bam Yang Gang', album: 'Lowlife Princess: Noir', digitalScore: 26500000, albumSales: 200000 },
  { name: 'TWICE', song: 'ONE SPARK', album: 'With YOU-th', digitalScore: 21500000, albumSales: 1100000 },
  { name: 'ENHYPEN', song: 'Bite Me', album: 'DARK BLOOD', digitalScore: 19800000, albumSales: 2100000 },
  { name: 'TOMORROW X TOGETHER', song: 'Deja Vu', album: 'minisode 3: TOMORROW', digitalScore: 20500000, albumSales: 1900000 },
  { name: 'NCT DREAM', song: 'Smoothie', album: 'DREAM()SCAPE', digitalScore: 19200000, albumSales: 2400000 },
  { name: 'RIIZE', song: 'Boom Boom Bass', album: 'RIIZING', digitalScore: 22800000, albumSales: 1250000 },
  { name: 'BOYNEXTDOOR', song: 'Earth, Wind & Fire', album: 'HOW?', digitalScore: 18200000, albumSales: 700000 },
  { name: 'NMIXX', song: 'DASH', album: 'Fe3O4: BREAK', digitalScore: 19600000, albumSales: 900000 },
  { name: 'Taeyeon', song: 'To. X', album: 'To. X', digitalScore: 27200000, albumSales: 220000 },
  { name: 'DAY6', song: 'Welcome to the Show', album: 'Fourever', digitalScore: 26800000, albumSales: 350000 }
];

