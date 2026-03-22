import OpenAI from 'openai';

type AIModel = 'glm' | 'doubao';

interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface GenerateStoryOptions {
  prompt: string;
  context?: AIMessage[];
  maxTokens?: number;
  temperature?: number;
}

interface ModelConfig {
  apiKey: string;
  baseURL: string;
  model: string;
}

class AIService {
  private glmConfig: ModelConfig;
  private doubaoConfig: ModelConfig;
  private currentModel: AIModel;

  constructor() {
    this.glmConfig = {
      apiKey: process.env.GLM_API_KEY || '',
      baseURL: process.env.GLM_API_BASE || 'https://open.bigmodel.cn/api/paas/v4',
      model: process.env.GLM_MODEL || 'glm-4',
    };

    this.doubaoConfig = {
      apiKey: process.env.DOUBAO_API_KEY || '',
      baseURL: process.env.DOUBAO_API_BASE || 'https://ark.cn-beijing.volces.com/api/v3',
      model: process.env.DOUBAO_MODEL || 'doubao-seed',
    };

    this.currentModel = (process.env.AI_MODEL as AIModel) || 'glm';
  }

  private getClient(): OpenAI {
    const config = this.currentModel === 'doubao' ? this.doubaoConfig : this.glmConfig;
    return new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
    });
  }

  private getModel(): string {
    return this.currentModel === 'doubao' ? this.doubaoConfig.model : this.glmConfig.model;
  }

  setModel(model: AIModel) {
    this.currentModel = model;
  }

  getCurrentModel(): AIModel {
    return this.currentModel;
  }

  async generateStoryContent(options: GenerateStoryOptions): Promise<string> {
    const { prompt, context = [], maxTokens = 2048, temperature = 0.7 } = options;

    const systemPrompt = this.currentModel === 'doubao'
      ? '你是一个专业的小说作家，擅长创作富有吸引力的故事内容。'
      : '你是一个专业的小说作家，擅长创作富有吸引力的故事内容。';

    const messages: AIMessage[] = [
      { role: 'system', content: systemPrompt },
      ...context,
      { role: 'user', content: prompt }
    ];

    try {
      const client = this.getClient();
      const completion = await client.chat.completions.create({
        model: this.getModel(),
        messages: messages as any,
        max_tokens: maxTokens,
        temperature,
      });

      return completion.choices[0]?.message?.content || '';
    } catch (error) {
      console.error(`${this.currentModel.toUpperCase()} API error:`, error);
      throw error;
    }
  }

  async generateStoryBranches(options: {
    currentContent: string;
    storyContext: string;
    characterStates: string[];
    branchCount?: number;
  }): Promise<{
    branches: Array<{
      description: string;
      branchType: 'main' | 'character_arc' | 'sub_story';
      reason: string;
    }>;
  }> {
    const { currentContent, storyContext, characterStates, branchCount = 3 } = options;

    const prompt = `根据以下故事内容，生成${branchCount}个可能的剧情分支：

当前故事内容：
${currentContent}

故事背景：
${storyContext}

人物状态：
${characterStates.join(', ')}

请以JSON格式返回分支建议，格式如下：
{
  "branches": [
    {
      "description": "分支描述",
      "branchType": "main/character_arc/sub_story",
      "reason": "选择这个分支的原因"
    }
  ]
}`;

    const result = await this.generateStoryContent({ prompt, maxTokens: 1500 });

    try {
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      console.error('Parse error:', e);
    }

    return { branches: [] };
  }

  async generateCharacterArc(options: {
    characterName: string;
    characterDescription: string;
    currentPlotPoint: string;
  }): Promise<{
    arcPoints: Array<{
      event: string;
      emotionalChange: string;
      nextMotivation: string;
    }>;
  }> {
    const { characterName, characterDescription, currentPlotPoint } = options;

    const prompt = `为角色 "${characterName}" 设计角色弧线：

角色设定：
${characterDescription}

当前剧情点：
${currentPlotPoint}

请设计角色的情感变化和发展方向，以JSON格式返回：
{
  "arcPoints": [
    {
      "event": "事件描述",
      "emotionalChange": "情感变化",
      "nextMotivation": "下一步动机"
    }
  ]
}`;

    const result = await this.generateStoryContent({ prompt, maxTokens: 1200 });

    try {
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      console.error('Parse error:', e);
    }

    return { arcPoints: [] };
  }
}

export const aiService = new AIService();
export { AIService };
