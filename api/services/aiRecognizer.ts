import fs from 'fs'

export interface RecognitionResult {
  name: string
  category: string
  subcategory: string
  color: string
  season: string
  style: string
  thickness: string
  fabric: string
}

export async function recognizeClothing(
  imagePath: string,
  model: string,
  endpoint: string,
  apiKey: string
): Promise<RecognitionResult> {
  const imageBuffer = fs.readFileSync(imagePath)
  const base64Image = imageBuffer.toString('base64')
  const mimeType = 'image/jpeg'

  const response = await fetch(`${endpoint}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model.toLowerCase(),
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType};base64,${base64Image}` }
            },
            {
              type: 'text',
              text: `请识别这件衣物的信息，严格按照以下JSON格式返回，不要返回其他内容：
{
  "name": "衣物名称（简洁描述，如：白色圆领T恤）",
  "category": "类别（必须为以下之一：上衣、外套、下装、裙装、鞋）",
  "subcategory": "子类别（必须为以下之一：T恤、衬衫、卫衣、针织衫/毛衣、打底衫、马甲/背心、夹克、牛仔外套、西装外套、风衣、棉服/棉袄、羽绒服、大衣、牛仔裤、休闲裤、运动裤、西裤、短裤、半身裙、连衣裙、吊带裙、背带裙、板鞋/帆布鞋、运动鞋、休闲皮鞋、凉鞋、短靴、长靴）",
  "color": "颜色（必须为以下之一：黑色、白色、浅灰、深灰、米白、正红、酒红、橘色、姜黄、杏色、卡其、驼色、咖啡色、天蓝、藏蓝、墨绿、草绿、青色、浅粉、玫红、淡紫、深紫）",
  "season": "适配季节（如：春夏、秋冬、四季）",
  "style": "风格（如：休闲、正式、运动、街头、复古、简约）",
  "thickness": "厚薄（如：薄、适中、厚）",
  "fabric": "面料（如：棉、涤纶、牛仔、皮革、羊毛、丝绸、混纺）"
}`
            }
          ]
        }
      ],
      max_tokens: 500,
      temperature: 0.1,
    }),
  })

  if (!response.ok) {
    const errorBody = await response.text()
    console.error(`[AI] API error ${response.status}: ${errorBody}`)
    throw new Error(`AI API error: ${response.status} ${response.statusText} - ${errorBody.substring(0, 200)}`)
  }

  const data = await response.json()
  const content = data.choices[0].message.content

  const jsonMatch = content.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error('Failed to parse AI response')
  }

  return JSON.parse(jsonMatch[0])
}
