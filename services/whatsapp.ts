/**
 * Owe.ng — WhatsApp Business API Service
 * Meta WhatsApp Business API (Cloud API)
 * https://developers.facebook.com/docs/whatsapp/cloud-api
 *
 * Uses template messages for debt reminders (required for non-session messages).
 * Set OTP_PROVIDER=mock in .env to bypass in development.
 */

export interface WhatsAppMessage {
  to: string         // Phone with country code: 2348012345678 (no +)
  templateName?: string
  templateLanguage?: string
  components?: WhatsAppTemplateComponent[]
  textBody?: string  // For session messages only
}

export interface WhatsAppTemplateComponent {
  type: 'header' | 'body' | 'button'
  parameters: WhatsAppParameter[]
}

export interface WhatsAppParameter {
  type: 'text' | 'currency' | 'date_time' | 'image' | 'document'
  text?: string
  currency?: { fallback_value: string; code: string; amount_1000: number }
}

export interface WhatsAppResponse {
  success: boolean
  messageId?: string
  error?: string
}

// ─────────────────────────────────────────
// Core WhatsApp API request
// ─────────────────────────────────────────

async function whatsappRequest<T>(
  endpoint: string,
  body: Record<string, unknown>
): Promise<T> {
  const version = process.env.WHATSAPP_API_VERSION ?? 'v21.0'
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN

  if (!phoneNumberId || !accessToken) {
    throw new Error('WhatsApp API credentials not configured (WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN)')
  }

  const url = `https://graph.facebook.com/${version}/${phoneNumberId}/${endpoint}`

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: { message: response.statusText } }))
    throw new Error(
      `WhatsApp API error ${response.status}: ${
        (errorData as { error?: { message?: string } }).error?.message ?? 'Unknown error'
      }`
    )
  }

  return response.json() as Promise<T>
}

// ─────────────────────────────────────────
// Send template message (for reminders)
// ─────────────────────────────────────────

export async function sendWhatsAppTemplate(params: WhatsAppMessage): Promise<WhatsAppResponse> {
  if (process.env.OTP_PROVIDER === 'mock' || process.env.NODE_ENV === 'test') {
    console.log(`[WHATSAPP MOCK] Template to ${params.to}:`, params)
    return { success: true, messageId: `mock_wa_${Date.now()}` }
  }

  // Strip + from phone number (WhatsApp API uses format without +)
  const phone = params.to.replace('+', '')

  try {
    interface WhatsAppApiResponse {
      messages?: Array<{ id: string }>
    }

    const result = await whatsappRequest<WhatsAppApiResponse>('messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phone,
      type: 'template',
      template: {
        name: params.templateName ?? 'debt_reminder',
        language: { code: params.templateLanguage ?? 'en' },
        components: params.components ?? [],
      },
    })

    return {
      success: true,
      messageId: result.messages?.[0]?.id,
    }
  } catch (error) {
    console.error('[WHATSAPP] Send template failed:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send WhatsApp message',
    }
  }
}

// ─────────────────────────────────────────
// Send OTP via WhatsApp (using auth template)
// ─────────────────────────────────────────

export async function sendOtpWhatsApp(to: string, otpCode: string): Promise<WhatsAppResponse> {
  return sendWhatsAppTemplate({
    to,
    templateName: 'authentication',  // Must be pre-approved in Meta Business Manager
    templateLanguage: 'en',
    components: [
      {
        type: 'body',
        parameters: [
          { type: 'text', text: otpCode },
        ],
      },
      {
        type: 'button',
        parameters: [
          { type: 'text', text: otpCode },  // Copy code button
        ],
      },
    ],
  })
}

// ─────────────────────────────────────────
// Send debt reminder via WhatsApp
// ─────────────────────────────────────────

export async function sendDebtReminderWhatsApp({
  to,
  customerName,
  amount,
  businessName,
}: {
  to: string
  customerName: string
  amount: number
  businessName?: string
}): Promise<WhatsAppResponse> {
  const nairaAmount = new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  }).format(amount)

  // Template: "Hello {{1}}! You have ₦{{2}} outstanding with {{3}}. Please pay when convenient. Thank you!"
  return sendWhatsAppTemplate({
    to,
    templateName: 'debt_reminder',
    templateLanguage: 'en',
    components: [
      {
        type: 'body',
        parameters: [
          { type: 'text', text: customerName },
          { type: 'text', text: nairaAmount },
          { type: 'text', text: businessName ?? 'your supplier' },
        ],
      },
    ],
  })
}

// ─────────────────────────────────────────
// Send free-form text (session messages only — within 24hr window)
// ─────────────────────────────────────────

export async function sendWhatsAppText(to: string, text: string): Promise<WhatsAppResponse> {
  if (process.env.OTP_PROVIDER === 'mock' || process.env.NODE_ENV === 'test') {
    console.log(`[WHATSAPP MOCK] Text to ${to}: "${text}"`)
    return { success: true, messageId: `mock_wa_text_${Date.now()}` }
  }

  const phone = to.replace('+', '')

  try {
    interface WhatsAppApiResponse {
      messages?: Array<{ id: string }>
    }

    const result = await whatsappRequest<WhatsAppApiResponse>('messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phone,
      type: 'text',
      text: { body: text },
    })

    return {
      success: true,
      messageId: result.messages?.[0]?.id,
    }
  } catch (error) {
    console.error('[WHATSAPP] Send text failed:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send WhatsApp message',
    }
  }
}
