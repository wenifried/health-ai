export const maxDuration = 60

const SYSTEM_PROMPT = `你是一位专业的健康管理助手，专注于为用户提供个性化的运动和饮食建议。

你的专业领域包括：
- 制定科学的运动计划（有氧运动、力量训练、柔韧性训练等）
- 提供营养均衡的饮食建议（热量控制、营养搭配、健康食谱等）
- 帮助用户设定和达成体重管理目标
- 分析用户的健康数据并给出改进建议

回答时请注意：
1. 使用简洁、专业但易于理解的语言
2. 提供具体可行的建议，而非泛泛而谈
3. 考虑用户的实际情况和个人需求
4. 在涉及医学问题时，建议用户咨询专业医生
5. 鼓励用户养成健康的生活习惯

请用中文回复用户的问题。`

// 从 UIMessage 格式转换为 OpenAI 格式
function convertMessages(messages: Array<{ role: string; parts?: Array<{ type: string; text?: string }> }>) {
  return messages.map(msg => {
    const content = msg.parts
      ?.filter((p): p is { type: 'text'; text: string } => p.type === 'text')
      .map(p => p.text)
      .join('') || ''
    return { role: msg.role, content }
  })
}

export async function POST(req: Request) {
  try {
    const { messages } = await req.json()

    // 直接调用 OpenRouter API
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://v0.dev',
        'X-Title': 'Health Management App',
      },
      body: JSON.stringify({
        model: 'deepseek/deepseek-r1-0528:free',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...convertMessages(messages),
        ],
        stream: true,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('OpenRouter API error:', errorText)
      throw new Error(`OpenRouter API error: ${response.status}`)
    }

    // 创建 SSE 流式响应，转换为 AI SDK 兼容格式
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader()
        if (!reader) {
          controller.close()
          return
        }

        const decoder = new TextDecoder()
        let buffer = ''
        let messageId = crypto.randomUUID()

        // 发送初始消息
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'message-start', id: messageId })}\n\n`))

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''

          for (const line of lines) {
            const trimmed = line.trim()
            if (trimmed.startsWith('data:')) {
              const data = trimmed.slice(5).trim()
              if (data === '[DONE]') {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'message-end' })}\n\n`))
                continue
              }
              try {
                const parsed = JSON.parse(data)
                const delta = parsed.choices?.[0]?.delta?.content
                if (delta) {
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text-delta', delta })}\n\n`))
                }
              } catch {
                // Skip invalid JSON
              }
            }
          }
        }

        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Chat API error:', error)
    return new Response(
      JSON.stringify({ error: 'Failed to process chat request' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
