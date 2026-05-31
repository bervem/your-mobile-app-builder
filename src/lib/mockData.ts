export interface MockCreator {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string;
  bio: string;
  followers: number;
  following: number;
  likes: number;
}

export interface MockVideo {
  id: string;
  user_id: string;
  title: string;
  description: string;
  tags: string[];
  file_url: string;
  thumbnail_url: string;
  views: number;
  category: string;
  profiles: {
    username: string;
    avatar_url: string;
  };
}

export const MOCK_CREATORS: MockCreator[] = [
  {
    id: "mock-user-1",
    username: "giulia_travel",
    display_name: "Giulia | World Explorer",
    avatar_url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop",
    bio: "Viaggio per il mondo alla ricerca di posti nascosti e avventure straordinarie. Segui i miei viaggi! ✈️🌍",
    followers: 12400,
    following: 348,
    likes: 89600
  },
  {
    id: "mock-user-2",
    username: "luca_tech",
    display_name: "Luca | Code & Tech",
    avatar_url: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop",
    bio: "Passionato di programmazione, recensioni tech e intelligenza artificiale. Tutorial ogni settimana! 💻⚡",
    followers: 8600,
    following: 195,
    likes: 42100
  },
  {
    id: "mock-user-3",
    username: "fitness_brian",
    display_name: "Brian Coach Fitness",
    avatar_url: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop",
    bio: "Ti aiuto a raggiungere la tua forma fisica ideale. Allenamenti brevi, intensi ed efficaci a casa! 💪🥗",
    followers: 24500,
    following: 420,
    likes: 154000
  },
  {
    id: "mock-user-4",
    username: "cucina_con_sofia",
    display_name: "Sofia | Chef a Casa",
    avatar_url: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop",
    bio: "Ricette italiane autentiche spiegate in modo semplice e veloce. Cuciniamo insieme! 🍕🍝🍰",
    followers: 18900,
    following: 280,
    likes: 112000
  },
  {
    id: "mock-user-5",
    username: "arte_margherita",
    display_name: "Margherita Art & Design",
    avatar_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop",
    bio: "Dipingere è il mio modo di respirare. Custom canvas, quadri astratti e lezioni di pittura live 🎨🖌️",
    followers: 9800,
    following: 310,
    likes: 67300
  }
];

export const MOCK_VIDEOS: MockVideo[] = [
  {
    id: "mock-video-1",
    user_id: "mock-user-1",
    title: "Una splendida cascata nascosta nel bosco! 🌲💦",
    description: "Trovata dopo ore di cammino nelle montagne italiane. Posto incredibile e acqua gelida!",
    tags: ["travel", "natura", "avventura", "relax", "cascata"],
    file_url: "https://assets.mixkit.co/videos/preview/mixkit-vertical-shot-of-a-beautiful-waterfall-in-a-forest-48906-large.mp4",
    thumbnail_url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&auto=format&fit=crop",
    views: 4520,
    category: "Viaggi",
    profiles: {
      username: "giulia_travel",
      avatar_url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop"
    }
  },
  {
    id: "mock-video-2",
    user_id: "mock-user-2",
    title: "Scrivere codice di notte: la mia routine 💻🌌",
    description: "Caffè, tastiera meccanica silenziosa e playlist lofi per rimanere concentrato nei progetti personali.",
    tags: ["tech", "developer", "coding", "setup", "lofi"],
    file_url: "https://assets.mixkit.co/videos/preview/mixkit-vertical-forest-road-from-above-44372-large.mp4",
    thumbnail_url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&auto=format&fit=crop",
    views: 1840,
    category: "Tech",
    profiles: {
      username: "luca_tech",
      avatar_url: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop"
    }
  },
  {
    id: "mock-video-3",
    user_id: "mock-user-3",
    title: "Allenamento Addominali di 5 Minuti a casa! 🔥💪",
    description: "Nessun attrezzo richiesto. Segui questi 5 esercizi per stimolare al massimo il core!",
    tags: ["fitness", "allenamento", "salute", "coach", "motivazione"],
    file_url: "https://assets.mixkit.co/videos/preview/mixkit-girl-in-neon-lit-city-skating-44383-large.mp4",
    thumbnail_url: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=400&auto=format&fit=crop",
    views: 8900,
    category: "Sport",
    profiles: {
      username: "fitness_brian",
      avatar_url: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop"
    }
  },
  {
    id: "mock-video-4",
    user_id: "mock-user-4",
    title: "Come fare la carbonara perfetta! 🍝🥚🥓",
    description: "I segreti dello chef: niente panna, solo guanciale croccante, pecorino e tanto amore.",
    tags: ["cucina", "carbonara", "ricette", "cibo", "chef"],
    file_url: "https://assets.mixkit.co/videos/preview/mixkit-woman-chef-cooking-in-a-kitchen-41602-large.mp4",
    thumbnail_url: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=400&auto=format&fit=crop",
    views: 12400,
    category: "Cucina",
    profiles: {
      username: "cucina_con_sofia",
      avatar_url: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop"
    }
  },
  {
    id: "mock-video-5",
    user_id: "mock-user-5",
    title: "Creazione di un ritratto astratto in 60 secondi 🎨🖌️",
    description: "Utilizzo di colori acrilici e spatola per dare un effetto 3D unico alla tela. Che ne pensate?",
    tags: ["arte", "disegno", "acrylic painting", "creativita", "design"],
    file_url: "https://assets.mixkit.co/videos/preview/mixkit-vertical-shot-of-a-cat-resting-on-a-cushion-47621-large.mp4",
    thumbnail_url: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=400&auto=format&fit=crop",
    views: 3100,
    category: "Arte",
    profiles: {
      username: "arte_margherita",
      avatar_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop"
    }
  },
  {
    id: "mock-video-6",
    user_id: "mock-user-1",
    title: "Passeggiando per le vie storiche di Firenze 🏛️🌅",
    description: "Cattedrale di Santa Maria del Fiore al tramonto. Uno dei panorami più suggestivi d'Italia.",
    tags: ["travel", "firenze", "storia", "italia", "bellaitalia"],
    file_url: "https://assets.mixkit.co/videos/preview/mixkit-vertical-shot-of-a-beautiful-waterfall-in-a-forest-48906-large.mp4",
    thumbnail_url: "https://images.unsplash.com/photo-1528127269322-539801943592?w=400&auto=format&fit=crop",
    views: 6200,
    category: "Viaggi",
    profiles: {
      username: "giulia_travel",
      avatar_url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop"
    }
  }
];

export const MOCK_CATEGORIES = ["Tutti", "Viaggi", "Tech", "Sport", "Cucina", "Arte", "Intrattenimento"];

export const MOCK_HASHTAGS = [
  { tag: "travel", count: "145.2K video" },
  { tag: "cucina", count: "98.4K video" },
  { tag: "tech", count: "72.1K video" },
  { tag: "fitness", count: "55.8K video" },
  { tag: "arte", count: "34.2K video" },
  { tag: "coding", count: "12.5K video" }
];

// Helper search methods
export const searchMockProfiles = (query: string): MockCreator[] => {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return MOCK_CREATORS.filter(
    c => c.username.toLowerCase().includes(q) || c.display_name.toLowerCase().includes(q)
  );
};

export const searchMockVideos = (query: string): MockVideo[] => {
  const q = query.trim().toLowerCase();
  if (!q) return MOCK_VIDEOS;
  return MOCK_VIDEOS.filter(
    v => v.title.toLowerCase().includes(q) || 
         v.description.toLowerCase().includes(q) || 
         v.tags.some(t => t.toLowerCase().includes(q))
  );
};

export const getMockProfile = (username: string): MockCreator | undefined => {
  return MOCK_CREATORS.find(c => c.username.toLowerCase() === username.toLowerCase());
};

export const getMockVideo = (id: string): MockVideo | undefined => {
  return MOCK_VIDEOS.find(v => v.id === id);
};
