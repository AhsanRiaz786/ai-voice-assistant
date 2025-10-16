import { GoogleGenerativeAI } from '@google/generative-ai';
import { VoiceSession, SessionState, LLMResponse } from '../types/session.types';
import { v4 as uuidv4 } from 'uuid';

export class GeminiLLMService {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });
  }

  async processIntent(
    transcript: string, 
    session: VoiceSession
  ): Promise<LLMResponse> {
    // Skip LLM for greeting (handled by server now)
    if (transcript === '__GREETING__') {
      return {
        response: "Hi, I'm your support assistant. What product are you calling about today?",
        newState: 'collecting_product',
        extractedData: {}
      };
    }

    const systemPrompt = this.buildSystemPrompt(session);
    const prompt = `${systemPrompt}\n\nUser said: "${transcript}"\n\nRespond with a JSON object containing: {response: string, newState: string, extractedData: object}`;
    
    try {
      const result = await this.model.generateContent(prompt);
      const responseText = result.response.text();
      
      return this.parseGeminiResponse(responseText, session);
    } catch (error) {
      console.error('Gemini API error:', error);
      return {
        response: "I'm sorry, I didn't catch that. Could you please repeat?",
        newState: session.state,
        extractedData: {}
      };
    }
  }

  private buildSystemPrompt(session: VoiceSession): string {
    const statePrompts = {
      greeting: `You are a friendly support assistant. If this is the first interaction, greet the user warmly and ask: "Hi, I'm your support assistant. What product are you calling about today?" If the user mentions a product, extract it and move to collecting_issue state. Respond naturally and conversationally.`,
      
      collecting_product: `The user should mention a product name. Extract it from their statement. Confirm by saying "Got it, [product]. What issue are you experiencing?" Move to collecting_issue state. If unclear, ask them to clarify.`,
      
      collecting_issue: `Extract the issue description from what the user says. Acknowledge their problem empathetically: "I understand - [brief issue summary]. How urgent is this for you - low, medium, or high?" Move to collecting_urgency state.`,
      
      collecting_urgency: `Extract the urgency level (low, medium, or high) from the user's response. Generate a ticket ID (format: T-####). Say: "I've created ticket #[ID] for [product] with [issue description] at [urgency] priority. Should I submit this now?" Move to confirming state.`,
      
      confirming: `If the user confirms (yes/yeah/sure/ok), respond: "Perfect! Your ticket has been submitted. Our team will contact you within [timeframe based on urgency: high=2 hours, medium=24 hours, low=48 hours]." If they decline (no/cancel), say: "Okay, I've cancelled the ticket. Is there anything else I can help with?" Move to complete state.`,
      
      complete: `Thank the user: "Thank you for contacting support. Have a great day!" Session is complete.`
    };

    const contextInfo = `
Current state: ${session.state}
Collected info so far:
- Product: ${session.context.product || 'not collected'}
- Issue: ${session.context.issue || 'not collected'}
- Urgency: ${session.context.urgency || 'not collected'}
- Ticket ID: ${session.context.ticketId || 'not generated'}

${statePrompts[session.state]}

IMPORTANT: Extract relevant information from the user's speech and return a JSON object with:
- response: Your verbal response to the user (natural, conversational)
- newState: The next state to transition to
- extractedData: Any data extracted (product, issue, urgency, ticketId, confirmed)
`;

    return contextInfo;
  }

  private parseGeminiResponse(responseText: string, session: VoiceSession): LLMResponse {
    try {
      // Try to extract JSON from the response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          response: parsed.response || responseText,
          newState: this.validateState(parsed.newState, session.state),
          extractedData: this.processExtractedData(parsed.extractedData, session)
        };
      }
    } catch (error) {
      console.error('Failed to parse Gemini response as JSON:', error);
    }

    // Fallback: use simple heuristics
    return this.heuristicParse(responseText, session);
  }

  private heuristicParse(text: string, session: VoiceSession): LLMResponse {
    const lowerText = text.toLowerCase();
    let newState = session.state;
    const extractedData: any = {};

    switch (session.state) {
      case 'greeting':
        newState = 'collecting_product';
        // Try to extract product from response
        const productMatch = text.match(/(?:product|calling about|regarding)\s+(?:the\s+)?([a-zA-Z\s]+)/i);
        if (productMatch) {
          extractedData.product = productMatch[1].trim();
        }
        break;

      case 'collecting_product':
        if (!session.context.product) {
          extractedData.product = text.trim();
        }
        newState = 'collecting_issue';
        break;

      case 'collecting_issue':
        extractedData.issue = text.trim();
        newState = 'collecting_urgency';
        break;

      case 'collecting_urgency':
        if (lowerText.includes('high') || lowerText.includes('urgent')) {
          extractedData.urgency = 'high';
        } else if (lowerText.includes('medium') || lowerText.includes('moderate')) {
          extractedData.urgency = 'medium';
        } else {
          extractedData.urgency = 'low';
        }
        extractedData.ticketId = `T-${Math.floor(1000 + Math.random() * 9000)}`;
        newState = 'confirming';
        break;

      case 'confirming':
        if (lowerText.includes('yes') || lowerText.includes('yeah') || lowerText.includes('sure') || lowerText.includes('ok')) {
          extractedData.confirmed = true;
        } else {
          extractedData.confirmed = false;
        }
        newState = 'complete';
        break;

      case 'complete':
        break;
    }

    return {
      response: this.generateResponse(session, extractedData),
      newState,
      extractedData
    };
  }

  private generateResponse(session: VoiceSession, extractedData: any): string {
    switch (session.state) {
      case 'greeting':
        return "Hi, I'm your support assistant. What product are you calling about today?";
      
      case 'collecting_product':
        const product = extractedData.product || 'that product';
        return `Got it, ${product}. What issue are you experiencing?`;
      
      case 'collecting_issue':
        const issue = extractedData.issue || 'your issue';
        return `I understand - ${issue}. How urgent is this for you - low, medium, or high?`;
      
      case 'collecting_urgency':
        const urgency = extractedData.urgency || 'medium';
        const ticketId = extractedData.ticketId || 'T-0000';
        const prod = session.context.product || 'the product';
        const iss = session.context.issue || 'the issue';
        return `I've created ticket #${ticketId} for ${prod} with ${iss} at ${urgency} priority. Should I submit this now?`;
      
      case 'confirming':
        if (extractedData.confirmed) {
          const urgency = session.context.urgency || 'medium';
          const timeframe = urgency === 'high' ? '2 hours' : urgency === 'medium' ? '24 hours' : '48 hours';
          return `Perfect! Your ticket has been submitted. Our team will contact you within ${timeframe}.`;
        } else {
          return "Okay, I've cancelled the ticket. Is there anything else I can help with?";
        }
      
      case 'complete':
        return "Thank you for contacting support. Have a great day!";
      
      default:
        return "I'm here to help. What can I assist you with?";
    }
  }

  private validateState(newState: string, currentState: SessionState): SessionState {
    const validStates: SessionState[] = [
      'greeting', 'collecting_product', 'collecting_issue', 
      'collecting_urgency', 'confirming', 'complete'
    ];
    
    if (validStates.includes(newState as SessionState)) {
      return newState as SessionState;
    }
    
    return currentState;
  }

  private processExtractedData(data: any, session: VoiceSession): any {
    const processed: any = {};
    
    if (data?.product) processed.product = data.product;
    if (data?.issue) processed.issue = data.issue;
    if (data?.urgency) processed.urgency = data.urgency;
    if (data?.ticketId) processed.ticketId = data.ticketId;
    if (data?.confirmed !== undefined) processed.confirmed = data.confirmed;
    
    return processed;
  }
}

