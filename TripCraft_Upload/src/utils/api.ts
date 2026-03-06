import { GoogleGenerativeAI } from '@google/generative-ai';
import type { Database } from '../lib/database.types';

type Trip = Database['public']['Tables']['trips']['Row'];
type Day = Database['public']['Tables']['days']['Row'];
type Activity = Database['public']['Tables']['activities']['Row'];

const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;

if (!geminiApiKey) {
  console.warn('VITE_GEMINI_API_KEY is not set');
}

export const genAI = geminiApiKey ? new GoogleGenerativeAI(geminiApiKey) : null;

interface GenerateOptions {
  destination: string;
  days: number;
  interests: string[];
  budget: string;
  existingContext?: string;
  maxRetries?: number;
}

/**
 * Legacy/General Purpose Itinerary Generator
 */
export const generateItinerary = async ({
  destination,
  days,
  interests,
  budget,
  existingContext,
  maxRetries = 3,
}: GenerateOptions): Promise<string> => {
  if (!genAI) throw new Error('AI Engine (Gemini) is not configured');

  let attempt = 0;
  const model = genAI.getGenerativeModel({
    model: "gemini-flash-latest",
    generationConfig: { responseMimeType: "application/json" }
  });

  const prompt = `Generate a detailed day-by-day travel itinerary for:
- Destination: ${destination}
- Duration: ${days} days
- Interests: ${interests.join(', ')}
- Budget Level: ${budget}
${existingContext ? `\n\nTake into account this existing itinerary context and modify or build upon it:\n${existingContext}` : ''}

Format the response strictly as a JSON object following this schema:
{
  "days": [
    {
      "day_number": 1,
      "title": "Day title",
      "activities": [
        {
          "title": "Activity name",
          "category": "sightseeing|dining|transport|entertainment|shopping|relaxation",
          "start_time": "HH:MM",
          "end_time": "HH:MM",
          "location": "Location name",
          "notes": "Description"
        }
      ]
    }
  ]
}`;

  while (attempt < maxRetries) {
    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      attempt++;
      console.error(`Attempt ${attempt} failed:`, error);
      if (attempt >= maxRetries) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }

  throw new Error('Failed to generate itinerary after max attempts');
};

/**
 * Hero Feature: High-Fidelity Itinerary Generator
 */
export const generateAITripItinerary = async (params: {
  destination: string;
  startDate: string;
  endDate: string;
  days: number;
  style: string;
  pace: string;
  interests: string[];
  specialNeeds?: string;
}): Promise<unknown> => {
  const systemPrompt = "You are an expert travel planner with deep local knowledge. Always return valid JSON only. No markdown, no preamble.";
  const userPrompt = `Create a ${params.days}-day travel itinerary for ${params.destination}.
Travel dates: ${params.startDate} to ${params.endDate}.
Travel style: ${params.style}. Pace: ${params.pace}.
Interests: ${params.interests.join(', ')}.
Special requirements: ${params.specialNeeds || 'none'}.

Return a JSON object with this exact structure:
{
  "days": [
    {
      "day_number": 1,
      "date": "YYYY-MM-DD",
      "theme": "Day theme title",
      "activities": [
        {
          "title": "Activity name",
          "category": "sightseeing|food|activity|shopping|flight|train|transit|general",
          "start_time": "HH:MM",
          "end_time": "HH:MM",
          "location": "Venue/place name",
          "address": "Street address if known",
          "notes": "Practical tip or what to expect",
          "priority": "must|nice|optional"
        }
      ]
    }
  ]
}

Include 4-6 activities per day. Mix of experiences. 
Include meals. Be specific with times. 
Account for realistic travel time between locations.`;

  if (!genAI) {
    throw new Error('AI Engine (Gemini) is not configured');
  }

  // Strictly using flash for guaranteed reliability and 404 avoidance
  const model = genAI.getGenerativeModel({
    model: "gemini-flash-latest",
    generationConfig: { responseMimeType: "application/json" }
  });

  const prompt = `${systemPrompt}\n\nUSER PREFERENCES:\n${userPrompt}`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    return JSON.parse(text);
  } catch (error) {
    console.error('Gemini content generation failed:', error);
    throw error;
  }
};

/**
 * Activity Specific Insights
 */
export const getActivityTips = async (activityTitle: string, destination: string): Promise<string[]> => {
  if (!genAI) return [];

  const prompt = `Give me 3 practical insider codes for a traveler visiting ${activityTitle} in ${destination}. 
Format as a JSON object with a "tips" array of strings: {"tips": ["tip1", "tip2", "tip3"]}. 
Be specific, local, and genuinely useful. Under 30 words each.`;

  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-flash-latest",
      generationConfig: { responseMimeType: "application/json" }
    });

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const parsed = JSON.parse(response.text());

    return parsed.tips || [];
  } catch (error) {
    console.error('Error fetching activity tips:', error);
    return ['Try to visit early to avoid crowds.', 'Check local weather before heading out.', 'Keep a digital copy of your booking.'];
  }
};
/**
 * AI Trip Assistant: Context Builder & Streaming Chat
 */
export const buildTripContext = (trip: Trip, days: Day[], activities: Activity[]) => {
  try {
    let context = `Current trip: ${trip.title} to ${trip.destination}\n`;
    context += `Dates: ${trip.start_date || 'N/A'} to ${trip.end_date || 'N/A'}\n\n`;

    days.forEach((day: Day) => {
      const dayActivities = activities.filter(a => a.day_id === day.id);
      context += `Day ${day.day_number} (${day.date}): `;
      if (dayActivities.length > 0) {
        context += dayActivities.map(a => `${a.title} (${a.start_time || 'Planned'}${a.end_time ? ` - ${a.end_time}` : ''})`).join(', ');
      } else {
        context += 'No activities planned yet.';
      }
      context += '\n';
    });

    return context;
  } catch (error) {
    console.error('Error building trip context:', error);
    return 'Context could not be fully loaded, but I can still help you with travel advice.';
  }
};

export const startAIChatSession = (itineraryContext: string, history: { role: string; parts: { text: string }[] }[] = []) => {
  if (!genAI) {
    console.error('Gemini AI is not initialized. Check VITE_GEMINI_API_KEY.');
    throw new Error('AI Engine (Gemini) is not configured');
  }

  const systemMessage = `You are TripCraft AI, a helpful travel assistant. 
You have complete knowledge of the user's current itinerary (provided below). 
Answer questions, suggest alternatives, replan days, and give local advice. 
Be concise and practical.

Current itinerary:
${itineraryContext}`;

  const model = genAI.getGenerativeModel({
    model: "gemini-flash-latest",
    systemInstruction: {
      role: 'system',
      parts: [{ text: systemMessage }]
    }
  });

  return model.startChat({
    history: history,
    generationConfig: {
      maxOutputTokens: 2000,
      temperature: 0.7,
    },
  });
};
