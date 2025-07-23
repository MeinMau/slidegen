import path from "path";
import * as fs from "fs";
import crypto from 'crypto';
import { SlideGenerator } from "../../components/SlideGenerator";

export const config = {
    api: {
        bodyParser: {
            sizeLimit: '20mb' 

        },
        responseLimit: '8mb',
    },
};

export default async function handler(req, res) {
    const abortController = new AbortController();
    const { signal } = abortController;
    if (req.method !== 'POST') return res.status(406).json({ message: 'Method Not Allowed' });

    console.log("New instance:", Date())
    setupHeaders(res);

    res.on('close', () => {
        abortController.abort();
        res.end();
    });

    const filename = crypto.randomBytes(16).toString('hex');
    const tempFilePath = path.resolve('./templates', `${filename}.pptx`);

    try {
        const body = JSON.parse(req.body);
        if (!body.data || !body.template) throw new Error('Files not received correctly.');

        const { data, template } = body;
        const { players, options, eliminations } = data;

        if (typeof players !== 'object' || typeof options !== 'object' || typeof eliminations !== 'string') {
            throw new Error('Invalid input data.')
        }

        if (Buffer.byteLength(template) > 5e6) {
            return res.status(400).json({ message: 'Template must be lighter than 5MB.' });
        }

        fs.writeFileSync(tempFilePath, Buffer.from(template, 'base64'));

        var sg = new SlideGenerator({
            players, eliminations, options, filename,
            callbackFunc: (percentage) => {
                res.write(`event: progress\ndata: ${percentage}\n\n`);
                res.flush()
            }
        });

        var buffer = await sg.createPresentation();

        const chunks = [];

        const onData = (chunk) => {
            chunks.push(chunk);
        };

        const onEnd = () => {
            const fullBuffer = Buffer.concat(chunks);
            const base64Data = fullBuffer.toString('base64');
            res.write(`event: buffer\ndata: ${base64Data}\n\n`);
            res.write('event: end\ndata: \n\n');
            res.end();
        };

        const onAbort = () => {
            console.log('Aborted');
            buffer.removeAllListeners();
            buffer.destroy();
        };

        buffer.on('data', onData);
        buffer.on('end', onEnd);
        signal.addEventListener('abort', onAbort);

    } catch (error) {
        console.log(error);
        res.status(500).json({ error: error.message });
    } finally {
        var finalPath = path.resolve('./templates', `${filename}.pptx`)
        if (fs.existsSync(finalPath)) fs.unlinkSync(finalPath);
    }
}

function setupHeaders(res) {
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Content-Type', 'text/event-stream; charset=utf8');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
}