import { NextResponse } from 'next/server';

export async function GET() {
  const SCRIPT_URL = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL;
  
  if (!SCRIPT_URL) {
    return NextResponse.json({ error: 'Config missing' }, { status: 500 });
  }
  
  // 구글 서버의 캐시를 방지하기 위해 요청 주소에 타임스탬프 추가
  const cacheBustUrl = `${SCRIPT_URL}${SCRIPT_URL.includes('?') ? '&' : '?'}v=${Date.now()}`;
  
  try {
    console.log('Fetching from Google Script:', cacheBustUrl);
    const response = await fetch(cacheBustUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      cache: 'no-store'
    });

    if (!response.ok) {
      console.error(`Google Script responded with status: ${response.status}`);
      const errorText = await response.text();
      console.error('Response body:', errorText.substring(0, 200));
      throw new Error(`Google Script response was not ok: ${response.status}`);
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      console.error('Google Script returned non-JSON response type:', contentType);
      console.error('Body snippet:', text.substring(0, 100));
      throw new Error('Google Script did not return JSON. Please check script permissions.');
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Leaderboard Fetch Error Details:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch ranking', details: error.toString() },
      { status: 500 }
    );
  }
}
