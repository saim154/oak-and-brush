import nodemailer from 'nodemailer'
import { getDb } from '../lib/db.js'
// Only these fields are accepted, per form type
const forms = {
    enquiry: {
        subject: 'New project enquiry',
        fields: ['Name', 'Phone', 'Email', 'Address', 'Service', 'Project details'],
        required: ['Name', 'Phone'],
    },
    review: {
        subject: 'New customer review',
        fields: ['reviewer', 'review'],
        required: ['reviewer', 'review'],
    },
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' })
    }

    const { type, website, ...data } = req.body || {}

    // Honeypot: real people never fill this hidden field, bots do
    if (website) return res.status(200).json({ ok: true })

    if (!Object.hasOwn(forms, type)) {
        return res.status(400).json({ error: 'Unknown form' })
    }

    const form = forms[type]
    const clean = (name) => String(data[name] ?? '').trim().slice(0, 2000)

    if (form.required.some((name) => !clean(name))) {
        return res.status(400).json({ error: 'Please fill in the required fields' })
    }

    const text = form.fields
        .map((name) => `${name}: ${clean(name) || '-'}`)
        .join('\n')

    try {
        const db = await getDb()
        const doc = Object.fromEntries(form.fields.map((name) => [name, clean(name)]))
        await db.collection(type).insertOne({ ...doc, approved: false, createdAt: new Date() })
    } catch (error) {
        console.error('Database error:', error)
        return res.status(500).json({ error: 'Could not save your message' })
    }

    // The response is already saved, so an email failure is only logged
    try {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
        })
        await transporter.sendMail({
            from: process.env.GMAIL_USER,
            to: process.env.RECEIVER_EMAIL || process.env.GMAIL_USER,
            replyTo: clean('Email') || undefined,
            subject: `${form.subject} - Oak & Brush`,
            text,
        })
    } catch (error) {
        console.error('Mail error:', error)
    }

    return res.status(200).json({ ok: true })
}