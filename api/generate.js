// 이 파일은 /api/generate.js 경로에 저장해야 합니다.
// Vercel이 이 파일을 자동으로 인식하여 서버리스 함수로 만듭니다.

export default async function handler(req, res) {
    // 1. POST 요청만 허용
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    // 2. 프론트엔드에서 보낸 프롬프트(prompt) 추출
    const { prompt } = req.body;

    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
    }

    // 3. Vercel 환경 변수에서 Gemini API 키를 안전하게 가져오기
    //    이 키는 절대로 코드에 하드코딩되지 않습니다.
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        return res.status(500).json({ error: 'API key is not configured' });
    }

    const model = "gemini-2.5-flash-preview-09-2025";
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const payload = {
        contents: [{ parts: [{ text: prompt }] }],
    };

    // 4. Gemini API 호출 (서버 -> Google 서버)
    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('Gemini API Error:', errorData);
            return res.status(response.status).json({ error: `Gemini API error: ${errorData.error?.message || 'Failed'}` });
        }

        const result = await response.json();
        
        const candidate = result.candidates?.[0];
        const text = candidate?.content?.parts?.[0]?.text;

        if (text) {
            // 5. 성공 시, 프론트엔드에 텍스트만 전송
            res.status(200).json({ text: text });
        } else {
            res.status(500).json({ error: 'Invalid response structure from Gemini API' });
        }

    } catch (error) {
        console.error('Internal Server Error:', error);
        res.status(500).json({ error: `Server error: ${error.message}` });
    }
}