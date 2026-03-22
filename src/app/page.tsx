'use client';

import { useState } from 'react';

interface Story {
  _id: string;
  title: string;
  description: string;
}

interface BranchRecommendation {
  nodeId: string;
  description: string;
  branchType: string;
  recommendationScore: number;
  reason: string;
}

interface StoryNode {
  _id: string;
  content: string;
  type: string;
  branchType: string;
  depth: number;
  isRecommended: boolean;
  children: StoryNode[];
}

export default function NovelSystemPage() {
  const [step, setStep] = useState<'create' | 'evolve'>('create');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startContent, setStartContent] = useState('');
  const [story, setStory] = useState<Story | null>(null);
  const [currentContent, setCurrentContent] = useState('');
  const [branches, setBranches] = useState<BranchRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [storyTree, setStoryTree] = useState<StoryNode | null>(null);

  const handleCreateStory = async () => {
    if (!title || !description || !startContent) {
      setError('请填写所有必填字段');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          startContent,
          characters: []
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || '创建故事失败');
      }

      setStory(data.story);
      setCurrentContent(startContent);
      setStep('evolve');

      await fetchBranches(data.story._id);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchBranches = async (storyId: string) => {
    try {
      const res = await fetch(`/api/branch?storyId=${storyId}&maxDepth=5`);
      const data = await res.json();

      if (data.tree) {
        setStoryTree(data.tree.tree);
      }
    } catch (err) {
      console.error('获取分支失败:', err);
    }
  };

  const handleEvolve = async (branchType: string, customContent?: string) => {
    if (!story) return;

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/branch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storyId: story._id,
          branchType,
          customContent: customContent || undefined
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || '推演失败');
      }

      setCurrentContent(data.newNode.content);
      setBranches(data.nextRecommendations || []);

      await fetchBranches(story._id);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          小说主线推演系统
        </h1>
        <p className="text-slate-400 mt-2">基于树杈形结构的智能剧情推演</p>
      </header>

      {error && (
        <div className="bg-red-500/20 border border-red-500 rounded-lg p-4 mb-6 text-red-200">
          {error}
        </div>
      )}

      {step === 'create' && (
        <div className="max-w-2xl mx-auto bg-slate-800/50 backdrop-blur rounded-xl p-8">
          <h2 className="text-2xl font-semibold mb-6">创建新故事</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                故事标题
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="输入故事标题..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                故事背景
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none h-24"
                placeholder="描述故事的世界观和背景..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                起始内容
              </label>
              <textarea
                value={startContent}
                onChange={(e) => setStartContent(e.target.value)}
                className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none h-32"
                placeholder="输入故事的开头..."
              />
            </div>

            <button
              onClick={handleCreateStory}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transition-all disabled:opacity-50"
            >
              {loading ? '创建中...' : '开始推演'}
            </button>
          </div>
        </div>
      )}

      {step === 'evolve' && story && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-4 text-blue-400">当前剧情</h3>
              <div className="bg-slate-700/30 rounded-lg p-4 min-h-[200px]">
                <p className="text-lg leading-relaxed whitespace-pre-wrap">{currentContent}</p>
              </div>
            </div>

            <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-4 text-purple-400">推荐分支</h3>
              <div className="grid gap-4">
                {branches.length > 0 ? (
                  branches.map((branch, index) => (
                    <button
                      key={`${branch.nodeId}-${index}`}
                      onClick={() => handleEvolve(branch.branchType, branch.description)}
                      disabled={loading}
                      className="text-left p-4 bg-slate-700/30 hover:bg-slate-700/60 rounded-lg transition-all border border-slate-600/50 hover:border-blue-500/50"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          branch.branchType === 'main' ? 'bg-blue-500/20 text-blue-300' :
                          branch.branchType === 'character_arc' ? 'bg-purple-500/20 text-purple-300' :
                          'bg-green-500/20 text-green-300'
                        }`}>
                          {branch.branchType === 'main' ? '主线' :
                           branch.branchType === 'character_arc' ? '人物线' : '支线'}
                        </span>
                        <span className="text-xs text-slate-400">
                          推荐指数: {Math.round(branch.recommendationScore)}
                        </span>
                      </div>
                      <p className="text-slate-200">{branch.description}</p>
                      <p className="text-sm text-slate-400 mt-2">原因: {branch.reason}</p>
                    </button>
                  ))
                ) : (
                  <p className="text-slate-400 text-center py-8">暂无推荐分支</p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6">
            <h3 className="text-xl font-semibold mb-4 text-emerald-400">故事树</h3>
            {storyTree && (
              <div className="text-sm">
                <TreeNode node={storyTree} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TreeNode({ node, level = 0 }: { node: StoryNode; level?: number }) {
  const typeColors = {
    main: 'text-blue-400',
    branch: 'text-purple-400',
    choice: 'text-yellow-400',
    ending: 'text-red-400'
  };

  return (
    <div className={`ml-${level * 4}`} style={{ marginLeft: level * 16 }}>
      <div className={`flex items-center gap-2 py-1 ${node.isRecommended ? 'font-semibold' : ''}`}>
        <span className={`w-2 h-2 rounded-full ${
          node.type === 'main' ? 'bg-blue-500' :
          node.type === 'ending' ? 'bg-red-500' : 'bg-slate-500'
        }`} />
        <span className={typeColors[node.type as keyof typeof typeColors] || 'text-slate-300'}>
          [{node.type}] {node.content.substring(0, 30)}...
        </span>
      </div>
      {node.children && node.children.map((child, index) => (
        <TreeNode key={`${child._id}-${index}`} node={child} level={level + 1} />
      ))}
    </div>
  );
}
