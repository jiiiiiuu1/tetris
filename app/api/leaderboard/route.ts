import { NextResponse } from 'next/server';

export async function GET() {
  const SCRIPT_URL = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL;
  
  if (!SCRIPT_URL) {
    return NextResponse.json({ error: 'Config missing' }, { status: 500 });
  }
  
  // 구글 서버의 캐시를 방지하기 위해 요청 주소에 타임스탬프 추가
  const cacheBustUrl = `${SCRIPT_URL}${SCRIPT_URL.includes('?') ? '&' : '?'}v=${Date.now()}`;
  
  try {
    const response = await fetch(cacheBustUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      cache: 'no-store' // 매번 새로운 데이터를 가져오도록 설정
    });

    if (!response.ok) {
      throw new Error('Google Script response was not ok');
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      console.error('Google Script returned non-JSON response:', text.substring(0, 100));
      throw new Error('Google Script did not return JSON. Please check if the script is deployed as "Anyone".');
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Leaderboard Fetch Error:', error.message);
    return NextResponse.json({ error: error.message || 'Failed to fetch ranking' }, { status: 500 });
  }
}
