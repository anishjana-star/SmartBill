import { sendEmail } from '../src/lib/email';

async function test() {
  console.log('Testing SMTP connection...');
  const result = await sendEmail({
    to: 'activerannaghar@gmail.com', // Sending an email to yourself to test
    subject: 'SmartBill - SMTP Test Successful!',
    html: `
      <h2>Success!</h2>
      <p>Your SMTP credentials for SmartBill are working perfectly.</p>
      <p>You are now ready to send automated fund bills and reminders to your members.</p>
    `
  });

  if (result.success) {
    console.log('✅ Test email sent successfully! Please check your inbox.');
  } else {
    console.log('❌ Failed to send test email. Error details:');
    console.error(result.error);
  }
}

test();
