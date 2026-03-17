import { Question, GameConfig, FinancialState } from '../types';

/**
 * Service to handle Google Sheets integration.
 * Expects CSV format from published Google Sheets.
 */
export const fetchGameData = async (sheetUrl: string): Promise<{ questions: Question[], config: Partial<GameConfig> }> => {
  try {
    const response = await fetch(sheetUrl);
    if (!response.ok) throw new Error('Failed to fetch sheet');
    const csvText = await response.text();
    
    // Simple CSV parser (assuming standard format)
    // In a real scenario, use a library like papaparse
    console.log('Fetched CSV data:', csvText);
    
    return {
      questions: [], // Parse logic would go here
      config: {}
    };
  } catch (error) {
    console.error('Error fetching game data:', error);
    return { questions: [], config: {} };
  }
};

export const submitToLeaderboard = async (leaderboardUrl: string, data: { name: string, ebit: number }) => {
  try {
    await fetch(leaderboardUrl, {
      method: 'POST',
      mode: 'no-cors', // Common for simple Google Form/Sheet submissions
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
  } catch (error) {
    console.error('Error submitting to leaderboard:', error);
  }
};
