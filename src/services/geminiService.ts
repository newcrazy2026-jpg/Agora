
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { ArtistProfile, Song, ReleaseType } from "../../types";

let cachedAi: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI {
  if (!cachedAi) {
    const apiKey = (typeof process !== 'undefined' && process.env ? process.env.GEMINI_API_KEY : '') || '';
    cachedAi = new GoogleGenAI({ apiKey });
  }
  return cachedAi;
}

export const getCreativeSuggestions = async (artist: ArtistProfile) => {
  const model = "gemini-3.5-flash";
  const prompt = `
    You are a creative director for a rising music artist named ${artist.name}.
    They are ${artist.age} years old and specialize in ${artist.mainGenre}.
    Current stats: ${artist.stats.followers} followers, ${artist.stats.monthlyListeners} monthly listeners.
    
    Suggest 5 potential song titles and a brief concept/vibe for each, keeping in mind their genre.
    Also suggest a potential project title for their next EP or Album.
    
    Return the response in a structured format.
  `;

  const response = await getAIClient().models.generateContent({
    model,
    contents: prompt,
  });

  return response.text;
};

export const getStrategyAdvice = async (artist: ArtistProfile) => {
  const model = "gemini-3.1-pro-preview";
  const releasedSongs = artist.songs.filter(s => s.status === 'Released');
  const lastSong = releasedSongs[releasedSongs.length - 1];
  
  const prompt = `
    You are a high-level music industry strategist. 
    Analyze the current state of the artist ${artist.name} and provide a detailed strategy for the next 30 days.
    
    Artist Profile:
    - Genre: ${artist.mainGenre}
    - Money: $${artist.stats.money}
    - Followers: ${artist.stats.followers}
    - Monthly Listeners: ${artist.stats.monthlyListeners}
    - Total Released Songs: ${releasedSongs.length}
    ${lastSong ? `- Latest Release: "${lastSong.title}" (${lastSong.streams} streams)` : ""}
    
    Consider:
    1. Financial health (should they spend on promotion, recording, or save?).
    2. Growth strategy (how to increase followers/listeners?).
    3. Release schedule (is it time for a new single, EP, or album?).
    4. Tours/Merch (should they launch a tour or new merch?).
    
    Provide a deep, thoughtful analysis.
  `;

  const response = await getAIClient().models.generateContent({
    model,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
    }
  });

  return response.text;
};

export const getQuickTip = async (artist: ArtistProfile) => {
  const model = "gemini-3.1-flash-lite";
  const prompt = `
    Give a quick, one-sentence tip for the music artist ${artist.name} based on their genre: ${artist.mainGenre}.
  `;

  const response = await getAIClient().models.generateContent({
    model,
    contents: prompt,
  });

  return response.text;
};

export const generateSocialCaption = async (artist: ArtistProfile, content: string, platform: 'Instagram' | 'Twitter') => {
  const model = "gemini-3.5-flash";
  const prompt = `
    Generate a ${platform} caption for the artist ${artist.name}.
    The post is about: ${content}
    The artist's vibe is ${artist.mainGenre}.
    Keep it on-brand and engaging.
  `;

  const response = await getAIClient().models.generateContent({
    model,
    contents: prompt,
  });

  return response.text;
};

export const askGemini = async (artist: ArtistProfile, question: string, lowLatency: boolean = false) => {
  const model = lowLatency ? "gemini-3.1-flash-lite" : "gemini-3.5-flash";
  const prompt = `
    You are "Agora AI", a specialized music industry assistant for the artist ${artist.name}.
    Artist Info:
    - Genre: ${artist.mainGenre}
    - Followers: ${artist.stats.followers}
    - Monthly Listeners: ${artist.stats.monthlyListeners}
    - Money: $${artist.stats.money}
    
    Question: ${question}
    
    Provide a helpful, professional, and industry-savvy response.
  `;

  const response = await getAIClient().models.generateContent({
    model,
    contents: prompt,
    config: lowLatency ? undefined : {
      tools: [{ googleSearch: {} }]
    }
  });

  return response.text;
};

export const generateAIComments = async (
  tweetContent: string,
  authorName: string,
  tweetStats: { likes: number; views: number; isSuccess: boolean },
  artistName: string,
  artistGenre: string
) => {
  const model = "gemini-3.5-flash";
  const prompt = `
    You are an AI generating highly realistic, ultra-responsive, sassy, and hilarious Stan Twitter / X comments on a post from a music artist named "${artistName}" (Genre: ${artistGenre}).
    
    The tweet posted by "${authorName}" is: "${tweetContent}".
    Tweet context/stats: Likes: ${tweetStats.likes}, Views: ${tweetStats.views}, Is successful: ${tweetStats.isSuccess}.
    
    Generate 4 to 6 comments from a selection of the following stan/fan accounts. Each commentator must sound uniquely like their stan persona:
    1. "Buffys" (handle: "buffys_stan") - Obsessed, stream/buy-focused, uses keysmashes (like "asdfghjkl"), deletes if embarrassed, highly competitive and protective of "${artistName}". Defends any flop by claiming "the vocals cleared" or "it's for the intellectually gifted".
    2. "agora hills" (handle: "agorahills_fan") - The complete chart geek/stats nerd. Obsessed with Billboard Hot 100, Spotify top 50, iTunes peaks, weekly units, longevity, and predicted peaks. Screams "TRENCHES" or "FLOP" if streams or sales look tiny, but acts like a proud mother if it debuts high.
    3. "laycoded" (handle: "laycoded") - Hyper-critical of "payola", "industry plants", and "forced viral hits". Extremely sassy and sarcastic, loves calling out fake stats, writes things like "the radio programmers got a fat check today i fear" or "this is a massive organic smash bffr".
    4. "Laya" (handle: "laya_heart") - Delicate, emotional, high-anxiety fan. Writes in panic mode: uses "crying in my room", "is she/he okay???", "we are flopping guys please stream!", "my stomach hurts-", "i am so emotional right now".
    5. "poppy" (handle: "poppystan") - Internet-breaker, sassy receipt-printer. Logs off when embarrassed. Always says things like "wait, let's look at the actual stats because...", "she/he cleared", or "the local stans are mad but the global sales say otherwise".
    6. "amara ꕤ" (handle: "amarastan") - Polite but incredibly passive-aggressive and condescending. Always ends every single tweet with the symbol ꕤ. Focuses on "next era" or "the aesthetic" if the current release is flopping: e.g., "the vocals are nice but hopefully the next album has actual production value ꕤ".
    7. "dion ꕤ" (handle: "dionstan") - Sassy, unproblematic but thrives on pure chaos and drama. Love quoting tweets to point out hypocrisies or dragging other fandoms to defend "${artistName}". Uses "not the...", "oh we are getting spicy today", "agora hills stans are fully awake to witness this".
    8. "Mariah Carey" (handle: "MariayCarey_MWR") - Classy but legendary diva persona, references whistle notes, supreme vocals, Lambs, butterfly emojis (🦋), and drops legendary witty shade (like "they're sweet... I don't know them though" or "a cute little tune but darling let's talk about the range!").

    CRITICAL INSTRUCTION:
    - Stan Twitter is famous for intense rivalry and hilarious pop-criticism. Ensure some comments are funny, toxic, or highly skeptical haters (especially laycoded or laycoded's rivals), while some are die-hard fans celebrating (Buffys, Laya).
    - If the tweet is about a major achievement, haters should drag it: "pure payola bffr", "packaging 15 vinyl variants just to buy a top 10 i fear", "nobody in the real world is listening to this", "filtered streams are in the absolute trenches", "freefalling next week, pack it up", "local hit, global flop stats", "the gap between this and the real #1 is hilarious".
    - If the tweet is a question or a casual update, make the stans react naturally to the exact question asked (e.g. suggesting specific track numbers, complaining about track length, begging for a tour stop, or teasing/mocking the artist's spelling/emoji use).
    - NEVER write in a formal, robotic, or corporate tone. Use realistic lowercases, shortcuts, dramatic punctuation, keyboard mashing, internet acronyms (bffr, stg, soty, aoty, flop, cleared, local, trenches, mothered, sat, sat down, sat central, bffr, i fear, pack it up, not the..., help-, crying-).
    - All generated comments MUST directly quote or reference details of "${authorName}"'s tweet to make it feel extremely responsive and real.

    Return a JSON array of comment objects, each with 'name', 'handle', and 'content' fields.
  `;

  try {
    const response = await getAIClient().models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              handle: { type: Type.STRING },
              content: { type: Type.STRING }
            },
            required: ["name", "handle", "content"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text.trim());
  } catch (e) {
    console.error("Failed to generate AI comments with Gemini", e);
    return null;
  }
};
