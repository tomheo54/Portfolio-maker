import { NextRequest, NextResponse } from 'next/server';
import { privateApiUnavailableResponse } from '@/services/deployment/private-api-guard';
import { GenerateTopicImageRequestSchema } from '@/schema/docx-ingestion.schema';
import { generateTopicImage } from '@/services/ai/image-generator';

export async function POST(req: NextRequest) {
  const unavailable = await privateApiUnavailableResponse('/api/ai/generate-image');
  if (unavailable) return unavailable;

  try {
    const body = await req.json();
    const parsedReq = GenerateTopicImageRequestSchema.parse(body);
    const generated = await generateTopicImage(parsedReq);
    return NextResponse.json(generated);
  } catch (error) {
    console.error('AI image generation error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Failed to generate image',
      },
      { status: 400 }
    );
  }
}
