import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL } from '@/lib/constants/gemini';
import { withLongOperationTimeout } from './request-timeout';
import { getLogger } from './structured-logger';

// Server-side only - this file should only be imported in API routes

// Singleton Gemini client instance
let geminiClient: GoogleGenAI | null = null;

/**
 * Gets or creates the singleton Gemini client
 * Reuses the same client instance across requests for better performance
 */
/**
 * Gets or creates the singleton Gemini client
 * Reuses the same client instance across requests for better performance
 */
const getGeminiClient = (): GoogleGenAI => {
  if (geminiClient) {
    return geminiClient;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not set');
  }

  if (apiKey.trim().length === 0) {
    throw new Error('GEMINI_API_KEY environment variable is empty');
  }
  
  try {
    geminiClient = new GoogleGenAI({ apiKey });
    
    // Validate client was created
    if (!geminiClient) {
      throw new Error('Failed to create Gemini API client');
    }
    
    // Check if models property exists (basic validation)
    if (!geminiClient.models) {
      throw new Error('Gemini API client missing models property');
    }
    
    return geminiClient;
  } catch (error) {
    const logger = getLogger();
    logger.error('Failed to initialize Gemini API client', error, {
      apiKeyLength: apiKey.length,
      apiKeyPrefix: apiKey.substring(0, 10) + '...',
    });
    throw error;
  }
};

/**
 * Extracts the base64 image data from the Gemini response parts.
 * Includes comprehensive validation and error reporting.
 */
function extractImageFromResponse(response: any, logger: ReturnType<typeof getLogger>): string | null {
  try {
    // Log response structure for debugging (first 500 chars to avoid huge logs)
    const responseStr = JSON.stringify(response);
    logger.debug('Gemini API response received', {
      responsePreview: responseStr.substring(0, 500),
      responseType: typeof response,
      hasCandidates: !!response?.candidates,
      candidatesLength: response?.candidates?.length ?? 0,
    });

    // Validate response structure
    if (!response) {
      logger.warn('Gemini API returned null or undefined response');
      return null;
    }

    // Check for error in response
    if (response.error) {
      const errorMsg = response.error.message || JSON.stringify(response.error);
      logger.error('Gemini API returned error in response', new Error(errorMsg), {
        error: response.error,
      });
      throw new Error(`Gemini API error: ${errorMsg}`);
    }

    // Check for candidates
    if (!response.candidates) {
      logger.warn('Gemini API response missing candidates field', {
        responseKeys: Object.keys(response),
        responseType: typeof response,
      });
      return null;
    }

    if (!Array.isArray(response.candidates) || response.candidates.length === 0) {
      logger.warn('Gemini API response has empty candidates array', {
        candidatesType: typeof response.candidates,
        candidatesValue: response.candidates,
      });
      return null;
    }

    const firstCandidate = response.candidates[0];
    
    // Check for finish reason (might indicate why no image was generated)
    if (firstCandidate.finishReason) {
      logger.debug('Gemini API candidate finish reason', {
        finishReason: firstCandidate.finishReason,
      });
      
      // Check for safety-related finish reasons
      if (firstCandidate.finishReason === 'SAFETY' || firstCandidate.finishReason === 'RECITATION') {
        throw new Error('Content blocked by safety filters. Please try a different prompt.');
      }
    }

    // Check for content
    if (!firstCandidate.content) {
      logger.warn('Gemini API candidate missing content field', {
        candidateKeys: Object.keys(firstCandidate),
      });
      return null;
    }

    if (!firstCandidate.content.parts) {
      logger.warn('Gemini API candidate content missing parts field', {
        contentKeys: Object.keys(firstCandidate.content),
      });
      return null;
    }

    if (!Array.isArray(firstCandidate.content.parts)) {
      logger.warn('Gemini API candidate content.parts is not an array', {
        partsType: typeof firstCandidate.content.parts,
      });
      return null;
    }

    // Search for image data in parts
    for (let i = 0; i < firstCandidate.content.parts.length; i++) {
      const part = firstCandidate.content.parts[i];
      
      if (!part) {
        logger.debug(`Part ${i} is null or undefined`);
        continue;
      }

      logger.debug(`Checking part ${i}`, {
        partKeys: Object.keys(part),
        hasInlineData: !!part.inlineData,
      });

      if (part.inlineData && part.inlineData.data) {
        const mimeType = part.inlineData.mimeType || 'image/png';
        const imageData = part.inlineData.data;
        
        logger.info('Image data found in response', {
          mimeType,
          dataLength: imageData.length,
          partIndex: i,
        });

        return `data:${mimeType};base64,${imageData}`;
      }
    }

    // No image found - log all parts for debugging
    logger.warn('No image data found in Gemini API response', {
      partsCount: firstCandidate.content.parts.length,
      partsPreview: firstCandidate.content.parts.map((p: any, idx: number) => ({
        index: idx,
        keys: Object.keys(p || {}),
        type: p?.text ? 'text' : p?.inlineData ? 'inlineData' : 'unknown',
      })),
    });

    return null;
  } catch (error) {
    logger.error('Error extracting image from Gemini response', error, {
      responseType: typeof response,
      responseKeys: response ? Object.keys(response) : [],
    });
    throw error;
  }
}

/**
 * Generates a new avatar based on a text prompt.
 * Server-side only function.
 * Includes timeout handling for Cloud Run's 300s limit.
 */
/**
 * Classifies and enhances Gemini API errors for better error messages
 */
function classifyGeminiError(error: unknown): Error {
  if (!(error instanceof Error)) {
    return new Error('Unknown error occurred during avatar generation');
  }

  const message = error.message.toLowerCase();
  const name = error.name.toLowerCase();

  // API key errors
  if (message.includes('api key') || message.includes('authentication') || message.includes('unauthorized') || message.includes('401')) {
    return new Error('GEMINI_API_KEY authentication failed. Please check API key configuration.');
  }

  // Rate limiting
  if (message.includes('rate limit') || message.includes('quota') || message.includes('429') || message.includes('too many requests')) {
    return new Error('Rate limit exceeded. Too many requests to the AI service. Please wait a moment and try again.');
  }

  // Model errors
  if (message.includes('model') && (message.includes('not found') || message.includes('invalid') || message.includes('404'))) {
    return new Error(`Invalid or unavailable model: ${GEMINI_MODEL}. Please check model configuration.`);
  }

  // Timeout errors
  if (message.includes('timeout') || name.includes('timeout')) {
    return new Error('Avatar generation timed out. The request took too long to process. Please try again with a simpler prompt.');
  }

  // Network errors
  if (message.includes('network') || message.includes('connection') || message.includes('fetch') || message.includes('econnrefused') || message.includes('enotfound')) {
    return new Error('Network error connecting to AI service. Please check your connection and try again.');
  }

  // Content safety/blocking
  if (message.includes('safety') || message.includes('blocked') || message.includes('content policy') || message.includes('harmful')) {
    return new Error('Content blocked by safety filters. Please try a different prompt.');
  }

  // Return original error if we can't classify it
  return error;
}

export async function generateAvatarImage(prompt: string): Promise<string> {
  const logger = getLogger();
  
  try {
    logger.info('Starting avatar generation', { 
      promptLength: prompt.length,
      model: GEMINI_MODEL,
      promptPreview: prompt.substring(0, 100),
    });

    const ai = getGeminiClient();
    
    // Validate client was created successfully
    if (!ai) {
      throw new Error('Failed to initialize Gemini API client');
    }

    logger.debug('Gemini client initialized', {
      hasModels: !!ai.models,
      clientType: typeof ai,
    });

    // Wrap in timeout to prevent exceeding Cloud Run's 300s limit
    let response: any;
    try {
      response = await withLongOperationTimeout(async () => {
        logger.debug('Calling Gemini API generateContent', {
          model: GEMINI_MODEL,
          promptLength: prompt.length,
        });

        const apiResponse = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: {
            parts: [{ text: prompt }]
          },
        });

        logger.debug('Gemini API call completed', {
          responseType: typeof apiResponse,
          hasResponse: !!apiResponse,
        });

        return apiResponse;
      }, {
        errorMessage: 'Avatar generation timed out. The request took too long to process.',
      });
    } catch (apiError) {
      logger.error('Gemini API call failed', apiError, {
        model: GEMINI_MODEL,
        promptLength: prompt.length,
      });
      throw apiError;
    }

    // Extract image with detailed logging
    const imageUrl = extractImageFromResponse(response, logger);
    if (!imageUrl) {
      // Log the full response structure for debugging
      logger.error('No image generated by the model', new Error('Image extraction returned null'), {
        responseStructure: {
          type: typeof response,
          keys: response ? Object.keys(response) : [],
          hasCandidates: !!response?.candidates,
          candidatesCount: response?.candidates?.length ?? 0,
        },
      });
      throw new Error("No image generated by the model. The AI service did not return an image. Please try a different prompt.");
    }

    logger.info('Avatar generation completed successfully', {
      imageSize: imageUrl.length,
      imageDataUrlLength: imageUrl.substring(0, 50), // Preview
    });

    return imageUrl;
  } catch (error) {
    logger.error("Error generating avatar", error, { 
      promptLength: prompt.length,
      model: GEMINI_MODEL,
      errorName: error instanceof Error ? error.name : typeof error,
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    
    // Classify and enhance the error for better user feedback
    const classifiedError = classifyGeminiError(error);
    throw classifiedError;
  }
}

/**
 * Edits an existing avatar based on an image and a text prompt (instruction).
 * Server-side only function.
 * Includes timeout handling for Cloud Run's 300s limit.
 */
export async function editAvatarImage(base64Image: string, instruction: string): Promise<string> {
  const logger = getLogger();
  
  try {
    const ai = getGeminiClient();
    
    // Clean base64 string if it contains the data URI prefix
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');

    logger.info('Starting avatar editing', {
      imageSize: base64Image.length,
      instructionLength: instruction.length,
    });

    // Wrap in timeout to prevent exceeding Cloud Run's 300s limit
    const response = await withLongOperationTimeout(async () => {
      return await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: 'image/png',
              },
            },
            {
              text: instruction,
            },
          ],
        },
      });
    }, {
      errorMessage: 'Avatar editing timed out. The request took too long to process.',
    });

    // Extract image with detailed logging
    const imageUrl = extractImageFromResponse(response, logger);
    if (!imageUrl) {
      // Log the full response structure for debugging
      logger.error('No edited image generated by the model', new Error('Image extraction returned null'), {
        responseStructure: {
          type: typeof response,
          keys: response ? Object.keys(response) : [],
          hasCandidates: !!response?.candidates,
          candidatesCount: response?.candidates?.length ?? 0,
        },
      });
      throw new Error("No edited image generated by the model. The AI service did not return an image. Please try a different instruction.");
    }

    logger.info('Avatar editing completed successfully', {
      imageSize: imageUrl.length,
    });

    return imageUrl;
  } catch (error) {
    logger.error("Error editing avatar", error, {
      imageSize: base64Image.length,
      instructionLength: instruction.length,
    });
    
    // Classify and enhance the error for better user feedback
    const classifiedError = classifyGeminiError(error);
    throw classifiedError;
  }
}

