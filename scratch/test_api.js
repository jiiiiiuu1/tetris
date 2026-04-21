
async function test() {
  const url = 'https://script.google.com/macros/s/AKfycbxmCFHnlH2fF-WWh6kxmFWgmewr2c-zTXvnNeatfr_wgh5BdkcVDF9stkQaYWv3MDUz/exec';
  try {
    const res = await fetch(url);
    console.log('Status:', res.status);
    console.log('Headers:', JSON.stringify(Object.fromEntries(res.headers.entries())));
    const text = await res.text();
    console.log('Body:', text.substring(0, 500));
  } catch (err) {
    console.error('Error:', err);
  }
}
test();
