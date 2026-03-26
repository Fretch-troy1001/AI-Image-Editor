import { GoogleGenAI } from '@google/genai';

const MODEL = 'gemini-2.5-flash-image';

interface ImageConfig {
  aspectRatio?: string;
  imageSize?: string;
}

interface EditParams {
  annotatedImage: string;
  originalImage?: string;
  referenceImages?: string[];
  prompt: string;
  aspectRatio?: string;
  imageSize?: string;
}

interface GeminiResult {
  image: string;
  text?: string;
}

class GeminiService {
  private ai: InstanceType<typeof GoogleGenAI>;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
  }

  async generateImage(
    prompt: string,
    config?: ImageConfig & { referenceImages?: string[] },
  ): Promise<GeminiResult> {
    const hasRefs = config?.referenceImages && config.referenceImages.length > 0;

    // If reference images are provided, build multimodal contents
    const contents: string | Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = hasRefs
      ? [
          { text: prompt },
          ...config!.referenceImages!.map((data) => ({
            inlineData: { mimeType: 'image/png' as const, data },
          })),
        ]
      : prompt;

    const response = await this.ai.models.generateContent({
      model: MODEL,
      contents,
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
        ...(config?.aspectRatio || config?.imageSize
          ? {
              imageConfig: {
                ...(config.aspectRatio && { aspectRatio: config.aspectRatio }),
                ...(config.imageSize && { imageSize: config.imageSize }),
              },
            }
          : {}),
      },
    });

    return this.parseResponse(response);
  }

  async editImage(params: EditParams): Promise<GeminiResult> {
    const contents: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [];

    contents.push({
      text: `${params.prompt}\n\nThe first image shows annotations marking what to change. The second image is the clean original. Only modify the marked areas as instructed.`,
    });

    contents.push({
      inlineData: { mimeType: 'image/png', data: params.annotatedImage },
    });

    if (params.originalImage) {
      contents.push({
        inlineData: { mimeType: 'image/png', data: params.originalImage },
      });
    }

    if (params.referenceImages) {
      for (const ref of params.referenceImages) {
        contents.push({
          inlineData: { mimeType: 'image/png', data: ref },
        });
      }
    }

    const response = await this.ai.models.generateContent({
      model: MODEL,
      contents,
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
        ...(params.aspectRatio || params.imageSize
          ? {
              imageConfig: {
                ...(params.aspectRatio && { aspectRatio: params.aspectRatio }),
                ...(params.imageSize && { imageSize: params.imageSize }),
              },
            }
          : {}),
      },
    });

    return this.parseResponse(response);
  }

  private parseResponse(response: any): GeminiResult {
    const parts = response.candidates?.[0]?.content?.parts || [];
    let image = '';
    let text = '';

    for (const part of parts) {
      if (part.text) text = part.text;
      if (part.inlineData) image = part.inlineData.data;
    }

    if (!image) {
      throw new Error(
        text
          ? `Gemini returned text but no image: "${text.slice(0, 200)}"`
          : 'Gemini returned no image. Try rephrasing your prompt.',
      );
    }

    return { image, text: text || undefined };
  }
}

export const geminiService = new GeminiService();
