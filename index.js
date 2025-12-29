import express from 'express';
import qr from 'qr-image';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import jszip from 'jszip';

// Basic server setup
const app = express();
const port = 3000;

// Get the directory name of the current module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware to parse JSON request bodies and serve static files (our index.html)
app.use(express.json());
app.use(express.static(__dirname));

/**
 * Route to serve the main HTML page.
 */
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

/**
 * Route to generate a single QR code and return it as PNG
 */
app.post('/generate-single-qr', async (req, res) => {
    const { url } = req.body;

    // Validate the URL
    if (!url || typeof url !== 'string' || url.trim() === '') {
        return res.status(400).json({ error: 'Invalid request. Please provide a valid URL.' });
    }

    console.log(`Received request to generate single QR code for: ${url}`);

    try {
        // Generate the QR code image as a buffer
        const qr_png_buffer = qr.imageSync(url.trim(), { type: 'png' });

        // Create a safe filename
        const safeName = url.replace(/[^a-z0-9]/gi, '_').substring(0, 30);
        const fileName = `qrcode_${safeName}.png`;

        // Set headers to tell the browser to download the file as PNG
        res.set('Content-Type', 'image/png');
        res.set('Content-Disposition', `attachment; filename=${fileName}`);
        
        // Send the PNG file
        res.send(qr_png_buffer);
        console.log('Successfully generated and sent single QR code PNG.');

    } catch (error) {
        console.error('Failed to generate single QR code:', error);
        res.status(500).json({ error: 'Failed to generate QR code.' });
    }
});

/**
 * Route to generate bulk QR codes and return them as ZIP
 */
app.post('/generate-qrs', async (req, res) => {
    const { urls } = req.body;

    // Check if we received an array of URLs
    if (!urls || !Array.isArray(urls) || urls.length === 0) {
        return res.status(400).json({ error: 'Invalid request. Please provide an array of URLs.' });
    }

    console.log(`Received request to generate ${urls.length} QR codes.`);

    const zip = new jszip();

    try {
        // Loop through each URL and generate a QR code for it
        urls.forEach((url, index) => {
            // Sanitize the URL to create a safe filename
            // const safeName = url.replace(/[^a-z0-9]/gi, '_').substring(0, 50);
            // const fileName = `qrcode_${index + 1}_${safeName}.png`;
            const fileName = `${index + 1}.png`;
            
            // Generate the QR code image as a buffer
            const qr_png_buffer = qr.imageSync(url, { type: 'png' });

            // Add the generated QR code image buffer to the zip file
            zip.file(fileName, qr_png_buffer);
        });

        // Generate the zip file content as a buffer
        const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });

        // Set headers to tell the browser to download the file
        res.set('Content-Type', 'application/zip');
        res.set('Content-Disposition', 'attachment; filename=qrcodes.zip');
        
        // Send the zip file
        res.send(zipBuffer);
        console.log('Successfully generated and sent zip file.');

    } catch (error) {
        console.error('Failed to generate QR codes:', error);
        res.status(500).json({ error: 'Failed to generate QR codes.' });
    }
});

// Start the server
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});