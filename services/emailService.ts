import emailjs from '@emailjs/browser';

// Environment variables to be set by the user
const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || '';
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '';
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '';

// Initialize EmailJS (call this once, e.g. at app start, or just let the send function handle it via instance)
// The browser SDK normally auto-inits if you use the 'init' function, but send method also accepts key.
// We'll use the .send() method which takes the key as a param if not initted globally.

export interface EmailParams {
    to_name: string;
    to_email: string;
    message: string;
    temp_password?: string;
    // Add other params matching your EmailJS template
    [key: string]: any;
}

export const emailService = {
    sendWelcomeEmail: async (toName: string, toEmail: string, tempPassword: string) => {
        if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
            console.warn("⚠️ EmailJS Credentials missing in .env.local");
            throw new Error("Faltan las credenciales de EmailJS (Service ID, Template ID, Public Key).");
        }

        const templateParams: EmailParams = {
            to_name: toName,
            to_email: toEmail,
            message: `Bienvenido a PropManagerAI. Tu usuario ha sido creado exitosamente.`,
            temp_password: tempPassword,
            company_name: "Macarena PropTech",
            support_email: "soporte@macarenagroup.com",
            website_link: "https://macarenagroup.com",
            // You can add links to attachments here if your template supports dynamic links
            attachment_link: "https://example.com/reglamento.pdf"
        };

        try {
            const response = await emailjs.send(
                SERVICE_ID,
                TEMPLATE_ID,
                templateParams,
                PUBLIC_KEY
            );
            console.log('SUCCESS!', response.status, response.text);
            return response;
        } catch (error) {
            console.error('FAILED...', error);
            throw error;
        }
    }
};
