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

    setupHeaders(res);

    res.on('close', () => {
        abortController.abort();
        res.end();
    });

    const filename = crypto.randomBytes(16).toString('hex');
    const templateFilePath = path.resolve('./templates', `${filename}.pptx`);
    const tempFilePath = path.resolve('./temp', `${filename}.pptx`)

    try {
        const body = JSON.parse(req.body);
        if (!body.data || !body.template) throw new Error('Files not received correctly.');

        const { data, template } = body;
        const { players, options, eliminations } = data;

        if (typeof players !== 'object' || typeof options !== 'object' || typeof eliminations !== 'string') {
            throw new Error('Invalid input data.')
        }

        if (Buffer.byteLength(template) > 12e6) {
            return res.status(400).json({ message: 'Template must be lighter than 12MB.' });
        }

        fs.writeFileSync(templateFilePath, Buffer.from(template, 'base64'));

        var sg = new SlideGenerator({
            players, eliminations, options, filename,
            callbackFunc: (percentage) => {
                res.write(`event: progress\ndata: ${percentage}\n\n`);
                res.flush()
            }
        });

        var buffer = await sg.createPresentation();

        console.log(tempFilePath)
        fs.writeFileSync(tempFilePath, buffer);

        setTimeout(() => {
            if (fs.readFileSync(tempFilePath)) {
                fs.unlinkSync(tempFilePath)
                console.log(`Se elimino ${tempFilePath}`)
            }
        }, 1000 * 60);

        res.write(`event: end\ndata: /api/slides/${filename}\n\n`);
        res.end();
        signal.addEventListener('abort', onAbort);

    } catch (error) {
        res.write(`event: error\ndata: ${error.message}\n\n`);
        res.end();
    } finally {
        if (fs.existsSync(templateFilePath)) fs.unlinkSync(templateFilePath);
    }
}

function setupHeaders(res) {
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Content-Type', 'text/event-stream; charset=utf8');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
}