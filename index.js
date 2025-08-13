const express = require('express');
const dotenv = require('dotenv');
const multer = require('multer');
const fs = require('fs');
const { GoogleGenAI } = require('@google/genai');


dotenv.config();
const app = express();
app.use(express.json());

const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const model = (contents) => genAI.models.generateContent({
    model: 'models/gemini-2.0-flash',
    contents
});

const imageToGenerativePart = (filePath) => ({
    inlineData: {
      data: fs.readFileSync(filePath).toString('base64'),
      mimeType: 'image/png',
    },
});

const upload = multer({ dest: 'uploads/' });

app.post('/generate-text', async (req, res) => {
    const { prompt } = req.body;

    try {
        const result = await model(prompt);

        res.json({
            output: result.text,
        });
    } catch (error) {
        console.error('Error generating text:', error);
        return res.status(500).json({ error: 'Failed to generate text' });
    }
});

app.post('/generate-from-image', upload.single('image'), async (req, res) => {
  const prompt = req.body.prompt || 'Describe this image';
  const image = imageToGenerativePart(req.file.path);

  try {
        const result = await model([{
            parts: [
            {
                text: prompt,
            },
            image,
            ],
        }]);
        res.json({
            output: result.text,
        });

        } catch (error) {
        return res.status(500).json({ error: 'Failed to generate from image' });
    }
});

app.post('/generate-from-audio', upload.single('audio'), async (req, res) => {
   const audioBuffer = fs.readFileSync(req.file.path);
   const audioBase64 = audioBuffer.toString('base64');

   const audioPart = {
    inlineData: {
      data: audioBase64,
      mimeType: req.file.mimetype,
    },
   }

   try {
        const result = await model([
            'Transcribe or analyze this following audio:',
            audioPart,
        ]);

        res.json({
            output: result.text,
        });
    } catch (error) {
        console.error('Error generating from audio:', error);
        return res.status(500).json({ error: 'Failed to generate from audio' });
    }
});

app.post('/generate-from-document', upload.single('document'), async (req, res) => {
    const filePath = req.file.path;
    const buffer = fs.readFileSync(filePath);
    const fileBase64 = buffer.toString('base64');
    const mimeType = req.file.mimetype;

    try {
        const documentPart = {
            inlineData: {
                data: fileBase64,
                mimeType: mimeType,
            },
        };

        const result = await model([
            'Analyze the following document:',
            documentPart,
        ]);
        res.json({
            output: result.text,
        });
    } catch (error) {
        console.error('Error generating from document:', error);
        return res.status(500).json({ error: 'Failed to generate from document' });
    } finally {
        // Clean up the uploaded file
        fs.unlinkSync(filePath);
    }
});


const port = 3000;

app.listen(port, () => {
    console.log(`Gemini app is running on port: ${port}`);
});