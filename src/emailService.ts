import emailjs from '@emailjs/browser';

const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

/**
 * Converts a File to a base64 data URL string.
 */
function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

export interface SubmissionData {
    name: string;
    kartuKeluarga: File;
    ktp: File;
    sim: File;
}

/**
 * Sends the form submission via EmailJS.
 * The EmailJS template should reference:
 *  - {{from_name}}
 *  - {{kartu_keluarga}} (base64 data URL)
 *  - {{ktp}} (base64 data URL)
 *  - {{sim}} (base64 data URL)
 */
export async function sendSubmission(data: SubmissionData): Promise<void> {
    if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
        throw new Error(
            'EmailJS is not configured. Please set VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, and VITE_EMAILJS_PUBLIC_KEY in your .env file.'
        );
    }

    const [kkBase64, ktpBase64, simBase64] = await Promise.all([
        fileToBase64(data.kartuKeluarga),
        fileToBase64(data.ktp),
        fileToBase64(data.sim),
    ]);

    await emailjs.send(
        SERVICE_ID,
        TEMPLATE_ID,
        {
            from_name: data.name,
            kartu_keluarga: kkBase64,
            ktp: ktpBase64,
            sim: simBase64,
        },
        PUBLIC_KEY
    );
}
