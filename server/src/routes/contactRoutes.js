const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const { readDb, writeDb } = require('../utils/db');
const { isInitialized, admin } = require('../config/firebaseAdmin');

const DESTINATION_EMAIL = process.env.SUPPORT_EMAIL_TO || 'ganeshmetku7832@gmail.com';

// POST /api/contact - Submit support inquiry & send email
router.post('/', async (req, res) => {
  try {
    const { name, email, phone, category, subject, message } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Name is required' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }
    if (!subject || !subject.trim()) {
      return res.status(400).json({ success: false, error: 'Subject is required' });
    }
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    const ticketId = 'SUP-' + Date.now().toString(36).toUpperCase();
    const createdAt = new Date().toISOString();

    const contactData = {
      ticketId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : 'N/A',
      category: category || 'General Query',
      subject: subject.trim(),
      message: message.trim(),
      status: 'OPEN',
      targetEmail: DESTINATION_EMAIL,
      createdAt
    };

    // 1. Save to DB (Persistent JSON store or Firestore)
    if (isInitialized()) {
      try {
        const db = admin.firestore();
        await db.collection('support_tickets').doc(ticketId).set(contactData);
      } catch (err) {
        console.warn('Firestore save warning for support ticket:', err.message);
      }
    } else {
      const db = readDb();
      if (!db.contactMessages) db.contactMessages = [];
      db.contactMessages.unshift(contactData);
      writeDb(db);
    }

    // 2. Attempt Email Delivery via Nodemailer
    let emailSent = false;
    let emailError = null;

    try {
      let transporter;

      if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
        // Custom Transport (SendGrid, Mailgun, AWS SES, Custom SMTP)
        transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT || '587'),
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });
      } else if (process.env.SMTP_USER && process.env.SMTP_PASS) {
        // Direct Gmail App Password Service
        transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });
      }

      if (transporter) {
        const mailOptions = {
          from: `"BillVyapar Support" <${process.env.SMTP_USER || DESTINATION_EMAIL}>`,
          to: DESTINATION_EMAIL,
          replyTo: `${name} <${email}>`,
          subject: `[BillVyapar Support Ticket ${ticketId}] ${subject}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; rounded-radius: 8px; background-color: #ffffff;">
              <div style="background-color: #4f46e5; padding: 16px; border-radius: 6px; text-align: center; color: white;">
                <h2 style="margin: 0; font-size: 20px;">📩 New Support Request</h2>
                <p style="margin: 4px 0 0 0; font-size: 13px;">BillVyapar GST Billing System</p>
              </div>

              <div style="padding: 20px 0;">
                <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                  <tr>
                    <td style="padding: 8px 0; font-weight: bold; width: 130px; color: #475569;">Ticket ID:</td>
                    <td style="padding: 8px 0; color: #1e293b; font-family: monospace; font-weight: bold;">${ticketId}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; font-weight: bold; color: #475569;">Name:</td>
                    <td style="padding: 8px 0; color: #1e293b;">${name}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; font-weight: bold; color: #475569;">Email:</td>
                    <td style="padding: 8px 0; color: #1e293b;"><a href="mailto:${email}">${email}</a></td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; font-weight: bold; color: #475569;">Phone:</td>
                    <td style="padding: 8px 0; color: #1e293b;">${phone || 'N/A'}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; font-weight: bold; color: #475569;">Category:</td>
                    <td style="padding: 8px 0; color: #4f46e5; font-weight: bold;">${category || 'General'}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; font-weight: bold; color: #475569;">Submitted At:</td>
                    <td style="padding: 8px 0; color: #64748b; font-size: 12px;">${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
                  </tr>
                </table>

                <div style="margin-top: 20px; padding: 16px; background-color: #f8fafc; border-left: 4px solid #4f46e5; border-radius: 4px;">
                  <h3 style="margin: 0 0 8px 0; font-size: 15px; color: #1e293b;">Subject: ${subject}</h3>
                  <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #334155; white-space: pre-wrap;">${message}</p>
                </div>
              </div>

              <div style="border-t: 1px solid #e2e8f0; padding-top: 12px; text-align: center; font-size: 12px; color: #94a3b8;">
                <p style="margin: 0;">Sent automatically by BillVyapar SaaS Platform.</p>
              </div>
            </div>
          `
        };

        await transporter.sendMail(mailOptions);
        emailSent = true;
      } else {
        console.log(`ℹ️ Support message recorded for ${DESTINATION_EMAIL}. (SMTP config pending in .env)`);
      }
    } catch (err) {
      console.warn('Email dispatch warning:', err.message);
      emailError = err.message;
    }

    return res.json({
      success: true,
      data: contactData,
      emailSent,
      emailError: emailSent ? null : emailError,
      message: `🎉 Support request submitted successfully! Recorded for ${DESTINATION_EMAIL}.`
    });

  } catch (error) {
    console.error('Error handling contact form:', error);
    return res.status(500).json({ success: false, error: 'Failed to send support message' });
  }
});

// GET /api/contact - Retrieve support messages (Admin/Support view)
router.get('/', async (req, res) => {
  try {
    const db = readDb();
    const messages = db.contactMessages || [];
    return res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Failed to retrieve messages' });
  }
});

module.exports = router;
