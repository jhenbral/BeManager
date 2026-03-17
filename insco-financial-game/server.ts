import express from "express";
import { createServer as createViteServer } from "vite";
import { google } from "googleapis";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Google Sheets Setup
const auth = new google.auth.GoogleAuth({
  credentials: process.env.GOOGLE_SERVICE_ACCOUNT ? JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT) : undefined,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});

const sheets = google.sheets({ version: "v4", auth });
const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID;

// API Routes
app.get("/api/questions", async (req, res) => {
  if (!SPREADSHEET_ID) {
    return res.status(500).json({ error: "GOOGLE_SHEET_ID not configured" });
  }

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "Questions!A2:Z", // Assumes header is in row 1
    });

    const rows = response.data.values;
    if (!rows || rows.length === 0) {
      return res.json([]);
    }

    // Map rows to Question objects
    // Expected structure: ID, Category, Title, Text, 
    // Opt1_Text, Opt1_PreText, Opt1_Outcomes_JSON, 
    // Opt2_Text, Opt2_PreText, Opt2_Outcomes_JSON, 
    // Opt3_Text, Opt3_PreText, Opt3_Outcomes_JSON, 
    // Opt4_Text, Opt4_PreText, Opt4_Outcomes_JSON
    const questions = rows.map((row) => {
      const options = [];
      
      // Process up to 4 options
      // Opt1 starts at index 4 (Column E)
      // Each option has 3 columns: Text, PreText, Outcomes_JSON
      for (let i = 0; i < 4; i++) {
        const textIdx = 4 + i * 3;
        const preTextIdx = 5 + i * 3;
        const outcomesIdx = 6 + i * 3;
        
        if (row[textIdx]) {
          let rawData: any = [];
          try {
            rawData = row[outcomesIdx] ? JSON.parse(row[outcomesIdx]) : [];
          } catch (e) {
            console.error(`Error parsing outcomes for question ${row[0]} option ${i+1}:`, e);
          }

          let eventGroups = [];
          let riskLevel = 1;
          
          // Backward compatibility and flexible parsing
          if (Array.isArray(rawData)) {
            if (rawData.length > 0) {
              if (rawData[0].outcomes) {
                // Already in eventGroups format
                eventGroups = rawData;
              } else if (rawData[0].probability !== undefined) {
                // Flat outcomes array
                eventGroups = [{ outcomes: rawData }];
              } else if (rawData[0].field !== undefined) {
                // Just an array of impacts
                eventGroups = [{
                  outcomes: [{
                    probability: 1.0,
                    description: "Decisão aplicada.",
                    impacts: rawData
                  }]
                }];
              }
            }
          } else if (typeof rawData === 'object' && rawData !== null) {
            if (rawData.eventGroups) {
              // New format: { riskLevel, eventGroups }
              eventGroups = rawData.eventGroups;
              riskLevel = rawData.riskLevel || 1;
            } else {
              // Single outcome object
              eventGroups = [{ outcomes: [rawData] }];
            }
          }

          options.push({
            text: row[textIdx],
            preText: row[preTextIdx] || "",
            riskLevel: riskLevel,
            eventGroups: eventGroups
          });
        }
      }

      return {
        id: row[0],
        category: row[1],
        title: row[2] || "",
        text: row[3],
        options: options,
        breakingNews: row[16] || ""
      };
    });

    res.json(questions);
  } catch (error) {
    console.error("Error fetching questions:", error);
    res.status(500).json({ error: "Failed to fetch questions" });
  }
});

app.get("/api/leaderboard", async (req, res) => {
  if (!SPREADSHEET_ID) {
    return res.status(500).json({ error: "GOOGLE_SHEET_ID not configured" });
  }

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "Leaderboard!A2:D",
    });

    const rows = response.data.values;
    if (!rows || rows.length === 0) {
      return res.json([]);
    }

    const leaderboard = rows.map((row) => {
      let details = null;
      try {
        details = row[3] ? JSON.parse(row[3]) : null;
      } catch (e) {
        console.error("Error parsing leaderboard details:", e);
      }
      return {
        timestamp: row[0],
        playerName: row[1],
        score: parseFloat(row[2]) || 0,
        details: details,
      };
    });

    res.json(leaderboard.sort((a, b) => b.score - a.score));
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    res.status(500).json({ error: "Failed to fetch leaderboard" });
  }
});

app.post("/api/leaderboard", async (req, res) => {
  if (!SPREADSHEET_ID) {
    return res.status(500).json({ error: "GOOGLE_SHEET_ID not configured" });
  }

  const { playerName, score, details } = req.body;

  try {
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "Leaderboard!A2",
      valueInputOption: "RAW",
      requestBody: {
        values: [[new Date().toISOString(), playerName, score, JSON.stringify(details)]],
      },
    });

    res.json({ success: true });
  } catch (error) {
    console.error("Error saving to leaderboard:", error);
    res.status(500).json({ error: "Failed to save score" });
  }
});

app.post("/api/questions", async (req, res) => {
  if (!SPREADSHEET_ID) {
    return res.status(500).json({ error: "GOOGLE_SHEET_ID not configured" });
  }

  const { id, category, title, text, options, breakingNews } = req.body;

  try {
    // Prepare row data based on the structure:
    // ID, Category, Title, Text, Opt1_Text, Opt1_PreText, Opt1_EventGroups_JSON, ..., BreakingNews
    const row = [id, category, title || "", text];
    
    for (let i = 0; i < 4; i++) {
      if (options[i]) {
        row.push(options[i].text);
        row.push(options[i].preText || "");
        row.push(JSON.stringify({
          riskLevel: options[i].riskLevel || 1,
          eventGroups: options[i].eventGroups
        }));
      } else {
        row.push("");
        row.push("");
        row.push("");
      }
    }
    row[16] = breakingNews || "";

    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "Questions!A2",
      valueInputOption: "RAW",
      requestBody: {
        values: [row],
      },
    });

    res.json({ success: true });
  } catch (error) {
    console.error("Error saving question:", error);
    res.status(500).json({ error: "Failed to save question" });
  }
});

app.put("/api/questions/:id", async (req, res) => {
  if (!SPREADSHEET_ID) {
    return res.status(500).json({ error: "GOOGLE_SHEET_ID not configured" });
  }

  const { id } = req.params;
  const { category, title, text, options, breakingNews } = req.body;

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "Questions!A2:A",
    });

    const rows = response.data.values;
    if (!rows) return res.status(404).json({ error: "No questions found" });

    const rowIndex = rows.findIndex(row => row[0] === id);
    if (rowIndex === -1) return res.status(404).json({ error: "Question not found" });

    const range = `Questions!A${rowIndex + 2}:Q${rowIndex + 2}`;
    const row = [id, category, title || "", text];
    
    for (let i = 0; i < 4; i++) {
      if (options[i]) {
        row.push(options[i].text);
        row.push(options[i].preText || "");
        row.push(JSON.stringify({
          riskLevel: options[i].riskLevel || 1,
          eventGroups: options[i].eventGroups
        }));
      } else {
        row.push("");
        row.push("");
        row.push("");
      }
    }
    row[16] = breakingNews || "";

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: range,
      valueInputOption: "RAW",
      requestBody: {
        values: [row],
      },
    });

    res.json({ success: true });
  } catch (error) {
    console.error("Error updating question:", error);
    res.status(500).json({ error: "Failed to update question" });
  }
});

app.delete("/api/questions/:id", async (req, res) => {
  if (!SPREADSHEET_ID) {
    return res.status(500).json({ error: "GOOGLE_SHEET_ID not configured" });
  }

  const { id } = req.params;

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "Questions!A2:A",
    });

    const rows = response.data.values;
    if (!rows) return res.status(404).json({ error: "No questions found" });

    const rowIndex = rows.findIndex(row => row[0] === id);
    if (rowIndex === -1) return res.status(404).json({ error: "Question not found" });

    // Get the sheet ID for Questions
    const spreadsheet = await sheets.spreadsheets.get({
      spreadsheetId: SPREADSHEET_ID,
    });
    const sheet = spreadsheet.data.sheets.find(s => s.properties.title === "Questions");
    const sheetId = sheet.properties.sheetId;

    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: sheetId,
                dimension: "ROWS",
                startIndex: rowIndex + 1,
                endIndex: rowIndex + 2,
              },
            },
          },
        ],
      },
    });

    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting question:", error);
    res.status(500).json({ error: "Failed to delete question" });
  }
});

app.get("/api/npc", async (req, res) => {
  if (!SPREADSHEET_ID) {
    return res.status(500).json({ error: "GOOGLE_SHEET_ID not configured" });
  }

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "NPC!A2:C", // RiskLevel, Character, Message
    });

    const rows = response.data.values;
    if (!rows || rows.length === 0) {
      return res.json([]);
    }

    const npcs = rows.map(row => ({
      riskLevel: parseInt(row[0]),
      character: row[1],
      message: row[2]
    }));

    res.json(npcs);
  } catch (error) {
    console.error("Error fetching NPCs:", error);
    res.status(500).json({ error: "Failed to fetch NPCs" });
  }
});

app.get("/api/config", async (req, res) => {
  if (!SPREADSHEET_ID) {
    return res.status(500).json({ error: "GOOGLE_SHEET_ID not configured" });
  }

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "CE!A1:C", // Rubrica, Real, Budget
    });

    const rows = response.data.values;
    if (!rows || rows.length === 0) {
      return res.json(null);
    }

    const config = {
      startingValues: {},
      budgetValues: {},
      questionsPerRound: 10
    };

    rows.forEach((row, index) => {
      if (index === 0) return; // Skip header
      const [rubrica, real, budget] = row;
      if (rubrica === "questionsPerRound") {
        config.questionsPerRound = parseInt(real) || 10;
      } else if (rubrica) {
        config.startingValues[rubrica] = parseFloat(real) || 0;
        config.budgetValues[rubrica] = parseFloat(budget) || 0;
      }
    });

    res.json(config);
  } catch (error) {
    console.error("Error fetching config:", error);
    res.status(500).json({ error: "Failed to fetch config" });
  }
});

app.post("/api/config", async (req, res) => {
  if (!SPREADSHEET_ID) {
    return res.status(500).json({ error: "GOOGLE_SHEET_ID not configured" });
  }

  const { startingValues, budgetValues, questionsPerRound } = req.body;

  try {
    const values = [
      ["Rubrica", "Real", "Budget"],
      ["questionsPerRound", questionsPerRound, ""]
    ];

    Object.keys(startingValues).forEach(key => {
      values.push([key, startingValues[key], budgetValues[key] || 0]);
    });

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: "CE!A1",
      valueInputOption: "RAW",
      requestBody: {
        values: values,
      },
    });

    res.json({ success: true });
  } catch (error) {
    console.error("Error saving config:", error);
    res.status(500).json({ error: "Failed to save config" });
  }
});

// Vite Middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
