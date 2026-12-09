import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { to, subject, html, resendApiKey } = await request.json();

    if (!to || !subject || !html) {
      return NextResponse.json({ error: 'Missing required fields (to, subject, html)' }, { status: 400 });
    }

    // Determine which API key to use (env or client-passed testing key)
    const apiKey = resendApiKey || process.env.RESEND_API_KEY;

    if (!apiKey) {
      console.warn('RESEND_API_KEY is missing. Simulating successful email send.');
      return NextResponse.json({ 
        success: true, 
        message: '[SIMULATION] Email sent successfully (No Resend API Key configured).',
        simulated: true 
      });
    }

    // Call Resend API via native fetch
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        from: 'UINova <onboarding@resend.dev>', // Default testing sender domain for Resend
        to: [to],
        subject: subject,
        html: html
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Resend API error response:', data);
      return NextResponse.json({ error: data.message || 'Failed to send email via Resend' }, { status: response.status });
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('Error in send-email API route:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
