// African Diaspora Channels (ADC) - Master Shows, Podcasts, Live Channels & Episodes Data
// Centralized Data File: All shows, events, channels, and their episodes are managed and edited here

// 1. Hero Showcase Banners
export const heroShows = [
  {
    id: 'adc-hero-morning-brew',
    youtubeId: 'j0OGhoFSjZ8',
    youtubeUrl: 'https://www.youtube.com/watch?v=j0OGhoFSjZ8',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    title: 'The Morning Brew with Coco and Mimi',
    category: 'The Morning Brew with Coco and Mimi',
    contentType: 'tv',
    image: '/images/hero/morning-brew-1920x864.png',
    backdrop: '/images/hero/morning-brew-1920x864.png',
    poster: '/images/hero/morning-brew-1920x864.png',
    year: 2026,
    duration: '1h 05m',
    rating: '13+',
    matchScore: 98,
    genres: ['Morning Talk Show', 'Current Affairs', 'Entertainment'],
    description: 'Start your morning with Coco and Mimi on African Diaspora Channels! Breaking down trending headlines, viral diaspora moments, entertainment news, and empowering conversations connecting Africa to the global diaspora.',
    audioLangs: ['English [Original]'],
    subtitles: ['English [CC]'],
    director: 'ADC Broadcast Studio',
    starring: ['Coco', 'Mimi'],
    isOriginal: true,
  },
  {
    id: 'adc-hero-lifestyle-coco',
    youtubeId: '-iySEJPQLrs',
    youtubeUrl: 'https://www.youtube.com/watch?v=-iySEJPQLrs',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    title: 'Lifestyle with Coco',
    category: 'Lifestyle with Coco',
    contentType: 'tv',
    image: '/images/hero/lifestyle-hero.png',
    backdrop: '/images/hero/lifestyle-hero.png',
    poster: '/images/hero/lifestyle-hero.png',
    year: 2026,
    duration: '42m',
    rating: '13+',
    matchScore: 97,
    genres: ['Lifestyle', 'Fashion', 'Arts', 'Pan-African Culture'],
    description: 'Join Coco on a celebration of African diaspora elegance, contemporary fashion design, culinary traditions, and inspiring creative entrepreneurs reshaping international culture.',
    audioLangs: ['English [Original]'],
    subtitles: ['English [CC]'],
    director: 'ADC Productions',
    starring: ['Esther CocoBassey'],
    isOriginal: true,
  },
  {
    id: 'adc-hero-gov-and-you',
    youtubeId: '5EQSyTn7c54',
    youtubeUrl: 'https://www.youtube.com/watch?v=5EQSyTn7c54',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    title: 'The Government and You',
    category: 'The Government and You',
    contentType: 'tv',
    image: '/images/hero/gov-hero.png',
    backdrop: '/images/hero/gov-hero.png',
    poster: '/images/hero/gov-hero.png',
    year: 2026,
    duration: '48m',
    rating: '13+',
    matchScore: 97,
    genres: ['Public Affairs', 'Civic Dialogue', 'Leadership', 'Policy'],
    description: 'A transparent civic forum bridging public governance with African diaspora citizens worldwide. Exploring public policy, civic engagement, diaspora rights, and leadership.',
    audioLangs: ['English [Original]'],
    subtitles: ['English [CC]'],
    director: 'ADC Policy Network',
    starring: ['ADC Policy Panel'],
    isOriginal: true,
  },
  {
    id: 'the-real',
    youtubeId: 'cAl4OqTAa8k',
    youtubeUrl: 'https://www.youtube.com/watch?v=cAl4OqTAa8k',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
    title: 'The Real',
    category: 'Podcast',
    contentType: 'tv',
    image: '/images/hero/the-real-hero.png',
    backdrop: '/images/hero/the-real-hero.png',
    poster: '/images/hero/the-real-hero.png',
    year: 2026,
    duration: '1h 12m',
    rating: '13+',
    matchScore: 99,
    genres: ['Talk Show', 'Diaspora Affairs', 'Culture'],
    description: 'Join the Ladies as the X-ray the real destination Cross.',
    audioLangs: ['English [Original]', 'Pidgin'],
    subtitles: ['English [CC]'],
    director: 'ADC Media',
    starring: ['The Real Team'],
    isOriginal: true,
  },
];

// 2. Live Television Channels streaming on the "On Now" slider
export const onNowShows = [
  
  {
    id: 'on-now-cctv',
    streamUrl: '',
    channelId: 'cctv',
    youtubeId: 'jS53mdolW9Y',
    youtubeUrl: 'https://www.youtube.com/watch?v=jS53mdolW9Y',
    title: 'Carnival Calabar TV',
    channelName: 'Carnival Calabar TV',
    category: 'Live TV',
    contentType: 'tv',
    isChannel: true,
    isLive: true,
    duration: 'LIVE NOW',
    image: '/images/channels/cctv-logo.png',
    backdrop: '/images/channels/cctv-logo.png',
    logoImg: '/images/channels/cctv-logo.png',
    year: 2026,
    rating: 'PG',
    matchScore: 99,
    genres: ['Live TV', 'News', 'Tourism', 'Calabar Carnival'],
    description: 'Broadcast Channel of Calabar Carnival, tourism showcases, cultural celebrations, and Calabar Carnival highlights.',
    officialUrl: 'https://crossriverstate.gov.ng/',
  },
  {
    id: 'on-now-leased-channel',
    streamUrl: '',
    channelId: 'leased-channel',
    youtubeId: 'BAhn-P035_M',
    youtubeUrl: 'https://www.youtube.com/watch?v=BAhn-P035_M',
    title: 'Leased Channel',
    channelName: 'Leased Channel',
    category: 'Live TV',
    contentType: 'tv',
    isChannel: true,
    isLive: true,
    duration: 'LIVE NOW',
    image: '/images/channels/leac-logo.png',
    backdrop: '/images/channels/leac-logo.png',
    logoImg: '/images/channels/leac-logo.png',
    year: 2026,
    rating: 'PG',
    matchScore: 99,
    genres: ['Live TV', 'Community', 'Diaspora'],
    description: 'Dedicated independent and public leased programming serving community voices, diaspora creative talents, civic forums, and cultural organizations.',
    officialUrl: 'https://africandiasporachannels.com/',
  },
  {
    id: 'on-now-crbc',
    streamUrl: 'https://media.dnwayne.org:9443/afdc/_definst_/crbc.stream/playlist.m3u8',
    channelId: 'crbc',
    youtubeId: 'BAhn-P035_M',
    youtubeUrl: 'https://www.youtube.com/watch?v=BAhn-P035_M',
    title: 'CRBC TV Calabar',
    channelName: 'Cross River Broadcasting Corporation',
    category: 'Live TV',
    contentType: 'tv',
    isChannel: true,
    isLive: true,
    duration: 'LIVE NOW',
    image: '/images/channels/crbc-logo.png',
    backdrop: '/images/channels/crbc-logo.png',
    logoImg: '/images/channels/crbc-logo.png',
    year: 2026,
    rating: 'PG',
    matchScore: 99,
    genres: ['Live TV', 'News', 'Tourism', 'Calabar Carnival'],
    description: 'Live broadcast from Cross River Broadcasting Corporation (CRBC) in Calabar: state affairs, tourism showcases, cultural celebrations, and Calabar Carnival highlights.',
    officialUrl: 'https://crossriverstate.gov.ng/',
  },
  {
    id: 'on-now-channels-tv',
    youtubeId: 'W8nThq62Vb4',
    youtubeUrl: 'https://www.youtube.com/watch?v=W8nThq62Vb4',
    liveUrl: 'https://www.youtube.com/live/W8nThq62Vb4',
    title: 'Channels Television',
    channelName: 'Channels TV',
    category: 'Live TV',
    contentType: 'tv',
    isChannel: true,
    isLive: true,
    duration: 'LIVE NOW',
    image: '/images/channels/channelstv.png',
    backdrop: '/images/channels/channelstv.png',
    logoImg: '/images/channels/channelstv.png',
    year: 2026,
    rating: '13+',
    matchScore: 99,
    genres: ['Live TV', '24/7 News', 'Politics', 'Business'],
    description: 'Nigeria’s multi-award winning 24-hour news station broadcasting live national politics, security updates, business analysis, and global affairs.',
    officialUrl: 'https://www.channelstv.com/',
  },
  {
    id: 'on-now-arise-news',
    youtubeId: 'Fy_03Aorpq8',
    youtubeUrl: 'https://www.youtube.com/watch?v=Fy_03Aorpq8',
    liveUrl: 'https://www.youtube.com/live/Fy_03Aorpq8',
    title: 'ARISE News TV',
    channelName: 'ARISE News',
    category: 'Live TV',
    contentType: 'tv',
    isChannel: true,
    isLive: true,
    duration: 'LIVE NOW',
    image: '/images/channels/arisenews.png',
    backdrop: '/images/channels/arisenews.png',
    logoImg: '/images/channels/arisenews.png',
    year: 2026,
    rating: '13+',
    matchScore: 98,
    genres: ['Live TV', 'Global News', 'The Morning Show', 'Economy'],
    description: 'Global news channel broadcasting live from London, Lagos, Abuja, and Washington DC bureaus with hard-hitting debate and analysis.',
    officialUrl: 'https://www.arise.tv/',
  },
  {
    id: 'on-now-tvc-news',
    youtubeId: '5qZKM7m1Moc',
    youtubeUrl: 'https://www.youtube.com/watch?v=5qZKM7m1Moc',
    liveUrl: 'https://www.youtube.com/live/5qZKM7m1Moc',
    title: 'TVC News Nigeria',
    channelName: 'TVC News',
    category: 'Live TV',
    contentType: 'tv',
    isChannel: true,
    isLive: true,
    duration: 'LIVE NOW',
    image: '/images/channels/tvcnews.png',
    backdrop: '/images/channels/tvcnews.png',
    logoImg: '/images/channels/tvcnews.png',
    year: 2026,
    rating: '13+',
    matchScore: 97,
    genres: ['Live TV', 'Journalists Hangout', 'Breaking News', 'Society'],
    description: 'Live broadcast from TVC News in Lagos, featuring Journalists\' Hangout, investigative reporting, and nationwide coverage.',
    officialUrl: 'https://tvcnews.tv/',
  },
  {
    id: 'on-now-silverbird',
    youtubeId: '-0-bhs92_ZU',
    youtubeUrl: 'https://www.youtube.com/watch?v=-0-bhs92_ZU',
    liveUrl: 'https://www.youtube.com/live/-0-bhs92_ZU',
    title: 'Silverbird Television (STV)',
    channelName: 'Silverbird TV',
    category: 'Live TV',
    contentType: 'tv',
    isChannel: true,
    isLive: true,
    duration: 'LIVE NOW',
    image: '/images/channels/silverbird.png',
    backdrop: '/images/channels/silverbird.png',
    logoImg: '/images/channels/silverbird.png',
    year: 2026,
    rating: '13+',
    matchScore: 96,
    genres: ['Live TV', 'Entertainment', 'Showbiz', 'Urban Culture'],
    description: 'Premier entertainment and lifestyle station broadcasting Today on STV, Nollywood reviews, concert archives, and metropolitan news.',
    officialUrl: 'https://silverbirdtv.com/',
  }, 
  {
    id: 'on-now-wazobia',
    youtubeId: 'zLrMQyxUO4U',
    youtubeUrl: 'https://www.youtube.com/watch?v=zLrMQyxUO4U',
    title: 'Wazobia Max TV',
    channelName: 'Wazobia Max TV',
    category: 'Live TV',
    contentType: 'tv',
    isChannel: true,
    isLive: true,
    duration: 'LIVE NOW',
    image: '/images/channels/wazobia.svg',
    backdrop: '/images/channels/wazobia.svg',
    logoImg: '/images/channels/wazobia.svg',
    year: 2026,
    rating: '13+',
    matchScore: 96,
    genres: ['Live TV', 'Pidgin News', 'Comedy', 'Fan Banter'],
    description: 'Nigeria’s favourite Pidgin English channel delivering As E Dey Hot, stand-up comedy specials, and passionate football debates.',
    officialUrl: 'https://wazobiamax.ng/',
  },
  {
    id: 'on-now-news-central',
    youtubeId: 'uNUPuUTvyH8',
    youtubeUrl: 'https://www.youtube.com/watch?v=uNUPuUTvyH8',
    liveUrl: 'https://www.youtube.com/live/uNUPuUTvyH8',
    title: 'News Central TV',
    channelName: 'News Central',
    category: 'Live TV',
    contentType: 'tv',
    isChannel: true,
    isLive: true,
    duration: 'LIVE NOW',
    image: '/images/channels/news-central.png',
    backdrop: '/images/channels/news-central.png',
    logoImg: '/images/channels/news-central.png',
    year: 2026,
    rating: '13+',
    matchScore: 98,
    genres: ['Live TV', 'Pan-African News', 'Politics 360', 'Business'],
    description: `Africa’s first truly Pan-African 24-hour news and current affairs channel, telling the African story from an African perspective with live breaking coverage, investigative reports, and in-depth business analyses.`,
    officialUrl: 'https://newscentral.ng/',
  },
  {
    id: 'on-now-trust-tv',
    youtubeId: 'ilwAJyuS1vE',
    youtubeUrl: 'https://www.youtube.com/watch?v=ilwAJyuS1vE',
    liveUrl: 'https://www.youtube.com/live/ilwAJyuS1vE',
    title: 'Trust Television (Trust TV)',
    channelName: 'Trust TV',
    category: 'Live TV',
    contentType: 'tv',
    isChannel: true,
    isLive: true,
    duration: 'LIVE NOW',
    image: '/images/channels/trust-tv.png',
    backdrop: '/images/channels/trust-tv.png',
    logoImg: '/images/channels/trust-tv.png',
    year: 2026,
    rating: '13+',
    matchScore: 97,
    genres: ['Live TV', 'Daily Politics', 'Investigative News', 'Documentaries'],
    description: 'Authoritative 24-hour television channel from Media Trust Group, broadcasting live national politics, security analyses, investigative documentaries, and regional affairs from Abuja and across Nigeria.',
    officialUrl: 'https://trusttv.com/',
  },
];

// 3. TV Shows Row
export const tvShows = [
  {
    id: 'tv-show-1',
    youtubeId: 'j0OGhoFSjZ8',
    youtubeUrl: 'https://www.youtube.com/watch?v=j0OGhoFSjZ8',
    title: 'The Morning Brew with Coco and Mimi',
    category: 'TV Shows',
    contentType: 'tv',
    image: '/images/hero/morning-brew-thumb.png',
    backdrop: '/images/hero/morning-brew-thumb.png',
    year: 2026,
    duration: '45m',
    rating: '13+',
    matchScore: 98,
    genres: ['Daily Talk', 'Culture', 'News Scoop'],
    description: "ADC's flagship morning talk show delivering daily buzz, community headlines, and diaspora cultural highlights.",
    audioLangs: ['English [Original]'],
    subtitles: ['English [CC]'],
    starring: ['Coco', 'Mimi'],
    isOriginal: true,
  },
  {
    id: 'tv-show-2',
    youtubeId: '-iySEJPQLrs',
    youtubeUrl: 'https://www.youtube.com/watch?v=-iySEJPQLrs',
    title: 'Lifestyle with Coco',
    category: 'TV Shows',
    contentType: 'tv',
    image: '/images/hero/lifestyle-thumb.png',
    backdrop: '/images/hero/lifestyle-thumb.png',
    year: 2026,
    duration: '42m',
    rating: '13+',
    matchScore: 96,
    genres: ['Lifestyle', 'Fashion', 'Food & Travel'],
    description: 'Host Esther CocoBassey takes viewers across the diaspora for style, culinary wonders, and contemporary interior design.',
    audioLangs: ['English [Original]'],
    subtitles: ['English [CC]'],
    starring: ['Esther CocoBassey'],
    isOriginal: true,
  },
];

// 4. Podcasts and Talk Shows Row
export const podcasts = [
  {
    id: 'podcast-1',
    youtubeId: '5EQSyTn7c54',
    youtubeUrl: 'https://www.youtube.com/watch?v=5EQSyTn7c54',
    title: 'The Government and You',
    category: 'Podcasts & Talk Shows',
    contentType: 'tv',
    image: '/images/hero/the-government-and-you.png',
    backdrop: '/images/hero/the-government-and-you.png',
    year: 2026,
    duration: '50m',
    rating: '13+',
    matchScore: 97,
    genres: ['Public Affairs', 'Civic Dialogue', 'Leadership'],
    description: 'A transparent civic forum bridging public governance with African diaspora citizens worldwide.',
    audioLangs: ['English [Original]'],
    subtitles: ['English [CC]'],
    starring: ['ADC Policy Panel'],
    isOriginal: true,
  },
  {
    id: 'podcast-2',
    youtubeId: 'pT6Pnwo-PyM',
    youtubeUrl: 'https://www.youtube.com/watch?v=pT6Pnwo-PyM',
    title: 'The Real',
    category: 'Podcasts & Talk Shows',
    contentType: 'tv',
    image: '/images/hero/the-real-thumb.png',
    backdrop: '/images/hero/the-real-thumb.png',
    year: 2026,
    duration: '38m',
    rating: '13+',
    matchScore: 97,
    genres: ['Talk Show', 'Culture & Society'],
    description: 'Real talk, grassroots perspectives, and authentic pan-African storytelling.',
    audioLangs: ['English [Original]', 'Pidgin'],
    subtitles: ['English [CC]'],
    starring: ['The Real Team'],
    isOriginal: true,
  },
  {
    id: 'podcast-3',
    youtubeId: 'zrXWcfgq4t4',
    youtubeUrl: 'https://www.youtube.com/watch?v=zrXWcfgq4t4',
    title: 'Destination Cross River: Policy and Investment Opportunities',
    category: 'Podcasts & Talk Shows',
    contentType: 'tv',
    image: '/images/pio.jpg',
    backdrop: '/images/pio.jpg',
    year: 2026,
    duration: '48m',
    rating: '13+',
    matchScore: 97,
    genres: ['Documentary', 'Investment & Policy'],
    description: "Join in as we streamline the possibilities of investing in the people's paradise.",
    audioLangs: ['English [Original]', 'Pidgin'],
    subtitles: ['English [CC]'],
    starring: ['Fidelis Ubana'],
    isOriginal: true,
  },
];

// 5. Upcoming Events Row
export const upcomingEventsShows = [
  {
    id: 'calabar-carnival-parade',
    youtubeId: 'BAhn-P035_M',
    youtubeUrl: 'https://www.youtube.com/watch?v=BAhn-P035_M',
    title: 'Calabar Carnival 1st Dry Run',
    category: 'Upcoming Events',
    contentType: 'tv',
    image: '/images/1st-dryrun.png',
    backdrop: '/images/1st-dryrun.png',
    year: 2026,
    duration: 'OCT 18, 2026',
    rating: 'PG',
    matchScore: 99,
    genres: ['Calabar Carnival', 'Live Festival', 'Street Pageantry', 'Culture'],
    description: "Africa's biggest street party! 50,000 costumed masqueraders, international bands, stilt walkers, and vibrant music floats parade through Calabar with live global broadcast on ADC.",
    audioLangs: ['English [Original]'],
    subtitles: ['English [CC]'],
    starring: ['Seagull Band', 'Bayside Band', 'Masta Blasta', 'Passion 4 Band'],
    isOriginal: true,
  },
];

export const upcomingCrackUpComedyShows = upcomingEventsShows;

// 6. Crack Up Comedy Africa Videos — All 23 videos from https://www.youtube.com/@CrackupComedyAfrica (titled by YouTube titling, not by episode)
export const CRACK_UP_COMEDY_EPISODES = [
    {
      id: 'comedy-bjr2g7kzx4y',
      episodeNumber: 23,
      title: 'Master Seb Performing live on crack up comedy show',
      duration: '32m',
      description: 'Master Seb performing live on the Crack Up Comedy Show with hilarious stand-up comedy and audience banter.',
      image: 'https://img.youtube.com/vi/Bjr2G7kZX4Y/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/Bjr2G7kZX4Y/hqdefault.jpg',
      youtubeId: 'Bjr2G7kZX4Y',
      youtubeUrl: 'https://www.youtube.com/watch?v=Bjr2G7kZX4Y',
      airDate: 'Oct 02, 2026',
    },
    {
      id: 'comedy-kz8rggkumjw',
      episodeNumber: 22,
      title: 'CY LIVE PERFORMS ON CRACKUP COMEDY SHOW',
      duration: '18m',
      description: 'CY Live delivers an electrifying stand-up performance live on stage at the Crack Up Comedy Show.',
      image: 'https://img.youtube.com/vi/kz8RggkuMjw/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/kz8RggkuMjw/hqdefault.jpg',
      youtubeId: 'kz8RggkuMjw',
      youtubeUrl: 'https://www.youtube.com/watch?v=kz8RggkuMjw',
      airDate: 'Oct 01, 2026',
    },
    {
      id: 'comedy-hwdlqcy-wiq',
      episodeNumber: 21,
      title: 'KOBOKO Performance live on crack up show',
      duration: '24m',
      description: 'Koboko Master takes the microphone live at Crack Up Comedy Show with rib-cracking jokes and crowd banter.',
      image: 'https://img.youtube.com/vi/hwDLQCY-WiQ/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/hwDLQCY-WiQ/hqdefault.jpg',
      youtubeId: 'hwDLQCY-WiQ',
      youtubeUrl: 'https://www.youtube.com/watch?v=hwDLQCY-WiQ',
      airDate: 'Sep 29, 2026',
    },
    {
      id: 'comedy-7qxedl9bani',
      episodeNumber: 20,
      title: 'MC AMICABLE PERFORMING LIVE AT THE CRACK UP COMEDY SHOW',
      duration: '21m',
      description: 'MC Amicable performing live on stage at the Crack Up Comedy Show bringing non-stop laughter.',
      image: 'https://img.youtube.com/vi/7QXEdL9BANI/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/7QXEdL9BANI/hqdefault.jpg',
      youtubeId: '7QXEdL9BANI',
      youtubeUrl: 'https://www.youtube.com/watch?v=7QXEdL9BANI',
      airDate: 'Sep 27, 2026',
    },
    {
      id: 'comedy-a2k68mv6c28',
      episodeNumber: 19,
      title: 'Sounding it loud now 📢📢📢',
      duration: '15m',
      description: 'Live hype, special moments, and stand-up energy live from the Crack Up Comedy Africa stage.',
      image: 'https://img.youtube.com/vi/A2k68mV6C28/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/A2k68mV6C28/hqdefault.jpg',
      youtubeId: 'A2k68mV6C28',
      youtubeUrl: 'https://www.youtube.com/watch?v=A2k68mV6C28',
      airDate: 'Sep 25, 2026',
    },
    {
      id: 'comedy-vlow67v-ims',
      episodeNumber: 18,
      title: 'You think say you fit set up OAP 😅😅',
      duration: '1m',
      description: 'Hilarious crowd work and on-stage jokes about radio OAPs on Crack Up Comedy.',
      image: 'https://img.youtube.com/vi/VlOW67V-Ims/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/VlOW67V-Ims/hqdefault.jpg',
      youtubeId: 'VlOW67V-Ims',
      youtubeUrl: 'https://www.youtube.com/watch?v=VlOW67V-Ims',
      airDate: 'Sep 22, 2026',
    },
    {
      id: 'comedy-ly3o8_rt1zk',
      episodeNumber: 17,
      title: 'Shots fired from mc bishop 😂😂😂',
      duration: '1m',
      description: 'MC Bishop firing comedic shots and punchlines at the Crack Up Comedy night.',
      image: 'https://img.youtube.com/vi/LY3O8_rt1Zk/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/LY3O8_rt1Zk/hqdefault.jpg',
      youtubeId: 'LY3O8_rt1Zk',
      youtubeUrl: 'https://www.youtube.com/watch?v=LY3O8_rt1Zk',
      airDate: 'Sep 20, 2026',
    },
    {
      id: 'comedy-5bmx4fl03jy',
      episodeNumber: 16,
      title: 'Cy live making us live in the moment',
      duration: '1m',
      description: 'CY Live bringing authentic vibes and audience laughter on Crack Up Comedy.',
      image: 'https://img.youtube.com/vi/5BMx4Fl03jY/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/5BMx4Fl03jY/hqdefault.jpg',
      youtubeId: '5BMx4Fl03jY',
      youtubeUrl: 'https://www.youtube.com/watch?v=5BMx4Fl03jY',
      airDate: 'Sep 18, 2026',
    },
    {
      id: 'comedy-yhaeogtkxvk',
      episodeNumber: 15,
      title: '@_mc_mickey too de like play 🤣🤣🤣',
      duration: '1m',
      description: 'MC Mickey bringing playful comedy and stage banter on Crack Up Comedy Africa.',
      image: 'https://img.youtube.com/vi/YHAeogTKXvk/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/YHAeogTKXvk/hqdefault.jpg',
      youtubeId: 'YHAeogTKXvk',
      youtubeUrl: 'https://www.youtube.com/watch?v=YHAeogTKXvk',
      airDate: 'Sep 16, 2026',
    },
    {
      id: 'comedy-q9cog8nnlau',
      episodeNumber: 14,
      title: 'Married man Weh resemble thief ke? 😂😂',
      duration: '1m',
      description: 'Side-splitting married life jokes and relatable Nigerian humor on Crack Up Comedy.',
      image: 'https://img.youtube.com/vi/Q9COG8nnLAU/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/Q9COG8nnLAU/hqdefault.jpg',
      youtubeId: 'Q9COG8nnLAU',
      youtubeUrl: 'https://www.youtube.com/watch?v=Q9COG8nnLAU',
      airDate: 'Sep 15, 2026',
    },
    {
      id: 'comedy-7mphlblb_0q',
      episodeNumber: 13,
      title: 'Take initiative now @lastprophetcfr don tok am o',
      duration: '1m',
      description: 'Last Prophet drops punchlines and wisdom on the Crack Up Comedy stage.',
      image: 'https://img.youtube.com/vi/7MpHLblB_0Q/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/7MpHLblB_0Q/hqdefault.jpg',
      youtubeId: '7MpHLblB_0Q',
      youtubeUrl: 'https://www.youtube.com/watch?v=7MpHLblB_0Q',
      airDate: 'Sep 14, 2026',
    },
    {
      id: 'comedy-bxplxp91wxe',
      episodeNumber: 12,
      title: 'The real GOAT 🐐 🤣🤣',
      duration: '1m',
      description: 'Top tier stand-up comedy and legendary crowd moments on Crack Up Comedy Africa.',
      image: 'https://img.youtube.com/vi/BxpLxp91wXE/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/BxpLxp91wXE/hqdefault.jpg',
      youtubeId: 'BxpLxp91wXE',
      youtubeUrl: 'https://www.youtube.com/watch?v=BxpLxp91wXE',
      airDate: 'Sep 12, 2026',
    },
    {
      id: 'comedy-yiphzjcanqw',
      episodeNumber: 11,
      title: 'You sef for no like laugh Weh Weh 🤣🤣',
      duration: '1m',
      description: 'Contagious laughter and live audience interactions on Crack Up Comedy.',
      image: 'https://img.youtube.com/vi/YIPhZJCaNQw/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/YIPhZJCaNQw/hqdefault.jpg',
      youtubeId: 'YIPhZJCaNQw',
      youtubeUrl: 'https://www.youtube.com/watch?v=YIPhZJCaNQw',
      airDate: 'Sep 10, 2026',
    },
    {
      id: 'comedy-zb4ibjm8tnu',
      episodeNumber: 10,
      title: 'Mickey and LordSarki Ehh 🤣🤣',
      duration: '1m',
      description: 'Duo comedic banter featuring Mickey and LordSarki live on stage.',
      image: 'https://img.youtube.com/vi/ZB4IBJm8tnU/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/ZB4IBJm8tnU/hqdefault.jpg',
      youtubeId: 'ZB4IBJm8tnU',
      youtubeUrl: 'https://www.youtube.com/watch?v=ZB4IBJm8tnU',
      airDate: 'Sep 08, 2026',
    },
    {
      id: 'comedy-xz4qicr6jau',
      episodeNumber: 9,
      title: 'Master seb na 🤣🤣🤣',
      duration: '1m',
      description: 'Master Seb delivering quick-witted punchlines on Crack Up Comedy Africa.',
      image: 'https://img.youtube.com/vi/XZ4qicr6JAU/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/XZ4qicr6JAU/hqdefault.jpg',
      youtubeId: 'XZ4qicr6JAU',
      youtubeUrl: 'https://www.youtube.com/watch?v=XZ4qicr6JAU',
      airDate: 'Sep 07, 2026',
    },
    {
      id: 'comedy-7yiuljlygcc',
      episodeNumber: 8,
      title: 'The security 🤣🤣',
      duration: '1m',
      description: 'Hilarious observational comedy about event security guards and party crashers.',
      image: 'https://img.youtube.com/vi/7YIULjlYgCc/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/7YIULjlYgCc/hqdefault.jpg',
      youtubeId: '7YIULjlYgCc',
      youtubeUrl: 'https://www.youtube.com/watch?v=7YIULjlYgCc',
      airDate: 'Sep 05, 2026',
    },
    {
      id: 'comedy-mq8slydgwi4',
      episodeNumber: 7,
      title: 'This guy too get energy for body',
      duration: '1m',
      description: 'High-energy stand-up performance rocking the comedy room.',
      image: 'https://img.youtube.com/vi/mQ8SlydGWi4/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/mQ8SlydGWi4/hqdefault.jpg',
      youtubeId: 'mQ8SlydGWi4',
      youtubeUrl: 'https://www.youtube.com/watch?v=mQ8SlydGWi4',
      airDate: 'Sep 04, 2026',
    },
    {
      id: 'comedy-hipwxtgfkc',
      episodeNumber: 6,
      title: 'De play 😂',
      duration: '1m',
      description: 'Playful banter and spontaneous laughs on Crack Up Comedy.',
      image: 'https://img.youtube.com/vi/HIPwxtGFkKc/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/HIPwxtGFkKc/hqdefault.jpg',
      youtubeId: 'HIPwxtGFkKc',
      youtubeUrl: 'https://www.youtube.com/watch?v=HIPwxtGFkKc',
      airDate: 'Sep 03, 2026',
    },
    {
      id: 'comedy-xk1eimguuga',
      episodeNumber: 5,
      title: 'You say 👀 CrackUpComedy',
      duration: '1m',
      description: 'Quick-fire humor and audience spotlight moments on Crack Up Comedy Africa.',
      image: 'https://img.youtube.com/vi/XK1EImGUUGA/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/XK1EImGUUGA/hqdefault.jpg',
      youtubeId: 'XK1EImGUUGA',
      youtubeUrl: 'https://www.youtube.com/watch?v=XK1EImGUUGA',
      airDate: 'Sep 02, 2026',
    },
    {
      id: 'comedy-w7ej0ztyz4w',
      episodeNumber: 4,
      title: 'We are up and rolling',
      duration: '1m',
      description: 'Live show warmup and comedic energy setting the stage on fire.',
      image: 'https://img.youtube.com/vi/w7EJ0ZtYZ4w/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/w7EJ0ZtYZ4w/hqdefault.jpg',
      youtubeId: 'w7EJ0ZtYZ4w',
      youtubeUrl: 'https://www.youtube.com/watch?v=w7EJ0ZtYZ4w',
      airDate: 'Sep 01, 2026',
    },
    {
      id: 'comedy-92q9gnwbyl0',
      episodeNumber: 3,
      title: 'Dear audience please come out and enjoy yourselves today 😌',
      duration: '1m',
      description: 'Warm audience welcome and introductory comedy vibes from Calabar.',
      image: 'https://img.youtube.com/vi/92q9gWnbYL0/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/92q9gWnbYL0/hqdefault.jpg',
      youtubeId: '92q9gWnbYL0',
      youtubeUrl: 'https://www.youtube.com/watch?v=92q9gWnbYL0',
      airDate: 'Aug 29, 2026',
    },
    {
      id: 'comedy-okolsvy0uj0',
      episodeNumber: 2,
      title: 'mc brown live on the morning brew',
      duration: '1m',
      description: 'MC Brown making a guest appearance with comedy banter on The Morning Brew.',
      image: 'https://img.youtube.com/vi/okOlsvY0uj0/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/okOlsvY0uj0/hqdefault.jpg',
      youtubeId: 'okOlsvY0uj0',
      youtubeUrl: 'https://www.youtube.com/watch?v=okOlsvY0uj0',
      airDate: 'Aug 25, 2026',
    },
    {
      id: 'comedy-opz82pxy1w4',
      episodeNumber: 1,
      title: 'reel crack',
      duration: '1m',
      description: 'Crack Up Comedy Africa standout moments and highlights reel.',
      image: 'https://img.youtube.com/vi/oPZ82pXY1w4/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/oPZ82pXY1w4/hqdefault.jpg',
      youtubeId: 'oPZ82pXY1w4',
      youtubeUrl: 'https://www.youtube.com/watch?v=oPZ82pXY1w4',
      airDate: 'Aug 20, 2026',
    },
  ];

export const comedyShows = CRACK_UP_COMEDY_EPISODES.map((ep) => ({
  id: ep.id,
  youtubeId: ep.youtubeId,
  youtubeUrl: ep.youtubeUrl,
  title: ep.title,
  category: 'Comedy',
  contentType: 'tv',
  image: ep.image,
  backdrop: ep.backdrop || ep.image,
  year: 2026,
  duration: ep.duration,
  rating: '13+',
  matchScore: 98,
  genres: ['Stand-Up Comedy', 'Live Comedy', 'Crack Up Comedy'],
  description: ep.description,
  audioLangs: ['English [Original]', 'Pidgin'],
  subtitles: ['English [CC]'],
  isOriginal: true,
}));
// Master aggregated list for search and detail lookups
export const allShows = [
  ...heroShows,
  ...onNowShows,
  ...tvShows,
  ...podcasts,
  ...comedyShows,
  ...upcomingEventsShows,
];

// Aliases matching uppercase conventions
export const HERO_MOVIES = heroShows;
export const ON_NOW_MOVIES = onNowShows;
export const TV_SHOWS_MOVIES = tvShows;
export const PODCASTS_MOVIES = podcasts;
export const COMEDY_MOVIES = comedyShows;
export const CRACK_UP_COMEDY_MOVIES = comedyShows;
export const UPCOMING_EVENTS_MOVIES = upcomingEventsShows;


// 6. Curated Episodes for Shows (Organized with Latest Episodes First / Descending Order)
export const CURATED_SHOW_EPISODES = {
  // 1. The Morning Brew with Coco and Mimi (October 2026 episodes in descending order, titled by published date)
  'morning-brew': [
    {
      id: 'mb-2026-10-07',
      episodeNumber: 3,
      title: 'October 7, 2026',
      publishedDate: 'October 7, 2026',
      airDate: 'October 7, 2026',
      duration: '1h 12m',
      description: 'The Morning Brew daily broadcast published on October 7, 2026 with Coco and Mimi on African Diaspora Channels.',
      image: 'https://img.youtube.com/vi/j0OGhoFSjZ8/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/j0OGhoFSjZ8/hqdefault.jpg',
      youtubeId: 'j0OGhoFSjZ8',
      youtubeUrl: 'https://www.youtube.com/watch?v=j0OGhoFSjZ8',
    },
    {
      id: 'mb-2026-10-06',
      episodeNumber: 2,
      title: 'October 6, 2026',
      publishedDate: 'October 6, 2026',
      airDate: 'October 6, 2026',
      duration: '17m',
      description: 'The Morning Brew daily broadcast published on October 6, 2026 with Coco and Mimi on African Diaspora Channels.',
      image: 'https://img.youtube.com/vi/zEZTtXStbac/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/zEZTtXStbac/hqdefault.jpg',
      youtubeId: 'zEZTtXStbac',
      youtubeUrl: 'https://www.youtube.com/watch?v=zEZTtXStbac',
    },
    {
      id: 'mb-2026-10-05',
      episodeNumber: 1,
      title: 'October 5, 2026',
      publishedDate: 'October 5, 2026',
      airDate: 'October 5, 2026',
      duration: '27m',
      description: 'The Morning Brew daily broadcast published on October 5, 2026 with Coco and Mimi on African Diaspora Channels.',
      image: 'https://img.youtube.com/vi/EFeBwhD_byAM/hqdefault.jpg',
      backdrop: 'https://img.youtube.com/vi/EFeBwhD_byAM/hqdefault.jpg',
      youtubeId: 'EFeBwhD_byAM',
      youtubeUrl: 'https://www.youtube.com/watch?v=EFeBwhD_byAM',
      airDate: 'October 5, 2026',
    },
  ],

  // 2. Lifestyle with Coco (Latest first: Ep 6 to Ep 1)
  'lifestyle-coco': [
    {
      id: 'lc-ep-7',
      episodeNumber: 7,
      title: 'Raising the "man of our dreams" pt2',
      duration: '1hr 5m',
      description: 'This episode features a follow up conversation about the challenges of raising the "man of our dreams".',
      image: './images/hero/lifestyle-thumb.png',
      youtubeId: 'FeTuPxa5-SE',
      youtubeUrl: 'https://www.youtube.com/watch?v=FeTuPxa5-SE',
      airDate: 'Oct 7, 2026',
    },
    {
      id: 'lc-ep-6',
      episodeNumber: 6,
      title: 'Raising the "man of our dreams"',
      duration: '42m',
      description: 'This episode features a candid conversation about the challenges of raising the "man of our dreams".',
      image: './images/hero/lifestyle-thumb.png',
      youtubeId: 'FeTuPxa5-SE',
      youtubeUrl: 'https://www.youtube.com/watch?v=FeTuPxa5-SE',
      airDate: 'Sep 16, 2026',
    },
    {
      id: 'lc-ep-5',
      episodeNumber: 5,
      title: 'gods and AFrica (Western religion vs Africanism) Pt2',
      duration: '1hr 4m',
      description: 'This episode features a panel discussion exploring the intersection of African identity, traditional indigenous religion, and Western-influenced religion (specifically Christianity). The conversation centers on how these two spiritual and cultural systems have interacted, often resulting in the denigration or marginalization of African traditional beliefs and practices.',
      image: './images/hero/lifestyle-thumb.png',
      youtubeId: '-iySEJPQLrs',
      youtubeUrl: 'https://www.youtube.com/watch?v=-iySEJPQLrs',
      airDate: 'Sep 9, 2026',
    },
    {
      id: 'lc-ep-4',
      episodeNumber: 4,
      title: 'gods and AFrica (Western religion vs Africanism)',
      duration: '47m',
      description: 'Touring stunning coastal villas in Cape Town, Accra, and Lagos designed with sustainable rammed earth, local timber, and indigenous artwork.',
      image: './images/hero/lifestyle-thumb.png',
      youtubeId: 'mgNFaFFos74',
      youtubeUrl: 'https://www.youtube.com/watch?v=mgNFaFFos74',
      airDate: 'Sep 7, 2026',
    },
    {
      id: 'lc-ep-3',
      episodeNumber: 3,
      title: 'Breakups in marriage (Divorce)',
      duration: '1hr 15m',
      description: 'Coco is joined by guests Amaku and Vicki to create a safe space for unpacking the challenges that often lead to marriage breakdowns. This episode features a candid discussion about the complexities of marriage, divorce, and personal well-being, particularly within an African cultural context.',
      image: './images/hero/lifestyle-thumb.png',
      youtubeId: 'c96NW5eknQ8',
      youtubeUrl: 'https://www.youtube.com/watch?v=c96NW5eknQ8',
      airDate: 'Aug 19, 2026',
    },
    {
      id: 'lc-ep-2',
      episodeNumber: 2,
      title: 'Addiction',
      duration: '1hr 15m',
      description: 'A culinary exploration of five-star diaspora dining, reimagined Jollof interpretations, artisanal African coffees, and organic West African botanicals.',
      image: './images/hero/lifestyle-thumb.png',
      youtubeId: 'Ksdc_Tdb6D4',
      youtubeUrl: 'https://www.youtube.com/watch?v=Ksdc_Tdb6D4',
      airDate: 'Aug 05, 2026',
    },
    {
      id: 'lc-ep-1',
      episodeNumber: 1,
      title: 'Soft life and Hustle Culture',
      duration: '48m',
      description: 'Getting to go deep into the mentality of soft life and hustle culture.',
      image: './images/hero/lifestyle-thumb.png',
      youtubeId: 'gtszckSKnys',
      youtubeUrl: 'https://www.youtube.com/watch?v=gtszckSKnys',
      airDate: 'Jul 29, 2026',
    },
  ],

  // 3. The Government and You (Latest first: Ep 3 to Ep 1)
  'government-and-you': [
    {
      id: 'gy-ep-3',
      episodeNumber: 3,
      title: 'Agricultural reforms and strategic policies aimed at transforming the sector from basic interventions to sustainable, system-driven productivity.',
      duration: '60m',
      description: `This video features an interview with the Commissioner for Agriculture and Irrigation Development in Cross River State on the state government's ongoing agricultural reforms and strategic policies aimed at transforming the sector from basic interventions to sustainable, system-driven productivity.`,
      image: '',
      youtubeId: '5EQSyTn7c54',
      youtubeUrl: 'https://www.youtube.com/watch?v=5EQSyTn7c54',
      airDate: 'Aug 26, 2026',
    },
    {
      id: 'gy-ep-2',
      episodeNumber: 2,
      title: 'Climate change and its direct impact on Cross River State in Nigeria',
      duration: '48m',
      description: '',
      image: '',
      youtubeId: 'RmWzWUFlDP8',
      youtubeUrl: 'https://www.youtube.com/watch?v=RmWzWUFlDP8',
      airDate: 'Aug 12, 2026',
    },
    {
      id: 'gy-ep-1',
      episodeNumber: 1,
      title: 'Infrastructure and public service challenges in Cross River State',
      duration: '52m',
      description: '',
      image: '',
      youtubeId: 'eKJiURN_Fuo',
      youtubeUrl: 'https://www.youtube.com/watch?v=eKJiURN_Fuo',
      airDate: 'Aug 5, 2026',
    },
  ],

  // 4. Make We Yan — The Diaspora Townhall (Latest first)
  'make-we-yan': [
    {
      id: 'mwy-ep-2',
      episodeNumber: 2,
      title: 'Premiere Episode',
      duration: '1h 08m',
      description: 'An open debate between professionals who emigrated abroad and those who stayed behind to invest, contrasting realities, opportunities, and emotional ties.',
      image: 'https://img.youtube.com/vi/23rXdwP02xc/hqdefault.jpg',
      youtubeId: '23rXdwP02xc',
      youtubeUrl: 'https://www.youtube.com/watch?v=23rXdwP02xc',
      airDate: 'Sep 21, 2026',
    },
    {
      id: 'mwy-ep-1',
      episodeNumber: 1,
      title: 'Diaspora Townhall: Grassroots Voices & The Real State of Affairs',
      duration: '1h 12m',
      description: 'Host Fidelis Ubana welcomes everyday citizens, trade unionists, and diaspora delegates to talk freely on social cohesion, inflation, and youth employment.',
      image: 'https://img.youtube.com/vi/zLrMQyxUO4U/hqdefault.jpg',
      youtubeId: 'zLrMQyxUO4U',
      youtubeUrl: 'https://www.youtube.com/watch?v=zLrMQyxUO4U',
      airDate: 'Sep 14, 2026',
    },
  ],

  // 5. The Real
  'the-real': [
    {
      id: 'tr-ep-2',
      episodeNumber: 2,
      title: 'The role of tourism in driving investment and economic growth in Cross River State, Nigeria',
      duration: '51m',
      description: 'Faith, and her co-hosts discuss the challenges and untapped potential of the tourism sector.',
      image: '/images/hero/the-real-hero.png',
      youtubeId: 'cAl4OqTAa8k',
      youtubeUrl: 'https://www.youtube.com/watch?v=cAl4OqTAa8k',
      airDate: ' Aug 18, 2026',
    },
    {
      id: 'tr-ep-1',
      episodeNumber: 1,
      title: 'The Real Premiere Episode',
      duration: '40m',
      description: 'Join the Ladies as they X-ray the real destination Cross River',
      image: '/images/hero/the-real-hero.png',
      youtubeId: 'xsRWnPQViH8',
      youtubeUrl: 'https://www.youtube.com/watch?v=xsRWnPQViH8',
      airDate: 'Aug 17, 2026',
    },
  ],

  // 6. Destination Cross River: Policy and Investment Opportunities (Latest first: Ep 5 to Ep 1)
  'destination-cross-river': [
    {
      id: 'dcr-ep-4',
      episodeNumber: 4,
      title: 'Destination Cross River: Diaspora Perspective',
      duration: '48m',
      description: 'Diaspora delegates, policy analysts, and international investors discuss cross-border capital flow, remittances, infrastructure development, and returning diaspora talent to Cross River State.',
      image: 'https://img.youtube.com/vi/zrXWcfgq4t4/hqdefault.jpg',
      youtubeId: 'zrXWcfgq4t4',
      youtubeUrl: 'https://www.youtube.com/watch?v=zrXWcfgq4t4',
      airDate: 'Sep 25, 2026',
    },
    {
      id: 'dcr-ep-3',
      episodeNumber: 3,
      title: 'Destination Cross River: Business models & Associated Outcomes',
      duration: '1h 04m',
      description: 'Podcast interview with Akabom Enebong, Chairman of One Gas Ltd, exploring strategic business models, industrialization, private capital investment, and emerging opportunities in Cross River State.',
      image: 'https://img.youtube.com/vi/y8YctJ4-YKU/hqdefault.jpg',
      youtubeId: 'y8YctJ4-YKU',
      youtubeUrl: 'https://www.youtube.com/watch?v=y8YctJ4-YKU',
      airDate: 'Mar 20, 2026',
    },
    {
      id: 'dcr-ep-2',
      episodeNumber: 2,
      title: 'Destination Cross River: Investment Opportunities in the Cocoa Sector',
      duration: '45m',
      description: 'In-depth exploration of high-yield investment avenues across the Cross River cocoa value chain, agro-processing facilities, farming cooperatives, and international export opportunities.',
      image: 'https://img.youtube.com/vi/OvDH4y8aR7Y/hqdefault.jpg',
      youtubeId: 'OvDH4y8aR7Y',
      youtubeUrl: 'https://www.youtube.com/watch?v=OvDH4y8aR7Y',
      airDate: 'Feb 12, 2026',
    },
    
    {
      id: 'dcr-ep-1',
      episodeNumber: 1,
      title: 'Cross River Music Industry: Promoting Talent Development',
      duration: '38m',
      description: 'Empowering the creative economy: discussions on music production infrastructure, entertainment tourism, creative industries, and nurturing grassroots artistic talent in Calabar.',
      image: 'https://img.youtube.com/vi/vMHXYO6uNLM/hqdefault.jpg',
      youtubeId: 'vMHXYO6uNLM',
      youtubeUrl: 'https://www.youtube.com/watch?v=vMHXYO6uNLM',
      airDate: 'Jan 14, 2026',
    },
  ],

  // 7. Crack Up Comedy Africa — All videos from https://www.youtube.com/@CrackupComedyAfrica (titled by YouTube titling, not by episode)
  'crack-up-comedy': CRACK_UP_COMEDY_EPISODES,
};

// Canonical episode-group key resolver shared by ShowDetailView and Admin EpisodesManager
export function resolveEpisodeGroupKey(movie) {
  if (!movie) return 'morning-brew';
  if (movie.episodeGroupKey) return movie.episodeGroupKey;

  const titleLower = (movie.title || '').toLowerCase();
  const categoryLower = (movie.category || '').toLowerCase();
  const idLower = (movie.id || '').toLowerCase();

  if (titleLower.includes('morning brew') || categoryLower.includes('morning brew') || idLower.includes('morning-brew')) {
    return 'morning-brew';
  }
  if (titleLower.includes('lifestyle') || categoryLower.includes('lifestyle') || idLower.includes('lifestyle')) {
    return 'lifestyle-coco';
  }
  if (titleLower.includes('government and you') || categoryLower.includes('government and you') || idLower.includes('gov-and-you') || idLower.includes('podcast-1')) {
    return 'government-and-you';
  }
  if (titleLower.includes('make we yan') || categoryLower.includes('make we yan') || titleLower.includes('townhall')) {
    return 'make-we-yan';
  }
  if (titleLower.includes('the real') || idLower.includes('the-real') || idLower.includes('podcast-2')) {
    return 'the-real';
  }
  if (titleLower.includes('destination cross river') || idLower.includes('podcast-3')) {
    return 'destination-cross-river';
  }
  if (titleLower.includes('crack up') || categoryLower.includes('comedy') || titleLower.includes('comedy') || idLower.includes('comedy')) {
    return 'crack-up-comedy';
  }

  return movie.id || (movie.title || 'show')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Helper: Retrieves episodes for any show, preserving admin display order while excluding disabled episodes by default
export function getShowEpisodes(movie, options = {}) {
  if (!movie) return [];
  const { includeDisabled = false } = options || {};

  const canonicalKey = resolveEpisodeGroupKey(movie);

  // Check dynamic content store first if in browser
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('adc_content_store_v2');
      if (raw) {
        const store = JSON.parse(raw);
        if (store && store.episodes) {
          const rawDynamic =
            (store.episodes[movie.id] && store.episodes[movie.id].length > 0 && store.episodes[movie.id]) ||
            (store.episodes[canonicalKey] && store.episodes[canonicalKey].length > 0 && store.episodes[canonicalKey]);

          if (rawDynamic) {
            const dynamicList = includeDisabled
              ? rawDynamic
              : rawDynamic.filter((ep) => ep.isActive !== false);

            if (canonicalKey === 'crack-up-comedy') {
              const matched = dynamicList.find(
                (ep) => ep.youtubeId === movie.youtubeId || ep.id === movie.id
              );
              if (matched) {
                return [matched, ...dynamicList.filter((ep) => ep.id !== matched.id)];
              }
            }
            return dynamicList;
          }
        }
      }
    } catch (_) {}
  }

  let list = [];

  if (CURATED_SHOW_EPISODES[canonicalKey]) {
    if (canonicalKey === 'crack-up-comedy') {
      const comedyList = CURATED_SHOW_EPISODES['crack-up-comedy'] || [];
      const matched = comedyList.find(
        (ep) => ep.youtubeId === movie.youtubeId || ep.id === movie.id
      );
      if (matched) {
        return [matched, ...comedyList.filter((ep) => ep.id !== matched.id)];
      }
      return comedyList;
    }
    list = CURATED_SHOW_EPISODES[canonicalKey];
  } else {
    // Dynamic fallback episodes for other items
    const baseImg = movie.backdrop || movie.image || (movie.youtubeId ? `https://img.youtube.com/vi/${movie.youtubeId}/hqdefault.jpg` : '/images/hero/morning-brew-thumb.png');
    const baseYoutubeId = movie.youtubeId || 'BAhn-P035_M';
    const baseYoutubeUrl = movie.youtubeUrl || `https://www.youtube.com/watch?v=${baseYoutubeId}`;

    list = [
      {
        id: `${movie.id}-ep3`,
        episodeNumber: 3,
        title: `${movie.title} — Part 3: Community Spotlight`,
        duration: '45m',
        description: `Community stories, viewer questions, and special interviews from African Diaspora Channels.`,
        image: baseImg,
        youtubeId: baseYoutubeId,
        youtubeUrl: baseYoutubeUrl,
        airDate: 'Sep 22, 2026',
      },
      {
        id: `${movie.id}-ep2`,
        episodeNumber: 2,
        title: `${movie.title} — Part 2: Continuing The Dialogue`,
        duration: '52m',
        description: `In-depth continuation exploring key highlights and community conversations on ${movie.title}.`,
        image: baseImg,
        youtubeId: baseYoutubeId,
        youtubeUrl: baseYoutubeUrl,
        airDate: 'Sep 15, 2026',
      },
      {
        id: `${movie.id}-ep1`,
        episodeNumber: 1,
        title: `${movie.title} — Premiere Broadcast`,
        duration: movie.duration || '48m',
        description: movie.description || `Episode 1 of ${movie.title} on African Diaspora Channels.`,
        image: baseImg,
        youtubeId: baseYoutubeId,
        youtubeUrl: baseYoutubeUrl,
        airDate: 'Sep 08, 2026',
      },
    ];
  }

  return [...list].sort((a, b) => (b.episodeNumber || 0) - (a.episodeNumber || 0));
}

// Helper: Retrieves other recommended episodes from across the platform
export function getOtherEpisodes(currentMovie) {
  const currentTitle = (currentMovie?.title || '').toLowerCase();
  const otherPool = [];

  // Morning Brew
  if (!currentTitle.includes('morning brew')) {
    (CURATED_SHOW_EPISODES['morning-brew'] || []).slice(0, 2).forEach((ep) => {
      otherPool.push({
        ...ep,
        showTitle: 'The Morning Brew with Coco and Mimi',
        movieData: heroShows.find((s) => s.id === 'adc-hero-morning-brew') || tvShows[0],
      });
    });
  }

  // Lifestyle with Coco
  if (!currentTitle.includes('lifestyle')) {
    (CURATED_SHOW_EPISODES['lifestyle-coco'] || []).slice(0, 2).forEach((ep) => {
      otherPool.push({
        ...ep,
        showTitle: 'Lifestyle with Coco',
        movieData: heroShows.find((s) => s.id === 'adc-hero-lifestyle-coco') || tvShows[1],
      });
    });
  }

  // The Government and You
  if (!currentTitle.includes('government and you')) {
    (CURATED_SHOW_EPISODES['government-and-you'] || []).slice(0, 2).forEach((ep) => {
      otherPool.push({
        ...ep,
        showTitle: 'The Government and You',
        movieData: heroShows.find((s) => s.id === 'adc-hero-gov-and-you') || podcasts[0],
      });
    });
  }

  // Make We Yan
  if (!currentTitle.includes('make we yan')) {
    (CURATED_SHOW_EPISODES['make-we-yan'] || []).slice(0, 2).forEach((ep) => {
      otherPool.push({
        ...ep,
        showTitle: 'Make We Yan — The Diaspora Townhall',
        movieData: {
          id: 'adc-hero-make-we-yan',
          title: 'Make We Yan — The Diaspora Townhall',
          category: 'The Diaspora Townhall',
          image: 'https://img.youtube.com/vi/zLrMQyxUO4U/hqdefault.jpg',
          backdrop: 'https://img.youtube.com/vi/zLrMQyxUO4U/hqdefault.jpg',
          youtubeId: ep.youtubeId,
          youtubeUrl: ep.youtubeUrl,
          description: ep.description,
          rating: '13+',
          duration: ep.duration,
          year: 2026,
        },
      });
    });
  }

  return otherPool;
}
