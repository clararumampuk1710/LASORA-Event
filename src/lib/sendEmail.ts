export async function sendEmailNotification(to: string, subject: string, html: string) {
  try {
    const storedApiKey = typeof window !== 'undefined' ? localStorage.getItem('uinova_resend_api_key') : null;
    
    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        to,
        subject,
        html,
        resendApiKey: storedApiKey || undefined
      })
    });

    const result = await response.json();
    console.log('Email dispatch result:', result);
    return result;
  } catch (err) {
    console.error('Failed to dispatch email notification:', err);
    return { success: false, error: err };
  }
}
